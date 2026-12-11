import { Head, Link } from '@inertiajs/react'
import { useEffect, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  Box,
  Check,
  ChevronDown,
  Code2,
  Download,
  CreditCard,
  Globe,
  House,
  Info,
  KeyRound,
  Layers3,
  Menu,
  Newspaper,
  Package,
  Server,
  ShoppingBag,
  Tag,
  Terminal,
  UserRound,
  Users,
  X,
  Zap,
} from 'lucide-react'
import '../css/developers.css'

const navigation = [
  ['Можливості', '#features'],
  ['Як це працює', '#process'],
  ['Тарифи', '#pricing'],
  ['SDK', '#sdk'],
]

const featureList = [
  {
    title: 'Цифрові товари',
    copy: 'Створюйте товари, встановлюйте ціни та керуйте каталогом вашої гри або застосунку.',
    icon: Package,
  },
  {
    title: 'Підписки',
    copy: 'Пропонуйте преміальні можливості, тимчасовий доступ та різні рівні підписок.',
    icon: CreditCard,
  },
  {
    title: 'Автоматична видача',
    copy: 'Автоматично надавайте покупцям придбані товари після підтвердження оплати.',
    icon: Zap,
  },
  {
    title: 'Ліцензування',
    copy: 'Створюйте ліцензійні ключі, керуйте активаціями та контролюйте доступ до ігор і застосунків.',
    icon: KeyRound,
  },
  {
    title: 'Аналітика',
    copy: 'Відстежуйте продажі, дохід, активність покупців та ефективність товарів.',
    icon: BarChart3,
  },
  {
    title: 'Новини та оновлення',
    copy: 'Інформуйте користувачів про нові версії, оновлення та важливі події.',
    icon: Newspaper,
  },
  {
    title: 'Акції та промокоди',
    copy: 'Створюйте спеціальні пропозиції, знижки та персональні промокоди.',
    icon: Tag,
  },
  {
    title: 'API та інтеграції',
    copy: 'Інтегруйте платформу у вашу гру, застосунок або серверну інфраструктуру.',
    icon: Code2,
  },
]

const steps = [
  ['Створіть проєкт', 'Додайте свою гру або застосунок та налаштуйте персональний магазин.'],
  ['Додайте товари', 'Створіть цифрові товари, підписки та визначте їхню вартість.'],
  ['Підключіть оплату', 'Налаштуйте доступну платіжну інтеграцію для приймання платежів.'],
  [
    'Почніть продавати',
    'Отримуйте замовлення, автоматизуйте видачу товарів та аналізуйте результати.',
  ],
]

const comparison = [
  ['Цифрові товари', 'До 5', 'Необмежено'],
  ['Підписки', '1', 'Необмежено'],
  ['Новини', 'До 2', 'Необмежено'],
  ['Ліцензування ігор та застосунків', '—', 'Так'],
  ['Повна аналітика', '—', 'Так'],
  ['Розміщення на головній сторінці', '—', 'Так'],
  ['Акції', '—', 'Так'],
  ['Промокоди', '—', 'Так'],
  ['Доступ до експериментальних функцій', '—', 'Так'],
]

const audiences = [
  {
    title: 'Незалежні розробники',
    copy: 'Запустіть власний магазин і почніть продавати цифрові товари з першого релізу.',
    icon: UserRound,
  },
  {
    title: 'Ігрові студії',
    copy: 'Керуйте каталогами, оновленнями та підписками для кількох ігор.',
    icon: Users,
  },
  {
    title: 'Власники ігрових серверів',
    copy: 'Продавайте доступ і бонуси та автоматизуйте їх видачу після оплати.',
    icon: Server,
  },
  {
    title: 'Розробники програмного забезпечення',
    copy: 'Керуйте ключами й доступом до мобільних, настільних та вебзастосунків.',
    icon: Terminal,
  },
]

const questions = [
  [
    'Що таке Дігеймс?',
    'Дігеймс — платформа для створення магазинів, продажу цифрових товарів і підписок та керування ліцензіями.',
  ],
  [
    'Чи можна використовувати платформу для застосунків, а не лише ігор?',
    'Так. Вона підходить для мобільних, настільних і вебзастосунків.',
  ],
  [
    'Чи можу я створити декілька магазинів?',
    'Так. Створіть окремий магазин для кожної гри або застосунку в одному обліковому записі.',
  ],
  [
    'Чи потрібно оплачувати тариф для кожного магазину окремо?',
    'Так. Тариф обирається окремо для кожного магазину. Можна поєднувати безкоштовні та преміальні магазини.',
  ],
  [
    'Як працює автоматична видача товарів?',
    'Після підтвердження оплати платформа запускає видачу товару покупцеві.',
  ],
  [
    'Чим відрізняються Безкоштовний та Преміальний тарифи?',
    'Безкоштовний включає до 5 товарів, 1 підписку та до 2 новин. Преміальний знімає ці обмеження й додає ліцензування, повну аналітику та інші можливості з таблиці тарифів.',
  ],
  [
    'Чи можна інтегрувати платформу через API?',
    'У майбутній інтеграції передбачено REST API та вебхуки. Для підключення передбачено SDK для PHP та Node.js.',
  ],
  [
    'Як працює ліцензування програмного забезпечення?',
    'Для продукту створюються ліцензійні ключі. Застосунок може перевіряти їх, а розробник — керувати активаціями та доступом.',
  ],
]

const sdkPackages = [
  {
    name: 'PHP',
    distribution: 'Composer',
    downloadUrl: import.meta.env.VITE_PHP_SDK_DOWNLOAD_URL,
    docsUrl: import.meta.env.VITE_PHP_SDK_DOCS_URL,
  },
  {
    name: 'Node.js',
    distribution: 'npm',
    downloadUrl: import.meta.env.VITE_NODE_SDK_DOWNLOAD_URL,
    docsUrl: import.meta.env.VITE_NODE_SDK_DOCS_URL,
  },
]

const unpublished: Record<string, string> = {
  'Каталог': 'Публічний каталог магазинів ще не опубліковано.',
  'Статус системи': 'Публічну сторінку стану сервісів ще не опубліковано.',
  'Підтримка':
    'Канал підтримки ще не опубліковано. Відповіді на поширені запитання доступні на цій сторінці.',
  'Умови використання': 'Умови використання ще не опубліковано.',
  'Політика конфіденційності': 'Політику конфіденційності ще не опубліковано.',
}

function Brand() {
  return (
    <Link href="/" className="dg-brand">
      <span className="dg-mark">
        <Layers3 size={19} aria-hidden="true" />
      </span>{' '}
      Дігеймс
    </Link>
  )
}

function FeaturePreview({ index }: { index: number }) {
  switch (index) {
    case 0:
      return (
        <div className="dg-preview dg-product">
          <span>
            <Box size={20} />
          </span>
          <div>
            <strong>Набір Explorer</strong>
            <small>Цифровий товар</small>
          </div>
          <b>249 грн</b>
        </div>
      )
    case 1:
      return (
        <div className="dg-preview dg-product">
          <span>
            <CreditCard size={20} />
          </span>
          <div>
            <strong>Orbit Plus</strong>
            <small>Щомісячна підписка</small>
          </div>
          <b>Активна</b>
        </div>
      )
    case 2:
      return (
        <div className="dg-preview dg-flow">
          <span>Оплата</span>
          <ArrowRight size={15} />
          <span>
            <Check size={14} /> Товар видано
          </span>
        </div>
      )
    case 3:
      return (
        <div className="dg-preview dg-key">
          <KeyRound size={16} />
          <code>DEMO-7F2A-42BX</code>
          <Check size={16} />
        </div>
      )
    case 4:
      return (
        <div className="dg-preview dg-bars" aria-hidden="true">
          {[34, 49, 44, 65, 55, 75, 67, 94, 85, 100].map((height, i) => (
            <i key={i} style={{ height: height + '%' }} />
          ))}
        </div>
      )
    case 5:
      return (
        <div className="dg-preview dg-product">
          <span>
            <Newspaper size={20} />
          </span>
          <div>
            <strong>Оновлення 2.4</strong>
            <small>Опубліковано</small>
          </div>
        </div>
      )
    case 6:
      return (
        <div className="dg-preview dg-key">
          <Tag size={16} />
          <code>LAUNCH20</code>
          <b>−20%</b>
        </div>
      )
    default:
      return (
        <div className="dg-preview dg-key">
          <Terminal size={16} />
          <code>SDK для PHP та Node.js</code>
        </div>
      )
  }
}

export default function Developers() {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuToggle = useRef<HTMLButtonElement>(null)
  const [dialog, setDialog] = useState('')
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    document.documentElement.lang = 'uk'
    return () => {
      document.documentElement.lang = 'en'
    }
  }, [])

  function showAvailability(title: string) {
    setDialog(title)
    dialogRef.current?.showModal()
  }

  return (
    <div className="dg-page" id="top" lang="uk">
      <Head title="Дігеймс для розробників">
        <meta
          head-key="description"
          name="description"
          content="Створюйте магазини для ігор та застосунків, продавайте цифрові товари й підписки та автоматизуйте видачу покупок з Дігеймс."
        />
        <meta head-key="og:title" property="og:title" content="Дігеймс для розробників" />
        <meta
          head-key="og:description"
          property="og:description"
          content="Магазини, підписки та ліцензії для ігор і застосунків."
        />
        <meta head-key="og:type" property="og:type" content="website" />
        <meta head-key="og:locale" property="og:locale" content="uk_UA" />
      </Head>
      <a href="#main-content" className="dg-skip">
        До основного вмісту
      </a>
      <header
        className="dg-header"
        onKeyDown={(event) => {
          if (menuOpen && event.key === 'Escape') {
            setMenuOpen(false)
            menuToggle.current?.focus()
          }
        }}
      >
        <div className="dg-wrap dg-header-inner">
          <div className="dg-brand-group">
            <Brand />
            <span>Developers</span>
          </div>
          <nav className="dg-desktop-nav" aria-label="Розділи сторінки">
            {navigation.map(([label, href]) => (
              <a key={href} href={href}>
                {label}
              </a>
            ))}
          </nav>
          <div className="dg-header-actions">
            <Link href="/login">Увійти</Link>
            <Link className="dg-button dg-primary" href="/signup">
              Почати безкоштовно <ArrowUpRight size={15} />
            </Link>
          </div>
          <button
            className="dg-menu-button"
            type="button"
            ref={menuToggle}
            aria-label={menuOpen ? 'Закрити меню' : 'Відкрити меню'}
            aria-expanded={menuOpen}
            aria-controls="dg-mobile-menu"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X /> : <Menu />}
          </button>
        </div>
        <nav
          id="dg-mobile-menu"
          className="dg-mobile-menu dg-wrap"
          aria-label="Мобільне меню"
          hidden={!menuOpen}
        >
          {navigation.map(([label, href]) => (
            <a key={href} href={href} onClick={() => setMenuOpen(false)}>
              {label}
            </a>
          ))}
          <Link href="/login">Увійти</Link>
          <Link className="dg-button dg-primary" href="/signup">
            Почати безкоштовно
          </Link>
        </nav>
      </header>
      <main id="main-content">
        <section className="dg-hero" aria-labelledby="dg-hero-title">
          <div className="dg-wrap">
            <div className="dg-hero-copy">
              <span className="dg-badge">
                <i /> Платформа нового покоління для розробників
              </span>
              <h1 id="dg-hero-title">
                Ви створюєте.
                <br />
                <em>Ми допомагаємо продавати.</em>
              </h1>
              <p>
                Створюйте власні магазини для ігор та застосунків, продавайте цифрові товари й
                підписки, автоматизуйте видачу покупок та керуйте своїм проєктом в одному місці.
              </p>
              <div className="dg-actions">
                <Link className="dg-button dg-primary" href="/signup">
                  Створити магазин <ArrowRight size={18} />
                </Link>
                <a className="dg-button dg-secondary" href="#features">
                  Переглянути можливості <ArrowDown size={16} />
                </a>
              </div>
              <div className="dg-hero-note">
                {['Безкоштовний старт', 'Без складних налаштувань', 'Для ігор та застосунків'].map(
                  (note) => (
                    <span key={note}>
                      <Check size={14} />
                      {note}
                    </span>
                  )
                )}
              </div>
            </div>
          </div>
        </section>

        <section id="features" className="dg-section dg-wrap">
          <div className="dg-section-heading">
            <span className="dg-kicker">МОЖЛИВОСТІ</span>
            <h2>Усе необхідне для розвитку вашого проєкту</h2>
            <p>Від першого продажу до масштабування — усі інструменти в одній платформі.</p>
          </div>
          <div className="dg-bento">
            {featureList.map(({ title, copy, icon: Icon }, index) => (
              <article key={title} className={'dg-feature dg-feature-' + index}>
                <span className="dg-tile-icon">
                  <Icon size={21} />
                </span>
                <h3>{title}</h3>
                <p>{copy}</p>
                <FeaturePreview index={index} />
              </article>
            ))}
          </div>
        </section>

        <section id="process" className="dg-section dg-tinted">
          <div className="dg-wrap">
            <div className="dg-section-heading">
              <span className="dg-kicker">ЯК ЦЕ ПРАЦЮЄ</span>
              <h2>Від ідеї до першого продажу</h2>
            </div>
            <ol className="dg-steps">
              {steps.map(([title, copy], index) => (
                <li key={title}>
                  <span>0{index + 1}</span>
                  <h3>{title}</h3>
                  <p>{copy}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="sdk" className="dg-section dg-wrap">
          <div className="dg-section-heading">
            <h2>SDK для PHP та Node.js</h2>
            <p>Підключайте Дігеймс до свого застосунку або ігрового сервера.</p>
          </div>
          <div className="dg-sdk-grid">
            {sdkPackages.map(({ name, distribution, downloadUrl, docsUrl }) => (
              <article className="dg-sdk-card" key={name}>
                <div className="dg-sdk-title">
                  <span className="dg-tile-icon">
                    <Package size={21} aria-hidden="true" />
                  </span>
                  <div>
                    <h3>{name}</h3>
                    <span>{distribution}</span>
                  </div>
                </div>
                <div className="dg-sdk-actions">
                  {[
                    {
                      label: 'Завантажити SDK',
                      url: downloadUrl,
                      Icon: Download,
                      style: 'dg-primary',
                    },
                    {
                      label: 'Документація SDK',
                      url: docsUrl,
                      Icon: BookOpen,
                      style: 'dg-secondary',
                    },
                  ].map(({ label, url, Icon, style }) => {
                    const className = 'dg-button ' + style
                    const text = (
                      <>
                        <Icon size={16} aria-hidden="true" />
                        {label}
                      </>
                    )

                    return url ? (
                      <a
                        key={label}
                        className={className}
                        href={url}
                        aria-label={label + ' для ' + name}
                      >
                        {text}
                      </a>
                    ) : (
                      <button key={label} type="button" className={className} disabled>
                        {text}
                      </button>
                    )
                  })}
                </div>
                {(!downloadUrl || !docsUrl) && (
                  <p className="dg-sdk-status">
                    {!downloadUrl && !docsUrl
                      ? 'Пакет і документація ще недоступні.'
                      : !downloadUrl
                        ? 'Пакет ще недоступний.'
                        : 'Документація ще недоступна.'}
                  </p>
                )}
              </article>
            ))}
          </div>
        </section>

        <section id="pricing" className="dg-section dg-tinted">
          <div className="dg-wrap">
            <div className="dg-section-heading">
              <span className="dg-kicker">ТАРИФИ</span>
              <h2>
                Почніть безкоштовно.
                <br />
                Масштабуйтеся без обмежень.
              </h2>
              <p>Оберіть тариф, який відповідає потребам вашого проєкту.</p>
            </div>
            <div className="dg-pricing-inner">
              <div className="dg-notice">
                <Info size={21} />
                <p>
                  <strong>
                    Тариф застосовується до окремого магазину, а не до облікового запису.
                  </strong>{' '}
                  Ви можете створити декілька магазинів для різних ігор та застосунків і обрати
                  індивідуальний тариф для кожного з них.
                </p>
              </div>
              <div className="dg-plans">
                {[false, true].map((premium) => (
                  <article
                    key={String(premium)}
                    className={premium ? 'dg-plan dg-premium' : 'dg-plan'}
                  >
                    <div className="dg-plan-title">
                      <h3>{premium ? 'Преміальний' : 'Безкоштовний'}</h3>
                      {premium && <span>Рекомендовано</span>}
                    </div>
                    <div className="dg-price">
                      <strong>{premium ? '119' : '0'}</strong> грн / місяць
                    </div>
                    <p>
                      {premium
                        ? 'Для активних проєктів, які прагнуть більшого.'
                        : 'Для нових проєктів та незалежних розробників.'}
                    </p>
                    <ul className="dg-check-list">
                      {(premium
                        ? [
                            'Необмежена кількість товарів',
                            'Необмежена кількість підписок',
                            'Необмежена кількість новин',
                            ...comparison.slice(3).map(([label]) => label),
                          ]
                        : ['До 5 товарів', '1 підписка', 'До 2 новин']
                      ).map((item) => (
                        <li key={item}>
                          <Check size={16} />
                          {item}
                        </li>
                      ))}
                    </ul>
                    <Link
                      href={premium ? '/signup?plan=premium' : '/signup'}
                      className={'dg-button ' + (premium ? 'dg-primary' : 'dg-secondary')}
                    >
                      {premium ? 'Обрати Преміальний' : 'Почати безкоштовно'}{' '}
                      <ArrowRight size={16} />
                    </Link>
                  </article>
                ))}
              </div>
              <table className="dg-table">
                <caption>Порівняння тарифів</caption>
                <thead>
                  <tr>
                    <th scope="col">Можливість</th>
                    <th scope="col">Безкоштовний</th>
                    <th scope="col">Преміальний</th>
                  </tr>
                </thead>
                <tbody>
                  {comparison.map(([label, free, paid]) => (
                    <tr key={label}>
                      <th scope="row">{label}</th>
                      <td>{free}</td>
                      <td>{paid === 'Так' ? <Check size={17} aria-label="Так" /> : paid}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section id="audience" className="dg-section dg-wrap">
          <div className="dg-section-heading">
            <span className="dg-kicker">ДЛЯ КОГО</span>
            <h2>Для кого створено Дігеймс</h2>
          </div>
          <div className="dg-audiences">
            {audiences.map(({ title, copy, icon: Icon }) => (
              <article key={title}>
                <span className="dg-tile-icon">
                  <Icon size={21} />
                </span>
                <h3>{title}</h3>
                <p>{copy}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="faq" className="dg-section dg-tinted">
          <div className="dg-wrap dg-faq">
            <div className="dg-section-heading">
              <span className="dg-kicker">FAQ</span>
              <h2>Поширені запитання</h2>
            </div>
            <div>
              {questions.map(([question, answer]) => (
                <details key={question} name="digames-faq">
                  <summary>
                    {question}
                    <ChevronDown size={19} />
                  </summary>
                  <p>{answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="dg-cta">
          <div className="dg-wrap">
            <h2>Ваш наступний великий проєкт починається тут.</h2>
            <p>Зосередьтеся на розробці. Продажі, підписки та автоматизацію залиште Дігеймс.</p>
            <div className="dg-actions">
              <Link className="dg-button dg-primary" href="/signup">
                Створити магазин <ArrowRight size={17} />
              </Link>
              <a className="dg-button dg-secondary" href="#sdk">
                Переглянути SDK <ArrowUpRight size={17} />
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="dg-footer">
        <div className="dg-wrap">
          <div className="dg-footer-grid">
            <div>
              <Brand />
              <p>Цифрові магазини для ігор і застосунків.</p>
            </div>
            <nav aria-label="Платформа">
              <h2>Платформа</h2>
              <Link href="/">Головна</Link>
              <button onClick={() => showAvailability('Каталог')}>Каталог</button>
              <a href="#top">Для розробників</a>
              <a href="#pricing">Тарифи</a>
            </nav>
            <nav aria-label="Розробникам">
              <h2>Розробникам</h2>
              <Link href="/developers/console">Кабінет розробника</Link>
              <a href="#sdk">SDK для PHP та Node.js</a>
              <button onClick={() => showAvailability('Статус системи')}>Статус системи</button>
            </nav>
            <nav aria-label="Інформація">
              <h2>Інформація</h2>
              <a href="#features">Про платформу</a>
              {['Підтримка', 'Умови використання', 'Політика конфіденційності'].map((label) => (
                <button key={label} onClick={() => showAvailability(label)}>
                  {label}
                </button>
              ))}
            </nav>
          </div>
          <div className="dg-footer-bottom">
            <small>© 2026 Дігеймс. Усі права захищено.</small>
            <label>
              <Globe size={16} />
              <select aria-label="Мова сторінки" defaultValue="uk">
                <option value="uk">Українська</option>
              </select>
            </label>
          </div>
        </div>
      </footer>

      <nav className="dg-bottom-nav" aria-label="Основна мобільна навігація">
        <Link href="/">
          <House size={19} />
          Головна
        </Link>
        <button onClick={() => showAvailability('Каталог')}>
          <ShoppingBag size={19} />
          Каталог
        </button>
        <a href="#top" aria-current="page">
          <Code2 size={19} />
          Розробникам
        </a>
        <Link href="/developers/console">
          <UserRound size={19} />
          Кабінет
        </Link>
      </nav>

      <dialog ref={dialogRef} className="dg-dialog" aria-labelledby="dg-dialog-title">
        <form method="dialog">
          <button aria-label="Закрити">
            <X size={19} />
          </button>
        </form>
        <h2 id="dg-dialog-title">{dialog}</h2>
        <p>{unpublished[dialog]}</p>
        {dialog === 'Підтримка' && (
          <a
            className="dg-button dg-secondary"
            href="#faq"
            onClick={() => dialogRef.current?.close()}
          >
            Перейти до FAQ
          </a>
        )}
      </dialog>
    </div>
  )
}
