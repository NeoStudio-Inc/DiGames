import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('projects', (table) => {
      table.json('published_snapshot').nullable()
      table.string('published_name', 120).nullable()
      table.string('published_slug', 80).nullable()
      table.string('published_kind', 12).nullable()
      table.unique(['published_slug'])
      table.index(['published_at', 'id'])
      table.index(['published_kind', 'published_at'])
    })

    this.defer(async (db) => {
      const published = await db.from('projects').where('status', 'published')
      for (const row of published) {
        const metadata = typeof row.metadata === 'string' ? JSON.parse(row.metadata) : row.metadata
        const snapshot = {
          name: row.name,
          slug: row.slug,
          kind: row.kind,
          metadata,
        }
        await db
          .from('projects')
          .where('id', row.id)
          .update({
            published_name: row.name,
            published_slug: row.slug,
            published_kind: row.kind,
            published_snapshot: JSON.stringify(snapshot),
            published_at: row.published_at ?? row.updated_at,
          })
      }
    })
  }

  async down() {
    this.schema.alterTable('projects', (table) => {
      table.dropUnique(['published_slug'])
      table.dropIndex(['published_at', 'id'])
      table.dropIndex(['published_kind', 'published_at'])
    })
    for (const column of [
      'published_kind',
      'published_slug',
      'published_name',
      'published_snapshot',
    ]) {
      this.schema.raw(`ALTER TABLE projects DROP COLUMN ${column}`)
    }
  }
}
