import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import type { DateTime } from 'luxon'
import Project, { jsonColumn, type ProjectSnapshot } from '#models/project'
import User from '#models/user'

export const reviewDecisions = ['approved', 'changes_requested', 'rejected'] as const
export const reviewStatuses = ['pending', ...reviewDecisions, 'withdrawn'] as const
export type ReviewStatus = (typeof reviewStatuses)[number]

export default class ProjectReview extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare projectId: number

  @belongsTo(() => Project)
  declare project: BelongsTo<typeof Project>

  @column()
  declare reviewerId: number | null

  @belongsTo(() => User, { foreignKey: 'reviewerId' })
  declare reviewer: BelongsTo<typeof User>

  @column()
  declare status: ReviewStatus

  @column({
    prepare: (value: ProjectSnapshot) => JSON.stringify(value),
    consume: jsonColumn<ProjectSnapshot>,
  })
  declare snapshot: ProjectSnapshot

  @column()
  declare reason: string | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime()
  declare decidedAt: DateTime | null

  forDeveloper() {
    return {
      id: this.id,
      status: this.status,
      reason: this.reason,
      createdAt: this.createdAt.toISO()!,
      decidedAt: this.decidedAt?.toISO() ?? null,
    }
  }

  forModerator() {
    return {
      ...this.forDeveloper(),
      projectId: this.projectId,
      snapshot: this.snapshot,
      owner: this.project.owner.fullName || this.project.owner.email,
      reviewer: this.reviewer ? this.reviewer.fullName || this.reviewer.email : null,
      isUpdate: !!this.project.publishedAt,
      publishedSlug: this.project.publishedSlug,
    }
  }
}
