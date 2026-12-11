export const channels = { stable: 'Стабільна', beta: 'Бета', alpha: 'Альфа' }
export const releaseStatuses = {
  pending: 'На модерації',
  active: 'Доступна',
  previous: 'Попередня',
  archived: 'Архів',
  rolled_back: 'Відкочено',
  rejected: 'Відхилено',
  withdrawn: 'Відкликано',
}

export type PublicRelease = {
  id: number
  platform: string
  channel: keyof typeof channels
  version: string
  title: string
  notes: string
}

export type ConsoleRelease = PublicRelease & {
  status: keyof typeof releaseStatuses
  decisionNote: string | null
  createdAt: string
}
