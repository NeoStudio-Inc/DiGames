import { Link } from '@adonisjs/inertia/react'
import { IdentityShell, scopeLabels } from '~/storefront/identity_shell'

export default function OidcConnections({
  connections,
}: {
  connections: {
    id: string
    name: string
    updatedAt: number
    lastUsedAt: number | null
    scopes: string[]
  }[]
}) {
  return (
    <IdentityShell title="Підключені застосунки">
      <Link href="/profile">До налаштувань профілю</Link>
      {!connections.length && <p>Підключених застосунків поки немає.</p>}
      {connections.map((connection) => (
        <article className="sf-personal-panel sf-personal-form" key={connection.id}>
          <h2>{connection.name}</h2>
          <p>
            Дозволи оновлено ·{' '}
            {new Intl.DateTimeFormat('uk-UA', { dateStyle: 'medium' }).format(
              connection.updatedAt * 1000
            )}
          </p>
          {connection.lastUsedAt && (
            <p>
              Остання перевірка ліцензії ·{' '}
              {new Intl.DateTimeFormat('uk-UA', { dateStyle: 'medium', timeStyle: 'short' }).format(
                connection.lastUsedAt * 1000
              )}
            </p>
          )}
          <ul>
            {connection.scopes.map((scope) => (
              <li key={scope}>{scopeLabels[scope] ?? scope}</li>
            ))}
          </ul>
          <Link
            className="dg-button"
            href={'/profile/connections/' + connection.id}
            method="delete"
            as="button"
          >
            Відкликати доступ
          </Link>
        </article>
      ))}
    </IdentityShell>
  )
}
