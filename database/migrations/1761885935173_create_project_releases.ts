import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('project_releases', (table) => {
      table.increments('id')
      table
        .integer('project_id')
        .unsigned()
        .notNullable()
        .references('projects.id')
        .onDelete('CASCADE')
      table.string('platform', 60).notNullable()
      table.string('channel', 12).notNullable()
      table.string('version', 64).notNullable()
      table.string('title', 120).notNullable()
      table.text('notes').notNullable()
      table.text('download_url').notNullable()
      table.text('moderator_note').nullable()
      table.text('decision_note').nullable()
      table.string('status', 16).notNullable()
      table.integer('reviewer_id').unsigned().nullable().references('users.id').onDelete('SET NULL')
      table.timestamp('created_at').notNullable()
      table.timestamp('decided_at').nullable()
      table.index(['project_id', 'platform', 'channel', 'status'])
      table.index(['status', 'id'])
    })
    this.schema.alterTable('content_reports', (table) => table.text('description').nullable())
  }

  async down() {
    this.schema.dropTable('project_releases')
    this.schema.raw('ALTER TABLE content_reports DROP COLUMN description')
  }
}
