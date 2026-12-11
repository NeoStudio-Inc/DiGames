import { randomUUID } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'
import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'
import Project, { editableProjectStatuses, type ProjectMetadata } from '#models/project'
import ProjectReview from '#models/project_review'
import {
  createProjectValidator,
  projectMessages,
  transitionProjectValidator,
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

export default class ProjectsController {
  async console({ auth, inertia, params }: HttpContext) {
    const owner = auth.getUserOrFail()
    const projects = await Project.query().where('ownerId', owner.id).orderBy('updatedAt', 'desc')
    const project = params.id ? projects.find((item) => item.id === Number(params.id)) : undefined
    const reviews = project
      ? await ProjectReview.query().where('projectId', project.id).orderBy('id', 'desc')
      : []
    return inertia.render('developer_console', {
      projects: projects.map((item) => item.forDeveloper()),
      project: project?.forDeveloper() ?? null,
      catalog: project
        ? { ageRatings, languages, maxGenres, platforms, kinds: projectCatalog }
        : null,
      reviews: reviews.map((review) => review.forDeveloper()),
      canRepublish: !!project && canRepublish(project, reviews),
      canModerate: owner.isModerator,
    })
  }

  async store({ auth, request, response, session }: HttpContext) {
    const owner = auth.getUserOrFail()
    const input = await request.validateUsing(createProjectValidator, { messagesProvider })
    try {
      const project = await Project.create({
        ...projectData({
          ...input,
          slug: 'project-' + randomUUID(),
          summary: '',
          description: '',
          studio: '',
          category: '',
        }),
        ownerId: owner.id,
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

  async update({ auth, params, request, response, session }: HttpContext) {
    const owner = auth.getUserOrFail()
    const project = await Project.query()
      .where('id', params.id)
      .where('ownerId', owner.id)
      .firstOrFail()
    const input = await request.validateUsing(updateProjectValidator, { messagesProvider })
    validateProjectCatalog(input, project)
    const data = projectData(input, project.metadata)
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
            version: input.version + 1,
            updated_at: DateTime.utc().toSQL({ includeOffset: false }),
          }))
      if (!changed) {
        session.flash(
          'error',
          'Проєкт змінився або заблокований для редагування. Спробуйте ще раз.'
        )
      } else {
        session.flash('success', 'Інформацію про проєкт збережено.')
      }
    } catch (error) {
      if (!duplicateSlug(error)) throw error
      session.flash('error', 'Цю адресу вже зайнято. Виберіть іншу.')
    }
    return response.redirect().toPath(`${projectsPath}/${project.id}/store`)
  }

  async transition({ auth, params, request, response, session }: HttpContext) {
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
    const republish = canRepublish(project, reviews)
    const { summary, description, studio, category } = project.metadata
    if (
      action === 'submit' &&
      !republish &&
      ![summary, description, studio, category].every((value) => value.trim())
    ) {
      session.flash('error', 'Заповніть інформацію про проєкт перед надсиланням на модерацію.')
      return response.redirect().toPath(`${projectsPath}/${project.id}/publication`)
    }
    const expected = {
      submit: editableProjectStatuses,
      withdraw: ['pending'],
      unpublish: ['published'],
    }
    const changed =
      version === project.version &&
      (await db.transaction(async (trx) => {
        const now = DateTime.utc()
        const updated = await trx
          .from('projects')
          .where('id', project.id)
          .where('version', version)
          .whereIn('status', expected[action])
          .update({
            status: republish ? 'published' : action === 'submit' ? 'pending' : 'draft',
            version: version + 1,
            published_at: republish ? now.toSQL({ includeOffset: false }) : null,
            updated_at: now.toSQL({ includeOffset: false }),
          })
        if (!updated) return false
        if (action === 'submit' && !republish) {
          await ProjectReview.create(
            {
              projectId: project.id,
              status: 'pending',
              snapshot: project.snapshot(),
            },
            { client: trx }
          )
        } else if (action === 'withdraw') {
          await trx
            .from('project_reviews')
            .where('project_id', project.id)
            .where('status', 'pending')
            .update({ status: 'withdrawn', decided_at: now.toSQL({ includeOffset: false }) })
        }
        return true
      }))
    const feedback = {
      submit: republish ? 'Проєкт знову опубліковано.' : 'Проєкт надіслано на модерацію.',
      withdraw: 'Заявку відкликано. Проєкт знову в чернетках.',
      unpublish: 'Проєкт знято з публікації.',
    }
    if (changed) session.flash('success', feedback[action])
    else session.flash('error', 'Стан проєкту змінився. Перевірте актуальний статус.')
    return response.redirect().toPath(`${projectsPath}/${project.id}/publication`)
  }
}
