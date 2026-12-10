import { Link } from '@inertiajs/react'
import { useEffect, useState, type ReactNode } from 'react'
import { ArrowRight, CircleHelp, Heart, Layers3 } from 'lucide-react'
import type { Project } from './data'

export function useLocalList(key: string) {
  const [items, setItems] = useState<string[]>([])
  const [ready, setReady] = useState(false)

  useEffect(() => {
    try {
      const value: unknown = JSON.parse(localStorage.getItem(key) || '[]')
      if (Array.isArray(value))
        setItems(value.filter((item): item is string => typeof item === 'string'))
    } catch {}
    setReady(true)
  }, [key])

  useEffect(() => {
    if (ready) {
      try {
        localStorage.setItem(key, JSON.stringify(items))
      } catch {}
    }
  }, [items, key, ready])

  return [items, setItems, ready] as const
}

export const price = (value: number) => (value ? value + ' грн' : 'Безкоштовно')
export const projectUrl = (id: string) => '/catalog/' + id
export const date = new Intl.DateTimeFormat('uk-UA', { dateStyle: 'medium', timeZone: 'UTC' })

export function Art({ cover, eager = false }: { cover: number; eager?: boolean }) {
  return (
    <img
      className="sf-art"
      src={'/covers/cover-' + cover + '.jpg'}
      alt=""
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : 'auto'}
      decoding="async"
      onError={(event) => {
        event.currentTarget.style.visibility = 'hidden'
      }}
    />
  )
}

export function Brand() {
  return (
    <Link className="dg-brand" href="/">
      <span className="dg-mark">
        <Layers3 size={19} aria-hidden="true" />
      </span>{' '}
      Дігеймс
    </Link>
  )
}

export function Section({
  title,
  subtitle,
  href,
  children,
}: {
  title: string
  subtitle?: string
  href?: string
  children: ReactNode
}) {
  return (
    <section className="sf-section">
      <div className="sf-section-head">
        <div>
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {href && (
          <Link className="sf-more" href={href}>
            Переглянути всі <ArrowRight size={16} />
          </Link>
        )}
      </div>
      {children}
    </section>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="sf-empty">
      <CircleHelp size={22} aria-hidden="true" />
      <p>{children}</p>
    </div>
  )
}

export function Skeleton({ label }: { label: string }) {
  return (
    <div className="sf-skeleton" role="status" aria-label={label}>
      <i />
      <i />
      <i />
    </div>
  )
}

export function ProjectCard({
  item,
  saved,
  toggle,
}: {
  item: Project
  saved: boolean
  toggle: () => void
}) {
  return (
    <article className="sf-card">
      <Link href={projectUrl(item.id)} className="sf-card-link">
        <div className="sf-cover" style={{ background: item.color }}>
          <Art cover={item.cover} />
          {item.fresh && <span className="sf-cover-tag">Новинка</span>}
        </div>
        <div className="sf-card-body">
          <span>
            {item.category} · {item.studio}
          </span>
          <h3>{item.title}</h3>
          <strong>{price(item.price)}</strong>
        </div>
      </Link>
      <button
        className="sf-heart"
        type="button"
        aria-label={(saved ? 'Видалити з обраного: ' : 'Додати до обраного: ') + item.title}
        aria-pressed={saved}
        onClick={toggle}
      >
        <Heart size={17} fill={saved ? 'currentColor' : 'none'} />
      </button>
    </article>
  )
}
