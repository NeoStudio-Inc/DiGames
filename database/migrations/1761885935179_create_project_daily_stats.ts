import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.createTable('project_daily_stats', (table) => {
      table.integer('project_id').unsigned().notNullable().references('projects.id')
      table.string('day', 10).notNullable()
      table.integer('views').unsigned().notNullable().defaultTo(0)
      table.primary(['project_id', 'day'])
      table.index(['project_id', 'day'])
    })
  }

  async down() {
    this.schema.dropTable('project_daily_stats')
  }
}
