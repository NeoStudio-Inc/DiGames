import { args, BaseCommand } from '@adonisjs/core/ace'
import db from '@adonisjs/lucid/services/db'
import { grantLibraryLicense } from '#services/product_library'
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
    const granted = await db.transaction(async (trx) => {
      const locked = await Project.query({ client: trx })
        .where('id', project.id)
        .forUpdate()
        .firstOrFail()
      return grantLibraryLicense(trx, locked, user.id, 'purchase', reference)
    })
    if (!granted) {
      this.logger.error('The existing license is not active')
      this.exitCode = 1
      return
    }
    this.logger.success('Purchase recorded in the buyer library')
  }
}
