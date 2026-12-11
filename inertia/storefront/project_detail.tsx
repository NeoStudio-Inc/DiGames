import {
  CircleAlert,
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
  ShoppingBag,
  Star,
  Wallet,
  X,
} from 'lucide-react'
import { useRef, useState } from 'react'
import { Link } from '@adonisjs/inertia/react'
import { router } from '@inertiajs/react'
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
  userBalanceUah,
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
  userBalanceUah: number
  onFavorite: () => void
}) {
  const tabs = projectTabs.filter(({ id }) => id !== 'downloads' || downloads.length > 0)
  const [selectedTab, setSelectedTab] = useState<(typeof projectTabs)[number]['id']>('overview')
  const [purchasing, setPurchasing] = useState(false)
  const purchaseDialog = useRef<HTMLDialogElement>(null)
  const activeTab = Math.max(
    0,
    tabs.findIndex(({ id }) => id === selectedTab)
  )
  const { metadata } = project
  const artwork = metadata.bannerUrl || metadata.coverUrl
  const localTrailer = metadata.trailerUrl?.startsWith('/project-media/')
  const ProjectIcon = project.kind === 'game' ? Gamepad2 : Monitor
  const shortfall = Math.max(0, project.finalPriceUah - userBalanceUah)
  const remainingBalance = userBalanceUah - project.finalPriceUah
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

  function openPurchaseModal() {
    purchaseDialog.current?.showModal()
  }

  function closePurchaseModal() {
    if (!purchasing) purchaseDialog.current?.close()
  }

  function confirmPurchase() {
    if (purchasing || shortfall > 0) return
    router.post(
      `/catalog/${project.slug}/purchase`,
      {},
      {
        preserveScroll: true,
        onStart: () => setPurchasing(true),
        onFinish: () => {
          setPurchasing(false)
          purchaseDialog.current?.close()
        },
      }
    )
  }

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
                <button
                  className="dg-button dg-primary"
                  type="button"
                  onClick={openPurchaseModal}
                >
                  <ShoppingBag size={16} aria-hidden />
                  Придбати за {hryvnia(project.finalPriceUah)}
                  {project.activeDiscountPercent > 0 && (
                    <span className="sf-discount-pill">−{project.activeDiscountPercent}%</span>
                  )}
                </button>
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

      {loggedIn && !hasLicense && project.distribution === 'paid' && (
        <dialog
          ref={purchaseDialog}
          className="sf-modal"
          aria-labelledby="purchase-confirm-title"
        >
          <div className="sf-modal-head">
            <h2 id="purchase-confirm-title">Підтвердження покупки</h2>
            <button
              type="button"
              className="sf-report-trigger"
              aria-label="Закрити"
              onClick={closePurchaseModal}
            >
              <X size={18} />
            </button>
          </div>
          <div className="sf-modal-body">
            <div className="sf-purchase-product">
              <strong>{project.name}</strong>
              <small>
                {kindLabels[project.kind]}
                {metadata.studio ? ` · ${metadata.studio}` : ''}
              </small>
            </div>
            <dl className="sf-purchase-breakdown">
              {project.activeDiscountPercent > 0 && (
                <>
                  <div>
                    <dt>Звичайна ціна</dt>
                    <dd>
                      <del>{hryvnia(project.priceUah)}</del>
                    </dd>
                  </div>
                  <div>
                    <dt>Знижка</dt>
                    <dd className="sf-text-positive">−{project.activeDiscountPercent}%</dd>
                  </div>
                </>
              )}
              <div className="sf-purchase-total">
                <dt>До сплати</dt>
                <dd>{hryvnia(project.finalPriceUah)}</dd>
              </div>
              <div>
                <dt>Ваш поточний баланс</dt>
                <dd>{hryvnia(userBalanceUah)}</dd>
              </div>
              {shortfall === 0 && (
                <div>
                  <dt>Залишок після покупки</dt>
                  <dd className="sf-text-positive">{hryvnia(remainingBalance)}</dd>
                </div>
              )}
            </dl>

            {shortfall > 0 ? (
              <div className="sf-alert" data-kind="error" role="alert">
                <CircleAlert size={18} aria-hidden />
                <div>
                  <strong>Недостатньо коштів на балансі</strong>
                  <p>
                    Для покупки бракує ще <strong>{hryvnia(shortfall)}</strong>. Поповніть баланс у
                    кабінеті, щоб придбати цей продукт.
                  </p>
                </div>
              </div>
            ) : (
              <p className="sf-modal-note">
                Кошти буде списано з вашого балансу Дігеймс, а ліцензія на продукт миттєво з’явиться
                у вашій бібліотеці.
              </p>
            )}

            <div className="sf-modal-actions">
              {shortfall > 0 ? (
                <Link className="dg-button dg-primary" href="/balance">
                  <Wallet size={16} aria-hidden /> Поповнити баланс
                </Link>
              ) : (
                <button
                  className="dg-button dg-primary"
                  type="button"
                  disabled={purchasing}
                  onClick={confirmPurchase}
                >
                  {purchasing ? 'Оформлення…' : `Підтвердити покупку · ${hryvnia(project.finalPriceUah)}`}
                </button>
              )}
              <button
                className="dg-button sf-modal-cancel"
                type="button"
                disabled={purchasing}
                onClick={closePurchaseModal}
              >
                Скасувати
              </button>
            </div>
          </div>
        </dialog>
      )}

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
                priceUah={project.finalPriceUah}
                loggedIn={loggedIn}
                onPurchase={openPurchaseModal}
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
  priceUah,
  loggedIn,
  onPurchase,
}: {
  slug: string
  releases: PublicRelease[]
  hasLicense: boolean
  paid: boolean
  priceUah: number
  loggedIn: boolean
  onPurchase: () => void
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
                  <div className="sf-project-actions">
                    <button className="dg-button dg-primary" type="button" onClick={onPurchase}>
                      Придбати ({hryvnia(priceUah)})
                    </button>
                    <Link className="dg-button" href="/library">
                      Маю ключ активації
                    </Link>
                  </div>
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
