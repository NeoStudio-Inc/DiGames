import { args, BaseCommand, flags } from '@adonisjs/core/ace'
import db from '@adonisjs/lucid/services/db'
import User from '#models/user'

export default class CommercialVerify extends BaseCommand {
  static commandName = 'commercial:verify'
  static description = 'Set commercial verification after administrative review'
  static options = { startApp: true }

  @args.string()
  declare email: string

  @flags.boolean()
  declare revoke: boolean

  async run() {
    const user = await User.findBy('email', this.email.trim())
    if (!user) {
      this.logger.error('Account not found')
      this.exitCode = 1
      return
    }
    await db.from('users').where('id', user.id).update({ commercial_verified: !this.revoke })
    this.logger.success('Commercial verification updated')
  }
}
