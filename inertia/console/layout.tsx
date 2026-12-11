import { graphiteColors, graphiteStyle, graphiteTheme } from '~/components/graphite_theme'
import { Link } from '@adonisjs/inertia/react'
import { Head, router, usePage } from '@inertiajs/react'
import { ProLayout } from '@ant-design/pro-layout'
import '@ant-design/v5-patch-for-react-19'
import {
  Alert,
  App,
  Avatar,
  Breadcrumb,
  Button,
  ConfigProvider,
  Dropdown,
  Input,
  List,
  Modal,
  Select,
  Space,
  Tooltip,
  Typography,
} from 'antd'
import ukUA from 'antd/locale/uk_UA'
import {
  BookOpen,
  ExternalLink,
  Layers3,
  LogOut,
  Menu,
  Moon,
  Search,
  Shield,
  Sun,
} from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { root } from './model'
import { inProgress } from './project_types'
import '../css/console.css'

export type ConsoleLink = { path: string; name: string; icon?: ReactNode; unavailable?: boolean }
export type ConsoleMenu = ConsoleLink | { name: string; icon?: ReactNode; children: ConsoleLink[] }
const leaves = (menu: ConsoleMenu[]) =>
  menu.flatMap((item) => ('path' in item ? [item] : item.children))

export function ConsoleShell(props: {
  title: string
  menu: ConsoleMenu[]
  breadcrumbs?: { title: ReactNode }[]
  workspace?: { value: string; options: { value: string; label: string }[] }
  children: ReactNode
  moderation?: boolean
}) {
  const [dark, setDark] = useState(() => {
    try {
      return localStorage.getItem('digames-console-theme') !== 'light'
    } catch {
      return true
    }
  })
  const colors = graphiteColors(dark)
  return (
    <ConfigProvider locale={ukUA} theme={graphiteTheme(dark, colors)}>
      <div
        className="dc-root"
        data-console-theme={dark ? 'dark' : 'light'}
        lang="uk"
        style={graphiteStyle(colors)}
      >
        <App>
          <ConsoleFrame
            {...props}
            dark={dark}
            toggleTheme={() => {
              try {
                localStorage.setItem('digames-console-theme', dark ? 'light' : 'dark')
              } catch {}
              setDark(!dark)
            }}
          />
        </App>
      </div>
    </ConfigProvider>
  )
}

function ConsoleFrame({
  dark,
  toggleTheme,
  title,
  menu,
  breadcrumbs = [],
  workspace,
  moderation,
  children,
}: Parameters<typeof ConsoleShell>[0] & { dark: boolean; toggleTheme: () => void }) {
  const { url, props, flash } = usePage()
  const path = url.split('?')[0].replace(/\/$/, '')
  const { message } = App.useApp()
  const colors = graphiteColors(dark)
  const [collapsed, setCollapsed] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches
  )
  const [searching, setSearching] = useState(false)
  const [search, setSearch] = useState('')
  const available = leaves(menu)
  // ProLayout renders top-level icons but omits icons inside expandable submenus.
  const submenuPaths = new Set(
    menu.flatMap((item) => ('children' in item ? item.children.map(({ path }) => path) : []))
  )
  const unavailablePaths = new Set(
    available.filter((item) => item.unavailable).map((item) => item.path)
  )
  const searchItems = [
    ...available,
    ...(workspace?.options ?? []).map(({ value, label }) => ({ path: value, name: label })),
  ]
    .filter(({ name }) => name.toLocaleLowerCase('uk').includes(search.toLocaleLowerCase('uk')))
    .slice(0, 12)
  const user = props.user?.fullName || props.user?.email || 'ДГ'
  function closeMobile() {
    if (window.matchMedia('(max-width: 767px)').matches) setCollapsed(true)
  }
  function notice() {
    void message.info({ key: 'in-progress', content: inProgress })
  }
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setSearching(true)
      }
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [])
  return (
    <>
      <Head title={title + ' · Дігеймс'}>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <a className="dc-skip" href="#dc-main">
        До основного вмісту
      </a>
      <ProLayout
        className="dc-pro-layout"
        title={moderation ? 'Модерація · Дігеймс' : 'Дігеймс Console'}
        logo={
          <Avatar shape="square" size={32} className="dc-pro-logo">
            <Layers3 size={18} />
          </Avatar>
        }
        layout="mix"
        navTheme={dark ? 'realDark' : 'light'}
        fixedHeader
        fixSiderbar
        collapsed={collapsed}
        onCollapse={setCollapsed}
        siderWidth={240}
        contentWidth="Fluid"
        locale="en-US"
        pageTitleRender={false}
        location={{ pathname: path }}
        route={{ path: moderation ? '/moderation/projects' : root, routes: menu }}
        menu={{ locale: false, defaultOpenAll: false }}
        selectedKeys={[path]}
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
        onMenuHeaderClick={() => router.visit(moderation ? '/moderation/projects' : root)}
        menuItemRender={(item, node) =>
          item.path ? (
            <Link
              href={item.path}
              onClick={(event) => {
                if (unavailablePaths.has(item.path!)) {
                  event.preventDefault()
                  notice()
                  return
                }
                closeMobile()
              }}
            >
              {submenuPaths.has(item.path) && item.icon ? (
                <div className="dc-submenu-label">
                  {item.icon}
                  {node}
                </div>
              ) : (
                node
              )}
            </Link>
          ) : (
            node
          )
        }
        menuExtraRender={({ collapsed: narrow }) =>
          !narrow && workspace ? (
            <div className="dc-project-switcher">
              <Typography.Text type="secondary">Робочий простір</Typography.Text>
              <Select
                aria-label="Перемкнути проєкт"
                value={workspace.value}
                options={workspace.options}
                onChange={(value) => {
                  closeMobile()
                  router.visit(value)
                }}
              />
            </div>
          ) : null
        }
        actionsRender={() => [
          <Tooltip key="menu" title="Меню">
            <Button
              className="dc-menu-toggle"
              type="text"
              aria-label="Меню"
              aria-expanded={!collapsed}
              icon={<Menu size={18} />}
              onClick={() => setCollapsed(!collapsed)}
            />
          </Tooltip>,
          <Tooltip key="search" title="Пошук · Ctrl K">
            <Button
              type="text"
              aria-label="Пошук"
              icon={<Search size={18} />}
              onClick={() => setSearching(true)}
            />
          </Tooltip>,
          <Tooltip key="sdk" title="SDK">
            <Button
              type="text"
              aria-label="SDK"
              icon={<BookOpen size={18} />}
              onClick={() => router.visit('/developers#sdk')}
            />
          </Tooltip>,
          <Tooltip key="theme" title={dark ? 'Світла тема' : 'Темна тема'}>
            <Button
              type="text"
              aria-label={dark ? 'Світла тема' : 'Темна тема'}
              icon={dark ? <Sun size={18} /> : <Moon size={18} />}
              onClick={toggleTheme}
            />
          </Tooltip>,
          <Dropdown
            key="user"
            trigger={['click']}
            menu={{
              items: [
                { key: 'account', label: user, disabled: true },
                ...(props.user?.isModerator && !moderation
                  ? [
                      {
                        key: 'moderation',
                        label: <Link href="/moderation/projects">Консоль модерації</Link>,
                        icon: <Shield size={15} aria-hidden />,
                      },
                    ]
                  : []),
                {
                  key: 'site',
                  label: <Link href="/">Перейти на Дігеймс</Link>,
                  icon: <ExternalLink size={15} />,
                },
                {
                  key: 'logout',
                  label: 'Вийти',
                  icon: <LogOut size={15} />,
                  onClick: () => router.post('/logout'),
                },
              ],
            }}
          >
            <Button type="text" aria-label="Меню облікового запису">
              <Avatar size="small">{user.slice(0, 2).toUpperCase()}</Avatar>
            </Button>
          </Dropdown>,
        ]}
      >
        <main id="dc-main" className="dc-main">
          <div className="dc-main-top">
            <Breadcrumb items={[{ title: <Link href={root}>Кабінет</Link> }, ...breadcrumbs]} />
          </div>
          <div className="dc-content" key={path}>
            {flash.success && <Alert showIcon type="success" message={flash.success} />}
            {flash.error && <Alert showIcon type="error" message={flash.error} />}
            {children}
          </div>
        </main>
      </ProLayout>
      <Modal
        title="Пошук кабінетом"
        open={searching}
        onCancel={() => {
          setSearching(false)
          setSearch('')
        }}
        footer={null}
        destroyOnHidden
        centered
      >
        <Space direction="vertical" style={{ width: '100%' }}>
          <Input
            autoFocus
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Знайти розділ або проєкт…"
          />
          <List
            dataSource={searchItems}
            locale={{ emptyText: 'Нічого не знайдено' }}
            renderItem={({ path: href, name }) => (
              <List.Item>
                <Link
                  href={href}
                  onClick={(event) => {
                    if (unavailablePaths.has(href)) {
                      event.preventDefault()
                      notice()
                      return
                    }
                    setSearching(false)
                    setSearch('')
                  }}
                >
                  {name}
                </Link>
              </List.Item>
            )}
          />
        </Space>
      </Modal>
    </>
  )
}
