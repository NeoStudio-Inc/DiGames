import { isDeepStrictEqual } from 'node:util'
import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import type { DateTime } from 'luxon'
import User from '#models/user'

export const projectKinds = ['game', 'app'] as const
export const projectStatuses = [
  'draft',
  'pending',
  'changes_requested',
  'rejected',
  'published',
] as const
export type ProjectKind = (typeof projectKinds)[number]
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
  declare distribution: 'free' | 'paid'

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
      distribution: this.distribution,
    }
  }
}
