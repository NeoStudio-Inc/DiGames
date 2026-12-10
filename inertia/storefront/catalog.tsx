import { Link } from '@inertiajs/react'
import { ArrowRight, ArrowUpRight, CreditCard, Zap } from 'lucide-react'
import { collections, news, products, projects, subscriptions, type Product } from './data'
import { Art, date, Empty, price, projectUrl } from './ui'

export const findProject = (id: string) => projects.find((item) => item.id === id)

export function ProductCards({
  items,
  mode = 'browse',
  cart = [],
  change,
  now = Date.now(),
}: {
  items: Product[]
  mode?: 'browse' | 'cart' | 'offer'
  cart?: string[]
  change?: (id: string) => void
  now?: number
}) {
  if (!items.length)
    return (
      <Empty>
        {mode === 'offer' ? 'Наразі активних акцій немає.' : 'У цьому розділі поки немає товарів.'}
      </Empty>
    )
  return (
    <div className="sf-project-grid">
      {items.map((item) => {
        const project = findProject(item.projectId)
        if (!project) return null
        const offer =
          item.offer && Date.parse(item.offer.endsAt) > now && item.offer.price < item.price
            ? item.offer
            : undefined
        const end = offer ? Date.parse(offer.endsAt) : 0
        const remaining = Math.max(0, Math.floor((end - now) / 60_000))
        return (
          <article key={item.id} className="sf-card">
            <div className="sf-cover" style={{ background: project.color }}>
              <Art cover={project.cover} />
              {offer && (
                <span className="sf-cover-tag">
                  −{Math.round((1 - offer.price / item.price) * 100)}%
                </span>
              )}
            </div>
            <div className="sf-card-body">
              <span>
                {project.title} · {item.type}
              </span>
              <h3>{item.title}</h3>
              {item.instant && (
                <span className="sf-instant">
                  <Zap size={13} /> Миттєва видача
                </span>
              )}
              <strong>
                {offer && <del>{price(item.price)}</del>} {price(offer?.price ?? item.price)}
              </strong>
              {offer && (
                <small>
                  До {date.format(end)} · {Math.floor(remaining / 60)} год {remaining % 60} хв
                </small>
              )}
              {mode === 'offer' ? (
                <Link
                  className="dg-button dg-secondary"
                  href={projectUrl(item.projectId) + '?product=' + item.id}
                >
                  Переглянути <ArrowRight size={15} />
                </Link>
              ) : (
                <button
                  className="dg-button dg-secondary"
                  type="button"
                  onClick={() => change?.(item.id)}
                  disabled={mode === 'browse' && cart.includes(item.id)}
                >
                  {mode === 'cart' ? 'Видалити' : cart.includes(item.id) ? 'У кошику' : 'У кошик'}
                </button>
              )}
            </div>
          </article>
        )
      })}
    </div>
  )
}

export function AppCards() {
  return (
    <div className="sf-apps">
      {projects
        .filter((item) => item.kind === 'app')
        .map((item) => (
          <Link className="sf-app" href={projectUrl(item.id)} key={item.id}>
            <span className="sf-app-icon" style={{ background: item.color }}>
              <Art cover={item.cover} />
            </span>
            <div>
              <h3>{item.title}</h3>
              <small>
                {item.category} · {item.studio}
              </small>
              <strong>{price(item.price)}</strong>
            </div>
            <ArrowUpRight size={17} />
          </Link>
        ))}
    </div>
  )
}

export function CollectionCards() {
  return (
    <div className="sf-collections">
      {collections.map((item) => (
        <Link className="sf-collection" href={'/collections?collection=' + item.id} key={item.id}>
          <Art cover={item.cover} />
          <div>
            <small>Проєктів: {item.ids.length}</small>
            <h3>{item.title}</h3>
            <p>{item.description}</p>
          </div>
          <ArrowUpRight size={21} />
        </Link>
      ))}
    </div>
  )
}

export function NewsCards({ items = news }: { items?: typeof news }) {
  return items.length ? (
    <div className="sf-project-grid sf-news-grid">
      {items.map((item) => (
        <article className="sf-card" key={item.id}>
          <Link className="sf-card-link" href={'/news?post=' + item.id}>
            <div className="sf-cover">
              <Art cover={item.cover} />
            </div>
            <div className="sf-card-body">
              {item.source === 'Дігеймс' && <span className="sf-official">Офіційно</span>}
              <span>
                {item.source} · {item.category}
              </span>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
              <time dateTime={item.date}>{date.format(new Date(item.date))}</time>
            </div>
          </Link>
        </article>
      ))}
    </div>
  ) : (
    <Empty>У цій категорії поки немає новин.</Empty>
  )
}

export function SubscriptionCards({ plan }: { plan?: string | null }) {
  const items = plan ? subscriptions.filter((item) => item.id === plan) : subscriptions
  return items.length ? (
    <div className="sf-subscriptions">
      {items.map((item) => (
        <article className="sf-card sf-subscription" key={item.id}>
          <span className="dg-tile-icon">
            <CreditCard size={20} />
          </span>
          <h3>{item.title}</h3>
          <p>{findProject(item.projectId)?.title}</p>
          <ul>
            {item.benefits.map((benefit) => (
              <li key={benefit}>{benefit}</li>
            ))}
          </ul>
          <strong>{item.price} грн / місяць</strong>
          <p>Щомісячний платіж з автопродовженням.</p>
          {plan ? (
            <p>Оформлення на демовітрині недоступне.</p>
          ) : (
            <Link className="dg-button dg-secondary" href={'/subscriptions?plan=' + item.id}>
              Детальніше <ArrowRight size={15} />
            </Link>
          )}
        </article>
      ))}
    </div>
  ) : (
    <Empty>Підписку не знайдено.</Empty>
  )
}

export function findOffers(now: number) {
  return products.filter(
    (item) => item.offer && Date.parse(item.offer.endsAt) > now && item.offer.price < item.price
  )
}
