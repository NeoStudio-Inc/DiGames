import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import type { DateTime } from 'luxon'
import Project from '#models/project'

export const releaseChannels = ['stable', 'beta', 'alpha'] as const
type ReleaseChannel = (typeof releaseChannels)[number]
type ReleaseStatus =
  'pending' | 'active' | 'previous' | 'archived' | 'rolled_back' | 'rejected' | 'withdrawn'

export default class ProjectRelease extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare projectId: number

  @belongsTo(() => Project)
  declare project: BelongsTo<typeof Project>

  @column()
  declare platform: string

  @column()
  declare channel: ReleaseChannel

  @column()
  declare version: string

  @column()
  declare title: string

  @column()
  declare notes: string

  @column()
  declare downloadUrl: string

  @column({ serializeAs: null })
  declare moderatorNote: string | null

  @column()
  declare decisionNote: string | null

  @column()
  declare status: ReleaseStatus

  @column()
  declare reviewerId: number | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime()
  declare decidedAt: DateTime | null

  forStorefront() {
    return {
      id: this.id,
      platform: this.platform,
      channel: this.channel,
      version: this.version,
      title: this.title,
      notes: this.notes,
    }
  }

  forConsole() {
    return {
      ...this.forStorefront(),
      status: this.status,
      decisionNote: this.decisionNote,
      createdAt: this.createdAt.toISO() ?? '',
    }
  }
}
