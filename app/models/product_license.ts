import { BaseModel, column } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'

export default class ProductLicense extends BaseModel {
  static selfAssignPrimaryKey = true

  @column({ isPrimary: true })
  declare id: string

  @column()
  declare userId: number

  @column()
  declare projectId: number

  @column()
  declare developerId: number

  @column()
  declare source: 'free_claim' | 'purchase' | 'activation_key' | 'developer_grant' | 'admin_grant'

  @column()
  declare type: 'permanent' | 'temporary'

  @column()
  declare status: 'active' | 'expired' | 'suspended' | 'revoked'

  @column.dateTime()
  declare issuedAt: DateTime

  @column.dateTime()
  declare expiresAt: DateTime | null

  get effectiveStatus() {
    return this.status === 'active' && this.expiresAt && this.expiresAt <= DateTime.utc()
      ? 'expired'
      : this.status
  }
}
