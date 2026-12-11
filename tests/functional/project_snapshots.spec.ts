import { rm } from 'node:fs/promises'
import app from '@adonisjs/core/services/app'
import db from '@adonisjs/lucid/services/db'
import { test } from '@japa/runner'
import Project from '#models/project'
import ProjectReview from '#models/project_review'
import User from '#models/user'
import { mediaRoot } from '#services/project_media'

// Minimal valid 1x1 PNG bytes
const pngBytes = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64'
)

class TestSession {
  private cookies = new Map<string, string>()
  private inertiaVersion = ''

  constructor(private baseUrl: string) {}

  private cookieHeader() {
    return [...this.cookies.entries()].map(([k, v]) => `${k}=${v}`).join('; ')
  }

  private storeCookies(response: Response) {
    const raw = response.headers.getSetCookie?.() ?? []
    for (const entry of raw) {
      const pair = entry.split(';', 1)[0]
      const eq = pair.indexOf('=')
      if (eq > 0) this.cookies.set(pair.slice(0, eq), pair.slice(eq + 1))
    }
  }

  private xsrfHeader() {
    const token = this.cookies.get('XSRF-TOKEN')
    return token ? decodeURIComponent(token) : ''
  }

  async request(path: string, init: RequestInit = {}): Promise<Response> {
    const headers = new Headers(init.headers)
    const cookie = this.cookieHeader()
    if (cookie) headers.set('cookie', cookie)
    if (init.method && init.method !== 'GET' && init.method !== 'HEAD') {
      const xsrf = this.xsrfHeader()
      if (xsrf) headers.set('x-xsrf-token', xsrf)
    }
    if (this.inertiaVersion && !headers.has('x-inertia')) {
      headers.set('x-inertia', 'true')
      headers.set('x-inertia-version', this.inertiaVersion)
    }
    const response = await fetch(this.baseUrl + path, {
      ...init,
      headers,
      redirect: 'manual',
    })
    this.storeCookies(response)
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location')
      if (location) {
        const nextPath = location.startsWith('http')
          ? new URL(location).pathname + new URL(location).search
          : location
        return this.request(nextPath, { method: 'GET' })
      }
    }
    return response
  }

  async initInertia() {
    const response = await fetch(this.baseUrl + '/login')
    this.storeCookies(response)
    const html = await response.text()
    const scriptMatch = html.match(/<script[^>]*data-page="app"[^>]*>([\s\S]*?)<\/script>/)
    if (scriptMatch) {
      const page = JSON.parse(scriptMatch[1])
      this.inertiaVersion = page.version ?? ''
      return
    }
    const attrMatch = html.match(/data-page="(\{[^"]+\})"/)
    if (attrMatch) {
      const page = JSON.parse(attrMatch[1].replaceAll('&quot;', '"'))
      this.inertiaVersion = page.version ?? ''
    }
  }

  async login(email: string, password: string) {
    await this.initInertia()
    const response = await this.request('/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    return response
  }

  async getStatus(path: string) {
    const response = await this.request(path, { method: 'GET' })
    return response.status
  }

  async getPage(path: string) {
    const response = await this.request(path, { method: 'GET' })
    const body = response.headers.get('content-type')?.includes('application/json')
      ? ((await response.json()) as { component: string; props: Record<string, any> })
      : null
    return { status: response.status, page: body }
  }

  async postJson(path: string, payload: Record<string, unknown>, method = 'POST') {
    return this.request(path, {
      method,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    })
  }

  async uploadMedia(projectId: number, field: string, version: number) {
    const form = new FormData()
    form.set('field', field)
    form.set('version', String(version))
    form.set('file', new Blob([pngBytes], { type: 'image/png' }), 'cover.png')
    return this.request(`/developers/console/projects/${projectId}/media`, {
      method: 'POST',
      body: form,
    })
  }
}

function validMetadataPayload(version: number, overrides: Record<string, unknown> = {}) {
  return {
    version,
    name: 'Alpha Game',
    slug: 'alpha-game',
    kind: 'game',
    studio: 'Alpha Studio',
    summary: 'Short alpha summary',
    description: 'Full alpha description',
    category: 'Аркада',
    genres: ['Платформер'],
    platforms: ['Windows'],
    languages: ['Українська'],
    ageRating: '12+',
    website: 'https://example.com',
    supportEmail: 'support@example.com',
    ...overrides,
  }
}

test.group('Project snapshots', (group) => {
  let baseUrl = ''

  group.setup(async () => {
    const server = await app.container.make('server')
    const address = server.getNodeServer()?.address()
    if (!address || typeof address === 'string') {
      throw new Error('Could not resolve test HTTP server address')
    }
    baseUrl = `http://127.0.0.1:${address.port}`
  })

  group.each.setup(async () => {
    await db.from('project_reviews').delete()
    await db.from('projects').delete()
    await db.from('users').delete()
    await rm(mediaRoot, { recursive: true, force: true })
  })

  group.each.teardown(async () => {
    await rm(mediaRoot, { recursive: true, force: true })
  })

  test('published project can be edited, submitted, rejected, discarded, and updated without unpublishing', async ({
    assert,
  }) => {
    await User.create({
      email: 'dev@example.com',
      fullName: 'Dev User',
      password: 'password123',
      isModerator: false,
    })
    await User.create({
      email: 'mod@example.com',
      fullName: 'Mod User',
      password: 'password123',
      isModerator: true,
    })
    await User.create({
      email: 'other@example.com',
      fullName: 'Other Dev',
      password: 'password123',
      isModerator: false,
    })

    const dev = new TestSession(baseUrl)
    await dev.login('dev@example.com', 'password123')
    const mod = new TestSession(baseUrl)
    await mod.login('mod@example.com', 'password123')
    const anon = new TestSession(baseUrl)
    await anon.initInertia()

    // 1. Create draft, fill metadata, upload initial cover, submit for initial review
    await dev.postJson('/developers/console/projects', { name: 'Alpha Game', kind: 'game' })
    const created = await Project.firstOrFail()
    await dev.postJson(
      `/developers/console/projects/${created.id}`,
      validMetadataPayload(created.version),
      'PATCH'
    )
    await created.refresh()
    await dev.uploadMedia(created.id, 'coverUrl', created.version)
    await created.refresh()
    const initialCover = created.metadata.coverUrl!
    assert.isString(initialCover)

    await dev.postJson(`/developers/console/projects/${created.id}/publication`, {
      version: created.version,
      action: 'submit',
    })

    // Before approval: not on storefront, cover hidden from anonymous visitors
    assert.equal(await anon.getStatus('/catalog/alpha-game'), 404)
    const pendingCoverRes = await fetch(baseUrl + initialCover)
    assert.equal(pendingCoverRes.status, 404)

    // 2. Moderator approves initial publication
    const review1 = await ProjectReview.query().where('projectId', created.id).firstOrFail()
    await mod.postJson(`/moderation/projects/${review1.id}/decision`, {
      decision: 'approved',
      reason: 'Looks good',
    })

    const live1 = await anon.getPage('/catalog/alpha-game')
    assert.equal(live1.status, 200)
    assert.equal(live1.page?.props.selected.name, 'Alpha Game')
    assert.equal(live1.page?.props.selected.metadata.coverUrl, initialCover)
    const liveCoverRes = await fetch(baseUrl + initialCover)
    assert.equal(liveCoverRes.status, 200)

    // 3. Edit published project WITHOUT unpublishing (metadata + new slug + new cover)
    await created.refresh()
    await dev.postJson(
      `/developers/console/projects/${created.id}`,
      validMetadataPayload(created.version, {
        name: 'Alpha Game v2',
        slug: 'alpha-game-v2',
        summary: 'Updated draft summary',
      }),
      'PATCH'
    )
    await created.refresh()
    assert.equal(created.status, 'draft')
    assert.isNotNull(created.publishedAt)
    assert.equal(created.publishedSlug, 'alpha-game')
    assert.isTrue(created.hasUnpublishedChanges())

    await dev.uploadMedia(created.id, 'coverUrl', created.version)
    await created.refresh()
    const draftCover = created.metadata.coverUrl!
    assert.notEqual(draftCover, initialCover)

    // Live storefront still serves v1 and original cover; draft slug & draft cover are NOT public!
    const stillLive = await anon.getPage('/catalog/alpha-game')
    assert.equal(stillLive.status, 200)
    assert.equal(stillLive.page?.props.selected.name, 'Alpha Game')
    assert.equal(stillLive.page?.props.selected.metadata.summary, 'Short alpha summary')
    assert.equal(stillLive.page?.props.selected.metadata.coverUrl, initialCover)
    assert.equal(await anon.getStatus('/catalog/alpha-game-v2'), 404)
    const oldCoverAfterEdit = await fetch(baseUrl + initialCover)
    assert.equal(oldCoverAfterEdit.status, 200)
    const draftCoverAnon = await fetch(baseUrl + draftCover)
    assert.equal(draftCoverAnon.status, 404)
    assert.equal(await dev.getStatus(draftCover), 200)

    // Storefront search & catalog match the published snapshot, not the unpublished draft
    const searchOld = await anon.getPage('/catalog?q=Alpha+Game')
    assert.equal(searchOld.page?.props.projects.length, 1)
    assert.equal(searchOld.page?.props.projects[0].slug, 'alpha-game')
    const searchDraft = await anon.getPage('/catalog?q=alpha-game-v2')
    assert.equal(searchDraft.page?.props.projects.length, 0)

    // Another developer cannot claim the live published_slug 'alpha-game' in their draft
    const other = new TestSession(baseUrl)
    await other.login('other@example.com', 'password123')
    await other.postJson('/developers/console/projects', { name: 'Copycat', kind: 'game' })
    const otherProject = await Project.query().whereNot('id', created.id).firstOrFail()
    await other.postJson(
      `/developers/console/projects/${otherProject.id}`,
      validMetadataPayload(otherProject.version, { name: 'Copycat', slug: 'alpha-game' }),
      'PATCH'
    )
    await otherProject.refresh()
    assert.notEqual(otherProject.slug, 'alpha-game')

    // 4. Submit update -> withdraw -> submit again -> moderator requests changes:
    // published version stays live the entire time!
    await dev.postJson(`/developers/console/projects/${created.id}/publication`, {
      version: created.version,
      action: 'submit',
    })
    await created.refresh()
    assert.equal(created.status, 'pending')
    assert.equal(await anon.getStatus('/catalog/alpha-game'), 200)

    await dev.postJson(`/developers/console/projects/${created.id}/publication`, {
      version: created.version,
      action: 'withdraw',
    })
    await created.refresh()
    assert.equal(created.status, 'draft')
    assert.equal(await anon.getStatus('/catalog/alpha-game'), 200)

    await dev.postJson(`/developers/console/projects/${created.id}/publication`, {
      version: created.version,
      action: 'submit',
    })
    const review2 = await ProjectReview.query()
      .where('projectId', created.id)
      .orderBy('id', 'desc')
      .firstOrFail()
    await mod.postJson(`/moderation/projects/${review2.id}/decision`, {
      decision: 'changes_requested',
      reason: 'Please adjust screenshots',
    })
    await created.refresh()
    assert.equal(created.status, 'changes_requested')
    assert.isNotNull(created.publishedAt)
    assert.equal(await anon.getStatus('/catalog/alpha-game'), 200)

    // 5. Resubmit and approve -> live storefront switches atomically to v2
    await dev.postJson(`/developers/console/projects/${created.id}/publication`, {
      version: created.version,
      action: 'submit',
    })
    const review3 = await ProjectReview.query()
      .where('projectId', created.id)
      .orderBy('id', 'desc')
      .firstOrFail()
    await mod.postJson(`/moderation/projects/${review3.id}/decision`, {
      decision: 'approved',
      reason: '',
    })

    assert.equal(await anon.getStatus('/catalog/alpha-game'), 404)
    const live2 = await anon.getPage('/catalog/alpha-game-v2')
    assert.equal(live2.status, 200)
    assert.equal(live2.page?.props.selected.name, 'Alpha Game v2')
    assert.equal(live2.page?.props.selected.metadata.coverUrl, draftCover)
    const newCoverRes = await fetch(baseUrl + draftCover)
    assert.equal(newCoverRes.status, 200)

    // 6. Edit draft then discard draft changes -> reverts working copy to published snapshot
    await created.refresh()
    await dev.postJson(
      `/developers/console/projects/${created.id}`,
      validMetadataPayload(created.version, {
        name: 'Temporary Title',
        slug: 'temp-slug',
      }),
      'PATCH'
    )
    await created.refresh()
    assert.equal(created.status, 'draft')
    await dev.postJson(`/developers/console/projects/${created.id}/publication`, {
      version: created.version,
      action: 'discard',
    })
    await created.refresh()
    assert.equal(created.status, 'published')
    assert.equal(created.name, 'Alpha Game v2')
    assert.equal(created.slug, 'alpha-game-v2')
    assert.isFalse(created.hasUnpublishedChanges())
    assert.equal(await anon.getStatus('/catalog/alpha-game-v2'), 200)

    // 7. Explicit unpublish removes from storefront, and republish restores without review
    await dev.postJson(`/developers/console/projects/${created.id}/publication`, {
      version: created.version,
      action: 'unpublish',
    })
    await created.refresh()
    assert.isNull(created.publishedAt)
    assert.equal(await anon.getStatus('/catalog/alpha-game-v2'), 404)

    await dev.postJson(`/developers/console/projects/${created.id}/publication`, {
      version: created.version,
      action: 'submit',
    })
    await created.refresh()
    assert.equal(created.status, 'published')
    assert.isNotNull(created.publishedAt)
    assert.equal(await anon.getStatus('/catalog/alpha-game-v2'), 200)

    // Sanity check DB columns match published snapshot
    const row = await db.from('projects').where('id', created.id).firstOrFail()
    assert.equal(row.published_name, 'Alpha Game v2')
    assert.equal(row.published_slug, 'alpha-game-v2')
  })
})
