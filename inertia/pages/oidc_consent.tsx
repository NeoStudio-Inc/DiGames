import { useForm } from '@inertiajs/react'
import { IdentityShell, scopeLabels } from '~/storefront/identity_shell'

export default function Consent({
  uid,
  name,
  developer,
  icon,
  scopes,
}: {
  uid: string
  name: string
  developer: string
  icon: string | null
  scopes: string[]
}) {
  const form = useForm({ approve: true })
  function answer(approve: boolean) {
    form.transform(() => ({ approve }))
    form.post('/oauth/interaction/' + uid)
  }
  return (
    <IdentityShell title="Дозволити доступ через DGames ID?">
      <section className="sf-personal-panel sf-personal-form">
        {icon && (
          <span className="sf-profile-avatar">
            <img src={icon} alt="" />
          </span>
        )}
        <h2>{name}</h2>
        {developer && <p>Розробник · {developer}</p>}
        <ul>
          {scopes.map((scope) => (
            <li key={scope}>{scopeLabels[scope] ?? scope}</li>
          ))}
        </ul>
        <div className="sf-quick">
          <button
            className="dg-button dg-primary"
            disabled={form.processing}
            onClick={() => answer(true)}
          >
            Дозволити
          </button>
          <button className="dg-button" disabled={form.processing} onClick={() => answer(false)}>
            Відхилити
          </button>
        </div>
      </section>
    </IdentityShell>
  )
}
