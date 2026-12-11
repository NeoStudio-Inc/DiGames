import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('oauth_clients', (table) => {
      table.string('id', 64).primary()
      table.integer('project_id').unsigned().notNullable().references('projects.id')
      table.string('name', 120).notNullable()
      table.string('type', 12).notNullable()
      table.text('encrypted_secret').nullable()
      table.text('redirect_uris').notNullable()
      table.string('scopes', 240).notNullable()
      table.boolean('active').notNullable().defaultTo(true)
      table.timestamp('created_at').notNullable()
      table.index(['project_id', 'id'])
    })
    this.schema.createTable('oauth_artifacts', (table) => {
      table.string('model', 40).notNullable()
      table.string('id', 64).notNullable()
      table.text('payload', 'mediumtext').notNullable()
      table.string('grant_id', 64).nullable()
      table.string('client_id', 64).nullable()
      table.string('account_id', 24).nullable()
      table.string('uid', 64).nullable()
      table.string('user_code', 64).nullable()
      table.bigInteger('expires_at').nullable()
      table.bigInteger('consumed_at').nullable()
      table.bigInteger('updated_at').notNullable()
      table.bigInteger('last_used_at').nullable()
      table.primary(['model', 'id'])
      table.index(['grant_id'])
      table.index(['client_id'])
      table.index(['account_id', 'model'])
      table.index(['model', 'uid'])
      table.index(['model', 'user_code'])
    })
    this.schema.createTable('oauth_signing_keys', (table) => {
      table.string('id', 24).primary()
      table.text('encrypted_jwk').notNullable()
    })
    this.schema.createTable('oauth_rate_windows', (table) => {
      table.string('id', 64).primary()
      table.bigInteger('expires_at').notNullable().index()
      table.integer('attempts').unsigned().notNullable().defaultTo(0)
    })
    this.schema.createTable('identity_audit_events', (table) => {
      table.increments('id')
      table.integer('actor_id').unsigned().notNullable().references('users.id')
      table.integer('project_id').unsigned().nullable().references('projects.id')
      table.string('entity_id', 100).notNullable()
      table.string('action', 40).notNullable()
      table.timestamp('created_at').notNullable()
      table.index(['project_id', 'id'])
    })
  }

  async down() {
    this.schema.dropTable('oauth_artifacts')
    this.schema.dropTable('oauth_clients')
    this.schema.dropTable('oauth_signing_keys')
    this.schema.dropTable('oauth_rate_windows')
    this.schema.dropTable('identity_audit_events')
  }
}
