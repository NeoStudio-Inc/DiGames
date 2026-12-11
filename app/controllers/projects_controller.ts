import { randomUUID } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'
import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import { ValidationError } from '@vinejs/vine'
import { DateTime } from 'luxon'
import Project, {
  editableProjectStatuses,
  projectMediaUrls,
  submittableProjectStatuses,
  type ProjectMetadata,
  type ProjectSnapshot,
} from '#models/project'
import ProjectReview from '#models/project_review'
import ProjectRelease from '#models/project_release'
import { listOAuthClients } from '#controllers/dgames_id_controller'
import { listKeys } from '#controllers/license_keys_controller'
import UserReview from '#models/user_review'
import { getProjectAnalytics, normalizeAnalyticsPeriod } from '#services/project_analytics'
import { listProjectLicenses, listProjectUsers } from '#services/project_audience'
import { cleanupSupersededProjectMedia } from '#services/project_media'
import {
  createProjectValidator,
  projectMessages,
  transitionProjectValidator,
  updateProjectPricingValidator,
  updateProjectValidator,
  validateProjectCatalog,
} from '#validators/project'
import {
  ageRatings,
  languages,
  maxGenres,
  platforms,
  projectCatalog,
} from '#validators/project_catalog'

const projectsPath = '/developers/console/projects'
const messagesProvider = projectMessages
type ProjectInput = Omit<Awaited<ReturnType<typeof updateProjectValidator.validate>>, 'version'>

function canRepublish(project: Project, reviews: ProjectReview[]) {
  const decision = reviews.find((review) => !['pending', 'withdrawn'].includes(review.status))
  return decision?.status === 'approved' && isDeepStrictEqual(decision.snapshot, project.snapshot())
}

function projectData(
  { name, slug, kind, summary, description, studio, category, ...input }: ProjectInput,
  existing?: ProjectMetadata
) {
  const metadata: ProjectMetadata = {
    summary,
    description,
    studio,
    category,
    genres: input.genres ?? [],
    platforms: input.platforms ?? [],
    languages: input.languages ?? [],
    ageRating: input.ageRating ?? null,
    website: input.website ?? null,
    supportEmail: input.supportEmail ?? null,
    iconUrl: existing?.iconUrl ?? null,
    coverUrl: existing?.coverUrl ?? null,
    bannerUrl: existing?.bannerUrl ?? null,
    screenshotUrls: existing?.screenshotUrls ?? [],
    trailerUrl: existing?.trailerUrl ?? null,
  }
  return { name, slug, kind, metadata }
}

function duplicateSlug(error: unknown) {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error.code === 'ER_DUP_ENTRY' || error.code === 'SQLITE_CONSTRAINT_UNIQUE')
  )
}

function publishedColumns(snapshot: ProjectSnapshot) {
  return {
    published_name: snapshot.name,
    published_slug: snapshot.slug,
    published_kind: snapshot.kind,
    published_snapshot: JSON.stringify(snapshot),
  }
}

function clearedPublishedColumns() {
  return {
    published_at: null,
    published_name: null,
    published_slug: null,
    published_kind: null,
    published_snapshot: null,
  }
}

export default class ProjectsController {
  async console({ auth, inertia, params, request }: HttpContext) {
    const owner = auth.getUserOrFail()
    const route = request.url().split('?')[0].replace(/\/$/, '')
    const projects = await Project.query().where('ownerId', owner.id).orderBy('updatedAt', 'desc')
    const project = params.id ? projects.find((item) => item.id === Number(params.id)) : undefined
    const reviews = project
      ? await ProjectReview.query().where('projectId', project.id).orderBy('id', 'desc')
      : []
    const userReviews = project
      ? await UserReview.query()
          .where('projectId', project.id)
          .preload('author')
          .orderBy('createdAt', 'desc')
      : []
    const releases =
      project && route.endsWith('/versions')
        ? await ProjectRelease.query().where('projectId', project.id).orderBy('id', 'desc')
        : []
    const projectLicenses =
      project && route.endsWith('/licenses') ? await listProjectLicenses(project.id) : null
    const projectUsers =
      project && route.endsWith('/users') ? await listProjectUsers(project.id) : null
    const isAnalyticsRoute =
      !!project &&
      (route.endsWith('/analytics') ||
        route.endsWith('/analytics/sales') ||
        route.endsWith('/analytics/audience'))
    const projectAnalytics = isAnalyticsRoute
      ? await getProjectAnalytics(project.id, normalizeAnalyticsPeriod(request.input('days')))
      : null

    return inertia.render('developer_console', {
      projects: projects.map((item) => item.forDeveloper()),
      project: project?.forDeveloper() ?? null,
      catalog: project
        ? { ageRatings, languages, maxGenres, platforms, kinds: projectCatalog }
        : null,
      reviews: reviews.map((review) => review.forDeveloper()),
      canRepublish: !!project && canRepublish(project, reviews),
      canModerate: owner.isModerator,
      userReviews: userReviews.map((r) => r.forStorefront()),
      releases: releases.map((release) => release.forConsole()),
      oauthClients:
        project && route.endsWith('/dgames-id') ? await listOAuthClients(project.id) : [],
      licenseKeys: project && route.endsWith('/license-keys') ? await listKeys(project.id) : [],
      canGenerateKeys: project?.distribution === 'paid',
      projectLicenses,
      projectUsers,
      projectAnalytics,
    })
  }

  async store({ auth, request, response, session }: HttpContext) {
    const owner = auth.getUserOrFail()
    const input = await request.validateUsing(createProjectValidator, { messagesProvider })
    const distribution = input.distribution ?? 'free'
    if (distribution === 'paid' && (!input.priceUah || input.priceUah < 1)) {
      throw new ValidationError([
        {
          field: 'priceUah',
          rule: 'required',
          message: 'Для платного проєкту вкажіть ціну в гривнях (від 1 грн).',
        },
      ])
    }
    try {
      const project = await Project.create({
        ...projectData({
          name: input.name,
          kind: input.kind,
          slug: 'project-' + randomUUID(),
          summary: '',
          description: '',
          studio: '',
          category: '',
        }),
        ownerId: owner.id,
        distribution,
        priceUah: distribution === 'paid' ? input.priceUah! : 0,
        discountPercent: 0,
        discountEndsAt: null,
        status: 'draft',
        version: 1,
      })
      session.flash('success', 'Чернетку проєкту створено.')
      return response.redirect().toPath(`${projectsPath}/${project.id}`)
    } catch (error) {
      if (!duplicateSlug(error)) throw error
      session.flash('error', 'Цю адресу вже зайнято. Виберіть іншу.')
      return response.redirect().back()
    }
  }

  async updatePricing({ auth, params, request, response, session }: HttpContext) {
    const owner = auth.getUserOrFail()
    const project = await Project.query()
      .where('id', params.id)
      .where('ownerId', owner.id)
      .firstOrFail()
    if (project.distribution !== 'paid') {
      session.flash('error', 'Ціну та знижки можна налаштовувати лише для платних проєктів.')
      return response.redirect().toPath(`${projectsPath}/${project.id}/store`)
    }
    const input = await request.validateUsing(updateProjectPricingValidator, { messagesProvider })
    let discountEndsAt: DateTime | null = null
    if (input.discountPercent > 0 && input.discountEndsAt) {
      const raw = input.discountEndsAt.trim()
      const parsed = /^\d{4}-\d{2}-\d{2}$/.test(raw)
        ? DateTime.fromISO(raw, { zone: 'utc' }).endOf('day')
        : DateTime.fromISO(raw, { zone: 'utc' })
      if (!parsed.isValid || parsed <= DateTime.utc()) {
        throw new ValidationError([
          {
            field: 'discountEndsAt',
            rule: 'future',
            message: 'Дата завершення знижки має бути в майбутньому.',
          },
        ])
      }
      discountEndsAt = parsed
    }
    project.priceUah = input.priceUah
    project.discountPercent = input.discountPercent
    project.discountEndsAt = input.discountPercent > 0 ? discountEndsAt : null
    await project.save()
    session.flash('success', 'Ціну та знижку збережено.')
    return response.redirect().toPath(`${projectsPath}/${project.id}/store`)
  }

  async update({ auth, params, request, response, session }: HttpContext) {
    const owner = auth.getUserOrFail()
    const project = await Project.query()
      .where('id', params.id)
      .where('ownerId', owner.id)
      .firstOrFail()
    const input = await request.validateUsing(updateProjectValidator, { messagesProvider })
    validateProjectCatalog(input, project)
    const data = projectData(input, project.metadata)
    const conflict = await db
      .from('projects')
      .whereNot('id', project.id)
      .where((query) => query.where('slug', data.slug).orWhere('published_slug', data.slug))
      .first()
    if (conflict) {
      session.flash('error', 'Цю адресу вже зайнято. Виберіть іншу.')
      return response.redirect().toPath(`${projectsPath}/${project.id}/store`)
    }
    const nextStatus = project.nextEditableStatus(data)
    try {
      const changed =
        input.version === project.version &&
        (await db
          .from('projects')
          .where('id', project.id)
          .where('version', input.version)
          .whereIn('status', editableProjectStatuses)
          .update({
            name: data.name,
            slug: data.slug,
            kind: data.kind,
            metadata: JSON.stringify(data.metadata),
            status: nextStatus,
            version: input.version + 1,
            updated_at: DateTime.utc().toSQL({ includeOffset: false }),
          }))
      if (!changed) {
        session.flash(
          'error',
          'Проєкт змінився або заблокований для редагування. Спробуйте ще раз.'
        )
      } else {
        session.flash(
          'success',
          project.publishedAt && nextStatus !== 'published'
            ? 'Зміни збережено у чернетку. Опублікована версія у вітрині не змінилася.'
            : 'Інформацію про проєкт збережено.'
        )
      }
    } catch (error) {
      if (!duplicateSlug(error)) throw error
      session.flash('error', 'Цю адресу вже зайнято. Виберіть іншу.')
    }
    return response.redirect().toPath(`${projectsPath}/${project.id}/store`)
  }

  async transition({ auth, logger, params, request, response, session }: HttpContext) {
    const owner = auth.getUserOrFail()
    const project = await Project.query()
      .where('id', params.id)
      .where('ownerId', owner.id)
      .firstOrFail()
    const { version, action } = await request.validateUsing(transitionProjectValidator)
    const reviews =
      action === 'submit' && version === project.version
        ? await ProjectReview.query()
            .where('projectId', project.id)
            .whereNotIn('status', ['pending', 'withdrawn'])
            .orderBy('id', 'desc')
            .limit(1)
        : []
    const matchesLive =
      project.publishedSnapshot !== null &&
      isDeepStrictEqual(project.publishedSnapshot, project.snapshot())
    const republish = matchesLive || canRepublish(project, reviews)
    const { summary, description, studio, category } = project.metadata
    if (
      action === 'submit' &&
      !republish &&
      ![summary, description, studio, category].every((value) => value.trim())
    ) {
      session.flash('error', 'Заповніть інформацію про проєкт перед надсиланням на модерацію.')
      return response.redirect().toPath(`${projectsPath}/${project.id}/publication`)
    }
    if (action === 'discard' && !project.publishedSnapshot) {
      session.flash('error', 'Немає опублікованої версії для відновлення.')
      return response.redirect().toPath(`${projectsPath}/${project.id}/publication`)
    }
    const changed =
      version === project.version &&
      (await db.transaction(async (trx) => {
        const now = DateTime.utc()
        const nowSql = now.toSQL({ includeOffset: false })
        const query = trx.from('projects').where('id', project.id).where('version', version)

        if (action === 'submit') {
          const snapshot = project.snapshot()
          const updated = await query.whereIn('status', submittableProjectStatuses).update(
            republish
              ? {
                  status: 'published',
                  version: version + 1,
                  published_at: trx.raw('COALESCE(published_at, ?)', [nowSql]),
                  ...publishedColumns(snapshot),
                  updated_at: nowSql,
                }
              : {
                  status: 'pending',
                  version: version + 1,
                  updated_at: nowSql,
                }
          )
          if (!updated) return false
          if (!republish) {
            await ProjectReview.create(
              { projectId: project.id, status: 'pending', snapshot },
              { client: trx }
            )
          }
          return true
        }

        if (action === 'withdraw') {
          const updated = await query.where('status', 'pending').update({
            status: matchesLive ? 'published' : 'draft',
            version: version + 1,
            updated_at: nowSql,
          })
          if (!updated) return false
          await trx
            .from('project_reviews')
            .where('project_id', project.id)
            .where('status', 'pending')
            .update({ status: 'withdrawn', decided_at: nowSql })
          return true
        }

        if (action === 'unpublish') {
          const nextStatus =
            project.status === 'published' || project.status === 'pending'
              ? 'draft'
              : project.status
          const updated = await query.whereNotNull('published_at').update({
            status: nextStatus,
            version: version + 1,
            ...clearedPublishedColumns(),
            updated_at: nowSql,
          })
          if (!updated) return false
          if (project.status === 'pending') {
            await trx
              .from('project_reviews')
              .where('project_id', project.id)
              .where('status', 'pending')
              .update({ status: 'withdrawn', decided_at: nowSql })
          }
          return true
        }

        const live = project.publishedSnapshot!
        const updated = await query
          .whereNotNull('published_at')
          .whereIn('status', submittableProjectStatuses)
          .update({
            name: live.name,
            slug: live.slug,
            kind: live.kind,
            metadata: JSON.stringify(live.metadata),
            status: 'published',
            version: version + 1,
            updated_at: nowSql,
          })
        return Boolean(updated)
      }))
    if (changed && action === 'discard' && project.publishedSnapshot) {
      await cleanupSupersededProjectMedia(
        project.id,
        projectMediaUrls(project.metadata),
        projectMediaUrls(project.publishedSnapshot.metadata),
        logger
      )
    }
    const feedback = {
      submit: republish
        ? project.publishedAt
          ? 'Опубліковану версію збережено.'
          : 'Проєкт знову опубліковано.'
        : project.publishedAt
          ? 'Оновлення надіслано на модерацію. Попередня версія залишається у вітрині.'
          : 'Проєкт надіслано на модерацію.',
      withdraw: project.publishedAt
        ? 'Заявку на оновлення відкликано. Поточна версія залишається у вітрині.'
        : 'Заявку відкликано. Проєкт знову в чернетках.',
      unpublish: 'Проєкт знято з публікації.',
      discard: 'Чернетку повернуто до поточної опублікованої версії.',
    }
    if (changed) session.flash('success', feedback[action])
    else session.flash('error', 'Стан проєкту змінився. Перевірте актуальний статус.')
    return response.redirect().toPath(`${projectsPath}/${project.id}/publication`)
  }
}
