import { Alert, Button, Card, Tabs } from 'antd'
import { Link } from '@inertiajs/react'
import { useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  Code2,
  Copy,
  Database as DatabaseIcon,
  Play,
  Plus,
  Trash2,
} from 'lucide-react'
import { dataFor, parseObject, rowsFor } from './mock_api'
import { makeRow, projectPath, type Row } from './model'
import type { AreaProps } from './records'
import { Badge, copyValue, DataTable, Empty, ErrorBox, FormField, Heading, Modal } from './ui'

type Field = {
  name: string
  type: string
  default: string
  required: boolean
  unique?: boolean
  reference?: string
}
const types = [
  'String',
  'Integer',
  'Float',
  'Boolean',
  'DateTime',
  'JSON',
  'Array',
  'Reference',
  'UUID',
]
const fieldTypes: Record<string, (value: unknown) => boolean> = {
  String: (value) => typeof value === 'string',
  Integer: (value) => Number.isInteger(value),
  Float: (value) => typeof value === 'number' && Number.isFinite(value),
  Boolean: (value) => typeof value === 'boolean',
  DateTime: (value) => typeof value === 'string' && !Number.isNaN(Date.parse(value)),
  JSON: () => true,
  Array: Array.isArray,
  Reference: (value) => typeof value === 'string' && !!value,
  UUID: (value) =>
    typeof value === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value),
}
function schema(row: Row | undefined): Field[] {
  try {
    return JSON.parse(row?.schema || '[]')
  } catch {
    return []
  }
}
function checkValue(fields: Field[], raw: Record<string, unknown>) {
  const value = { ...raw }
  for (const field of fields) {
    if (!Object.hasOwn(value, field.name) && field.default !== '' && field.default !== undefined) {
      try {
        value[field.name] =
          field.type === 'String' ||
          field.type === 'DateTime' ||
          field.type === 'Reference' ||
          field.type === 'UUID'
            ? field.default
            : JSON.parse(field.default)
      } catch {
        throw new Error('Перевірте значення за замовчуванням: ' + field.name)
      }
    }
    if (!Object.hasOwn(value, field.name)) {
      if (field.required) throw new Error('Обов’язкове поле: ' + field.name)
      continue
    }
    if (!fieldTypes[field.type]?.(value[field.name]))
      throw new Error(field.name + ' має відповідати типу ' + field.type)
  }
  return value
}
const emptyField = (): Field => ({ name: '', type: 'String', default: '', required: false })

function checkRelations(
  fields: Field[],
  value: Record<string, unknown>,
  rows: Row[],
  tables: Record<string, Row[]>
) {
  for (const field of fields) {
    if (!Object.hasOwn(value, field.name)) continue
    const fieldValue = value[field.name]
    if (
      field.unique &&
      rows.some(
        (row) => JSON.stringify(parseObject(row.value)[field.name]) === JSON.stringify(fieldValue)
      )
    ) {
      throw new Error('Значення поля «' + field.name + '» уже використовується.')
    }
    if (
      field.type === 'Reference' &&
      field.reference &&
      !(tables['records:' + field.reference] ?? []).some(
        (row) => row.id === fieldValue || row.name === fieldValue
      )
    ) {
      throw new Error('Для поля «' + field.name + '» виберіть ID наявного запису.')
    }
  }
}

export function Database({ api, project, message }: AreaProps) {
  const id = project?.id || ''
  const collections = rowsFor(api.state, id, 'collections')
  const [choice, setChoice] = useState('')
  const current = collections.find((row) => row.id === choice) ?? collections[0]
  const [draft, setDraft] = useState<Row | null>(null)
  const [fields, setFields] = useState<Field[]>([])
  const [record, setRecord] = useState<Row | null>(null)
  const [error, setError] = useState('')
  const recordTable = 'records:' + current?.id
  const records = current ? rowsFor(api.state, id, recordTable) : []
  const open = (row: Row) => {
    setDraft(row)
    setFields(schema(row))
    setError('')
  }
  return (
    <>
      <Heading title="База даних" subtitle="Моделюйте колекції й редагуйте демонстраційні записи.">
        <Button
          type="primary"
          htmlType="submit"
          onClick={() => {
            setDraft(makeRow({ name: '', rules: 'Лише сервер' }))
            setFields([emptyField()])
            setError('')
          }}
        >
          <Plus size={16} /> Створити колекцію
        </Button>
      </Heading>
      <div className="dc-split">
        <Card size="small" classNames={{ body: 'dc-stack' }}>
          <h2>Колекції</h2>
          {collections.length === 0 && (
            <p>Додайте першу колекцію, наприклад inventory або achievements.</p>
          )}
          {collections.map((row) => (
            <Button
              htmlType="submit"
              key={row.id}
              aria-pressed={current?.id === row.id}
              onClick={() => setChoice(row.id)}
            >
              <DatabaseIcon size={15} />
              {row.name}
            </Button>
          ))}
        </Card>
        <div className="dc-stack">
          {!current ? (
            <Empty title="Колекцій ще немає" />
          ) : (
            <>
              <Card size="small" classNames={{ body: 'dc-stack' }}>
                <div className="dc-section-title">
                  <h2>{current.name}</h2>
                  <Button htmlType="submit" onClick={() => open(current)}>
                    Редагувати структуру
                  </Button>
                </div>
                <Badge>{current.rules}</Badge>
                <div className="dc-actions">
                  {schema(current).map((field) => (
                    <Badge key={field.name}>
                      {field.name + ': ' + field.type + (field.required ? ' *' : '')}
                    </Badge>
                  ))}
                </div>
              </Card>
              <div className="dc-section-title">
                <h2>Записи</h2>
                <Button
                  type="primary"
                  htmlType="submit"
                  onClick={() => {
                    setRecord(makeRow({ name: '', value: '{}' }))
                    setError('')
                  }}
                >
                  <Plus size={16} /> Додати запис
                </Button>
              </div>
              <DataTable
                rows={records}
                columns={['name', 'value', 'created']}
                inspect={(row) => {
                  setRecord(row)
                  setError('')
                }}
              />
            </>
          )}
        </div>
      </div>
      {draft && (
        <Modal title="Структура колекції" close={() => setDraft(null)} wide>
          <form
            className="dc-stack"
            onSubmit={(event) => {
              event.preventDefault()
              const name = draft.name.trim()
              if (
                !/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(name) ||
                collections.some((row) => row.id !== draft.id && row.name === name)
              ) {
                setError('Назва має бути унікальним ідентифікатором.')
                return
              }
              if (
                new Set(fields.map((field) => field.name.trim())).size !== fields.length ||
                fields.some((field) => !/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(field.name))
              ) {
                setError('Імена полів повинні бути унікальними ідентифікаторами.')
                return
              }
              const next = { ...draft, name, schema: JSON.stringify(fields) }
              api.table(id, 'collections', 'Збережено структуру', name, (rows) => [
                next,
                ...rows.filter((row) => row.id !== next.id),
              ])
              setChoice(next.id)
              setDraft(null)
              message('Колекцію збережено')
            }}
          >
            <FormField
              field={{ key: 'name', label: 'Назва колекції' }}
              value={draft.name}
              change={(name) => setDraft({ ...draft, name })}
            />
            <FormField
              field={{
                key: 'rules',
                label: 'Правило доступу',
                options: ['Лише сервер', 'Читання власного запису', 'Публічне читання'],
              }}
              value={draft.rules}
              change={(rules) => setDraft({ ...draft, rules })}
            />
            {fields.map((field, index) => (
              <div className="dc-field-row" key={index}>
                <label>
                  Поле
                  <input
                    required
                    value={field.name}
                    onChange={(event) =>
                      setFields(
                        fields.map((item, i) =>
                          i === index ? { ...item, name: event.target.value } : item
                        )
                      )
                    }
                  />
                </label>
                <label>
                  Тип
                  <select
                    value={field.type}
                    onChange={(event) =>
                      setFields(
                        fields.map((item, i) =>
                          i === index ? { ...item, type: event.target.value } : item
                        )
                      )
                    }
                  >
                    {types.map((type) => (
                      <option key={type}>{type}</option>
                    ))}
                  </select>
                </label>
                <label>
                  За замовчуванням
                  <input
                    value={field.default ?? ''}
                    onChange={(event) =>
                      setFields(
                        fields.map((item, i) =>
                          i === index ? { ...item, default: event.target.value } : item
                        )
                      )
                    }
                  />
                </label>
                <label className="dc-check">
                  <input
                    type="checkbox"
                    checked={field.required}
                    onChange={(event) =>
                      setFields(
                        fields.map((item, i) =>
                          i === index ? { ...item, required: event.target.checked } : item
                        )
                      )
                    }
                  />{' '}
                  Обов’язкове
                </label>
                <label className="dc-check">
                  <input
                    type="checkbox"
                    checked={!!field.unique}
                    onChange={(event) =>
                      setFields(
                        fields.map((item, i) =>
                          i === index ? { ...item, unique: event.target.checked } : item
                        )
                      )
                    }
                  />
                  Унікальне
                </label>
                {field.type === 'Reference' && (
                  <label>
                    Пов’язана колекція
                    <select
                      value={field.reference || ''}
                      onChange={(event) =>
                        setFields(
                          fields.map((item, i) =>
                            i === index ? { ...item, reference: event.target.value } : item
                          )
                        )
                      }
                    >
                      <option value="">Без зв’язку</option>
                      {collections.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <Button
                  type="text"
                  size="small"
                  className="dc-icon-action"
                  htmlType="button"
                  aria-label="Прибрати поле"
                  onClick={() => setFields(fields.filter((_, i) => i !== index))}
                >
                  <Trash2 size={16} />
                </Button>
              </div>
            ))}
            <Button htmlType="button" onClick={() => setFields([...fields, emptyField()])}>
              <Plus size={16} /> Додати поле
            </Button>
            {error && <ErrorBox>{error}</ErrorBox>}
            <Button type="primary" htmlType="submit">
              Зберегти колекцію
            </Button>
          </form>
        </Modal>
      )}
      {record && (
        <Modal title="Запис колекції" close={() => setRecord(null)}>
          <form
            className="dc-stack"
            onSubmit={(event) => {
              event.preventDefault()
              try {
                const value = checkValue(schema(current), parseObject(record.value))
                checkRelations(
                  schema(current),
                  value,
                  records.filter((row) => row.id !== record.id),
                  dataFor(api.state, id).tables
                )
                if (records.some((row) => row.id !== record.id && row.name === record.name))
                  throw new Error('Ідентифікатор запису вже використовується.')
                api.table(id, recordTable, 'Збережено запис', record.name, (rows) => [
                  { ...record, value: JSON.stringify(value) },
                  ...rows.filter((item) => item.id !== record.id),
                ])
                setRecord(null)
                message('Запис збережено')
              } catch (error) {
                setError(error instanceof Error ? error.message : 'Перевірте JSON.')
              }
            }}
          >
            <FormField
              field={{ key: 'name', label: 'Ключ запису або ID користувача' }}
              value={record.name}
              change={(name) => setRecord({ ...record, name })}
            />
            <FormField
              field={{ key: 'value', label: 'Дані запису', type: 'json' }}
              value={record.value}
              change={(value) => setRecord({ ...record, value })}
            />
            {error && <ErrorBox>{error}</ErrorBox>}
            <Button type="primary" htmlType="submit">
              Зберегти запис
            </Button>
          </form>
        </Modal>
      )}
    </>
  )
}

const methods = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']
const operations = [
  'Отримати запис',
  'Отримати список записів',
  'Створити запис',
  'Оновити запис',
  'Видалити запис',
  'Збільшити числове значення',
  'Зменшити числове значення',
  'Перевірити умову',
  'Викликати серверну функцію',
  'Сформувати JSON-відповідь',
]
type Operation = { type: string; collection: string; field: string; value: string }
function flow(row: Row): Operation[] {
  try {
    return JSON.parse(row.flow || '[]')
  } catch {
    return []
  }
}

export function ApiBuilder({ api, project, environment, message }: AreaProps) {
  const id = project?.id || ''
  const rows = rowsFor(api.state, id, 'api').filter((row) => row.environment === environment)
  const collections = rowsFor(api.state, id, 'collections')
  const [draft, setDraft] = useState<Row | null>(null)
  const [ops, setOps] = useState<Operation[]>([])
  const [tab, setTab] = useState('methods')
  const [error, setError] = useState('')
  const [request, setRequest] = useState({
    method: 'GET',
    path: '/',
    headers: '{}',
    query: '{}',
    body: '{}',
  })
  const [response, setResponse] = useState<{ status: number; time: number; body: unknown } | null>(
    null
  )
  const open = (row: Row) => {
    setDraft(row)
    setOps(flow(row))
    setError('')
  }
  function move(index: number, delta: number) {
    const next = [...ops]
    ;[next[index], next[index + delta]] = [next[index + delta], next[index]]
    setOps(next)
  }
  function run() {
    setError('')
    const started = performance.now()
    let status = 200
    let output: unknown
    const method = rows.find((row) => row.method === request.method && row.path === request.path)
    const tables = { ...dataFor(api.state, id).tables }
    try {
      parseObject(request.headers)
      const query = parseObject(request.query)
      const body = parseObject(request.body)
      if (environment !== 'Test') {
        status = 403
        throw new Error('Playground працює лише в середовищі Test.')
      }
      if (!method) {
        status = 404
        throw new Error('Метод не знайдено. Спочатку створіть його в цьому середовищі.')
      }
      const key = String(body.id ?? query.id ?? '')
      const required = (method.params || '')
        .split(',')
        .map((value) => value.trim().split(':')[0])
        .filter(Boolean)
      if (required.some((param) => !Object.hasOwn(body, param) && !Object.hasOwn(query, param))) {
        status = 422
        throw new Error('Заповніть параметри: ' + required.join(', '))
      }
      const constraints = parseObject(method.validation)
      for (const [name, type] of Object.entries(constraints)) {
        const value = body[name] ?? query[name]
        if (typeof type !== 'string' || !fieldTypes[type]?.(value)) {
          status = 422
          throw new Error('Параметр ' + name + ' не відповідає типу ' + String(type))
        }
      }
      output = { demo: true }
      for (const op of flow(method)) {
        if (op.type === 'Сформувати JSON-відповідь') {
          output = parseObject(op.value)
          continue
        }
        if (op.type === 'Викликати серверну функцію') {
          output = { demo: true, function: op.value || 'Операцію симульовано' }
          continue
        }
        if (op.type === 'Перевірити умову') {
          if (String(body[op.field] ?? query[op.field]) !== op.value) {
            status = 422
            throw new Error('Умова для поля ' + op.field + ' не виконана.')
          }
          continue
        }
        const collection = collections.find((row) => row.name === op.collection)
        if (!collection) {
          status = 422
          throw new Error('Виберіть наявну колекцію.')
        }
        const table = 'records:' + collection.id
        const records = tables[table] ?? []
        const record = records.find((row) => row.id === key || row.name === key)
        if (op.type === 'Отримати список записів') {
          output = records.map((row) => parseObject(row.value))
          continue
        }
        if (op.type === 'Отримати запис') {
          if (!record) {
            status = 404
            throw new Error('Запис не знайдено.')
          }
          output = parseObject(record.value)
          continue
        }
        if (method.authorization !== 'Серверний контекст') {
          status = 403
          throw new Error('Мутації доступні лише через серверний контекст у Sandbox.')
        }
        if (op.type === 'Створити запис') {
          if (!key || record) {
            status = 409
            throw new Error('Потрібний унікальний параметр id.')
          }
          const value = checkValue(schema(collection), parseObject(JSON.stringify(body.data ?? {})))
          checkRelations(schema(collection), value, records, tables)
          tables[table] = [makeRow({ name: key, value: JSON.stringify(value) }), ...records]
          output = value
          continue
        }
        if (!record) {
          status = 404
          throw new Error('Запис не знайдено.')
        }
        if (op.type === 'Видалити запис') {
          tables[table] = records.filter((row) => row.id !== record.id)
          output = { removed: key }
          continue
        }
        let value = parseObject(record.value)
        if (op.type === 'Оновити запис')
          value = { ...value, ...parseObject(JSON.stringify(body.data ?? {})) }
        else {
          const previous = value[op.field]
          if (
            typeof previous !== 'number' ||
            !Number.isFinite(Number(op.value)) ||
            op.value.trim() === ''
          ) {
            status = 422
            throw new Error('Операція потребує числового поля й значення.')
          }
          value = {
            ...value,
            [op.field]:
              previous + Number(op.value) * (op.type === 'Зменшити числове значення' ? -1 : 1),
          }
        }
        const checked = checkValue(schema(collection), value)
        checkRelations(
          schema(collection),
          checked,
          records.filter((row) => row.id !== record.id),
          tables
        )
        tables[table] = records.map((row) =>
          row.id === record.id ? { ...row, value: JSON.stringify(checked) } : row
        )
        output = checked
      }
      status = Number(method.httpStatus) || 200
    } catch (error) {
      if (status === 200) status = 422
      output = { error: error instanceof Error ? error.message : 'Перевірте JSON.' }
    }
    const time = Math.max(1, Math.round(performance.now() - started))
    const log = makeRow({
      name: request.path,
      method: request.method,
      path: request.path,
      status: String(status),
      duration: time + ' мс',
      environment,
      request: 'Чутливі заголовки не зберігаються.',
      response: JSON.stringify(output, null, 2),
    })
    api.updateData(id, 'Виконано симуляцію API', request.path, (data) => ({
      ...data,
      tables: {
        ...(status < 400 ? tables : data.tables),
        requests: [log, ...(data.tables.requests ?? [])].slice(0, 100),
      },
    }))
    setResponse({ status, time, body: output })
  }

  return (
    <>
      <Heading
        title="Методи API"
        subtitle="Зберіть послідовність операцій і перевірте її локально в Sandbox."
      >
        <Button
          type="primary"
          htmlType="submit"
          onClick={() =>
            open(
              makeRow({
                name: '',
                method: 'GET',
                path: '/',
                authorization: 'Серверний контекст',
                httpStatus: '200',
                rate: '60',
              })
            )
          }
        >
          <Plus size={16} /> Створити метод
        </Button>
      </Heading>
      <Tabs
        activeKey={tab}
        onChange={setTab}
        items={[
          { key: 'methods', label: 'Методи' },
          { key: 'playground', label: 'API Playground' },
        ]}
      />
      {tab === 'methods' ? (
        <DataTable
          rows={rows}
          columns={['name', 'method', 'path', 'environment', 'created']}
          inspect={open}
        />
      ) : (
        <div className="dc-grid dc-two">
          <form
            className="dc-panel dc-pad dc-stack"
            onSubmit={(event) => {
              event.preventDefault()
              run()
            }}
          >
            <div className="dc-grid dc-two">
              {[
                { key: 'method', label: 'Метод', options: methods },
                { key: 'path', label: 'URL запиту' },
              ].map((field) => (
                <FormField
                  key={field.key}
                  field={field}
                  value={request[field.key as 'method' | 'path']}
                  change={(value) => setRequest({ ...request, [field.key]: value })}
                />
              ))}
            </div>
            {(['headers', 'query', 'body'] as const).map((key, index) => (
              <FormField
                key={key}
                field={{
                  key,
                  label: ['Заголовки (без реальних токенів)', 'Query Parameters', 'JSON Body'][
                    index
                  ],
                  type: 'json',
                  optional: true,
                }}
                value={request[key]}
                change={(value) => setRequest({ ...request, [key]: value })}
              />
            ))}
            <div className="dc-actions">
              <Button type="primary" htmlType="submit">
                <Play size={15} /> Виконати тест
              </Button>
              <Button
                htmlType="button"

                onClick={() =>
                  void copyValue(
                    'curl -X ' +
                      request.method +
                      " 'https://api.example.test" +
                      request.path.replaceAll("'", '%27') +
                      "' -H 'Content-Type: application/json' --data " +
                      "'" +
                      request.body.replaceAll("'", "'\"'\"'") +
                      "'",
                    message
                  )
                }
              >
                <Copy size={15} /> cURL
              </Button>
            </div>
          </form>
          <Card size="small" classNames={{ body: 'dc-stack' }}>
            <h2>Відповідь Sandbox</h2>
            {response ? (
              <>
                <div className="dc-actions">
                  <Badge>{'HTTP ' + response.status}</Badge>
                  <span>{response.time} мс</span>
                </div>
                <pre className="dc-code">{JSON.stringify(response.body, null, 2)}</pre>
              </>
            ) : (
              <Empty title="Виконайте тестовий запит" />
            )}
          </Card>
        </div>
      )}
      {draft && (
        <Modal title="Конструктор API" close={() => setDraft(null)} wide>
          <form
            className="dc-stack"
            onSubmit={(event) => {
              event.preventDefault()
              if (
                !/^\/[a-z0-9/_-]*$/i.test(draft.path) ||
                rows.some(
                  (row) =>
                    row.id !== draft.id && row.path === draft.path && row.method === draft.method
                )
              ) {
                setError('Вкажіть унікальну комбінацію HTTP-методу і шляху, наприклад /inventory.')
                return
              }
              try {
                parseObject(draft.validation || '{}')
                ops
                  .filter((op) => op.type === 'Сформувати JSON-відповідь')
                  .forEach((op) => parseObject(op.value))
              } catch {
                setError('Валідація та JSON-відповідь повинні бути об’єктами.')
                return
              }
              if (Number(draft.httpStatus) < 200 || Number(draft.httpStatus) > 599) {
                setError('HTTP-статус має бути в межах 200–599.')
                return
              }
              api.table(id, 'api', 'Збережено метод API', draft.path, (current) => [
                { ...draft, environment, flow: JSON.stringify(ops) },
                ...current.filter((row) => row.id !== draft.id),
              ])
              setRequest({ ...request, method: draft.method, path: draft.path })
              setDraft(null)
              setTab('playground')
              message('Метод збережено')
            }}
          >
            <div className="dc-grid dc-two">
              {[
                { key: 'name', label: 'Назва' },
                { key: 'method', label: 'HTTP-метод', options: methods },
                { key: 'path', label: 'Шлях запиту' },
                {
                  key: 'authorization',
                  label: 'Правило авторизації (макет)',
                  options: ['Серверний контекст', 'Користувач проєкту', 'Публічне читання'],
                },
                { key: 'params', label: 'Параметри через кому', optional: true },
                {
                  key: 'validation',
                  label: 'Валідація полів (JSON: поле → тип)',
                  type: 'json',
                  optional: true,
                },
                { key: 'httpStatus', label: 'HTTP-статус', type: 'number' },
                {
                  key: 'rate',
                  label: 'Rate Limit (запитів/хв у конфігурації)',
                  type: 'number',
                  optional: true,
                },
              ].map((field) => (
                <FormField
                  key={field.key}
                  field={field}
                  value={draft[field.key] || ''}
                  change={(value) => setDraft({ ...draft, [field.key]: value })}
                />
              ))}
            </div>
            <h3>Послідовність операцій</h3>
            {ops.map((op, index) => (
              <Card size="small" classNames={{ body: 'dc-stack' }} key={index}>
                <div className="dc-section-title">
                  <strong>Операція {index + 1}</strong>
                  <div className="dc-actions">
                    <Button
                      type="text"
                      size="small"
                      className="dc-icon-action"
                      htmlType="button"
                      disabled={!index}
                      aria-label="Перемістити вгору"
                      onClick={() => move(index, -1)}
                    >
                      <ArrowUp size={15} />
                    </Button>
                    <Button
                      type="text"
                      size="small"
                      className="dc-icon-action"
                      htmlType="button"
                      disabled={index === ops.length - 1}
                      aria-label="Перемістити вниз"
                      onClick={() => move(index, 1)}
                    >
                      <ArrowDown size={15} />
                    </Button>
                    <Button
                      type="text"
                      size="small"
                      className="dc-icon-action"
                      aria-label="Видалити операцію"
                      htmlType="button"
                      onClick={() => setOps(ops.filter((_, i) => index !== i))}
                    >
                      <Trash2 size={15} />
                    </Button>
                  </div>
                </div>
                <div className="dc-grid dc-two">
                  {[
                    { key: 'type', label: 'Операція', options: operations },
                    ...(!operations.slice(7).includes(op.type)
                      ? [
                          {
                            key: 'collection',
                            label: 'Колекція',
                            options: collections.map((row) => row.name),
                          },
                        ]
                      : []),
                    ...([operations[5], operations[6], operations[7]].includes(op.type)
                      ? [{ key: 'field', label: 'Поле' }]
                      : []),
                    ...([
                      operations[5],
                      operations[6],
                      operations[7],
                      operations[8],
                      operations[9],
                    ].includes(op.type)
                      ? [
                          {
                            key: 'value',
                            label: op.type === operations[8] ? 'Назва функції' : 'Значення',
                          },
                        ]
                      : []),
                  ].map((field) => (
                    <FormField
                      key={field.key}
                      field={field}
                      value={op[field.key as keyof Operation]}
                      change={(value) =>
                        setOps(
                          ops.map((current, i) =>
                            index === i ? { ...current, [field.key]: value } : current
                          )
                        )
                      }
                    />
                  ))}
                </div>
              </Card>
            ))}
            <Button
              htmlType="button"

              onClick={() =>
                setOps([...ops, { type: operations[0], collection: '', field: '', value: '' }])
              }
            >
              <Plus size={16} /> Додати операцію
            </Button>
            {error && <ErrorBox>{error}</ErrorBox>}
            <p>
              Виконання ізольоване в браузері. Авторизація й ліміти промислового середовища
              потребують Backend.
            </p>
            <Button type="primary" htmlType="submit">
              Зберегти метод
            </Button>
          </form>
        </Modal>
      )}
    </>
  )
}

export function Functions({ api, project, environment, message }: AreaProps) {
  const id = project?.id || ''
  const rows = rowsFor(api.state, id, 'functions').filter((row) => row.environment === environment)
  const [draft, setDraft] = useState<Row | null>(null)
  const [output, setOutput] = useState('')
  const [params, setParams] = useState('{}')
  const change = (key: string, value: string) => draft && setDraft({ ...draft, [key]: value })
  return (
    <>
      <Heading
        title="Серверні функції"
        subtitle="Редактор конфігурації та симуляція ізольованого виконання."
      >
        <Button
          type="primary"
          htmlType="submit"
          onClick={() => {
            setOutput('')
            setDraft(
              makeRow({
                name: '',
                source: 'export default function handle(event) {\n  return { ok: true }\n}',
                trigger: 'HTTP-запит',
                timeout: '1000',
                memory: '64',
              })
            )
          }}
        >
          <Plus size={16} /> Створити функцію
        </Button>
      </Heading>
      <DataTable
        rows={rows}
        columns={['name', 'trigger', 'environment', 'created']}
        inspect={(row) => {
          setDraft(row)
          setOutput('')
        }}
      />
      {draft && (
        <Modal title="Редактор серверної функції" close={() => setDraft(null)} wide>
          <form
            className="dc-stack"
            onSubmit={(event) => {
              event.preventDefault()
              api.table(id, 'functions', 'Збережено версію функції', draft.name, (current) => [
                {
                  ...draft,
                  environment,
                  version: String(Number(draft.version || 0) + 1),
                  history: [draft.history, new Date().toLocaleString('uk-UA')]
                    .filter(Boolean)
                    .join('\n'),
                },
                ...current.filter((row) => row.id !== draft.id),
              ])
              setDraft(null)
              message('Версію збережено')
            }}
          >
            <div className="dc-grid dc-two">
              {[
                { key: 'name', label: 'Назва' },
                {
                  key: 'trigger',
                  label: 'Тригер',
                  options: [
                    'HTTP-запит',
                    'Реєстрація користувача',
                    'Успішна оплата',
                    'Активація підписки',
                    'Завершення підписки',
                    'Заплановане виконання',
                  ],
                },
                {
                  key: 'environmentNames',
                  label: 'Назви змінних середовища (без секретів)',
                  optional: true,
                },
                { key: 'timeout', label: 'Таймаут, мс', type: 'number' },
                { key: 'memory', label: 'Пам’ять, МБ', type: 'number' },
              ].map((field) => (
                <FormField
                  key={field.key}
                  field={field}
                  value={draft[field.key] || ''}
                  change={(value) => change(field.key, value)}
                />
              ))}
            </div>
            <div className="dc-grid dc-two">
              <FormField
                field={{ key: 'source', label: 'Код функції', type: 'json' }}
                value={draft.source || ''}
                change={(value) => change('source', value)}
              />
              <div className="dc-stack">
                <FormField
                  field={{ key: 'params', label: 'Вхідні параметри тесту', type: 'json' }}
                  value={params}
                  change={setParams}
                />
                <p>Код не виконується. Результат симулюється для обраного тригера.</p>
                <Button
                  htmlType="button"

                  onClick={() => {
                    try {
                      setOutput(
                        JSON.stringify(
                          {
                            demo: true,
                            trigger: draft.trigger,
                            input: parseObject(params),
                            timeoutMs: Number(draft.timeout),
                            memoryMb: Number(draft.memory),
                          },
                          null,
                          2
                        )
                      )
                    } catch {
                      setOutput('Помилка: перевірте JSON параметрів.')
                    }
                  }}
                >
                  Симулювати запуск
                </Button>
              </div>
            </div>
            {output && <pre className="dc-code">{output}</pre>}
            {draft.history && (
              <details>
                <summary>Історія версій</summary>
                <pre className="dc-markdown">{draft.history}</pre>
              </details>
            )}
            <Button type="primary" htmlType="submit">
              Зберегти версію
            </Button>
          </form>
        </Modal>
      )}
    </>
  )
}

export function BackendOverview({ project, api }: AreaProps) {
  const id = project?.id || ''
  return (
    <>
      <Heading
        title="Огляд Backend"
        subtitle="Структури даних, власні методи API та логіка проєкту."
      />
      <div className="dc-grid dc-three">
        {(
          [
            ['database', 'База даних', 'collections', DatabaseIcon],
            ['api', 'Методи API', 'api', Code2],
            ['functions', 'Серверні функції', 'functions', Play],
          ] as const
        ).map(([section, label, table, Icon]) => (
          <Link key={section} href={projectPath(id, section)}>
            <Card size="small" hoverable classNames={{ body: 'dc-stack' }}>
              <span className="dc-icon-tile">
                <Icon size={21} />
              </span>
              <strong>{label}</strong>
              <p>Записів: {rowsFor(api.state, id, table).length}</p>
            </Card>
          </Link>
        ))}
      </div>
      <Alert
        type="info"
        showIcon
        message="Запити й обробники працюють у локальній симуляції"
        description="Середовище Production зберігає окрему конфігурацію."
      />
    </>
  )
}
