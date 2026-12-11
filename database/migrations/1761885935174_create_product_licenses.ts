import { randomUUID } from 'node:crypto'
import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('projects', (table) => {
      table.string('distribution', 12).notNullable().defaultTo('free')
    })
    this.schema.alterTable('library_entries', (table) => {
      table.timestamp('hidden_at').nullable()
    })
    this.schema.createTable('product_licenses', (table) => {
      table.uuid('id').primary()
      table.integer('user_id').unsigned().notNullable().references('users.id')
      table.integer('project_id').unsigned().notNullable().references('projects.id')
      table.integer('developer_id').unsigned().notNullable().references('users.id')
      table.string('type', 16).notNullable()
      table.string('source', 24).notNullable()
      table.string('status', 16).notNullable()
      table.timestamp('issued_at').notNullable()
      table.timestamp('expires_at').nullable()
      table.timestamp('revoked_at').nullable()
      table.text('revocation_reason').nullable()
      table.unique(['user_id', 'project_id'])
    })

    this.defer(async (trx) => {
      let afterUser = 0
      let afterProject = 0
      for (;;) {
        const entries = await trx
          .from('library_entries as entry')
          .join('projects as project', 'entry.project_id', 'project.id')
          .select('entry.user_id', 'entry.project_id', 'entry.created_at', 'project.owner_id')
          .where((query) =>
            query
              .where('entry.user_id', '>', afterUser)
              .orWhere((same) =>
                same.where('entry.user_id', afterUser).where('entry.project_id', '>', afterProject)
              )
          )
          .orderBy('entry.user_id')
          .orderBy('entry.project_id')
          .limit(200)
        if (!entries.length) break
        await trx.table('product_licenses').insert(
          entries.map((entry) => ({
            id: randomUUID(),
            user_id: entry.user_id,
            project_id: entry.project_id,
            developer_id: entry.owner_id,
            type: 'permanent',
            source: 'purchase',
            status: 'active',
            issued_at: entry.created_at,
          }))
        )
        afterUser = entries.at(-1)!.user_id
        afterProject = entries.at(-1)!.project_id
      }
    })
  }

  async down() {
    this.schema.dropTable('product_licenses')
    this.schema.raw('ALTER TABLE library_entries DROP COLUMN hidden_at')
    this.schema.raw('ALTER TABLE projects DROP COLUMN distribution')
  }
}
