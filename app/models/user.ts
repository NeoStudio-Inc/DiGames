import { UserSchema } from '#database/schema'
import hash from '@adonisjs/core/services/hash'
import { compose } from '@adonisjs/core/helpers'
import { withAuthFinder } from '@adonisjs/auth/mixins/lucid'
import { column } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'

export default class User extends compose(UserSchema, withAuthFinder(hash)) {
  @column({ consume: Boolean, serializeAs: null })
  declare isModerator: boolean

  @column({ consume: (value) => Number(value ?? 0) })
  declare balanceUah: number

  @column()
  declare bio: string | null

  @column({ serializeAs: null })
  declare avatarData: string | null

  @column({ consume: Boolean })
  declare publicProfile: boolean

  @column({ consume: Boolean })
  declare publicLibrary: boolean

  @column({ consume: Boolean })
  declare allowMessages: boolean

  @column({ consume: Boolean, serializeAs: null })
  declare interactionBlockPermanent: boolean

  @column.dateTime({ serializeAs: null })
  declare interactionBlockUntil: DateTime | null

  get interactionsBlocked() {
    return (
      this.interactionBlockPermanent ||
      !!(this.interactionBlockUntil && this.interactionBlockUntil > DateTime.utc())
    )
  }

  get initials() {
    const [first, last] = this.fullName ? this.fullName.split(' ') : this.email.split('@')
    if (first && last) {
      return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase()
    }
    return `${first.slice(0, 2)}`.toUpperCase()
  }
}
