import { rm } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import app from '@adonisjs/core/services/app'
import type { Logger } from '@adonisjs/core/logger'
import env from '#start/env'
import { projectMediaUrls } from '#models/project'
import ProjectReview from '#models/project_review'

export const mediaFilenamePattern =
  /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(jpg|png|webp|gif|mp4|webm)$/

export const mediaRoot = resolve(
  env.get('PROJECT_MEDIA_ROOT') ||
    (app.inProduction
      ? join(homedir(), '.local', 'share', 'di-games', 'project-media')
      : app.tmpPath('project-media'))
)

export const projectMediaUrl = (id: number, name: string) => `/project-media/${id}/${name}`

export async function reviewedProjectMedia(projectId: number, url: string) {
  const query = ProjectReview.query().select('snapshot').where('projectId', projectId)
  // JSON serialization differs between database engines. Compare the stored asset references.
  for (let offset = 0; ; offset += 50) {
    const reviews = await query.clone().orderBy('id', 'desc').offset(offset).limit(50)
    if (reviews.some((review) => projectMediaUrls(review.snapshot.metadata).includes(url)))
      return true
    if (reviews.length < 50) return false
  }
}

export async function cleanupSupersededProjectMedia(
  projectId: number,
  removedUrls: (string | null)[],
  activeUrls: (string | null)[],
  logger: Logger
) {
  const prefix = projectMediaUrl(projectId, '')
  const directory = join(mediaRoot, String(projectId))
  const seen = new Set<string>()
  for (const url of removedUrls) {
    if (!url || seen.has(url) || !url.startsWith(prefix) || activeUrls.includes(url)) continue
    seen.add(url)
    const name = url.slice(prefix.length)
    if (!mediaFilenamePattern.test(name)) continue
    if (await reviewedProjectMedia(projectId, url)) continue
    await rm(join(directory, name), { force: true }).catch((error) =>
      logger.warn({ err: error, projectId }, 'Could not remove superseded project media')
    )
  }
}
