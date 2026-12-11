import { Link } from '@adonisjs/inertia/react'
import { useForm, usePage } from '@inertiajs/react'
import { IdentityShell } from '~/storefront/identity_shell'
import { revocationStatuses } from './license_revocations'

export default function RevocationDetail(data: {
  id: number
  title: string
  status: string
  developer: string | null
  maskedKey: string
  licenseId: string | null
  reason: string
  description: string
  evidence: string | null
  appealStatus: string | null
  appealDescription: string | null
  owner: boolean
  buyer: boolean
  moderator: boolean
  events: { id: number; action: string; note: string | null; at: string; actor: number | null }[]
}) {
  const path = '/license-revocations/' + data.id
  const { flash } = usePage()
  const form = useForm({ action: '', note: '' })
  const appeal = useForm({ description: '' })
  const pending = ['pending_review', 'under_review', 'requires_information'].includes(data.status)
  const actions = data.moderator
    ? data.appealStatus === 'pending'
      ? ['appeal_approved', 'appeal_rejected']
      : pending
        ? ['under_review', 'requires_information', 'approved', 'rejected', 'comment']
        : []
    : data.owner && pending
      ? ['cancelled', ...(data.status === 'requires_information' ? ['provide_information'] : [])]
      : []
  return (
    <IdentityShell title={`Заявка №${data.id} · ${data.title}`}>
      <Link href={data.moderator ? '/moderation/license-revocations' : '/license-revocations'}>
        До заявок
      </Link>
      {(flash.success || flash.error) && (
        <p role={flash.error ? 'alert' : 'status'}>{flash.error || flash.success}</p>
      )}
      <section className="sf-personal-panel sf-personal-form">
        <h2>{revocationStatuses[data.status]}</h2>
        <p>
          {data.developer} · {data.maskedKey}
        </p>
        {data.licenseId && <p>Ліцензія · {data.licenseId}</p>}
        <p className="sf-real-description">{data.description}</p>
        {data.evidence && (
          <a href={data.evidence} target="_blank" rel="noreferrer">
            Підтверджувальний матеріал
          </a>
        )}
        {data.appealDescription && (
          <>
            <h2>
              Апеляція ·{' '}
              {data.appealStatus === 'pending'
                ? 'Очікує розгляду'
                : revocationStatuses[data.appealStatus ?? '']}
            </h2>
            <p className="sf-real-description">{data.appealDescription}</p>
          </>
        )}
      </section>
      <section className="sf-personal-panel">
        <h2>Історія розгляду</h2>
        <ol>
          {data.events.map((event) => (
            <li key={event.id}>
              <strong>{revocationStatuses[event.action]}</strong> · {event.at}
              {event.actor ? ` · користувач №${event.actor}` : ''}
              {event.note && <p className="sf-real-description">{event.note}</p>}
            </li>
          ))}
        </ol>
      </section>
      {actions.length > 0 && (
        <form
          className="sf-personal-panel sf-personal-form"
          onSubmit={(event) => {
            event.preventDefault()
            form.patch(path, { preserveScroll: true, onSuccess: () => form.reset() })
          }}
        >
          <label>
            Дія
            <select
              required
              value={form.data.action}
              onChange={(event) => form.setData('action', event.target.value)}
            >
              <option value="">Оберіть дію</option>
              {actions.map((action) => (
                <option key={action} value={action}>
                  {revocationStatuses[action]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Обґрунтування
            <textarea
              rows={3}
              required
              maxLength={3000}
              value={form.data.note}
              onChange={(event) => form.setData('note', event.target.value)}
            />
          </label>
          {Object.values(form.errors).map((error) => (
            <p role="alert" key={error}>
              {error}
            </p>
          ))}
          <button className="dg-button dg-primary" disabled={form.processing}>
            Зберегти
          </button>
        </form>
      )}
      {data.buyer && data.status === 'approved' && !data.appealStatus && (
        <form
          className="sf-personal-panel sf-personal-form"
          onSubmit={(event) => {
            event.preventDefault()
            appeal.post(path + '/appeal')
          }}
        >
          <label>
            Обґрунтування апеляції
            <textarea
              required
              minLength={20}
              maxLength={3000}
              rows={3}
              value={appeal.data.description}
              onChange={(event) => appeal.setData('description', event.target.value)}
            />
          </label>
          {appeal.errors.description && <p role="alert">{appeal.errors.description}</p>}
          <button className="dg-button dg-primary" disabled={appeal.processing}>
            Подати апеляцію
          </button>
        </form>
      )}
    </IdentityShell>
  )
}
