import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('projects', (table) => {
      table.integer('price_uah').unsigned().notNullable().defaultTo(0)
      table.integer('discount_percent').unsigned().notNullable().defaultTo(0)
      table.timestamp('discount_ends_at').nullable()
    })

    this.schema.alterTable('users', (table) => {
      table.integer('balance_uah').unsigned().notNullable().defaultTo(0)
    })

    this.schema.createTable('balance_transactions', (table) => {
      table.increments('id')
      table.integer('user_id').unsigned().notNullable().references('users.id')
      table.string('type', 24).notNullable()
      table.integer('amount_uah').notNullable()
      table.integer('balance_after').unsigned().notNullable()
      table.string('description', 240).notNullable()
      table.integer('project_id').unsigned().nullable().references('projects.id')
      table.timestamp('created_at').notNullable()
      table.index(['user_id', 'id'])
    })
  }

  async down() {
    this.schema.dropTable('balance_transactions')
    this.schema.raw('ALTER TABLE users DROP COLUMN balance_uah')
    for (const column of ['discount_ends_at', 'discount_percent', 'price_uah']) {
      this.schema.raw(`ALTER TABLE projects DROP COLUMN ${column}`)
    }
  }
}
