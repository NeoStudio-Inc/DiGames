import { Link } from '@adonisjs/inertia/react'
import { router } from '@inertiajs/react'
import {
  Alert,
  Avatar,
  Button,
  Card,
  Checkbox,
  Form,
  Input,
  Modal,
  Select,
  Space,
  Table,
  Tag,
  Typography,
} from 'antd'
import { useState } from 'react'
import { ActionLink } from './action_link'
import { revocationReasons } from './identity_tools'
import { day, hryvnia, timestamp } from './model'
import { projectHref } from './project_ui'
import { Heading } from './ui'

export type RevocationBrief = {
  id: number
  status: string
  reason: string
}

export type ConsoleLicenseItem = {
  id: string
  userId: number
  userName: string
  publicProfile: boolean
  source: 'free_claim' | 'purchase' | 'activation_key' | 'developer_grant' | 'admin_grant'
  paidAmountUah: number | null
  maskedKey: string | null
  batchName: string | null
  type: 'permanent' | 'temporary'
  status: 'active' | 'expired' | 'suspended' | 'revoked'
  issuedAt: string
  expiresAt: string | null
  revokedAt: string | null
  revocationReason: string | null
  request: RevocationBrief | null
}

export type ConsoleLicensesPayload = {
  summary: {
    total: number
    purchasedCount: number
    keyCount: number
    freeCount: number
    activeCount: number
    revokedCount: number
    pendingRevocationCount: number
    revenueUah: number
  }
  items: ConsoleLicenseItem[]
}

export type ConsoleProjectUserItem = {
  id: number
  name: string
  publicProfile: boolean
  licenseId: string | null
  licenseStatus: 'active' | 'expired' | 'suspended' | 'revoked' | null
  licenseSource: ConsoleLicenseItem['source'] | null
  paidAmountUah: number | null
  revocationRequest: RevocationBrief | null
  hasDgamesId: boolean
  dgamesIdLastUsedAt: string | null
  reviewRating: number | null
  reviewStatus: string | null
  firstSeenAt: string
}

export type ConsoleProjectUsersPayload = {
  summary: {
    totalUsers: number
    activeLicenseHolders: number
    paidBuyers: number
    dgamesIdConnected: number
    reviewers: number
  }
  items: ConsoleProjectUserItem[]
}

const sourceLabels: Record<ConsoleLicenseItem['source'], string> = {
  purchase: 'Покупка у вітрині',
  activation_key: 'Ключ активації',
  free_claim: 'Безкоштовне отримання',
  developer_grant: 'Видано розробником',
  admin_grant: 'Видано адміністратором',
}

const statusMeta: Record<ConsoleLicenseItem['status'], { label: string; color: string }> = {
  active: { label: 'Активна', color: 'success' },
  expired: { label: 'Прострочена', color: 'default' },
  suspended: { label: 'Призупинена', color: 'warning' },
  revoked: { label: 'Відкликана', color: 'error' },
}

const pendingRequestStatuses = ['pending_review', 'under_review', 'requires_information']

function canRequestRevocation(
  status: ConsoleLicenseItem['status'] | null,
  request: RevocationBrief | null
) {
  if (!status || status === 'revoked') return false
  if (!request) return true
  return ['rejected', 'cancelled'].includes(request.status)
}

function RevokeLicenseModal({
  projectId,
  target,
  returnTo,
  onClose,
}: {
  projectId: number
  target: { licenseId: string; userName: string; sourceLabel: string } | null
  returnTo: 'licenses' | 'users'
  onClose: () => void
}) {
  const [busy, setBusy] = useState(false)

  return (
    <Modal
      title="Заявка на відкликання ліцензії (через модерацію)"
      open={!!target}
      onCancel={() => !busy && onClose()}
      footer={null}
      destroyOnHidden
    >
      {target && (
        <Space direction="vertical" size="middle" style={{ width: '100%' }}>
          <Alert
            type="warning"
            showIcon
            message="Пряме відкликання недоступне"
            description="Розробник не може скасувати ліцензію користувача без перевірки. Заявка надійде модераторам Дігеймс: вкажіть точну причину та детально опишіть обставини. Покупець матиме право подати апеляцію."
          />
          <div>
            <Typography.Text strong>{target.userName}</Typography.Text>
            <div>
              <Typography.Text type="secondary">
                {target.sourceLabel} · Ліцензія:{' '}
              </Typography.Text>
              <Typography.Text code>{target.licenseId}</Typography.Text>
            </div>
          </div>
          <Form
            layout="vertical"
            onFinish={(values) => {
              setBusy(true)
              router.post(
                `${projectHref(projectId, 'licenses')}/${target.licenseId}/revocation`,
                {
                  reason: values.reason,
                  description: String(values.description ?? '').trim(),
                  evidence: String(values.evidence ?? '').trim() || undefined,
                  confirmed: true,
                  returnTo,
                },
                {
                  preserveScroll: true,
                  onSuccess: () => onClose(),
                  onFinish: () => setBusy(false),
                }
              )
            }}
          >
            <Form.Item
              name="reason"
              label="Причина відкликання"
              rules={[{ required: true, message: 'Оберіть причину відкликання.' }]}
            >
              <Select
                placeholder="Оберіть причину"
                options={Object.entries(revocationReasons).map(([value, label]) => ({
                  value,
                  label,
                }))}
              />
            </Form.Item>
            <Form.Item
              name="description"
              label="Детальний опис ситуації"
              extra="Мінімум 20 символів: опишіть факти, дату події, характер порушення або повернення."
              rules={[
                { required: true, message: 'Детально опишіть ситуацію.' },
                { min: 20, message: 'Опис має містити щонайменше 20 символів.' },
              ]}
            >
              <Input.TextArea
                rows={4}
                maxLength={3000}
                showCount
                placeholder="Наприклад: зафіксовано шахрайське використання / узгоджене повернення коштів за зверненням покупця…"
              />
            </Form.Item>
            <Form.Item
              name="evidence"
              label="Посилання на докази / матеріали (необов’язково)"
              rules={[{ type: 'url', message: 'Вкажіть коректну URL-адресу з https:// або http://.' }]}
            >
              <Input placeholder="https://..." maxLength={1500} />
            </Form.Item>
            <Form.Item
              name="confirmed"
              valuePropName="checked"
              rules={[
                {
                  validator: (_, value) =>
                    value
                      ? Promise.resolve()
                      : Promise.reject(new Error('Підтвердьте достовірність наведених даних.')),
                },
              ]}
            >
              <Checkbox>
                Підтверджую достовірність інформації та погоджуюсь на перевірку модератором
              </Checkbox>
            </Form.Item>
            <Space wrap>
              <Button type="primary" htmlType="submit" loading={busy}>
                Надіслати на модерацію
              </Button>
              <Button htmlType="button" disabled={busy} onClick={onClose}>
                Скасувати
              </Button>
            </Space>
          </Form>
        </Space>
      )}
    </Modal>
  )
}

export function ProjectLicenses({
  projectId,
  data,
}: {
  projectId: number
  data: ConsoleLicensesPayload
}) {
  const [search, setSearch] = useState('')
  const [source, setSource] = useState('')
  const [status, setStatus] = useState('')
  const [revoking, setRevoking] = useState<{
    licenseId: string
    userName: string
    sourceLabel: string
  } | null>(null)

  const query = search.trim().toLocaleLowerCase('uk')
  const filtered = data.items.filter((item) => {
    const isPendingRevoke =
      item.request !== null && pendingRequestStatuses.includes(item.request.status)
    if (source && item.source !== source) return false
    if (status === 'pending_revocation' && !isPendingRevoke) return false
    if (status && status !== 'pending_revocation' && item.status !== status) return false
    if (!query) return true
    return (
      item.userName.toLocaleLowerCase('uk').includes(query) ||
      item.id.toLowerCase().includes(query) ||
      `#${item.userId}`.includes(query) ||
      (item.maskedKey ?? '').toLowerCase().includes(query)
    )
  })

  return (
    <>
      <Heading
        title="Ліцензії"
        subtitle="Усі куплені, активовані за ключем та безкоштовно отримані ліцензійні копії продукту."
      >
        <ActionLink href={projectHref(projectId, 'license-keys')}>Ліцензійні ключі</ActionLink>
        <ActionLink href="/license-revocations">Заявки на відкликання</ActionLink>
      </Heading>

      <Alert
        type="info"
        showIcon
        message="Як працює захист ліцензій у Дігеймс"
        description="Ліцензія засвідчує право конкретного гравця на завантаження та запуск вашого продукту. Відкликати видану ліцензію в односторонньому порядку неможливо — натисніть «Запросити відкликання», вкажіть причину й опис ситуації для розгляду модераторами."
      />

      <div className="dc-grid dc-three">
        <Card size="small">
          <Typography.Text type="secondary">Усього видано копій</Typography.Text>
          <Typography.Title level={3} style={{ margin: 0 }}>
            {data.summary.total}
          </Typography.Title>
          <Typography.Text type="secondary">
            Активних: {data.summary.activeCount}
          </Typography.Text>
        </Card>
        <Card size="small">
          <Typography.Text type="secondary">Куплені у вітрині</Typography.Text>
          <Typography.Title level={3} style={{ margin: 0 }}>
            {data.summary.purchasedCount}
          </Typography.Title>
          <Typography.Text type="secondary">
            На суму {hryvnia(data.summary.revenueUah)}
          </Typography.Text>
        </Card>
        <Card size="small">
          <Typography.Text type="secondary">На модерації / Відкликані</Typography.Text>
          <Typography.Title level={3} style={{ margin: 0 }}>
            {data.summary.pendingRevocationCount} / {data.summary.revokedCount}
          </Typography.Title>
          <Typography.Text type="secondary">
            За ключами: {data.summary.keyCount}
          </Typography.Text>
        </Card>
      </div>

      <Card>
        <Space wrap style={{ marginBottom: 16 }}>
          <Input
            allowClear
            style={{ width: 250 }}
            placeholder="Пошук за гравцем, #ID або UUID…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <Select
            value={source}
            onChange={setSource}
            style={{ minWidth: 200 }}
            options={[
              { value: '', label: 'Усі джерела отримання' },
              { value: 'purchase', label: 'Покупка у вітрині' },
              { value: 'activation_key', label: 'Ключ активації' },
              { value: 'free_claim', label: 'Безкоштовне отримання' },
            ]}
          />
          <Select
            value={status}
            onChange={setStatus}
            style={{ minWidth: 210 }}
            options={[
              { value: '', label: 'Усі стани' },
              { value: 'active', label: 'Активні' },
              { value: 'pending_revocation', label: 'Очікують модерації' },
              { value: 'revoked', label: 'Відкликані' },
              { value: 'expired', label: 'Прострочені' },
            ]}
          />
        </Space>

        <Table<ConsoleLicenseItem>
          rowKey="id"
          dataSource={filtered}
          scroll={{ x: 960 }}
          pagination={{ pageSize: 15, hideOnSinglePage: true }}
          locale={{ emptyText: 'Виданих ліцензій поки немає.' }}
          columns={[
            {
              title: 'Користувач',
              render: (_, item) => (
                <div>
                  {item.publicProfile ? (
                    <Link href={`/users/${item.userId}`}>
                      <strong>{item.userName}</strong>
                    </Link>
                  ) : (
                    <strong>{item.userName}</strong>
                  )}
                  <div>
                    <Typography.Text type="secondary">ID #{item.userId}</Typography.Text>
                  </div>
                </div>
              ),
            },
            {
              title: 'Ліцензія (UUID)',
              render: (_, item) => (
                <Typography.Text copyable={{ text: item.id }} code>
                  {item.id.slice(0, 8)}…{item.id.slice(-4)}
                </Typography.Text>
              ),
            },
            {
              title: 'Джерело отримання',
              render: (_, item) => (
                <div>
                  <span>
                    {sourceLabels[item.source]}
                    {item.paidAmountUah !== null ? ` · ${hryvnia(item.paidAmountUah)}` : ''}
                  </span>
                  {item.maskedKey && (
                    <div>
                      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                        {item.maskedKey}
                        {item.batchName ? ` (${item.batchName})` : ''}
                      </Typography.Text>
                    </div>
                  )}
                </div>
              ),
            },
            {
              title: 'Видано / Термін',
              render: (_, item) => (
                <div>
                  <div>{timestamp(item.issuedAt)}</div>
                  <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                    {item.expiresAt ? `Діє до ${day(item.expiresAt)}` : 'Безстрокова'}
                  </Typography.Text>
                </div>
              ),
            },
            {
              title: 'Стан',
              render: (_, item) => {
                const isPending =
                  item.request !== null && pendingRequestStatuses.includes(item.request.status)
                return (
                  <Space direction="vertical" size={2}>
                    <Tag color={statusMeta[item.status].color}>{statusMeta[item.status].label}</Tag>
                    {isPending && <Tag color="gold">На розгляді модерації</Tag>}
                    {item.status === 'revoked' && item.revocationReason && (
                      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                        {revocationReasons[
                          item.revocationReason as keyof typeof revocationReasons
                        ] ?? item.revocationReason}
                      </Typography.Text>
                    )}
                  </Space>
                )
              },
            },
            {
              title: 'Дії',
              width: 200,
              render: (_, item) =>
                canRequestRevocation(item.status, item.request) ? (
                  <Button
                    size="small"
                    danger
                    onClick={() =>
                      setRevoking({
                        licenseId: item.id,
                        userName: `${item.userName} (#${item.userId})`,
                        sourceLabel:
                          sourceLabels[item.source] +
                          (item.paidAmountUah !== null ? ` · ${hryvnia(item.paidAmountUah)}` : ''),
                      })
                    }
                  >
                    Запросити відкликання
                  </Button>
                ) : item.request ? (
                  <Link href={`/license-revocations/${item.request.id}`}>
                    Заявка №{item.request.id}
                  </Link>
                ) : (
                  '—'
                ),
            },
          ]}
        />
      </Card>

      <RevokeLicenseModal
        projectId={projectId}
        target={revoking}
        returnTo="licenses"
        onClose={() => setRevoking(null)}
      />
    </>
  )
}

export function ProjectUsers({
  projectId,
  data,
}: {
  projectId: number
  data: ConsoleProjectUsersPayload
}) {
  const [search, setSearch] = useState('')
  const [segment, setSegment] = useState('')
  const [revoking, setRevoking] = useState<{
    licenseId: string
    userName: string
    sourceLabel: string
  } | null>(null)

  const query = search.trim().toLocaleLowerCase('uk')
  const filtered = data.items.filter((user) => {
    if (segment === 'paid' && user.licenseSource !== 'purchase') return false
    if (segment === 'active_license' && user.licenseStatus !== 'active') return false
    if (segment === 'dgames_id' && !user.hasDgamesId) return false
    if (segment === 'reviews' && user.reviewRating === null) return false
    if (!query) return true
    return (
      user.name.toLocaleLowerCase('uk').includes(query) || `#${user.id}`.includes(query)
    )
  })

  return (
    <>
      <Heading
        title="Користувачі проєкту"
        subtitle="Гравці та покупці, які придбали ліцензію, увійшли через DGames ID або залишили відгук."
      >
        <ActionLink href={projectHref(projectId, 'licenses')}>Ліцензії</ActionLink>
        <ActionLink href={projectHref(projectId, 'dgames-id')}>DGames ID</ActionLink>
      </Heading>

      <div className="dc-grid dc-three">
        <Card size="small">
          <Typography.Text type="secondary">Усього користувачів</Typography.Text>
          <Typography.Title level={3} style={{ margin: 0 }}>
            {data.summary.totalUsers}
          </Typography.Title>
          <Typography.Text type="secondary">
            З активною ліцензією: {data.summary.activeLicenseHolders}
          </Typography.Text>
        </Card>
        <Card size="small">
          <Typography.Text type="secondary">Покупці у вітрині</Typography.Text>
          <Typography.Title level={3} style={{ margin: 0 }}>
            {data.summary.paidBuyers}
          </Typography.Title>
          <Typography.Text type="secondary">
            Автори відгуків: {data.summary.reviewers}
          </Typography.Text>
        </Card>
        <Card size="small">
          <Typography.Text type="secondary">Авторизація DGames ID</Typography.Text>
          <Typography.Title level={3} style={{ margin: 0 }}>
            {data.summary.dgamesIdConnected}
          </Typography.Title>
          <Typography.Text type="secondary">Активні підключення OIDC</Typography.Text>
        </Card>
      </div>

      <Card>
        <Space wrap style={{ marginBottom: 16 }}>
          <Input
            allowClear
            style={{ width: 250 }}
            placeholder="Пошук за ім’ям або #ID…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <Select
            value={segment}
            onChange={setSegment}
            style={{ minWidth: 220 }}
            options={[
              { value: '', label: 'Усі користувачі' },
              { value: 'paid', label: 'Платні покупці' },
              { value: 'active_license', label: 'З активною ліцензією' },
              { value: 'dgames_id', label: 'Підключені через DGames ID' },
              { value: 'reviews', label: 'Залишили відгук' },
            ]}
          />
        </Space>

        <Table<ConsoleProjectUserItem>
          rowKey="id"
          dataSource={filtered}
          scroll={{ x: 920 }}
          pagination={{ pageSize: 15, hideOnSinglePage: true }}
          locale={{ emptyText: 'Користувачів проєкту поки немає.' }}
          columns={[
            {
              title: 'Користувач',
              render: (_, user) => (
                <Space>
                  <Avatar size={36}>{user.name.slice(0, 2).toUpperCase()}</Avatar>
                  <div>
                    {user.publicProfile ? (
                      <Link href={`/users/${user.id}`}>
                        <strong>{user.name}</strong>
                      </Link>
                    ) : (
                      <strong>{user.name}</strong>
                    )}
                    <div>
                      <Typography.Text type="secondary">ID #{user.id}</Typography.Text>
                    </div>
                  </div>
                </Space>
              ),
            },
            {
              title: 'Ліцензія',
              render: (_, user) =>
                user.licenseStatus && user.licenseSource ? (
                  <div>
                    <Space size={4} wrap>
                      <Tag color={statusMeta[user.licenseStatus].color}>
                        {statusMeta[user.licenseStatus].label}
                      </Tag>
                      {user.revocationRequest &&
                        pendingRequestStatuses.includes(user.revocationRequest.status) && (
                          <Tag color="gold">На модерації</Tag>
                        )}
                    </Space>
                    <div>
                      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                        {sourceLabels[user.licenseSource]}
                        {user.paidAmountUah !== null ? ` · ${hryvnia(user.paidAmountUah)}` : ''}
                      </Typography.Text>
                    </div>
                  </div>
                ) : (
                  <Typography.Text type="secondary">Без ліцензії</Typography.Text>
                ),
            },
            {
              title: 'DGames ID',
              render: (_, user) =>
                user.hasDgamesId ? (
                  <div>
                    <Tag color="processing">Підключено</Tag>
                    {user.dgamesIdLastUsedAt && (
                      <div>
                        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                          Вхід: {day(user.dgamesIdLastUsedAt)}
                        </Typography.Text>
                      </div>
                    )}
                  </div>
                ) : (
                  <Typography.Text type="secondary">—</Typography.Text>
                ),
            },
            {
              title: 'Відгук',
              render: (_, user) =>
                user.reviewRating !== null ? (
                  <Tag color="gold">★ {user.reviewRating} / 5</Tag>
                ) : (
                  <Typography.Text type="secondary">—</Typography.Text>
                ),
            },
            {
              title: 'Перша активність',
              render: (_, user) => day(user.firstSeenAt),
            },
            {
              title: 'Дії з ліцензією',
              width: 200,
              render: (_, user) =>
                user.licenseId &&
                canRequestRevocation(user.licenseStatus, user.revocationRequest) ? (
                  <Button
                    size="small"
                    danger
                    onClick={() =>
                      setRevoking({
                        licenseId: user.licenseId!,
                        userName: `${user.name} (#${user.id})`,
                        sourceLabel: user.licenseSource ? sourceLabels[user.licenseSource] : 'Ліцензія',
                      })
                    }
                  >
                    Запросити відкликання
                  </Button>
                ) : user.revocationRequest ? (
                  <Link href={`/license-revocations/${user.revocationRequest.id}`}>
                    Заявка №{user.revocationRequest.id}
                  </Link>
                ) : (
                  '—'
                ),
            },
          ]}
        />
      </Card>

      <RevokeLicenseModal
        projectId={projectId}
        target={revoking}
        returnTo="users"
        onClose={() => setRevoking(null)}
      />
    </>
  )
}
