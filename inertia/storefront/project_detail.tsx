import {
  CheckCircle2,
  CircleAlert,
  Download,
  ExternalLink,
  Gamepad2,
  Globe,
  Heart,
  Images,
  Info,
  Monitor,
  Play,
  ShoppingBag,
  Star,
  Wallet,
  X,
} from 'lucide-react'
import { useRef, useState } from 'react'
import { Link } from '@adonisjs/inertia/react'
import { router } from '@inertiajs/react'
import { day, hryvnia } from '~/console/model'
import {
  kindLabels,
  type PublicProject,
  type UserReview,
} from '~/console/project_types'
import { ReviewsTab } from './reviews'
import { channels, type PublicRelease } from '~/console/release_types'
import { ReportAction } from './report_action'

type MediaSlide =
  | { kind: 'image'; url: string; label: string }
  | { kind: 'video'; url: string; label: string }
  | { kind: 'trailer_link'; url: string; label: string }

function buildSlides(project: PublicProject): MediaSlide[] {
  const { metadata } = project
  const slides: MediaSlide[] = []
  const seen = new Set<string>()
  const pushImage = (url: string | null, label: string) => {
    if (!url || seen.has(url)) return
    seen.add(url)
    slides.push({ kind: 'image', url, label })
  }

  pushImage(metadata.bannerUrl, 'Банер')
  pushImage(metadata.coverUrl, 'Обкладинка')

  if (metadata.trailerUrl) {
    if (metadata.trailerUrl.startsWith('/project-media/')) {
      slides.push({ kind: 'video', url: metadata.trailerUrl, label: 'Трейлер' })
    } else {
      slides.push({ kind: 'trailer_link', url: metadata.trailerUrl, label: 'Трейлер' })
    }
  }

  metadata.screenshotUrls.forEach((url, index) => {
    pushImage(url, `Скриншот ${index + 1}`)
  })

  return slides
}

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
  const { metadata } = project
  const slides = buildSlides(project)
  const [activeSlide, setActiveSlide] = useState(0)
  const [fitContain, setFitContain] = useState<Record<string, boolean>>({})
  const [brokenUrls, setBrokenUrls] = useState<Record<string, boolean>>({})
  const [purchasing, setPurchasing] = useState(false)
  const purchaseDialog = useRef<HTMLDialogElement>(null)
  const tabsAnchor = useRef<HTMLDivElement>(null)

  const tabs = [
    { id: 'overview' as const, label: 'Про проєкт', icon: Info },
    ...(downloads.length > 0
      ? [{ id: 'downloads' as const, label: `Завантаження (${downloads.length})`, icon: Download }]
      : []),
    {
      id: 'reviews' as const,
      label: totalReviews > 0 ? `Відгуки (${totalReviews})` : 'Відгуки',
      icon: Star,
    },
    ...(metadata.screenshotUrls.length > 0 || metadata.trailerUrl
      ? [{ id: 'media' as const, label: 'Усі медіа', icon: Images }]
      : []),
  ]

  const [selectedTab, setSelectedTab] = useState<'overview' | 'downloads' | 'reviews' | 'media'>(
    'overview'
  )
  const activeTab = Math.max(
    0,
    tabs.findIndex(({ id }) => id === selectedTab)
  )

  const ProjectIcon = project.kind === 'game' ? Gamepad2 : Monitor
  const shortfall = Math.max(0, project.finalPriceUah - userBalanceUah)
  const remainingBalance = userBalanceUah - project.finalPriceUah
  const visibleSlides = slides.filter(
    (slide) => slide.kind !== 'image' || !brokenUrls[slide.url]
  )
  const currentSlide = visibleSlides[activeSlide] ?? visibleSlides[0] ?? null

  function openPurchaseModal() {
    purchaseDialog.current?.showModal()
  }

  function closePurchaseModal() {
    if (!purchasing) purchaseDialog.current?.close()
  }

  function jumpToDownloads() {
    setSelectedTab('downloads')
    tabsAnchor.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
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

  const specs = [
    ['Тип', kindLabels[project.kind]],
    ['Розробник', metadata.studio],
    ['Категорія', metadata.category],
    ['Віковий рейтинг', metadata.ageRating],
    ['Платформи', metadata.platforms.join(', ')],
    ['Мови інтерфейсу', metadata.languages.join(', ')],
  ].filter(([, value]) => value)

  return (
    <article className="sf-project-page">
      {/* Top Header */}
      <header className="sf-pd-header">
        <div className="sf-pd-title-row">
          <div className="sf-pd-icon">
            <ProjectIcon aria-hidden size={26} strokeWidth={1.6} />
            {metadata.iconUrl && !brokenUrls[metadata.iconUrl] && (
              <img
                src={metadata.iconUrl}
                alt=""
                referrerPolicy="no-referrer"
                onError={() =>
                  setBrokenUrls((prev) => ({ ...prev, [metadata.iconUrl!]: true }))
                }
              />
            )}
          </div>
          <div className="sf-pd-headings">
            <div className="sf-pd-meta-pills">
              <span className="sf-pd-chip">{kindLabels[project.kind]}</span>
              {metadata.category && <span className="sf-pd-chip">{metadata.category}</span>}
              {metadata.ageRating && <span className="sf-pd-chip">{metadata.ageRating}</span>}
              {avgRating !== null && (
                <button
                  type="button"
                  className="sf-pd-chip sf-pd-rating-chip"
                  onClick={() => {
                    setSelectedTab('reviews')
                    tabsAnchor.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                  }}
                >
                  <Star size={13} fill="#f59e0b" color="#f59e0b" aria-hidden />
                  <strong>{avgRating.toFixed(1)}</strong>
                  <span>({totalReviews})</span>
                </button>
              )}
            </div>
            <h1>{project.name}</h1>
            {metadata.studio && <p className="sf-pd-studio">{metadata.studio}</p>}
          </div>
        </div>
        {reportProjectId && (
          <div className="sf-pd-report">
            <ReportAction kind="project" id={reportProjectId} />
          </div>
        )}
      </header>

      {/* Main 2-Column Store Showcase */}
      <div className="sf-pd-showcase">
        {/* Left: Media Stage */}
        <div className="sf-pd-media-col">
          <div className="sf-pd-stage">
            {currentSlide ? (
              currentSlide.kind === 'video' ? (
                <video
                  key={currentSlide.url}
                  className="sf-pd-stage-video"
                  src={currentSlide.url}
                  controls
                  playsInline
                  preload="metadata"
                  aria-label="Трейлер проєкту"
                />
              ) : currentSlide.kind === 'trailer_link' ? (
                <div className="sf-pd-stage-empty">
                  <Play size={42} strokeWidth={1.4} aria-hidden />
                  <p>Зовнішній відеоогляд або трейлер проєкту</p>
                  <a
                    className="dg-button dg-primary"
                    href={currentSlide.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Відкрити трейлер <ExternalLink size={15} aria-hidden />
                  </a>
                </div>
              ) : (
                <>
                  <img
                    className="sf-pd-stage-backdrop"
                    src={currentSlide.url}
                    alt=""
                    aria-hidden
                    referrerPolicy="no-referrer"
                  />
                  <img
                    key={currentSlide.url}
                    className="sf-pd-stage-image"
                    data-contain={fitContain[currentSlide.url] || undefined}
                    src={currentSlide.url}
                    alt={project.name}
                    fetchPriority="high"
                    referrerPolicy="no-referrer"
                    onLoad={({ currentTarget: img }) => {
                      const ratio = img.naturalWidth / Math.max(1, img.naturalHeight)
                      if (ratio < 1.35) {
                        setFitContain((prev) => ({ ...prev, [currentSlide.url]: true }))
                      }
                    }}
                    onError={() =>
                      setBrokenUrls((prev) => ({ ...prev, [currentSlide.url]: true }))
                    }
                  />
                </>
              )
            ) : (
              <div className="sf-pd-stage-empty">
                <ProjectIcon size={54} strokeWidth={1.2} aria-hidden />
                <span>Обкладинку або скриншоти ще не додано</span>
              </div>
            )}
          </div>

          {visibleSlides.length > 1 && (
            <div className="sf-pd-thumbs" role="list" aria-label="Медіафайли проєкту">
              {visibleSlides.map((slide, index) => (
                <button
                  key={slide.kind + ':' + slide.url}
                  type="button"
                  className="sf-pd-thumb"
                  data-active={index === activeSlide || undefined}
                  aria-label={slide.label}
                  onClick={() => setActiveSlide(index)}
                >
                  {slide.kind === 'image' ? (
                    <img
                      src={slide.url}
                      alt=""
                      loading="lazy"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <span className="sf-pd-thumb-video">
                      <Play size={18} aria-hidden />
                      <small>Трейлер</small>
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Storefront Buy Box Card */}
        <aside className="sf-pd-buycard" aria-label="Придбання та інформація">
          {metadata.summary && <p className="sf-pd-summary">{metadata.summary}</p>}

          <div className="sf-pd-price-block">
            {hasLicense ? (
              <div className="sf-pd-owned-badge">
                <CheckCircle2 size={18} aria-hidden />
                <span>У вашій бібліотеці</span>
              </div>
            ) : project.distribution === 'paid' ? (
              <div className="sf-pd-price-row">
                {project.activeDiscountPercent > 0 && (
                  <span className="sf-pd-discount-badge">
                    −{project.activeDiscountPercent}%
                  </span>
                )}
                <div className="sf-pd-price-values">
                  {project.activeDiscountPercent > 0 && (
                    <del>{hryvnia(project.priceUah)}</del>
                  )}
                  <strong className="sf-pd-price-current">
                    {hryvnia(project.finalPriceUah)}
                  </strong>
                </div>
                {project.activeDiscountPercent > 0 && project.discountEndsAt && (
                  <small className="sf-pd-discount-until">
                    Знижка діє до {day(project.discountEndsAt)}
                  </small>
                )}
              </div>
            ) : (
              <strong className="sf-pd-price-current">Безкоштовно</strong>
            )}
          </div>

          <div className="sf-pd-cta-stack">
            {hasLicense ? (
              <>
                {downloads.length > 0 && (
                  <button
                    className="dg-button dg-primary sf-pd-btn-full"
                    type="button"
                    onClick={jumpToDownloads}
                  >
                    <Download size={16} aria-hidden /> Завантажити ({downloads.length})
                  </button>
                )}
                <Link
                  className={
                    downloads.length > 0
                      ? 'dg-button sf-pd-btn-secondary sf-pd-btn-full'
                      : 'dg-button dg-primary sf-pd-btn-full'
                  }
                  href="/library"
                >
                  Відкрити у бібліотеці
                </Link>
              </>
            ) : project.distribution === 'free' ? (
              loggedIn ? (
                <Link
                  className="dg-button dg-primary sf-pd-btn-full"
                  href={`/catalog/${project.slug}/claim`}
                  method="post"
                  as="button"
                  preserveScroll
                >
                  Отримати безкоштовно
                </Link>
              ) : (
                <Link className="dg-button dg-primary sf-pd-btn-full" href="/login">
                  Увійти, щоб отримати
                </Link>
              )
            ) : loggedIn ? (
              <button
                className="dg-button dg-primary sf-pd-btn-full"
                type="button"
                onClick={openPurchaseModal}
              >
                <ShoppingBag size={16} aria-hidden />
                Придбати за {hryvnia(project.finalPriceUah)}
              </button>
            ) : (
              <Link className="dg-button dg-primary sf-pd-btn-full" href="/login">
                Увійти, щоб придбати ({hryvnia(project.finalPriceUah)})
              </Link>
            )}

            <div className="sf-pd-secondary-row">
              <button
                className="dg-button sf-pd-btn-secondary"
                type="button"
                onClick={onFavorite}
              >
                <Heart size={15} aria-hidden /> До обраного
              </button>
              {metadata.website && (
                <a
                  className="dg-button sf-pd-btn-secondary"
                  href={metadata.website}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Globe size={15} aria-hidden /> Сайт
                </a>
              )}
            </div>
          </div>

          {specs.length > 0 && (
            <dl className="sf-pd-quick-specs">
              {specs.slice(0, 5).map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </aside>
      </div>

      {/* Purchase Confirmation Modal */}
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
                  {purchasing
                    ? 'Оформлення…'
                    : `Підтвердити покупку · ${hryvnia(project.finalPriceUah)}`}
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

      {/* Content Tabs */}
      <div
        ref={tabsAnchor}
        className="sf-project-tabs"
        role="tablist"
        aria-label="Розділи проєкту"
      >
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

      {tabs.map(({ id }, index) => (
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
                <section className="sf-pd-description-card">
                  <h2>Опис</h2>
                  <p className="sf-real-description">
                    {metadata.description || metadata.summary || 'Детальний опис ще не додано.'}
                  </p>
                  {metadata.genres.length > 0 && (
                    <div className="sf-pd-tags-block">
                      <h3>{project.kind === 'game' ? 'Жанри' : 'Теги та призначення'}</h3>
                      <div className="sf-pd-meta-pills">
                        {metadata.genres.map((genre) => (
                          <span key={genre} className="sf-pd-chip">
                            {genre}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </section>

                <aside className="sf-project-details">
                  <h2>Відомості про продукт</h2>
                  <dl>
                    {specs.map(([name, value]) => (
                      <div key={name}>
                        <dt>{name}</dt>
                        <dd>{value}</dd>
                      </div>
                    ))}
                  </dl>
                  {metadata.website && (
                    <a
                      className="dg-button sf-pd-btn-secondary sf-pd-btn-full"
                      style={{ marginTop: 14 }}
                      href={metadata.website}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Офіційний сайт <ExternalLink size={14} aria-hidden />
                    </a>
                  )}
                </aside>
              </div>
            ) : id === 'media' ? (
              <div className="sf-pd-description-card">
                <h2>Медіагалерея</h2>
                {metadata.trailerUrl &&
                  (metadata.trailerUrl.startsWith('/project-media/') ? (
                    <video
                      className="sf-project-trailer"
                      src={metadata.trailerUrl}
                      controls
                      playsInline
                      preload="metadata"
                      aria-label="Трейлер проєкту"
                    />
                  ) : (
                    <p style={{ marginBottom: 16 }}>
                      <a
                        className="dg-button sf-pd-btn-secondary"
                        href={metadata.trailerUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Дивитися трейлер на зовнішньому ресурсі{' '}
                        <ExternalLink size={15} aria-hidden />
                      </a>
                    </p>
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
              </div>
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
              <Downloads
                slug={project.slug}
                releases={downloads}
                hasLicense={hasLicense}
                paid={project.distribution === 'paid'}
                priceUah={project.finalPriceUah}
                loggedIn={loggedIn}
                onPurchase={openPurchaseModal}
              />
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
                    <span className="sf-pd-chip">{channels[release.channel]}</span> · Версія{' '}
                    <strong>{release.version}</strong>
                  </p>
                  <h4>{release.title}</h4>
                  {release.notes && <p className="sf-real-description">{release.notes}</p>}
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
                    <Link className="dg-button sf-pd-btn-secondary" href="/library">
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
