import type { HttpContext } from '@adonisjs/core/http'
import { Exception } from '@adonisjs/core/exceptions'
import db from '@adonisjs/lucid/services/db'
import vine from '@vinejs/vine'
import { DateTime } from 'luxon'
import User from '#models/user'
import Project from '#models/project'

const reasons = ['spam', 'harassment', 'hate', 'scam', 'privacy', 'other'] as const
const reportInput = vine.create({ reason: vine.enum(reasons) })
const projectReportInput = vine.create({
  reason: vine.enum([
    'malware',
    'broken_download',
    'misleading',
    'inappropriate',
    'other',
  ] as const),
  description: vine.string().trim().minLength(1).maxLength(2000),
})
const decisionInput = vine.create({
  decision: vine.enum(['dismiss', 'remove', 'remove_block'] as const),
  duration: vine.enum(['1', '7', '30', 'permanent'] as const).optional(),
})

export default class ContentReportsController {
  async store({ auth, params, request, response, session }: HttpContext) {
    const reporter = auth.getUserOrFail()
    const kind = params.kind
    const input =
      kind === 'project'
        ? await request.validateUsing(projectReportInput)
        : await request.validateUsing(reportInput)
    let authorId: number
    let snapshot: string
    if (kind === 'review') {
      const review = await db
        .from('user_reviews')
        .join('projects', 'projects.id', 'user_reviews.project_id')
        .where('user_reviews.id', params.id)
        .where('user_reviews.status', 'approved')
        .whereNotNull('projects.published_at')
        .whereNot('user_reviews.user_id', reporter.id)
        .select('user_reviews.user_id', 'user_reviews.body')
        .firstOrFail()
      authorId = review.user_id
      snapshot = review.body
    } else if (kind === 'message') {
      const message = await db
        .from('direct_messages')
        .where('id', params.id)
        .where('recipient_id', reporter.id)
        .whereNull('removed_at')
        .firstOrFail()
      authorId = message.sender_id
      snapshot = message.body
    } else if (kind === 'project') {
      const project = await Project.query()
        .where('id', params.id)
        .whereNotNull('publishedAt')
        .whereNot('ownerId', reporter.id)
        .firstOrFail()
      authorId = project.ownerId
      snapshot = project.forStorefront().name
    } else {
      throw new Exception('Тип скарги не знайдено.', { status: 404 })
    }
    await db
      .table('content_reports')
      .insert({
        reporter_id: reporter.id,
        author_id: authorId,
        kind,
        target_id: Number(params.id),
        reason: input.reason,
        description: 'description' in input ? input.description : null,
        snapshot,
        created_at: DateTime.utc().toSQL({ includeOffset: false }),
      })
      .onConflict(['reporter_id', 'kind', 'target_id'])
      .ignore()
    session.flash('success', 'Скаргу зареєстровано. Рішення ухвалить модератор.')
    return response.redirect().back()
  }

  async index({ auth, inertia, request }: HttpContext) {
    const moderator = auth.getUserOrFail()
    if (!moderator.isModerator) throw new Exception('Доступ закрито.', { status: 403 })
    const history = request.input('history') === '1'
    const page = Math.max(1, Math.trunc(Number(request.input('page', 1))) || 1)
    const reports = await db
      .from('content_reports as report')
      .join('users as author', 'author.id', 'report.author_id')
      .select('report.*', 'author.full_name as author_name')
      .if(
        history,
        (query) => query.whereNotNull('report.decided_at'),
        (query) => query.whereNull('report.decided_at')
      )
      .orderBy('report.id', history ? 'desc' : 'asc')
      .paginate(page, 25)
    const projects = await Project.query()
      .whereIn(
        'id',
        reports
          .all()
          .filter((report) => report.kind === 'project')
          .map((report) => Number(report.target_id))
      )
      .whereNotNull('publishedAt')
      .select('id', 'publishedSlug')
    const projectSlugs = new Map(projects.map((project) => [project.id, project.publishedSlug]))
    return inertia.render('moderation_reports', {
      reports: reports.all().map((row) => ({
        id: Number(row.id),
        kind: row.kind,
        reason: row.reason,
        snapshot: row.snapshot,
        description: row.description ?? null,
        projectSlug:
          row.kind === 'project' ? (projectSlugs.get(Number(row.target_id)) ?? null) : null,
        author: row.author_name || 'Гравець',
        decision: row.decision,
        duration: row.block_duration,
        canDecide:
          moderator.id !== Number(row.author_id) && moderator.id !== Number(row.reporter_id),
      })),
      history,
      page: reports.currentPage,
      lastPage: reports.lastPage,
    })
  }

  async decide({ auth, params, request, response, session }: HttpContext) {
    const moderator = auth.getUserOrFail()
    if (!moderator.isModerator) throw new Exception('Доступ закрито.', { status: 403 })
    const { decision, duration } = await request.validateUsing(decisionInput)
    if (decision === 'remove_block' && !duration) {
      session.flash('error', 'Оберіть строк блокування.')
      return response.redirect().back()
    }
    await db.transaction(async (trx) => {
      const report = await trx
        .from('content_reports')
        .where('id', params.id)
        .forUpdate()
        .firstOrFail()
      if ([Number(report.author_id), Number(report.reporter_id)].includes(moderator.id)) {
        throw new Exception('Цю скаргу має розглянути інший модератор.', { status: 403 })
      }
      if (report.decided_at) return
      if (report.kind === 'project' && decision !== 'dismiss') {
        throw new Exception('Для скарги на проєкт доступне лише закриття розгляду.', {
          status: 422,
        })
      }
      const now = DateTime.utc()
      const timestamp = now.toSQL({ includeOffset: false })
      if (decision !== 'dismiss') {
        const author = await User.query({ client: trx })
          .where('id', report.author_id)
          .forUpdate()
          .firstOrFail()
        if (report.kind === 'review') {
          await trx
            .from('user_reviews')
            .where('id', report.target_id)
            .where('user_id', author.id)
            .update({ status: 'removed', moderated_at: timestamp })
        } else {
          await trx
            .from('direct_messages')
            .where('id', report.target_id)
            .where('sender_id', author.id)
            .update({ removed_at: timestamp })
        }
        if (decision === 'remove_block') {
          if (duration === 'permanent') author.interactionBlockPermanent = true
          else if (!author.interactionBlockPermanent) {
            const until = now.plus({ days: Number(duration) })
            if (!author.interactionBlockUntil || author.interactionBlockUntil < until) {
              author.interactionBlockUntil = until
            }
          }
          await author.save()
        }
      }
      await trx
        .from('content_reports')
        .where('id', report.id)
        .update({
          decision,
          decided_at: timestamp,
          moderator_id: moderator.id,
          block_duration: decision === 'remove_block' ? duration : null,
        })
    })
    session.flash('success', 'Рішення щодо скарги збережено.')
    return response.redirect().back()
  }
}
