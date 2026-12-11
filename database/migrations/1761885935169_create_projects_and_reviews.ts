import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('users', (table) => {
      table.boolean('is_moderator').notNullable().defaultTo(false)
    })
    this.schema.createTable('projects', (table) => {
      table.increments('id')
      table.integer('owner_id').unsigned().notNullable().references('users.id').onDelete('RESTRICT')
      table.string('slug', 80).notNullable().unique()
      table.string('name', 120).notNullable()
      table.string('kind', 12).notNullable()
      table.string('status', 24).notNullable().defaultTo('draft')
      table.integer('version').unsigned().notNullable().defaultTo(1)
      table.json('metadata').notNullable()
      table.timestamp('published_at').nullable()
      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').notNullable()
      table.index(['owner_id', 'updated_at'])
      table.index(['status', 'published_at'])
    })
    this.schema.createTable('project_reviews', (table) => {
      table.increments('id')
      table
        .integer('project_id')
        .unsigned()
        .notNullable()
        .references('projects.id')
        .onDelete('RESTRICT')
      table.integer('reviewer_id').unsigned().nullable().references('users.id').onDelete('SET NULL')
      table.string('status', 24).notNullable()
      table.json('snapshot').notNullable()
      table.text('reason').nullable()
      table.timestamp('created_at').notNullable()
      table.timestamp('decided_at').nullable()
      table.index(['status', 'created_at'])
      table.index(['project_id', 'created_at'])
    })
  }

  async down() {
    this.schema.dropTable('project_reviews')
    this.schema.dropTable('projects')
    this.schema.alterTable('users', (table) => table.dropColumn('is_moderator'))
  }
}
