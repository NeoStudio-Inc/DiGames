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

had_process=0
pid=''
if pm2 describe "$app_name" >/dev/null 2>&1; then
  had_process=1
  pid=$(pm2 pid "$app_name")
fi
listeners=$(port_listeners)
if [[ -n "$listeners" ]] && ! owns_listener "$pid" "$listeners"; then
  printf '%s\n' "$listeners" >&2
  fail "Port $port is in use by a process other than PM2 app $app_name"
fi

git pull --ff-only origin main

stage=$(mktemp -d "$git_dir/deploy.XXXXXXXX")
swapped=0
started=0

cleanup() {
  local status=$?
  if (( status != 0 )); then
    if (( started && ! had_process )); then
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
      if (( started && had_process )); then
        pm2 restart "$app_name" || true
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
if (( had_process )); then
  pm2 restart "$app_name"
else
  pm2 start "$live_build/bin/server.js" --name "$app_name" --cwd "$live_build"
fi
healthy=0
for attempt in {1..10}; do
  pid=$(pm2 pid "$app_name")
  listeners=$(port_listeners)
  if owns_listener "$pid" "$listeners" &&
    curl --fail --silent --noproxy '*' --max-time 3 --output /dev/null "http://127.0.0.1:$port/" &&
    owns_listener "$pid" "$(port_listeners)" && [[ "$(pm2 pid "$app_name")" == "$pid" ]]; then
    healthy=1
    break
  fi
  sleep 1
done
(( healthy )) || fail "PM2 app $app_name did not serve HTTP on port $port"
pm2 save
printf 'Deployed %s\n' "$(git rev-parse --short HEAD)"
