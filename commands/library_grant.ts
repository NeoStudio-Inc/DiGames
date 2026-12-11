import { args, BaseCommand } from '@adonisjs/core/ace'
import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'
import User from '#models/user'
import Project from '#models/project'

export default class LibraryGrant extends BaseCommand {
  static commandName = 'library:grant'
  static description = 'Record a verified purchase in a customer library'
  static options = { startApp: true }

  @args.string({ description: 'Buyer email' })
  declare email: string

  @args.string({ description: 'Published project slug' })
  declare slug: string

  @args.string({ description: 'Verified receipt or order reference' })
  declare reference: string

  async run() {
    const reference = this.reference.trim()
    if (!reference || reference.length > 160) {
      this.logger.error('Provide a receipt or order reference of up to 160 characters')
      this.exitCode = 1
      return
    }
    const user = await User.findBy('email', this.email.trim())
    const project = await Project.findBy('publishedSlug', this.slug.trim())
    if (!user || !project?.publishedName) {
      this.logger.error('Buyer or project not found')
      this.exitCode = 1
      return
    }
    await db
      .table('library_entries')
      .insert({
        user_id: user.id,
        project_id: project.id,
        purchase_reference: reference,
        purchased_title: project.publishedName,
        created_at: DateTime.utc().toSQL({ includeOffset: false }),
      })
      .onConflict(['user_id', 'project_id'])
      .ignore()
    this.logger.success('Purchase recorded in the buyer library')
  }
}
