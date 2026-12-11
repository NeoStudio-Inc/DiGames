import { rm } from 'node:fs/promises'
import app from '@adonisjs/core/services/app'
import db from '@adonisjs/lucid/services/db'
import { test } from '@japa/runner'
import { DateTime } from 'luxon'
import { createHash, randomBytes } from 'node:crypto'
import Project from '#models/project'
import ProjectReview from '#models/project_review'
import User from '#models/user'
import { mediaRoot } from '#services/project_media'
import { grantLibraryLicense } from '#services/product_library'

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

  async request(path: string, init: RequestInit = {}, follow = true): Promise<Response> {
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
    if (follow && response.status >= 300 && response.status < 400) {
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
    await db.from('identity_audit_events').delete()
    await db.from('oauth_artifacts').delete()
    await db.from('oauth_clients').delete()
    await db.from('license_revocation_events').delete()
    await db.from('license_appeals').delete()
    await db.from('license_revocation_requests').delete()
    await db.from('license_keys').delete()
    await db.from('license_key_batches').delete()
    await db.from('content_reports').delete()
    await db.from('project_releases').delete()
    await db.from('direct_messages').delete()
    await db.from('library_entries').delete()
    await db.from('product_licenses').delete()
    await db.from('user_reviews').delete()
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
    const history = await mod.getPage(`/moderation/projects/history/${review3.id}`)
    assert.isTrue(
      history.page?.props.previous.some(
        (item: { reason: string }) => item.reason === 'Please adjust screenshots'
      )
    )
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

  test('keeps account data private and moderates reports without hiding content early', async ({
    assert,
  }) => {
    const password = 'Community-fixture-password'
    const reader = await User.create({
      email: 'reader@example.test',
      password,
      fullName: 'Читач',
      allowMessages: true,
    })
    const writer = await User.create({
      email: 'writer@example.test',
      password,
      fullName: 'Автор',
      allowMessages: true,
    })
    const moderator = await User.create({
      email: 'moderator@example.test',
      password,
      isModerator: true,
    })
    const readerSession = new TestSession(baseUrl)
    const writerSession = new TestSession(baseUrl)
    const moderatorSession = new TestSession(baseUrl)
    const guest = new TestSession(baseUrl)
    await readerSession.login(reader.email, password)
    await writerSession.login(writer.email, password)
    await moderatorSession.login(moderator.email, password)
    await guest.initInertia()

    assert.equal(await guest.getStatus(`/users/${writer.id}`), 404)
    await writerSession.postJson(
      '/profile',
      {
        fullName: 'Автор',
        bio: 'Тестовий опис',
        publicProfile: true,
        publicLibrary: false,
        allowMessages: true,
      },
      'PATCH'
    )
    const publicProfile = await guest.getPage(`/users/${writer.id}`)
    assert.equal(publicProfile.page?.props.account.profile.bio, 'Тестовий опис')
    assert.isNull(publicProfile.page?.props.account.library)
    assert.notProperty(publicProfile.page?.props.account.profile, 'email')

    const avatar = new FormData()
    avatar.set('avatar', new Blob([pngBytes], { type: 'image/png' }), 'avatar.png')
    await writerSession.request('/profile/avatar', { method: 'POST', body: avatar })
    assert.equal(await guest.getStatus(`/users/${writer.id}/avatar`), 200)

    const entry = validMetadataPayload(1, { name: 'Космічна гра 100%' })
    const metadata = {
      ...entry,
      iconUrl: null,
      coverUrl: null,
      bannerUrl: null,
      screenshotUrls: [],
      trailerUrl: null,
    }
    const snapshot = {
      name: String(entry.name),
      slug: 'space-game',
      kind: 'game' as const,
      metadata,
    }
    const project = await Project.create({
      ...snapshot,
      ownerId: writer.id,
      status: 'published',
      version: 1,
      publishedAt: DateTime.utc(),
      publishedName: snapshot.name,
      publishedSlug: snapshot.slug,
      publishedKind: 'game',
      publishedSnapshot: snapshot,
    })
    await db.transaction((trx) =>
      grantLibraryLicense(trx, project, writer.id, 'purchase', 'test-order')
    )
    await readerSession.postJson(`/catalog/${project.slug}/claim`, {})
    await readerSession.postJson(`/catalog/${project.slug}/claim`, {})
    assert.lengthOf(await db.from('product_licenses').where('user_id', reader.id), 1)
    await readerSession.postJson(`/library/${project.id}`, { hidden: true }, 'PATCH')
    assert.isTrue((await readerSession.getPage('/library')).page?.props.account.library[0].hidden)
    assert.equal(
      (await db.from('product_licenses').where('user_id', reader.id).firstOrFail()).status,
      'active'
    )
    assert.equal(
      (await writerSession.getPage('/library')).page?.props.account.library[0].id,
      project.id
    )
    assert.isNull((await guest.getPage(`/users/${writer.id}`)).page?.props.account.library)
    assert.lengthOf(
      (await guest.getPage('/catalog?q=' + encodeURIComponent('Космічна'))).page?.props.projects,
      1
    )
    assert.lengthOf((await guest.getPage('/catalog?q=%25')).page?.props.projects, 1)
    assert.lengthOf((await guest.getPage('/catalog?q=_')).page?.props.projects, 0)

    await readerSession.postJson(`/messages/${writer.id}`, { body: 'Тестове повідомлення' })
    const message = await db.from('direct_messages').firstOrFail()
    assert.equal(
      (await writerSession.getPage(`/messages/${reader.id}`)).page?.props.account.messages[0].body,
      message.body
    )
    assert.equal(await moderatorSession.getStatus(`/messages/${reader.id}`), 404)
    await writerSession.postJson(`/reports/message/${message.id}`, { reason: 'spam' })
    const report = await db.from('content_reports').firstOrFail()
    assert.isNull((await db.from('direct_messages').firstOrFail()).removed_at)
    assert.equal(await writerSession.getStatus('/moderation/reports'), 403)
    await moderatorSession.postJson(`/moderation/reports/${report.id}`, {
      decision: 'remove_block',
      duration: '7',
    })
    assert.isNotNull((await db.from('direct_messages').firstOrFail()).removed_at)
    await reader.refresh()
    assert.isTrue(reader.interactionsBlocked)
    await readerSession.postJson(`/catalog/${project.slug}/reviews`, { rating: 5, body: 'Відгук' })
    assert.lengthOf(await db.from('user_reviews'), 0)
    await readerSession.postJson(`/messages/${writer.id}`, { body: 'Ще одне повідомлення' })
    assert.lengthOf(await db.from('direct_messages'), 1)

    const projectPath = `/catalog/${project.slug}`
    await writerSession.postJson(projectPath + '/reviews', { rating: 4, body: 'Приклад відгуку' })
    const review = await db.from('user_reviews').firstOrFail()
    await readerSession.postJson(`/reports/review/${review.id}`, { reason: 'harassment' })
    const reviewReport = await db.from('content_reports').where('kind', 'review').firstOrFail()
    assert.equal((await guest.getPage(projectPath)).page?.props.avgRating, 4)
    await moderatorSession.postJson(`/moderation/reports/${reviewReport.id}`, {
      decision: 'remove',
    })
    assert.equal((await db.from('user_reviews').firstOrFail()).status, 'removed')
    assert.isNull((await guest.getPage(projectPath)).page?.props.avgRating)
    assert.isFalse((await User.findOrFail(writer.id)).interactionsBlocked)
  })

  test('exposes only approved releases and permits one rollback per branch', async ({ assert }) => {
    const password = 'Release-fixture-password'
    const developer = await User.create({ email: 'releases@example.test', password })
    const moderator = await User.create({
      email: 'release-mod@example.test',
      password,
      isModerator: true,
    })
    const dev = new TestSession(baseUrl)
    const mod = new TestSession(baseUrl)
    const guest = new TestSession(baseUrl)
    await dev.login(developer.email, password)
    await mod.login(moderator.email, password)
    await guest.initInertia()
    const snapshot = {
      name: 'Release Game',
      slug: 'release-game',
      kind: 'game' as const,
      metadata: {
        ...validMetadataPayload(1),
        iconUrl: null,
        coverUrl: null,
        bannerUrl: null,
        screenshotUrls: [],
        trailerUrl: null,
      },
    }
    const project = await Project.create({
      ...snapshot,
      ownerId: developer.id,
      status: 'published',
      version: 1,
      publishedAt: DateTime.utc(),
      publishedName: snapshot.name,
      publishedSlug: snapshot.slug,
      publishedKind: 'game',
      publishedSnapshot: snapshot,
    })
    const consolePath = `/developers/console/projects/${project.id}/versions`
    const publicPath = '/catalog/release-game'
    const payload = {
      platform: 'Windows',
      channel: 'stable',
      title: 'Оновлення',
      notes: 'Виправлено запуск.',
      version: '1.0.0',
      downloadUrl: 'https://example.org/game.exe?token=a%2Bz',
      moderatorNote: 'Temporary fixture login',
    }
    assert.deepEqual((await guest.getPage(publicPath)).page?.props.downloads, [])
    await dev.postJson(consolePath, { ...payload, platform: 'Android' })
    assert.lengthOf(await db.from('project_releases'), 0)
    const approve = async (version: string, channel = 'stable') => {
      await dev.postJson(consolePath, { ...payload, version, channel })
      const release = await db.from('project_releases').orderBy('id', 'desc').firstOrFail()
      assert.equal(release.status, 'pending')
      assert.equal(await guest.getStatus(`${publicPath}/downloads/${release.id}`), 404)
      await mod.postJson(`/moderation/releases/${release.id}`, { decision: 'approve' })
      return Number(release.id)
    }
    const oldest = await approve('1.0.0')
    const previous = await approve('1.1.0')
    const latest = await approve('1.2.0')
    const beta = await approve('1.3.0-beta', 'beta')
    const live = (await guest.getPage(publicPath)).page?.props.downloads
    assert.deepEqual(
      live.map((item: { id: number }) => item.id),
      [beta, latest]
    )
    assert.notProperty(live[0], 'moderatorNote')
    const download = await fetch(`${baseUrl}${publicPath}/downloads/${latest}`, {
      redirect: 'manual',
    })
    assert.equal(download.status, 302)
    assert.equal(download.headers.get('location'), payload.downloadUrl)
    await dev.postJson(`${consolePath}/${latest}`, { action: 'rollback' })
    await dev.postJson(`${consolePath}/${previous}`, { action: 'rollback' })
    assert.deepEqual(
      (await guest.getPage(publicPath)).page?.props.downloads.map(
        (item: { id: number }) => item.id
      ),
      [beta, previous]
    )
    assert.equal(await guest.getStatus(`${publicPath}/downloads/${oldest}`), 404)
    assert.equal(await guest.getStatus(`${publicPath}/downloads/${latest}`), 404)
    await mod.postJson(`/reports/project/${project.id}`, {
      reason: 'broken_download',
      description: 'Інсталятор не запускається.',
    })
    const report = await db.from('content_reports').where('kind', 'project').firstOrFail()
    assert.equal(report.description, 'Інсталятор не запускається.')
    assert.equal(await guest.getStatus(publicPath), 200)
  })

  test('authorizes an OIDC client and protects licensed product access', async ({ assert }) => {
    const password = 'Identity-fixture-password'
    const developer = await User.create({ email: 'identity-dev@example.test', password })
    const player = await User.create({ email: 'identity-player@example.test', password })
    const moderator = await User.create({
      email: 'identity-mod@example.test',
      password,
      isModerator: true,
    })
    await db.from('users').where('id', developer.id).update({ commercial_verified: true })
    const dev = new TestSession(baseUrl)
    const browser = new TestSession(baseUrl)
    const admin = new TestSession(baseUrl)
    await dev.login(developer.email, password)
    await browser.login(player.email, password)
    await admin.login(moderator.email, password)
    const snapshot = {
      name: 'Identity Game',
      slug: 'identity-game',
      kind: 'game' as const,
      metadata: {
        ...validMetadataPayload(1),
        iconUrl: null,
        coverUrl: null,
        bannerUrl: null,
        screenshotUrls: [],
        trailerUrl: null,
      },
    }
    const project = await Project.create({
      ...snapshot,
      ownerId: developer.id,
      distribution: 'paid',
      status: 'published',
      version: 1,
      publishedAt: DateTime.utc(),
      publishedName: snapshot.name,
      publishedSlug: snapshot.slug,
      publishedKind: 'game',
      publishedSnapshot: snapshot,
    })
    const consolePath = '/developers/console/projects/' + project.id
    const redirect = 'http://127.0.0.1:43891/callback'
    const registration = await dev.postJson(consolePath + '/dgames-id', {
      name: 'Identity Desktop',
      type: 'desktop',
      redirectUris: [redirect],
      scopes: ['openid', 'license.read', 'offline_access'],
    })
    assert.equal(registration.status, 200)
    const { id: client } = (await registration.json()) as { id: string }
    assert.isString(client)
    const discovery = await fetch(baseUrl + '/.well-known/openid-configuration')
    assert.equal(discovery.status, 200)
    const configuration = (await discovery.json()) as { code_challenge_methods_supported: string[] }
    assert.include(configuration.code_challenge_methods_supported, 'S256')
    const verifier = randomBytes(32).toString('base64url')
    const challenge = createHash('sha256').update(verifier).digest('base64url')
    const authorization =
      '/oauth/authorize?' +
      new URLSearchParams({
        response_type: 'code',
        client_id: client,
        redirect_uri: redirect,
        scope: 'openid license.read offline_access',
        prompt: 'consent',
        state: 'test-state',
        nonce: 'test-nonce',
        code_challenge: challenge,
        code_challenge_method: 'S256',
      })
    async function complete(approve: boolean) {
      const view = await browser.getPage(authorization)
      assert.equal(view.page?.component, 'oidc_consent')
      const agreed = await browser.request(
        '/oauth/interaction/' + view.page?.props.uid,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ approve }),
        },
        false
      )
      assert.equal(agreed.status, 409)
      const resumeUrl = new URL(agreed.headers.get('x-inertia-location')!)
      const resumed = await browser.request(resumeUrl.pathname + resumeUrl.search, {}, false)
      assert.equal(resumed.status, 303)
      return new URL(resumed.headers.get('location')!).searchParams
    }
    const declined = await complete(false)
    assert.equal(declined.get('error'), 'access_denied')
    assert.equal(declined.get('state'), 'test-state')
    const authorized = await complete(true)
    assert.equal(authorized.get('state'), 'test-state')
    const code = authorized.get('code')!
    assert.isString(code)
    const token = (form: Record<string, string>) =>
      fetch(baseUrl + '/oauth/token', {
        method: 'POST',
        body: new URLSearchParams({ client_id: client, ...form }),
      })
    const exchange = {
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirect,
      code_verifier: verifier,
    }
    const tokensResponse = await token(exchange)
    assert.equal(tokensResponse.status, 200)
    const tokens = (await tokensResponse.json()) as {
      id_token: string
      access_token: string
      refresh_token: string
    }
    assert.isString(tokens.id_token)
    assert.isString(tokens.refresh_token)
    const claims = JSON.parse(Buffer.from(tokens.id_token.split('.')[1], 'base64url').toString())
    assert.equal(claims.aud, client)
    assert.equal(claims.nonce, 'test-nonce')
    const check = (access: string) =>
      fetch(baseUrl + '/api/v1/licenses/me?product_id=999', {
        headers: { Authorization: 'Bearer ' + access },
      })
    assert.equal(
      ((await (await check(tokens.access_token)).json()) as { reason: string }).reason,
      'LICENSE_NOT_FOUND'
    )
    const keyBatch = await dev.postJson(consolePath + '/license-keys', {
      name: 'Партія',
      purpose: 'Тест',
      quantity: 1,
    })
    assert.equal(keyBatch.status, 200)
    const { keys } = (await keyBatch.json()) as { keys: string[] }
    await browser.postJson('/library/activate', { key: keys[0] })
    await browser.postJson('/library/activate', { key: keys[0] })
    assert.lengthOf(await db.from('product_licenses'), 1)
    assert.isTrue(
      ((await (await check(tokens.access_token)).json()) as { licensed: boolean }).licensed
    )
    const key = await db.from('license_keys').firstOrFail()
    await dev.postJson(consolePath + '/license-keys/' + key.id + '/revocation', {
      reason: 'fraud',
      description: 'Підтверджені обставини для перевірки модератором.',
      confirmed: true,
    })
    assert.isTrue(
      ((await (await check(tokens.access_token)).json()) as { licensed: boolean }).licensed
    )
    const revocation = await db.from('license_revocation_requests').firstOrFail()
    await admin.postJson(
      '/license-revocations/' + revocation.id,
      { action: 'approved', note: 'Перевірено' },
      'PATCH'
    )
    assert.equal(
      ((await (await check(tokens.access_token)).json()) as { reason: string }).reason,
      'LICENSE_REVOKED'
    )
    const refreshed = await token({
      grant_type: 'refresh_token',
      refresh_token: tokens.refresh_token,
    })
    assert.equal(refreshed.status, 200)
    const renewed = (await refreshed.json()) as { access_token: string; refresh_token: string }
    assert.notEqual(renewed.refresh_token, tokens.refresh_token)
    const connections = await browser.getPage('/profile/connections')
    assert.lengthOf(connections.page?.props.connections, 1)
    await browser.request('/profile/connections/' + connections.page?.props.connections[0].id, {
      method: 'DELETE',
    })
    assert.equal((await check(renewed.access_token)).status, 401)
    assert.equal((await token(exchange)).status, 400)
  })
})
