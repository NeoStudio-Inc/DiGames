import type { HttpContext } from '@adonisjs/core/http'
import { Exception } from '@adonisjs/core/exceptions'
import db from '@adonisjs/lucid/services/db'
import vine from '@vinejs/vine'
import { DateTime } from 'luxon'
import Project from '#models/project'
import { activateKey, digestKey, fromSqlTime, makeKey, sqlTime } from '#services/license_keys'

const text = (max: number) => vine.string().trim().minLength(1).maxLength(max)
const batchInput = vine.create({
  name: text(120),
  purpose: text(240),
  quantity: vine.number().withoutDecimals().min(1).max(100),
  activationDays: vine.number().withoutDecimals().min(1).max(3650).nullable().optional(),
  licenseDays: vine.number().withoutDecimals().min(1).max(3650).nullable().optional(),
})
const activation = vine.create({
  key: vine.string().trim().maxLength(40),
})

export async function listKeys(projectId: number) {
  const rows = await db
    .from('license_keys as key')
    .join('license_key_batches as batch', 'batch.id', 'key.batch_id')
    .where('batch.project_id', projectId)
    .select(
      'key.id',
      'key.suffix',
      'key.activated_at',
      'key.revoked_at',
      'key.license_id',
      'batch.name',
      'batch.purpose',
      'batch.active_until',
      'batch.license_days'
    )
    .orderBy('key.id', 'desc')
  const requests = await db
    .from('license_revocation_requests as req')
    .join('license_keys as key', 'key.id', 'req.key_id')
    .join('license_key_batches as batch', 'batch.id', 'key.batch_id')
    .where('batch.project_id', projectId)
    .select('req.key_id', 'req.id', 'req.status')
    .orderBy('req.id', 'asc')
  const latest = new Map(
    requests.map((row) => [Number(row.key_id), { id: Number(row.id), status: String(row.status) }])
  )
  return rows.map((row) => ({
    id: Number(row.id),
    masked: 'DG-•••••-•••••-•••••-' + row.suffix,
    batch: String(row.name),
    purpose: String(row.purpose),
    activatedAt: row.activated_at ? fromSqlTime(row.activated_at).toISO() : null,
    activeUntil: row.active_until ? fromSqlTime(row.active_until).toISO() : null,
    licenseId: row.license_id ? String(row.license_id) : null,
    licenseDays: row.license_days ? Number(row.license_days) : null,
    request: latest.get(Number(row.id)) ?? null,
    status: row.revoked_at
      ? 'revoked'
      : row.license_id
        ? 'activated'
        : row.active_until && fromSqlTime(row.active_until) <= DateTime.utc()
          ? 'expired'
          : 'unused',
  }))
}

export default class LicenseKeysController {
  async generate({ auth, params, request, response }: HttpContext) {
    const user = auth.getUserOrFail()
    const input = await request.validateUsing(batchInput)
    const keys = await db.transaction(async (trx) => {
      const account = await trx.from('users').where('id', user.id).forUpdate().firstOrFail()
      if (!Number(account.commercial_verified))
        throw new Exception('Потрібна комерційна верифікація.', { status: 403 })
      const project = await Project.query({ client: trx })
        .where('id', params.id)
        .where('ownerId', user.id)
        .where('distribution', 'paid')
        .forUpdate()
        .firstOrFail()
      const now = DateTime.utc()
      const [batchId] = await trx.table('license_key_batches').insert({
        project_id: project.id,
        developer_id: user.id,
        name: input.name,
        purpose: input.purpose,
        active_until: input.activationDays
          ? sqlTime(now.plus({ days: input.activationDays }))
          : null,
        license_days: input.licenseDays ?? null,
        created_at: sqlTime(now),
      })
      const generated = Array.from({ length: input.quantity }, makeKey)
      await trx.table('license_keys').insert(
        generated.map((key) => ({
          batch_id: batchId,
          digest: digestKey(key),
          suffix: key.slice(-5),
        }))
      )
      return generated
    })
    response.header('Cache-Control', 'no-store')
    return response.json({ keys })
  }

  async activate({ auth, request, response, session }: HttpContext) {
    const { key } = await request.validateUsing(activation)
    const result = await activateKey(auth.getUserOrFail().id, key.toUpperCase())
    const messages = {
      activated: 'Продукт активовано та додано до бібліотеки.',
      unavailable: 'Цей ключ недійсний або недоступний для активації.',
      already_owned: 'Для цього продукту у вас уже є запис ліцензії.',
      rate_limited: 'Забагато спроб. Повторіть за кілька хвилин.',
    }
    session.flash(result === 'activated' ? 'success' : 'error', messages[result])
    return response.redirect().toPath('/library')
  }
}
