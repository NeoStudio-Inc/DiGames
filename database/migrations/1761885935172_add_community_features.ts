import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('users', (table) => {
      table.text('bio').nullable()
      table.text('avatar_data', 'mediumtext').nullable()
      table.boolean('public_profile').notNullable().defaultTo(false)
      table.boolean('public_library').notNullable().defaultTo(false)
      table.boolean('allow_messages').notNullable().defaultTo(false)
      table.boolean('interaction_block_permanent').notNullable().defaultTo(false)
      table.timestamp('interaction_block_until').nullable()
    })
    this.schema.createTable('library_entries', (table) => {
      table.integer('user_id').unsigned().notNullable().references('users.id').onDelete('CASCADE')
      table
        .integer('project_id')
        .unsigned()
        .notNullable()
        .references('projects.id')
        .onDelete('CASCADE')
      table.string('purchase_reference', 160).notNullable()
      table.string('purchased_title', 120).notNullable()
      table.timestamp('created_at').notNullable()
      table.primary(['user_id', 'project_id'])
    })
    this.schema.createTable('direct_messages', (table) => {
      table.increments('id')
      table.integer('sender_id').unsigned().notNullable().references('users.id')
      table.integer('recipient_id').unsigned().notNullable().references('users.id')
      table.text('body').notNullable()
      table.timestamp('created_at').notNullable()
      table.timestamp('removed_at').nullable()
      table.index(['sender_id', 'recipient_id', 'id'])
      table.index(['recipient_id', 'id'])
    })
    this.schema.createTable('content_reports', (table) => {
      table.increments('id')
      table.integer('reporter_id').unsigned().notNullable().references('users.id')
      table.integer('author_id').unsigned().notNullable().references('users.id')
      table.string('kind', 12).notNullable()
      table.integer('target_id').unsigned().notNullable()
      table.string('reason', 24).notNullable()
      table.text('snapshot').notNullable()
      table.timestamp('created_at').notNullable()
      table.timestamp('decided_at').nullable()
      table.integer('moderator_id').unsigned().nullable().references('users.id')
      table.string('decision', 24).nullable()
      table.string('block_duration', 12).nullable()
      table.unique(['reporter_id', 'kind', 'target_id'])
      table.index(['decided_at', 'id'])
    })
  }

  async down() {
    this.schema.dropTable('content_reports')
    this.schema.dropTable('direct_messages')
    this.schema.dropTable('library_entries')
    for (const column of [
      'bio',
      'avatar_data',
      'public_profile',
      'public_library',
      'allow_messages',
      'interaction_block_permanent',
      'interaction_block_until',
    ]) {
      this.schema.raw(`ALTER TABLE users DROP COLUMN ${column}`)
    }
  }
}
