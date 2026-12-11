import { Button, Card, Progress, Steps } from 'antd'
import { ActionLink } from '~/console/action_link'
import { router } from '@inertiajs/react'
import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, Gamepad2, Monitor, Save } from 'lucide-react'
import { blankDraft, created, plans, projectPath, root, slugify, uid, type Draft } from './model'
import { type MockApi } from './mock_api'
import { ErrorBox, FormField, Heading, Upload } from './ui'

const steps = [
  'Тип проєкту',
  'Основна інформація',
  'Платформи',
  'Система доступу',
  'Оформлення',
  'Тариф',
  'Підтвердження',
]
const fields = [
  { key: 'name', label: 'Назва проєкту' },
  { key: 'slug', label: 'Унікальний ідентифікатор' },
  { key: 'summary', label: 'Короткий опис' },
  { key: 'description', label: 'Повний опис', type: 'textarea' },
  { key: 'category', label: 'Категорія' },
  { key: 'genres', label: 'Жанри', optional: true },
  { key: 'age', label: 'Вікова категорія', options: ['Усі', '7+', '12+', '16+', '18+'] },
  { key: 'languages', label: 'Мови' },
  { key: 'studio', label: 'Назва розробника або студії' },
  { key: 'website', label: 'Офіційний вебсайт', type: 'url', optional: true },
  { key: 'email', label: 'Контактна електронна пошта', type: 'email' },
] as const
const access = {
  Гра: [
    'Облікові записи користувачів проєкту',
    'Зовнішня система авторизації',
    'Без обов’язкової авторизації',
  ],
  Застосунок: [
    'Активація ліцензійним ключем',
    'Обліковий запис користувача',
    'Комбінована система доступу',
    'Без обов’язкової активації',
  ],
} as const

export function Wizard({
  api,
  account,
  message,
}: {
  api: MockApi
  account: string
  message: (value: string) => void
}) {
  const key = 'digames-console-draft:' + account
  const [draft, setDraft] = useState<Draft>(blankDraft)
  const [step, setStep] = useState(0)
  const [ready, setReady] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [autoSlug, setAutoSlug] = useState(true)
  const [error, setError] = useState('')
  const available =
    !!draft.slug &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(draft.slug) &&
    !api.state.projects.some((project) => project.slug === draft.slug)

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? 'null')
      if (saved) {
        setDraft({ ...blankDraft, ...saved.draft })
        setStep(Math.max(0, Math.min(6, Number(saved.step) || 0)))
        setAutoSlug(false)
      }
    } catch {
      setError('Не вдалося відновити чернетку.')
    }
    setReady(true)
  }, [key])
  useEffect(() => {
    if (!ready || !dirty) return
    try {
      localStorage.setItem(key, JSON.stringify({ draft, step }))
    } catch {
      setError('Чернетка не вміщується у сховищі браузера.')
    }
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault()
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [draft, step, dirty, ready, key])

  function change<K extends keyof Draft>(field: K, value: Draft[K]) {
    setError('')
    setDirty(true)
    setDraft((current) => ({
      ...current,
      [field]: value,
      ...(field === 'name' && autoSlug ? { slug: slugify(String(value)) } : {}),
    }))
  }
  const validInformation = () =>
    !!(
      draft.name.trim() &&
      draft.summary.trim() &&
      draft.description.trim() &&
      draft.studio.trim() &&
      draft.category.trim() &&
      draft.languages.trim() &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email)
    )
  function issue(index: number) {
    if (index === 0 && !draft.type) return 'Виберіть тип проєкту.'
    if (index === 1 && (!available || !validInformation()))
      return 'Заповніть обов’язкові поля та введіть доступний ідентифікатор.'
    if (index === 2 && (!draft.platforms.length || (draft.type === 'Гра' && !draft.gameMode)))
      return 'Вкажіть платформу й тип гри, якщо створюєте гру.'
    if (index === 3 && !draft.access) return 'Виберіть спосіб доступу.'
    return ''
  }
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify({ draft, step }))
      setDirty(false)
      message('Чернетку збережено на цьому пристрої')
    } catch {
      setError('Не вдалося зберегти чернетку. Спробуйте видалити одне із зображень.')
    }
  }
  function submit() {
    const invalid = (step === 6 ? [0, 1, 2, 3] : [step]).find((index) => issue(index))
    if (invalid !== undefined) {
      setError(issue(invalid))
      setStep(invalid)
      return
    }
    if (step < 6) {
      setStep(step + 1)
      setDirty(true)
      return
    }
    const id = uid()
    api.project({ ...draft, id, status: 'Чернетка', updated: created() })
    try {
      localStorage.removeItem(key)
    } catch {}
    setDirty(false)
    message('Проєкт створено')
    router.visit(projectPath(id))
  }

  return (
    <>
      <Heading title="Створити проєкт" subtitle="Налаштуйте гру або застосунок у сім кроків." />
      <div className="dc-wizard">
        <Card size="small">
          <Steps
            aria-label="Кроки створення"
            direction="vertical"
            size="small"
            current={step}
            onChange={(index) => {
              setError('')
              setStep(index)
            }}
            items={steps.map((title, index) => ({ title, disabled: index > step }))}
          />
        </Card>
        <form
          className="dc-panel dc-stack dc-form-card"
          onSubmit={(event) => {
            event.preventDefault()
            submit()
          }}
        >
          <div>
            <span className="dc-eyebrow">КРОК {step + 1} З 7</span>
            <h2>{steps[step]}</h2>
            <Progress
              aria-label="Прогрес"
              percent={Math.round(((step + 1) / 7) * 100)}
              showInfo={false}
            />
          </div>
          {step === 0 && (
            <div className="dc-grid dc-two">
              {(
                [
                  [
                    'Гра',
                    Gamepad2,
                    'Створіть магазин для комп’ютерної, мобільної або браузерної гри чи ігрового сервера.',
                  ],
                  [
                    'Застосунок',
                    Monitor,
                    'Публікуйте програмне забезпечення, продавайте цифрові товари, ліцензії та підписки.',
                  ],
                ] as const
              ).map(([type, Icon, description]) => (
                <button
                  className="dc-option"
                  key={type}
                  aria-pressed={draft.type === type}
                  type="button"
                  onClick={() => {
                    if (draft.type !== type) {
                      setDraft((current) => ({ ...current, type, access: '', gameMode: '' }))
                      setDirty(true)
                      setError('')
                    }
                  }}
                >
                  <span className="dc-icon-tile">
                    <Icon size={23} />
                  </span>
                  <strong>{type}</strong>
                  <p>{description}</p>
                </button>
              ))}
            </div>
          )}
          {step === 1 && (
            <>
              <div className="dc-grid dc-two">
                {fields.map((field) => (
                  <FormField
                    key={field.key}
                    field={field}
                    value={draft[field.key]}
                    change={(value) => {
                      if (field.key === 'slug') setAutoSlug(false)
                      change(field.key, value)
                    }}
                  />
                ))}
              </div>
              <p>
                URL сторінки: <code>/catalog/{draft.slug || 'назва-проєкту'}</code>
              </p>
              <small role="status">
                {!draft.slug
                  ? 'Ідентифікатор формується з назви.'
                  : available
                    ? 'Ідентифікатор доступний у макеті.'
                    : 'Ідентифікатор зайнятий або містить недопустимі символи.'}
              </small>
            </>
          )}
          {step === 2 && (
            <>
              <fieldset className="dc-choice-list">
                <legend>Платформи</legend>
                {['Windows', 'Android', 'Linux'].map((platform) => (
                  <label key={platform}>
                    <input
                      type="checkbox"
                      checked={draft.platforms.includes(platform)}
                      onChange={(event) =>
                        change(
                          'platforms',
                          event.target.checked
                            ? [...draft.platforms, platform]
                            : draft.platforms.filter((item) => item !== platform)
                        )
                      }
                    />
                    {platform}
                  </label>
                ))}
              </fieldset>
              {draft.type === 'Гра' && (
                <FormField
                  field={{
                    key: 'gameMode',
                    label: 'Тип гри',
                    options: [
                      'Одиночна гра',
                      'Багатокористувацька гра',
                      'Онлайн-гра',
                      'Ігровий сервер',
                    ],
                  }}
                  value={draft.gameMode}
                  change={(value) => change('gameMode', value)}
                />
              )}
            </>
          )}
          {step === 3 && (
            <>
              <FormField
                field={{
                  key: 'access',
                  label: 'Система доступу',
                  options: access[draft.type as keyof typeof access] ?? [],
                }}
                value={draft.access}
                change={(value) => change('access', value)}
              />
              <p>
                Облікові записи Дігеймс передбачають реєстрацію, вхід і роботу з даними користувачів
                через API проєкту. Кабінет демонструє налаштування інтеграції.
              </p>
            </>
          )}
          {step === 4 && (
            <>
              <div className="dc-grid dc-two">
                {(
                  [
                    ['icon', 'Іконка'],
                    ['cover', 'Обкладинка'],
                    ['banner', 'Банер'],
                    ['screenshots', 'Скріншоти'],
                  ] as const
                ).map(([field, label]) => (
                  <Upload
                    key={field}
                    label={label}
                    value={draft[field]}
                    multiple={field === 'screenshots'}
                    change={(value) => change(field, value)}
                  />
                ))}
              </div>
              <FormField
                field={{ key: 'trailer', label: 'URL трейлера', type: 'url', optional: true }}
                value={draft.trailer}
                change={(value) => change('trailer', value)}
              />
            </>
          )}
          {step === 5 && (
            <>
              <p>Тариф діє для конкретного магазину. У макеті списань немає.</p>
              <div className="dc-grid dc-two">
                {plans.map((plan) => (
                  <button
                    type="button"
                    className="dc-option"
                    key={plan.name}
                    aria-pressed={draft.plan === plan.name}
                    onClick={() => change('plan', plan.name)}
                  >
                    <strong>{plan.name}</strong>
                    <b>{plan.price} грн / місяць</b>
                    <ul>
                      {plan.features.map((feature) => (
                        <li key={feature}>{feature}</li>
                      ))}
                    </ul>
                  </button>
                ))}
              </div>
            </>
          )}
          {step === 6 && (
            <dl className="dc-summary">
              {[
                ['Тип', draft.type],
                ...fields.map(({ label, key: field }) => [label, draft[field]]),
                ['Платформи', draft.platforms.join(', ')],
                ['Тип гри', draft.gameMode],
                ['Доступ', draft.access],
                ['Тариф', draft.plan],
                [
                  'Зображення',
                  String(
                    draft.icon.length +
                      draft.cover.length +
                      draft.banner.length +
                      draft.screenshots.length
                  ),
                ],
                ['Трейлер', draft.trailer],
              ]
                .filter(([, value]) => value)
                .map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
            </dl>
          )}
          {error && <ErrorBox>{error}</ErrorBox>}
          <div className="dc-wizard-actions">
            {step ? (
              <Button
                htmlType="button"

                onClick={() => {
                  setStep(step - 1)
                  setError('')
                }}
              >
                <ArrowLeft size={16} /> Назад
              </Button>
            ) : (
              <ActionLink href={root + '/projects'}>Скасувати</ActionLink>
            )}
            <Button htmlType="button" onClick={save}>
              <Save size={16} /> Зберегти чернетку
            </Button>
            <Button type="primary" htmlType="submit">
              {step === 6 ? 'Створити проєкт' : 'Далі'}
              <ArrowRight size={16} />
            </Button>
          </div>
        </form>
      </div>
    </>
  )
}
