import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import vine, { SimpleMessagesProvider } from '@vinejs/vine'
import { DateTime } from 'luxon'
import { fromSqlTime, sqlTime } from '#services/license_keys'

const topUpValidator = vine.create({
  amountUah: vine.number().withoutDecimals().min(1).max(100000),
})

const messagesProvider = new SimpleMessagesProvider({
  required: 'Вкажіть суму поповнення.',
  number: 'Вкажіть коректну суму в гривнях.',
  withoutDecimals: 'Вкажіть цілу суму в гривнях.',
  min: 'Мінімальна сума поповнення — {{ min }} грн.',
  max: 'Максимальна сума за один раз — {{ max }} грн.',
})

export default class BalanceController {
  async index({ auth, inertia }: HttpContext) {
    const user = auth.getUserOrFail()
    const account = await db
      .from('users')
      .where('id', user.id)
      .select('balance_uah')
      .firstOrFail()
    const rows = await db
      .from('balance_transactions as tx')
      .leftJoin('projects as project', 'project.id', 'tx.project_id')
      .where('tx.user_id', user.id)
      .select(
        'tx.id',
        'tx.type',
        'tx.amount_uah',
        'tx.balance_after',
        'tx.description',
        'tx.created_at',
        'project.published_slug'
      )
      .orderBy('tx.id', 'desc')
      .limit(100)

    return inertia.render('account', {
      account: {
        view: 'balance',
        balanceUah: Number(account.balance_uah ?? 0),
        transactions: rows.map((row) => ({
          id: Number(row.id),
          type: String(row.type) as 'topup' | 'purchase' | 'refund',
          amountUah: Number(row.amount_uah),
          balanceAfter: Number(row.balance_after),
          description: String(row.description),
          projectSlug: row.published_slug ? String(row.published_slug) : null,
          createdAt: fromSqlTime(row.created_at).toISO()!,
        })),
      },
    })
  }

  async topUp({ auth, request, response, session }: HttpContext) {
    const user = auth.getUserOrFail()
    const { amountUah } = await request.validateUsing(topUpValidator, { messagesProvider })
    await db.transaction(async (trx) => {
      const account = await trx.from('users').where('id', user.id).forUpdate().firstOrFail()
      const nextBalance = Number(account.balance_uah ?? 0) + amountUah
      await trx.from('users').where('id', user.id).update({ balance_uah: nextBalance })
      await trx.table('balance_transactions').insert({
        user_id: user.id,
        type: 'topup',
        amount_uah: amountUah,
        balance_after: nextBalance,
        description: 'Демо-поповнення балансу',
        project_id: null,
        created_at: sqlTime(DateTime.utc()),
      })
    })
    session.flash('success', `Баланс поповнено на ${amountUah} грн (демо-режим).`)
    return response.redirect().toPath('/balance')
  }
}
