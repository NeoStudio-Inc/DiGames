import { Link } from '@adonisjs/inertia/react'
import { router } from '@inertiajs/react'
import {
  Alert,
  Button,
  Card,
  Checkbox,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Space,
  Table,
  Tag,
  Typography,
} from 'antd'
import { useState } from 'react'
import { scopeLabels } from '~/storefront/identity_shell'
import { Heading } from './ui'
import { ActionLink } from './action_link'
import { projectHref } from './project_ui'
import type { ProjectDistribution } from './project_types'

export type OAuthClient = {
  id: string
  name: string
  type: string
  active: boolean
  redirectUris: string[]
  scopes: string[]
}
export type LicenseKey = {
  id: number
  masked: string
  batch: string
  purpose: string
  createdAt: string
  activatedAt: string | null
  activeUntil: string | null
  licenseDays: number | null
  licenseId: string | null
  buyerId: number | null
  buyerName: string | null
  status: string
  request: { id: number; status: string } | null
}

async function oneTime<T>(url: string, body: object, method = 'POST'): Promise<T> {
  const xsrf = document.cookie
    .split('; ')
    .find((cookie) => cookie.startsWith('XSRF-TOKEN='))
    ?.slice(11)
  const response = await fetch(url, {
    method,
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'X-XSRF-TOKEN': decodeURIComponent(xsrf ?? ''),
    },
    body: JSON.stringify(body),
  })
  const data = await response.json()
  if (!response.ok)
    throw new Error(data.errors?.[0]?.message ?? data.message ?? 'Не вдалося зберегти зміни.')
  return data
}

export function OAuthClients({
  projectId,
  clients,
}: {
  projectId: number
  clients: OAuthClient[]
}) {
  const endpoint = projectHref(projectId, 'dgames-id')
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [secret, setSecret] = useState<{ id: string; secret: string | null } | null>(null)
  async function save(data: object, target = endpoint, method = 'POST') {
    setBusy(true)
    setError('')
    try {
      const result = await oneTime<{ id: string; secret: string | null }>(target, data, method)
      setOpen(false)
      if (result.secret || method === 'POST') setSecret(result)
      router.reload({ only: ['oauthClients'] })
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Запит не виконано.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <Heading title="DGames ID">
        <Link href="/developers/docs/dgames-id">Документація</Link>
        <Button
          type="primary"
          onClick={() => {
            setError('')
            setOpen(true)
          }}
        >
          Створити клієнта
        </Button>
      </Heading>
      {error && !open && <Alert type="error" message={error} />}
      <Card>
        <Table
          rowKey="id"
          dataSource={clients}
          scroll={{ x: 850 }}
          locale={{ emptyText: 'OAuth-клієнтів поки немає.' }}
          columns={[
            { title: 'Назва', dataIndex: 'name' },
            { title: 'Тип', dataIndex: 'type' },
            {
              title: 'Client ID',
              render: (_, row) => (
                <Typography.Text copyable code>
                  {row.id}
                </Typography.Text>
              ),
            },
            {
              title: 'Налаштування',
              render: (_, row) => (
                <details>
                  <summary>Redirect URI та дозволи</summary>
                  <ul>
                    {row.redirectUris.map((uri) => (
                      <li key={uri}>{uri}</li>
                    ))}
                  </ul>
                  <p>{row.scopes.join(', ')}</p>
                </details>
              ),
            },
            { title: 'Стан', render: (_, row) => (row.active ? 'Активний' : 'Деактивований') },
            {
              title: 'Дії',
              render: (_, row) =>
                row.active && (
                  <Space wrap>
                    {row.type !== 'desktop' && (
                      <Popconfirm
                        title="Замінити секрет і відкликати видані токени?"
                        onConfirm={() =>
                          save({ action: 'rotate' }, endpoint + '/' + row.id, 'PATCH')
                        }
                      >
                        <Button size="small" disabled={busy}>
                          Замінити секрет
                        </Button>
                      </Popconfirm>
                    )}
                    <Popconfirm
                      title="Деактивувати клієнта та відкликати його токени?"
                      onConfirm={() =>
                        save({ action: 'disable' }, endpoint + '/' + row.id, 'PATCH')
                      }
                    >
                      <Button size="small" disabled={busy}>
                        Деактивувати
                      </Button>
                    </Popconfirm>
                  </Space>
                ),
            },
          ]}
        />
      </Card>
      <Modal
        title="Новий OAuth-клієнт"
        open={open}
        onCancel={() => setOpen(false)}
        footer={null}
        destroyOnHidden
      >
        <Form
          layout="vertical"
          initialValues={{ type: 'desktop', scopes: ['openid', 'license.read'] }}
          onFinish={(values) =>
            save({
              ...values,
              redirectUris: values.redirectUris
                .split('\n')
                .map((line: string) => line.trim())
                .filter(Boolean),
            })
          }
        >
          {error && <Alert type="error" message={error} />}
          <Form.Item name="name" label="Назва" rules={[{ required: true }]}>
            <Input maxLength={120} />
          </Form.Item>
          <Form.Item name="type" label="Тип" rules={[{ required: true }]}>
            <Select
              options={['desktop', 'web', 'server'].map((value) => ({ value, label: value }))}
            />
          </Form.Item>
          <Form.Item
            name="redirectUris"
            label="Redirect URI, по одній адресі на рядок"
            rules={[{ required: true }]}
          >
            <Input.TextArea rows={3} />
          </Form.Item>
          <Form.Item name="scopes" label="Дозволи">
            <Checkbox.Group
              options={Object.keys(scopeLabels).map((value) => ({ value, label: value }))}
            />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={busy}>
            Створити
          </Button>
        </Form>
      </Modal>
      <Modal
        title="Облікові дані OAuth-клієнта"
        open={!!secret}
        onCancel={() => setSecret(null)}
        onOk={() => setSecret(null)}
        cancelButtonProps={{ style: { display: 'none' } }}
      >
        <p>
          Client ID ·{' '}
          <Typography.Text copyable code>
            {secret?.id}
          </Typography.Text>
        </p>
        {secret?.secret && (
          <>
            <p>Збережіть секрет зараз. Він відображається один раз.</p>
            <Typography.Text copyable code>
              {secret.secret}
            </Typography.Text>
          </>
        )}
      </Modal>
    </>
  )
}

const keyLabels: Record<string, string> = {
  unused: 'Не активовано',
  activated: 'Активовано',
  expired: 'Прострочено',
  revoked: 'Відкликано',
}
const keyColors: Record<string, string> = {
  unused: 'processing',
  activated: 'success',
  expired: 'default',
  revoked: 'error',
}
export const revocationReasons = {
  fraud: 'Шахрайство або чарджбек',
  unauthorized: 'Несанкціоноване отримання',
  issued_in_error: 'Помилкова видача',
  compromised: 'Компрометація ключа або акаунта',
  terms: 'Порушення умов використання',
  refund: 'Повернення коштів',
  other: 'Інше',
}

export function LicenseKeys({
  projectId,
  keys,
  canGenerate,
  distribution = 'free',
}: {
  projectId: number
  keys: LicenseKey[]
  canGenerate: boolean
  distribution?: ProjectDistribution
}) {
  const endpoint = projectHref(projectId, 'license-keys')
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [revokeBusy, setRevokeBusy] = useState(false)
  const [error, setError] = useState('')
  const [created, setCreated] = useState<string[]>([])
  const [revoking, setRevoking] = useState<LicenseKey | null>(null)
  const [filter, setFilter] = useState('')
  const [batchFilter, setBatchFilter] = useState('')
  const batches = Array.from(new Set(keys.map((item) => item.batch)))

  async function generate(values: object) {
    setBusy(true)
    setError('')
    try {
      setCreated((await oneTime<{ keys: string[] }>(endpoint, values)).keys)
      setOpen(false)
      router.reload({ only: ['licenseKeys'] })
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Запит не виконано.')
    } finally {
      setBusy(false)
    }
  }
  function download() {
    const href = URL.createObjectURL(
      new Blob(['key\r\n' + created.join('\r\n') + '\r\n'], { type: 'text/csv' })
    )
    const link = document.createElement('a')
    link.href = href
    link.download = 'digames-license-keys.csv'
    link.click()
    setTimeout(() => URL.revokeObjectURL(href), 1000)
  }

  const visibleKeys = keys.filter(
    (key) => (!filter || key.status === filter) && (!batchFilter || key.batch === batchFilter)
  )

  return (
    <>
      <Heading
        title="Ліцензійні ключі"
        subtitle="Одноразові коди активації формату DG-XXXXX-… для промоакцій, преси або зовнішньої дистрибуції."
      >
        <ActionLink href={projectHref(projectId, 'licenses')}>Усі ліцензії проєкту</ActionLink>
        <Button
          type="primary"
          disabled={!canGenerate}
          onClick={() => {
            setError('')
            setOpen(true)
          }}
        >
          Згенерувати ключі
        </Button>
      </Heading>

      <Alert
        type="info"
        showIcon
        message="Чим відрізняються «Ліцензійні ключі» від розділу «Ліцензії»?"
        description="Ліцензійний ключ — це промо- або дистрибуційний код, який ви передаєте гравцю. Поки його не ввели у бібліотеці, він ще нікому не належить. Коли гравець активує ключ (або купує гру напряму у вітрині за баланс), створюється іменна Ліцензія у вкладці «Ліцензії»."
      />

      {!canGenerate && distribution === 'free' && (
        <Alert
          type="warning"
          showIcon
          message="Проєкт є безкоштовним"
          description="Генерація ключів активації доступна лише для платних продуктів. Безкоштовні проєкти користувачі додають до бібліотеки напряму зі сторінки у вітрині."
        />
      )}

      <div className="dc-grid dc-three">
        <Card size="small">
          <Typography.Text type="secondary">Випущено ключів</Typography.Text>
          <Typography.Title level={3} style={{ margin: 0 }}>
            {keys.length}
          </Typography.Title>
          <Typography.Text type="secondary">Партій: {batches.length}</Typography.Text>
        </Card>
        <Card size="small">
          <Typography.Text type="secondary">Активовано гравцями</Typography.Text>
          <Typography.Title level={3} style={{ margin: 0 }}>
            {keys.filter((key) => key.status === 'activated').length}
          </Typography.Title>
          <Typography.Text type="secondary">
            Доступно для активації: {keys.filter((key) => key.status === 'unused').length}
          </Typography.Text>
        </Card>
        <Card size="small">
          <Typography.Text type="secondary">Відкликано / Прострочено</Typography.Text>
          <Typography.Title level={3} style={{ margin: 0 }}>
            {keys.filter((key) => key.status === 'revoked').length} /{' '}
            {keys.filter((key) => key.status === 'expired').length}
          </Typography.Title>
          <Typography.Text type="secondary">Відкликання через модерацію</Typography.Text>
        </Card>
      </div>

      <Card>
        <Space wrap style={{ marginBottom: 16 }}>
          <Select
            value={filter}
            onChange={setFilter}
            style={{ minWidth: 180 }}
            options={[
              { value: '', label: 'Усі стани' },
              ...Object.entries(keyLabels).map(([value, label]) => ({ value, label })),
            ]}
          />
          {batches.length > 0 && (
            <Select
              value={batchFilter}
              onChange={setBatchFilter}
              style={{ minWidth: 200 }}
              options={[
                { value: '', label: 'Усі партії' },
                ...batches.map((batch) => ({ value: batch, label: batch })),
              ]}
            />
          )}
        </Space>
        <Table
          rowKey="id"
          dataSource={visibleKeys}
          scroll={{ x: 960 }}
          pagination={{ pageSize: 15, hideOnSinglePage: true }}
          locale={{ emptyText: 'Ключів поки немає.' }}
          columns={[
            {
              title: 'Ключ',
              render: (_, key) => <Typography.Text code>{key.masked}</Typography.Text>,
            },
            {
              title: 'Партія та призначення',
              render: (_, key) => (
                <div>
                  <strong>{key.batch}</strong>
                  <div>
                    <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                      {key.purpose}
                    </Typography.Text>
                  </div>
                </div>
              ),
            },
            {
              title: 'Хто активував',
              render: (_, key) =>
                key.buyerName ? (
                  <div>
                    <span>{key.buyerName}</span>
                    {key.activatedAt && (
                      <div>
                        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                          {new Date(key.activatedAt).toLocaleDateString('uk-UA')}
                        </Typography.Text>
                      </div>
                    )}
                  </div>
                ) : (
                  <Typography.Text type="secondary">—</Typography.Text>
                ),
            },
            {
              title: 'Стан',
              render: (_, key) => {
                const pending =
                  key.request &&
                  ['pending_review', 'under_review', 'requires_information'].includes(
                    key.request.status
                  )
                return (
                  <Space direction="vertical" size={2}>
                    <Tag color={keyColors[key.status]}>{keyLabels[key.status]}</Tag>
                    {pending && <Tag color="gold">Очікує модерації</Tag>}
                  </Space>
                )
              },
            },
            {
              title: 'Дії',
              width: 190,
              render: (_, key) =>
                key.status !== 'revoked' &&
                (!key.request || ['rejected', 'cancelled'].includes(key.request.status)) ? (
                  <Button size="small" danger onClick={() => setRevoking(key)}>
                    Запросити відкликання
                  </Button>
                ) : key.request ? (
                  <Link href={'/license-revocations/' + key.request.id}>
                    Заявка №{key.request.id}
                  </Link>
                ) : (
                  '—'
                ),
            },
          ]}
        />
      </Card>
      <Modal
        title="Згенерувати партію ліцензійних ключів"
        open={open}
        onCancel={() => setOpen(false)}
        footer={null}
        destroyOnHidden
      >
        <Form layout="vertical" initialValues={{ quantity: 5 }} onFinish={generate}>
          {error && <Alert type="error" message={error} style={{ marginBottom: 12 }} />}
          <Form.Item
            name="name"
            label="Назва партії"
            rules={[{ required: true, message: 'Вкажіть назву партії.' }]}
          >
            <Input maxLength={120} placeholder="Наприклад: Преса · Грудень 2026" />
          </Form.Item>
          <Form.Item
            name="purpose"
            label="Призначення партії"
            rules={[{ required: true, message: 'Вкажіть призначення.' }]}
          >
            <Input maxLength={240} placeholder="Огляди на YouTube / зовнішній продаж / розіграш" />
          </Form.Item>
          <Form.Item name="quantity" label="Кількість ключів (до 100 за раз)" rules={[{ required: true }]}>
            <InputNumber min={1} max={100} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item
            name="activationDays"
            label="Днів на активацію ключа (необов’язково)"
            extra="Залиште порожнім, щоб ключ не мав терміну придатності до активації."
          >
            <InputNumber min={1} max={3650} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item
            name="licenseDays"
            label="Строк дії ліцензії після активації, днів (необов’язково)"
            extra="Залиште порожнім для безстрокової ліцензії."
          >
            <InputNumber min={1} max={3650} placeholder="Безстроково" style={{ width: '100%' }} />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={busy}>
            Згенерувати ключі
          </Button>
        </Form>
      </Modal>
      <Modal
        title="Згенеровані ключі (збережіть зараз)"
        open={!!created.length}
        onCancel={() => setCreated([])}
        footer={
          <Space>
            <Button onClick={() => setCreated([])}>Закрити</Button>
            <Button type="primary" onClick={download}>
              Завантажити CSV
            </Button>
          </Space>
        }
      >
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 12 }}
          message="Повні коди ключів зберігаються у зашифрованому геш-вигляді й відображаються лише один раз у цьому вікні."
        />
        <Input.TextArea readOnly rows={8} value={created.join('\n')} />
      </Modal>
      <Modal
        title={`Заявка на відкликання ключа · ${revoking?.masked ?? ''}`}
        open={!!revoking}
        onCancel={() => !revokeBusy && setRevoking(null)}
        footer={null}
        destroyOnHidden
      >
        <Space direction="vertical" size="middle" style={{ width: '100%' }}>
          <Alert
            type="warning"
            showIcon
            message="Відкликання через модерацію"
            description="Ключ (та пов’язана з ним ліцензія гравця, якщо ключ уже активовано) буде відкликано після перевірки та схвалення модератором платформи."
          />
          {revoking?.licenseId && (
            <Typography.Text>
              Пов’язана ліцензія: <Typography.Text code>{revoking.licenseId}</Typography.Text>
            </Typography.Text>
          )}
          <Form
            layout="vertical"
            onFinish={(values) => {
              if (!revoking) return
              setRevokeBusy(true)
              router.post(
                `${endpoint}/${revoking.id}/revocation`,
                {
                  reason: values.reason,
                  description: String(values.description ?? '').trim(),
                  evidence: String(values.evidence ?? '').trim() || undefined,
                  confirmed: true,
                },
                {
                  preserveScroll: true,
                  onSuccess: () => setRevoking(null),
                  onFinish: () => setRevokeBusy(false),
                }
              )
            }}
          >
            <Form.Item
              name="reason"
              label="Причина"
              rules={[{ required: true, message: 'Оберіть причину.' }]}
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
              extra="Мінімум 20 символів."
              rules={[
                { required: true, message: 'Опишіть обставини.' },
                { min: 20, message: 'Опис має містити щонайменше 20 символів.' },
              ]}
            >
              <Input.TextArea rows={4} maxLength={3000} showCount />
            </Form.Item>
            <Form.Item
              name="evidence"
              label="Посилання на підтверджувальний матеріал (необов’язково)"
              rules={[{ type: 'url', message: 'Вкажіть коректне посилання з https:// або http://.' }]}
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
                      : Promise.reject(new Error('Підтвердьте достовірність даних.')),
                },
              ]}
            >
              <Checkbox>Підтверджую достовірність інформації</Checkbox>
            </Form.Item>
            <Space>
              <Button type="primary" htmlType="submit" loading={revokeBusy}>
                Надіслати на модерацію
              </Button>
              <Button htmlType="button" disabled={revokeBusy} onClick={() => setRevoking(null)}>
                Скасувати
              </Button>
            </Space>
          </Form>
        </Space>
      </Modal>
    </>
  )
}
