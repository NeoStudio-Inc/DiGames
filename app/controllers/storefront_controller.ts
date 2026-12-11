import type { HttpContext } from '@adonisjs/core/http'
import { DateTime } from 'luxon'
import Project from '#models/project'
import UserReview from '#models/user_review'
import ProjectRelease from '#models/project_release'
import ProductLicense from '#models/product_license'
import { sqlTime } from '#services/license_keys'
import { recordProjectView } from '#services/project_analytics'

export default class StorefrontController {
  async index({ auth, inertia, request, params }: HttpContext) {
    const section = request.url().split('/')[1]
    const search = String(request.input('q', '')).trim().slice(0, 120)
    const page = Math.max(1, Math.min(10000, Math.trunc(Number(request.input('page', 1))) || 1))
    const query = Project.query().whereNotNull('publishedAt')
    if (params.project) {
      const project = await query.where('publishedSlug', params.project).firstOrFail()
      await recordProjectView(project.id).catch(() => {})
      const selected = project.forStorefront()
      const license =
        auth.user &&
        (await ProductLicense.query()
          .where('userId', auth.user.id)
          .where('projectId', project.id)
          .first())
      const downloads = await ProjectRelease.query()
        .where('projectId', project.id)
        .where('status', 'active')
        .whereIn('platform', selected.metadata.platforms)
        .orderBy('id', 'desc')
      const reviews = await UserReview.query()
        .where('projectId', project.id)
        .where('status', 'approved')
        .preload('author')
        .orderBy('createdAt', 'desc')
        .limit(50)
      const myReview = auth.user
        ? await UserReview.query()
            .where('projectId', project.id)
            .where('userId', auth.user.id)
            .preload('author')
            .first()
        : null
      const ratings = await UserReview.query()
        .where('projectId', project.id)
        .where('status', 'approved')
        .avg('rating as average')
        .count('* as total')
        .firstOrFail()
      const totalReviews = Number(ratings.$extras.total)
      const avgRating = totalReviews ? Math.round(Number(ratings.$extras.average) * 10) / 10 : null
      return inertia.render('home', {
        projects: [],
        selected,
        hasLicense: license?.effectiveStatus === 'active',
        downloads: downloads.map((release) => release.forStorefront()),
        reportProjectId: auth.user?.id === project.ownerId ? null : project.id,
        search: '',
        page: 1,
        lastPage: 1,
        reviews: reviews.map((r) => r.forStorefront()),
        myReview: myReview ? myReview.forStorefront() : null,
        avgRating,
        totalReviews,
      })
    }
    if (section === 'games' || section === 'apps')
      query.where('publishedKind', section === 'games' ? 'game' : 'app')
    if (section === 'sales') {
      const nowSql = sqlTime(DateTime.utc())
      query
        .where('distribution', 'paid')
        .where('discountPercent', '>', 0)
        .where((builder) =>
          builder.whereNull('discountEndsAt').orWhere('discountEndsAt', '>', nowSql)
        )
    }
    if (search) {
      const pattern = `%${search.replace(/[!%_]/g, '!$&')}%`
      query.whereRaw(
        "(LOWER(published_name) LIKE LOWER(?) ESCAPE '!' OR LOWER(published_slug) LIKE LOWER(?) ESCAPE '!')",
        [pattern, pattern]
      )
    }
    const results = await query
      .orderBy('publishedAt', 'desc')
      .orderBy('id', 'desc')
      .paginate(page, 24)
    return inertia.render('home', {
      projects: results.all().map((project) => project.forStorefront()),
      selected: null,
      hasLicense: false,
      downloads: [],
      reportProjectId: null,
      search,
      page: results.currentPage,
      lastPage: results.lastPage,
      reviews: [],
      myReview: null,
      avgRating: null,
      totalReviews: 0,
    })
  }
}
