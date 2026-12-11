import { Link } from '@adonisjs/inertia/react'
import { router, useForm, usePage } from '@inertiajs/react'
import { Check, CircleAlert, CircleCheck, X } from 'lucide-react'
import { useState } from 'react'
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
  events: { id: number; action: string; note: string | null; at: string; actor: number | null }[]
}) {
  const path = '/license-revocations/' + data.id
  const { flash } = usePage()
  const [modNote, setModNote] = useState('')
  const [modError, setModError] = useState('')
  const [modBusy, setModBusy] = useState(false)
  const [ownerNote, setOwnerNote] = useState('')
  const [ownerBusy, setOwnerBusy] = useState(false)
  const appeal = useForm({ description: '' })

  const pending = ['pending_review', 'under_review', 'requires_information'].includes(data.status)
  const canModerateDecision = data.moderator && pending
  const canModerateAppeal = data.moderator && data.appealStatus === 'pending'

  function submitModeration(action: string, defaultNote?: string) {
    const note = modNote.trim() || defaultNote || ''
    if (!note) {
      setModError('Вкажіть коментар або обґрунтування рішення.')
      return
    }
    setModError('')
    setModBusy(true)
    router.patch(
      path,
      { action, note },
      {
        preserveScroll: true,
        onSuccess: () => setModNote(''),
        onFinish: () => setModBusy(false),
      }
    )
  }

  function submitOwnerAction(action: 'cancelled' | 'provide_information') {
    const note =
      ownerNote.trim() ||
      (action === 'cancelled' ? 'Заявку скасовано розробником.' : '')
    if (!note) return
    setOwnerBusy(true)
    router.patch(
      path,
      { action, note },
      {
        preserveScroll: true,
        onSuccess: () => setOwnerNote(''),
        onFinish: () => setOwnerBusy(false),
      }
    )
  }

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
            <a className="dg-button" href={data.evidence} target="_blank" rel="noreferrer">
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
                : (revocationStatuses['appeal_' + data.appealStatus] ?? data.appealStatus)}
            </strong>
            <p className="sf-real-description">{data.appealDescription}</p>
          </div>
        )}
      </section>

      {/* Панель рішень модератора */}
      {(canModerateDecision || canModerateAppeal) && (
        <section className="sf-personal-panel sf-personal-form">
          <h2>{canModerateAppeal ? 'Розгляд апеляції модератором' : 'Рішення модератора'}</h2>
          <p className="sf-muted-note">
            {canModerateAppeal
              ? 'Схвалення апеляції поверне ліцензію гравцю; відхилення залишить відкликання в силі.'
              : 'Схвалення заявки негайно відкликає ліцензію (та ключ) у гравця. Відхилення залишає ліцензію активною.'}
          </p>
          <label>
            Коментар / обґрунтування рішення
            <textarea
              rows={3}
              maxLength={3000}
              placeholder="Вкажіть причину схвалення, відхилення або запит на уточнення…"
              value={modNote}
              onChange={(event) => {
                setModNote(event.target.value)
                if (modError) setModError('')
              }}
            />
          </label>
          {modError && (
            <p role="alert" className="sf-error-inline">
              {modError}
            </p>
          )}
          <div className="sf-personal-tabs">
            {canModerateAppeal ? (
              <>
                <button
                  type="button"
                  className="dg-button dg-primary"
                  disabled={modBusy}
                  onClick={() =>
                    submitModeration('appeal_approved', 'Апеляцію схвалено, ліцензію відновлено.')
                  }
                >
                  <Check size={16} aria-hidden /> Схвалити апеляцію (відновити ліцензію)
                </button>
                <button
                  type="button"
                  className="dg-button"
                  disabled={modBusy}
                  onClick={() => submitModeration('appeal_rejected', 'Апеляцію відхилено.')}
                >
                  <X size={16} aria-hidden /> Відхилити апеляцію
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="dg-button dg-primary"
                  style={{ background: '#dc2626', borderColor: '#dc2626', color: '#fff' }}
                  disabled={modBusy}
                  onClick={() =>
                    submitModeration(
                      'approved',
                      'Заявку підтверджено модератором, ліцензію відкликано.'
                    )
                  }
                >
                  <Check size={16} aria-hidden /> Схвалити (відкликати ліцензію)
                </button>
                <button
                  type="button"
                  className="dg-button"
                  disabled={modBusy}
                  onClick={() =>
                    submitModeration(
                      'rejected',
                      'Заявку відхилено модератором — підстав для відкликання недостатньо.'
                    )
                  }
                >
                  <X size={16} aria-hidden /> Відхилити заявку (залишити ліцензію)
                </button>
                <button
                  type="button"
                  className="dg-button"
                  disabled={modBusy}
                  onClick={() => submitModeration('requires_information')}
                >
                  Запросити уточнення
                </button>
                {data.status === 'pending_review' && (
                  <button
                    type="button"
                    className="dg-button"
                    disabled={modBusy}
                    onClick={() =>
                      submitModeration('under_review', 'Заявку взято в роботу модератором.')
                    }
                  >
                    Взяти на розгляд
                  </button>
                )}
              </>
            )}
          </div>
        </section>
      )}

      {/* Дії розробника щодо власної заявки */}
      {data.owner && pending && (
        <section className="sf-personal-panel sf-personal-form">
          <h2>Дії розробника</h2>
          {data.status === 'requires_information' && (
            <>
              <label>
                Додаткові уточнення для модератора
                <textarea
                  rows={3}
                  maxLength={3000}
                  placeholder="Надайте інформацію, яку запросив модератор…"
                  value={ownerNote}
                  onChange={(event) => setOwnerNote(event.target.value)}
                />
              </label>
              <button
                type="button"
                className="dg-button dg-primary"
                disabled={ownerBusy || !ownerNote.trim()}
                onClick={() => submitOwnerAction('provide_information')}
              >
                Надіслати уточнення
              </button>
            </>
          )}
          <div>
            <button
              type="button"
              className="dg-button"
              disabled={ownerBusy}
              onClick={() => submitOwnerAction('cancelled')}
            >
              Скасувати власну заявку
            </button>
          </div>
        </section>
      )}

      <section className="sf-personal-panel">
        <h2>Історія розгляду</h2>
        <ul className="sf-library-list">
          {data.events.map((event) => (
            <li key={event.id}>
              <div className="sf-message-meta">
                <strong>{revocationStatuses[event.action] ?? event.action}</strong>
                <small>
                  {timestamp(event.at)}
                  {event.actor ? ` · Учасник #${event.actor}` : ''}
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
