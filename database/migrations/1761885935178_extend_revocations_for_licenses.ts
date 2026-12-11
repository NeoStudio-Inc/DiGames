import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  static disableTransactions = true

  async up() {
    const isMysql = this.db.dialect.name.includes('mysql')

    if (isMysql) {
      await this.db.rawQuery(
        'ALTER TABLE license_revocation_requests MODIFY COLUMN key_id INT UNSIGNED NULL'
      )
      const hasProjectId = await this.db.schema.hasColumn(
        'license_revocation_requests',
        'project_id'
      )
      if (!hasProjectId) {
        await this.db.schema.alterTable('license_revocation_requests', (table) => {
          table.integer('project_id').unsigned().nullable().references('projects.id')
          table.uuid('license_id').nullable().references('product_licenses.id')
          table.index(['project_id', 'id'])
          table.index(['license_id', 'id'])
        })
      }
    } else {
      await this.db.rawQuery('PRAGMA foreign_keys = OFF')
      try {
        await this.db.schema.createTable('license_revocation_requests_new', (table) => {
          table.increments('id')
          table.integer('project_id').unsigned().nullable().references('projects.id')
          table.uuid('license_id').nullable().references('product_licenses.id')
          table.integer('key_id').unsigned().nullable().references('license_keys.id')
          table.integer('requested_by').unsigned().notNullable().references('users.id')
          table.string('reason', 32).notNullable()
          table.text('description').notNullable()
          table.text('evidence').nullable()
          table.string('status', 24).notNullable()
          table.timestamp('created_at').notNullable()
        })
        await this.db.rawQuery(`
          INSERT INTO license_revocation_requests_new
            (id, key_id, requested_by, reason, description, evidence, status, created_at)
          SELECT id, key_id, requested_by, reason, description, evidence, status, created_at
          FROM license_revocation_requests
        `)
        await this.db.schema.dropTable('license_revocation_requests')
        await this.db.schema.renameTable(
          'license_revocation_requests_new',
          'license_revocation_requests'
        )
        await this.db.schema.alterTable('license_revocation_requests', (table) => {
          table.index(['status', 'id'])
          table.index(['key_id', 'id'])
          table.index(['project_id', 'id'])
          table.index(['license_id', 'id'])
        })
      } finally {
        await this.db.rawQuery('PRAGMA foreign_keys = ON')
      }
    }

    const existing = await this.db
      .from('license_revocation_requests as req')
      .join('license_keys as key', 'key.id', 'req.key_id')
      .join('license_key_batches as batch', 'batch.id', 'key.batch_id')
      .whereNull('req.project_id')
      .select('req.id', 'batch.project_id', 'key.license_id')

    for (const row of existing) {
      await this.db
        .from('license_revocation_requests')
        .where('id', row.id)
        .update({
          project_id: row.project_id,
          license_id: row.license_id ?? null,
        })
    }
  }

  async down() {
    const isMysql = this.db.dialect.name.includes('mysql')
    if (isMysql) {
      await this.db.schema.alterTable('license_revocation_requests', (table) => {
        table.dropIndex(['project_id', 'id'])
        table.dropIndex(['license_id', 'id'])
        table.dropForeign(['project_id'])
        table.dropForeign(['license_id'])
        table.dropColumn('project_id')
        table.dropColumn('license_id')
      })
    }
  }
}
