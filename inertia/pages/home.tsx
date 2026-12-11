import { Head, Link, usePage } from '@inertiajs/react'
import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowUp,
  ArrowUpRight,
  Bell,
  Boxes,
  Car,
  Code2,
  Compass,
  Gamepad2,
  Globe,
  GraduationCap,
  Grid2X2,
  Headphones,
  Heart,
  House,
  Library,
  LogOut,
  Monitor,
  Palette,
  Search,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Swords,
  Tag,
  UserRound,
  Users,
  Wrench,
  X,
  Zap,
} from 'lucide-react'
import { categories, collections, news, products, projects, type Project } from '~/storefront/data'
import {
  Art,
  Brand,
  date,
  Empty,
  price,
  ProjectCard,
  Section,
  Skeleton,
  useLocalList,
} from '~/storefront/ui'
import { Featured, Help, SearchDialog } from '~/storefront/interactive'
import {
  AppCards,
  CollectionCards,
  findOffers,
  findProject,
  NewsCards,
  ProductCards,
  SubscriptionCards,
} from '~/storefront/catalog'
import '../css/developers.css'
import '../css/storefront.css'

const nav = [
  ['Головна', '/'],
  ['Ігри', '/games'],
  ['Застосунки', '/apps'],
  ['Акції', '/sales'],
  ['Новини', '/news'],
]
const account = [
  ['Мій профіль', '/profile'],
  ['Моя бібліотека', '/library'],
  ['Мої покупки', '/purchases'],
  ['Мої підписки', '/subscriptions'],
  ['Налаштування', '/profile?tab=settings'],
  ['Кабінет розробника', '/developers/console'],
]
const quick = [
  ['Усі проєкти', '/catalog', Grid2X2],
  ['Ігри', '/games', Gamepad2],
  ['Застосунки', '/apps', Monitor],
  ['Безкоштовні', '/catalog?filter=free', Zap],
  ['Новинки', '/catalog?filter=new', Sparkles],
  ['Зі знижками', '/sales', Tag],
] as const
const topicIcons = [
  Swords,
  Compass,
  SlidersHorizontal,
  Boxes,
  ShieldCheck,
  Car,
  Users,
  Sparkles,
  Zap,
  Wrench,
  GraduationCap,
  Palette,
  Code2,
  Monitor,
]
const newsTypes = ['Усі', 'Оновлення', 'Анонси', 'Події', 'Акції', 'Новини платформи']
const description =
  'Знаходьте ігри й застосунки, відкривайте цифрові товари, підписки та новини від розробників.'
const benefits = [
  [
    'Захищена оплата',
    'Оплата через підключені платіжні системи після запуску продажів.',
    ShieldCheck,
  ],
  ['Автоматична видача', 'Доступ до відповідних цифрових товарів після підтвердження оплати.', Zap],
  ['Єдина бібліотека', 'Місце для придбаних товарів, ліцензій та підписок.', Library],
  ['Підтримка користувачів', 'Відповіді на запитання про покупки та обліковий запис.', Headphones],
] as const

export default function Home() {
  const { url, props } = usePage()
  const [path, rawQuery] = url.split('?', 2)
  const params = new URLSearchParams(rawQuery)
  const user = props.user
  const isHome = path === '/'
  const [favorites, setFavorites, favoritesReady] = useLocalList('digames-favorites')
  const [history, setHistory, historyReady] = useLocalList('digames-history')
  const [recent, setRecent] = useLocalList('digames-searches')
  const [cart, setCart, cartReady] = useLocalList('digames-cart')
  const [message, setMessage] = useState('')
  const [newFilter, setNewFilter] = useState('all')
  const [newsFilter, setNewsFilter] = useState('Усі')
  const [now, setNow] = useState(Date.now)
  const search = useRef<HTMLDialogElement>(null)
  const info = useRef<HTMLDialogElement>(null)
  const [notice, setNotice] = useState('')
  const selected = path.startsWith('/catalog/') ? findProject(path.split('/')[2]) : undefined
  const collection = collections.find((item) => item.id === params.get('collection'))
  const post = news.find((item) => item.id === params.get('post'))
  const offers = findOffers(now)
  const hasOffers = offers.length > 0

  useEffect(() => {
    document.documentElement.lang = 'uk'
    function shortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        if (!search.current?.open) search.current?.showModal()
      }
    }
    window.addEventListener('keydown', shortcut)
    return () => {
      document.documentElement.lang = 'en'
      window.removeEventListener('keydown', shortcut)
    }
  }, [])

  useEffect(() => {
    if (historyReady && selected)
      setHistory((current) =>
        [selected.id, ...current.filter((id) => id !== selected.id)].slice(0, 12)
      )
  }, [historyReady, selected, setHistory])

  useEffect(() => {
    if (!message) return
    const timer = window.setTimeout(() => setMessage(''), 2700)
    return () => window.clearTimeout(timer)
  }, [message])

  useEffect(() => {
    if (!hasOffers) return
    const timer = window.setInterval(() => setNow(Date.now()), 15_000)
    return () => window.clearInterval(timer)
  }, [hasOffers])

  const openSearch = () => {
    if (!search.current?.open) search.current?.showModal()
  }
  const notify = (label: string) => {
    setNotice(label)
    info.current?.showModal()
  }
  const favorite = (item: Project) => {
    const exists = favorites.includes(item.id)
    setFavorites((current) =>
      exists ? current.filter((id) => id !== item.id) : Array.from(new Set([...current, item.id]))
    )
    setMessage(exists ? 'Видалено з обраного' : 'Додано до обраного')
  }
  const addToCart = (id: string) => {
    setCart((current) => Array.from(new Set([...current, id])))
    setMessage('Додано до демо-кошика')
  }
  const cards = (items: Project[]) =>
    items.length ? (
      <div className="sf-project-grid">
        {items.map((item) => (
          <ProjectCard
            key={item.id}
            item={item}
            saved={favorites.includes(item.id)}
            toggle={() => favorite(item)}
          />
        ))}
      </div>
    ) : (
      <Empty>Проєктів за цими фільтрами немає.</Empty>
    )
  const promos = <ProductCards items={offers} mode="offer" now={now} />
  const viewed = history.flatMap((id) => findProject(id) || []).slice(0, 4)
  const quickLinks = (
    <div className="sf-quick">
      {quick.map(([label, href, Icon]) => (
        <Link href={href} key={href} aria-current={url === href ? 'page' : undefined}>
          <Icon size={15} />
          {label}
        </Link>
      ))}
    </div>
  )

  function mainPage() {
    return (
      <>
        <section className="sf-hero">
          <div className="dg-wrap">
            <span className="dg-badge">
              <Sparkles size={14} /> Відкривайте нові можливості
            </span>
            <h1>
              Світ ігор та застосунків.
              <br />
              <em>Ближче, ніж будь-коли.</em>
            </h1>
            <p>
              Відкривайте нові ігри, знаходьте корисні застосунки, купуйте цифрові товари та
              отримуйте доступ до унікальних можливостей улюблених проєктів.
            </p>
            <button className="sf-hero-search" onClick={openSearch}>
              <Search size={21} />
              <span>Знайти гру, застосунок або товар...</span>
              <kbd>Ctrl + K</kbd>
            </button>
            {quickLinks}
          </div>
        </section>
        <div className="dg-wrap sf-content">
          <div className="sf-feature-label">
            <h2>Рекомендовані проєкти</h2>
            <span>Демонстраційна вітрина</span>
          </div>
          <Featured />
          <Section
            title="Популярні ігри"
            subtitle="Проєкти, які зараз обирають користувачі Дігеймс."
            href="/games"
          >
            {cards(projects.filter((item) => item.kind === 'game'))}
          </Section>
          <Section
            title="Вигідні пропозиції"
            subtitle="Більше можливостей за меншою ціною."
            href="/sales"
          >
            {promos}
          </Section>
          <Section
            title="Вибір редакції"
            subtitle="Добірки, які допоможуть знайти щось особливе."
            href="/collections"
          >
            <CollectionCards />
          </Section>
          <Section
            title="Корисні застосунки"
            subtitle="Інструменти для роботи, творчості та повсякденного життя."
            href="/apps"
          >
            <AppCards />
          </Section>
          <Section title="Знайдіть щось для себе" href="/catalog">
            <div className="sf-categories">
              {categories.map((category, index) => {
                const Icon = topicIcons[index]
                return (
                  <Link key={category} href={'/catalog?category=' + encodeURIComponent(category)}>
                    <Icon size={19} />
                    {category}
                  </Link>
                )
              })}
            </div>
          </Section>
          <Section
            title="Популярні товари"
            subtitle="Розширюйте можливості улюблених ігор та застосунків."
          >
            <ProductCards items={products} cart={cart} change={addToCart} now={now} />
          </Section>
          <Section title="Більше можливостей із підписками">
            <SubscriptionCards />
          </Section>
          <Section title="Щойно на Дігеймс" href="/catalog?filter=new">
            <div className="sf-quick sf-filters" role="group" aria-label="Тип нових проєктів">
              {[
                ['all', 'Усі'],
                ['game', 'Ігри'],
                ['app', 'Застосунки'],
              ].map(([value, label]) => (
                <button
                  type="button"
                  key={value}
                  aria-pressed={newFilter === value}
                  onClick={() => setNewFilter(value)}
                >
                  {label}
                </button>
              ))}
            </div>
            {cards(
              projects.filter(
                (item) => item.fresh && (newFilter === 'all' || item.kind === newFilter)
              )
            )}
          </Section>
          <Section
            title="Будьте в курсі"
            subtitle="Останні новини, оновлення та події від розробників."
            href="/news"
          >
            <NewsCards />
          </Section>
          {user && viewed.length > 0 && (
            <Section
              title="Продовжуйте відкривати нове"
              subtitle="Нещодавно переглянуті проєкти на цьому пристрої."
            >
              {cards(viewed)}
            </Section>
          )}
          <section className="sf-benefits" aria-label="Можливості платформи">
            {benefits.map(([label, text, Icon]) => (
              <article key={label}>
                <Icon size={22} />
                <h3>{label}</h3>
                <p>{text}</p>
              </article>
            ))}
          </section>
          <Help />
          <section className="sf-developer">
            <div>
              <h2>Створюєте ігри або застосунки?</h2>
              <p>
                Відкрийте власний магазин на Дігеймс, продавайте цифрові товари та підписки й
                автоматизуйте роботу свого проєкту.
              </p>
            </div>
            <Link className="dg-button dg-primary" href="/developers">
              Дігеймс для розробників <ArrowUpRight size={17} />
            </Link>
          </section>
        </div>
      </>
    )
  }

  function browsePage() {
    if (path === '/support') return <Help full topic={params.get('topic')} />
    if (selected) {
      const product = products.find(
        (item) => item.id === params.get('product') && item.projectId === selected.id
      )
      return (
        <>
          <div className="sf-detail">
            <div className="sf-cover" style={{ background: selected.color }}>
              <Art cover={selected.cover} eager />
            </div>
            <div className="sf-detail-copy">
              <span>
                {selected.category} · {selected.studio}
              </span>
              <h1>{selected.title}</h1>
              <p>{selected.description}</p>
              <strong>{price(selected.price)}</strong>
              <button
                type="button"
                className="dg-button dg-secondary"
                onClick={() => favorite(selected)}
                aria-pressed={favorites.includes(selected.id)}
              >
                <Heart size={17} />
                {favorites.includes(selected.id) ? 'В обраному' : 'Додати до обраного'}
              </button>
            </div>
          </div>
          <Section title={product ? 'Вибраний товар' : 'Товари проєкту'}>
            <ProductCards
              items={
                product ? [product] : products.filter((item) => item.projectId === selected.id)
              }
              cart={cart}
              change={addToCart}
              now={now}
            />
          </Section>
        </>
      )
    }
    if (path === '/news')
      return post ? (
        <Section
          title={post.title}
          subtitle={post.source + ' · ' + date.format(new Date(post.date))}
        >
          <article className="sf-news-detail">
            <div className="sf-cover">
              <Art cover={post.cover} eager />
            </div>
            <p>{post.text}</p>
            <Link className="sf-more" href="/news">
              <ArrowLeft size={16} /> Усі новини
            </Link>
          </article>
        </Section>
      ) : (
        <Section title="Будьте в курсі">
          <div className="sf-quick sf-filters" role="group" aria-label="Категорії новин">
            {newsTypes.map((item) => (
              <button
                key={item}
                aria-pressed={newsFilter === item}
                onClick={() => setNewsFilter(item)}
              >
                {item}
              </button>
            ))}
          </div>
          <NewsCards
            items={news.filter((item) => newsFilter === 'Усі' || item.category === newsFilter)}
          />
        </Section>
      )
    if (path === '/collections')
      return (
        <Section title={collection?.title ?? 'Вибір редакції'} subtitle={collection?.description}>
          {collection ? (
            cards(projects.filter((item) => collection.ids.includes(item.id)))
          ) : (
            <CollectionCards />
          )}
        </Section>
      )
    if (path === '/sales') return <Section title="Вигідні пропозиції">{promos}</Section>
    if (path === '/favorites')
      return (
        <Section title="Обране">
          {!favoritesReady ? (
            <Skeleton label="Завантаження обраного" />
          ) : favorites.length ? (
            cards(projects.filter((item) => favorites.includes(item.id)))
          ) : (
            <Empty>
              Тут будуть збережені проєкти. <Link href="/catalog">До каталогу</Link>
            </Empty>
          )}
        </Section>
      )
    if (path === '/cart')
      return (
        <Section title="Кошик" subtitle="Демонстраційний кошик. Оплата не підключена.">
          {!cartReady ? (
            <Skeleton label="Завантаження кошика" />
          ) : cart.length ? (
            <ProductCards
              items={products.filter((item) => cart.includes(item.id))}
              mode="cart"
              now={now}
              change={(id) => {
                setCart((current) => current.filter((item) => item !== id))
                setMessage('Видалено з кошика')
              }}
            />
          ) : (
            <Empty>
              Кошик порожній. <Link href="/catalog">До каталогу</Link>
            </Empty>
          )}
        </Section>
      )
    if (path === '/subscriptions')
      return (
        <Section
          title="Підписки"
          subtitle="Оформлення підписок стане доступним після запуску продажів."
        >
          <SubscriptionCards plan={params.get('plan')} />
        </Section>
      )
    if (['/library', '/profile', '/purchases'].includes(path)) {
      const title = account.find((item) => item[1] === path)?.[0] || 'Обліковий запис'
      return (
        <Section title={params.get('tab') === 'settings' ? 'Налаштування профілю' : title}>
          {user ? (
            <Empty>
              {path === '/profile'
                ? user.fullName || user.email
                : 'Дані з’являться після запуску продажів.'}
            </Empty>
          ) : (
            <Empty>
              Увійдіть, щоб переглянути цей розділ. <Link href="/login">Увійти</Link>
            </Empty>
          )}
        </Section>
      )
    }
    if (path.startsWith('/catalog/'))
      return (
        <Section title="Проєкт не знайдено">
          <Empty>
            <Link href="/catalog">Повернутися до каталогу</Link>
          </Empty>
        </Section>
      )
    const kind = path === '/games' ? 'game' : path === '/apps' ? 'app' : undefined
    const category = params.get('category')
    const studio = params.get('studio')
    const filter = params.get('filter')
    const items = projects.filter(
      (item) =>
        (!kind || item.kind === kind) &&
        (!category || item.category === category || item.tags.includes(category)) &&
        (!studio || item.studio === studio) &&
        (filter !== 'free' || item.price === 0) &&
        (filter !== 'new' || item.fresh)
    )
    return (
      <Section
        title={
          category ||
          studio ||
          (kind === 'game' ? 'Ігри' : kind === 'app' ? 'Застосунки' : 'Каталог')
        }
      >
        <div className="sf-filters">{quickLinks}</div>
        {cards(items)}
      </Section>
    )
  }

  return (
    <div className="dg-page sf-page" lang="uk" id="top">
      <Head
        title={
          isHome ? 'Дігеймс · Ігри, застосунки та цифрові товари' : selected?.title || 'Дігеймс'
        }
      >
        <meta head-key="description" name="description" content={description} />
        <meta head-key="og:title" property="og:title" content="Дігеймс · Ігри та застосунки" />
        <meta head-key="og:description" property="og:description" content={description} />
        <meta head-key="og:type" property="og:type" content="website" />
        <meta head-key="og:locale" property="og:locale" content="uk_UA" />
        <meta head-key="og:image" property="og:image" content="/covers/cover-1.jpg" />
      </Head>
      <a className="dg-skip" href="#sf-main">
        До основного вмісту
      </a>
      <header className="dg-header sf-header">
        <div className="dg-wrap sf-header-inner">
          <Brand />
          <nav className="sf-desktop-nav" aria-label="Основна навігація">
            {nav.map(([label, href]) => (
              <Link key={href} href={href} aria-current={path === href ? 'page' : undefined}>
                {label}
              </Link>
            ))}
          </nav>
          <div className="sf-header-actions">
            <button className="sf-icon" aria-label="Відкрити пошук" onClick={openSearch}>
              <Search size={20} />
            </button>
            <Link className="sf-icon sf-desktop" href="/favorites" aria-label="Обране">
              <Heart size={20} />
            </Link>
            <button
              className="sf-icon sf-desktop"
              aria-label="Сповіщення, 0 нових"
              onClick={() => notify('Сповіщення')}
            >
              <Bell size={20} />
              <span className="sf-counter">0</span>
            </button>
            <Link className="sf-icon sf-desktop" href="/cart" aria-label={'Кошик: ' + cart.length}>
              <ShoppingBag size={20} />
              <span className="sf-counter">{cart.length}</span>
            </Link>
            {user ? (
              <details className="sf-account" key={url}>
                <summary
                  aria-label="Меню профілю"
                  onKeyDown={(event) => {
                    if (event.key === 'Escape')
                      event.currentTarget.parentElement?.removeAttribute('open')
                  }}
                >
                  {(user.fullName || user.email || 'ДГ').slice(0, 2).toLocaleUpperCase('uk')}
                </summary>
                <div>
                  {account.map(([label, href]) => (
                    <Link href={href} key={href}>
                      {label}
                    </Link>
                  ))}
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
      </header>
      <main id="sf-main">
        {isHome ? (
          mainPage()
        ) : (
          <div className="dg-wrap sf-inner">
            <Link className="sf-more" href="/">
              <ArrowLeft size={16} /> Головна
            </Link>
            {browsePage()}
          </div>
        )}
      </main>
      <footer className="dg-footer sf-footer">
        <div className="dg-wrap">
          <div className="sf-footer-grid">
            <div>
              <Brand />
              <p>Дігеймс — цифрова платформа для ігор, застосунків та їхніх можливостей.</p>
            </div>
            <nav aria-label="Платформа">
              <h2>Платформа</h2>
              {nav.map(([label, href]) => (
                <Link key={href} href={href}>
                  {label}
                </Link>
              ))}
            </nav>
            <nav aria-label="Користувачам">
              <h2>Користувачам</h2>
              {[
                ...account.slice(1, 4),
                ['Обране', '/favorites'],
                ['Центр допомоги', '/support'],
                ['Кошик', '/cart'],
              ].map(([label, href]) => (
                <Link key={href} href={href}>
                  {label}
                </Link>
              ))}
            </nav>
            <nav aria-label="Розробникам">
              <h2>Розробникам</h2>
              <Link href="/developers">Дігеймс Developers</Link>
              <Link href="/developers/console">Кабінет розробника</Link>
              <a href="/developers#pricing">Тарифи</a>
              <a href="/developers#sdk">SDK та документація</a>
            </nav>
            <nav aria-label="Інформація">
              <h2>Інформація</h2>
              <Link href="/developers">Про платформу</Link>
              <Link href="/support">Технічна підтримка</Link>
              {['Умови використання', 'Політика конфіденційності', 'Правила платформи'].map(
                (label) => (
                  <button key={label} type="button" onClick={() => notify(label)}>
                    {label}
                  </button>
                )
              )}
            </nav>
          </div>
          <div className="dg-footer-bottom">
            <small>© 2026 Дігеймс. Усі права захищено.</small>
            <label>
              <Globe size={16} />
              <select aria-label="Мова">
                <option value="uk">Українська</option>
              </select>
            </label>
            <a href="#top">
              Нагору <ArrowUp size={15} />
            </a>
          </div>
        </div>
      </footer>
      <nav className="dg-bottom-nav sf-bottom" aria-label="Мобільна навігація">
        <Link href="/" aria-current={isHome ? 'page' : undefined}>
          <House size={20} />
          Головна
        </Link>
        <Link
          href="/catalog"
          aria-current={
            path.startsWith('/catalog') || path === '/games' || path === '/apps'
              ? 'page'
              : undefined
          }
        >
          <Grid2X2 size={20} />
          Каталог
        </Link>
        <button onClick={openSearch}>
          <Search size={20} />
          Пошук
        </button>
        <Link href="/library" aria-current={path === '/library' ? 'page' : undefined}>
          <Library size={20} />
          Бібліотека
        </Link>
        <Link
          href={user ? '/profile' : '/login'}
          aria-current={path === '/profile' ? 'page' : undefined}
        >
          <UserRound size={20} />
          Профіль
        </Link>
      </nav>
      <SearchDialog
        dialog={search}
        recent={recent}
        remember={(query) =>
          setRecent((current) => [query, ...current.filter((item) => item !== query)].slice(0, 5))
        }
      />
      <dialog ref={info} className="dg-dialog sf-notice-dialog" aria-labelledby="sf-notice-title">
        <form method="dialog">
          <button aria-label="Закрити">
            <X size={19} />
          </button>
        </form>
        <h2 id="sf-notice-title">{notice}</h2>
        <p>
          {notice === 'Сповіщення' ? 'Нових сповіщень немає.' : 'Цей документ ще не опубліковано.'}
        </p>
      </dialog>
      <div role="status" className={message ? 'sf-toast sf-toast-visible' : 'sf-toast'}>
        {message}
      </div>
    </div>
  )
}
