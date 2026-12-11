import { Link } from '@adonisjs/inertia/react'
import { Head, router, usePage } from '@inertiajs/react'
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  CircleAlert,
  CircleCheck,
  Gamepad2,
  Grid2X2,
  Heart,
  LogOut,
  Monitor,
  Search,
  ShoppingBag,
  Wallet,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import FlashToasts from '~/components/flash_toasts'
import { hryvnia } from '~/console/model'
import { inProgress, kindLabels, type PublicProject } from '~/console/project_types'
import { graphiteColors, graphiteStyle } from '~/components/graphite_theme'
import { coverAccent } from '~/storefront/cover_accent'
import { ProjectDetail } from '~/storefront/project_detail'
import type { PublicRelease } from '~/console/release_types'
import { Brand } from '~/storefront/ui'
import '../css/developers.css'
import '../css/storefront.css'

type Props = {
  projects: PublicProject[]
  selected: PublicProject | null
  search: string
  page: number
  lastPage: number
  reviews: import('~/console/project_types').UserReview[]
  myReview: import('~/console/project_types').UserReview | null
  avgRating: number | null
  totalReviews: number
  downloads: PublicRelease[]
  reportProjectId: number | null
  hasLicense: boolean
}
const nav = [
  ['Головна', '/'],
  ['Ігри', '/games'],
  ['Застосунки', '/apps'],
  ['Акції', '/sales'],
  ['Новини', '/news'],
] as const
const browse = ['/', '/catalog', '/games', '/apps', '/sales']
const href = (project: PublicProject) => '/catalog/' + project.slug

function priceLabel(project: PublicProject) {
  if (project.distribution !== 'paid') return 'Безкоштовно'
  if (project.activeDiscountPercent > 0) {
    return `${hryvnia(project.finalPriceUah)} (−${project.activeDiscountPercent}%)`
  }
  return hryvnia(project.priceUah)
}

const footerGroups = [
  {
    title: 'Вітрина',
    links: [
      ['Каталог', '/catalog'],
      ['Ігри', '/games'],
      ['Застосунки', '/apps'],
      ['Акції', '/sales'],
      ['Новини', '/news'],
    ],
  },
  {
    title: 'Гравцям',
    links: [
      ['Бібліотека', '/library'],
      ['Баланс та історія', '/balance'],
      ['Обране', '/favorites'],
      ['Покупки', '/purchases'],
      ['Підтримка', '/support'],
    ],
  },
  {
    title: 'Розробникам',
    links: [
      ['Про платформу', '/developers'],
      ['Кабінет розробника', '/developers/console'],
      ['SDK та документація', '/developers#sdk'],
    ],
  },
] as const
const accessoryActions = [
  ['Обране', Heart],
  ['Сповіщення', Bell],
  ['Кошик', ShoppingBag],
] as const

function ProjectCover({ project }: { project: PublicProject }) {
  const source = project.metadata.coverUrl
  const Icon = project.kind === 'game' ? Gamepad2 : Monitor
  return (
    <div className="sf-cover sf-real-cover">
      <Icon aria-hidden size={32} strokeWidth={1.4} />
      {source && (
        <img
          src={source}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={(event) => {
            event.currentTarget.hidden = true
          }}
        />
      )}
    </div>
  )
}

function FeaturedProject({ project }: { project: PublicProject }) {
  const { metadata } = project
  const [source, setSource] = useState(metadata.bannerUrl || metadata.coverUrl)
  const [art, setArt] = useState<{ color: string | null; wide: boolean }>({
    color: null,
    wide: false,
  })
  const Icon = project.kind === 'game' ? Gamepad2 : Monitor

  return (
    <Link
      className="sf-real-feature"
      href={href(project)}
      data-wide-art={art.wide || undefined}
      style={art.color ? ({ '--sf-feature-accent': art.color } as CSSProperties) : undefined}
    >
      <div className="sf-feature-artwork" aria-hidden>
        {source ? (
          <img
            key={source}
            src={source}
            alt=""
            fetchPriority="high"
            referrerPolicy="no-referrer"
            onLoad={({ currentTarget: image }) =>
              setArt({
                color: coverAccent(image),
                wide: image.naturalWidth >= image.naturalHeight * 1.6,
              })
            }
            onError={() => setSource(source !== metadata.coverUrl ? metadata.coverUrl : null)}
          />
        ) : (
          <Icon size={72} strokeWidth={1.2} />
        )}
      </div>
      <div className="sf-feature-labels">
        <span>
          {[kindLabels[project.kind], metadata.category, priceLabel(project)]
            .filter(Boolean)
            .join(' · ')}
        </span>
        <h3>{project.name}</h3>
        {metadata.summary && <p>{metadata.summary}</p>}
      </div>
      <span className="sf-feature-arrow" aria-hidden>
        <ArrowRight size={20} />
      </span>
    </Link>
  )
}

function Cards({ projects, compact = false }: { projects: PublicProject[]; compact?: boolean }) {
  return projects.length ? (
    <div className={compact ? 'sf-recent-projects' : 'sf-project-grid'}>
      {projects.map((project) => (
        <article key={project.slug} className="sf-card">
          <Link className="sf-card-link" href={href(project)}>
            <ProjectCover project={project} />
            <div className="sf-card-body">
              <span>
                {kindLabels[project.kind]} · {project.metadata.category}
              </span>
              <h3>{project.name}</h3>
              <p>{project.metadata.summary}</p>
              <small>
                {project.metadata.studio} · <strong>{priceLabel(project)}</strong>
              </small>
            </div>
            {compact && <ArrowRight className="sf-recent-arrow" size={18} aria-hidden />}
          </Link>
        </article>
      ))}
    </div>
  ) : (
    <p className="sf-real-empty">Опублікованих проєктів не знайдено.</p>
  )
}

export default function Home({
  projects,
  selected,
  search,
  page,
  lastPage,
  reviews,
  myReview,
  avgRating,
  totalReviews,
  downloads,
  reportProjectId,
  hasLicense,
}: Props) {
  const { url, props, flash } = usePage()
  const path = url.split('?')[0]
  const catalogPath =
    path === '/games' || path === '/apps' || path === '/sales' ? path : '/catalog'
  const [q, setQ] = useState(search)
  const [notice, setNotice] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const accountMenu = useRef<HTMLDetailsElement>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const user = props.user
  const userBalanceUah = Number(user?.balanceUah ?? 0)
  const [dark] = useState(() => {
    try {
      return localStorage.getItem('digames-console-theme') !== 'light'
    } catch {
      return true
    }
  })
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setSearchOpen(true)
      }
    }
    document.documentElement.lang = 'uk'
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [dark])
  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(false), 3000)
    return () => window.clearTimeout(timer)
  }, [notice])
  useEffect(() => {
    if (searchOpen) input.current?.focus()
  }, [searchOpen])
  function closeAccountMenu() {
    if (accountMenu.current) accountMenu.current.open = false
  }
  function searchForm(inHeader = false) {
    return (
      <form
        className="sf-real-search"
        role="search"
        aria-label={inHeader ? 'Пошук у шапці' : 'Пошук у каталозі'}
        onSubmit={(event) => {
          event.preventDefault()
          setSearchOpen(false)
          router.get(catalogPath, { q: q.trim() })
        }}
      >
        <Search size={19} aria-hidden />
        <input
          ref={inHeader ? input : undefined}
          className="sf-real-search-input"
          type="search"
          name="q"
          aria-label="Знайти гру або застосунок"
          placeholder="Знайти гру або застосунок…"
          value={q}
          onChange={(event) => setQ(event.target.value)}
        />
        <button type="submit" className="dg-button dg-primary">
          Знайти
        </button>
      </form>
    )
  }
  return (
    <div
      className="dg-page sf-page sf-graphite"
      data-theme={dark ? 'dark' : 'light'}
      style={graphiteStyle(graphiteColors(dark))}
      lang="uk"
    >
      <Head title={selected ? selected.name + ' · Дігеймс' : 'Дігеймс · Ігри та застосунки'}>
        <meta
          name="description"
          content={
            selected?.metadata.summary ||
            'Відкривайте ігри й застосунки незалежних розробників на Дігеймс.'
          }
        />
      </Head>
      <FlashToasts />
      <a className="dg-skip" href="#sf-main">
        До основного вмісту
      </a>
      <header className="dg-header sf-header">
        <div className="dg-wrap sf-header-inner">
          <Brand />
          <nav className="sf-desktop-nav" aria-label="Основна навігація">
            {nav.map(([label, target]) => (
              <Link
                key={target}
                href={target}
                onClick={(event) => {
                  if (!browse.includes(target)) {
                    event.preventDefault()
                    setNotice(true)
                  }
                }}
                aria-current={path === target ? 'page' : undefined}
              >
                {label}
              </Link>
            ))}
          </nav>
          <div className="sf-header-actions">
            <button
              className="sf-icon"
              aria-label="Пошук"
              aria-expanded={searchOpen}
              onClick={() => setSearchOpen(!searchOpen)}
            >
              <Search size={20} />
            </button>
            {user && (
              <Link className="sf-balance-chip sf-desktop" href="/balance" title="Баланс та історія">
                <Wallet size={15} aria-hidden />
                {hryvnia(userBalanceUah)}
              </Link>
            )}
            {accessoryActions.map(([label, Icon]) => (
              <button
                key={label}
                className="sf-icon sf-desktop"
                aria-label={label}
                onClick={() => setNotice(true)}
              >
                <Icon size={20} />
              </button>
            ))}
            {user ? (
              <details className="sf-account" ref={accountMenu}>
                <summary aria-label="Меню профілю">
                  {(user.fullName || user.email).slice(0, 2).toUpperCase()}
                </summary>
                <div onClick={closeAccountMenu}>
                  <Link href="/balance">Баланс · {hryvnia(userBalanceUah)}</Link>
                  <Link href="/developers/console">Кабінет розробника</Link>
                  {user.isModerator && <Link href="/moderation/projects">Консоль модерації</Link>}
                  <Link href="/profile">Профіль</Link>
                  <Link href="/library">Бібліотека</Link>
                  <Link href="/messages">Повідомлення</Link>
                  <Link href="/logout" method="post" as="button">
                    <LogOut size={15} /> Вийти
                  </Link>
                </div>
              </details>
            ) : (
              <Link className="dg-button dg-primary sf-login" href="/login">
                Увійти
              </Link>
            )}
          </div>
        </div>
        {searchOpen && <div className="dg-wrap sf-real-header-search">{searchForm(true)}</div>}
      </header>
      <main id="sf-main">
        {flash.error && (
          <div className="dg-wrap sf-flash-wrap">
            <div className="sf-alert" data-kind="error" role="alert">
              <CircleAlert size={18} aria-hidden />
              <span>{flash.error}</span>
              {flash.error.toLowerCase().includes('баланс') && (
                <Link className="dg-button dg-primary sf-alert-action" href="/balance">
                  Поповнити баланс
                </Link>
              )}
            </div>
          </div>
        )}
        {flash.success && (
          <div className="dg-wrap sf-flash-wrap">
            <div className="sf-alert" data-kind="success" role="status">
              <CircleCheck size={18} aria-hidden />
              <span>{flash.success}</span>
            </div>
          </div>
        )}
        {path === '/' && (
          <section className="sf-hero">
            <div className="dg-wrap">
              <h1>
                Світ ігор та застосунків.
                <br />
                <em>Ближче, ніж будь-коли.</em>
              </h1>
              <p>Відкривайте проєкти незалежних розробників на Дігеймс.</p>
              {searchForm()}
              <div className="sf-quick">
                <Link href="/catalog">
                  <Grid2X2 size={16} />
                  Усі проєкти
                </Link>
                <Link href="/games">
                  <Gamepad2 size={16} />
                  Ігри
                </Link>
                <Link href="/apps">
                  <Monitor size={16} />
                  Застосунки
                </Link>
              </div>
            </div>
          </section>
        )}
        {selected ? (
          <div className="dg-wrap sf-inner">
            <Link className="sf-more" href="/catalog">
              <ArrowLeft size={16} /> До каталогу
            </Link>
            <ProjectDetail
              key={selected.slug}
              project={selected}
              reviews={reviews}
              myReview={myReview}
              avgRating={avgRating}
              totalReviews={totalReviews}
              downloads={downloads}
              reportProjectId={reportProjectId}
              hasLicense={hasLicense}
              loggedIn={!!user}
              userBalanceUah={userBalanceUah}
              onFavorite={() => setNotice(true)}
            />
          </div>
        ) : browse.includes(path) ? (
          <section className="dg-wrap sf-content sf-real-section">
            {path !== '/' && searchForm()}
            <div className="sf-feature-label">
              <h2>
                {path === '/'
                  ? 'Нові проєкти'
                  : path === '/games'
                    ? 'Ігри'
                    : path === '/apps'
                      ? 'Застосунки'
                      : path === '/sales'
                        ? 'Акції та знижки'
                        : 'Каталог'}
              </h2>
              {path === '/' && (
                <Link className="sf-more" href="/catalog">
                  До каталогу <ArrowRight size={16} />
                </Link>
              )}
            </div>
            {path === '/' && projects[0] && (
              <FeaturedProject
                key={[
                  projects[0].slug,
                  projects[0].metadata.bannerUrl,
                  projects[0].metadata.coverUrl,
                ].join('|')}
                project={projects[0]}
              />
            )}
            {(path !== '/' || projects.length !== 1) && (
              <Cards
                compact={path === '/'}
                projects={path === '/' && projects.length > 1 ? projects.slice(1, 9) : projects}
              />
            )}
            {path !== '/' && lastPage > 1 && (
              <nav className="sf-quick" aria-label="Сторінки каталогу">
                {page > 1 && (
                  <Link
                    href={path + '?' + new URLSearchParams({ q: search, page: String(page - 1) })}
                  >
                    Попередня
                  </Link>
                )}
                <span>
                  {page} / {lastPage}
                </span>
                {page < lastPage && (
                  <Link
                    href={path + '?' + new URLSearchParams({ q: search, page: String(page + 1) })}
                  >
                    Наступна
                  </Link>
                )}
              </nav>
            )}
          </section>
        ) : (
          <div className="dg-wrap sf-inner">
            <p className="sf-real-empty">{inProgress}</p>
          </div>
        )}
      </main>
      <footer className="sf-footer">
        <div className="dg-wrap sf-footer-inner">
          <div className="sf-footer-brand">
            <Brand />
            <p>Ігри й застосунки від незалежних розробників.</p>
          </div>
          <nav className="sf-footer-nav" aria-label="Посилання в підвалі">
            {footerGroups.map(({ title, links }) => (
              <div className="sf-footer-group" key={title}>
                <h2>{title}</h2>
                <ul>
                  {links.map(([label, target]) => (
                    <li key={target}>
                      <Link href={target}>{label}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div className="dg-wrap sf-footer-meta">
          <small>© Дігеймс</small>
        </div>
      </footer>
      <nav className="dg-bottom-nav sf-bottom" aria-label="Мобільна навігація">
        <Link href="/catalog">
          <Grid2X2 size={20} />
          Каталог
        </Link>
        <Link href="/games">
          <Gamepad2 size={20} />
          Ігри
        </Link>
        <Link href="/apps">
          <Monitor size={20} />
          Застосунки
        </Link>
        <button type="button" onClick={() => setNotice(true)}>
          <ShoppingBag size={20} />
          Кошик
        </button>
      </nav>
      {notice && (
        <div className="sf-real-notice" role="status">
          {inProgress}
        </div>
      )}
    </div>
  )
}
