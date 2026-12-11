import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('users', (table) => {
      table.boolean('commercial_verified').notNullable().defaultTo(false)
      table.timestamp('activation_window').nullable()
      table.integer('activation_attempts').unsigned().notNullable().defaultTo(0)
    })
    this.schema.createTable('license_key_batches', (table) => {
      table.increments('id')
      table.integer('project_id').unsigned().notNullable().references('projects.id')
      table.integer('developer_id').unsigned().notNullable().references('users.id')
      table.string('name', 120).notNullable()
      table.string('purpose', 240).notNullable()
      table.timestamp('active_until').nullable()
      table.integer('license_days').unsigned().nullable()
      table.timestamp('created_at').notNullable()
      table.index(['project_id', 'id'])
    })
    this.schema.createTable('license_keys', (table) => {
      table.increments('id')
      table.integer('batch_id').unsigned().notNullable().references('license_key_batches.id')
      table.string('digest', 64).notNullable().unique()
      table.string('suffix', 5).notNullable()
      table.uuid('license_id').nullable().unique().references('product_licenses.id')
      table.timestamp('activated_at').nullable()
      table.timestamp('revoked_at').nullable()
      table.index(['batch_id', 'id'])
    })
    this.schema.createTable('license_revocation_requests', (table) => {
      table.increments('id')
      table.integer('key_id').unsigned().notNullable().references('license_keys.id')
      table.integer('requested_by').unsigned().notNullable().references('users.id')
      table.string('reason', 32).notNullable()
      table.text('description').notNullable()
      table.text('evidence').nullable()
      table.string('status', 24).notNullable()
      table.timestamp('created_at').notNullable()
      table.index(['status', 'id'])
      table.index(['key_id', 'id'])
    })
    this.schema.createTable('license_revocation_events', (table) => {
      table.increments('id')
      table
        .integer('request_id')
        .unsigned()
        .notNullable()
        .references('license_revocation_requests.id')
      table.integer('actor_id').unsigned().notNullable().references('users.id')
      table.string('action', 24).notNullable()
      table.text('note').nullable()
      table.timestamp('created_at').notNullable()
      table.index(['request_id', 'id'])
    })
    this.schema.createTable('license_appeals', (table) => {
      table.increments('id')
      table
        .integer('request_id')
        .unsigned()
        .notNullable()
        .unique()
        .references('license_revocation_requests.id')
      table.integer('user_id').unsigned().notNullable().references('users.id')
      table.text('description').notNullable()
      table.string('status', 16).notNullable()
      table.timestamp('created_at').notNullable()
    })
  }

  async down() {
    this.schema.dropTable('license_appeals')
    this.schema.dropTable('license_revocation_events')
    this.schema.dropTable('license_revocation_requests')
    this.schema.dropTable('license_keys')
    this.schema.dropTable('license_key_batches')
    for (const column of ['activation_attempts', 'activation_window', 'commercial_verified']) {
      this.schema.raw(`ALTER TABLE users DROP COLUMN ${column}`)
    }
  }
}
