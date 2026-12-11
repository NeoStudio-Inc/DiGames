#!/usr/bin/env bash
set -Eeuo pipefail
umask 077

fail() {
  printf 'Deploy: %s\n' "$*" >&2
  exit 1
}

project_dir=$(git -C "${1:-.}" rev-parse --show-toplevel)
cd "$project_dir"
app_name=di-games
live_build="$project_dir/build"
env_file="${DEPLOY_ENV_FILE:-$HOME/.config/di-games/.env}"
export PATH="$HOME/.local/bin:$PATH:/usr/local/lib/nodejs/node-v24.6.0/bin"

for command in node npm pm2 curl flock tar ss; do
  command -v "$command" >/dev/null || fail "Missing command: $command"
done
node -e 'process.exit(Number(process.versions.node.split(".")[0]) < 24 ? 1 : 0)' ||
  fail 'Node.js 24 or newer is required'
[[ -r "$env_file" ]] || fail "Missing production configuration: $env_file"
env_file=$(realpath -- "$env_file")
port=$(node --env-file="$env_file" -e '
  if (process.env.NODE_ENV !== "production" || process.env.DB_CONNECTION !== "mysql") {
    throw new Error("Set NODE_ENV=production and DB_CONNECTION=mysql")
  }
  for (const name of ["APP_KEY", "DB_DATABASE", "DB_USER"]) {
    if (!process.env[name]) throw new Error("Missing " + name)
  }
  const port = Number(process.env.PORT)
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid PORT")
  console.log(port)
')

git_dir=$(git rev-parse --absolute-git-dir)
exec 9>"$git_dir/deploy.lock"
flock -n 9 || fail 'A deployment is already running'
[[ "$(git branch --show-current)" == main ]] || fail 'The server checkout must be on main'
git diff --quiet && git diff --cached --quiet || fail 'The server checkout has local changes'

port_listeners() {
  ss -H -ltnp "sport = :$port"
}

owns_listener() {
  local pid=$1 listeners=$2
  [[ "$pid" =~ ^[1-9][0-9]*$ && "$listeners" == *"pid=$pid,"* ]]
}

listeners=$(port_listeners)
entrypoint="$live_build/bin/server.js"
if ! pm2_id=$(pm2 jlist | node --input-type=commonjs -e '
  const fs = require("node:fs")
  const path = require("node:path")
  const [entrypoint, listeners, defaultName] = process.argv.slice(1)
  const output = fs.readFileSync(0, "utf8")
  // PM2 may print daemon startup messages before the JSON.
  const jsonStart = output.search(/^\s*\[(?=\s*(?:\{|\]))/m)
  const apps = JSON.parse(jsonStart < 0 ? "null" : output.slice(jsonStart))
  if (!Array.isArray(apps)) {
    console.error("Could not read the PM2 process list")
    process.exit(1)
  }
  const isProject = (app) => path.resolve(app.pm2_env.pm_exec_path || "") === path.resolve(entrypoint)
  const id = (app) => app.pm_id
  if (listeners) {
    const owners = apps.filter((app) => app.pid > 0 && listeners.includes("pid=" + app.pid + ","))
    if (owners.length === 1 && isProject(owners[0])) {
      console.log(id(owners[0]))
    } else {
      console.error("Listener must be a single PM2 process for " + entrypoint)
      for (const app of owners) {
        console.error(app.name + " (PM2 ID " + id(app) + "): " + app.pm2_env.pm_exec_path)
      }
      process.exitCode = 1
    }
  } else {
    const candidates = apps.filter(isProject)
    if (candidates.length === 1) {
      console.log(id(candidates[0]))
    } else if (candidates.length > 1 || apps.some((app) => app.name === defaultName)) {
      console.error("Cannot select an unambiguous PM2 process for " + entrypoint)
      process.exitCode = 1
    }
  }
' -- "$entrypoint" "$listeners" "$app_name"); then
  [[ -z "$listeners" ]] || printf '%s\n' "$listeners" >&2
  fail "Cannot identify the PM2 process to deploy on port $port"
fi
pm2_target="${pm2_id:-$app_name}"

pm2_pid() {
  if [[ -z "$pm2_id" ]]; then
    pm2 pid "$pm2_target"
    return
  fi
  pm2 jlist | node --input-type=commonjs -e '
    const apps = JSON.parse(require("node:fs").readFileSync(0, "utf8"))
    const processId = process.argv[1]
    const app = apps.find((entry) => String(entry.pm_id) === processId)
    if (app) console.log(app.pid)
  ' -- "$pm2_id"
}

git pull --ff-only origin main

stage=$(mktemp -d "$git_dir/deploy.XXXXXXXX")
swapped=0
started=0

cleanup() {
  local status=$?
  if (( status != 0 )); then
    if (( started )) && [[ -z "$pm2_id" ]]; then
      pm2 delete "$app_name" || true
    fi
    if (( swapped )); then
      mv -- "$live_build" "$stage/failed-build" || return 1
    fi
    if [[ -d "$stage/previous-build" ]]; then
      if ! mv -- "$stage/previous-build" "$live_build"; then
        printf 'Previous build retained at %s\n' "$stage/previous-build" >&2
        return 1
      fi
      if (( started )) && [[ -n "$pm2_id" ]]; then
        pm2 restart "$pm2_target" || true
      fi
    fi
  fi
  # The staging directory was created by mktemp inside this repository's Git directory.
  rm -rf -- "$stage"
  return "$status"
}
trap cleanup EXIT

mkdir "$stage/source"
git archive HEAD | tar -xf - -C "$stage/source"
(
  cd "$stage/source"
  install -m 600 -- "$env_file" .env
  npm ci --include=dev
  npm run build
  cd build
  npm ci --omit=dev
  install -m 600 -- ../.env .env
  test -f bin/server.js
  node ace migration:run --force
)

if [[ -d "$live_build" ]]; then
  mv -- "$live_build" "$stage/previous-build"
fi
mv -- "$stage/source/build" "$live_build"
swapped=1
started=1
if [[ -n "$pm2_id" ]]; then
  printf 'Restarting PM2 process %s for %s\n' "$pm2_id" "$entrypoint"
  pm2 restart "$pm2_target"
else
  pm2 start "$entrypoint" --name "$app_name" --cwd "$live_build"
fi
healthy=0
for attempt in {1..10}; do
  pid=$(pm2_pid)
  listeners=$(port_listeners)
  if owns_listener "$pid" "$listeners" &&
    curl --fail --silent --noproxy '*' --max-time 3 --output /dev/null "http://127.0.0.1:$port/" &&
    owns_listener "$pid" "$(port_listeners)" && [[ "$(pm2_pid)" == "$pid" ]]; then
    healthy=1
    break
  fi
  sleep 1
done
(( healthy )) || fail "PM2 process $pm2_target did not serve HTTP on port $port"
pm2 save
printf 'Deployed %s\n' "$(git rev-parse --short HEAD)"
