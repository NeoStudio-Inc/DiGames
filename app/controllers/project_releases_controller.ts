import type { HttpContext } from '@adonisjs/core/http'
import { Exception } from '@adonisjs/core/exceptions'
import db from '@adonisjs/lucid/services/db'
import vine from '@vinejs/vine'
import { DateTime } from 'luxon'
import Project from '#models/project'
import ProductLicense from '#models/product_license'
import ProjectRelease, { releaseChannels } from '#models/project_release'

const text = (max: number) => vine.string().trim().minLength(1).maxLength(max)
const submit = vine.create({
  platform: text(60),
  channel: vine.enum(releaseChannels),
  version: text(64),
  title: text(120),
  notes: text(6000),
  downloadUrl: text(2048).url({
    protocols: ['https'],
    require_protocol: true,
    disallow_auth: true,
  }),
  moderatorNote: vine.string().trim().maxLength(3000).nullable().optional(),
})
const moderation = vine.create({
  decision: vine.enum(['approve', 'reject'] as const),
  note: vine.string().trim().maxLength(2000).nullable().optional(),
})
const change = vine.create({ action: vine.enum(['rollback', 'withdraw'] as const) })
const versionsPath = (id: number) => `/developers/console/projects/${id}/versions`

export default class ProjectReleasesController {
  async store({ auth, params, request, response, session }: HttpContext) {
    const owner = auth.getUserOrFail()
    const input = await request.validateUsing(submit)
    const issue = await db.transaction(async (trx) => {
      const project = await Project.query({ client: trx })
        .where('id', params.id)
        .where('ownerId', owner.id)
        .forUpdate()
        .firstOrFail()
      if (!project.metadata.platforms.includes(input.platform))
        return 'Оберіть платформу з метаданих проєкту.'
      const branch = ProjectRelease.query({ client: trx })
        .where('projectId', project.id)
        .where('platform', input.platform)
        .where('channel', input.channel)
      if (await branch.clone().where('status', 'pending').first())
        return 'Для цієї гілки вже є реліз на модерації.'
      if (
        await branch
          .clone()
          .where('version', input.version)
          .whereNotIn('status', ['rejected', 'withdrawn'])
          .first()
      ) {
        return 'Ця версія вже була опублікована або перебуває в історії гілки.'
      }
      await ProjectRelease.create(
        {
          ...input,
          projectId: project.id,
          status: 'pending',
          moderatorNote: input.moderatorNote || null,
        },
        { client: trx }
      )
      return null
    })
    session.flash(issue ? 'error' : 'success', issue ?? 'Реліз надіслано на модерацію.')
    return response.redirect().toPath(versionsPath(Number(params.id)))
  }

  async change({ auth, params, request, response, session }: HttpContext) {
    const owner = auth.getUserOrFail()
    const { action } = await request.validateUsing(change)
    const changed = await db.transaction(async (trx) => {
      const project = await Project.query({ client: trx })
        .where('id', params.id)
        .where('ownerId', owner.id)
        .forUpdate()
        .firstOrFail()
      const release = await ProjectRelease.query({ client: trx })
        .where('projectId', project.id)
        .where('id', params.releaseId)
        .firstOrFail()
      if (action === 'withdraw') {
        if (release.status !== 'pending') return false
        await release
          .merge({ status: 'withdrawn', decidedAt: DateTime.utc(), moderatorNote: null })
          .save()
        return true
      }
      if (release.status !== 'active') return false
      const previous = await ProjectRelease.query({ client: trx })
        .where('projectId', project.id)
        .where('platform', release.platform)
        .where('channel', release.channel)
        .where('status', 'previous')
        .first()
      if (!previous) return false
      await release.merge({ status: 'rolled_back' }).save()
      await previous.merge({ status: 'active' }).save()
      return true
    })
    session.flash(
      changed ? 'success' : 'error',
      changed
        ? action === 'rollback'
          ? 'Попередній реліз знову доступний.'
          : 'Заявку на реліз відкликано.'
        : 'Ця дія вже недоступна. Перевірте стан гілки.'
    )
    return response.redirect().toPath(versionsPath(Number(params.id)))
  }

  async moderation({ auth, inertia, request }: HttpContext) {
    const moderator = auth.getUserOrFail()
    if (!moderator.isModerator) throw new Exception('Доступ закрито.', { status: 403 })
    const page = Math.min(10000, Math.max(1, Math.trunc(Number(request.input('page', 1))) || 1))
    const results = await ProjectRelease.query()
      .where('status', 'pending')
      .preload('project')
      .orderBy('id')
      .paginate(page, 25)
    return inertia.render('moderation_releases', {
      releases: results.all().map((release) => ({
        ...release.forConsole(),
        projectName: release.project.name,
        projectId: release.projectId,
        downloadUrl: release.downloadUrl,
        moderatorNote: release.moderatorNote,
        canDecide: moderator.id !== release.project.ownerId,
      })),
      page: results.currentPage,
      lastPage: results.lastPage,
    })
  }

  async decide({ auth, params, request, response, session }: HttpContext) {
    const user = auth.getUserOrFail()
    if (!user.isModerator) throw new Exception('Доступ закрито.', { status: 403 })
    const { decision, note } = await request.validateUsing(moderation)
    const record = await ProjectRelease.findOrFail(params.releaseId)
    const issue = await db.transaction(async (trx) => {
      const project = await Project.query({ client: trx })
        .where('id', record.projectId)
        .forUpdate()
        .firstOrFail()
      if (project.ownerId === user.id)
        throw new Exception('Цей реліз має перевірити інший модератор.', { status: 403 })
      const release = await ProjectRelease.query({ client: trx })
        .where('id', record.id)
        .firstOrFail()
      if (release.status !== 'pending') return 'Рішення щодо цього релізу вже ухвалено.'
      if (decision === 'approve') {
        if (!project.metadata.platforms.includes(release.platform))
          return 'Платформу прибрано з метаданих проєкту.'
        const branch = trx.from('project_releases').where({
          project_id: project.id,
          platform: release.platform,
          channel: release.channel,
        })
        await branch.clone().where('status', 'previous').update({ status: 'archived' })
        await branch.clone().where('status', 'active').update({ status: 'previous' })
      }
      await release
        .merge({
          status: decision === 'approve' ? 'active' : 'rejected',
          reviewerId: user.id,
          decidedAt: DateTime.utc(),
          decisionNote: note || null,
          moderatorNote: null,
        })
        .save()
      return null
    })
    session.flash(issue ? 'error' : 'success', issue ?? 'Рішення щодо релізу збережено.')
    return response.redirect().toPath('/moderation/releases')
  }

  async download({ auth, params, response }: HttpContext) {
    const project = await Project.query()
      .where('publishedSlug', params.project)
      .whereNotNull('publishedAt')
      .firstOrFail()
    const platforms = project.forStorefront().metadata.platforms
    if (project.distribution === 'paid') {
      const license =
        auth.user &&
        (await ProductLicense.query()
          .where('userId', auth.user.id)
          .where('projectId', project.id)
          .first())
      if (!license || license.effectiveStatus !== 'active') {
        throw new Exception('Для завантаження потрібна активна ліцензія.', { status: 403 })
      }
    }
    const release = await ProjectRelease.query()
      .where('projectId', project.id)
      .where('id', params.releaseId)
      .where('status', 'active')
      .whereIn('platform', platforms)
      .firstOrFail()
    response.header('Cache-Control', 'no-store')
    return response.redirect().toPath(release.downloadUrl)
  }
}
