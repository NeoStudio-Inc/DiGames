import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'
import ProjectReview, { reviewStatuses } from '#models/project_review'
import { moderateProjectValidator, projectMessages } from '#validators/project'

export default class ProjectModerationController {
  async index({ auth, inertia, params, request, response }: HttpContext) {
    const user = auth.getUserOrFail()
    if (!user.isModerator) return response.forbidden('Доступ до модерації закрито.')

    const search = String(request.input('q', '')).trim().slice(0, 120)
    const filter = request.input('status', 'pending')
    const status =
      reviewStatuses.find((value) => value === filter) ?? (filter === 'all' ? 'all' : 'pending')
    const page = Math.max(1, Math.min(10000, Math.trunc(Number(request.input('page', 1))) || 1))
    const query = ProjectReview.query()
      .preload('project', (project) => project.preload('owner'))
      .preload('reviewer')
    if (status !== 'all') query.where('status', status)
    if (search) {
      query.whereHas('project', (project) => {
        project.where((fields) =>
          fields.whereLike('name', `%${search}%`).orWhereLike('slug', `%${search}%`)
        )
      })
    }
    const results = await query
      .orderBy('id', status === 'pending' ? 'asc' : 'desc')
      .paginate(page, 20)
    const pending = await ProjectReview.query()
      .where('status', 'pending')
      .count('* as total')
      .firstOrFail()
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
    return inertia.render('project_moderation', {
      reviews: results.all().map(format),
      selected: selected && format(selected),
      pendingCount: Number(pending.$extras.total),
      filters: { status, search },
      pagination: { page: results.currentPage, pageSize: results.perPage, total: results.total },
    })
  }

  async decide({ auth, params, request, response, session }: HttpContext) {
    const user = auth.getUserOrFail()
    if (!user.isModerator) return response.forbidden('Доступ до модерації закрито.')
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
      const updated = await trx
        .from('projects')
        .where('id', review.projectId)
        .where('status', 'pending')
        .whereExists(
          trx.from('project_reviews').select('id').where('id', review.id).where('status', 'pending')
        )
        .update({
          status: decision === 'approved' ? 'published' : decision,
          published_at: decision === 'approved' ? now : null,
          version: trx.raw('version + 1'),
          updated_at: now,
        })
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
    return response.redirect().toPath(`/moderation/projects/${review.id}`)
  }
}
