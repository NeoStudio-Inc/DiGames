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
  Typography,
} from 'antd'
import { useState } from 'react'
import { scopeLabels } from '~/storefront/identity_shell'
import { Heading } from './ui'
import { projectHref } from './project_ui'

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
  activatedAt: string | null
  activeUntil: string | null
  licenseDays: number | null
  licenseId: string | null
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
const revocationReasons = {
  fraud: 'Шахрайство',
  unauthorized: 'Несанкціоноване отримання',
  issued_in_error: 'Помилкова видача',
  compromised: 'Компрометація',
  terms: 'Порушення угоди',
  refund: 'Повернення коштів',
  other: 'Інше',
}

export function LicenseKeys({
  projectId,
  keys,
  canGenerate,
}: {
  projectId: number
  keys: LicenseKey[]
  canGenerate: boolean
}) {
  const endpoint = projectHref(projectId, 'license-keys')
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [created, setCreated] = useState<string[]>([])
  const [revoking, setRevoking] = useState<LicenseKey | null>(null)
  const [filter, setFilter] = useState('')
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
  return (
    <>
      <Heading title="Ліцензійні ключі">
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
      {!canGenerate && (
        <Alert
          type="info"
          message="Генерація доступна для платного продукту після комерційної верифікації."
        />
      )}
      <Card>
        <Space wrap>
          <Typography.Text>
            Активовано · {keys.filter((key) => key.activatedAt).length} із {keys.length}
          </Typography.Text>
          <Select
            value={filter}
            onChange={setFilter}
            options={[
              { value: '', label: 'Усі стани' },
              ...Object.entries(keyLabels).map(([value, label]) => ({ value, label })),
            ]}
          />
        </Space>
        <Table
          rowKey="id"
          dataSource={keys.filter((key) => !filter || key.status === filter)}
          scroll={{ x: 900 }}
          locale={{ emptyText: 'Ключів поки немає.' }}
          columns={[
            { title: 'Ключ', dataIndex: 'masked' },
            { title: 'Партія', dataIndex: 'batch' },
            { title: 'Призначення', dataIndex: 'purpose' },
            {
              title: 'Активовано',
              render: (_, key) =>
                key.activatedAt ? new Date(key.activatedAt).toLocaleDateString('uk') : '—',
            },
            {
              title: 'Стан',
              render: (_, key) =>
                key.request &&
                ['pending_review', 'under_review', 'requires_information'].includes(
                  key.request.status
                )
                  ? 'Очікує відкликання'
                  : keyLabels[key.status],
            },
            {
              title: 'Дії',
              render: (_, key) =>
                key.status !== 'revoked' &&
                (!key.request || ['rejected', 'cancelled'].includes(key.request.status)) ? (
                  <Button size="small" onClick={() => setRevoking(key)}>
                    Подати заявку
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
        title="Згенерувати ліцензійні ключі"
        open={open}
        onCancel={() => setOpen(false)}
        footer={null}
        destroyOnHidden
      >
        <Form layout="vertical" initialValues={{ quantity: 1 }} onFinish={generate}>
          {error && <Alert type="error" message={error} />}
          <Form.Item name="name" label="Назва партії" rules={[{ required: true }]}>
            <Input maxLength={120} />
          </Form.Item>
          <Form.Item name="purpose" label="Призначення" rules={[{ required: true }]}>
            <Input maxLength={240} />
          </Form.Item>
          <Form.Item name="quantity" label="Кількість" rules={[{ required: true }]}>
            <InputNumber min={1} max={100} />
          </Form.Item>
          <Form.Item name="activationDays" label="Днів до завершення активації">
            <InputNumber min={1} max={3650} />
          </Form.Item>
          <Form.Item name="licenseDays" label="Строк ліцензії в днях">
            <InputNumber min={1} max={3650} placeholder="Безстроково" />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={busy}>
            Згенерувати
          </Button>
        </Form>
      </Modal>
      <Modal
        title="Нові ключі"
        open={!!created.length}
        onCancel={() => setCreated([])}
        footer={
          <Button type="primary" onClick={download}>
            Експортувати CSV
          </Button>
        }
      >
        <p>Повні ключі доступні, доки відкрите це вікно.</p>
        <Input.TextArea readOnly rows={8} value={created.join('\n')} />
      </Modal>
      <Modal
        title={`Заявка на відкликання · ${revoking?.masked ?? ''}`}
        open={!!revoking}
        onCancel={() => setRevoking(null)}
        footer={null}
        destroyOnHidden
      >
        {revoking?.licenseId && <p>Ліцензія · {revoking.licenseId}</p>}
        <Form
          layout="vertical"
          onFinish={(values) => {
            if (revoking)
              router.post(`${endpoint}/${revoking.id}/revocation`, values, {
                onSuccess: () => setRevoking(null),
              })
          }}
        >
          <Form.Item name="reason" label="Причина" rules={[{ required: true }]}>
            <Select
              options={Object.entries(revocationReasons).map(([value, label]) => ({
                value,
                label,
              }))}
            />
          </Form.Item>
          <Form.Item
            name="description"
            label="Опишіть обставини"
            rules={[{ required: true, min: 20 }]}
          >
            <Input.TextArea rows={4} maxLength={3000} />
          </Form.Item>
          <Form.Item name="evidence" label="Посилання на підтверджувальний матеріал">
            <Input type="url" maxLength={1500} />
          </Form.Item>
          <Form.Item
            name="confirmed"
            valuePropName="checked"
            rules={[
              {
                validator: (_, value) =>
                  value
                    ? Promise.resolve()
                    : Promise.reject(new Error('Підтвердьте достовірність.')),
              },
            ]}
          >
            <Checkbox>Підтверджую достовірність інформації</Checkbox>
          </Form.Item>
          <Button type="primary" htmlType="submit">
            Надіслати заявку
          </Button>
        </Form>
      </Modal>
    </>
  )
}
