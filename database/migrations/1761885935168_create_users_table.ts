import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  // Keep this migration in the history. The preceding migration owns the users table.
  async up() {}

  async down() {}
}
