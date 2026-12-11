import { Link } from '@adonisjs/inertia/react'
import { ConsoleShell } from '~/console/layout'
import { moderationMenu } from '~/console/moderation_menu'
import { IdentityShell } from '~/storefront/identity_shell'

export const revocationStatuses: Record<string, string> = {
  pending_review: 'Очікує розгляду',
  under_review: 'На розгляді',
  requires_information: 'Потрібні уточнення',
  approved: 'Схвалено',
  rejected: 'Відхилено',
  cancelled: 'Скасовано',
  provide_information: 'Надано уточнення',
  comment: 'Службовий коментар',
  appeal_approved: 'Апеляцію схвалено',
  appeal_rejected: 'Апеляцію відхилено',
}

export default function Revocations({
  requests,
  moderation,
  page,
  lastPage,
}: {
  requests: { id: number; title: string; status: string; appealStatus: string | null }[]
  moderation: boolean
  page: number
  lastPage: number
}) {
  const base = moderation ? '/moderation/license-revocations' : '/license-revocations'
  const title = 'Відкликання ліцензій'
  const content = (
    <section className="sf-personal-panel">
      {!requests.length && <p>Заявок поки немає.</p>}
      <ul className="sf-library-list">
        {requests.map((request) => (
          <li key={request.id}>
            <Link href={'/license-revocations/' + request.id}>
              №{request.id} · {request.title}
            </Link>
            <p>
              {revocationStatuses[request.status]}
              {request.appealStatus === 'pending' && ' · Апеляція очікує розгляду'}
            </p>
          </li>
        ))}
      </ul>
      {lastPage > 1 && (
        <nav className="sf-personal-tabs" aria-label="Сторінки">
          {page > 1 && <Link href={base + '?page=' + (page - 1)}>Попередня</Link>}
          <span>
            {page} / {lastPage}
          </span>
          {page < lastPage && <Link href={base + '?page=' + (page + 1)}>Наступна</Link>}
        </nav>
      )}
    </section>
  )
  return moderation ? (
    <ConsoleShell title={title} moderation menu={moderationMenu}>
      {content}
    </ConsoleShell>
  ) : (
    <IdentityShell title={title}>{content}</IdentityShell>
  )
}
