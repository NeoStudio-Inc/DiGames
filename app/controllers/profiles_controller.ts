import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import { Exception } from '@adonisjs/core/exceptions'
import { readFile } from 'node:fs/promises'
import vine from '@vinejs/vine'
import { DateTime } from 'luxon'
import { fileTypeFromBuffer } from 'file-type'
import ProductLicense from '#models/product_license'
import Project from '#models/project'
import User from '#models/user'
import { sqlTime } from '#services/license_keys'
import { grantLibraryLicense, libraryEntries } from '#services/product_library'

const settings = vine.create({
  fullName: vine.string().trim().minLength(1).maxLength(80),
  bio: vine.string().trim().maxLength(500).nullable().optional(),
  publicProfile: vine.boolean(),
  publicLibrary: vine.boolean(),
  allowMessages: vine.boolean(),
})

function profile(user: User) {
  return {
    id: user.id,
    name: user.fullName || 'Гравець',
    bio: user.bio || '',
    avatar: user.avatarData
      ? `/users/${user.id}/avatar?v=${user.updatedAt?.toMillis() ?? 0}`
      : null,
  }
}

export default class ProfilesController {
  async show({ auth, inertia, params }: HttpContext) {
    const user = await User.findOrFail(params.id)
    const own = auth.user?.id === user.id
    if (!own && !user.publicProfile) throw new Exception('Профіль недоступний.', { status: 404 })
    return inertia.render('account', {
      account: {
        view: 'public',
        profile: profile(user),
        library: user.publicLibrary ? await libraryEntries(user.id, true) : null,
        canMessage: !own && user.allowMessages && !!auth.user,
        own,
      },
    })
  }

  async settings({ auth, inertia }: HttpContext) {
    const user = auth.getUserOrFail()
    return inertia.render('account', {
      account: {
        view: 'settings',
        profile: profile(user),
        privacy: {
          publicProfile: user.publicProfile,
          publicLibrary: user.publicLibrary,
          allowMessages: user.allowMessages,
        },
        email: user.email,
      },
    })
  }

  async update({ auth, request, response, session }: HttpContext) {
    const user = auth.getUserOrFail()
    const input = await request.validateUsing(settings)
    await user.merge({ ...input, bio: input.bio || null }).save()
    session.flash('success', 'Профіль збережено.')
    return response.redirect().toPath('/profile')
  }

  async library({ auth, inertia }: HttpContext) {
    return inertia.render('account', {
      account: {
        view: 'library',
        library: await libraryEntries(auth.getUserOrFail().id),
      },
    })
  }

  async claim({ auth, params, request, response, session, inertia }: HttpContext) {
    const user = auth.getUserOrFail()
    const releaseId = Number(request.input('releaseId'))
    const granted = await db.transaction(async (trx) => {
      const project = await Project.query({ client: trx })
        .whereNotNull('publishedAt')
        .where('publishedSlug', params.project)
        .forUpdate()
        .firstOrFail()
      return (
        project.distribution === 'free' &&
        (await grantLibraryLicense(trx, project, user.id, 'free_claim', 'free_claim'))
      )
    })
    if (granted && Number.isSafeInteger(releaseId) && releaseId > 0) {
      const path = `/catalog/${params.project}/downloads/${releaseId}`
      if (request.header('x-inertia')) return inertia.location(path)
      return response.redirect().toPath(path)
    }
    session.flash(
      granted ? 'success' : 'error',
      granted
        ? 'Продукт додано до вашої бібліотеки.'
        : 'Для цього продукту безкоштовне отримання недоступне.'
    )
    return response.redirect().toPath(`/catalog/${params.project}`)
  }

  async purchase({ auth, params, response, session }: HttpContext) {
    const user = auth.getUserOrFail()
    const outcome = await db.transaction(async (trx) => {
      const project = await Project.query({ client: trx })
        .whereNotNull('publishedAt')
        .where('publishedSlug', params.project)
        .forUpdate()
        .firstOrFail()
      if (project.distribution !== 'paid' || project.finalPriceUah < 1) return 'not_paid' as const
      const existing = await ProductLicense.query({ client: trx })
        .where('projectId', project.id)
        .where('userId', user.id)
        .first()
      if (existing) {
        return existing.effectiveStatus === 'active'
          ? ('already_owned' as const)
          : ('blocked' as const)
      }
      const account = await trx.from('users').where('id', user.id).forUpdate().firstOrFail()
      const currentBalance = Number(account.balance_uah ?? 0)
      const cost = project.finalPriceUah
      if (currentBalance < cost) return 'insufficient' as const
      const nextBalance = currentBalance - cost
      await trx.from('users').where('id', user.id).update({ balance_uah: nextBalance })
      await trx.table('balance_transactions').insert({
        user_id: user.id,
        type: 'purchase',
        amount_uah: -cost,
        balance_after: nextBalance,
        description: `Покупка: ${project.publishedName ?? project.name}`,
        project_id: project.id,
        created_at: sqlTime(DateTime.utc()),
      })
      const granted = await grantLibraryLicense(trx, project, user.id, 'purchase', 'balance')
      return granted ? ('purchased' as const) : ('blocked' as const)
    })
    const messages = {
      purchased: 'Покупку успішно оформлено! Продукт додано до вашої бібліотеки.',
      already_owned: 'Цей продукт уже є у вашій бібліотеці.',
      insufficient: 'Недостатньо коштів на балансі для покупки цього продукту.',
      not_paid: 'Цей продукт недоступний для покупки за баланс.',
      blocked: 'Для цього продукту вже існує неактивний або заблокований запис ліцензії.',
    }
    session.flash(outcome === 'purchased' ? 'success' : 'error', messages[outcome])
    return response.redirect().toPath(`/catalog/${params.project}`)
  }

  async libraryVisibility({ auth, params, request, response }: HttpContext) {
    const user = auth.getUserOrFail()
    const { hidden } = await request.validateUsing(vine.create({ hidden: vine.boolean() }))
    await db
      .from('library_entries')
      .where({ user_id: user.id, project_id: Number(params.id) })
      .update({ hidden_at: hidden ? new Date() : null })
    return response.redirect().toPath('/library')
  }

  async avatar({ auth, params, response }: HttpContext) {
    const user = await User.query()
      .where('id', params.id)
      .whereNotNull('avatar_data')
      .if(Number(params.id) !== auth.user?.id, (query) => query.where('public_profile', true))
      .firstOrFail()
    const [mime, data] = user.avatarData!.split(',')
    response.header('Content-Type', mime)
    response.header('X-Content-Type-Options', 'nosniff')
    response.header('Cache-Control', 'private, no-store')
    return response.send(Buffer.from(data, 'base64'))
  }

  async uploadAvatar({ auth, request, response, session }: HttpContext) {
    const user = auth.getUserOrFail()
    const file = request.file('avatar', { size: '512kb', extnames: ['jpg', 'jpeg', 'png', 'webp'] })
    if (!file?.isValid || !file.tmpPath) {
      session.flash('error', 'Оберіть зображення JPG, PNG або WebP до 512 КБ.')
      return response.redirect().toPath('/profile')
    }
    const data = await readFile(file.tmpPath)
    const type = await fileTypeFromBuffer(data).catch(() => undefined)
    if (!type || !['image/jpeg', 'image/png', 'image/webp'].includes(type.mime)) {
      session.flash('error', 'Формат файлу не підтримується.')
      return response.redirect().toPath('/profile')
    }
    user.avatarData = `${type.mime},${data.toString('base64')}`
    await user.save()
    session.flash('success', 'Аватар оновлено.')
    return response.redirect().toPath('/profile')
  }

  async removeAvatar({ auth, response, session }: HttpContext) {
    const user = auth.getUserOrFail()
    await db.from('users').where('id', user.id).update({ avatar_data: null })
    session.flash('success', 'Аватар видалено.')
    return response.redirect().toPath('/profile')
  }
}
