import { randomUUID } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { mkdir, rm, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import type { HttpContext } from '@adonisjs/core/http'
import app from '@adonisjs/core/services/app'
import db from '@adonisjs/lucid/services/db'
import { fileTypeFromFile } from 'file-type'
import { DateTime } from 'luxon'
import env from '#start/env'
import Project, {
  editableProjectStatuses,
  projectMediaUrls,
  type ProjectMetadata,
} from '#models/project'
import ProjectReview from '#models/project_review'

const fields = ['iconUrl', 'coverUrl', 'bannerUrl', 'screenshotUrls', 'trailerUrl'] as const
const images = ['jpg', 'png', 'webp', 'gif']
const videos = ['mp4', 'webm']
const filenamePattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(jpg|png|webp|gif|mp4|webm)$/
const mediaRoot = resolve(
  env.get('PROJECT_MEDIA_ROOT') ||
    (app.inProduction
      ? join(homedir(), '.local', 'share', 'di-games', 'project-media')
      : app.tmpPath('project-media'))
)
const mediaUrl = (id: number, name: string) => `/project-media/${id}/${name}`
const editorUrl = (id: number) => `/developers/console/projects/${id}/media`

function getRange(header: string, size: number) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header)
  if (!match || (!match[1] && !match[2])) return null
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]))
  const end = match[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1
  return Number.isSafeInteger(start) && start >= 0 && start <= end && end < size
    ? { start, end }
    : null
}

async function reviewed(projectId: number, url: string) {
  const query = ProjectReview.query().select('snapshot').where('projectId', projectId)
  // JSON serialization differs between database engines. Compare the stored asset references.
  for (let offset = 0; ; offset += 50) {
    const reviews = await query.clone().orderBy('id', 'desc').offset(offset).limit(50)
    if (reviews.some((review) => projectMediaUrls(review.snapshot.metadata).includes(url)))
      return true
    if (reviews.length < 50) return false
  }
}

export default class ProjectMediaController {
  private async change(
    { auth, params, request, response, session, logger }: HttpContext,
    upload: boolean
  ) {
    const owner = auth.getUserOrFail()
    const project = await Project.query()
      .where('id', params.id)
      .where('ownerId', owner.id)
      .firstOrFail()
    const redirect = () => response.redirect().toPath(editorUrl(project.id))
    const invalid = (message: string) => {
      session.flash('error', message)
      return redirect()
    }
    const field = fields.find((item) => item === request.input('field'))
    if (!field) return invalid('Виберіть тип медіафайлу.')
    if (
      Number(request.input('version')) !== project.version ||
      !editableProjectStatuses.includes(project.status)
    ) {
      return invalid('Проєкт змінився або закритий для редагування. Оновіть сторінку.')
    }
    const metadata = { ...project.metadata }
    const current = metadata[field]
    const directory = join(mediaRoot, String(project.id))
    let added: string | undefined
    let removed: string | null = null

    if (upload) {
      const video = field === 'trailerUrl'
      const file = request.file('file', {
        size: video ? '18mb' : '8mb',
        extnames: video ? videos : images,
      })
      if (!file?.tmpPath || !file.isValid)
        return invalid(
          video
            ? 'Виберіть файл MP4 або WebM розміром до 18 МБ.'
            : 'Виберіть зображення JPG, PNG, WebP або GIF розміром до 8 МБ.'
        )
      if (field === 'screenshotUrls' && metadata.screenshotUrls.length >= 8) {
        return invalid('До проєкту можна додати до 8 скриншотів.')
      }
      const detected = await fileTypeFromFile(file.tmpPath).catch(() => undefined)
      if (!detected || !(video ? videos : images).includes(detected.ext)) {
        return invalid('Вміст файлу не відповідає підтримуваному формату.')
      }
      added = randomUUID() + '.' + detected.ext
      await mkdir(directory, { recursive: true, mode: 0o700 })
      await file.move(directory, { name: added, overwrite: false })
      const url = mediaUrl(project.id, added)
      if (field === 'screenshotUrls') metadata.screenshotUrls = [...metadata.screenshotUrls, url]
      else {
        removed = metadata[field]
        metadata[field] = url
      }
    } else {
      const target = request.input('url')
      if (
        typeof target !== 'string' ||
        (Array.isArray(current) ? !current.includes(target) : current !== target)
      ) {
        return invalid('Медіафайл не знайдено в проєкті.')
      }
      removed = target
      if (field === 'screenshotUrls')
        metadata.screenshotUrls = metadata.screenshotUrls.filter((url) => url !== target)
      else metadata[field] = null
    }

    if (!(await this.saveMedia(project, metadata))) {
      if (added) await rm(join(directory, added), { force: true })
      return invalid('Проєкт змінився. Перевірте його стан і спробуйте ще раз.')
    }
    const prefix = mediaUrl(project.id, '')
    if (removed?.startsWith(prefix) && !projectMediaUrls(metadata).includes(removed)) {
      const previousName = removed.slice(prefix.length)
      if (filenamePattern.test(previousName) && !(await reviewed(project.id, removed))) {
        await rm(join(directory, previousName), { force: true }).catch((error) =>
          logger.warn(
            { err: error, projectId: project.id },
            'Could not remove superseded project media'
          )
        )
      }
    }
    session.flash('success', upload ? 'Файл завантажено.' : 'Файл прибрано з проєкту.')
    return redirect()
  }

  private saveMedia(project: Project, metadata: ProjectMetadata) {
    return db
      .from('projects')
      .where('id', project.id)
      .where('version', project.version)
      .whereIn('status', editableProjectStatuses)
      .update({
        metadata: JSON.stringify(metadata),
        version: project.version + 1,
        updated_at: DateTime.utc().toSQL({ includeOffset: false }),
      })
  }

  store(ctx: HttpContext) {
    return this.change(ctx, true)
  }

  remove(ctx: HttpContext) {
    return this.change(ctx, false)
  }

  async show({ auth, params, request, response }: HttpContext) {
    response.header('Cache-Control', 'private, no-store')
    const name = String(params.filename)
    if (!filenamePattern.test(name)) return response.notFound()
    const project = await Project.find(params.id)
    if (!project) return response.notFound()
    const url = mediaUrl(project.id, name)
    const attached = projectMediaUrls(project.metadata).includes(url)
    const owner = auth.user?.id === project.ownerId
    if (
      !(attached && (owner || project.status === 'published')) &&
      !((owner || auth.user?.isModerator) && (await reviewed(project.id, url)))
    ) {
      return response.notFound()
    }
    const path = join(mediaRoot, String(project.id), name)
    response.header('Cross-Origin-Resource-Policy', 'same-origin')
    response.header('X-Content-Type-Options', 'nosniff')
    response.header('Accept-Ranges', 'bytes')
    const range = request.header('range')
    if (!range || request.method() === 'HEAD') return response.download(path, false)

    const info = await stat(path).catch(() => null)
    if (!info?.isFile()) return response.notFound()
    const bytes = getRange(range, info.size)
    if (!bytes) {
      response.header('Content-Range', `bytes */${info.size}`)
      return response.status(416).send('')
    }
    response.status(206)
    response.type(name.slice(name.lastIndexOf('.') + 1))
    response.header('Content-Range', `bytes ${bytes.start}-${bytes.end}/${info.size}`)
    response.header('Content-Length', bytes.end - bytes.start + 1)
    return response.stream(createReadStream(path, bytes))
  }
}
