import { Button, Card, Dropdown, Input, Progress, Segmented, Statistic } from 'antd'
import { ActionLink } from '~/console/action_link'
import { Link, router } from '@inertiajs/react'
import { useEffect, useState } from 'react'
import {
  ArrowRight,
  BookOpen,
  Box,
  Check,
  Copy,
  Download,
  Gamepad2,
  LayoutGrid,
  List,
  Monitor,
  MoreHorizontal,
  Plus,
  Radio,
  ShoppingBag,
  Users,
  Wallet,
} from 'lucide-react'
import { dataFor, exportCsv, rowsFor } from './mock_api'
import { orderColumns } from './commerce'
import {
  day,
  hryvnia,
  makeRow,
  plans,
  projectPath,
  root,
  slugify,
  timestamp,
  type Project,
} from './model'
import type { AreaProps } from './records'
import {
  Badge,
  Confirm,
  copyValue,
  DataTable,
  Empty,
  ErrorBox,
  FormField,
  Heading,
  Modal,
  Upload,
} from './ui'

const periods = [
  ['7 днів', 7],
  ['30 днів', 30],
  ['90 днів', 90],
  ['Рік', 365],
] as const
const metrics = [Wallet, ShoppingBag, Radio, Users, Box]
const money = (rows: ReturnType<typeof makeRow>[]) =>
  rows.reduce((total, row) => total + (row.payment === 'Оплачено' ? Number(row.amount) || 0 : 0), 0)
const allOrders = (props: AreaProps) =>
  props.project
    ? rowsFor(props.api.state, props.project.id, 'orders')
    : props.api.state.projects.flatMap((project) => rowsFor(props.api.state, project.id, 'orders'))

function Chart({ values, labels, title }: { values: number[]; labels: string[]; title: string }) {
  const [index, setIndex] = useState<number | null>(null)
  const max = Math.max(1, ...values)
  const selected = index !== null && index < values.length ? index : values.length - 1
  return (
    <div className="dc-chart">
      <div className="dc-section-title">
        <strong>{title}</strong>
        <span>
          {labels[selected]} · {hryvnia(values[selected] ?? 0)}
        </span>
      </div>
      <div className="dc-chart-bars" aria-label={title}>
        {values.map((value, i) => (
          <button
            key={i}
            type="button"
            aria-label={labels[i] + ': ' + hryvnia(value)}
            aria-pressed={i === selected}
            onPointerEnter={() => setIndex(i)}
            onFocus={() => setIndex(i)}
            onClick={() => setIndex(i)}
          >
            <span style={{ height: Math.max(2, (100 * value) / max) + '%' }} />
          </button>
        ))}
      </div>
      <div className="dc-chart-axis">
        <span>{labels[0]}</span>
        <span>{labels[Math.floor(labels.length / 2)]}</span>
        <span>{labels.at(-1)}</span>
      </div>
    </div>
  )
}

export function Analytics(props: AreaProps & { compact?: boolean; section?: string }) {
  const { api, project, compact, section } = props
  const [days, setDays] = useState(30)
  const orders = allOrders(props)
  const end = Date.now()
  const duration = days * 86400000
  const within = (start: number, finish: number) =>
    orders.filter((row) => Date.parse(row.created) > start && Date.parse(row.created) <= finish)
  const current = within(end - duration, end)
  const previous = within(end - duration * 2, end - duration)
  const revenue = money(current)
  const comparison = money(previous)
  const scope = project ? [project] : api.state.projects.filter((item) => !item.archived)
  const data = scope.map((item) => dataFor(api.state, item.id).tables)
  const users = data.flatMap((table) => table.users ?? [])
  const active = data
    .flatMap((table) => table.members ?? [])
    .filter((item) => item.status === 'Активна')
  const unique = new Set(current.map((row) => row.buyer)).size
  const stats: [string, string | number][] = [
    ...(project ? [] : [['Проєкти', scope.length] as [string, number]]),
    ['Продажі', hryvnia(revenue)],
    ['Замовлення', current.length],
    ['Активні підписки', active.length],
    ['Користувачі', users.length],
    ...(compact && !project
      ? []
      : ([
          ['Середній чек', hryvnia(current.length ? Math.round(revenue / current.length) : 0)],
          ['Покупці', unique],
          [
            'Нові користувачі',
            users.filter((row) => Date.parse(row.created) > end - duration).length,
          ],
          ['Активні користувачі', users.filter((row) => row.status === 'Активний').length],
          [
            'Завершені підписки',
            data.flatMap((table) => table.members ?? []).filter((row) => row.status === 'Завершена')
              .length,
          ],
          ['Перегляди магазину', '—'],
          ['Конверсія', '—'],
          ['API-запити', data.flatMap((table) => table.requests ?? []).length],
          [
            'Активовані ліцензії',
            data.flatMap((table) => table.devices ?? []).filter((row) => row.status === 'Активний')
              .length,
          ],
        ] as [string, string | number][])),
  ]
  const count = days === 7 ? 7 : 15
  const part = duration / count
  const buckets = Array.from({ length: count }, (_, i) => end - duration + (i + 1) * part)
  const values = buckets.map((boundary) => money(within(boundary - part, boundary)))
  const productSales = Array.from(new Set(current.map((row) => row.product))).map((name) =>
    makeRow({ name, amount: String(money(current.filter((row) => row.product === name))) })
  )
  return (
    <>
      {!compact && (
        <Heading
          title={
            section === 'analytics/sales'
              ? 'Продажі'
              : section === 'analytics/audience'
                ? 'Аудиторія'
                : section === 'analytics/subscriptions'
                  ? 'Аналітика підписок'
                  : 'Загальна аналітика'
          }
          subtitle="Показники локальних демонстраційних операцій."
        >
          <Button
            htmlType="submit"
            onClick={() =>
              exportCsv(
                'digames-analytics',
                ['Показник', 'Значення'],
                stats.map(([label, value]) => [label, String(value)])
              )
            }
          >
            <Download size={16} /> Експорт CSV
          </Button>
        </Heading>
      )}
      <div className={'dc-kpis' + (compact && !project ? ' dc-kpis-five' : '')}>
        {stats.map(([label, value], index) => {
          const Icon = metrics[index % metrics.length]
          return (
            <Card key={label} size="small">
              <Statistic
                title={label}
                value={value}
                prefix={<Icon size={17} className="dc-stat-icon" />}
              />
            </Card>
          )
        })}
      </div>
      <Card size="small" classNames={{ body: 'dc-stack' }}>
        <div className="dc-section-title">
          <div>
            <h2>Динаміка продажів</h2>
            <p>Попередній період: {hryvnia(comparison)} · Демо</p>
          </div>
          <Segmented<number>
            aria-label="Період"
            size="small"
            value={days}
            options={periods.map(([label, value]) => ({ label, value }))}
            onChange={setDays}
          />
        </div>
        <Chart
          title="Обсяг продажів"
          values={values}
          labels={buckets.map((value) => day(new Date(value).toISOString()))}
        />
      </Card>
      {!compact && (
        <>
          <div className="dc-grid dc-two">
            <Card size="small" classNames={{ body: 'dc-stack' }}>
              <h2>Платформи проєктів</h2>
              {['Windows', 'Android', 'Linux'].map((name) => (
                <div className="dc-section-title" key={name}>
                  <span>{name}</span>
                  <Badge>
                    {String(scope.filter((item) => item.platforms.includes(name)).length)}
                  </Badge>
                </div>
              ))}
            </Card>
            <Card size="small" classNames={{ body: 'dc-stack' }}>
              <h2>Джерела переходів</h2>
              <Empty title="Телеметрію переходів не підключено" />
            </Card>
            <Card size="small" classNames={{ body: 'dc-stack' }}>
              <h2>Динаміка реєстрацій</h2>
              {buckets.slice(-5).map((boundary) => (
                <div className="dc-section-title" key={boundary}>
                  <span>{day(new Date(boundary).toISOString())}</span>
                  <Badge>
                    {String(
                      users.filter(
                        (row) =>
                          Date.parse(row.created) > boundary - part &&
                          Date.parse(row.created) <= boundary
                      ).length
                    )}
                  </Badge>
                </div>
              ))}
            </Card>
            <Card size="small" classNames={{ body: 'dc-stack' }}>
              <h2>Динаміка підписок</h2>
              {buckets.slice(-5).map((boundary) => (
                <div className="dc-section-title" key={boundary}>
                  <span>{day(new Date(boundary).toISOString())}</span>
                  <Badge>
                    {String(
                      active.filter(
                        (row) =>
                          Date.parse(row.created) > boundary - part &&
                          Date.parse(row.created) <= boundary
                      ).length
                    )}
                  </Badge>
                </div>
              ))}
            </Card>
          </div>
          <div className="dc-section-title">
            <h2>Продажі за товарами</h2>
          </div>
          <DataTable rows={productSales} columns={['name', 'amount']} />
        </>
      )}
    </>
  )
}

export function ProjectIcon({ project }: { project: Project }) {
  return (
    <span className="dc-project-icon">
      {project.icon[0] ? (
        <img src={project.icon[0]} alt="" />
      ) : project.type === 'Гра' ? (
        <Gamepad2 size={23} />
      ) : (
        <Monitor size={23} />
      )}
    </span>
  )
}

export function Projects({ api, message, heading = true }: AreaProps & { heading?: boolean }) {
  const [mode, setMode] = useState('cards')
  const [query, setQuery] = useState('')
  const [confirm, setConfirm] = useState<Project | null>(null)
  const projects = api.state.projects.filter(
    (item) =>
      !item.archived &&
      (mode === 'table' ||
        item.name.toLocaleLowerCase('uk').includes(query.toLocaleLowerCase('uk')))
  )
  const rows = projects.map((item) => ({
    id: item.id,
    created: item.updated,
    updated: item.updated,
    name: item.name,
    type: item.type,
    status: item.status,
    plan: item.plan,
    image: item.icon[0],
    users: String(rowsFor(api.state, item.id, 'users').length),
    products: String(rowsFor(api.state, item.id, 'products').length),
  }))
  return (
    <>
      {heading ? (
        <Heading title="Мої проєкти" subtitle="Відкрийте магазин або створіть новий проєкт.">
          <ActionLink type="primary" href={root + '/projects/create'}>
            <Plus size={16} /> Створити проєкт
          </ActionLink>
        </Heading>
      ) : (
        <div className="dc-section-title">
          <h2>Мої проєкти</h2>
          <Link className="dc-text-link" href={root + '/projects'}>
            Усі проєкти <ArrowRight size={15} />
          </Link>
        </div>
      )}
      {!api.state.projects.some((item) => !item.archived) ? (
        <Empty
          title="Створіть перший проєкт"
          description="Оберіть гру або застосунок, додайте опис та налаштуйте магазин."
        >
          <ActionLink type="primary" href={root + '/projects/create'}>
            <Plus size={17} /> Створити проєкт
          </ActionLink>
        </Empty>
      ) : (
        <>
          <div className="dc-section-title">
            {mode === 'cards' && (
              <Input
                className="dc-filter-input"
                aria-label="Пошук проєктів"
                placeholder="Знайти проєкт…"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            )}
            <Segmented
              aria-label="Вигляд проєктів"
              value={mode}
              onChange={setMode}
              options={[
                { value: 'cards', label: 'Картки', icon: <LayoutGrid size={15} /> },
                { value: 'table', label: 'Таблиця', icon: <List size={15} /> },
              ]}
            />
          </div>
          {mode === 'table' ? (
            <DataTable
              rows={rows}
              columns={['name', 'type', 'status', 'plan', 'users', 'products', 'updated']}
              inspect={(row) => router.visit(projectPath(row.id))}
            />
          ) : projects.length ? (
            <div className="dc-grid dc-three">
              {projects.map((item) => (
                <Card
                  size="small"
                  className="dc-project-card"
                  classNames={{ body: 'dc-stack' }}
                  key={item.id}
                >
                  <div className="dc-section-title">
                    <ProjectIcon project={item} />
                    <Dropdown
                      trigger={['click']}
                      menu={{
                        items: [
                          {
                            key: 'edit',
                            label: 'Редагувати магазин',
                            onClick: () => router.visit(projectPath(item.id, 'store')),
                          },
                          {
                            key: 'copy',
                            label: 'Копіювати ID',
                            onClick: () => void copyValue(item.id, message),
                          },
                          {
                            key: 'hide',
                            label: 'Приховати проєкт',
                            danger: true,
                            onClick: () => setConfirm(item),
                          },
                        ],
                      }}
                    >
                      <Button
                        type="text"
                        aria-label="Дії проєкту"
                        icon={<MoreHorizontal size={19} />}
                      />
                    </Dropdown>
                  </div>
                  <div>
                    <h3>{item.name}</h3>
                    <small>
                      {item.type} · {day(item.updated)}
                    </small>
                  </div>
                  <p>{item.summary || 'Опис ще не додано.'}</p>
                  <div className="dc-actions">
                    <Badge>{item.status}</Badge>
                    <Badge>{item.plan}</Badge>
                  </div>
                  <div className="dc-project-count">
                    <span>
                      <Users size={15} /> {rowsFor(api.state, item.id, 'users').length} користувачів
                    </span>
                    <span>
                      <Box size={15} /> {rowsFor(api.state, item.id, 'products').length} товарів
                    </span>
                  </div>
                  <ActionLink href={projectPath(item.id)}>
                    Керувати <ArrowRight size={15} />
                  </ActionLink>
                </Card>
              ))}
            </div>
          ) : (
            <Empty title="Проєктів за пошуком немає" />
          )}
        </>
      )}
      {confirm && (
        <Confirm
          title="Приховати проєкт?"
          text="Чернетки й дані магазину залишаться в кабінеті."
          phrase={confirm.name}
          close={() => setConfirm(null)}
          confirm={() => {
            api.project({ ...confirm, status: 'Приховано' })
            setConfirm(null)
            message('Проєкт приховано в макеті')
          }}
        />
      )}
    </>
  )
}

function Checklist({ api, project, message }: AreaProps & { project: Project }) {
  const { id } = project
  const data = dataFor(api.state, id)
  const checklist = [
    ['Заповнити інформацію', !!(project.name && project.summary && project.description), 'store'],
    ['Завантажити іконку та обкладинку', !!(project.icon.length && project.cover.length), 'store'],
    [
      'Додати активний товар',
      !!data.tables.products?.some((row) => row.status === 'Активний'),
      'products',
    ],
    ['Налаштувати тестову оплату', !!data.providers.length, 'payments'],
    [
      'Налаштувати видачу',
      !!data.tables.products?.some((row) => row.status === 'Активний' && row.delivery),
      'products',
    ],
    ['Підготувати заявку на модерацію', !!data.settings.reviewSubmitted, 'publication'],
  ] as const
  const complete = checklist.filter(([, done]) => done).length
  return (
    <Card size="small" classNames={{ body: 'dc-stack' }}>
      <div className="dc-section-title">
        <h2>Підготовка до публікації</h2>
        <Badge>{complete + ' / ' + checklist.length}</Badge>
      </div>
      <Progress
        aria-label="Підготовка до публікації"
        percent={Math.round((100 * complete) / checklist.length)}
      />
      <ul className="dc-checklist">
        {checklist.map(([label, done, section]) => (
          <li key={label}>
            <Link href={projectPath(id, section)}>
              <span className={done ? 'dc-done' : ''}>{done ? <Check size={13} /> : null}</span>
              {label}
              <ArrowRight size={14} />
            </Link>
          </li>
        ))}
      </ul>
      <Button
        type="primary"
        htmlType="submit"
        disabled={
          !checklist.slice(0, 5).every(([, done]) => done) || !!data.settings.reviewSubmitted
        }
        onClick={() => {
          api.updateData(id, 'Підготовлено заявку на модерацію', project.name, (current) => ({
            ...current,
            settings: { ...current.settings, reviewSubmitted: new Date().toISOString() },
          }))
          api.project({
            ...project,
            status: project.status === 'Опубліковано' ? project.status : 'На модерації',
          })
          message('Заявку збережено в демонстраційному режимі')
        }}
      >
        Підготувати заявку
      </Button>
    </Card>
  )
}

export function Overview(props: AreaProps) {
  const { api, project, message } = props
  const [preview, setPreview] = useState(false)
  const orders = allOrders(props).slice(0, 7)
  return (
    <>
      {project ? (
        <Heading title={project.name} subtitle={project.summary}>
          <Button htmlType="submit" onClick={() => setPreview(true)}>
            Переглянути магазин
          </Button>
          <ActionLink type="primary" href={projectPath(project.id, 'store')}>
            Редагувати
          </ActionLink>
        </Heading>
      ) : (
        <Heading
          title="Вітаємо, розробнику!"
          subtitle="Керуйте своїми проєктами та розвивайте їх разом із Дігеймс."
        >
          <ActionLink type="primary" href={root + '/projects/create'}>
            <Plus size={18} /> Створити проєкт
          </ActionLink>
        </Heading>
      )}
      {project && (
        <Card size="small" classNames={{ body: 'dc-project-line' }}>
          <ProjectIcon project={project} />
          <Badge>{project.type}</Badge>
          <Badge>{project.status}</Badge>
          <Badge>{project.plan}</Badge>
          <Button
            size="small"
            htmlType="submit"
            onClick={() => void copyValue(project.id, message)}
          >
            <Copy size={14} /> ID: {project.id.slice(0, 12)}
          </Button>
          <ActionLink size="small" href={projectPath(project.id, 'settings')}>
            Інші дії
          </ActionLink>
        </Card>
      )}
      <Analytics {...props} compact />
      {project ? (
        <Checklist {...props} project={project} />
      ) : (
        <Projects {...props} heading={false} />
      )}
      <div className="dc-section-title">
        <h2>Останні замовлення</h2>
        <Link
          className="dc-text-link"
          href={project ? projectPath(project.id, 'orders') : root + '/orders'}
        >
          Усі замовлення <ArrowRight size={15} />
        </Link>
      </div>
      <DataTable rows={orders} columns={orderColumns} />
      <div className="dc-grid dc-two">
        <Card size="small" classNames={{ body: 'dc-stack' }}>
          <h2>Нещодавня активність</h2>
          {api.state.audit.slice(0, 5).map((event) => (
            <div className="dc-activity" key={event.id}>
              <span className="dc-icon-tile">
                <Radio size={15} />
              </span>
              <div>
                <strong>{event.action}</strong>
                <p>
                  {event.target} · {timestamp(event.date)}
                </p>
              </div>
            </div>
          ))}
          {!api.state.audit.length && <p>Дії з’являться після першої зміни.</p>}
        </Card>
        <Card size="small" classNames={{ body: 'dc-stack' }}>
          <h2>Важливі сповіщення</h2>
          <p>Ви працюєте з локальними даними. Використовуйте Test для перевірки магазину.</p>
          <Link className="dc-text-link" href={root + '/notifications'}>
            Сповіщення <ArrowRight size={15} />
          </Link>
          <h3>Платіжні інтеграції</h3>
          <p>
            {project
              ? dataFor(api.state, project.id).providers.join(', ') || 'Провайдерів ще немає'
              : api.state.projects.filter((item) => dataFor(api.state, item.id).providers.length)
                  .length + ' магазинів із тестовою інтеграцією'}
          </p>
          <Link
            className="dc-text-link"
            href={project ? projectPath(project.id, 'payments') : root + '/billing'}
          >
            Налаштувати <ArrowRight size={15} />
          </Link>
        </Card>
        <Card size="small" classNames={{ body: 'dc-stack' }}>
          <h2>Новини для розробників</h2>
          <strong>Знайомство із Sandbox</strong>
          <p>Створіть товар і перевірте його видачу через тестове замовлення.</p>
          <Link
            className="dc-text-link"
            href={project ? projectPath(project.id, 'orders') : root + '/docs'}
          >
            Дізнатися більше <ArrowRight size={15} />
          </Link>
        </Card>
        <Card size="small" classNames={{ body: 'dc-stack' }}>
          <span className="dc-icon-tile">
            <BookOpen size={18} />
          </span>
          <h2>Швидкий доступ</h2>
          <Link className="dc-text-link" href={root + '/docs'}>
            Документація та SDK <ArrowRight size={15} />
          </Link>
          <Link className="dc-text-link" href={root + '/support'}>
            Технічна підтримка <ArrowRight size={15} />
          </Link>
        </Card>
      </div>
      {preview && project && (
        <Modal title="Попередній перегляд магазину" close={() => setPreview(false)} wide>
          <StorePreview
            project={project}
            settings={dataFor(api.state, project.id).settings}
            products={rowsFor(api.state, project.id, 'products')}
          />
        </Modal>
      )}
    </>
  )
}

function StorePreview({
  project,
  settings,
  products,
}: {
  project: Project
  settings: Record<string, string>
  products: ReturnType<typeof makeRow>[]
}) {
  const [mobile, setMobile] = useState(false)
  const pinned = (settings.pinned || '').split(',').map((item) => item.trim())
  const recommended = (settings.recommended || '').split(',').map((item) => item.trim())
  const visible = products
    .filter((item) => item.status === 'Активний')
    .sort((a, b) => {
      const priority = Number(pinned.includes(b.name)) - Number(pinned.includes(a.name))
      if (priority) return priority
      if (settings.sort === 'За ціною') return Number(a.price) - Number(b.price)
      if (settings.sort === 'За назвою') return a.name.localeCompare(b.name, 'uk')
      return b.created.localeCompare(a.created)
    })
  return (
    <div className="dc-stack">
      <Segmented
        aria-label="Розмір попереднього перегляду"
        value={mobile ? 'mobile' : 'desktop'}
        options={[
          { label: 'Комп’ютер', value: 'desktop' },
          { label: 'Телефон', value: 'mobile' },
        ]}
        onChange={(value) => setMobile(value === 'mobile')}
      />
      <article className={'dc-store-preview dc-panel' + (mobile ? ' dc-store-mobile' : '')}>
        {(project.banner[0] || project.cover[0]) && (
          <img src={project.banner[0] || project.cover[0]} alt="" />
        )}
        <div className="dc-pad dc-stack">
          <ProjectIcon project={project} />
          <h2>{project.name || 'Назва проєкту'}</h2>
          <p>{project.summary}</p>
          <p>{project.description}</p>
          <div className="dc-actions">
            {project.platforms.map((name) => (
              <Badge key={name}>{name}</Badge>
            ))}
          </div>
          {project.screenshots.length > 0 && (
            <div className="dc-previews">
              {project.screenshots.map((image, index) => (
                <div key={index}>
                  <img src={image} alt={'Скріншот ' + (index + 1)} />
                </div>
              ))}
            </div>
          )}
          {project.website && /^https?:\/\//i.test(project.website) && (
            <a className="dc-text-link" href={project.website} target="_blank" rel="noreferrer">
              Сайт проєкту
            </a>
          )}
          {project.email && <span>Підтримка: {project.email}</span>}
          <h3>Товари</h3>
          {settings.categories && <p>{settings.categories}</p>}
          {visible.length ? (
            visible.map((item) => (
              <Card key={item.id} size="small" classNames={{ body: 'dc-section-title' }}>
                <strong>{item.name}</strong>
                <span>{hryvnia(Number(item.price) || 0)}</span>
                {pinned.includes(item.name) && <Badge>Закріплено</Badge>}
                {recommended.includes(item.name) && <Badge>Рекомендовано</Badge>}
              </Card>
            ))
          ) : (
            <p>Активних товарів ще немає.</p>
          )}
        </div>
      </article>
    </div>
  )
}

export function Store({ api, project, message }: AreaProps & { project: Project }) {
  const [draft, setDraft] = useState(project)
  const data = dataFor(api.state, project.id)
  const [settings, setSettings] = useState(data.settings)
  const [preview, setPreview] = useState(false)
  const [error, setError] = useState('')
  const [dirty, setDirty] = useState(false)
  useEffect(() => {
    if (!dirty) return
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault()
    }
    window.addEventListener('beforeunload', warn)
    const stop = router.on('before', () =>
      window.confirm('У магазині є незбережені зміни. Вийти без збереження?')
    )
    return () => {
      stop()
      window.removeEventListener('beforeunload', warn)
    }
  }, [dirty])
  function change(key: string, value: string) {
    setDraft({ ...draft, [key]: value })
    setDirty(true)
    setError('')
  }
  function save(publish: boolean) {
    if (!draft.name.trim() || !draft.summary.trim() || !draft.description.trim()) {
      setError('Заповніть назву, короткий і повний опис.')
      return
    }
    api.project(draft)
    api.updateData(
      project.id,
      publish ? 'Збережено локальну публікацію магазину' : 'Збережено чернетку магазину',
      draft.name,
      (current) => ({
        ...current,
        settings: {
          ...current.settings,
          ...settings,
          ...(publish ? { storePublished: new Date().toISOString() } : {}),
        },
      })
    )
    setDirty(false)
    message(
      publish ? 'Версію магазину позначено як опубліковану в макеті' : 'Чернетку магазину збережено'
    )
  }
  return (
    <>
      <Heading
        title="Інформація про проєкт"
        subtitle="Редагуйте вітрину і перевіряйте, як вона виглядатиме."
      >
        <Button htmlType="submit" onClick={() => setPreview(true)}>
          Переглянути магазин
        </Button>
      </Heading>
      <form
        className="dc-stack"
        onSubmit={(event) => {
          event.preventDefault()
          save((event.nativeEvent as SubmitEvent).submitter?.id === 'dc-store-publish')
        }}
      >
        <Card size="small" title="Основна інформація" classNames={{ body: 'dc-stack' }}>
          <div className="dc-grid dc-two">
            {[
              { key: 'name', label: 'Назва' },
              { key: 'email', label: 'Електронна пошта підтримки', type: 'email', optional: true },
              { key: 'website', label: 'Зовнішнє посилання', type: 'url', optional: true },
            ].map((field) => (
              <FormField
                key={field.key}
                field={field}
                value={draft[field.key as 'name' | 'email' | 'website']}
                change={(value) => change(field.key, value)}
              />
            ))}
          </div>
          <FormField
            field={{ key: 'summary', label: 'Короткий опис', type: 'textarea' }}
            rows={2}
            value={draft.summary}
            change={(value) => change('summary', value)}
          />
          <FormField
            field={{ key: 'description', label: 'Повний опис', type: 'textarea' }}
            rows={4}
            value={draft.description}
            change={(value) => change('description', value)}
          />
        </Card>
        <Card size="small" title="Зображення магазину">
          <div className="dc-grid dc-two">
            {(
              [
                ['icon', 'Іконка'],
                ['cover', 'Обкладинка'],
                ['banner', 'Банер'],
                ['screenshots', 'Галерея'],
              ] as const
            ).map(([key, label]) => (
              <Upload
                key={key}
                label={label}
                value={draft[key]}
                multiple={key === 'screenshots'}
                change={(value) => {
                  setDraft({ ...draft, [key]: value })
                  setDirty(true)
                }}
              />
            ))}
          </div>
        </Card>
        <Card size="small" title="Каталог">
          <div className="dc-grid dc-two">
            {[
              { key: 'categories', label: 'Категорії товарів' },
              {
                key: 'sort',
                label: 'Сортування',
                options: ['За назвою', 'За ціною', 'Спочатку нові'],
              },
              { key: 'pinned', label: 'Закріплені товари' },
              { key: 'recommended', label: 'Рекомендовані товари' },
            ].map((field) => (
              <FormField
                key={field.key}
                field={{ ...field, optional: true }}
                value={settings[field.key] || ''}
                change={(value) => {
                  setSettings({ ...settings, [field.key]: value })
                  setDirty(true)
                }}
              />
            ))}
          </div>
        </Card>
        {dirty && <div className="dc-callout">Є незбережені зміни.</div>}
        {error && <ErrorBox>{error}</ErrorBox>}
        <div className="dc-actions">
          <Button htmlType="submit">Зберегти чернетку</Button>
          <Button id="dc-store-publish" type="primary" htmlType="submit">
            Опублікувати в макеті
          </Button>
        </div>
      </form>
      {preview && (
        <Modal title="Попередній перегляд магазину" close={() => setPreview(false)} wide>
          <StorePreview project={draft} settings={settings} products={data.tables.products ?? []} />
        </Modal>
      )}
    </>
  )
}

export function Publication(props: AreaProps & { project: Project }) {
  const { project, api, message } = props
  const status = dataFor(api.state, project.id).settings.reviewSubmitted
  const [preview, setPreview] = useState(false)
  return (
    <>
      <Heading title="Публікація" subtitle="Перевірте готовність магазину та підготуйте заявку.">
        <Button htmlType="submit" onClick={() => setPreview(true)}>
          Переглянути магазин
        </Button>
      </Heading>
      <Checklist {...props} />
      <Card size="small" classNames={{ body: 'dc-stack' }}>
        <h2>Історія модерації</h2>
        <Badge>{project.status}</Badge>
        {status ? (
          <p>{timestamp(status)} · Заявка підготовлена в макеті.</p>
        ) : (
          <p>Заявок ще немає.</p>
        )}
        <p>Коментарі модератора та рішення з’являться після підключення модерації.</p>
        {status && (
          <Button
            htmlType="submit"
            onClick={() => {
              api.updateData(project.id, 'Відкликано локальну заявку', project.name, (data) => ({
                ...data,
                settings: { ...data.settings, reviewSubmitted: '' },
              }))
              if (project.status === 'На модерації') api.project({ ...project, status: 'Чернетка' })
              message('Заявку відкликано')
            }}
          >
            Повернути до чернетки
          </Button>
        )}
      </Card>
      {preview && (
        <Modal title="Попередній перегляд" close={() => setPreview(false)} wide>
          <StorePreview
            project={project}
            settings={dataFor(api.state, project.id).settings}
            products={rowsFor(api.state, project.id, 'products')}
          />
        </Modal>
      )}
    </>
  )
}

export function Plan({ api, project, message }: AreaProps & { project: Project }) {
  const [select, setSelect] = useState('')
  const data = dataFor(api.state, project.id)
  const premium = project.plan === 'Преміальний'
  return (
    <>
      <Heading title="Тарифний план" subtitle="Тариф застосовується лише до цього магазину." />
      <Card size="small" classNames={{ body: 'dc-stack' }}>
        <div className="dc-section-title">
          <h2>Поточний тариф</h2>
          <Badge>{project.plan}</Badge>
        </div>
        <p>{premium ? '119' : '0'} грн / місяць · Оплачений період у макеті відсутній</p>
        <div className="dc-actions">
          {[
            ['products', 'Товари', 5],
            ['subscriptions', 'Підписки', 1],
            ['news', 'Новини', 2],
          ].map(([key, label, limit]) => (
            <Badge key={key}>
              {label +
                ': ' +
                (data.tables[key]?.length || 0) +
                ' / ' +
                (premium ? 'без ліміту' : limit)}
            </Badge>
          ))}
        </div>
      </Card>
      <div className="dc-grid dc-two">
        {plans.map((plan) => (
          <div
            key={plan.name}
            className={'dc-panel dc-pad dc-stack' + (plan.price ? ' dc-plan-premium' : '')}
          >
            <h2>{plan.name}</h2>
            <strong>{plan.price} грн / місяць</strong>
            <ul className="dc-list">
              {plan.features.map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>
            <Button
              type="primary"
              htmlType="submit"
              disabled={project.plan === plan.name}
              onClick={() => setSelect(plan.name)}
            >
              {project.plan === plan.name ? 'Поточний тариф' : 'Обрати в макеті'}
            </Button>
          </div>
        ))}
      </div>
      <div className="dc-section-title">
        <h2>Історія змін тарифу</h2>
      </div>
      <DataTable
        rows={rowsFor(api.state, project.id, 'planHistory')}
        columns={['plan', 'status', 'created']}
      />
      {select && (
        <Confirm
          title={'Обрати тариф «' + select + '»?'}
          text={
            select === 'Безкоштовний'
              ? 'Преміальні дії стануть недоступними. Дані збережуться, а нові записи підпадатимуть під ліміти.'
              : 'Розширені функції стануть доступними лише в цьому магазині. Оплата не виконується.'
          }
          close={() => setSelect('')}
          confirm={() => {
            api.project({ ...project, plan: select })
            api.table(project.id, 'planHistory', 'Змінено тариф', project.name, (rows) => [
              makeRow({ plan: select, status: 'Демо' }),
              ...rows,
            ])
            setSelect('')
            message('Тариф оновлено в макеті')
          }}
        />
      )}
    </>
  )
}

export function ProjectSettings({ api, project, message }: AreaProps & { project: Project }) {
  const [values, setValues] = useState({
    slug: project.slug,
    languages: project.languages,
    access: project.access,
    notify: dataFor(api.state, project.id).settings.notify || 'Увімкнено',
  })
  const [action, setAction] = useState('')
  const [error, setError] = useState('')
  return (
    <>
      <Heading
        title="Загальні налаштування"
        subtitle="Керуйте ідентифікаторами, мовами, доступом і даними проєкту."
      />
      <form
        className="dc-panel dc-pad dc-stack"
        onSubmit={(event) => {
          event.preventDefault()
          if (
            slugify(values.slug) !== values.slug ||
            !values.slug ||
            api.state.projects.some((item) => item.id !== project.id && item.slug === values.slug)
          ) {
            setError('Вкажіть унікальний ідентифікатор у нижньому регістрі.')
            return
          }
          api.project({
            ...project,
            slug: values.slug,
            languages: values.languages,
            access: values.access,
          })
          api.updateData(project.id, 'Змінено налаштування', project.name, (data) => ({
            ...data,
            settings: { ...data.settings, notify: values.notify },
          }))
          setError('')
          message('Налаштування збережено')
        }}
      >
        <div className="dc-grid dc-two">
          {[
            { key: 'slug', label: 'Ідентифікатор' },
            { key: 'languages', label: 'Мови' },
            { key: 'access', label: 'Спосіб доступу', optional: true },
            { key: 'notify', label: 'Сповіщення', options: ['Увімкнено', 'Вимкнено'] },
          ].map((field) => (
            <FormField
              key={field.key}
              field={field}
              value={values[field.key as keyof typeof values]}
              change={(value) => setValues({ ...values, [field.key]: value })}
            />
          ))}
        </div>
        {error && <ErrorBox>{error}</ErrorBox>}
        <div className="dc-actions">
          <Button type="primary" htmlType="submit">
            Зберегти
          </Button>
          <Button
            htmlType="button"
            onClick={() =>
              exportCsv(
                'digames-project',
                ['ID', 'Назва', 'Ідентифікатор', 'Тариф', 'Статус'],
                [[project.id, project.name, project.slug, project.plan, project.status]]
              )
            }
          >
            Експортувати проєкт
          </Button>
        </div>
      </form>
      <Card size="small" className="dc-danger-zone" classNames={{ body: 'dc-stack' }}>
        <h2>Небезпечні дії</h2>
        <p>Приховування й архівування змінюють лише локальний стан. Видалення в макеті оборотне.</p>
        <div className="dc-actions">
          {['Приховати', 'Архівувати', 'Видалити'].map((name) => (
            <Button danger htmlType="submit" key={name} onClick={() => setAction(name)}>
              {name} проєкт
            </Button>
          ))}
        </div>
      </Card>
      {action && (
        <Confirm
          title={action + ' проєкт?'}
          phrase={project.name}
          text="Для підтвердження введіть точну назву проєкту."
          close={() => setAction('')}
          confirm={() => {
            const archive = action !== 'Приховати'
            api.project({ ...project, status: 'Приховано', archived: archive })
            setAction('')
            message('Дію застосовано до локального проєкту')
            if (archive) router.visit(root + '/projects')
          }}
        />
      )}
    </>
  )
}
