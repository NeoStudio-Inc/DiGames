import type { HttpContext } from '@adonisjs/core/http'
import { DateTime } from 'luxon'
import { Exception } from '@adonisjs/core/exceptions'
import db from '@adonisjs/lucid/services/db'
import Project from '#models/project'
import User from '#models/user'
import UserReview, { isSpam } from '#models/user_review'
import {
  createReviewValidator,
  moderateReviewValidator,
  replyReviewValidator,
  reviewMessages,
  updateReviewValidator,
} from '#validators/user_review'

export default class UserReviewsController {
  async store({ auth, params, request, response, session }: HttpContext) {
    const user = auth.getUserOrFail()
    const project = await Project.query()
      .whereNotNull('publishedAt')
      .where('publishedSlug', params.project)
      .firstOrFail()

    const { rating, body } = await request.validateUsing(createReviewValidator, {
      messagesProvider: reviewMessages,
    })
    const status = isSpam(body) ? 'pending' : 'approved'
    const saved = await db.transaction(async (trx) => {
      const author = await User.query({ client: trx })
        .where('id', user.id)
        .forUpdate()
        .firstOrFail()
      if (author.interactionsBlocked) return false
      const existing = await UserReview.query({ client: trx })
        .where('projectId', project.id)
        .where('userId', author.id)
        .first()
      if (existing) return false
      await UserReview.create(
        { projectId: project.id, userId: author.id, rating, body, status },
        { client: trx }
      )
      return true
    })
    if (!saved) {
      session.flash('error', 'Відгук уже існує або публікація відгуків недоступна.')
      return response.redirect().back()
    }
    session.flash(
      'success',
      status === 'pending' ? 'Відгук надіслано на перевірку модератором.' : 'Відгук опубліковано.'
    )
    return response.redirect().back()
  }

  async update({ auth, params, request, response, session }: HttpContext) {
    const user = auth.getUserOrFail()
    const project = await Project.query()
      .whereNotNull('publishedAt')
      .where('publishedSlug', params.project)
      .firstOrFail()

    const { rating, body } = await request.validateUsing(updateReviewValidator, {
      messagesProvider: reviewMessages,
    })
    const status = isSpam(body) ? 'pending' : 'approved'
    const updated = await db.transaction(async (trx) => {
      const author = await User.query({ client: trx })
        .where('id', user.id)
        .forUpdate()
        .firstOrFail()
      if (author.interactionsBlocked) return false
      const review = await UserReview.query({ client: trx })
        .where('projectId', project.id)
        .where('userId', author.id)
        .firstOrFail()
      if (review.rating === rating && review.body === body) return true
      if (review.status === 'removed') {
        review.reply = null
        review.repliedAt = null
      }
      await review.merge({ rating, body, status, moderatedAt: null }).save()
      return true
    })
    if (!updated) {
      session.flash('error', 'Редагування відгуків тимчасово або безстроково обмежено.')
      return response.redirect().back()
    }

    session.flash(
      'success',
      status === 'pending' ? 'Відгук оновлено та надіслано на перевірку.' : 'Відгук оновлено.'
    )
    return response.redirect().back()
  }

  async reply({ auth, params, request, response, session }: HttpContext) {
    const user = auth.getUserOrFail()
    if (user.interactionsBlocked)
      throw new Exception('Відповіді на відгуки обмежено.', { status: 403 })
    const project = await Project.query()
      .where('id', params.id)
      .where('ownerId', user.id)
      .firstOrFail()

    const review = await UserReview.query()
      .where('id', params.reviewId)
      .where('projectId', project.id)
      .whereNot('status', 'removed')
      .firstOrFail()

    const { reply } = await request.validateUsing(replyReviewValidator, {
      messagesProvider: reviewMessages,
    })
    review.reply = reply || null
    review.repliedAt = reply ? DateTime.utc() : null
    await review.save()

    session.flash('success', reply ? 'Відповідь збережено.' : 'Відповідь видалено.')
    return response.redirect().back()
  }

  async decide({ auth, params, request, response, session }: HttpContext) {
    const user = auth.getUserOrFail()
    if (!user.isModerator) throw new Exception('Доступ до модерації закрито.', { status: 403 })

    const review = await UserReview.query()
      .where('id', params.reviewId)
      .where('status', 'pending')
      .firstOrFail()

    const { decision } = await request.validateUsing(moderateReviewValidator, {
      messagesProvider: reviewMessages,
    })
    review.status = decision
    review.moderatedAt = DateTime.utc()
    await review.save()

    session.flash('success', decision === 'approved' ? 'Відгук схвалено.' : 'Відгук відхилено.')
    return response.redirect().back()
  }
}
