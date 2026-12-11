import { Link } from '@adonisjs/inertia/react'
import { useForm, usePage } from '@inertiajs/react'
import { CircleAlert, CircleCheck } from 'lucide-react'
import FlashToasts from '~/components/flash_toasts'
import { revocationReasons } from '~/console/identity_tools'
import { timestamp } from '~/console/model'
import { IdentityShell } from '~/storefront/identity_shell'
import { revocationStatuses } from './license_revocations'

const sourceNames: Record<string, string> = {
  purchase: 'Покупка у вітрині за баланс',
  activation_key: 'Активація ліцензійним ключем',
  free_claim: 'Безкоштовне отримання',
  developer_grant: 'Видано розробником',
  admin_grant: 'Видано адміністратором',
}

export default function RevocationDetail(data: {
  id: number
  projectId: number
  title: string
  status: string
  developer: string | null
  buyerName: string | null
  maskedKey: string | null
  licenseId: string | null
  licenseSource: string | null
  reason: string
  description: string
  evidence: string | null
  appealStatus: string | null
  appealDescription: string | null
  owner: boolean
  buyer: boolean
  moderator: boolean
  isOwnModerationConflict?: boolean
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
      <FlashToasts />
      <div className="sf-personal-tabs">
        <Link
          className="dg-button"
          href={data.moderator ? '/moderation/license-revocations' : '/license-revocations'}
        >
          Усі заявки
        </Link>
        {data.owner && (
          <Link
            className="dg-button"
            href={`/developers/console/projects/${data.projectId}/licenses`}
          >
            До ліцензій проєкту
          </Link>
        )}
      </div>

      {flash.error && (
        <div className="sf-alert" data-kind="error" role="alert">
          <CircleAlert size={18} aria-hidden />
          <span>{flash.error}</span>
        </div>
      )}
      {flash.success && (
        <div className="sf-alert" data-kind="success" role="status">
          <CircleCheck size={18} aria-hidden />
          <span>{flash.success}</span>
        </div>
      )}

      {data.isOwnModerationConflict && pending && (
        <div className="sf-alert" role="status">
          <CircleAlert size={18} aria-hidden />
          <span>
            Ви пов’язані з цією ліцензією як розробник або власник — з міркувань неупередженості
            модераторське рішення ухвалює інший модератор платформи.
          </span>
        </div>
      )}

      <section className="sf-personal-panel">
        <div className="sf-panel-head">
          <h2>Статус: {revocationStatuses[data.status] ?? data.status}</h2>
          <span className="sf-status-pill">
            Причина: {revocationReasons[data.reason as keyof typeof revocationReasons] ?? data.reason}
          </span>
        </div>

        <dl className="sf-purchase-breakdown">
          <div>
            <dt>Проєкт</dt>
            <dd>{data.title}</dd>
          </div>
          {data.developer && (
            <div>
              <dt>Ініціатор (розробник)</dt>
              <dd>{data.developer}</dd>
            </div>
          )}
          {data.buyerName && (
            <div>
              <dt>Власник ліцензії</dt>
              <dd>{data.buyerName}</dd>
            </div>
          )}
          {data.licenseSource && (
            <div>
              <dt>Джерело ліцензії</dt>
              <dd>{sourceNames[data.licenseSource] ?? data.licenseSource}</dd>
            </div>
          )}
          {data.licenseId && (
            <div>
              <dt>ID ліцензії</dt>
              <dd>
                <code>{data.licenseId}</code>
              </dd>
            </div>
          )}
          {data.maskedKey && (
            <div>
              <dt>Ліцензійний ключ</dt>
              <dd>
                <code>{data.maskedKey}</code>
              </dd>
            </div>
          )}
        </dl>

        <div>
          <h3>Детальний опис ситуації від розробника</h3>
          <p className="sf-real-description" style={{ marginTop: 6 }}>
            {data.description}
          </p>
        </div>

        {data.evidence && (
          <div>
            <a
              className="dg-button"
              href={data.evidence}
              target="_blank"
              rel="noreferrer"
            >
              Відкрити підтверджувальний матеріал
            </a>
          </div>
        )}

        {data.appealDescription && (
          <div className="sf-purchase-product">
            <strong>
              Апеляція покупця ·{' '}
              {data.appealStatus === 'pending'
                ? 'Очікує розгляду модератором'
                : revocationStatuses['appeal_' + data.appealStatus] ?? data.appealStatus}
            </strong>
            <p className="sf-real-description">{data.appealDescription}</p>
          </div>
        )}
      </section>

      <section className="sf-personal-panel">
        <h2>Історія розгляду</h2>
        <ul className="sf-library-list">
          {data.events.map((event) => (
            <li key={event.id}>
              <div className="sf-message-meta">
                <strong>{revocationStatuses[event.action] ?? event.action}</strong>
                <small>
                  {timestamp(event.at)}
                  {event.actor ? ` · Модератор/учасник #${event.actor}` : ''}
                </small>
              </div>
              {event.note && (
                <p className="sf-real-description" style={{ marginTop: 6 }}>
                  {event.note}
                </p>
              )}
            </li>
          ))}
        </ul>
      </section>

      {actions.length > 0 && (
        <form
          className="sf-personal-panel sf-personal-form"
          onSubmit={(event) => {
            event.preventDefault()
            form.patch(path, { preserveScroll: true, onSuccess: () => form.reset() })
          }}
        >
          <h2>{data.moderator ? 'Рішення модератора' : 'Дії із заявкою'}</h2>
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
                  {revocationStatuses[action] ?? action}
                </option>
              ))}
            </select>
          </label>
          <label>
            Коментар / обґрунтування рішення
            <textarea
              rows={3}
              required
              maxLength={3000}
              placeholder="Поясніть ухвалене рішення або надайте запитані модератором уточнення…"
              value={form.data.note}
              onChange={(event) => form.setData('note', event.target.value)}
            />
          </label>
          {Object.values(form.errors).map((error) => (
            <p role="alert" className="sf-error-inline" key={error}>
              {error}
            </p>
          ))}
          <button className="dg-button dg-primary" disabled={form.processing}>
            Підтвердити дію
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
          <h2>Подати апеляцію на відкликання ліцензії</h2>
          <p className="sf-muted-note">
            Якщо ви вважаєте відкликання помилковим або необґрунтованим, детально опишіть обставини
            для незалежної перевірки модераторами Дігеймс.
          </p>
          <label>
            Обґрунтування апеляції (мінімум 20 символів)
            <textarea
              required
              minLength={20}
              maxLength={3000}
              rows={4}
              value={appeal.data.description}
              onChange={(event) => appeal.setData('description', event.target.value)}
            />
          </label>
          {appeal.errors.description && (
            <p role="alert" className="sf-error-inline">
              {appeal.errors.description}
            </p>
          )}
          <button className="dg-button dg-primary" disabled={appeal.processing}>
            Надіслати апеляцію
          </button>
        </form>
      )}
    </IdentityShell>
  )
}
