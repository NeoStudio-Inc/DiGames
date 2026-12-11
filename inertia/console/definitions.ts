import { roles } from './model'

export type Field = {
  key: string
  label: string
  type?: string
  options?: readonly string[]
  optional?: boolean
}
export type Definition = {
  title: string
  button: string
  fields: Field[]
  columns: string[]
  premium?: boolean
  limit?: number
  readOnly?: boolean
  status?: readonly string[]
  description?: string
}
const f = (key: string, label: string, type = 'text', optional = false): Field => ({
  key,
  label,
  type,
  optional,
})
const select = (key: string, label: string, options: readonly string[]): Field => ({
  key,
  label,
  options,
})
const name = f('name', 'Назва')
const description = f('description', 'Опис', 'textarea', true)
const image = f('image', 'Зображення', 'image', true)
const price = f('price', 'Ціна, грн', 'number')
const expires = f('expires', 'Термін дії', 'date', true)
const status = ['Чернетка', 'Активний', 'Приховано']
const marketStatus = ['Чернетка', 'Активний', 'Деактивовано']
const delivery = [
  'Ручна видача',
  'Webhook',
  'Серверна функція',
  'Зміна даних Backend',
  'Генерація ліцензії',
  'Завантажений ключ',
  'Цифровий файл',
]

export const definitions: Record<string, Definition> = {
  products: {
    title: 'Цифрові товари',
    button: 'Додати товар',
    limit: 5,
    status,
    columns: ['name', 'type', 'price', 'sales', 'delivery', 'status', 'created'],
    fields: [
      name,
      f('code', 'Унікальний ID товару'),
      description,
      image,
      price,
      select('type', 'Тип', [
        'Внутрішньоігрова валюта',
        'Ігровий предмет',
        'Цифровий файл',
        'Ліцензійний ключ',
        'Доповнення',
        'Преміальні можливості',
        'Інший цифровий товар',
      ]),
      f('category', 'Категорія', 'text', true),
      f('quantity', 'Доступна кількість', 'number', true),
      f('limit', 'Максимум на покупця', 'number', true),
      select('delivery', 'Спосіб видачі', delivery),
    ],
  },
  subscriptions: {
    title: 'Підписки',
    button: 'Створити підписку',
    limit: 1,
    status: [
      'Чернетка',
      'Активна',
      'Очікує оплати',
      'Скасована',
      'Завершена',
      'Помилка продовження',
    ],
    columns: ['name', 'price', 'period', 'status', 'created'],
    fields: [
      name,
      description,
      image,
      price,
      select('period', 'Період', ['День', 'Тиждень', 'Місяць', 'Рік', 'Власний період']),
      f('benefits', 'Переваги', 'textarea'),
      select('renew', 'Автопродовження', ['Вимкнено', 'Тестове автопродовження']),
      f('grant', 'Надання доступу'),
      f('revoke', 'Дія після завершення'),
    ],
  },
  members: {
    title: 'Підписки користувачів',
    button: 'Додати тестову підписку',
    status: ['Активна', 'Очікує оплати', 'Скасована', 'Завершена', 'Помилка продовження'],
    columns: ['name', 'plan', 'start', 'end', 'next', 'status'],
    fields: [
      f('name', 'Користувач'),
      f('plan', 'Тариф підписки'),
      f('start', 'Початок', 'date'),
      f('end', 'Завершення', 'date'),
      f('next', 'Наступна оплата', 'date', true),
    ],
  },
  sales: {
    title: 'Акції',
    button: 'Створити акцію',
    premium: true,
    status: marketStatus,
    columns: ['name', 'discount', 'start', 'end', 'uses', 'status'],
    fields: [
      name,
      f('products', 'Вибрані товари'),
      select('discountType', 'Тип знижки', ['Відсоткова', 'Фіксована']),
      f('discount', 'Знижка', 'number'),
      f('start', 'Початок', 'date'),
      f('end', 'Завершення', 'date'),
    ],
  },
  coupons: {
    title: 'Промокоди',
    button: 'Створити промокод',
    premium: true,
    status: marketStatus,
    columns: ['name', 'discount', 'limit', 'uses', 'expires', 'status'],
    fields: [
      f('name', 'Код', 'coupon'),
      f('discount', 'Знижка, %', 'number'),
      f('limit', 'Максимальна кількість використань', 'number'),
      f('perUser', 'Ліміт на користувача', 'number'),
      f('products', 'Доступні товари'),
      expires,
    ],
  },
  news: {
    title: 'Новини',
    button: 'Створити новину',
    limit: 2,
    status: ['Чернетка', 'Заплановано', 'Опубліковано', 'Приховано'],
    columns: ['name', 'category', 'start', 'status', 'created'],
    fields: [
      f('name', 'Заголовок'),
      select('category', 'Категорія', ['Оновлення', 'Анонс', 'Подія', 'Акція', 'Загальна новина']),
      f('description', 'Текст новини', 'markdown'),
      image,
      f('start', 'Запланована публікація', 'datetime-local', true),
    ],
  },
  versions: {
    title: 'Версії та оновлення',
    button: 'Додати версію',
    status: ['Чернетка', 'Доступна', 'Архів'],
    columns: ['name', 'build', 'platform', 'channel', 'start', 'status'],
    fields: [
      f('name', 'Номер версії'),
      f('build', 'Номер збірки', 'number'),
      select('platform', 'Платформа', ['Windows', 'Android', 'Linux']),
      f('description', 'Опис змін', 'textarea'),
      f('url', 'Посилання на збірку', 'url', true),
      f('file', 'Назва файлу збірки', 'file', true),
      f('minimum', 'Мінімальна версія', 'text', true),
      f('start', 'Дата релізу', 'date'),
      select('channel', 'Канал', ['Stable', 'Beta', 'Alpha']),
      select('required', 'Обов’язкове оновлення', ['Ні', 'Так']),
    ],
  },
  users: {
    title: 'Користувачі проєкту',
    button: 'Додати тестового користувача',
    status: ['Активний', 'Заблоковано'],
    columns: ['id', 'name', 'email', 'status', 'created', 'lastActive', 'purchases'],
    fields: [
      f('name', 'Логін'),
      f('email', 'Електронна пошта', 'email'),
      f('custom', 'Власні поля (JSON)', 'json', true),
      f('sessions', 'Активні сесії', 'number', true),
    ],
  },
  licenses: {
    title: 'Ліцензії',
    button: 'Згенерувати ключі',
    premium: true,
    status: ['Активна', 'Відкликано', 'Завершена'],
    columns: ['id', 'masked', 'user', 'type', 'activations', 'expires', 'status'],
    fields: [
      name,
      f('count', 'Кількість ключів', 'number', true),
      select('type', 'Тип', ['Безстрокова', 'Тимчасова']),
      f('user', 'Користувач', 'text', true),
      f('device', 'Пристрій', 'text', true),
      f('activations', 'Максимум активацій', 'number'),
      expires,
      select('reinstall', 'Повторна активація після перевстановлення', ['Заборонити', 'Дозволити']),
    ],
  },
  devices: {
    title: 'Активовані пристрої',
    button: 'Додати тестовий пристрій',
    premium: true,
    status: ['Активний', 'Деактивовано'],
    columns: ['name', 'user', 'license', 'status', 'created'],
    fields: [name, f('user', 'Користувач'), f('license', 'ID ліцензії')],
  },
  moderation: {
    title: 'Скарги та блокування',
    button: 'Додати тестову скаргу',
    status: ['Відкрита', 'Розглянуто', 'Закрито'],
    columns: ['name', 'user', 'status', 'created'],
    fields: [name, f('user', 'Користувач'), description],
  },
  team: {
    title: 'Команда',
    button: 'Додати локальне запрошення',
    status: ['Запрошено', 'Активний', 'Відкликано'],
    columns: ['name', 'email', 'role', 'status', 'created'],
    fields: [
      name,
      f('email', 'Електронна пошта', 'email'),
      select('role', 'Роль', [...roles, 'Власна роль']),
      f('permissions', 'Дозволи власної ролі', 'textarea', true),
    ],
  },
  support: {
    title: 'Звернення до підтримки',
    button: 'Створити звернення',
    status: ['Чернетка', 'Відкрита', 'Закрито'],
    columns: ['name', 'category', 'project', 'status', 'created'],
    description: 'Звернення та відповіді зберігаються в макеті на цьому пристрої.',
    fields: [
      f('name', 'Тема'),
      select('category', 'Категорія', [
        'Публікація проєкту',
        'Платіжні інтеграції',
        'API',
        'Backend',
        'Ліцензування',
        'Тарифний план',
        'Інше',
      ]),
      f('project', 'Проєкт', 'text', true),
      f('description', 'Повідомлення', 'textarea'),
      f('attachment', 'Вкладення', 'file', true),
    ],
  },
  webhooks: {
    title: 'Webhooks',
    button: 'Додати Webhook',
    status: ['Активний', 'Вимкнено'],
    columns: ['name', 'url', 'events', 'masked', 'status', 'created'],
    fields: [name, f('url', 'URL сервера', 'url'), f('events', 'Події', 'events')],
  },
  webhookRuns: {
    title: 'Історія доставок',
    button: '',
    readOnly: true,
    columns: ['created', 'event', 'url', 'status', 'duration', 'attempts', 'id'],
    fields: [],
  },
  keys: {
    title: 'API-ключі',
    button: 'Створити демо-ключ',
    status: ['Активний', 'Відкликано'],
    columns: ['name', 'masked', 'permissions', 'created', 'lastUsed', 'expires', 'status'],
    description: 'Демо-ключі не дають доступу до сервісів. Секрет показується один раз.',
    fields: [name, f('permissions', 'Дозволи', 'permissions'), expires],
  },
  requests: {
    title: 'Журнали запитів',
    button: '',
    readOnly: true,
    columns: ['method', 'path', 'status', 'duration', 'created', 'environment', 'id'],
    fields: [],
  },
}

export const labels: Record<string, string> = {
  id: 'ID',
  name: 'Назва',
  type: 'Тип',
  price: 'Ціна',
  sales: 'Продажі',
  delivery: 'Видача',
  status: 'Статус',
  created: 'Дата створення',
  updated: 'Останні зміни',
  users: 'Користувачі',
  products: 'Товари',
  buyer: 'Покупець',
  amount: 'Сума',
  provider: 'Платіжна система',
  payment: 'Оплата',
  product: 'Товар',
  period: 'Період',
  plan: 'Тариф',
  start: 'Початок',
  end: 'Завершення',
  next: 'Наступна оплата',
  discount: 'Знижка',
  uses: 'Використано',
  limit: 'Ліміт',
  expires: 'Термін дії',
  category: 'Категорія',
  build: 'Збірка',
  platform: 'Платформа',
  channel: 'Канал',
  email: 'Email',
  lastActive: 'Остання активність',
  purchases: 'Покупки',
  masked: 'Масковане значення',
  user: 'Користувач',
  activations: 'Активації',
  license: 'Ліцензія',
  role: 'Роль',
  project: 'Проєкт',
  url: 'URL',
  events: 'Події',
  event: 'Подія',
  duration: 'Час',
  attempts: 'Спроби',
  permissions: 'Дозволи',
  lastUsed: 'Останнє використання',
  method: 'Метод',
  path: 'Endpoint',
  environment: 'Середовище',
  value: 'Дані',
  actor: 'Хто',
  action: 'Дія',
  target: 'Об’єкт',
  date: 'Дата',
  operation: 'Операція',
  transaction: 'Транзакція',
  timeline: 'Історія',
  error: 'Помилка',
  refund: 'Повернення',
  code: 'ID товару',
  schema: 'Поля',
  rules: 'Доступ',
  published: 'Опубліковано',
}

export const webhookEvents = [
  'order.created',
  'order.paid',
  'order.failed',
  'order.refunded',
  'product.delivered',
  'subscription.activated',
  'subscription.expired',
  'user.registered',
  'license.activated',
]
export const permissions = [
  'Читання',
  'Запис',
  'Керування користувачами',
  'Керування товарами',
  'Ліцензування',
  'Серверні функції',
]
