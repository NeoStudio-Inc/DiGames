import type { HttpContext } from '@adonisjs/core/http'
import { Exception } from '@adonisjs/core/exceptions'
import db from '@adonisjs/lucid/services/db'
import vine, { SimpleMessagesProvider } from '@vinejs/vine'
import { fromSqlTime, sqlTime } from '#services/license_keys'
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

const messagesProvider = new SimpleMessagesProvider({
  required: 'Заповніть це поле.',
  minLength: 'Опишіть ситуацію детальніше (мінімум {{ min }} символів).',
  maxLength: 'Максимальна довжина — {{ max }} символів.',
  url: 'Вкажіть повне посилання, що починається з https:// або http://.',
})

const create = vine.create({
  reason: vine.enum(reasons),
  description: vine.string().trim().minLength(20).maxLength(3000),
  evidence: vine
    .string()
    .trim()
    .maxLength(1500)
    .url({ protocols: ['http', 'https'], require_protocol: true, disallow_auth: true })
    .nullable()
    .optional(),
  confirmed: vine.literal(true),
  returnTo: vine.enum(['licenses', 'users', 'keys'] as const).optional(),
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
    .leftJoin('license_keys as key', 'request.key_id', 'key.id')
    .leftJoin('license_key_batches as batch', 'key.batch_id', 'batch.id')
    .leftJoin('product_licenses as license', (join) =>
      join.on('request.license_id', '=', 'license.id').orOn('key.license_id', '=', 'license.id')
    )
    .join('projects as project', (join) =>
      join
        .on('project.id', '=', 'request.project_id')
        .orOn('project.id', '=', 'batch.project_id')
        .orOn('project.id', '=', 'license.project_id')
    )
    .join('users as developer', 'request.requested_by', 'developer.id')
    .leftJoin('users as buyer_user', 'license.user_id', 'buyer_user.id')
    .leftJoin('license_appeals as appeal', 'request.id', 'appeal.request_id')
    .select(
      'request.*',
      'key.suffix',
      db.raw('COALESCE(request.license_id, key.license_id) as resolved_license_id'),
      'license.source as license_source',
      'license.user_id as buyer_id',
      'buyer_user.full_name as buyer_name',
      'project.id as resolved_project_id',
      'project.name as project_name',
      'project.owner_id',
      'developer.full_name as developer_name',
      'appeal.description as appeal_description',
      'appeal.status as appeal_status'
    )

export default class LicenseRevocationsController {
  async store({ auth, params, request, response, session }: HttpContext) {
    const user = auth.getUserOrFail()
    const input = await request.validateUsing(create, { messagesProvider })
    const projectId = Number(params.id)
    const created = await db.transaction(async (trx) => {
      await trx.from('projects').where('id', projectId).where('owner_id', user.id).firstOrFail()
      const key = await trx
        .from('license_keys')
        .where('id', params.keyId)
        .whereIn(
          'batch_id',
          trx.from('license_key_batches').where('project_id', projectId).select('id')
        )
        .forUpdate()
        .firstOrFail()
      const duplicate = await trx
        .from('license_revocation_requests')
        .where((query) => {
          query.where('key_id', key.id)
          if (key.license_id) query.orWhere('license_id', key.license_id)
        })
        .whereIn('status', pending)
        .first()
      if (key.revoked_at || duplicate) return null
      const [id] = await trx.table('license_revocation_requests').insert({
        project_id: projectId,
        license_id: key.license_id ?? null,
        key_id: key.id,
        requested_by: user.id,
        reason: input.reason,
        description: input.description,
        evidence: input.evidence || null,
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
      session.flash('error', 'Для цього ключа вже є активна заявка або його вже відкликано.')
      return response.redirect().toPath(`/developers/console/projects/${projectId}/license-keys`)
    }
    session.flash(
      'success',
      `Заявку №${created} на відкликання передано модераторам платформи.`
    )
    return response.redirect().toPath(`/developers/console/projects/${projectId}/license-keys`)
  }

  async storeForLicense({ auth, params, request, response, session }: HttpContext) {
    const user = auth.getUserOrFail()
    const input = await request.validateUsing(create, { messagesProvider })
    const projectId = Number(params.id)
    const licenseId = String(params.licenseId)
    const targetSection = input.returnTo === 'users' ? 'users' : 'licenses'

    const created = await db.transaction(async (trx) => {
      await trx.from('projects').where('id', projectId).where('owner_id', user.id).firstOrFail()
      const license = await trx
        .from('product_licenses')
        .where('id', licenseId)
        .where('project_id', projectId)
        .forUpdate()
        .firstOrFail()
      if (license.status === 'revoked') return null

      const linkedKey = await trx
        .from('license_keys')
        .where('license_id', license.id)
        .forUpdate()
        .first()

      const duplicate = await trx
        .from('license_revocation_requests')
        .where((query) => {
          query.where('license_id', license.id)
          if (linkedKey) query.orWhere('key_id', linkedKey.id)
        })
        .whereIn('status', pending)
        .first()
      if (duplicate) return null

      const [id] = await trx.table('license_revocation_requests').insert({
        project_id: projectId,
        license_id: license.id,
        key_id: linkedKey ? Number(linkedKey.id) : null,
        requested_by: user.id,
        reason: input.reason,
        description: input.description,
        evidence: input.evidence || null,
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
      session.flash('error', 'Для цієї ліцензії вже є активна заявка або її вже відкликано.')
      return response.redirect().toPath(`/developers/console/projects/${projectId}/${targetSection}`)
    }
    session.flash(
      'success',
      `Заявку №${created} на відкликання ліцензії надіслано на модерацію.`
    )
    return response.redirect().toPath(`/developers/console/projects/${projectId}/${targetSection}`)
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
        projectId: Number(row.resolved_project_id),
        title: String(row.project_name),
        reason: String(row.reason),
        status: String(row.status),
        appealStatus: row.appeal_status ?? null,
        maskedKey: row.suffix ? 'DG-•••••-•••••-•••••-' + row.suffix : null,
        licenseId: row.resolved_license_id ? String(row.resolved_license_id) : null,
        licenseSource: row.license_source ? String(row.license_source) : null,
        buyerName: row.buyer_name
          ? String(row.buyer_name)
          : row.buyer_id
            ? `Гравець #${row.buyer_id}`
            : null,
        createdAt: fromSqlTime(row.created_at).toISO()!,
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
    if (!owner && !buyer && !user.isModerator) {
      throw new Exception('Заявку не знайдено.', { status: 404 })
    }
    const events = await db
      .from('license_revocation_events')
      .where('request_id', row.id)
      .if(!moderator, (query) => query.whereNot('action', 'comment'))
      .orderBy('id')
    return inertia.render('license_revocation_detail', {
      id: Number(row.id),
      projectId: Number(row.resolved_project_id),
      title: String(row.project_name),
      status: String(row.status),
      developer: row.developer_name ? String(row.developer_name) : null,
      buyerName: row.buyer_name
        ? String(row.buyer_name)
        : row.buyer_id
          ? `Гравець #${row.buyer_id}`
          : null,
      maskedKey: row.suffix ? 'DG-•••••-•••••-•••••-' + row.suffix : null,
      licenseId: row.resolved_license_id ? String(row.resolved_license_id) : null,
      licenseSource: row.license_source ? String(row.license_source) : null,
      reason: String(row.reason),
      description: String(row.description),
      evidence: buyer && !moderator && !owner ? null : (row.evidence ?? null),
      appealStatus: row.appeal_status ?? null,
      appealDescription: row.appeal_description ?? null,
      owner,
      buyer,
      moderator,
      isOwnModerationConflict: user.isModerator && !moderator,
      events: events.map((event) => ({
        id: Number(event.id),
        action: String(event.action),
        note: event.note ?? null,
        at: fromSqlTime(event.created_at).toISO()!,
        actor: moderator ? Number(event.actor_id) : null,
      })),
    })
  }

  async decide({ auth, params, request, response, session }: HttpContext) {
    const user = auth.getUserOrFail()
    const { action, note } = await request.validateUsing(decision, { messagesProvider })
    const snapshot = await records().where('request.id', params.id).firstOrFail()
    const changed = await db.transaction(async (trx) => {
      const row = await trx
        .from('license_revocation_requests')
        .where('id', params.id)
        .forUpdate()
        .firstOrFail()
      const key = row.key_id
        ? await trx.from('license_keys').where('id', row.key_id).forUpdate().first()
        : null
      const targetLicenseId = row.license_id ?? key?.license_id ?? null
      const buyer = targetLicenseId
        ? await trx.from('product_licenses').where('id', targetLicenseId).forUpdate().first()
        : null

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
        if (!appealRow || row.status !== 'approved' || !targetLicenseId) return false
        await trx
          .from('license_appeals')
          .where('id', appealRow.id)
          .update({ status: action === 'appeal_approved' ? 'approved' : 'rejected' })
        if (action === 'appeal_approved') {
          const expired =
            buyer?.expires_at && fromSqlTime(buyer.expires_at) <= DateTime.utc()
          await trx
            .from('product_licenses')
            .where('id', targetLicenseId)
            .update({
              status: expired ? 'expired' : 'active',
              revoked_at: null,
              revocation_reason: null,
            })
          if (key) {
            await trx.from('license_keys').where('id', key.id).update({ revoked_at: null })
          }
        }
      } else {
        if (
          !pending.includes(row.status) ||
          (action === 'provide_information' && row.status !== 'requires_information')
        ) {
          return false
        }
        if (action === 'approved') {
          if (key) {
            await trx.from('license_keys').where('id', key.id).update({ revoked_at: sqlTime() })
          }
          if (targetLicenseId) {
            await trx.from('product_licenses').where('id', targetLicenseId).update({
              status: 'revoked',
              revoked_at: sqlTime(),
              revocation_reason: row.reason,
            })
          }
        }
        if (action !== 'comment') {
          await trx
            .from('license_revocation_requests')
            .where('id', row.id)
            .update({ status: action === 'provide_information' ? 'under_review' : action })
        }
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
    return response.redirect().toPath(`/license-revocations/${params.id}`)
  }

  async appeal({ auth, params, request, response, session }: HttpContext) {
    const user = auth.getUserOrFail()
    const { description } = await request.validateUsing(appeal, { messagesProvider })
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
    session.flash('success', 'Апеляція зареєстрована та передана модераторам.')
    return response.redirect().toPath(`/license-revocations/${params.id}`)
  }
}
