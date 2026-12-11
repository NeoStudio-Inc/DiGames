import { isDeepStrictEqual } from 'node:util'
import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import { DateTime } from 'luxon'
import User from '#models/user'

export const projectKinds = ['game', 'app'] as const
export const projectDistributions = ['free', 'paid'] as const
export const projectStatuses = [
  'draft',
  'pending',
  'changes_requested',
  'rejected',
  'published',
] as const
export type ProjectKind = (typeof projectKinds)[number]
export type ProjectDistribution = (typeof projectDistributions)[number]
export type ProjectStatus = (typeof projectStatuses)[number]
export const editableProjectStatuses: ProjectStatus[] = [
  'draft',
  'changes_requested',
  'rejected',
  'published',
]
export const submittableProjectStatuses: ProjectStatus[] = [
  'draft',
  'changes_requested',
  'rejected',
]

export type ProjectMetadata = {
  summary: string
  description: string
  studio: string
  category: string
  genres: string[]
  platforms: string[]
  languages: string[]
  ageRating: string | null
  website: string | null
  supportEmail: string | null
  iconUrl: string | null
  coverUrl: string | null
  bannerUrl: string | null
  screenshotUrls: string[]
  trailerUrl: string | null
}

export type ProjectSnapshot = {
  name: string
  slug: string
  kind: ProjectKind
  metadata: ProjectMetadata
}

export function projectMediaUrls(metadata: ProjectMetadata) {
  return [
    metadata.iconUrl,
    metadata.coverUrl,
    metadata.bannerUrl,
    metadata.trailerUrl,
    ...metadata.screenshotUrls,
  ]
}

export function jsonColumn<T>(value: string | T): T {
  return typeof value === 'string' ? JSON.parse(value) : value
}

export default class Project extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare ownerId: number

  @column()
  declare distribution: ProjectDistribution

  @column({ consume: (value) => Number(value ?? 0) })
  declare priceUah: number

  @column({ consume: (value) => Number(value ?? 0) })
  declare discountPercent: number

  @column.dateTime()
  declare discountEndsAt: DateTime | null

  @belongsTo(() => User, { foreignKey: 'ownerId' })
  declare owner: BelongsTo<typeof User>

  @column()
  declare slug: string

  @column()
  declare name: string

  @column()
  declare kind: ProjectKind

  @column()
  declare status: ProjectStatus

  @column()
  declare version: number

  @column({
    prepare: (value: ProjectMetadata) => JSON.stringify(value),
    consume: jsonColumn<ProjectMetadata>,
  })
  declare metadata: ProjectMetadata

  @column()
  declare publishedName: string | null

  @column()
  declare publishedSlug: string | null

  @column()
  declare publishedKind: ProjectKind | null

  @column({
    prepare: (value: ProjectSnapshot | null) => (value ? JSON.stringify(value) : null),
    consume: (value: string | ProjectSnapshot | null) =>
      value === null ? null : jsonColumn<ProjectSnapshot>(value),
  })
  declare publishedSnapshot: ProjectSnapshot | null

  @column.dateTime()
  declare publishedAt: DateTime | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  get activeDiscountPercent() {
    if (this.distribution !== 'paid') return 0
    const percent = Number(this.discountPercent ?? 0)
    if (percent <= 0) return 0
    if (this.discountEndsAt && this.discountEndsAt <= DateTime.utc()) return 0
    return Math.min(95, percent)
  }

  get finalPriceUah() {
    if (this.distribution !== 'paid') return 0
    const base = Math.max(0, Number(this.priceUah ?? 0))
    const discount = this.activeDiscountPercent
    if (discount <= 0 || base <= 0) return base
    return Math.max(1, Math.round((base * (100 - discount)) / 100))
  }

  pricing() {
    const paid = this.distribution === 'paid'
    return {
      distribution: this.distribution,
      priceUah: paid ? Number(this.priceUah ?? 0) : 0,
      discountPercent: paid ? Number(this.discountPercent ?? 0) : 0,
      discountEndsAt: paid ? (this.discountEndsAt?.toISO() ?? null) : null,
      activeDiscountPercent: this.activeDiscountPercent,
      finalPriceUah: this.finalPriceUah,
    }
  }

  snapshot(): ProjectSnapshot {
    return { name: this.name, slug: this.slug, kind: this.kind, metadata: this.metadata }
  }

  nextEditableStatus(nextSnapshot: ProjectSnapshot): ProjectStatus {
    if (this.publishedSnapshot && isDeepStrictEqual(this.publishedSnapshot, nextSnapshot)) {
      return 'published'
    }
    return this.status === 'published' ? 'draft' : this.status
  }

  hasUnpublishedChanges() {
    return (
      this.publishedSnapshot !== null && !isDeepStrictEqual(this.publishedSnapshot, this.snapshot())
    )
  }

  forDeveloper() {
    return {
      ...this.snapshot(),
      ...this.pricing(),
      id: this.id,
      status: this.status,
      version: this.version,
      updatedAt: this.updatedAt.toISO()!,
      publishedAt: this.publishedAt?.toISO() ?? null,
      publishedSlug: this.publishedSlug,
      hasUnpublishedChanges: this.hasUnpublishedChanges(),
    }
  }

  forStorefront() {
    const live = this.publishedSnapshot ?? this.snapshot()
    const metadata: Omit<ProjectMetadata, 'supportEmail'> & { supportEmail?: string | null } = {
      ...live.metadata,
    }
    delete metadata.supportEmail
    return {
      name: live.name,
      slug: live.slug,
      kind: live.kind,
      metadata,
      ...this.pricing(),
    }
  }
}
