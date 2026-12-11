import { Button, Card } from 'antd'
import { ActionLink } from '~/console/action_link'
import { useState } from 'react'
import { Crown, Download, Eye, Plus } from 'lucide-react'
import { definitions, labels, type Definition, type Field } from './definitions'
import { environmentRows, exportCsv, parseObject, rowsFor, type MockApi } from './mock_api'
import { makeRow, projectPath, uid, type Environment, type Project, type Row } from './model'
import { Badge, Confirm, DataTable, ErrorBox, FormField, Heading, Modal } from './ui'

export type AreaProps = {
  api: MockApi
  project?: Project
  environment: Environment
  message: (value: string) => void
}

export function PremiumGate({ project }: { project: Project }) {
  return (
    <section className="dc-panel dc-premium">
      <span className="dc-icon-tile">
        <Crown size={24} />
      </span>
      <h2>Функція Преміального тарифу</h2>
      <p>Відкрийте ліцензування, акції та промокоди для цього магазину за 119 грн / місяць.</p>
      <ActionLink type="primary" href={projectPath(project.id, 'plan')}>
        Переглянути тариф
      </ActionLink>
    </section>
  )
}

function demoSecret() {
  return 'demo_' + uid().replace(/-/g, '')
}

export function RecordManager({
  api,
  project,
  environment,
  message,
  section,
  heading,
  nested = false,
}: AreaProps & { section: string; heading?: string; nested?: boolean }) {
  const def = definitions[section]
  const projectId = project?.id ?? ''
  const [editor, setEditor] = useState<Row | null>(null)
  const [values, setValues] = useState<Record<string, string>>({})
  const [error, setError] = useState('')
  const [remove, setRemove] = useState<string[]>([])
  const [preview, setPreview] = useState(false)
  const [secret, setSecret] = useState('')
  const [response, setResponse] = useState('')
  const all = rowsFor(api.state, projectId, section)
  const rows = environmentRows(all, environment)
  const pendingLimit = !!(
    project &&
    def.limit &&
    project.plan === 'Безкоштовний' &&
    all.length >= def.limit
  )
  if (project && def.premium && project.plan !== 'Преміальний')
    return (
      <>
        <Heading title={def.title} />
        <PremiumGate project={project} />
      </>
    )

  const change = (key: string, value: string) => {
    setValues((current) => ({ ...current, [key]: value }))
    setError('')
  }
  function open(row?: Row) {
    setError('')
    setPreview(false)
    setResponse('')
    const record = row ?? makeRow({ status: def.status?.[0] ?? '' })
    setValues(record)
    setEditor(record)
  }
  function save() {
    if (!editor) return
    const existing = all.some((row) => row.id === editor.id)
    if (!existing && pendingLimit) {
      setError('Досягнуто ліміту магазину.')
      return
    }
    if (!values.name?.trim()) {
      setError('Введіть назву.')
      return
    }
    if (
      section === 'products' &&
      all.some(
        (row) =>
          row.id !== editor.id && row.code?.toLowerCase() === values.code?.trim().toLowerCase()
      )
    ) {
      setError('Цей ID товару вже використовується.')
      return
    }
    if (
      section === 'coupons' &&
      (Number(values.discount) > 100 ||
        all.some(
          (row) =>
            row.id !== editor.id && row.name.toUpperCase() === values.name.trim().toUpperCase()
        ))
    ) {
      setError('Код має бути унікальним, а знижка не може перевищувати 100%.')
      return
    }
    if (
      section === 'sales' &&
      (values.end <= values.start ||
        (values.discountType === 'Відсоткова' && Number(values.discount) > 100))
    ) {
      setError('Перевірте дати й розмір знижки.')
      return
    }
    if (
      section === 'subscriptions' &&
      values.renew === 'Тестове автопродовження' &&
      !api.state.data[projectId]?.providers.length
    ) {
      setError('Спочатку налаштуйте тестову платіжну інтеграцію.')
      return
    }
    if (
      section === 'products' &&
      values.delivery === 'Зміна даних Backend' &&
      (!values.collection || !values.field || !(Number(values.amount) > 0))
    ) {
      setError('Вкажіть колекцію, числове поле й додатне значення.')
      return
    }
    if (section === 'licenses' && values.type === 'Тимчасова' && !values.expires) {
      setError('Вкажіть термін дії ліцензії.')
      return
    }
    if (section === 'news' && values.status === 'Заплановано' && !values.start) {
      setError('Вкажіть дату запланованої публікації.')
      return
    }
    try {
      if (values.custom) parseObject(values.custom)
    } catch {
      setError('Власні поля мають бути JSON-об’єктом.')
      return
    }
    const next: Row = { ...editor, ...values, name: values.name.trim() }
    if (['keys', 'webhooks'].includes(section) && !existing) {
      const raw = demoSecret()
      next.masked = 'demo_••••' + raw.slice(-4)
      next.environment = environment
      setSecret(raw)
    }
    const count =
      section === 'licenses' && !existing ? Math.max(1, Math.min(20, Number(values.count) || 1)) : 1
    const batch = Array.from({ length: count }, (_, index) =>
      section === 'licenses' && !existing
        ? {
            ...next,
            id: index ? uid() : next.id,
            masked: 'DEMO-••••-' + uid().slice(0, 4).toUpperCase(),
          }
        : next
    )
    api.table(
      projectId,
      section,
      existing ? 'Оновлено запис' : 'Створено запис',
      next.name,
      (current) =>
        existing
          ? current.map((row) => (row.id === editor.id ? next : row))
          : [...batch, ...current]
    )
    setEditor(null)
    message('Зміни збережено')
  }

  function rotate() {
    if (!editor) return
    const raw = demoSecret()
    api.table(projectId, 'keys', 'Ротація демо-ключа', editor.name, (current) =>
      current.map((row) =>
        row.id === editor.id
          ? { ...row, masked: 'demo_••••' + raw.slice(-4), status: 'Активний' }
          : row
      )
    )
    setEditor(null)
    setSecret(raw)
  }
  function testWebhook() {
    if (!editor || !all.some((item) => item.id === editor.id)) return
    const event = values.events?.split(', ')[0] || 'order.paid'
    const run = makeRow({
      name: event,
      event,
      url: values.url,
      status: '200',
      duration: '18 мс',
      attempts: '1',
      environment,
      request: JSON.stringify({ event, test: true }, null, 2),
      response: '{"received":true}',
    })
    api.table(projectId, 'webhookRuns', 'Симульовано доставку Webhook', editor.name, (current) => [
      run,
      ...current,
    ])
    message('Тестову подію симульовано')
  }

  const extra: Field[] =
    section === 'products'
      ? values.delivery === 'Зміна даних Backend'
        ? [
            {
              key: 'collection',
              label: 'Колекція',
              options: rowsFor(api.state, projectId, 'collections').map((entry) => entry.name),
            },
            { key: 'field', label: 'Числове поле' },
            { key: 'amount', label: 'Збільшити на', type: 'number' },
          ]
        : values.delivery === 'Webhook'
          ? [
              {
                key: 'target',
                label: 'Webhook',
                options: rowsFor(api.state, projectId, 'webhooks').map((entry) => entry.name),
              },
            ]
          : values.delivery === 'Серверна функція'
            ? [
                {
                  key: 'target',
                  label: 'Серверна функція',
                  options: rowsFor(api.state, projectId, 'functions').map((entry) => entry.name),
                },
              ]
            : values.delivery === 'Цифровий файл'
              ? [{ key: 'target', label: 'Файл', type: 'file' }]
              : values.delivery === 'Завантажений ключ'
                ? [{ key: 'target', label: 'Демо-мітка набору ключів' }]
                : values.delivery === 'Генерація ліцензії'
                  ? [
                      {
                        key: 'target',
                        label: 'Шаблон ліцензії',
                        options: ['Безстрокова', 'Тимчасова'],
                      },
                    ]
                  : []
      : section === 'subscriptions' && values.period === 'Власний період'
        ? [{ key: 'days', label: 'Кількість днів', type: 'number' }]
        : []

  const title = heading || def.title
  const create = !def.readOnly && (
    <Button type="primary" htmlType="submit" disabled={pendingLimit} onClick={() => open()}>
      <Plus size={16} />
      {def.button}
    </Button>
  )
  return (
    <>
      {nested ? (
        <div className="dc-section-title">
          <h2>{title}</h2>
          {create}
        </div>
      ) : (
        <Heading title={title} subtitle={def.description}>
          {create}
          {section === 'licenses' && (
            <Button
              htmlType="submit"
              onClick={() =>
                exportCsv(
                  'licenses',
                  def.columns.map((key) => labels[key] || key),
                  rows.map((row) => def.columns.map((key) => row[key] || ''))
                )
              }
            >
              <Download size={16} /> CSV
            </Button>
          )}
        </Heading>
      )}
      {project && def.limit && project.plan === 'Безкоштовний' ? (
        <div className="dc-callout">
          Використано {all.length} з {def.limit}.{' '}
          {pendingLimit ? 'Ліміт магазину вичерпано.' : 'Ліміт залежить від тарифу магазину.'}
        </div>
      ) : null}
      <DataTable
        rows={rows}
        columns={def.columns}
        inspect={open}
        bulk={def.readOnly ? undefined : setRemove}
      />
      {def === definitions.subscriptions && (
        <RecordManager
          key="subscriber-list"
          api={api}
          project={project}
          message={message}
          environment={environment}
          section="members"
          nested
        />
      )}
      {section === 'webhooks' && (
        <RecordManager
          api={api}
          project={project}
          message={message}
          environment={environment}
          section="webhookRuns"
          nested
        />
      )}
      {section === 'versions' && (
        <Card size="small" title="Перевірка версії" classNames={{ body: 'dc-stack' }}>
          <pre className="dc-code">GET /versions/latest?channel=Stable</pre>
          <Button
            htmlType="submit"
            onClick={() =>
              setResponse(
                JSON.stringify(
                  {
                    demo: true,
                    latest:
                      rows
                        .filter((row) => row.channel === 'Stable' && row.status === 'Доступна')
                        .sort((a, b) => Number(b.build) - Number(a.build))[0]?.name ?? null,
                  },
                  null,
                  2
                )
              )
            }
          >
            Перевірити в Sandbox
          </Button>
          {response && <pre className="dc-code">{response}</pre>}
        </Card>
      )}
      {section === 'licenses' && (
        <Card size="small" classNames={{ body: 'dc-stack' }}>
          <h2>Ліцензійний API · Sandbox</h2>
          <div className="dc-actions">
            {['Активація', 'Перевірка', 'Деактивація', 'Статус'].map((action) => (
              <Button
                htmlType="submit"
                key={action}
                onClick={() =>
                  setResponse(
                    JSON.stringify(
                      {
                        demo: true,
                        action,
                        active: action !== 'Деактивація',
                        id: rows[0]?.id ?? null,
                      },
                      null,
                      2
                    )
                  )
                }
              >
                {action}
              </Button>
            ))}
          </div>
          {response && <pre className="dc-code">{response}</pre>}
        </Card>
      )}
      {editor && (
        <Modal
          title={
            def.readOnly
              ? 'Деталі запису'
              : all.some((row) => row.id === editor.id)
                ? 'Редагувати запис'
                : def.button
          }
          close={() => setEditor(null)}
          wide
        >
          {def.readOnly ? (
            <div className="dc-stack">
              <dl className="dc-summary">
                {Object.entries(editor)
                  .filter(([key]) => !['request', 'response'].includes(key))
                  .map(([key, value]) => (
                    <div key={key}>
                      <dt>{labels[key] ?? key}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
              </dl>
              {editor.request && (
                <>
                  <h3>Тіло запиту</h3>
                  <pre className="dc-code">{editor.request}</pre>
                </>
              )}
              {editor.response && (
                <>
                  <h3>Тіло відповіді</h3>
                  <pre className="dc-code">{editor.response}</pre>
                </>
              )}
              {section === 'webhookRuns' && (
                <Button
                  htmlType="submit"
                  onClick={() => {
                    api.table(
                      projectId,
                      section,
                      'Симульовано повторну доставку',
                      editor.event,
                      (current) =>
                        current.map((row) =>
                          row.id === editor.id
                            ? { ...row, attempts: String(Number(row.attempts) + 1) }
                            : row
                        )
                    )
                    setEditor(null)
                    message('Повторну доставку симульовано')
                  }}
                >
                  Повторити тест
                </Button>
              )}
            </div>
          ) : (
            <form
              className="dc-stack"
              onSubmit={(event) => {
                event.preventDefault()
                save()
              }}
            >
              <div className="dc-grid dc-two">
                {[
                  ...def.fields,
                  ...extra,
                  ...(def.status ? [{ key: 'status', label: 'Статус', options: def.status }] : []),
                ].map((field) => (
                  <FormField
                    key={field.key}
                    field={field}
                    value={values[field.key] || ''}
                    change={(value) => change(field.key, value)}
                  />
                ))}
              </div>
              {section === 'news' && (
                <Button htmlType="button" onClick={() => setPreview(!preview)}>
                  <Eye size={16} /> Попередній перегляд
                </Button>
              )}
              {section === 'news' && preview && (
                <Card size="small">
                  <h2>{values.name}</h2>
                  {values.image && <img className="dc-preview-cover" src={values.image} alt="" />}
                  <pre className="dc-markdown">{values.description}</pre>
                </Card>
              )}
              {section === 'support' && all.some((row) => row.id === editor.id) && (
                <>
                  <pre className="dc-markdown">
                    {values.thread || 'У зверненні ще немає відповідей.'}
                  </pre>
                  <FormField
                    field={{
                      key: 'reply',
                      label: 'Нова відповідь',
                      type: 'textarea',
                      optional: true,
                    }}
                    value={values.reply || ''}
                    change={(value) => setValues((current) => ({ ...current, reply: value }))}
                  />
                  <Button
                    htmlType="button"

                    disabled={!values.reply?.trim()}
                    onClick={() =>
                      setValues((current) => ({
                        ...current,
                        thread: [current.thread, 'Ви: ' + current.reply].filter(Boolean).join('\n'),
                        reply: '',
                      }))
                    }
                  >
                    Додати до листування
                  </Button>
                </>
              )}
              {section === 'users' && (
                <>
                  <div className="dc-actions">
                    <Badge>{'Покупок: ' + (editor.purchases || 0)}</Badge>
                    <Badge>{'Сесій: ' + (values.sessions || 0)}</Badge>
                    <Button
                      htmlType="button"

                      onClick={() => change('sessions', '0')}
                    >
                      Завершити сесії
                    </Button>
                  </div>
                  <ul>
                    {['orders', 'members', 'licenses']
                      .flatMap((table) =>
                        rowsFor(api.state, projectId, table).filter(
                          (row) =>
                            [row.buyer, row.user, row.name].includes(editor.id) ||
                            [row.buyer, row.user].includes(editor.name)
                        )
                      )
                      .map((row) => (
                        <li key={row.id}>
                          {row.name} · {row.status || row.payment}
                        </li>
                      ))}
                  </ul>
                </>
              )}
              {section === 'keys' && all.some((row) => row.id === editor.id) && (
                <Button htmlType="button" onClick={rotate}>
                  Ротувати демо-ключ
                </Button>
              )}
              {section === 'webhooks' && (
                <Button
                  htmlType="button"
                  disabled={!all.some((row) => row.id === editor.id)}
                  onClick={testWebhook}
                >
                  Симулювати тестову подію
                </Button>
              )}
              {error && <ErrorBox>{error}</ErrorBox>}
              <div className="dc-actions">
                <Button htmlType="button" onClick={() => setEditor(null)}>
                  Скасувати
                </Button>
                <Button type="primary" htmlType="submit">
                  Зберегти
                </Button>
              </div>
            </form>
          )}
        </Modal>
      )}
      {secret && (
        <Modal title="Демонстраційний секрет" close={() => setSecret('')}>
          <p>Це одноразовий показ. У сховищі залишиться лише маска.</p>
          <pre className="dc-code">{secret}</pre>
        </Modal>
      )}
      {remove.length > 0 && (
        <Confirm
          title="Видалити вибрані записи?"
          text="Зміна стосується локальних даних прототипу."
          close={() => setRemove([])}
          confirm={() => {
            api.table(projectId, section, 'Видалено записи', String(remove.length), (current) =>
              current.filter((row) => !remove.includes(row.id))
            )
            setRemove([])
            message('Записи видалено')
          }}
        />
      )}
    </>
  )
}

export function TableManager(props: AreaProps & { section: string }) {
  const definition: Definition | undefined = definitions[props.section]
  return definition ? <RecordManager {...props} /> : null
}
