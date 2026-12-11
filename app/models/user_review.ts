import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import type { DateTime } from 'luxon'
import Project from '#models/project'
import User from '#models/user'

export const userReviewStatuses = ['approved', 'pending', 'rejected'] as const
export type UserReviewStatus = (typeof userReviewStatuses)[number]

const spamWords = [
  'casino',
  'кредит',
  'займ',
  'заробіток',
  'заробок',
  'виграш',
  'вигра',
  'telegram',
  't.me',
  'whatsapp',
  'водій',
  'crypto',
  'крипт',
  'click here',
  'натисни тут',
  'підпишись',
  'підписуйся',
  'підпишіться',
]

export function isSpam(body: string): boolean {
  const lower = body.toLowerCase()
  return spamWords.some((word) => lower.includes(word))
}

export default class UserReview extends BaseModel {
  static table = 'user_reviews'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare projectId: number

  @belongsTo(() => Project)
  declare project: BelongsTo<typeof Project>

  @column()
  declare userId: number

  @belongsTo(() => User, { foreignKey: 'userId' })
  declare author: BelongsTo<typeof User>

  @column()
  declare rating: number

  @column()
  declare body: string

  @column()
  declare status: UserReviewStatus

  @column()
  declare reply: string | null

  @column.dateTime()
  declare repliedAt: DateTime | null

  @column.dateTime()
  declare moderatedAt: DateTime | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  forStorefront() {
    return {
      id: this.id,
      rating: this.rating,
      body: this.body,
      status: this.status,
      reply: this.reply,
      repliedAt: this.repliedAt?.toISO() ?? null,
      authorName: this.author?.fullName || null,
      createdAt: this.createdAt.toISO()!,
      updatedAt: this.updatedAt.toISO()!,
    }
  }

  forDeveloper() {
    return {
      ...this.forStorefront(),
      authorEmail: this.author?.email ?? '',
    }
  }

  forModeration() {
    return {
      id: this.id,
      projectId: this.projectId,
      projectName: this.project?.publishedName ?? null,
      rating: this.rating,
      body: this.body,
      status: this.status,
      reply: this.reply,
      authorName: this.author?.fullName || null,
      authorEmail: this.author?.email ?? '',
      createdAt: this.createdAt.toISO()!,
    }
  }
}
