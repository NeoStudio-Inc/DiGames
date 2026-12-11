import { Link } from '@adonisjs/inertia/react'
import { Head, useForm, usePage, usePoll } from '@inertiajs/react'
import {
  BookOpen,
  CircleAlert,
  CircleCheck,
  KeyRound,
  MessageCircle,
  Plus,
  Settings,
  UserRound,
  Wallet,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import FlashToasts from '~/components/flash_toasts'
import { graphiteColors, graphiteStyle } from '~/components/graphite_theme'
import { hryvnia } from '~/console/model'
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
type BalanceTransaction = {
  id: number
  type: 'topup' | 'purchase' | 'refund'
  amountUah: number
  balanceAfter: number
  description: string
  projectSlug: string | null
  createdAt: string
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
  | { view: 'balance'; balanceUah: number; transactions: BalanceTransaction[] }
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
  { view: 'balance', href: '/balance', label: 'Баланс та історія', Icon: Wallet },
  { view: 'library', href: '/library', label: 'Бібліотека', Icon: BookOpen },
  { view: 'messages', href: '/messages', label: 'Повідомлення', Icon: MessageCircle },
] as const

const topUpPresets = [100, 250, 500, 1000] as const

function Avatar({ profile }: { profile: Profile }) {
  return (
    <span className="sf-profile-avatar">
      {profile.avatar ? <img src={profile.avatar} alt="" /> : <UserRound size={32} aria-hidden />}
    </span>
  )
}

function BalanceView({ balanceUah, transactions }: Extract<Props, { view: 'balance' }>) {
  const dialog = useRef<HTMLDialogElement>(null)
  const form = useForm({ amountUah: '250' })
  const parsedAmount = Math.max(0, Math.trunc(Number(form.data.amountUah) || 0))

  function openModal() {
    form.clearErrors()
    dialog.current?.showModal()
  }

  function closeModal() {
    if (!form.processing) dialog.current?.close()
  }

  return (
    <>
      <section className="sf-personal-panel sf-balance-card">
        <div>
          <p className="sf-balance-label">Поточний баланс акаунта</p>
          <p className="sf-balance-amount">{hryvnia(balanceUah)}</p>
        </div>
        <button className="dg-button dg-primary" type="button" onClick={openModal}>
          <Plus size={16} aria-hidden /> Поповнити баланс
        </button>
      </section>

      <dialog ref={dialog} className="sf-modal" aria-labelledby="balance-topup-title">
        <div className="sf-modal-head">
          <h2 id="balance-topup-title">Поповнення балансу</h2>
          <button
            className="sf-report-trigger"
            type="button"
            aria-label="Закрити"
            onClick={closeModal}
          >
            <X size={18} />
          </button>
        </div>
        <form
          className="sf-modal-body"
          onSubmit={(event) => {
            event.preventDefault()
            form.transform((values) => ({ amountUah: Number(values.amountUah) }))
            form.post('/balance/topup', {
              preserveScroll: true,
              onSuccess: () => {
                closeModal()
                form.reset()
              },
            })
          }}
        >
          <p className="sf-modal-note">
            Демо-режим: реальне списання з картки не виконується — введена сума миттєво
            зараховується на баланс акаунта.
          </p>
          <div className="sf-balance-presets">
            {topUpPresets.map((preset) => (
              <button
                key={preset}
                type="button"
                className="dg-button sf-preset-btn"
                data-active={form.data.amountUah === String(preset)}
                onClick={() => form.setData('amountUah', String(preset))}
              >
                +{preset} грн
              </button>
            ))}
          </div>
          <label className="sf-field-label">
            Сума поповнення (грн)
            <input
              className="sf-field-control"
              type="number"
              required
              min={1}
              max={100000}
              step={1}
              value={form.data.amountUah}
              onChange={(event) => form.setData('amountUah', event.target.value)}
            />
          </label>
          {parsedAmount > 0 && (
            <dl className="sf-purchase-breakdown">
              <div>
                <dt>Поточний баланс</dt>
                <dd>{hryvnia(balanceUah)}</dd>
              </div>
              <div className="sf-purchase-total">
                <dt>Баланс після поповнення</dt>
                <dd className="sf-text-positive">{hryvnia(balanceUah + parsedAmount)}</dd>
              </div>
            </dl>
          )}
          {form.errors.amountUah && (
            <div className="sf-alert" data-kind="error" role="alert">
              <CircleAlert size={16} aria-hidden />
              <span>{form.errors.amountUah}</span>
            </div>
          )}
          <div className="sf-modal-actions">
            <button
              className="dg-button dg-primary"
              type="submit"
              disabled={form.processing || parsedAmount < 1}
            >
              {form.processing
                ? 'Зарахування…'
                : `Оплатити ${parsedAmount > 0 ? hryvnia(parsedAmount) : ''}`}
            </button>
            <button
              className="dg-button sf-modal-cancel"
              type="button"
              disabled={form.processing}
              onClick={closeModal}
            >
              Скасувати
            </button>
          </div>
        </form>
      </dialog>

      <section className="sf-personal-panel">
        <h2>Історія операцій</h2>
        {transactions.length ? (
          <ul className="sf-library-list sf-tx-list">
            {transactions.map((tx) => (
              <li key={tx.id}>
                <div className="sf-message-meta">
                  <div>
                    <strong>
                      {tx.projectSlug ? (
                        <Link href={'/catalog/' + tx.projectSlug}>{tx.description}</Link>
                      ) : (
                        tx.description
                      )}
                    </strong>
                    <div>
                      <small>{date.format(new Date(tx.createdAt))}</small>
                    </div>
                  </div>
                  <div className="sf-tx-right">
                    <strong className="sf-tx-amount" data-positive={tx.amountUah >= 0}>
                      {tx.amountUah >= 0 ? '+' : ''}
                      {hryvnia(tx.amountUah)}
                    </strong>
                    <small>Залишок: {hryvnia(tx.balanceAfter)}</small>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="sf-muted-note">Операцій за балансом поки немає.</p>
        )}
      </section>
    </>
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
          <p className="sf-muted-note">
            Ім’я видно поруч із відгуками. Електронна пошта доступна лише у ваших налаштуваннях та
            службових інтерфейсах із відповідними правами.
          </p>
        </fieldset>
        {Object.values(form.errors).map((error, index) => (
          <p key={index} role="alert" className="sf-error-inline">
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
    <>
      {own && (
        <section className="sf-personal-panel">
          <div className="sf-panel-head">
            <h2>
              <KeyRound size={18} aria-hidden /> Активація продукту за ключем
            </h2>
            <Link className="dg-button" href="/license-revocations">
              Рішення щодо ліцензій та апеляції
            </Link>
          </div>
          <form
            className="sf-key-form"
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
            <input
              required
              autoComplete="off"
              maxLength={40}
              aria-label="Ключ активації"
              placeholder="DG-XXXXX-XXXXX-XXXXX-XXXXX"
              value={activation.data.key}
              onChange={(event) => activation.setData('key', event.target.value)}
            />
            <button className="dg-button dg-primary" disabled={activation.processing}>
              Активувати продукт
            </button>
          </form>
          {activation.errors.key && (
            <p role="alert" className="sf-error-inline">
              {activation.errors.key}
            </p>
          )}
        </section>
      )}

      <section className="sf-personal-panel">
        <div className="sf-panel-head">
          <h2>{own ? `Мої продукти (${filtered.length})` : 'Бібліотека гравця'}</h2>
          {own && (
            <label className="sf-checkbox-chip">
              <input
                type="checkbox"
                checked={hidden}
                onChange={(event) => setHidden(event.target.checked)}
              />
              Приховані продукти
            </label>
          )}
        </div>
        {own && (
          <div className="sf-library-filters">
            <label>
              Пошук
              <input
                type="search"
                placeholder="Назва гри або застосунку…"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>
            <label>
              Тип
              <select value={kind} onChange={(event) => setKind(event.target.value)}>
                <option value="">Усі продукти</option>
                <option value="game">Ігри</option>
                <option value="app">Застосунки</option>
              </select>
            </label>
            <label>
              Сортування
              <select value={order} onChange={(event) => setOrder(event.target.value)}>
                <option value="">Останні додані</option>
                <option value="name">За назвою</option>
              </select>
            </label>
          </div>
        )}
        {filtered.length ? (
          <ul className="sf-library-list">
            {filtered.map((entry) => (
              <li key={entry.id} className="sf-library-item">
                <div className="sf-library-title">
                  {entry.slug ? (
                    <Link href={'/catalog/' + entry.slug}>
                      <strong>{entry.name}</strong>
                    </Link>
                  ) : (
                    <span>
                      <strong>{entry.name}</strong> · Недоступний у вітрині
                    </span>
                  )}
                  {own && (
                    <span className="sf-status-pill" data-status={entry.status}>
                      Ліцензія: {statuses[entry.status] ?? entry.status}
                    </span>
                  )}
                </div>
                {own && (
                  <div className="sf-personal-tabs">
                    {entry.slug && (
                      <Link className="dg-button" href={'/catalog/' + entry.slug}>
                        Відкрити
                      </Link>
                    )}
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
          <p className="sf-muted-note">
            {hidden ? 'Прихованих продуктів немає.' : 'Придбаних проєктів поки немає.'}
          </p>
        )}
      </section>
    </>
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
        {!threads.length && <p className="sf-muted-note">Діалогів поки немає.</p>}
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
            {!messages.length && <p className="sf-muted-note">У цьому діалозі ще немає повідомлень.</p>}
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
              <p className="sf-muted-note">
                Надсилання в цьому діалозі зараз недоступне.{' '}
                <Link href="/profile">Налаштування повідомлень</Link>
              </p>
            )}
          </>
        ) : (
          <p className="sf-muted-note">
            Оберіть діалог або відкрийте публічний профіль гравця, щоб написати йому.
          </p>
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
  useEffect(() => {
    document.documentElement.lang = 'uk'
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  }, [dark])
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
      <FlashToasts />
      <header className="dg-header">
        <div className="dg-wrap sf-personal-header">
          <Brand />
          <div className="sf-personal-tabs">
            {shared.user && (
              <Link className="sf-balance-chip" href="/balance">
                <Wallet size={15} aria-hidden />
                {hryvnia(Number(shared.user.balanceUah ?? 0))}
              </Link>
            )}
            <Link className="dg-button" href="/catalog">
              До каталогу
            </Link>
          </div>
        </div>
      </header>
      <main className="dg-wrap sf-personal-main">
        {shared.user && (
          <nav className="sf-personal-nav" aria-label="Особистий кабінет">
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
          <div className="sf-alert" data-kind="error" role="alert">
            <CircleAlert size={18} aria-hidden />
            <span>{flash.error}</span>
          </div>
        )}
        {flash.success && (
          <div className="sf-alert" data-kind="success" role="status">
            <CircleCheck size={18} aria-hidden />
            <span>{flash.success}</span>
          </div>
        )}
        {props.view === 'settings' && (
          <>
            <div className="sf-personal-tabs">
              <Link className="dg-button" href={'/users/' + props.profile.id}>
                Переглянути публічний профіль
              </Link>
              <Link className="dg-button" href="/profile/connections">
                Підключені застосунки DGames ID
              </Link>
            </div>
            <ProfileSettings {...props} />
          </>
        )}
        {props.view === 'balance' && <BalanceView {...props} />}
        {props.view === 'library' && <Library entries={props.library} own />}
        {props.view === 'messages' && <Messages key={props.peer?.id} {...props} />}
        {props.view === 'public' && (
          <>
            <section className="sf-personal-panel sf-public-profile">
              <Avatar profile={props.profile} />
              <div className="sf-personal-form">
                {props.profile.bio && <p>{props.profile.bio}</p>}
                <div className="sf-personal-tabs">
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
              </div>
            </section>
            {props.library && <Library entries={props.library} />}
          </>
        )}
      </main>
    </div>
  )
}
