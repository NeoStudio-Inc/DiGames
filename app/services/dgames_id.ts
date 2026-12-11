import { createHash, generateKeyPair, randomUUID } from 'node:crypto'
import { promisify } from 'node:util'
import app from '@adonisjs/core/services/app'
import encryption from '@adonisjs/core/services/encryption'
import db from '@adonisjs/lucid/services/db'
import Provider, { errors, type AdapterPayload } from 'oidc-provider'
import env from '#start/env'
import User from '#models/user'

export const scopes = ['openid', 'profile', 'email', 'license.read', 'offline_access'] as const
const hash = (id: string) => createHash('sha256').update(id).digest('hex')
const epoch = () => Math.floor(Date.now() / 1000)

class Adapter {
  constructor(private model: string) {}

  private rows() {
    return db.from('oauth_artifacts').where('model', this.model)
  }

  private decode(row: Record<string, any> | null) {
    if (!row || (row.expires_at !== null && Number(row.expires_at) <= epoch())) return undefined
    const payload = encryption.decrypt<AdapterPayload>(row.payload)
    if (payload && row.consumed_at) payload.consumed = Number(row.consumed_at)
    return payload ?? undefined
  }

  async find(id: string): Promise<AdapterPayload | undefined> {
    if (this.model === 'Client') {
      const client = await db.from('oauth_clients').where('id', id).where('active', true).first()
      if (!client) return undefined
      const secret = client.encrypted_secret
        ? encryption.decrypt<string>(client.encrypted_secret)
        : undefined
      if (client.type !== 'desktop' && !secret) return undefined
      return {
        client_id: id,
        client_name: client.name,
        ...(secret ? { client_secret: secret } : {}),
        application_type: client.type === 'desktop' ? ('native' as const) : ('web' as const),
        token_endpoint_auth_method: secret ? 'client_secret_basic' : 'none',
        redirect_uris: JSON.parse(client.redirect_uris),
        scope: client.scopes,
        grant_types: ['authorization_code', 'refresh_token'],
        response_types: ['code'],
      }
    }
    return this.decode(await this.rows().where('id', hash(id)).first())
  }

  async findByUid(uid: string) {
    return this.decode(await this.rows().where('uid', hash(uid)).first())
  }

  async findByUserCode(code: string) {
    return this.decode(await this.rows().where('user_code', hash(code)).first())
  }

  async upsert(id: string, payload: AdapterPayload, expiresIn?: number) {
    const data = {
      payload: encryption.encrypt(payload),
      grant_id: this.model === 'Grant' ? id : (payload.grantId ?? null),
      client_id: payload.clientId ?? null,
      account_id: payload.accountId ?? null,
      uid: payload.uid ? hash(payload.uid) : null,
      user_code: payload.userCode ? hash(payload.userCode) : null,
      expires_at: expiresIn === undefined ? null : epoch() + expiresIn,
      consumed_at: payload.consumed ?? null,
      updated_at: epoch(),
    }
    await db
      .table('oauth_artifacts')
      .insert({ model: this.model, id: hash(id), ...data })
      .onConflict(['model', 'id'])
      .merge(data)
  }

  async consume(id: string) {
    const changed = await this.rows()
      .where('id', hash(id))
      .whereNull('consumed_at')
      .update({ consumed_at: epoch() })
    if (!changed) throw new errors.InvalidGrant('Code or token already used')
  }

  async destroy(id: string) {
    await this.rows().where('id', hash(id)).delete()
  }

  async revokeByGrantId(grantId: string) {
    await db.from('oauth_artifacts').where('grant_id', grantId).delete()
  }
}

export async function revokeGrant(id: string) {
  await db.transaction(async (trx) => {
    await trx.from('oauth_artifacts').where('model', 'Grant').where('id', hash(id)).delete()
    await trx.from('oauth_artifacts').where('grant_id', id).delete()
  })
}

async function createProvider() {
  let row = await db.from('oauth_signing_keys').where('id', 'primary').first()
  if (!row) {
    const { privateKey } = await promisify(generateKeyPair)('rsa', { modulusLength: 2048 })
    const jwk = {
      ...privateKey.export({ format: 'jwk' }),
      kid: randomUUID(),
      alg: 'RS256',
      use: 'sig',
    }
    await db
      .table('oauth_signing_keys')
      .insert({ id: 'primary', encrypted_jwk: encryption.encrypt(jwk) })
      .onConflict('id')
      .ignore()
    row = await db.from('oauth_signing_keys').where('id', 'primary').firstOrFail()
  }
  const jwk = encryption.decrypt<
    NonNullable<import('oidc-provider').Configuration['jwks']>['keys'][number]
  >(row.encrypted_jwk)
  if (!jwk) throw new Error('Could not decrypt the DGames ID signing key')
  const issuer = new URL(env.get('APP_URL')).origin
  if (app.inProduction && !issuer.startsWith('https://'))
    throw new Error('DGames ID requires an HTTPS issuer')
  const provider = new Provider(issuer, {
    adapter: Adapter,
    jwks: { keys: [jwk] },
    cookies: { keys: [env.get('APP_KEY').release()], names: { session: 'dg_oidc_session' } },
    features: { devInteractions: { enabled: false }, revocation: { enabled: true } },
    routes: {
      authorization: '/oauth/authorize',
      token: '/oauth/token',
      revocation: '/oauth/revoke',
      userinfo: '/oauth/userinfo',
      jwks: '/.well-known/jwks.json',
    },
    scopes,
    claims: { openid: ['sub'], profile: ['name'], email: ['email'] },
    responseTypes: ['code'],
    pkce: { required: () => true },
    rotateRefreshToken: true,
    issueRefreshToken: (_ctx, client, code) =>
      client.grantTypeAllowed('refresh_token') && code.scopes.has('offline_access'),
    ttl: {
      AuthorizationCode: 60,
      AccessToken: 900,
      IdToken: 900,
      Interaction: 600,
      Session: 7200,
      RefreshToken: Math.max(900, Math.floor(env.get('OAUTH_REFRESH_TTL_SECONDS', 2592000))),
      Grant: 31536000,
    },
    interactions: { url: (_ctx, interaction) => `/oauth/interaction/${interaction.uid}` },
    findAccount: async (_ctx, id) => {
      const user = await User.find(id)
      if (!user) return undefined
      return {
        accountId: id,
        claims: async () => ({ sub: id, name: user.fullName || 'Гравець', email: user.email }),
      }
    },
  })
  provider.proxy = app.inProduction
  return provider
}

let providerPromise: Promise<Provider> | undefined
export const oidc = () =>
  (providerPromise ??= createProvider().catch((error) => {
    providerPromise = undefined
    throw error
  }))
