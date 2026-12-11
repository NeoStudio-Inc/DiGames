import type { HttpContext } from '@adonisjs/core/http'
import { Exception } from '@adonisjs/core/exceptions'
import db from '@adonisjs/lucid/services/db'
import vine from '@vinejs/vine'
import { sqlTime } from '#services/license_keys'
import { DateTime } from 'luxon'

const reasons = [
  'fraud',
  'unauthorized',
  'issued_in_error',
  'compromised',
  'terms',
  'refund',
  'other',
] as const
const create = vine.create({
  reason: vine.enum(reasons),
  description: vine.string().trim().minLength(20).maxLength(3000),
  evidence: vine
    .string()
    .trim()
    .maxLength(1500)
    .url({ protocols: ['https'], require_protocol: true, disallow_auth: true })
    .optional(),
  confirmed: vine.literal(true),
})
const decision = vine.create({
  action: vine.enum([
    'under_review',
    'requires_information',
    'approved',
    'rejected',
    'cancelled',
    'provide_information',
    'comment',
    'appeal_approved',
    'appeal_rejected',
  ] as const),
  note: vine.string().trim().minLength(1).maxLength(3000),
})
const appeal = vine.create({ description: vine.string().trim().minLength(20).maxLength(3000) })
const pending = ['pending_review', 'under_review', 'requires_information']

const records = () =>
  db
    .from('license_revocation_requests as request')
    .join('license_keys as key', 'request.key_id', 'key.id')
    .join('license_key_batches as batch', 'key.batch_id', 'batch.id')
    .join('projects as project', 'batch.project_id', 'project.id')
    .join('users as developer', 'request.requested_by', 'developer.id')
    .leftJoin('product_licenses as license', 'key.license_id', 'license.id')
    .leftJoin('license_appeals as appeal', 'request.id', 'appeal.request_id')
    .select(
      'request.*',
      'key.suffix',
      'key.license_id',
      'project.name as project_name',
      'project.owner_id',
      'developer.full_name as developer_name',
      'license.user_id as buyer_id',
      'appeal.description as appeal_description',
      'appeal.status as appeal_status'
    )

export default class LicenseRevocationsController {
  async store({ auth, params, request, response, session }: HttpContext) {
    const user = auth.getUserOrFail()
    const input = await request.validateUsing(create)
    const created = await db.transaction(async (trx) => {
      await trx.from('projects').where('id', params.id).where('owner_id', user.id).firstOrFail()
      const key = await trx
        .from('license_keys')
        .where('id', params.keyId)
        .whereIn(
          'batch_id',
          trx.from('license_key_batches').where('project_id', params.id).select('id')
        )
        .forUpdate()
        .firstOrFail()
      if (
        key.revoked_at ||
        (await trx
          .from('license_revocation_requests')
          .where('key_id', key.id)
          .whereIn('status', pending)
          .first())
      )
        return null
      const [id] = await trx.table('license_revocation_requests').insert({
        key_id: key.id,
        requested_by: user.id,
        reason: input.reason,
        description: input.description,
        evidence: input.evidence ?? null,
        status: 'pending_review',
        created_at: sqlTime(),
      })
      await trx.table('license_revocation_events').insert({
        request_id: id,
        actor_id: user.id,
        action: 'pending_review',
        created_at: sqlTime(),
      })
      return id
    })
    if (!created) {
      session.flash('error', 'Для цього ключа вже є заявка або його відкликано.')
      return response.redirect().back()
    }
    return response.redirect().toPath(`/license-revocations/${created}`)
  }

  async index({ auth, inertia, request }: HttpContext) {
    const user = auth.getUserOrFail()
    const moderation = request.url().startsWith('/moderation/')
    if (moderation && !user.isModerator) throw new Exception('Доступ закрито.', { status: 403 })
    const page = Math.min(10000, Math.max(1, Math.trunc(Number(request.input('page'))) || 1))
    const rows = await records()
      .if(!moderation, (query) =>
        query.where((owned) =>
          owned.where('project.owner_id', user.id).orWhere('license.user_id', user.id)
        )
      )
      .orderBy('request.id', 'desc')
      .paginate(page, 25)
    return inertia.render('license_revocations', {
      requests: rows.all().map((row) => ({
        id: Number(row.id),
        title: String(row.project_name),
        status: String(row.status),
        appealStatus: row.appeal_status ?? null,
      })),
      page: rows.currentPage,
      lastPage: rows.lastPage,
      moderation,
    })
  }

  async show({ auth, params, inertia }: HttpContext) {
    const user = auth.getUserOrFail()
    const row = await records().where('request.id', params.id).firstOrFail()
    const owner = Number(row.owner_id) === user.id
    const buyer = Number(row.buyer_id) === user.id
    const moderator = user.isModerator && !buyer && !owner && Number(row.requested_by) !== user.id
    if (!owner && !buyer && !moderator) throw new Exception('Заявку не знайдено.', { status: 404 })
    const events = await db
      .from('license_revocation_events')
      .where('request_id', row.id)
      .if(!moderator, (query) => query.whereNot('action', 'comment'))
      .orderBy('id')
    return inertia.render('license_revocation_detail', {
      id: Number(row.id),
      title: String(row.project_name),
      status: String(row.status),
      developer: row.developer_name ?? null,
      maskedKey: 'DG-•••••-•••••-•••••-' + row.suffix,
      licenseId: row.license_id ?? null,
      reason: String(row.reason),
      description: String(row.description),
      evidence: buyer && !moderator && !owner ? null : (row.evidence ?? null),
      appealStatus: row.appeal_status ?? null,
      appealDescription: row.appeal_description ?? null,
      owner,
      buyer,
      moderator,
      events: events.map((event) => ({
        id: Number(event.id),
        action: String(event.action),
        note: event.note ?? null,
        at: String(event.created_at),
        actor: moderator ? Number(event.actor_id) : null,
      })),
    })
  }

  async decide({ auth, params, request, response, session }: HttpContext) {
    const user = auth.getUserOrFail()
    const { action, note } = await request.validateUsing(decision)
    const snapshot = await records().where('request.id', params.id).firstOrFail()
    const changed = await db.transaction(async (trx) => {
      const key = await trx
        .from('license_keys')
        .where('id', snapshot.key_id)
        .forUpdate()
        .firstOrFail()
      const row = await trx
        .from('license_revocation_requests')
        .where('id', params.id)
        .forUpdate()
        .firstOrFail()
      const buyer =
        key.license_id && (await trx.from('product_licenses').where('id', key.license_id).first())
      const owner = Number(snapshot.owner_id) === user.id
      const moderator =
        user.isModerator &&
        !owner &&
        Number(row.requested_by) !== user.id &&
        Number(buyer?.user_id) !== user.id
      const ownerAction = action === 'cancelled' || action === 'provide_information'
      if (ownerAction ? !owner : !moderator) throw new Exception('Доступ закрито.', { status: 403 })
      if (action === 'appeal_approved' || action === 'appeal_rejected') {
        const appealRow = await trx
          .from('license_appeals')
          .where('request_id', row.id)
          .where('status', 'pending')
          .first()
        if (!appealRow || row.status !== 'approved' || !key.license_id) return false
        await trx
          .from('license_appeals')
          .where('id', appealRow.id)
          .update({ status: action === 'appeal_approved' ? 'approved' : 'rejected' })
        if (action === 'appeal_approved') {
          const expired =
            buyer?.expires_at && new Date(buyer.expires_at) <= DateTime.utc().toJSDate()
          await trx
            .from('product_licenses')
            .where('id', key.license_id)
            .update({
              status: expired ? 'expired' : 'active',
              revoked_at: null,
              revocation_reason: null,
            })
          await trx.from('license_keys').where('id', key.id).update({ revoked_at: null })
        }
      } else {
        if (
          !pending.includes(row.status) ||
          (action === 'provide_information' && row.status !== 'requires_information')
        )
          return false
        if (action === 'approved') {
          await trx.from('license_keys').where('id', key.id).update({ revoked_at: sqlTime() })
          if (key.license_id)
            await trx.from('product_licenses').where('id', key.license_id).update({
              status: 'revoked',
              revoked_at: sqlTime(),
              revocation_reason: row.reason,
            })
        }
        if (action !== 'comment')
          await trx
            .from('license_revocation_requests')
            .where('id', row.id)
            .update({ status: action === 'provide_information' ? 'under_review' : action })
      }
      await trx.table('license_revocation_events').insert({
        request_id: row.id,
        actor_id: user.id,
        action,
        note,
        created_at: sqlTime(),
      })
      return true
    })
    session.flash(
      changed ? 'success' : 'error',
      changed ? 'Рішення збережено.' : 'Дія недоступна для поточного статусу.'
    )
    return response.redirect().back()
  }

  async appeal({ auth, params, request, response, session }: HttpContext) {
    const user = auth.getUserOrFail()
    const { description } = await request.validateUsing(appeal)
    const row = await records()
      .where('request.id', params.id)
      .where('license.user_id', user.id)
      .where('request.status', 'approved')
      .firstOrFail()
    await db
      .table('license_appeals')
      .insert({
        request_id: row.id,
        user_id: user.id,
        description,
        status: 'pending',
        created_at: sqlTime(),
      })
      .onConflict('request_id')
      .ignore()
    session.flash('success', 'Апеляція зареєстрована.')
    return response.redirect().back()
  }
}
