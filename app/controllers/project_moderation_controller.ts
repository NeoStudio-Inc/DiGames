import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import { Exception } from '@adonisjs/core/exceptions'
import { DateTime } from 'luxon'
import ProjectReview, { reviewStatuses } from '#models/project_review'
import UserReview from '#models/user_review'
import { moderateProjectValidator, projectMessages } from '#validators/project'

export default class ProjectModerationController {
  async index({ auth, inertia, params, request }: HttpContext) {
    const user = auth.getUserOrFail()
    if (!user.isModerator) throw new Exception('Доступ до модерації закрито.', { status: 403 })

    const search = String(request.input('q', '')).trim().slice(0, 120)
    const historyStatuses = reviewStatuses.filter((status) => status !== 'pending')
    const requestedStatus = request.input('status')
    const historyStatus = historyStatuses.find((value) => value === requestedStatus)
    const history =
      request.url().startsWith('/moderation/projects/history') ||
      !!historyStatus ||
      requestedStatus === 'all'
    const status = history ? (historyStatus ?? 'all') : 'pending'
    const projectId = Number(request.input('project'))
    const scopedProject = Number.isSafeInteger(projectId) && projectId > 0 ? projectId : null
    const page = Math.max(1, Math.min(10000, Math.trunc(Number(request.input('page', 1))) || 1))
    const query = ProjectReview.query()
      .preload('project', (project) => project.preload('owner'))
      .preload('reviewer')
    if (status === 'all') query.whereIn('status', historyStatuses)
    else query.where('status', status)
    if (scopedProject) query.where('projectId', scopedProject)
    if (search) {
      const pattern = `%${search}%`
      query.whereRaw(
        "(LOWER(JSON_EXTRACT(snapshot, '$.name')) LIKE LOWER(?) OR LOWER(JSON_EXTRACT(snapshot, '$.slug')) LIKE LOWER(?))",
        [pattern, pattern]
      )
    }
    if (history) query.orderBy('decidedAt', 'desc')
    const results = await query.orderBy('id', history ? 'desc' : 'asc').paginate(page, 20)
    const pending = await ProjectReview.query()
      .where('status', 'pending')
      .count('* as total')
      .firstOrFail()
    const pendingUserReviews = await UserReview.query()
      .where('status', 'pending')
      .preload('author')
      .preload('project')
      .orderBy('createdAt', 'asc')
      .limit(100)
    const selected = params.reviewId
      ? await ProjectReview.query()
          .where('id', params.reviewId)
          .preload('project', (project) => project.preload('owner'))
          .preload('reviewer')
          .firstOrFail()
      : null
    const format = (review: ProjectReview) => ({
      ...review.forModerator(),
      ownProject: review.project.ownerId === user.id,
    })
    const previous = selected
      ? await ProjectReview.query()
          .where('projectId', selected.projectId)
          .whereNot('id', selected.id)
          .whereIn('status', historyStatuses)
          .preload('reviewer')
          .orderBy('decidedAt', 'desc')
          .orderBy('id', 'desc')
      : []
    return inertia.render('project_moderation', {
      reviews: results.all().map(format),
      selected: selected && format(selected),
      pendingCount: Number(pending.$extras.total),
      history,
      previous: previous.map((review) => ({
        ...review.forDeveloper(),
        reviewer: review.reviewer?.fullName || review.reviewer?.email || null,
      })),
      filters: { status, search, projectId: scopedProject },
      pagination: { page: results.currentPage, pageSize: results.perPage, total: results.total },
      pendingUserReviews: pendingUserReviews.map((r) => r.forModeration()),
    })
  }

  async decide({ auth, params, request, response, session }: HttpContext) {
    const user = auth.getUserOrFail()
    if (!user.isModerator) throw new Exception('Доступ до модерації закрито.', { status: 403 })
    const review = await ProjectReview.query()
      .where('id', params.reviewId)
      .preload('project')
      .firstOrFail()
    if (review.project.ownerId === user.id)
      return response.forbidden('Власний проєкт перевіряє інший модератор.')

    const { decision, reason } = await request.validateUsing(moderateProjectValidator, {
      messagesProvider: projectMessages,
    })
    if (decision !== 'approved' && !reason) {
      session.flash('error', 'Вкажіть причину рішення для розробника.')
      return response.redirect().back()
    }
    const changed = await db.transaction(async (trx) => {
      const now = DateTime.utc().toSQL({ includeOffset: false })
      const updates =
        decision === 'approved'
          ? {
              status: 'published',
              published_at: trx.raw('COALESCE(published_at, ?)', [now]),
              published_name: review.snapshot.name,
              published_slug: review.snapshot.slug,
              published_kind: review.snapshot.kind,
              published_snapshot: JSON.stringify(review.snapshot),
              version: trx.raw('version + 1'),
              updated_at: now,
            }
          : {
              status: decision,
              version: trx.raw('version + 1'),
              updated_at: now,
            }
      const updated = await trx
        .from('projects')
        .where('id', review.projectId)
        .where('status', 'pending')
        .whereExists(
          trx.from('project_reviews').select('id').where('id', review.id).where('status', 'pending')
        )
        .update(updates)
      if (!updated) return false
      await trx
        .from('project_reviews')
        .where('id', review.id)
        .update({
          status: decision,
          reason: reason || null,
          reviewer_id: user.id,
          decided_at: now,
        })
      return true
    })
    if (changed) session.flash('success', 'Рішення збережено.')
    else session.flash('error', 'Заявку вже опрацьовано або відкликано.')
    return response
      .redirect()
      .toPath(
        changed ? `/moderation/projects/history/${review.id}` : `/moderation/projects/${review.id}`
      )
  }
}
