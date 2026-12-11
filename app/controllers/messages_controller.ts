import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import vine from '@vinejs/vine'
import { DateTime } from 'luxon'
import User from '#models/user'

const message = vine.create({ body: vine.string().trim().minLength(1).maxLength(2000) })

export default class MessagesController {
  async index({ auth, inertia, params, request }: HttpContext) {
    const user = auth.getUserOrFail()
    const peers = await db
      .from('direct_messages')
      .where((query) => query.where('sender_id', user.id).orWhere('recipient_id', user.id))
      .select(
        db.raw('CASE WHEN sender_id = ? THEN recipient_id ELSE sender_id END AS peer_id', [user.id])
      )
      .max('id as latest')
      .groupBy('peer_id')
      .orderBy('latest', 'desc')
    const contacts = await User.query()
      .select('id', 'fullName')
      .whereIn(
        'id',
        peers.map(({ peer_id }) => peer_id)
      )
    const names = new Map(contacts.map((contact) => [contact.id, contact.fullName || 'Гравець']))
    const id = Number(params.id)
    const peer = id
      ? await User.query()
          .where('id', id)
          .whereNot('id', user.id)
          .if(!names.has(id), (query) =>
            query.where('public_profile', true).where('allow_messages', true)
          )
          .firstOrFail()
      : null
    const before = Number(request.input('before'))
    const rows = peer
      ? await db
          .from('direct_messages')
          .where((query) =>
            query
              .where({ sender_id: user.id, recipient_id: peer.id })
              .orWhere({ sender_id: peer.id, recipient_id: user.id })
          )
          .if(Number.isSafeInteger(before) && before > 0, (query) => query.where('id', '<', before))
          .orderBy('id', 'desc')
          .limit(51)
      : []
    const items = rows
      .slice(0, 50)
      .reverse()
      .map((row) => ({
        id: Number(row.id),
        own: Number(row.sender_id) === user.id,
        body: row.removed_at ? null : String(row.body),
        createdAt:
          row.created_at instanceof Date
            ? row.created_at.toISOString()
            : String(row.created_at).replace(' ', 'T') + 'Z',
      }))
    return inertia.render('account', {
      account: {
        view: 'messages',
        threads: peers.map(({ peer_id }) => ({
          id: Number(peer_id),
          name: names.get(Number(peer_id)) ?? 'Гравець',
        })),
        peer: peer
          ? { id: peer.id, name: peer.fullName || 'Гравець', publicProfile: peer.publicProfile }
          : null,
        messages: items,
        before: rows.length > 50 ? items[0].id : null,
        canSend: !!peer && peer.allowMessages && !user.interactionsBlocked && user.allowMessages,
      },
    })
  }

  async send({ auth, params, request, response, session }: HttpContext) {
    const { body } = await request.validateUsing(message)
    const user = auth.getUserOrFail()
    const id = Number(params.id)
    const sent = await db.transaction(async (trx) => {
      const accounts = await User.query({ client: trx })
        .whereIn('id', [user.id, id])
        .orderBy('id')
        .forUpdate()
      const sender = accounts.find((account) => account.id === user.id)
      const recipient = accounts.find((account) => account.id === id && account.id !== user.id)
      if (!sender?.allowMessages || sender.interactionsBlocked || !recipient?.allowMessages)
        return false
      if (!recipient.publicProfile) {
        const existing = await trx
          .from('direct_messages')
          .where({ sender_id: sender.id, recipient_id: recipient.id })
          .orWhere({ sender_id: recipient.id, recipient_id: sender.id })
          .first()
        if (!existing) return false
      }
      await trx.table('direct_messages').insert({
        sender_id: sender.id,
        recipient_id: recipient.id,
        body,
        created_at: DateTime.utc().toSQL({ includeOffset: false }),
      })
      return true
    })
    if (!sent) session.flash('error', 'Надсилання недоступне. Перевірте налаштування повідомлень.')
    return response.redirect().toPath(`/messages/${id}`)
  }
}
