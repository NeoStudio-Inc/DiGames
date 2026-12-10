export type Project = {
  id: string
  title: string
  studio: string
  category: string
  tags: string[]
  kind: 'game' | 'app'
  cover: number
  color: string
  description: string
  price: number
  fresh?: boolean
}

export const projects: Project[] = [
  {
    id: 'orbit-drift',
    title: 'Орбітальний дрейф',
    studio: 'Коло Студія',
    category: 'Пригоди',
    tags: ['Екшн', 'Інді'],
    kind: 'game',
    cover: 1,
    color: '#44281d',
    price: 329,
    fresh: true,
    description:
      'Опануйте корабель, досліджуйте уламки давніх станцій і прокладіть власний маршрут поміж зорями.',
  },
  {
    id: 'wild-signal',
    title: 'Дикий сигнал',
    studio: 'Лісова Лінія',
    category: 'Пригоди',
    tags: ['Рольові ігри', 'Інді'],
    kind: 'game',
    cover: 2,
    color: '#204837',
    price: 249,
    description: 'Досліджуйте гірські стежки й відновлюйте зв’язок між віддаленими станціями.',
  },
  {
    id: 'night-lane',
    title: 'Нічна смуга',
    studio: 'Люмен Ігри',
    category: 'Перегони',
    tags: ['Екшн', 'Мультиплеєр'],
    kind: 'game',
    cover: 3,
    color: '#41315d',
    price: 0,
    description: 'Відчуйте ритм нічного міста у швидкісних перегонах під дощем.',
  },
  {
    id: 'harbor-post',
    title: 'Пошта маяка',
    studio: 'Тихий Берег',
    category: 'Симулятори',
    tags: ['Стратегії', 'Інді'],
    kind: 'game',
    cover: 4,
    color: '#324c51',
    price: 179,
    fresh: true,
    description: 'Доставляйте листи, знайомтеся з сусідами та відновлюйте маяк на острові.',
  },
  {
    id: 'forma',
    title: 'Форма',
    studio: 'Штрих Лаб',
    category: 'Дизайн',
    tags: ['Мультимедіа', 'Інструменти'],
    kind: 'app',
    cover: 5,
    color: '#65529a',
    price: 199,
    fresh: true,
    description: 'Збирайте палітри, досліджуйте композиції й готуйте матеріали для експорту.',
  },
  {
    id: 'focus-line',
    title: 'Лінія фокусу',
    studio: 'Уважно',
    category: 'Продуктивність',
    tags: ['Освіта', 'Інструменти'],
    kind: 'app',
    cover: 6,
    color: '#174977',
    price: 0,
    description: 'Плануйте день, групуйте завдання та виділяйте час на зосереджену роботу.',
  },
  {
    id: 'build-note',
    title: 'Нотатник збірок',
    studio: 'Біт Команда',
    category: 'Розробка',
    tags: ['Продуктивність'],
    kind: 'app',
    cover: 6,
    color: '#174977',
    price: 129,
    description: 'Організуйте нотатки про релізи й тримайте історію версій під рукою.',
  },
]

export type Product = {
  id: string
  title: string
  projectId: string
  type: string
  price: number
  instant: boolean
  offer?: { price: number; endsAt: string }
}

export const products: Product[] = [
  {
    id: 'explorer',
    title: 'Набір дослідника',
    projectId: 'orbit-drift',
    type: 'Доповнення',
    price: 129,
    instant: true,
  },
  {
    id: 'tokens',
    title: '300 жетонів',
    projectId: 'night-lane',
    type: 'Ігрова валюта',
    price: 79,
    instant: true,
  },
  {
    id: 'island',
    title: 'Листівки з острова',
    projectId: 'harbor-post',
    type: 'Цифровий контент',
    price: 59,
    instant: true,
  },
  {
    id: 'forma-pro',
    title: 'Форма Про',
    projectId: 'forma',
    type: 'Ліцензія',
    price: 299,
    instant: false,
  },
  {
    id: 'wild-kit',
    title: 'Похідне спорядження',
    projectId: 'wild-signal',
    type: 'Ігрові предмети',
    price: 89,
    instant: true,
  },
  {
    id: 'focus-tools',
    title: 'Розумний розклад',
    projectId: 'focus-line',
    type: 'Преміальні можливості',
    price: 119,
    instant: true,
  },
]

export const featured = ['orbit-drift', 'wild-signal', 'night-lane', 'forma']

export const collections = [
  {
    id: 'indie',
    title: 'Інді з характером',
    description: 'Незалежні ігри зі своїм голосом.',
    cover: 4,
    ids: ['harbor-post', 'wild-signal', 'orbit-drift'],
  },
  {
    id: 'ukrainian',
    title: 'Зроблено в Україні',
    description: 'Ігри й застосунки українських команд.',
    cover: 1,
    ids: ['orbit-drift', 'harbor-post', 'forma', 'focus-line'],
  },
  {
    id: 'open-world',
    title: 'За межами мапи',
    description: 'Великі світи, які хочеться досліджувати.',
    cover: 2,
    ids: ['wild-signal', 'orbit-drift'],
  },
  {
    id: 'focus',
    title: 'Простір для роботи',
    description: 'Менше рутини, більше творчості.',
    cover: 5,
    ids: ['forma', 'focus-line', 'build-note'],
  },
  {
    id: 'free',
    title: 'Безкоштовний старт',
    description: 'Спробуйте нове без витрат.',
    cover: 3,
    ids: ['night-lane', 'focus-line'],
  },
]

export const subscriptions = [
  {
    id: 'orbit-club',
    title: 'Орбітальний клуб',
    projectId: 'orbit-drift',
    price: 89,
    benefits: ['Щомісячний набір спорядження', 'Доступ до додаткових місій'],
  },
  {
    id: 'focus-plus',
    title: 'Фокус Плюс',
    projectId: 'focus-line',
    price: 69,
    benefits: ['Розширені звіти', 'Додаткові шаблони планування'],
  },
  {
    id: 'forma-studio',
    title: 'Форма Студія',
    projectId: 'forma',
    price: 99,
    benefits: ['Розширений експорт', 'Щомісячні добірки палітр'],
  },
]

export const news = [
  {
    id: 'new-orbit',
    title: 'Новий маршрут за орбітою',
    source: 'Орбітальний дрейф',
    category: 'Оновлення',
    date: '2026-12-08',
    cover: 1,
    text: 'Оновлення додає дві станції, новий маршрут через пояс уламків та окремий режим тренування для пілотів.',
  },
  {
    id: 'forma-colors',
    title: 'Форма готує спільні палітри',
    source: 'Форма',
    category: 'Анонси',
    date: '2026-12-05',
    cover: 5,
    text: 'Команда працює над спільними палітрами. Ними можна буде ділитися з колегами та використовувати в кількох проєктах.',
  },
  {
    id: 'platform-news',
    title: 'Вітрина Дігеймс відкриває нові категорії',
    source: 'Дігеймс',
    category: 'Новини платформи',
    date: '2026-12-02',
    cover: 6,
    text: 'Ігри та застосунки тепер можна переглядати за категоріями. Обрані проєкти зберігаються на цьому пристрої.',
  },
]

export const categories = [
  'Екшн',
  'Пригоди',
  'Симулятори',
  'Стратегії',
  'Рольові ігри',
  'Перегони',
  'Мультиплеєр',
  'Інді',
  'Продуктивність',
  'Інструменти',
  'Освіта',
  'Дизайн',
  'Розробка',
  'Мультимедіа',
]

export const faq = [
  [
    'Як отримати придбаний товар?',
    'Після підтвердження оплати відкрийте сторінку покупок. Для товарів із миттєвою видачею доступ надається автоматично. На демовітрині оплата вимкнена.',
  ],
  [
    'Де знайти мої покупки?',
    'Відкрийте «Мої покупки» в меню профілю. Цей розділ показуватиме виконані замовлення після підключення продажів.',
  ],
  [
    'Як скасувати підписку?',
    'Відкрийте «Мої підписки», виберіть активний план і вимкніть автопродовження. На демовітрині підписки не оформлюються.',
  ],
  [
    'Що робити, якщо товар не надійшов?',
    'Перевірте статус замовлення. Якщо оплату підтверджено, підготуйте номер замовлення та опис проблеми для підтримки.',
  ],
  [
    'Як зв’язатися з розробником?',
    'Почніть зі сторінки проєкту. Якщо контакти розробника відсутні, підготуйте звернення в центрі допомоги.',
  ],
]
