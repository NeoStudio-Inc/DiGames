import {
  Download,
  ExternalLink,
  Gamepad2,
  Heart,
  Images,
  Info,
  LockKeyhole,
  MessageCircle,
  Monitor,
  Newspaper,
  Star,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from '@adonisjs/inertia/react'
import { hryvnia } from '~/console/model'
import {
  inProgress,
  kindLabels,
  type PublicProject,
  type UserReview,
} from '~/console/project_types'
import { ReviewsTab } from './reviews'
import { channels, type PublicRelease } from '~/console/release_types'
import { ReportAction } from './report_action'

const projectTabs = [
  { id: 'overview', label: 'Огляд', icon: Info },
  { id: 'media', label: 'Медіа', icon: Images },
  { id: 'reviews', label: 'Відгуки', icon: Star },
  { id: 'downloads', label: 'Завантаження', icon: Download },
  { id: 'news', label: 'Новини', icon: Newspaper },
  { id: 'discussions', label: 'Обговорення', icon: MessageCircle },
] as const

export function ProjectDetail({
  project,
  reviews,
  myReview,
  avgRating,
  totalReviews,
  downloads,
  reportProjectId,
  hasLicense,
  loggedIn,
  onFavorite,
}: {
  project: PublicProject
  reviews: UserReview[]
  myReview: UserReview | null
  avgRating: number | null
  totalReviews: number
  downloads: PublicRelease[]
  reportProjectId: number | null
  hasLicense: boolean
  loggedIn: boolean
  onFavorite: () => void
}) {
  const tabs = projectTabs.filter(({ id }) => id !== 'downloads' || downloads.length > 0)
  const [selectedTab, setSelectedTab] = useState<(typeof projectTabs)[number]['id']>('overview')
  const activeTab = Math.max(
    0,
    tabs.findIndex(({ id }) => id === selectedTab)
  )
  const { metadata } = project
  const artwork = metadata.bannerUrl || metadata.coverUrl
  const localTrailer = metadata.trailerUrl?.startsWith('/project-media/')
  const ProjectIcon = project.kind === 'game' ? Gamepad2 : Monitor
  const priceText =
    project.distribution === 'paid'
      ? project.activeDiscountPercent > 0
        ? `${hryvnia(project.finalPriceUah)} (−${project.activeDiscountPercent}%, звичайна ціна ${hryvnia(project.priceUah)})`
        : hryvnia(project.priceUah)
      : 'Безкоштовно'
  const details = [
    ['Ціна', priceText],
    ['Розробник', metadata.studio],
    ['Категорія', metadata.category],
    [project.kind === 'game' ? 'Жанри' : 'Типи застосунку', metadata.genres.join(', ')],
    ['Платформи', metadata.platforms.join(', ')],
    ['Мови', metadata.languages.join(', ')],
    ['Віковий рейтинг', metadata.ageRating],
  ].filter(([, value]) => value)

  return (
    <article className="sf-project-page">
      <header className="sf-project-hero">
        {artwork && (
          <img
            className="sf-project-artwork"
            src={artwork}
            alt=""
            fetchPriority="high"
            referrerPolicy="no-referrer"
            onError={(event) => {
              const image = event.currentTarget
              if (metadata.coverUrl && image.getAttribute('src') !== metadata.coverUrl) {
                image.src = metadata.coverUrl
              } else {
                image.hidden = true
              }
            }}
          />
        )}
        <div className="sf-project-intro">
          <div className="sf-project-identity">
            <div className="sf-project-icon">
              <ProjectIcon aria-hidden size={32} />
              {metadata.iconUrl && (
                <img
                  src={metadata.iconUrl}
                  alt=""
                  referrerPolicy="no-referrer"
                  onError={(event) => {
                    event.currentTarget.hidden = true
                  }}
                />
              )}
            </div>
            <div>
              <p className="sf-project-category">
                {[kindLabels[project.kind], metadata.category].filter(Boolean).join(' · ')}
              </p>
              <h1>{project.name}</h1>
              {metadata.studio && <p className="sf-project-studio">{metadata.studio}</p>}
            </div>
          </div>
          {metadata.summary && <p className="sf-project-summary">{metadata.summary}</p>}
          <div className="sf-project-actions">
            {hasLicense && (
              <Link className="dg-button sf-project-favorite" href="/library">
                У бібліотеці
              </Link>
            )}
            {!hasLicense &&
              project.distribution === 'free' &&
              (loggedIn ? (
                <Link
                  className="dg-button sf-project-favorite"
                  href={`/catalog/${project.slug}/claim`}
                  method="post"
                  as="button"
                  preserveScroll
                >
                  Отримати безкоштовно
                </Link>
              ) : (
                <Link className="dg-button sf-project-website" href="/login">
                  Увійти, щоб отримати
                </Link>
              ))}
            {!hasLicense &&
              project.distribution === 'paid' &&
              (loggedIn ? (
                <Link
                  className="dg-button dg-primary"
                  href={`/catalog/${project.slug}/purchase`}
                  method="post"
                  as="button"
                  preserveScroll
                >
                  Придбати за {hryvnia(project.finalPriceUah)}
                  {project.activeDiscountPercent > 0 ? ` (−${project.activeDiscountPercent}%)` : ''}
                </Link>
              ) : (
                <Link className="dg-button dg-primary" href="/login">
                  Увійти, щоб придбати ({hryvnia(project.finalPriceUah)})
                </Link>
              ))}
            {metadata.website && (
              <a
                className="dg-button sf-project-website"
                href={metadata.website}
                target="_blank"
                rel="noreferrer"
              >
                Сайт проєкту <ExternalLink size={15} aria-hidden />
              </a>
            )}
            <button className="dg-button sf-project-favorite" type="button" onClick={onFavorite}>
              <Heart size={16} aria-hidden /> До обраного
            </button>
          </div>
        </div>
      </header>
      {reportProjectId && (
        <div className="sf-project-report">
          <ReportAction kind="project" id={reportProjectId} />
        </div>
      )}

      <div className="sf-project-tabs" role="tablist" aria-label="Розділи проєкту">
        {tabs.map(({ id, label, icon: Icon }, index) => (
          <button
            key={id}
            id={`project-tab-${id}`}
            aria-controls={`project-panel-${id}`}
            aria-selected={index === activeTab}
            tabIndex={index === activeTab ? 0 : -1}
            role="tab"
            type="button"
            onClick={() => setSelectedTab(id)}
            onKeyDown={(event) => {
              const next = {
                ArrowLeft: (index + tabs.length - 1) % tabs.length,
                ArrowRight: (index + 1) % tabs.length,
                Home: 0,
                End: tabs.length - 1,
              }[event.key]
              if (next === undefined) return
              event.preventDefault()
              setSelectedTab(tabs[next].id)
              event.currentTarget.parentElement
                ?.querySelector<HTMLButtonElement>(`#project-tab-${tabs[next].id}`)
                ?.focus()
            }}
          >
            <Icon size={16} aria-hidden />
            {label}
          </button>
        ))}
      </div>

      {tabs.map(({ id, label }, index) => (
        <section
          key={id}
          id={`project-panel-${id}`}
          className="sf-project-tab-panel"
          role="tabpanel"
          aria-labelledby={`project-tab-${id}`}
          tabIndex={0}
          hidden={index !== activeTab}
        >
          {index === activeTab &&
            (id === 'overview' ? (
              <div className="sf-project-overview">
                <section>
                  <h2>Про проєкт</h2>
                  <p className="sf-real-description">
                    {metadata.description || metadata.summary || 'Опис проєкту ще не додано.'}
                  </p>
                </section>
                {details.length > 0 && (
                  <aside className="sf-project-details">
                    <h2>Відомості</h2>
                    <dl>
                      {details.map(([name, value]) => (
                        <div key={name}>
                          <dt>{name}</dt>
                          <dd>{value}</dd>
                        </div>
                      ))}
                    </dl>
                  </aside>
                )}
              </div>
            ) : id === 'media' ? (
              <>
                <h2>Медіа</h2>
                {metadata.trailerUrl &&
                  (localTrailer ? (
                    <video
                      className="sf-project-trailer"
                      src={metadata.trailerUrl}
                      controls
                      playsInline
                      preload="metadata"
                      aria-label="Трейлер проєкту"
                    />
                  ) : (
                    <a
                      className="dg-button sf-project-trailer-link"
                      href={metadata.trailerUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Дивитися трейлер <ExternalLink size={15} aria-hidden />
                    </a>
                  ))}
                {metadata.screenshotUrls.length > 0 && (
                  <div className="sf-real-gallery">
                    {metadata.screenshotUrls.map((src, number) => (
                      <a key={src} href={src} target="_blank" rel="noreferrer">
                        <img
                          src={src}
                          alt={`Скриншот ${number + 1}`}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                        />
                      </a>
                    ))}
                  </div>
                )}
                {!metadata.trailerUrl && !metadata.screenshotUrls.length && (
                  <p>Трейлер і скриншоти ще не додано.</p>
                )}
              </>
            ) : id === 'reviews' ? (
              <ReviewsTab
                slug={project.slug}
                reviews={reviews}
                myReview={myReview}
                avgRating={avgRating}
                totalReviews={totalReviews}
                loggedIn={loggedIn}
              />
            ) : id === 'downloads' ? (
              <Downloads
                slug={project.slug}
                releases={downloads}
                hasLicense={hasLicense}
                paid={project.distribution === 'paid'}
                loggedIn={loggedIn}
              />
            ) : (
              <div className="sf-project-placeholder">
                <LockKeyhole size={20} aria-hidden />
                <div>
                  <h2>{label}</h2>
                  <p>{inProgress}</p>
                </div>
              </div>
            ))}
        </section>
      ))}
    </article>
  )
}

function Downloads({
  slug,
  releases,
  hasLicense,
  paid,
  loggedIn,
}: {
  slug: string
  releases: PublicRelease[]
  hasLicense: boolean
  paid: boolean
  loggedIn: boolean
}) {
  const platforms = [...new Set(releases.map(({ platform }) => platform))]
  const priority = Object.keys(channels)
  return (
    <div className="sf-downloads">
      <h2>Завантаження</h2>
      {platforms.map((platform) => (
        <section key={platform}>
          <h3>{platform}</h3>
          {releases
            .filter((release) => release.platform === platform)
            .sort((left, right) => priority.indexOf(left.channel) - priority.indexOf(right.channel))
            .map((release) => (
              <article key={release.id} className="sf-release-row">
                <div>
                  <p>
                    {channels[release.channel]} · {release.version}
                  </p>
                  <h4>{release.title}</h4>
                  <p className="sf-real-description">{release.notes}</p>
                </div>
                {!hasLicense && !loggedIn ? (
                  <Link className="dg-button dg-primary" href="/login">
                    Увійти для завантаження
                  </Link>
                ) : !hasLicense && paid ? (
                  <Link className="dg-button" href="/library">
                    Активувати ліцензію
                  </Link>
                ) : !hasLicense ? (
                  <Link
                    className="dg-button dg-primary"
                    method="post"
                    as="button"
                    href={`/catalog/${slug}/claim`}
                    data={{ releaseId: release.id }}
                  >
                    {platform === 'Web' ? 'Отримати й відкрити' : 'Отримати й завантажити'}
                  </Link>
                ) : (
                  <a
                    className="dg-button dg-primary"
                    href={`/catalog/${slug}/downloads/${release.id}`}
                    target={platform === 'Web' ? '_blank' : undefined}
                    rel="noreferrer"
                  >
                    {platform === 'Web' ? (
                      <>
                        <ExternalLink size={16} aria-hidden /> Відкрити вебверсію
                      </>
                    ) : (
                      <>
                        <Download size={16} aria-hidden /> Завантажити
                      </>
                    )}
                  </a>
                )}
              </article>
            ))}
        </section>
      ))}
    </div>
  )
}
