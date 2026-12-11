import type { HttpContext } from '@adonisjs/core/http'
import { DateTime } from 'luxon'
import Project from '#models/project'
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

    const existing = await UserReview.query()
      .where('projectId', project.id)
      .where('userId', user.id)
      .first()
    if (existing) {
      session.flash('error', 'Ви вже залишили відгук на цей проєкт. Ви можете його відредагувати.')
      return response.redirect().back()
    }

    const { rating, body } = await request.validateUsing(createReviewValidator, {
      messagesProvider: reviewMessages,
    })
    const status = isSpam(body) ? 'pending' : 'approved'
    await UserReview.create({
      projectId: project.id,
      userId: user.id,
      rating,
      body,
      status,
    })
    session.flash(
      'success',
      status === 'pending'
        ? 'Відгук надіслано на перевірку модератором.'
        : 'Відгук опубліковано.'
    )
    return response.redirect().back()
  }

  async update({ auth, params, request, response, session }: HttpContext) {
    const user = auth.getUserOrFail()
    const project = await Project.query()
      .whereNotNull('publishedAt')
      .where('publishedSlug', params.project)
      .firstOrFail()

    const review = await UserReview.query()
      .where('projectId', project.id)
      .where('userId', user.id)
      .firstOrFail()

    const { rating, body } = await request.validateUsing(updateReviewValidator, {
      messagesProvider: reviewMessages,
    })
    if (review.rating === rating && review.body === body) {
      return response.redirect().back()
    }
    const status = isSpam(body) ? 'pending' : 'approved'
    review.rating = rating
    review.body = body
    review.status = status
    await review.save()

    session.flash(
      'success',
      status === 'pending' ? 'Відгук оновлено та надіслано на перевірку.' : 'Відгук оновлено.'
    )
    return response.redirect().back()
  }

  async reply({ auth, params, request, response, session }: HttpContext) {
    const user = auth.getUserOrFail()
    const project = await Project.query()
      .where('id', params.id)
      .where('ownerId', user.id)
      .firstOrFail()

    const review = await UserReview.query()
      .where('id', params.reviewId)
      .where('projectId', project.id)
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
    if (!user.isModerator) return response.forbidden('Доступ до модерації закрито.')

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
