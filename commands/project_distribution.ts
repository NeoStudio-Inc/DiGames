import { args, BaseCommand } from '@adonisjs/core/ace'
import Project from '#models/project'

export default class ProjectDistribution extends BaseCommand {
  static commandName = 'project:distribution'
  static description = 'Set the distribution mode for a published product'
  static options = { startApp: true }

  @args.string()
  declare slug: string

  @args.string()
  declare mode: string

  async run() {
    const mode = this.mode
    const project = await Project.findBy('publishedSlug', this.slug)
    if (!project || (mode !== 'free' && mode !== 'paid')) {
      this.logger.error('Specify a published project slug and either free or paid')
      this.exitCode = 1
      return
    }
    await project.merge({ distribution: mode }).save()
    this.logger.success('Distribution mode saved')
  }
}
