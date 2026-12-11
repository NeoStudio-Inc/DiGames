import { randomBytes } from 'node:crypto'
import type { HttpContext } from '@adonisjs/core/http'
import { Exception } from '@adonisjs/core/exceptions'
import encryption from '@adonisjs/core/services/encryption'
import db from '@adonisjs/lucid/services/db'
import vine from '@vinejs/vine'
import Project from '#models/project'
import ProductLicense from '#models/product_license'
import { oidc, revokeGrant, scopes } from '#services/dgames_id'
import { sqlTime } from '#services/license_keys'

const clientInput = vine.create({
  name: vine.string().trim().minLength(1).maxLength(120),
  type: vine.enum(['desktop', 'web', 'server'] as const),
  redirectUris: vine.array(vine.string().trim().maxLength(1000)).minLength(1).maxLength(12),
  scopes: vine.array(vine.enum(scopes)).minLength(1).maxLength(5),
})
const actionInput = vine.create({ action: vine.enum(['rotate', 'disable'] as const) })
const consent = vine.create({ approve: vine.boolean() })

function validRedirect(value: string, type: string) {
  if (/[\u0000-\u0020\u007f\\]/.test(value)) return false
  try {
    const url = new URL(value)
    if (url.hash || url.username || url.password || value.includes('*')) return false
    if (type !== 'desktop') return url.protocol === 'https:'
    if (url.protocol === 'http:') return ['127.0.0.1', '[::1]'].includes(url.hostname)
    if (url.protocol === 'https:') return true
    return (
      /^[a-z][a-z0-9-]*(?:\.[a-z0-9-]+)+:$/.test(url.protocol) &&
      !url.host &&
      url.pathname.startsWith('/')
    )
  } catch {
    return false
  }
}

export async function listOAuthClients(projectId: number) {
  const rows = await db
    .from('oauth_clients')
    .where('project_id', projectId)
    .orderBy('created_at', 'desc')
  return rows.map((row) => ({
    id: String(row.id),
    name: String(row.name),
    type: String(row.type),
    active: !!Number(row.active),
    redirectUris: JSON.parse(row.redirect_uris) as string[],
    scopes: String(row.scopes).split(' '),
  }))
}

export default class DgamesIdController {
  async store({ auth, params, request, response }: HttpContext) {
    const project = await Project.query()
      .where('id', params.id)
      .where('ownerId', auth.getUserOrFail().id)
      .firstOrFail()
    const input = await request.validateUsing(clientInput)
    if (!input.redirectUris.every((uri) => validRedirect(uri, input.type))) {
      return response.unprocessableEntity({
        message:
          'Перевірте адреси повернення. Web і Server потребують HTTPS, Desktop підтримує loopback або зареєстровану схему застосунку.',
      })
    }
    const id = randomBytes(24).toString('base64url')
    const secret = input.type === 'desktop' ? null : randomBytes(36).toString('base64url')
    await db.transaction(async (trx) => {
      await trx.table('oauth_clients').insert({
        id,
        project_id: project.id,
        name: input.name,
        type: input.type,
        encrypted_secret: secret ? encryption.encrypt(secret) : null,
        redirect_uris: JSON.stringify([...new Set(input.redirectUris)]),
        scopes: [...new Set(['openid', ...input.scopes])].join(' '),
        created_at: sqlTime(),
      })
      await trx.table('identity_audit_events').insert({
        actor_id: project.ownerId,
        project_id: project.id,
        entity_id: id,
        action: 'oauth_client_created',
        created_at: sqlTime(),
      })
    })
    response.header('Cache-Control', 'no-store')
    return response.json({ id, secret })
  }

  async change({ auth, params, request, response }: HttpContext) {
    const project = await Project.query()
      .where('id', params.id)
      .where('ownerId', auth.getUserOrFail().id)
      .firstOrFail()
    const { action } = await request.validateUsing(actionInput)
    const secret = await db.transaction(async (trx) => {
      const client = await trx
        .from('oauth_clients')
        .where('id', params.clientId)
        .where('project_id', project.id)
        .where('active', true)
        .forUpdate()
        .firstOrFail()
      if (action === 'rotate' && client.type === 'desktop')
        throw new Exception('Desktop-клієнт не має секрету.', { status: 422 })
      const value = action === 'rotate' ? randomBytes(36).toString('base64url') : null
      await trx
        .from('oauth_clients')
        .where('id', client.id)
        .update(
          value
            ? { encrypted_secret: encryption.encrypt(value) }
            : { active: false, encrypted_secret: null }
        )
      await trx.from('oauth_artifacts').where('client_id', client.id).delete()
      await trx.table('identity_audit_events').insert({
        actor_id: project.ownerId,
        project_id: project.id,
        entity_id: client.id,
        action: action === 'rotate' ? 'oauth_secret_rotated' : 'oauth_client_disabled',
        created_at: sqlTime(),
      })
      return value
    })
    response.header('Cache-Control', 'no-store')
    return response.json({ id: params.clientId, secret })
  }

  async interaction({ auth, request, response, params, session, inertia }: HttpContext) {
    const provider = await oidc()
    const interaction = await provider.interactionDetails(request.request, response.response)
    if (interaction.uid !== params.uid)
      throw new Exception('Сеанс авторизації недійсний.', { status: 400 })
    if (!auth.user) {
      session.put('dg_oidc_return', `/oauth/interaction/${interaction.uid}`)
      return response.redirect().toPath('/login')
    }
    if (interaction.prompt.name === 'login') {
      const next = await provider.interactionResult(
        request.request,
        response.response,
        { login: { accountId: String(auth.user.id) } },
        { mergeWithLastSubmission: false }
      )
      return response.redirect().toPath(next)
    }
    if (interaction.session?.accountId !== String(auth.user.id))
      throw new Exception('Увійдіть з облікового запису, який почав авторизацію.', { status: 403 })
    const client = await db
      .from('oauth_clients')
      .where('id', String(interaction.params.client_id))
      .where('active', true)
      .firstOrFail()
    const project = await Project.findOrFail(client.project_id)
    return inertia.render('oidc_consent', {
      uid: interaction.uid,
      name: String(client.name),
      developer: project.metadata.studio,
      icon: project.publishedSnapshot?.metadata.iconUrl ?? null,
      scopes: String(interaction.params.scope ?? '')
        .split(' ')
        .filter(Boolean),
    })
  }

  async consent({ auth, params, request, response, inertia }: HttpContext) {
    const user = auth.getUserOrFail()
    const provider = await oidc()
    const interaction = await provider.interactionDetails(request.request, response.response)
    if (
      interaction.uid !== params.uid ||
      interaction.prompt.name !== 'consent' ||
      interaction.session?.accountId !== String(user.id)
    ) {
      throw new Exception('Сеанс авторизації недійсний.', { status: 400 })
    }
    const { approve } = await request.validateUsing(consent)
    if (!approve) {
      const next = await provider.interactionResult(
        request.request,
        response.response,
        { error: 'access_denied', error_description: 'User declined consent' },
        { mergeWithLastSubmission: false }
      )
      return inertia.location(next)
    }
    const clientId = String(interaction.params.client_id)
    await db.from('oauth_clients').where('id', clientId).where('active', true).firstOrFail()
    const grant = interaction.grantId ? await provider.Grant.find(interaction.grantId) : undefined
    const nextGrant = grant ?? new provider.Grant({ accountId: String(user.id), clientId })
    const missing = interaction.prompt.details.missingOIDCScope
    if (Array.isArray(missing)) nextGrant.addOIDCScope(missing.join(' '))
    const grantId = await nextGrant.save()
    const next = await provider.interactionResult(
      request.request,
      response.response,
      { consent: { grantId } },
      { mergeWithLastSubmission: true }
    )
    return inertia.location(next)
  }

  async connections({ auth, inertia }: HttpContext) {
    const records = await db
      .from('oauth_artifacts as grant')
      .join('oauth_clients as client', 'grant.client_id', 'client.id')
      .where('grant.model', 'Grant')
      .where('grant.account_id', String(auth.getUserOrFail().id))
      .where('client.active', true)
      .where('grant.expires_at', '>', Math.floor(Date.now() / 1000))
      .select(
        'grant.grant_id',
        'grant.updated_at',
        'grant.last_used_at',
        'grant.payload',
        'client.name'
      )
    return inertia.render('oidc_connections', {
      connections: records.map((row) => ({
        id: String(row.grant_id),
        name: String(row.name),
        updatedAt: Number(row.updated_at),
        lastUsedAt: row.last_used_at ? Number(row.last_used_at) : null,
        scopes: String(
          encryption.decrypt<{ openid?: { scope?: string } }>(row.payload)?.openid?.scope ?? ''
        )
          .split(' ')
          .filter(Boolean),
      })),
    })
  }

  async disconnect({ auth, params, response }: HttpContext) {
    await db
      .from('oauth_artifacts')
      .where('model', 'Grant')
      .where('grant_id', params.grantId)
      .where('account_id', String(auth.getUserOrFail().id))
      .firstOrFail()
    await revokeGrant(params.grantId)
    return response.redirect().toPath('/profile/connections')
  }

  async license({ request, response }: HttpContext) {
    response.header('Cache-Control', 'no-store')
    const match = request.header('authorization')?.match(/^Bearer ([A-Za-z0-9_-]{16,512})$/i)
    const provider = await oidc()
    const token = match && (await provider.AccessToken.find(match[1]))
    const grant = token?.grantId && (await provider.Grant.find(token.grantId))
    if (
      !token ||
      !grant ||
      !token.accountId ||
      !token.clientId ||
      grant.clientId !== token.clientId ||
      grant.accountId !== token.accountId
    ) {
      response.header('WWW-Authenticate', 'Bearer error="invalid_token"')
      return response.unauthorized({ success: false, error: 'invalid_token' })
    }
    if (!token.scopes.has('license.read')) {
      response.header('WWW-Authenticate', 'Bearer error="insufficient_scope", scope="license.read"')
      return response.forbidden({ success: false, error: 'insufficient_scope' })
    }
    const client = await db
      .from('oauth_clients')
      .where('id', token.clientId)
      .where('active', true)
      .first()
    if (!client) return response.unauthorized({ success: false, error: 'invalid_token' })
    const now = Math.floor(Date.now() / 1000)
    await db
      .from('oauth_artifacts')
      .where('model', 'Grant')
      .where('grant_id', token.grantId!)
      .where((query) => query.whereNull('last_used_at').orWhere('last_used_at', '<', now - 60))
      .update({ last_used_at: now })
    const license = await ProductLicense.query()
      .where('projectId', client.project_id)
      .where('userId', Number(token.accountId))
      .first()
    const status = license?.effectiveStatus
    if (!license || status !== 'active') {
      return {
        success: true,
        licensed: false,
        product_id: client.project_id,
        reason: status ? `LICENSE_${status.toUpperCase()}` : 'LICENSE_NOT_FOUND',
      }
    }
    return {
      success: true,
      licensed: true,
      product_id: client.project_id,
      license: {
        id: license.id,
        status,
        type: license.type,
        source: license.source,
        issued_at: license.issuedAt.toISO(),
        expires_at: license.expiresAt?.toISO() ?? null,
      },
    }
  }
}
