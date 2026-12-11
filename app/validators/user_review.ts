import vine, { SimpleMessagesProvider } from '@vinejs/vine'

export const reviewMessages = new SimpleMessagesProvider({
  'required': 'Заповніть це поле.',
  'minLength': 'Заповніть це поле.',
  'maxLength': 'Максимальна довжина — {{ max }}.',
  'number': 'Вкажіть число.',
  'min': 'Значення надто мале.',
  'max': 'Значення надто велике.',
})

export const createReviewValidator = vine.create({
  rating: vine.number().withoutDecimals().min(1).max(10),
  body: vine.string().trim().minLength(1).maxLength(2000),
})

export const updateReviewValidator = vine.create({
  rating: vine.number().withoutDecimals().min(1).max(10),
  body: vine.string().trim().minLength(1).maxLength(2000),
})

export const replyReviewValidator = vine.create({
  reply: vine.string().trim().maxLength(2000).nullable(),
})

export const moderateReviewValidator = vine.create({
  decision: vine.enum(['approved', 'rejected'] as const),
  reason: vine.string().trim().maxLength(500).nullable().optional(),
})
