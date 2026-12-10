import { Link } from '@inertiajs/react'
import { useEffect, useRef, useState, type RefObject } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Headphones,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react'
import { faq, featured, products, projects } from './data'
import { Art, Empty, projectUrl, Skeleton } from './ui'

export function Featured() {
  const items = featured.flatMap((id) => projects.find((item) => item.id === id) || [])
  const [index, setIndex] = useState(0)
  const startX = useRef<number | null>(null)
  const item = items[index]
  if (!item) return null
  const advance = (by: number) =>
    setIndex((current) => (current + by + items.length) % items.length)

  return (
    <section className="sf-featured" aria-label="Рекомендовані проєкти">
      <div
        className="sf-feature-main"
        style={{ background: item.color }}
        onTouchStart={(event) => {
          startX.current = event.touches[0].clientX
        }}
        onTouchEnd={(event) => {
          if (startX.current === null) return
          const delta = event.changedTouches[0].clientX - startX.current
          if (Math.abs(delta) > 48) advance(delta < 0 ? 1 : -1)
          startX.current = null
        }}
        onTouchCancel={() => {
          startX.current = null
        }}
      >
        <Art key={item.id} cover={item.cover} eager={index === 0} />
        <div className="sf-feature-copy" aria-live="polite">
          <div className="sf-feature-tags">
            <span>{item.fresh ? 'Новинка' : 'Рекомендовано'}</span>
            <span>{item.category}</span>
          </div>
          <h2>{item.title}</h2>
          <span className="sf-feature-studio">{item.studio}</span>
          <p>{item.description}</p>
          <Link href={projectUrl(item.id)} className="dg-button dg-primary">
            Переглянути <ArrowRight size={16} />
          </Link>
        </div>
        <div className="sf-feature-controls">
          <button onClick={() => advance(-1)} aria-label="Попередній проєкт">
            <ChevronLeft size={20} />
          </button>
          <span>
            {index + 1} / {items.length}
          </span>
          <button onClick={() => advance(1)} aria-label="Наступний проєкт">
            <ChevronRight size={20} />
          </button>
        </div>
      </div>
      <div className="sf-feature-list" aria-label="Вибрати рекомендований проєкт">
        {items.map((entry, i) => (
          <button key={entry.id} aria-pressed={index === i} onClick={() => setIndex(i)}>
            <span className="sf-thumb" style={{ background: entry.color }}>
              <Art cover={entry.cover} />
            </span>
            <span>
              <strong>{entry.title}</strong>
              <small>
                {entry.kind === 'game' ? 'Гра' : 'Застосунок'} · {entry.category}
              </small>
            </span>
            <ChevronRight size={16} />
          </button>
        ))}
      </div>
    </section>
  )
}

const entries = [
  ...projects.map((item) => ({
    title: item.title,
    detail: item.studio + ' · ' + item.category + ' · ' + item.tags.join(' '),
    href: projectUrl(item.id),
    group: item.kind === 'game' ? 'Ігри' : 'Застосунки',
  })),
  ...products.map((item) => ({
    title: item.title,
    detail: item.type + ' · ' + projects.find((project) => project.id === item.projectId)?.title,
    href: projectUrl(item.projectId) + '?product=' + item.id,
    group: 'Товари',
  })),
  ...Array.from(new Set(projects.map((item) => item.studio))).map((studio) => ({
    title: studio,
    detail: 'Проєкти розробника',
    href: '/catalog?studio=' + encodeURIComponent(studio),
    group: 'Розробники',
  })),
]
const groups = ['Ігри', 'Застосунки', 'Товари', 'Розробники']

export function SearchDialog({
  dialog,
  recent,
  remember,
}: {
  dialog: RefObject<HTMLDialogElement | null>
  recent: string[]
  remember: (query: string) => void
}) {
  const [query, setQuery] = useState('')
  const [settled, setSettled] = useState('')
  const [active, setActive] = useState(-1)
  const input = useRef<HTMLInputElement>(null)
  const results = settled
    ? entries.filter((entry) =>
        (entry.title + ' ' + entry.detail)
          .toLocaleLowerCase('uk')
          .includes(settled.toLocaleLowerCase('uk'))
      )
    : []
  const ordered = groups.flatMap((group) => results.filter((item) => item.group === group))
  const pending = query.trim() !== settled

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSettled(query.trim())
      setActive(-1)
    }, 145)
    return () => window.clearTimeout(timer)
  }, [query])

  const suggest = (item: string) => {
    setQuery(item)
    input.current?.focus()
  }

  return (
    <dialog
      ref={dialog}
      className="sf-search-dialog"
      aria-label="Пошук по Дігеймс"
      onClick={(event) => {
        if (event.target === event.currentTarget) dialog.current?.close()
      }}
    >
      <div className="sf-search-panel">
        <div className="sf-search-field">
          <Search size={21} />
          <input
            autoFocus
            ref={input}
            value={query}
            placeholder="Знайти гру, застосунок або товар..."
            aria-label="Пошуковий запит"
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (!ordered.length || pending) return
              if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault()
                const next =
                  event.key === 'ArrowDown'
                    ? (active + 1) % ordered.length
                    : active < 0
                      ? ordered.length - 1
                      : (active - 1 + ordered.length) % ordered.length
                setActive(next)
                document.getElementById('sf-result-' + next)?.scrollIntoView({ block: 'nearest' })
              } else if (event.key === 'Enter') {
                event.preventDefault()
                document.getElementById('sf-result-' + Math.max(0, active))?.click()
              }
            }}
          />
          <button
            className="sf-icon"
            onClick={() => dialog.current?.close()}
            aria-label="Закрити пошук"
          >
            <X size={21} />
          </button>
        </div>
        <div className="sf-search-results" aria-busy={pending}>
          {pending ? (
            <Skeleton label="Завантаження результатів" />
          ) : settled ? (
            ordered.length ? (
              groups.map((group) => {
                const rows = ordered.filter((item) => item.group === group)
                return (
                  rows.length > 0 && (
                    <section key={group}>
                      <h2>{group}</h2>
                      {rows.map((item) => {
                        const index = ordered.indexOf(item)
                        return (
                          <Link
                            key={item.title}
                            id={'sf-result-' + index}
                            className={active === index ? 'sf-search-active' : ''}
                            href={item.href}
                            onClick={() => {
                              remember(settled)
                              dialog.current?.close()
                            }}
                          >
                            <span>
                              <strong>{item.title}</strong>
                              <small>{item.detail}</small>
                            </span>
                            <ArrowUpRight size={16} />
                          </Link>
                        )
                      })}
                    </section>
                  )
                )
              })
            ) : (
              <Empty>Нічого не знайдено. Спробуйте іншу назву або категорію.</Empty>
            )
          ) : (
            <>
              {recent.length > 0 && (
                <section>
                  <h2>Нещодавні запити</h2>
                  <div className="sf-quick">
                    {recent.map((item) => (
                      <button key={item} onClick={() => suggest(item)}>
                        {item}
                      </button>
                    ))}
                  </div>
                </section>
              )}
              <section>
                <h2>Спробуйте знайти</h2>
                <div className="sf-quick">
                  {['Орбітальний дрейф', 'Перегони', 'Форма', 'Ліцензія'].map((item) => (
                    <button key={item} onClick={() => suggest(item)}>
                      {item}
                    </button>
                  ))}
                </div>
              </section>
            </>
          )}
        </div>
      </div>
    </dialog>
  )
}

export function Help({ topic, full = false }: { topic?: string | null; full?: boolean }) {
  const [status, setStatus] = useState('')
  const help = [
    ['Центр допомоги', 'faq', BookOpen],
    ['Проблеми з покупками', 'purchases', ShoppingBag],
    ['Керування підписками', 'subscriptions', CreditCard],
    ['Звернутися до підтримки', 'contact', Headphones],
  ] as const
  return (
    <section className="sf-help">
      <h2>Потрібна допомога?</h2>
      <p>
        Ми допоможемо розібратися з покупками, підписками, обліковим записом та роботою платформи.
      </p>
      <div className="sf-help-links">
        {help.map(([label, key, Icon]) => (
          <Link key={key} href={'/support?topic=' + key}>
            <Icon size={20} />
            {label}
            <ChevronRight size={15} />
          </Link>
        ))}
      </div>
      <div className="sf-inline">
        <Link className="dg-button dg-primary" href="/support?topic=contact">
          Створити звернення <ArrowRight size={16} />
        </Link>
        <Link className="dg-button dg-secondary" href="/support">
          Перейти до центру допомоги
        </Link>
      </div>
      {full && topic === 'contact' && (
        <form
          className="sf-support-form"
          onSubmit={(event) => {
            event.preventDefault()
            const data = new FormData(event.currentTarget)
            try {
              localStorage.setItem('digames-support-draft', String(data.get('message')))
              setStatus('Чернетку збережено.')
            } catch {
              setStatus('Не вдалося зберегти чернетку.')
            }
          }}
        >
          <label htmlFor="sf-message">Опишіть проблему</label>
          <textarea
            id="sf-message"
            name="message"
            required
            maxLength={3000}
            rows={4}
            defaultValue={(() => {
              try {
                return localStorage.getItem('digames-support-draft') || ''
              } catch {
                return ''
              }
            })()}
          />
          <p>
            Звернення можна зберегти як чернетку на цьому пристрої. Приймання звернень ще не
            підключено.
          </p>
          <button className="dg-button dg-primary" type="submit">
            Зберегти чернетку
          </button>
          {status && <p role="status">{status}</p>}
        </form>
      )}
      <div className="sf-faq">
        {faq.map(([question, answer], index) => (
          <details
            key={question}
            name="sf-help-faq"
            open={
              (full &&
                ((topic === 'purchases' && index === 1) ||
                  (topic === 'subscriptions' && index === 2))) ||
              undefined
            }
          >
            <summary>
              {question}
              <ChevronDown size={18} />
            </summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </section>
  )
}
