import { Link } from '@adonisjs/inertia/react'
import { Card, Space, Table, Tag, Typography } from 'antd'
import { ActionLink } from '~/console/action_link'
import { revocationReasons } from '~/console/identity_tools'
import { ConsoleShell } from '~/console/layout'
import { timestamp } from '~/console/model'
import { moderationMenu } from '~/console/moderation_menu'
import { Heading } from '~/console/ui'
import { IdentityShell } from '~/storefront/identity_shell'

export const revocationStatuses: Record<string, string> = {
  pending_review: 'Очікує розгляду',
  under_review: 'На розгляді',
  requires_information: 'Потрібні уточнення',
  approved: 'Схвалено (відкликано)',
  rejected: 'Відхилено',
  cancelled: 'Скасовано розробником',
  provide_information: 'Надано уточнення',
  comment: 'Службовий коментар',
  appeal_approved: 'Апеляцію схвалено (відновлено)',
  appeal_rejected: 'Апеляцію відхилено',
}

const statusColors: Record<string, string> = {
  pending_review: 'gold',
  under_review: 'processing',
  requires_information: 'warning',
  approved: 'error',
  rejected: 'default',
  cancelled: 'default',
}

type RevocationListItem = {
  id: number
  projectId: number
  title: string
  reason: string
  status: string
  appealStatus: string | null
  maskedKey: string | null
  licenseId: string | null
  licenseSource: string | null
  buyerName: string | null
  createdAt: string
}

export default function Revocations({
  requests,
  moderation,
  page,
  lastPage,
}: {
  requests: RevocationListItem[]
  moderation: boolean
  page: number
  lastPage: number
}) {
  const base = moderation ? '/moderation/license-revocations' : '/license-revocations'
  const title = 'Відкликання ліцензій'

  if (moderation) {
    return (
      <ConsoleShell title={title} moderation menu={moderationMenu}>
        <Heading
          title={title}
          subtitle="Розгляд обґрунтованих заявок розробників на відкликання ліцензійних копій та ключів, а також апеляцій гравців."
        />
        <Card>
          <Table<RevocationListItem>
            rowKey="id"
            dataSource={requests}
            scroll={{ x: 860 }}
            pagination={false}
            locale={{ emptyText: 'Заявок на відкликання поки немає.' }}
            columns={[
              { title: '№', render: (_, item) => `№${item.id}`, width: 80 },
              {
                title: 'Проєкт та отримувач',
                render: (_, item) => (
                  <div>
                    <strong>{item.title}</strong>
                    <div>
                      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                        {item.buyerName ?? 'Неактивований ключ'}
                        {item.maskedKey ? ` · ${item.maskedKey}` : ' · Покупка / ліцензія'}
                      </Typography.Text>
                    </div>
                  </div>
                ),
              },
              {
                title: 'Причина',
                render: (_, item) =>
                  revocationReasons[item.reason as keyof typeof revocationReasons] ?? item.reason,
              },
              {
                title: 'Стан',
                render: (_, item) => (
                  <Space direction="vertical" size={2}>
                    <Tag color={statusColors[item.status] ?? 'default'}>
                      {revocationStatuses[item.status] ?? item.status}
                    </Tag>
                    {item.appealStatus === 'pending' && (
                      <Tag color="purple">Апеляція очікує розгляду</Tag>
                    )}
                  </Space>
                ),
              },
              { title: 'Створено', render: (_, item) => timestamp(item.createdAt) },
              {
                title: 'Дії',
                width: 130,
                render: (_, item) => (
                  <ActionLink href={`/license-revocations/${item.id}`}>Розглянути</ActionLink>
                ),
              },
            ]}
          />
          {lastPage > 1 && (
            <Space style={{ marginTop: 16 }}>
              {page > 1 && <ActionLink href={`${base}?page=${page - 1}`}>Попередня</ActionLink>}
              <Typography.Text>
                {page} / {lastPage}
              </Typography.Text>
              {page < lastPage && (
                <ActionLink href={`${base}?page=${page + 1}`}>Наступна</ActionLink>
              )}
            </Space>
          )}
        </Card>
      </ConsoleShell>
    )
  }

  return (
    <IdentityShell title={title}>
      <div className="sf-personal-tabs">
        <Link className="dg-button" href="/library">
          До бібліотеки
        </Link>
        <Link className="dg-button" href="/developers/console">
          Кабінет розробника
        </Link>
      </div>
      <section className="sf-personal-panel">
        <h2>Ваші заявки та рішення щодо ліцензій</h2>
        {!requests.length ? (
          <p className="sf-muted-note">Заявок або рішень щодо відкликання поки немає.</p>
        ) : (
          <ul className="sf-library-list">
            {requests.map((request) => (
              <li key={request.id} className="sf-library-item">
                <div className="sf-library-title">
                  <Link href={'/license-revocations/' + request.id}>
                    <strong>
                      Заявка №{request.id} · {request.title}
                    </strong>
                  </Link>
                  <small className="sf-muted-note">
                    Причина:{' '}
                    {revocationReasons[request.reason as keyof typeof revocationReasons] ??
                      request.reason}
                    {request.buyerName ? ` · Користувач: ${request.buyerName}` : ''}
                  </small>
                </div>
                <div className="sf-personal-tabs">
                  <span className="sf-status-pill">
                    {revocationStatuses[request.status] ?? request.status}
                    {request.appealStatus === 'pending' ? ' · Апеляція' : ''}
                  </span>
                  <Link className="dg-button" href={'/license-revocations/' + request.id}>
                    Детальніше
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
        {lastPage > 1 && (
          <nav className="sf-personal-tabs" aria-label="Сторінки">
            {page > 1 && (
              <Link className="dg-button" href={base + '?page=' + (page - 1)}>
                Попередня
              </Link>
            )}
            <span>
              {page} / {lastPage}
            </span>
            {page < lastPage && (
              <Link className="dg-button" href={base + '?page=' + (page + 1)}>
                Наступна
              </Link>
            )}
          </nav>
        )}
      </section>
    </IdentityShell>
  )
}
