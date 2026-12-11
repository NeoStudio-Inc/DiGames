import { useEffect, useState } from 'react'
import {
  created,
  emptyData,
  initialState,
  uid,
  type Environment,
  type Project,
  type Row,
  type State,
} from './model'

export const dataFor = (state: State, id: string) =>
  id ? (state.data[id] ?? emptyData()) : state.global
export const rowsFor = (state: State, id: string, table: string) =>
  dataFor(state, id).tables[table] ?? []

function readConsole(key: string): { state: State; error: string; loaded: string } {
  if (typeof window === 'undefined') return { state: initialState(false), error: '', loaded: '' }
  try {
    const saved = localStorage.getItem(key)
    return { state: saved ? JSON.parse(saved) : initialState(true), error: '', loaded: key }
  } catch {
    return {
      state: initialState(false),
      error:
        'Не вдалося відкрити збережені дані. Створіть новий проєкт або очистьте сховище браузера.',
      loaded: key,
    }
  }
}

export function useMockApi(account: string) {
  const key = 'digames-console-v1:' + account
  const [initial] = useState(() => readConsole(key))
  const [loaded, setLoaded] = useState(initial.loaded)
  const [state, setState] = useState(initial.state)
  const [error, setError] = useState(initial.error)

  useEffect(() => {
    if (loaded === key) return
    const next = readConsole(key)
    setState(next.state)
    setError(next.error)
    setLoaded(key)
  }, [key, loaded])

  useEffect(() => {
    if (loaded !== key || error) return
    try {
      localStorage.setItem(key, JSON.stringify(state))
    } catch {
      setError('Зміни залишилися в цій вкладці. Місця у сховищі браузера недостатньо.')
    }
  }, [key, loaded, state, error])

  function commit(
    projectId: string,
    action: string,
    target: string,
    transform: (current: State) => State
  ) {
    const event = { id: uid(), date: created(), actor: 'Ви', action, target, projectId }
    setState((current) => {
      const next = transform(current)
      return { ...next, audit: [event, ...current.audit].slice(0, 400) }
    })
  }

  function updateData(
    id: string,
    action: string,
    target: string,
    edit: (data: ReturnType<typeof emptyData>) => ReturnType<typeof emptyData>
  ) {
    commit(id, action, target, (current) => {
      const next = edit(dataFor(current, id))
      return id
        ? { ...current, data: { ...current.data, [id]: next } }
        : { ...current, global: next }
    })
  }

  function table(
    id: string,
    name: string,
    action: string,
    target: string,
    edit: (rows: Row[]) => Row[]
  ) {
    updateData(id, action, target, (data) => ({
      ...data,
      tables: { ...data.tables, [name]: edit(data.tables[name] ?? []) },
    }))
  }

  function project(value: Project) {
    commit(value.id, 'Збережено проєкт', value.name, (current) => {
      const exists = current.projects.some((item) => item.id === value.id)
      const entry = { ...value, updated: created() }
      return {
        ...current,
        projects: exists
          ? current.projects.map((item) => (item.id === value.id ? entry : item))
          : [...current.projects, entry],
      }
    })
  }

  function preference(name: string, value: string) {
    setState((current) => ({ ...current, preferences: { ...current.preferences, [name]: value } }))
  }

  return {
    state,
    error,
    ready: loaded === key,
    project,
    updateData,
    table,
    preference,
    reset: (demo = false) => {
      setError('')
      setState(initialState(demo))
    },
  }
}
export type MockApi = ReturnType<typeof useMockApi>

export function parseObject(source: string): Record<string, unknown> {
  const data: unknown = JSON.parse(source || '{}')
  if (!data || typeof data !== 'object' || Array.isArray(data))
    throw new Error('Введіть JSON-об’єкт.')
  return data as Record<string, unknown>
}

export function fulfill(
  tables: Record<string, Row[]>,
  order: Row
): { tables: Record<string, Row[]>; order: Row } {
  if (order.delivery === 'Видано' || order.payment !== 'Оплачено') return { tables, order }
  const product = tables.products?.find((item) => item.id === order.productId)
  const complete = (delivery: string, message: string) => ({
    ...order,
    delivery,
    error: delivery === 'Помилка' ? message : '',
    timeline: [order.timeline, message].filter(Boolean).join('\n'),
  })
  if (!product) return { tables, order: complete('Помилка', 'Товар не знайдено.') }
  if (product.delivery === 'Ручна видача')
    return { tables, order: complete('Очікує видачі', 'Потрібне підтвердження ручної видачі.') }
  if (product.delivery === 'Webhook') {
    const hook = tables.webhooks?.find(
      (item) =>
        item.name === product.target &&
        item.status === 'Активний' &&
        item.environment === order.environment
    )
    if (!hook)
      return {
        tables,
        order: complete('Помилка', 'Активний Webhook у середовищі Test не знайдено.'),
      }
    const attempt = {
      id: order.id + '-delivery',
      created: order.created,
      name: 'order.paid',
      event: 'order.paid',
      url: hook.url,
      status: '200',
      duration: '18 мс',
      attempts: '1',
      environment: order.environment,
      request: JSON.stringify({ event: 'order.paid', orderId: order.id, demo: true }),
      response: '{"received":true,"demo":true}',
    }
    return {
      tables: {
        ...tables,
        webhookRuns: [
          attempt,
          ...(tables.webhookRuns ?? []).filter((item) => item.id !== attempt.id),
        ],
      },
      order: complete('Видано', 'Sandbox: Webhook симульовано, HTTP 200.'),
    }
  }
  if (product.delivery !== 'Зміна даних Backend')
    return {
      tables,
      order: complete('Видано', 'Sandbox: симульовано спосіб видачі «' + product.delivery + '».'),
    }

  const collection = tables.collections?.find((item) => item.name === product.collection)
  const name = collection ? 'records:' + collection.id : ''
  const records = tables[name] ?? []
  const record = records.find((item) => item.name === order.buyer || item.id === order.buyer)
  if (!record)
    return { tables, order: complete('Помилка', 'У вибраній колекції немає запису покупця.') }
  try {
    const value = parseObject(record.value)
    const amount = Number(product.amount)
    const balance = value[product.field]
    if (
      !product.field ||
      !Number.isFinite(amount) ||
      amount <= 0 ||
      typeof balance !== 'number' ||
      !Number.isFinite(balance + amount)
    ) {
      throw new Error('Виберіть числове поле та додатне значення.')
    }
    const updated = { ...value, [product.field]: balance + amount }
    return {
      tables: {
        ...tables,
        [name]: records.map((item) =>
          item.id === record.id ? { ...item, value: JSON.stringify(updated) } : item
        ),
      },
      order: complete('Видано', 'Поле «' + product.field + '» збільшено на ' + amount + '.'),
    }
  } catch (error) {
    return {
      tables,
      order: complete('Помилка', error instanceof Error ? error.message : 'Помилка видачі.'),
    }
  }
}

export function exportCsv(file: string, columns: string[], records: string[][]) {
  const cell = (value: string) =>
    '"' + (/^[\s]*[=+\-@\t\r\n]/.test(value) ? "'" : '') + value.replace(/"/g, '""') + '"'
  const link = document.createElement('a')
  link.href = URL.createObjectURL(
    new Blob(
      ['\uFEFF' + [columns, ...records].map((row) => row.map(cell).join(';')).join('\r\n')],
      { type: 'text/csv;charset=utf-8' }
    )
  )
  link.download = file + '.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

export const environmentRows = (rows: Row[], environment: Environment) =>
  rows.filter((row) => !row.environment || row.environment === environment)
