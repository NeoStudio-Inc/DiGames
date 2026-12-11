import User from '#models/user'
import { args, BaseCommand, flags } from '@adonisjs/core/ace'

export default class ModerationGrant extends BaseCommand {
  static commandName = 'moderation:grant'
  static description = 'Grant or revoke project moderation access for an existing user'
  static options = { startApp: true }

  @args.string({ description: 'Email of the existing account' })
  declare email: string

  @flags.boolean({ description: 'Revoke moderation access' })
  declare revoke: boolean

  async run() {
    const user = await User.query()
      .whereRaw('lower(email) = ?', [this.email.trim().toLowerCase()])
      .first()
    if (!user) {
      this.logger.error('No user found with this email')
      this.exitCode = 1
      return
    }
    user.isModerator = !this.revoke
    await user.save()
    this.logger.success(this.revoke ? 'Moderation access revoked' : 'Moderation access granted')
  }
}
