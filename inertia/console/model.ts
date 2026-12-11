export const root = '/developers/console'
export const projectPath = (id: string, section = '') =>
  root + '/projects/' + id + (section ? '/' + section : '')
export const statuses = [
  'Чернетка',
  'На модерації',
  'Опубліковано',
  'Приховано',
  'Відхилено',
  'Призупинено',
]
export const roles = [
  'Власник',
  'Адміністратор',
  'Розробник',
  'Менеджер магазину',
  'Аналітик',
  'Співробітник підтримки',
]
export const environments = ['Test', 'Production'] as const
export type Environment = (typeof environments)[number]
export const plans = [
  { name: 'Безкоштовний', price: 0, features: ['До 5 товарів', '1 підписка', 'До 2 новин'] },
  {
    name: 'Преміальний',
    price: 119,
    features: [
      'Необмежені товари, підписки й новини',
      'Ліцензування ігор та застосунків',
      'Повна аналітика',
      'Розміщення на головній сторінці',
      'Акції та промокоди',
      'Експериментальні функції',
    ],
  },
] as const

export const globalNav = [
  ['', 'Огляд', 'overview'],
  ['projects', 'Мої проєкти', 'projects'],
  ['orders', 'Замовлення', 'orders'],
  ['notifications', 'Сповіщення', 'bell'],
  ['team', 'Команда', 'team'],
  ['billing', 'Платежі та тарифи', 'payments'],
  ['docs', 'Документація', 'docs'],
  ['support', 'Технічна підтримка', 'support'],
  ['settings', 'Налаштування', 'settings'],
] as const

export const projectNav = [
  [
    'Управління',
    'overview',
    [
      ['', 'Огляд', 'overview'],
      ['store', 'Інформація про проєкт', 'projects'],
      ['media', 'Медіа', 'media'],
      ['reviews', 'Відгуки', 'reviews'],
      ['publication', 'Публікація', 'publish'],
      ['versions', 'Версії та оновлення', 'versions'],
      ['dgames-id', 'DGames ID', 'shield'],
      ['license-keys', 'Ліцензійні ключі', 'key'],
    ],
  ],
  [
    'Магазин',
    'orders',
    [
      ['products', 'Цифрові товари', 'products'],
      ['subscriptions', 'Підписки', 'payments'],
      ['orders', 'Замовлення', 'orders'],
      ['sales', 'Акції', 'tag'],
      ['coupons', 'Промокоди', 'tag'],
      ['news', 'Новини', 'docs'],
    ],
  ],
  [
    'Користувачі',
    'team',
    [
      ['users', 'Користувачі проєкту', 'team'],
      ['licenses', 'Ліцензії', 'key'],
      ['devices', 'Активовані пристрої', 'devices'],
      ['moderation', 'Скарги та блокування', 'shield'],
    ],
  ],
  [
    'Backend',
    'code',
    [
      ['backend', 'Огляд Backend', 'code'],
      ['auth', 'Автентифікація', 'shield'],
      ['database', 'База даних', 'database'],
      ['api', 'Методи API', 'code'],
      ['functions', 'Серверні функції', 'code'],
      ['webhooks', 'Webhooks', 'webhook'],
      ['keys', 'API-ключі', 'key'],
      ['requests', 'Журнали запитів', 'docs'],
    ],
  ],
  [
    'Аналітика',
    'chart',
    [
      ['analytics', 'Загальна аналітика', 'chart'],
      ['analytics/sales', 'Продажі', 'chart'],
      ['analytics/audience', 'Аудиторія', 'team'],
      ['analytics/subscriptions', 'Підписки', 'chart'],
    ],
  ],
  [
    'Налаштування',
    'settings',
    [
      ['payments', 'Платіжні інтеграції', 'payments'],
      ['team', 'Команда проєкту', 'team'],
      ['security', 'Безпека', 'shield'],
      ['plan', 'Тарифний план', 'tag'],
      ['settings', 'Загальні налаштування', 'settings'],
    ],
  ],
] as const

export type Draft = {
  type: string
  name: string
  slug: string
  summary: string
  description: string
  category: string
  genres: string
  age: string
  languages: string
  studio: string
  website: string
  email: string
  platforms: string[]
  gameMode: string
  access: string
  icon: string[]
  cover: string[]
  banner: string[]
  screenshots: string[]
  trailer: string
  plan: string
}
export const blankDraft: Draft = {
  type: '',
  name: '',
  slug: '',
  summary: '',
  description: '',
  category: '',
  genres: '',
  age: 'Усі',
  languages: 'Українська',
  studio: '',
  website: '',
  email: '',
  platforms: [],
  gameMode: '',
  access: '',
  icon: [],
  cover: [],
  banner: [],
  screenshots: [],
  trailer: '',
  plan: 'Безкоштовний',
}
export type Project = Draft & { id: string; status: string; updated: string; archived?: boolean }
export type Row = { id: string; created: string; [field: string]: string }
export type ProjectData = {
  tables: Record<string, Row[]>
  settings: Record<string, string>
  providers: string[]
}
export type Audit = {
  id: string
  date: string
  actor: string
  action: string
  target: string
  projectId?: string
}
export type State = {
  projects: Project[]
  data: Record<string, ProjectData>
  audit: Audit[]
  preferences: Record<string, string>
  global: ProjectData
}
export const emptyData = (): ProjectData => ({ tables: {}, settings: {}, providers: [] })
export const uid = () => crypto.randomUUID()
export const created = () => new Date().toISOString()
export const makeRow = (values: Record<string, string>): Row => ({
  ...values,
  id: uid(),
  created: created(),
})
export const hryvnia = (value: number) => new Intl.NumberFormat('uk-UA').format(value) + ' грн'
export const day = (value: string) => (value ? new Date(value).toLocaleDateString('uk-UA') : '—')
export const timestamp = (value: string) => (value ? new Date(value).toLocaleString('uk-UA') : '—')
export const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(
      /[а-яіїєґ]/g,
      (letter) =>
        (
          ({
            а: 'a',
            б: 'b',
            в: 'v',
            г: 'h',
            ґ: 'g',
            д: 'd',
            е: 'e',
            є: 'ye',
            ж: 'zh',
            з: 'z',
            и: 'y',
            і: 'i',
            ї: 'yi',
            й: 'y',
            к: 'k',
            л: 'l',
            м: 'm',
            н: 'n',
            о: 'o',
            п: 'p',
            р: 'r',
            с: 's',
            т: 't',
            у: 'u',
            ф: 'f',
            х: 'kh',
            ц: 'ts',
            ч: 'ch',
            ш: 'sh',
            щ: 'shch',
            ь: '',
            ю: 'yu',
            я: 'ya',
          }) as Record<string, string>
        )[letter] || ''
    )
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)

const seedDate = '2026-12-08T12:00:00Z'
const seed = (id: string, fields: Record<string, string>): Row => ({
  id,
  created: seedDate,
  ...fields,
})
export function initialState(demo: boolean): State {
  const state: State = { projects: [], data: {}, global: emptyData(), audit: [], preferences: {} }
  if (!demo) return state
  state.projects = [
    {
      ...blankDraft,
      id: 'orbit-drift',
      name: 'Орбітальний дрейф',
      slug: 'orbit-drift',
      type: 'Гра',
      status: 'Опубліковано',
      plan: 'Преміальний',
      summary: 'Космічна пригода серед уламків давніх станцій.',
      description: 'Досліджуйте орбіту та знаходьте нові маршрути.',
      platforms: ['Windows', 'Linux'],
      studio: 'Коло Студія',
      icon: ['/covers/cover-1.jpg'],
      cover: ['/covers/cover-1.jpg'],
      updated: seedDate,
      access: 'Облікові записи користувачів проєкту',
    },
    {
      ...blankDraft,
      id: 'forma',
      name: 'Форма',
      slug: 'forma',
      type: 'Застосунок',
      status: 'Чернетка',
      summary: 'Інструменти для палітр, композиції та експорту.',
      description: 'Збирайте палітри й готуйте матеріали для експорту.',
      platforms: ['Windows'],
      studio: 'Штрих Лаб',
      icon: ['/covers/cover-5.jpg'],
      cover: ['/covers/cover-5.jpg'],
      updated: seedDate,
    },
  ]
  state.data['orbit-drift'] = {
    settings: {},
    providers: ['Monobank'],
    tables: {
      'products': [
        seed('explorer', {
          name: 'Набір дослідника',
          type: 'Доповнення',
          price: '129',
          delivery: 'Ручна видача',
          status: 'Активний',
          sales: '3',
        }),
        seed('coins', {
          name: '300 орбітальних жетонів',
          type: 'Внутрішньоігрова валюта',
          price: '79',
          delivery: 'Зміна даних Backend',
          collection: 'users',
          field: 'coins',
          amount: '300',
          status: 'Активний',
          sales: '8',
        }),
      ],
      'users': [
        seed('pilot-042', {
          name: 'pilot_042',
          email: 'pilot@example.test',
          status: 'Активний',
          purchases: '1',
          sessions: '1',
          lastActive: '08.12.2026',
        }),
      ],
      'collections': [
        seed('users-schema', {
          name: 'users',
          schema: '[{"name":"coins","type":"Integer","default":0,"required":true}]',
          rules: 'Лише сервер',
        }),
      ],
      'records:users-schema': [seed('pilot-042', { name: 'pilot-042', value: '{"coins":0}' })],
      'orders': [
        seed('DG-1048', {
          name: '#DG-1048',
          buyer: 'pilot-042',
          product: 'Набір дослідника',
          productId: 'explorer',
          amount: '129',
          provider: 'Monobank',
          payment: 'Оплачено',
          delivery: 'Видано',
          environment: 'Test',
          transaction: 'demo-dg-1048',
          timeline: 'Оплату підтверджено. Товар видано вручну в демо.',
        }),
      ],
      'subscriptions': [
        seed('orbit-club', {
          name: 'Орбітальний клуб',
          price: '89',
          period: 'Місяць',
          status: 'Активна',
          benefits: 'Додаткові місії',
        }),
      ],
    },
  }
  state.audit = [
    {
      id: 'init',
      date: seedDate,
      actor: 'Демо',
      action: 'Видано тестове замовлення',
      target: 'DG-1048',
      projectId: 'orbit-drift',
    },
  ]
  return state
}
