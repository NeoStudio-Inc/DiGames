import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import { oidc } from '#services/dgames_id'
import { createHash } from 'node:crypto'
import db from '@adonisjs/lucid/services/db'

const protocolPaths = new Set([
  '/oauth/authorize',
  '/oauth/token',
  '/oauth/revoke',
  '/oauth/userinfo',
  '/.well-known/openid-configuration',
  '/.well-known/jwks.json',
])

export default class OidcProtocolMiddleware {
  async handle({ request, response }: HttpContext, next: NextFn) {
    const path = request.url().split('?')[0]
    if (!protocolPaths.has(path) && !/^\/oauth\/authorize\/[^/]+$/.test(path)) return next()
    if (path === '/oauth/token' || path === '/oauth/revoke' || path === '/oauth/authorize') {
      const window = Math.floor(Date.now() / 60000)
      const id = createHash('sha256').update(`${window}:${path}:${request.ip()}`).digest('hex')
      await db
        .table('oauth_rate_windows')
        .insert({ id, expires_at: window + 1 })
        .onConflict('id')
        .ignore()
      const allowed = await db
        .from('oauth_rate_windows')
        .where('id', id)
        .where('attempts', '<', 60)
        .increment('attempts', 1)
      if (!allowed) {
        response.header('Retry-After', '60')
        return response.status(429).json({ error: 'temporarily_unavailable' })
      }
      if (Math.random() < 0.01)
        await db
          .from('oauth_rate_windows')
          .where('expires_at', '<', window - 1)
          .delete()
    }
    await (await oidc()).callback()(request.request, response.response)
  }
}
