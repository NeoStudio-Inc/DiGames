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
import { inProgress, kindLabels, type PublicProject, type UserReview } from '~/console/project_types'
import { ReviewsTab } from './reviews'

const tabs = [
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
  loggedIn,
  onFavorite,
}: {
  project: PublicProject
  reviews: UserReview[]
  myReview: UserReview | null
  avgRating: number | null
  totalReviews: number
  loggedIn: boolean
  onFavorite: () => void
}) {
  const [activeTab, setActiveTab] = useState(0)
  const { metadata } = project
  const artwork = metadata.bannerUrl || metadata.coverUrl
  const localTrailer = metadata.trailerUrl?.startsWith('/project-media/')
  const ProjectIcon = project.kind === 'game' ? Gamepad2 : Monitor
  const details = [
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
            onClick={() => setActiveTab(index)}
            onKeyDown={(event) => {
              const next = {
                ArrowLeft: (index + tabs.length - 1) % tabs.length,
                ArrowRight: (index + 1) % tabs.length,
                Home: 0,
                End: tabs.length - 1,
              }[event.key]
              if (next === undefined) return
              event.preventDefault()
              setActiveTab(next)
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
            (id === 'overview' ? (              <div className="sf-project-overview">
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
            ) : id === 'media' ? (              <>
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
