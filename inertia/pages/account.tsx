import { Link } from '@adonisjs/inertia/react'
import { Head, useForm, usePage, usePoll } from '@inertiajs/react'
import { BookOpen, MessageCircle, Settings, UserRound } from 'lucide-react'
import { useState } from 'react'
import { graphiteColors, graphiteStyle } from '~/components/graphite_theme'
import { Brand } from '~/storefront/ui'
import { ReportAction } from '~/storefront/report_action'
import '../css/developers.css'
import '../css/storefront.css'
import '../css/account.css'

type Profile = { id: number; name: string; bio: string; avatar: string | null }
type Privacy = { publicProfile: boolean; publicLibrary: boolean; allowMessages: boolean }
type LibraryEntry = {
  id: number
  name: string
  slug: string | null
  kind: 'game' | 'app' | null
  hidden: boolean
  status: string
}
type Message = { id: number; own: boolean; body: string | null; createdAt: string }
type Peer = { id: number; name: string }
type Props =
  | {
      view: 'public'
      profile: Profile
      library: LibraryEntry[] | null
      canMessage: boolean
      own: boolean
    }
  | { view: 'settings'; profile: Profile; privacy: Privacy; email: string }
  | { view: 'library'; library: LibraryEntry[] }
  | {
      view: 'messages'
      threads: Peer[]
      peer: (Peer & { publicProfile: boolean }) | null
      messages: Message[]
      before: number | null
      canSend: boolean
    }

const date = new Intl.DateTimeFormat('uk-UA', { dateStyle: 'short', timeStyle: 'short' })
const tabs = [
  { view: 'settings', href: '/profile', label: 'Налаштування профілю', Icon: Settings },
  { view: 'library', href: '/library', label: 'Бібліотека', Icon: BookOpen },
  { view: 'messages', href: '/messages', label: 'Повідомлення', Icon: MessageCircle },
] as const

function Avatar({ profile }: { profile: Profile }) {
  return (
    <span className="sf-profile-avatar">
      {profile.avatar ? <img src={profile.avatar} alt="" /> : <UserRound size={32} aria-hidden />}
    </span>
  )
}

function ProfileSettings({ profile, privacy, email }: Extract<Props, { view: 'settings' }>) {
  const form = useForm({ fullName: profile.name, bio: profile.bio, ...privacy })
  const avatar = useForm<{ avatar: File | null }>({ avatar: null })
  return (
    <>
      <section className="sf-personal-panel">
        <h2>Аватар</h2>
        <form
          className="sf-avatar-form"
          onSubmit={(event) => {
            event.preventDefault()
            avatar.post('/profile/avatar', {
              forceFormData: true,
              preserveScroll: true,
              onSuccess: () => avatar.reset(),
            })
          }}
        >
          <Avatar profile={profile} />
          <label>
            Зображення до 512 КБ
            <input
              key={profile.avatar ?? 'avatar'}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) => avatar.setData('avatar', event.target.files?.[0] ?? null)}
            />
          </label>
          <button
            className="dg-button dg-primary"
            disabled={!avatar.data.avatar || avatar.processing}
          >
            Завантажити
          </button>
          {profile.avatar && (
            <button
              className="dg-button"
              type="button"
              disabled={avatar.processing}
              onClick={() => avatar.delete('/profile/avatar', { preserveScroll: true })}
            >
              Прибрати аватар
            </button>
          )}
        </form>
      </section>
      <form
        className="sf-personal-panel sf-personal-form"
        onSubmit={(event) => {
          event.preventDefault()
          form.patch('/profile', { preserveScroll: true })
        }}
      >
        <h2>Особисті дані</h2>
        <label>
          Ім’я{' '}
          <input
            required
            maxLength={80}
            value={form.data.fullName}
            onChange={(event) => form.setData('fullName', event.target.value)}
          />
        </label>
        <label>
          Електронна пошта <input value={email} readOnly />
        </label>
        <label>
          Про себе{' '}
          <textarea
            maxLength={500}
            rows={3}
            value={form.data.bio}
            onChange={(event) => form.setData('bio', event.target.value)}
          />
        </label>
        <fieldset>
          <legend>Конфіденційність</legend>
          <label>
            <input
              type="checkbox"
              checked={form.data.publicProfile}
              onChange={(event) => form.setData('publicProfile', event.target.checked)}
            />{' '}
            Показувати публічний профіль
          </label>
          <label>
            <input
              type="checkbox"
              checked={form.data.publicLibrary}
              disabled={!form.data.publicProfile}
              onChange={(event) => form.setData('publicLibrary', event.target.checked)}
            />{' '}
            Показувати бібліотеку в публічному профілі
          </label>
          <label>
            <input
              type="checkbox"
              checked={form.data.allowMessages}
              onChange={(event) => form.setData('allowMessages', event.target.checked)}
            />{' '}
            Дозволити особисті повідомлення
          </label>
          <p>
            Ім’я видно поруч із відгуками. Електронна пошта доступна лише у ваших налаштуваннях та
            службових інтерфейсах із відповідними правами.
          </p>
        </fieldset>
        {Object.values(form.errors).map((error, index) => (
          <p key={index} role="alert">
            {error}
          </p>
        ))}
        <button className="dg-button dg-primary" disabled={form.processing}>
          Зберегти зміни
        </button>
      </form>
    </>
  )
}

function Library({ entries, own = false }: { entries: LibraryEntry[]; own?: boolean }) {
  const activation = useForm({ key: '' })
  const [search, setSearch] = useState('')
  const [kind, setKind] = useState('')
  const [order, setOrder] = useState('')
  const [hidden, setHidden] = useState(false)
  const filtered = entries.filter(
    (entry) =>
      entry.hidden === hidden &&
      (!kind || kind === entry.kind) &&
      entry.name.toLocaleLowerCase('uk').includes(search.trim().toLocaleLowerCase('uk'))
  )
  if (order === 'name') filtered.sort((left, right) => left.name.localeCompare(right.name, 'uk'))
  const statuses: Record<string, string> = {
    active: 'Активна',
    expired: 'Прострочена',
    revoked: 'Відкликана',
    suspended: 'Призупинена',
  }
  return (
    <section className="sf-personal-panel">
      <h2>Бібліотека</h2>
      {own && <Link href="/license-revocations">Рішення щодо ліцензій та апеляції</Link>}
      {own && (
        <form
          className="sf-personal-form"
          onSubmit={(event) => {
            event.preventDefault()
            activation.post('/library/activate', {
              preserveScroll: true,
              onSuccess: (page) => {
                if (page.flash.success) activation.reset()
              },
            })
          }}
        >
          <label>
            Ключ активації{' '}
            <input
              required
              autoComplete="off"
              maxLength={40}
              value={activation.data.key}
              onChange={(event) => activation.setData('key', event.target.value)}
            />
          </label>
          {activation.errors.key && <p role="alert">{activation.errors.key}</p>}
          <button className="dg-button dg-primary" disabled={activation.processing}>
            Активувати продукт
          </button>
        </form>
      )}
      {own && (
        <div className="sf-personal-form">
          <label>
            Пошук{' '}
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
          <label>
            Тип{' '}
            <select value={kind} onChange={(event) => setKind(event.target.value)}>
              <option value="">Усі продукти</option>
              <option value="game">Ігри</option>
              <option value="app">Застосунки</option>
            </select>
          </label>
          <label>
            Сортування{' '}
            <select value={order} onChange={(event) => setOrder(event.target.value)}>
              <option value="">Останні додані</option>
              <option value="name">За назвою</option>
            </select>
          </label>
          <label>
            <span>
              <input
                type="checkbox"
                checked={hidden}
                onChange={(event) => setHidden(event.target.checked)}
              />{' '}
              Приховані продукти
            </span>
          </label>
        </div>
      )}
      {filtered.length ? (
        <ul className="sf-library-list">
          {filtered.map((entry) => (
            <li key={entry.id}>
              {entry.slug ? (
                <Link href={'/catalog/' + entry.slug}>{entry.name}</Link>
              ) : (
                <span>{entry.name} · Недоступний у вітрині</span>
              )}
              {own && (
                <div className="sf-message-meta">
                  <small>Ліцензія · {statuses[entry.status]}</small>
                  <Link
                    className="dg-button"
                    method="patch"
                    as="button"
                    href={`/library/${entry.id}`}
                    data={{ hidden: !entry.hidden }}
                    preserveScroll
                  >
                    {entry.hidden ? 'Відновити' : 'Приховати'}
                  </Link>
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p>Придбаних проєктів поки немає.</p>
      )}
    </section>
  )
}

function Messages({
  threads,
  peer,
  messages,
  before,
  canSend,
}: Extract<Props, { view: 'messages' }>) {
  usePoll(12000, { only: ['account'] })
  const form = useForm({ body: '' })
  return (
    <div className="sf-message-layout">
      <aside className="sf-personal-panel">
        <h2>Діалоги</h2>
        <nav aria-label="Діалоги" className="sf-thread-list">
          {threads.map((thread) => (
            <Link
              key={thread.id}
              href={'/messages/' + thread.id}
              aria-current={thread.id === peer?.id ? 'page' : undefined}
            >
              {thread.name}
            </Link>
          ))}
        </nav>
        {!threads.length && <p>Діалогів поки немає.</p>}
      </aside>
      <section className="sf-personal-panel sf-personal-form">
        {peer ? (
          <>
            <h2>
              {peer.publicProfile ? <Link href={'/users/' + peer.id}>{peer.name}</Link> : peer.name}
            </h2>
            {before && (
              <Link href={`/messages/${peer.id}?before=${before}`}>Старіші повідомлення</Link>
            )}
            <ol className="sf-message-list">
              {messages.map((message) => (
                <li key={message.id} data-own={message.own}>
                  <div className="sf-message-meta">
                    <small>
                      {message.own ? 'Ви' : peer.name} · {date.format(new Date(message.createdAt))}
                    </small>
                    {!message.own && message.body !== null && (
                      <ReportAction kind="message" id={message.id} />
                    )}
                  </div>
                  <p>{message.body ?? 'Повідомлення видалено модератором.'}</p>
                </li>
              ))}
            </ol>
            {!messages.length && <p>У цьому діалозі ще немає повідомлень.</p>}
            {canSend ? (
              <form
                className="sf-personal-form"
                onSubmit={(event) => {
                  event.preventDefault()
                  form.post('/messages/' + peer.id, {
                    preserveScroll: true,
                    onSuccess: (page) => {
                      if (!page.flash.error) form.reset()
                    },
                  })
                }}
              >
                <label>
                  Повідомлення{' '}
                  <textarea
                    required
                    rows={3}
                    maxLength={2000}
                    value={form.data.body}
                    onChange={(event) => form.setData('body', event.target.value)}
                  />
                </label>
                {form.errors.body && <p role="alert">{form.errors.body}</p>}
                <button
                  className="dg-button dg-primary"
                  disabled={form.processing || !form.data.body.trim()}
                >
                  Надіслати
                </button>
              </form>
            ) : (
              <p>
                Надсилання в цьому діалозі зараз недоступне.{' '}
                <Link href="/profile">Налаштування повідомлень</Link>
              </p>
            )}
          </>
        ) : (
          <p>Оберіть діалог або відкрийте публічний профіль гравця, щоб написати йому.</p>
        )}
      </section>
    </div>
  )
}

export default function Account({ account: props }: { account: Props }) {
  const { props: shared, flash } = usePage()
  const [dark] = useState(
    () => typeof window === 'undefined' || localStorage.getItem('digames-console-theme') !== 'light'
  )
  const title =
    props.view === 'public'
      ? props.profile.name
      : tabs.find((tab) => tab.view === props.view)!.label
  return (
    <div
      className="dg-page sf-page sf-graphite sf-personal"
      data-theme={dark ? 'dark' : 'light'}
      style={graphiteStyle(graphiteColors(dark))}
      lang="uk"
    >
      <Head title={title + ' · Дігеймс'} />
      <header className="dg-header">
        <div className="dg-wrap sf-personal-header">
          <Brand />
          <Link href="/catalog">До каталогу</Link>
        </div>
      </header>
      <main className="dg-wrap sf-personal-main">
        {shared.user && (
          <nav className="sf-personal-tabs" aria-label="Особистий кабінет">
            {tabs.map(({ view, href, label, Icon }) => (
              <Link key={view} href={href} aria-current={view === props.view ? 'page' : undefined}>
                <Icon size={16} aria-hidden />
                {label}
              </Link>
            ))}
          </nav>
        )}
        <h1>{title}</h1>
        {flash.error && (
          <p className="sf-personal-panel" role="alert">
            {flash.error}
          </p>
        )}
        {flash.success && (
          <p className="sf-personal-panel" role="status">
            {flash.success}
          </p>
        )}
        {props.view === 'settings' && (
          <>
            <Link className="dg-button" href={'/users/' + props.profile.id}>
              Переглянути профіль
            </Link>
            <Link className="dg-button" href="/profile/connections">
              Підключені застосунки DGames ID
            </Link>
            <ProfileSettings {...props} />
          </>
        )}
        {props.view === 'library' && <Library entries={props.library} own />}
        {props.view === 'messages' && <Messages key={props.peer?.id} {...props} />}
        {props.view === 'public' && (
          <>
            <section className="sf-personal-panel sf-public-profile">
              <Avatar profile={props.profile} />
              <div>
                {props.profile.bio && <p>{props.profile.bio}</p>}
                {props.canMessage && (
                  <Link className="dg-button dg-primary" href={'/messages/' + props.profile.id}>
                    Написати
                  </Link>
                )}
                {props.own && (
                  <Link className="dg-button" href="/profile">
                    Редагувати профіль
                  </Link>
                )}
              </div>
            </section>
            {props.library && <Library entries={props.library} />}
          </>
        )}
      </main>
    </div>
  )
}
