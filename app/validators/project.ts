import vine, { SimpleMessagesProvider } from '@vinejs/vine'
import { projectKinds } from '#models/project'
import { reviewDecisions } from '#models/project_review'

const requiredText = (max: number) => vine.string().trim().minLength(1).maxLength(max)
const list = (max: number) => vine.array(requiredText(60)).maxLength(max).optional()
const url = () =>
  vine
    .string()
    .trim()
    .maxLength(1000)
    .url({
      protocols: ['http', 'https'],
      require_protocol: true,
      disallow_auth: true,
    })
const version = () => vine.number().withoutDecimals().min(1)

const fields = {
  name: requiredText(120),
  slug: requiredText(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  kind: vine.enum(projectKinds),
  summary: requiredText(240),
  description: requiredText(12000),
  studio: requiredText(120),
  category: requiredText(60),
  genres: list(12),
  platforms: list(12),
  languages: list(24),
  ageRating: vine.string().trim().maxLength(20).nullable().optional(),
  website: url().nullable().optional(),
  supportEmail: vine.string().trim().email().maxLength(254).nullable().optional(),
  iconUrl: url().nullable().optional(),
  coverUrl: url().nullable().optional(),
  bannerUrl: url().nullable().optional(),
  screenshotUrls: vine.array(url()).maxLength(8).optional(),
  trailerUrl: url().nullable().optional(),
}

export const createProjectValidator = vine.create(fields)
export const updateProjectValidator = vine.create({ ...fields, version: version() })
export const transitionProjectValidator = vine.create({
  version: version(),
  action: vine.enum(['submit', 'withdraw', 'unpublish'] as const),
})
export const moderateProjectValidator = vine.create({
  decision: vine.enum(reviewDecisions),
  reason: vine.string().trim().maxLength(2000).nullable().optional(),
})

export const projectMessages = new SimpleMessagesProvider({
  'required': 'Заповніть це поле.',
  'minLength': 'Заповніть це поле.',
  'maxLength': 'Максимальна довжина — {{ max }}.',
  'slug.regex': 'Використовуйте малі латинські літери, цифри й дефіси.',
  'url': 'Вкажіть повну адресу, що починається з https:// або http://.',
  'email': 'Вкажіть коректну електронну адресу.',
  'maxItems': 'Забагато елементів. Максимум — {{ max }}.',
})
