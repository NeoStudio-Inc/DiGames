import { graphiteColors, graphiteStyle, graphiteTheme } from '~/components/graphite_theme'
import { ActionLink } from '~/console/action_link'
import { Head, Link, router, usePage } from '@inertiajs/react'
import { useEffect, useState } from 'react'
import { ProLayout } from '@ant-design/pro-layout'
import '@ant-design/v5-patch-for-react-19'
import {
  Card,
  App,
  Avatar,
  Badge as AntBadge,
  Breadcrumb,
  Button,
  ConfigProvider,
  Dropdown,
  Flex,
  Input,
  List,
  Select,
  Skeleton,
  Space,
  Tag as AntTag,
  Tooltip,
  Typography,
} from 'antd'
import ukUA from 'antd/locale/uk_UA'
import {
  Activity,
  Bell,
  BookOpen,
  Box,
  ChartNoAxesCombined,
  ChevronRight,
  Code2,
  CreditCard,
  Database,
  ExternalLink,
  Headphones,
  KeyRound,
  Layers3,
  LayoutDashboard,
  LogOut,
  Menu as MenuIcon,
  Monitor,
  Search,
  Settings,
  Shield,
  ShoppingBag,
  Tag,
  Upload,
  Users,
  Webhook,
} from 'lucide-react'
import { ApiBuilder, BackendOverview, Database as DatabasePage, Functions } from '~/console/backend'
import { Orders, Payments } from '~/console/commerce'
import { definitions } from '~/console/definitions'
import { dataFor, useMockApi } from '~/console/mock_api'
import { globalNav, projectNav, projectPath, root, type Environment } from '~/console/model'
import {
  Analytics,
  Overview,
  Plan,
  ProjectIcon,
  Projects,
  ProjectSettings,
  Publication,
  Store,
} from '~/console/overview'
import { RecordManager, TableManager, type AreaProps } from '~/console/records'
import { Badge, Confirm, DataTable, Empty, ErrorBox, FormField, Heading, Modal } from '~/console/ui'
import { Wizard } from '~/console/wizard'
import '../css/console.css'

const icons = {
  overview: LayoutDashboard,
  projects: Layers3,
  bell: Bell,
  team: Users,
  payments: CreditCard,
  docs: BookOpen,
  support: Headphones,
  settings: Settings,
  publish: Upload,
  versions: Activity,
  products: Box,
  orders: ShoppingBag,
  tag: Tag,
  key: KeyRound,
  devices: Monitor,
  shield: Shield,
  code: Code2,
  database: Database,
  webhook: Webhook,
  chart: ChartNoAxesCombined,
}
type NavEntry = readonly [string, string, keyof typeof icons]

function Security({ api, project }: AreaProps) {
  const rows = api.state.audit
    .filter(
      (event) =>
        !project ||
        event.projectId === project.id ||
        (!event.projectId && (event.target === project.name || event.target === project.id))
    )
    .map((event) => ({ ...event, created: event.date, status: 'Виконано' }))
  return (
    <>
      <Heading
        title="Безпека та журнал дій"
        subtitle="Локальний журнал адміністративних змін. Секрети не записуються."
      />
      <DataTable rows={rows} columns={['actor', 'action', 'target', 'created', 'status', 'id']} />
    </>
  )
}

function AuthConfig({ api, project, message }: AreaProps) {
  const id = project?.id || ''
  const settings = dataFor(api.state, id).settings
  const [mode, setMode] = useState(settings.authMode || 'Обліковий запис')
  const [verify, setVerify] = useState(settings.emailVerify || 'Обов’язково')
  const [duration, setDuration] = useState(settings.sessionDuration || '60')
  const [registration, setRegistration] = useState(settings.registration || 'Відкрита')
  const [recovery, setRecovery] = useState(settings.recovery || 'Через електронну пошту')
  const [extra, setExtra] = useState(settings.authFields || '')
  const [policy, setPolicy] = useState(settings.authPolicy || 'Доступ до власних даних')
  const [example, setExample] = useState(false)
  return (
    <>
      <Heading
        title="Автентифікація"
        subtitle="Налаштуйте модель облікових записів конкретної гри або застосунку."
      />
      <form
        className="dc-panel dc-pad dc-stack"
        onSubmit={(event) => {
          event.preventDefault()
          api.updateData(id, 'Налаштовано автентифікацію', project?.name || 'Проєкт', (data) => ({
            ...data,
            settings: {
              ...data.settings,
              authMode: mode,
              emailVerify: verify,
              sessionDuration: duration,
              registration,
              recovery,
              authFields: extra,
              authPolicy: policy,
            },
          }))
          message('Конфігурацію збережено')
        }}
      >
        <div className="dc-grid dc-two">
          <FormField
            field={{
              key: 'mode',
              label: 'Спосіб входу',
              options: ['Обліковий запис', 'Зовнішня авторизація', 'Ліцензія', 'Відкритий доступ'],
            }}
            value={mode}
            change={setMode}
          />
          <FormField
            field={{
              key: 'verify',
              label: 'Підтвердження електронної пошти',
              options: ['Обов’язково', 'Необов’язково'],
            }}
            value={verify}
            change={setVerify}
          />
          <FormField
            field={{ key: 'duration', label: 'Тривалість сесії, хв', type: 'number' }}
            value={duration}
            change={setDuration}
          />
          <FormField
            field={{
              key: 'registration',
              label: 'Реєстрація',
              options: ['Відкрита', 'За запрошенням', 'Вимкнена'],
            }}
            value={registration}
            change={setRegistration}
          />
          <FormField
            field={{
              key: 'recovery',
              label: 'Відновлення пароля',
              options: ['Через електронну пошту', 'Зовнішній сервіс', 'Вимкнене'],
            }}
            value={recovery}
            change={setRecovery}
          />
          <FormField
            field={{ key: 'extra', label: 'Додаткові поля при реєстрації', optional: true }}
            value={extra}
            change={setExtra}
          />
          <FormField
            field={{
              key: 'policy',
              label: 'Політика доступу',
              options: ['Доступ до власних даних', 'Лише сервер', 'Публічне читання'],
            }}
            value={policy}
            change={setPolicy}
          />
        </div>
        <div className="dc-callout">
          Конфігурація демонстраційна. Автентифікацію кабінету забезпечує серверний обліковий запис
          Дігеймс.
        </div>
        <div className="dc-actions">
          <Button type="primary" htmlType="submit">
            Зберегти конфігурацію
          </Button>
          <Button htmlType="button" onClick={() => setExample(!example)}>
            {example ? 'Сховати приклад' : 'Показати приклад інтеграції'}
          </Button>
        </div>
        {example && (
          <pre className="dc-code">
            {JSON.stringify(
              {
                demo: true,
                projectId: id,
                endpoint: 'POST /project-auth/session',
                mode,
                registration,
                recovery,
                verify,
                sessionMinutes: Number(duration),
                policy,
                fields: extra
                  .split(',')
                  .map((field) => field.trim())
                  .filter(Boolean),
              },
              null,
              2
            )}
          </pre>
        )}
      </form>
      <Link className="dc-text-link" href={projectPath(id, 'users')}>
        Переглянути користувачів проєкту <ChevronRight size={15} />
      </Link>
    </>
  )
}

function Snackbar({ text }: { text: string }) {
  const { message } = App.useApp()
  useEffect(() => {
    if (text) void message.open({ content: text, key: 'console-message', type: 'info' })
  }, [message, text])
  return null
}

export default function DeveloperConsole() {
  const { url, props } = usePage()
  const path = url.split('?')[0].replace(/\/$/, '')
  const parts = path.slice(root.length).split('/').filter(Boolean)
  const create = parts[0] === 'projects' && parts[1] === 'create'
  const pid = parts[0] === 'projects' && !create ? parts[1] || '' : ''
  const section = pid ? parts.slice(2).join('/') : parts.join('/')
  const account = props.user?.email || 'local'
  const api = useMockApi(account)
  const project = api.state.projects.find((item) => item.id === pid)
  const environment = (
    api.state.preferences.environment === 'Production' ? 'Production' : 'Test'
  ) as Environment
  const theme = api.state.preferences.theme || 'light'
  const [systemDark, setSystemDark] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
  )
  const dark = theme === 'dark' || (theme === 'system' && systemDark)
  useEffect(() => {
    const query = window.matchMedia('(prefers-color-scheme: dark)')
    const change = () => setSystemDark(query.matches)
    change()
    query.addEventListener('change', change)
    return () => query.removeEventListener('change', change)
  }, [])
  const [searching, setSearching] = useState(false)
  const [collapsed, setCollapsed] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches
  )
  const [search, setSearch] = useState('')
  const [toast, setToast] = useState('')
  const [reset, setReset] = useState(false)
  const message = (value: string) => setToast(value)
  const area = { api, project, environment, message }
  const navigation: ReadonlyArray<readonly [string, ReadonlyArray<NavEntry>]> = project
    ? projectNav
    : [['Кабінет', globalNav]]
  const title = create
    ? 'Створити проєкт'
    : navigation.flatMap(([, entries]) => entries).find(([key]) => key === section)?.[1] ||
      'Кабінет'
  const link = (key: string) =>
    project ? projectPath(project.id, key) : root + (key ? '/' + key : '')
  const notifyCount = api.state.preferences.notificationsRead === 'yes' ? 0 : 1
  const searchItems = [
    ...navigation.flatMap(([, entries]) =>
      entries.map(([key, label]) => ({ label, href: link(key) }))
    ),
    ...api.state.projects
      .filter((item) => !item.archived)
      .map((item) => ({ label: item.name, href: projectPath(item.id) })),
  ]
    .filter(({ label }) => label.toLocaleLowerCase('uk').includes(search.toLocaleLowerCase('uk')))
    .slice(0, 12)

  useEffect(() => {
    document.documentElement.lang = 'uk'
    const keyboard = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setSearching(true)
      }
    }
    window.addEventListener('keydown', keyboard)
    return () => {
      document.documentElement.lang = 'en'
      window.removeEventListener('keydown', keyboard)
    }
  }, [])
  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 3300)
    return () => window.clearTimeout(timer)
  }, [toast])

  function content() {
    if (!api.ready) return <Skeleton active paragraph={{ rows: 6 }} />
    if (create) return <Wizard api={api} message={message} account={account} />
    if (pid && !project)
      return (
        <Empty
          title="Проєкт не знайдено"
          description="Відкрийте проєкт, збережений у цьому браузері."
        >
          <ActionLink href={root + '/projects'}>Мої проєкти</ActionLink>
        </Empty>
      )
    if (!section) return <Overview {...area} />
    if (section === 'projects') return <Projects {...area} />
    if (section === 'orders') return <Orders {...area} />
    if (section === 'notifications')
      return (
        <>
          <Heading
            title="Сповіщення"
            subtitle="Системні повідомлення та останні події вашого кабінету."
          >
            {notifyCount > 0 && (
              <Button
                htmlType="submit"
                onClick={() => {
                  api.preference('notificationsRead', 'yes')
                  message('Позначено як прочитане')
                }}
              >
                Позначити прочитаними
              </Button>
            )}
          </Heading>
          {notifyCount > 0 ? (
            <Card size="small" classNames={{ body: 'dc-stack' }}>
              <Badge>Нове</Badge>
              <h2>Sandbox готовий</h2>
              <p>Підключіть тестову платіжну систему й перевірте видачу товару.</p>
              <Link className="dc-text-link" href={root + '/billing'}>
                Платіжні інтеграції <ChevronRight size={15} />
              </Link>
            </Card>
          ) : (
            <Empty title="Нових сповіщень немає" />
          )}
          <Security {...area} />
        </>
      )
    if (section === 'billing' || section === 'payments') return <Payments {...area} />
    if (section === 'docs')
      return (
        <>
          <Heading
            title="Документація"
            subtitle="Ресурси для інтеграції й налаштування магазину."
          />
          <div className="dc-grid dc-two">
            {[
              [
                'SDK для PHP та Node.js',
                '/developers#sdk',
                'Перейдіть до завантаження й документації SDK.',
              ],
              ['Тарифи магазину', '/developers#pricing', 'Перегляньте можливості кожного тарифу.'],
              ['Центр допомоги', '/support', 'Поширені запитання про платформу.'],
              [
                'Підтримка розробників',
                root + '/support',
                'Підготуйте локальне звернення в кабінеті.',
              ],
            ].map(([name, href, text]) => (
              <a className="dc-panel dc-pad dc-stack" href={href} key={name}>
                <BookOpen size={20} />
                <h2>{name}</h2>
                <p>{text}</p>
              </a>
            ))}
          </div>
        </>
      )
    if (section === 'settings' && !project)
      return (
        <>
          <Heading title="Налаштування кабінету" subtitle="Персональні параметри цього макета." />
          <Card size="small" classNames={{ body: 'dc-stack' }}>
            <h2>Обліковий запис</h2>
            <p>{props.user?.fullName || account}</p>
            <FormField
              field={{ key: 'theme', label: 'Тема', options: ['Світла', 'Темна', 'Системна'] }}
              value={theme === 'dark' ? 'Темна' : theme === 'system' ? 'Системна' : 'Світла'}
              change={(value) =>
                api.preference(
                  'theme',
                  value === 'Темна' ? 'dark' : value === 'Системна' ? 'system' : 'light'
                )
              }
            />
            <Link className="dc-text-link" href="/profile">
              Мій профіль
            </Link>
          </Card>
          <Card size="small" classNames={{ body: 'dc-stack' }}>
            <h2>Локальні дані</h2>
            <p>Відновіть архівований проєкт або очистьте дані цього макета.</p>
            {api.state.projects
              .filter((item) => item.archived)
              .map((item) => (
                <div className="dc-section-title" key={item.id}>
                  {item.name}
                  <Button
                    htmlType="submit"
                    onClick={() => {
                      api.project({ ...item, archived: false })
                      message('Проєкт відновлено')
                    }}
                  >
                    Відновити
                  </Button>
                </div>
              ))}
            <Button danger htmlType="submit" onClick={() => setReset(true)}>
              Очистити дані макета
            </Button>
            {api.state.projects.length === 0 && (
              <Button
                htmlType="submit"
                onClick={() => {
                  api.reset(true)
                  message('Демонстраційні проєкти додано')
                }}
              >
                Завантажити приклади
              </Button>
            )}
          </Card>
        </>
      )
    if (section === 'security') return <Security {...area} />
    if (section === 'support')
      return (
        <>
          <RecordManager {...area} section="support" />
          <ActionLink href={root + '/docs'}>Документація та відповіді</ActionLink>
        </>
      )
    if (project) {
      const context = { ...area, project }
      if (section === 'store') return <Store {...context} />
      if (section === 'publication') return <Publication {...context} />
      if (section === 'backend') return <BackendOverview {...context} />
      if (section === 'auth') return <AuthConfig {...context} />
      if (section === 'database') return <DatabasePage {...context} />
      if (section === 'api') return <ApiBuilder {...context} />
      if (section === 'functions') return <Functions {...context} />
      if (section.startsWith('analytics')) return <Analytics {...context} section={section} />
      if (section === 'plan') return <Plan {...context} />
      if (section === 'settings') return <ProjectSettings {...context} />
    }
    return Object.hasOwn(definitions, section) ? (
      <TableManager {...area} section={section} />
    ) : (
      <Empty title="Розділ не знайдено">
        <ActionLink href={root}>До огляду</ActionLink>
      </Empty>
    )
  }

  const menuItems = navigation
    .map(([group, entries], index) => {
      const children = entries.map(([key, label, icon]) => {
        const Icon = icons[icon]
        return {
          path: link(key),
          name: key === 'store' ? 'Інформація' : label,
          icon: <Icon size={17} />,
        }
      })
      if (!project) return children
      const GroupIcon = icons[entries[0][2]]
      return [
        {
          key: 'section-' + index,
          name: group,
          icon: <GroupIcon size={17} />,
          children,
        },
      ]
    })
    .flat()
  const breadcrumbs = [
    { title: <Link href={root}>Кабінет</Link> },
    ...(project ? [{ title: <Link href={projectPath(project.id)}>{project.name}</Link> }] : []),
    ...(section || create ? [{ title }] : []),
  ]
  const userName = props.user?.fullName || props.user?.email || 'ДГ'
  const profileMenu = [
    { key: 'profile', label: <Link href="/profile">Мій профіль</Link> },
    {
      key: 'settings',
      label: <Link href={root + '/settings'}>Налаштування облікового запису</Link>,
    },
    { key: 'security', label: <Link href={root + '/security'}>Безпека</Link> },
    {
      key: 'storefront',
      label: <Link href="/">Перейти на Дігеймс</Link>,
      icon: <ExternalLink size={15} />,
    },
    { type: 'divider' as const },
    {
      key: 'logout',
      label: 'Вийти',
      icon: <LogOut size={15} />,
      onClick: () => router.post('/logout'),
    },
  ]
  const mobileItems = [
    ['Огляд', root, LayoutDashboard],
    ['Проєкти', root + '/projects', Layers3],
    ['Замовлення', project ? projectPath(project.id, 'orders') : root + '/orders', ShoppingBag],
    ['Сповіщення', root + '/notifications', Bell],
  ] as const
  function closeMobileMenu() {
    if (window.matchMedia('(max-width: 767px)').matches) setCollapsed(true)
  }
  const colors = graphiteColors(dark)

  return (
    <ConfigProvider locale={ukUA} theme={graphiteTheme(dark, colors)}>
      <div
        className="dc-root"
        data-console-theme={dark ? 'dark' : 'light'}
        lang="uk"
        style={graphiteStyle(colors)}
      >
        <Head title={title + ' · Дігеймс Developer Console'}>
          <meta head-key="robots" name="robots" content="noindex,nofollow" />
        </Head>
        <a className="dc-skip" href="#dc-main">
          До основного вмісту
        </a>
        <ProLayout
          className="dc-pro-layout"
          title="Дігеймс Console"
          logo={
            <Avatar shape="square" size={32} className="dc-pro-logo">
              <Layers3 size={18} />
            </Avatar>
          }
          layout="mix"
          navTheme={dark ? 'realDark' : 'light'}
          token={{
            bgLayout: colors.canvas,
            pageContainer: {
              colorBgPageContainer: colors.canvas,
              paddingBlockPageContainerContent: 24,
              paddingInlinePageContainerContent: 28,
            },
            header: {
              colorBgHeader: colors.surface,
              colorBgScrollHeader: colors.surface,
              colorHeaderTitle: colors.text,
              colorTextRightActionsItem: colors.muted,
            },
            sider: {
              colorMenuBackground: colors.surface,
              colorMenuItemDivider: colors.border,
              menuHeight: 36,
              colorTextMenu: colors.muted,
              colorTextMenuSecondary: colors.muted,
              colorTextMenuTitle: colors.text,
              colorTextMenuActive: colors.text,
              colorTextMenuItemHover: colors.text,
              colorTextMenuSelected: colors.accent,
              colorBgMenuItemSelected: colors.selection,
              colorBgMenuItemHover: colors.canvas,
              colorBgMenuItemActive: colors.selection,
              colorBgMenuItemCollapsedElevated: colors.surface,
            },
          }}
          fixedHeader
          fixSiderbar
          collapsed={collapsed}
          onCollapse={setCollapsed}
          siderWidth={240}
          contentWidth="Fluid"
          locale="en-US"
          pageTitleRender={false}
          location={{ pathname: path }}
          route={{ path: root, routes: menuItems }}
          menu={{ locale: false, defaultOpenAll: false }}
          selectedKeys={create ? [root + '/projects'] : [path]}
          onMenuHeaderClick={() => router.visit(root)}
          menuItemRender={(item, node) =>
            item.path ? (
              <Link href={item.path} onClick={closeMobileMenu}>
                {node}
              </Link>
            ) : (
              node
            )
          }
          menuExtraRender={({ collapsed }) =>
            !collapsed && (
              <div className="dc-project-switcher">
                <Typography.Text type="secondary">Робочий простір</Typography.Text>
                <Select
                  aria-label="Перемкнути проєкт"
                  value={pid}
                  onChange={(next) => {
                    closeMobileMenu()
                    router.visit(next ? projectPath(next) : root + '/projects')
                  }}
                  options={[
                    { value: '', label: 'Усі проєкти' },
                    ...api.state.projects
                      .filter((item) => !item.archived || item.id === pid)
                      .map((item) => ({ value: item.id, label: item.name })),
                  ]}
                />
                {project && (
                  <Space>
                    <ProjectIcon project={project} />
                    <Space size={4} direction="vertical">
                      <Typography.Text strong>{project.name}</Typography.Text>
                      <Badge>{project.plan}</Badge>
                    </Space>
                  </Space>
                )}
              </div>
            )
          }
          actionsRender={() => [
            <Tooltip key="search" title="Пошук · Ctrl K">
              <Button
                type="text"
                aria-label="Глобальний пошук"
                icon={<Search size={18} />}
                onClick={() => setSearching(true)}
              />
            </Tooltip>,
            <Tooltip key="docs" title="Документація">
              <Button
                className="dc-wide-action"
                type="text"
                aria-label="Документація"
                icon={<BookOpen size={18} />}
                onClick={() => router.visit(root + '/docs')}
              />
            </Tooltip>,
            <Tooltip key="notifications" title="Сповіщення">
              <Button
                type="text"
                aria-label={'Сповіщення: ' + notifyCount}
                icon={
                  <AntBadge dot={notifyCount > 0}>
                    <Bell size={18} />
                  </AntBadge>
                }
                onClick={() => router.visit(root + '/notifications')}
              />
            </Tooltip>,
            <Tooltip key="support" title="Технічна підтримка">
              <Button
                className="dc-wide-action"
                type="text"
                aria-label="Технічна підтримка"
                icon={<Headphones size={18} />}
                onClick={() => router.visit(root + '/support')}
              />
            </Tooltip>,
            <Dropdown
              key="profile"
              trigger={['click']}
              menu={{ items: profileMenu }}
              placement="bottomRight"
            >
              <Button type="text" className="dc-avatar-button" aria-label="Меню облікового запису">
                <Avatar size="small">{userName.slice(0, 2).toLocaleUpperCase('uk')}</Avatar>
              </Button>
            </Dropdown>,
          ]}
        >
          <div className="dc-main" id="dc-main">
            <div className="dc-main-top">
              <Breadcrumb items={breadcrumbs} />
              <Space size={8} wrap>
                <AntTag title="Зміни зберігаються в цьому браузері">Демо</AntTag>
                <Select<Environment>
                  aria-label="Середовище"
                  size="small"
                  value={environment}
                  onChange={(value) => api.preference('environment', value)}
                  options={[
                    { label: 'Test', value: 'Test' },
                    { label: 'Production', value: 'Production' },
                  ]}
                  style={{ width: 110 }}
                />
              </Space>
            </div>
            {api.error && <ErrorBox>{api.error}</ErrorBox>}
            <div className="dc-content" key={path}>
              {content()}
            </div>
          </div>
        </ProLayout>
        <nav className="dc-mobile-navigation" aria-label="Мобільна навігація">
          <Flex justify="space-around" align="stretch">
            {mobileItems.map(([label, href, Icon]) => (
              <Button
                key={href}
                type={path === href ? 'primary' : 'text'}
                aria-current={path === href ? 'page' : undefined}
                onClick={() => {
                  closeMobileMenu()
                  router.visit(href)
                }}
              >
                <Icon size={17} />
                {label}
              </Button>
            ))}
            <Button type="text" aria-expanded={!collapsed} onClick={() => setCollapsed(!collapsed)}>
              <MenuIcon size={17} />
              Меню
            </Button>
          </Flex>
        </nav>
        {searching && (
          <Modal
            title="Пошук кабінетом"
            close={() => {
              setSearching(false)
              setSearch('')
            }}
          >
            <Space direction="vertical" style={{ width: '100%' }} size="middle">
              <Input
                autoFocus
                prefix={<Search size={17} />}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label="Назва розділу чи проєкту"
                placeholder="Знайти розділ або проєкт…"
              />
              <List
                dataSource={searchItems}
                locale={{ emptyText: 'Нічого не знайдено' }}
                renderItem={({ label, href }) => (
                  <List.Item>
                    <Link
                      className="dc-search-result"
                      href={href}
                      onClick={() => {
                        setSearching(false)
                        setSearch('')
                      }}
                    >
                      {label}
                      <ChevronRight size={15} />
                    </Link>
                  </List.Item>
                )}
              />
            </Space>
          </Modal>
        )}
        {reset && (
          <Confirm
            title="Очистити локальний макет?"
            text="Усі збережені проєкти та операції цього облікового запису в цьому браузері буде видалено."
            phrase="ОЧИСТИТИ"
            close={() => setReset(false)}
            confirm={() => {
              api.reset()
              setReset(false)
              message('Дані макета очищено')
            }}
          />
        )}
        <App>
          <Snackbar text={toast} />
        </App>
      </div>
    </ConfigProvider>
  )
}
