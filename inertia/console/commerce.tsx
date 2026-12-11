import { Card, Button } from 'antd'
import { ActionLink } from '~/console/action_link'
import { Link } from '@inertiajs/react'
import { useState } from 'react'
import { CheckCircle2, CreditCard, FlaskConical, Plus, Settings2 } from 'lucide-react'
import { dataFor, environmentRows, fulfill, rowsFor } from './mock_api'
import { labels } from './definitions'
import { makeRow, projectPath, root, timestamp, uid, type Row } from './model'
import type { AreaProps } from './records'
import { Badge, Confirm, DataTable, Empty, ErrorBox, FormField, Heading, Modal } from './ui'

export const orderColumns = [
  'id',
  'buyer',
  'product',
  'amount',
  'provider',
  'payment',
  'delivery',
  'created',
]
const providers = [
  {
    name: 'Monobank',
    mark: 'mono',
    description: 'Інтернет-еквайринг для оплати картками.',
    docs: 'https://monobank.ua/api-docs/acquiring',
  },
  {
    name: 'LiqPay',
    mark: 'LiqPay',
    description: 'Приймання оплат через платіжний сервіс ПриватБанку.',
    docs: 'https://www.liqpay.ua/documentation',
  },
  {
    name: 'WayForPay',
    mark: 'WFP',
    description: 'Інтернет-еквайринг для цифрових продажів.',
    docs: 'https://wiki.wayforpay.com/',
  },
]

export function Payments({ api, project, message }: AreaProps) {
  const [selected, setSelected] = useState<(typeof providers)[number] | null>(null)
  const [merchant, setMerchant] = useState('')
  const [callback, setCallback] = useState('')
  const id = project?.id || ''
  const data = dataFor(api.state, id)
  return (
    <>
      <Heading
        title="Платіжні інтеграції"
        subtitle="Підключіть власний еквайринг для конкретного магазину."
      />
      <div className="dc-callout">
        <FlaskConical size={18} /> У макеті доступне лише тестове підключення. Продажі через власний
        еквайринг надходять продавцю за умовами провайдера.
      </div>
      {!project && (
        <Card size="small" classNames={{ body: 'dc-stack' }}>
          <h2>Оберіть магазин</h2>
          {api.state.projects
            .filter((item) => !item.archived)
            .map((item) => (
              <ActionLink key={item.id} href={projectPath(item.id, 'payments')}>
                {item.name}
              </ActionLink>
            ))}
        </Card>
      )}
      {project && (
        <div className="dc-grid dc-three">
          {providers.map((provider) => (
            <Card size="small" classNames={{ body: 'dc-stack' }} key={provider.name}>
              <span className="dc-provider">{provider.mark}</span>
              <h2>{provider.name}</h2>
              <p>{provider.description}</p>
              <Badge>
                {data.providers.includes(provider.name) ? 'Підключено · Test' : 'Не підключено'}
              </Badge>
              <Button
                htmlType="submit"
                onClick={() => {
                  setSelected(provider)
                  setMerchant(data.settings[provider.name + ':merchant'] || 'demo-store')
                  setCallback(data.settings[provider.name + ':callback'] || '')
                }}
              >
                <Settings2 size={15} />
                {data.providers.includes(provider.name) ? 'Налаштувати' : 'Підключити в Test'}
              </Button>
            </Card>
          ))}
        </div>
      )}
      {selected && (
        <Modal title={selected.name + ' · Test'} close={() => setSelected(null)}>
          <form
            className="dc-stack"
            onSubmit={(event) => {
              event.preventDefault()
              api.updateData(id, 'Збережено тестову інтеграцію', selected.name, (current) => ({
                ...current,
                providers: Array.from(new Set([...current.providers, selected.name])),
                settings: {
                  ...current.settings,
                  [selected.name + ':merchant']: merchant,
                  [selected.name + ':callback']: callback,
                },
              }))
              setSelected(null)
              message('Тестову інтеграцію збережено')
            }}
          >
            <p>
              Введіть лише демонстраційні ідентифікатори. Для симуляції секрети провайдера не
              потрібні.
            </p>
            <FormField
              field={{ key: 'merchant', label: 'Демо-ID магазину' }}
              value={merchant}
              change={setMerchant}
            />
            <FormField
              field={{
                key: 'callback',
                label: 'URL зворотного виклику',
                type: 'url',
                optional: true,
              }}
              value={callback}
              change={setCallback}
            />
            <a href={selected.docs} target="_blank" rel="noreferrer">
              Інструкція провайдера
            </a>
            <div className="dc-actions">
              <Button type="primary" htmlType="submit">
                Зберегти Test
              </Button>
              {data.providers.includes(selected.name) && (
                <Button
                  htmlType="button"

                  onClick={() => {
                    api.updateData(id, 'Вимкнено тестову інтеграцію', selected.name, (current) => ({
                      ...current,
                      providers: current.providers.filter((name) => name !== selected.name),
                    }))
                    setSelected(null)
                    message('Інтеграцію вимкнено')
                  }}
                >
                  Від’єднати
                </Button>
              )}
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}

export function Orders({ api, project, environment, message }: AreaProps) {
  const [active, setActive] = useState<{ id: string; projectId: string } | null>(null)
  const [creating, setCreating] = useState(false)
  const [refund, setRefund] = useState(false)
  const [form, setForm] = useState({ product: '', buyer: '', provider: '' })
  const [error, setError] = useState('')
  const id = project?.id || ''
  const data = dataFor(api.state, id)
  const products = rowsFor(api.state, id, 'products').filter((row) => row.status === 'Активний')
  const all: (Row & { projectId: string })[] = project
    ? rowsFor(api.state, id, 'orders').map((row) => ({ ...row, projectId: id }))
    : api.state.projects.flatMap((item) =>
        rowsFor(api.state, item.id, 'orders').map((row) => ({
          ...row,
          project: item.name,
          projectId: item.id,
        }))
      )
  const rows = environmentRows(all, environment)
  const order = active
    ? all.find((row) => row.id === active.id && row.projectId === active.projectId)
    : undefined
  const source = creating ? products.find((row) => row.id === form.product) : undefined

  function place() {
    if (
      !source ||
      !data.providers.includes(form.provider) ||
      !form.buyer.trim() ||
      environment !== 'Test'
    ) {
      setError('Оберіть товар, покупця та підключеного тестового провайдера.')
      return
    }
    const purchased = rowsFor(api.state, id, 'orders').filter(
      (item) =>
        item.productId === source.id && item.payment === 'Оплачено' && item.environment === 'Test'
    )
    if (source.quantity && purchased.length >= Number(source.quantity)) {
      setError('Доступну кількість товару вичерпано.')
      return
    }
    if (
      source.limit &&
      purchased.filter((item) => item.buyer === form.buyer.trim()).length >= Number(source.limit)
    ) {
      setError('Покупець досяг ліміту для цього товару.')
      return
    }
    const name = 'DG-' + uid().slice(0, 8).toUpperCase()
    const order = makeRow({
      name,
      productId: source.id,
      product: source.name,
      buyer: form.buyer.trim(),
      amount: source.price,
      provider: form.provider,
      payment: 'Оплачено',
      delivery: 'Очікує видачі',
      transaction: 'demo-' + name,
      environment,
      timeline: 'Створено тестове замовлення. Оплату симульовано.',
    })
    order.id = name
    api.updateData(id, 'Створено тестове замовлення', name, (current) => {
      const next = fulfill(current.tables, order)
      return {
        ...current,
        tables: { ...next.tables, orders: [next.order, ...(next.tables.orders ?? [])] },
      }
    })
    setCreating(false)
    setActive({ id: name, projectId: id })
    message('Оплату симульовано')
  }
  function change(action: 'retry' | 'manual' | 'refund') {
    if (!order || order.environment !== 'Test') return
    api.updateData(
      order.projectId,
      action === 'refund'
        ? 'Симульовано повернення'
        : action === 'manual'
          ? 'Підтверджено ручну видачу'
          : 'Повторено тестову видачу',
      order.id,
      (current) => {
        const record = current.tables.orders?.find((item) => item.id === order.id)
        if (!record) return current
        const result =
          action === 'retry'
            ? fulfill(current.tables, record)
            : {
                tables: current.tables,
                order:
                  action === 'manual' &&
                  record.payment === 'Оплачено' &&
                  record.delivery !== 'Видано'
                    ? {
                        ...record,
                        delivery: 'Видано',
                        timeline: record.timeline + '\nРучну видачу підтверджено.',
                      }
                    : action === 'refund' && record.payment === 'Оплачено'
                      ? {
                          ...record,
                          payment: 'Повернено',
                          refund: 'Симульовано',
                          timeline: record.timeline + '\nПовернення коштів симульовано.',
                        }
                      : record,
              }
        return {
          ...current,
          tables: {
            ...result.tables,
            orders: (result.tables.orders ?? []).map((item) =>
              item.id === record.id ? result.order : item
            ),
          },
        }
      }
    )
    setRefund(false)
    message('Статус замовлення оновлено')
  }

  return (
    <>
      <Heading
        title="Замовлення"
        subtitle="Окремі статуси оплати й видачі. Реальні списання не виконуються."
      >
        {project && (
          <Button
            type="primary"
            htmlType="submit"
            disabled={environment !== 'Test' || !products.length || !data.providers.length}
            onClick={() => {
              setError('')
              setForm({
                product: products[0]?.id || '',
                buyer: '',
                provider: data.providers[0] || '',
              })
              setCreating(true)
            }}
          >
            <Plus size={16} /> Тестове замовлення
          </Button>
        )}
      </Heading>
      {project && environment === 'Test' && (!data.providers.length || !products.length) && (
        <div className="dc-callout">
          Для тестового замовлення потрібні{' '}
          <Link href={projectPath(id, 'products')}>активний товар</Link> і{' '}
          <Link href={projectPath(id, 'payments')}>тестова платіжна інтеграція</Link>.
        </div>
      )}
      {!project && (
        <div className="dc-callout">
          Щоб створити тестове замовлення,{' '}
          <Link href={root + '/projects'}>оберіть конкретний проєкт</Link>.
        </div>
      )}
      <DataTable
        rows={rows}
        columns={project ? orderColumns : ['project', ...orderColumns]}
        inspect={(row) => setActive({ id: row.id, projectId: row.projectId })}
      />
      {creating && (
        <Modal title="Нове замовлення · Sandbox" close={() => setCreating(false)}>
          <form
            className="dc-stack"
            onSubmit={(event) => {
              event.preventDefault()
              place()
            }}
          >
            <label className="dc-field">
              Товар
              <select
                required
                value={form.product}
                onChange={(event) => setForm({ ...form, product: event.target.value })}
              >
                {products.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} · {item.price} грн
                  </option>
                ))}
              </select>
            </label>
            <FormField
              field={{ key: 'buyer', label: 'ID покупця (ключ запису Backend)' }}
              value={form.buyer}
              change={(buyer) => setForm({ ...form, buyer })}
            />
            <FormField
              field={{ key: 'provider', label: 'Платіжна система', options: data.providers }}
              value={form.provider}
              change={(provider) => setForm({ ...form, provider })}
            />
            {error && <ErrorBox>{error}</ErrorBox>}
            <Button type="primary" htmlType="submit">
              <CreditCard size={16} /> Симулювати оплату й видачу
            </Button>
          </form>
        </Modal>
      )}
      {order && !refund && (
        <Modal title={'Замовлення ' + order.id} close={() => setActive(null)} wide>
          <div className="dc-stack">
            <div className="dc-actions">
              <Badge>{order.payment}</Badge>
              <Badge>{order.delivery}</Badge>
              <Badge>{order.environment}</Badge>
            </div>
            <dl className="dc-summary">
              {['buyer', 'product', 'amount', 'provider', 'transaction', 'created', 'refund'].map(
                (key) => (
                  <div key={key}>
                    <dt>{labels[key]}</dt>
                    <dd>{key === 'created' ? timestamp(order.created) : order[key] || '—'}</dd>
                  </div>
                )
              )}
            </dl>
            <h3>Історія оплати та видачі</h3>
            <pre className="dc-markdown">{order.timeline || 'Історія відсутня.'}</pre>
            {rowsFor(api.state, order.projectId, 'webhookRuns')
              .filter((item) => item.id === order.id + '-delivery')
              .map((item) => (
                <Card size="small" classNames={{ body: 'dc-stack' }} key={item.id}>
                  <h3>Доставка Webhook</h3>
                  <Badge>{'HTTP ' + item.status + ' · ' + item.attempts + ' спроба'}</Badge>
                  <pre className="dc-code">{item.response}</pre>
                </Card>
              ))}
            {order.error && <ErrorBox>{order.error}</ErrorBox>}
            {order.environment === 'Test' && order.payment === 'Оплачено' && (
              <div className="dc-actions">
                {order.delivery !== 'Видано' && (
                  <Button htmlType="submit" onClick={() => change('retry')}>
                    Повторити видачу
                  </Button>
                )}
                {order.delivery === 'Очікує видачі' && (
                  <Button htmlType="submit" onClick={() => change('manual')}>
                    <CheckCircle2 size={16} /> Підтвердити ручну видачу
                  </Button>
                )}
                <Button danger htmlType="submit" onClick={() => setRefund(true)}>
                  Повернути кошти (демо)
                </Button>
              </div>
            )}
          </div>
        </Modal>
      )}
      {refund && (
        <Confirm
          title="Симулювати повернення?"
          text="Статус тестової оплати зміниться. Уже видані товари залишаться в історії."
          close={() => setRefund(false)}
          confirm={() => change('refund')}
        />
      )}
      {!rows.length && environment === 'Production' && (
        <Empty
          title="Операцій Production ще немає"
          description="Перемкніться на Test, щоб провести демонстраційне замовлення."
        />
      )}
    </>
  )
}
