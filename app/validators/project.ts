import vine, { SimpleMessagesProvider, ValidationError } from '@vinejs/vine'
import {
  projectDistributions,
  projectKinds,
  type ProjectKind,
  type ProjectMetadata,
} from '#models/project'
import { reviewDecisions } from '#models/project_review'
import {
  ageRatings,
  languages,
  maxGenres,
  platforms,
  projectCatalog,
} from '#validators/project_catalog'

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
  genres: list(maxGenres),
  platforms: list(platforms.length + 12),
  languages: list(languages.length + 24),
  ageRating: vine.string().trim().maxLength(20).nullable().optional(),
  website: url().nullable().optional(),
  supportEmail: vine.string().trim().email().maxLength(254).nullable().optional(),
}

export const createProjectValidator = vine.create({
  name: fields.name,
  kind: fields.kind,
  distribution: vine.enum(projectDistributions),
  priceUah: vine.number().withoutDecimals().min(1).max(1000000).nullable().optional(),
})
export const updateProjectValidator = vine.create({ ...fields, version: version() })
export const updateProjectPricingValidator = vine.create({
  priceUah: vine.number().withoutDecimals().min(1).max(1000000),
  discountPercent: vine.number().withoutDecimals().min(0).max(95),
  discountEndsAt: vine.string().trim().maxLength(40).nullable().optional(),
})

export function validateProjectCatalog(
  input: Awaited<ReturnType<typeof updateProjectValidator.validate>>,
  project: { kind: ProjectKind; metadata: ProjectMetadata }
) {
  const catalog = projectCatalog[input.kind]
  const saved = project.metadata
  const sameKind = input.kind === project.kind
  const fields = [
    ['category', [input.category], catalog.categories, sameKind ? [saved.category] : []],
    ['genres', input.genres ?? [], catalog.genres, sameKind ? saved.genres : []],
    ['platforms', input.platforms ?? [], platforms, saved.platforms],
    ['languages', input.languages ?? [], languages, saved.languages],
    [
      'ageRating',
      input.ageRating ? [input.ageRating] : [],
      ageRatings,
      saved.ageRating ? [saved.ageRating] : [],
    ],
  ] as const
  const messages = fields.flatMap(([field, values, options, existing]) => {
    const invalid = values.some((value) => !options.includes(value) && !existing.includes(value))
    if (!invalid && new Set(values).size === values.length) return []
    return [
      { field, rule: 'catalog', message: 'Оберіть доступні значення зі списку без повторів.' },
    ]
  })
  if (messages.length) throw new ValidationError(messages)
}

export const transitionProjectValidator = vine.create({
  version: version(),
  action: vine.enum(['submit', 'withdraw', 'unpublish', 'discard'] as const),
})
export const moderateProjectValidator = vine.create({
  decision: vine.enum(reviewDecisions),
  reason: vine.string().trim().maxLength(2000).nullable().optional(),
})

export const projectMessages = new SimpleMessagesProvider({
  'required': 'Заповніть це поле.',
  'minLength': 'Заповніть це поле.',
  'maxLength': 'Максимальна довжина — {{ max }}.',
  'number': 'Вкажіть числове значення.',
  'withoutDecimals': 'Вкажіть ціле число.',
  'min': 'Мінімальне значення — {{ min }}.',
  'max': 'Максимальне значення — {{ max }}.',
  'slug.regex': 'Використовуйте малі латинські літери, цифри й дефіси.',
  'url': 'Вкажіть повну адресу, що починається з https:// або http://.',
  'email': 'Вкажіть коректну електронну адресу.',
  'maxItems': 'Забагато елементів. Максимум — {{ max }}.',
})
