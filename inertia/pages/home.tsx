import { Link } from '@adonisjs/inertia/react'
import { Head, router, usePage } from '@inertiajs/react'
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  ExternalLink,
  Gamepad2,
  Grid2X2,
  Heart,
  Layers3,
  LogOut,
  Monitor,
  Search,
  ShoppingBag,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { inProgress, kindLabels, type PublicProject } from '~/console/project_types'
import { graphiteColors, graphiteStyle } from '~/components/graphite_theme'
import { Brand } from '~/storefront/ui'
import '../css/developers.css'
import '../css/storefront.css'

type Props = {
  projects: PublicProject[]
  selected: PublicProject | null
  search: string
  page: number
  lastPage: number
}
const nav = [
  ['Головна', '/'],
  ['Ігри', '/games'],
  ['Застосунки', '/apps'],
  ['Акції', '/sales'],
  ['Новини', '/news'],
] as const
const browse = ['/', '/catalog', '/games', '/apps']
const href = (project: PublicProject) => '/catalog/' + project.slug
const links = [
  ['Про платформу', '/developers'],
  ['Кабінет розробника', '/developers/console'],
  ['SDK та документація', '/developers#sdk'],
] as const
const accessoryActions = [
  ['Обране', Heart],
  ['Сповіщення', Bell],
  ['Кошик', ShoppingBag],
] as const

function ProjectCover({
  project,
  featured = false,
}: {
  project: PublicProject
  featured?: boolean
}) {
  const source = featured
    ? project.metadata.bannerUrl || project.metadata.coverUrl
    : project.metadata.coverUrl
  const Icon = project.kind === 'game' ? Gamepad2 : Monitor
  return (
    <div className={'sf-cover sf-real-cover' + (featured ? ' sf-real-feature-cover' : '')}>
      <Icon aria-hidden size={featured ? 84 : 60} strokeWidth={1.15} />
      {source && (
        <img
          src={source}
          alt=""
          loading={featured ? 'eager' : 'lazy'}
          referrerPolicy="no-referrer"
          onError={(event) => {
            event.currentTarget.hidden = true
          }}
        />
      )}
    </div>
  )
}

function Cards({ projects }: { projects: PublicProject[] }) {
  return projects.length ? (
    <div className="sf-project-grid">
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
              <small>{project.metadata.studio}</small>
            </div>
          </Link>
        </article>
      ))}
    </div>
  ) : (
    <p className="sf-real-empty">Опублікованих проєктів не знайдено.</p>
  )
}

export default function Home({ projects, selected, search, page, lastPage }: Props) {
  const { url, props } = usePage()
  const path = url.split('?')[0]
  const catalogPath = path === '/games' || path === '/apps' ? path : '/catalog'
  const [q, setQ] = useState(search)
  const [notice, setNotice] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const user = props.user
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
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [])
  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(false), 3000)
    return () => window.clearTimeout(timer)
  }, [notice])
  useEffect(() => {
    if (searchOpen) input.current?.focus()
  }, [searchOpen])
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
              <details className="sf-account">
                <summary aria-label="Меню профілю">
                  {(user.fullName || user.email).slice(0, 2).toUpperCase()}
                </summary>
                <div>
                  <Link href="/developers/console">Кабінет розробника</Link>
                  {user.isModerator && <Link href="/moderation/projects">Консоль модерації</Link>}
                  <button type="button" onClick={() => setNotice(true)}>
                    Профіль
                  </button>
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
            <article className="sf-project-page">
              <section className="sf-project-hero">
                <div className="sf-project-intro">
                  <span className="dg-badge">
                    {kindLabels[selected.kind]} · {selected.metadata.category}
                  </span>
                  <div className="sf-project-identity">
                    {selected.metadata.iconUrl && (
                      <img
                        src={selected.metadata.iconUrl}
                        alt=""
                        onError={(event) => {
                          event.currentTarget.hidden = true
                        }}
                      />
                    )}
                    <h1>{selected.name}</h1>
                  </div>
                  <p>{selected.metadata.studio}</p>
                  <p className="sf-project-summary">{selected.metadata.summary}</p>
                  <div className="sf-quick">
                    {selected.metadata.website && (
                      <a href={selected.metadata.website} target="_blank" rel="noreferrer">
                        Сайт проєкту <ExternalLink size={15} />
                      </a>
                    )}
                    {selected.metadata.trailerUrl &&
                      !selected.metadata.trailerUrl.startsWith('/project-media/') && (
                        <a href={selected.metadata.trailerUrl} target="_blank" rel="noreferrer">
                          Трейлер <ExternalLink size={15} />
                        </a>
                      )}
                    <button type="button" onClick={() => setNotice(true)}>
                      <Heart size={15} /> До обраного
                    </button>
                  </div>
                </div>
                {(selected.metadata.bannerUrl || selected.metadata.coverUrl) && (
                  <ProjectCover project={selected} featured />
                )}
              </section>
              <div className="sf-project-details">
                <section className="sf-project-panel">
                  <h2>Про проєкт</h2>{' '}
                  <p className="sf-real-description">{selected.metadata.description}</p>
                </section>
                <section className="sf-project-panel">
                  <h2>Відомості</h2>{' '}
                  <dl className="sf-real-specs">
                    {[
                      ['Жанри', selected.metadata.genres.join(', ')],
                      ['Платформи', selected.metadata.platforms.join(', ')],
                      ['Мови', selected.metadata.languages.join(', ')],
                      ['Віковий рейтинг', selected.metadata.ageRating],
                    ]
                      .filter(([, value]) => value)
                      .map(([label, value]) => (
                        <div key={label}>
                          <dt>{label}</dt>
                          <dd>{value}</dd>
                        </div>
                      ))}
                  </dl>
                </section>
              </div>
              {(selected.metadata.trailerUrl?.startsWith('/project-media/') ||
                selected.metadata.screenshotUrls.length > 0) && (
                <section className="sf-project-panel sf-project-media">
                  <h2>Медіа</h2>
                  {selected.metadata.trailerUrl?.startsWith('/project-media/') && (
                    <video
                      className="sf-project-trailer"
                      src={selected.metadata.trailerUrl}
                      controls
                      playsInline
                      preload="metadata"
                      aria-label="Трейлер проєкту"
                    />
                  )}
                  {selected.metadata.screenshotUrls.length > 0 && (
                    <div className="sf-real-gallery">
                      {selected.metadata.screenshotUrls.map((src, index) => (
                        <a key={src} href={src} target="_blank" rel="noreferrer">
                          <img
                            src={src}
                            alt={'Скриншот ' + (index + 1)}
                            referrerPolicy="no-referrer"
                            loading="lazy"
                          />
                        </a>
                      ))}
                    </div>
                  )}
                </section>
              )}
            </article>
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
                      : 'Каталог'}
              </h2>
              {path === '/' && (
                <Link className="sf-more" href="/catalog">
                  До каталогу <ArrowRight size={16} />
                </Link>
              )}
            </div>
            {path === '/' && projects[0] && (
              <Link className="sf-real-feature" href={href(projects[0])}>
                <ProjectCover project={projects[0]} featured />
                <div className="sf-feature-labels">
                  <span>
                    {kindLabels[projects[0].kind]} · {projects[0].metadata.category}
                  </span>
                  <h3>{projects[0].name}</h3>
                  <p>{projects[0].metadata.summary}</p>
                </div>
              </Link>
            )}
            {(path !== '/' || projects.length !== 1) && (
              <Cards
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
      <footer className="dg-footer sf-footer">
        <div className="dg-wrap dg-footer-bottom">
          <Brand />
          <nav className="sf-quick" aria-label="Розробникам">
            {links.map(([label, target]) => (
              <Link key={target} href={target}>
                {label}
              </Link>
            ))}
          </nav>
          <Layers3 size={20} aria-hidden />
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
