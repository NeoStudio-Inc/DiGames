import { createHash, randomInt, randomUUID } from 'node:crypto'
import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'
import Project from '#models/project'
import ProductLicense from '#models/product_license'

const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
export const sqlTime = (date = DateTime.utc()) => date.toSQL({ includeOffset: false })!
export const fromSqlTime = (date: Date | string) =>
  date instanceof Date ? DateTime.fromJSDate(date) : DateTime.fromSQL(date, { zone: 'utc' })
export const digestKey = (value: string) => createHash('sha256').update(value).digest('hex')

export function makeKey() {
  const group = () => Array.from({ length: 5 }, () => alphabet[randomInt(alphabet.length)]).join('')
  return ['DG', group(), group(), group(), group()].join('-')
}

export async function activateKey(userId: number, input: string) {
  return db.transaction(async (trx) => {
    const now = DateTime.utc()
    const user = await trx.from('users').where('id', userId).forUpdate().firstOrFail()
    const activeWindow =
      user.activation_window && fromSqlTime(user.activation_window) > now.minus({ minutes: 10 })
    if (activeWindow && Number(user.activation_attempts) >= 8) return 'rate_limited'
    await trx
      .from('users')
      .where('id', userId)
      .update({
        activation_window: activeWindow ? user.activation_window : sqlTime(now),
        activation_attempts: activeWindow ? Number(user.activation_attempts) + 1 : 1,
      })
    const key = await trx.from('license_keys').where('digest', digestKey(input)).forUpdate().first()
    if (!key || key.license_id || key.revoked_at) return 'unavailable'
    const batch = await trx.from('license_key_batches').where('id', key.batch_id).firstOrFail()
    if (batch.active_until && fromSqlTime(batch.active_until) <= now) return 'unavailable'
    const project = await Project.query({ client: trx })
      .where('id', batch.project_id)
      .whereNotNull('publishedAt')
      .where('distribution', 'paid')
      .forUpdate()
      .first()
    if (!project) return 'unavailable'
    const existing = await ProductLicense.query({ client: trx })
      .where('userId', userId)
      .where('projectId', project.id)
      .first()
    if (existing) return 'already_owned'
    const license = await ProductLicense.create(
      {
        id: randomUUID(),
        userId,
        projectId: project.id,
        developerId: project.ownerId,
        source: 'activation_key',
        type: batch.license_days ? 'temporary' : 'permanent',
        status: 'active',
        issuedAt: now,
        expiresAt: batch.license_days ? now.plus({ days: Number(batch.license_days) }) : null,
      },
      { client: trx }
    )
    await trx
      .from('license_keys')
      .where('id', key.id)
      .update({
        license_id: license.id,
        activated_at: sqlTime(now),
      })
    await trx
      .table('library_entries')
      .insert({
        user_id: userId,
        project_id: project.id,
        purchase_reference: 'activation_key',
        purchased_title: project.publishedName ?? project.name,
        created_at: sqlTime(now),
      })
      .onConflict(['user_id', 'project_id'])
      .ignore()
    return 'activated'
  })
}
