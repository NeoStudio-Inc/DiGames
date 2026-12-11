import type { HttpContext } from '@adonisjs/core/http'
import Project from '#models/project'

export default class StorefrontController {
  async index({ inertia, request, params }: HttpContext) {
    const section = request.url().split('/')[1]
    const search = String(request.input('q', '')).trim().slice(0, 120)
    const page = Math.max(1, Math.min(10000, Math.trunc(Number(request.input('page', 1))) || 1))
    const query = Project.query().where('status', 'published')
    if (params.project) {
      const project = await query.where('slug', params.project).firstOrFail()
      return inertia.render('home', {
        projects: [],
        selected: project.forStorefront(),
        search: '',
        page: 1,
        lastPage: 1,
      })
    }
    if (section === 'games' || section === 'apps')
      query.where('kind', section === 'games' ? 'game' : 'app')
    if (search) {
      query.where((fields) =>
        fields.whereLike('name', `%${search}%`).orWhereLike('slug', `%${search}%`)
      )
    }
    const results = await query
      .orderBy('publishedAt', 'desc')
      .orderBy('id', 'desc')
      .paginate(page, 24)
    return inertia.render('home', {
      projects: results.all().map((project) => project.forStorefront()),
      selected: null,
      search,
      page: results.currentPage,
      lastPage: results.lastPage,
    })
  }
}
