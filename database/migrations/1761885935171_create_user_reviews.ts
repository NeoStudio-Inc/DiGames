import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('user_reviews', (table) => {
      table.increments('id')
      table
        .integer('project_id')
        .unsigned()
        .notNullable()
        .references('projects.id')
        .onDelete('RESTRICT')
      table
        .integer('user_id')
        .unsigned()
        .notNullable()
        .references('users.id')
        .onDelete('RESTRICT')
      table.tinyint('rating').unsigned().notNullable()
      table.text('body').notNullable()
      table.string('status', 16).notNullable().defaultTo('approved')
      table.text('reply').nullable()
      table.timestamp('replied_at').nullable()
      table.timestamp('moderated_at').nullable()
      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').notNullable()
      table.unique(['project_id', 'user_id'])
      table.index(['project_id', 'status'])
      table.index(['status', 'created_at'])
    })
  }

  async down() {
    this.schema.dropTable('user_reviews')
  }
}
