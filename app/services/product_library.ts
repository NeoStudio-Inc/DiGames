import { randomUUID } from 'node:crypto'
import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import { DateTime } from 'luxon'
import type Project from '#models/project'
import ProductLicense from '#models/product_license'

export async function grantLibraryLicense(
  trx: TransactionClientContract,
  project: Project,
  userId: number,
  source: 'purchase' | 'free_claim',
  reference: string
) {
  const existing = await ProductLicense.query({ client: trx })
    .where('projectId', project.id)
    .where('userId', userId)
    .first()
  if (existing && existing.effectiveStatus !== 'active') return false
  const now = DateTime.utc()
  if (!existing) {
    await ProductLicense.create(
      {
        id: randomUUID(),
        userId,
        projectId: project.id,
        developerId: project.ownerId,
        source,
        type: 'permanent',
        status: 'active',
        issuedAt: now,
      },
      { client: trx }
    )
  }
  await trx
    .table('library_entries')
    .insert({
      user_id: userId,
      project_id: project.id,
      purchase_reference: reference,
      purchased_title: project.publishedName ?? project.name,
      created_at: now.toSQL({ includeOffset: false }),
    })
    .onConflict(['user_id', 'project_id'])
    .ignore()
  return true
}

export async function libraryEntries(userId: number, publicView = false) {
  return db
    .from('library_entries as entry')
    .join('projects as project', 'entry.project_id', 'project.id')
    .join('product_licenses as license', (join) =>
      join
        .on('license.user_id', '=', 'entry.user_id')
        .andOn('license.project_id', '=', 'entry.project_id')
    )
    .where('entry.user_id', userId)
    .if(publicView, (query) =>
      query
        .whereNull('entry.hidden_at')
        .whereNotNull('project.published_at')
        .where('license.status', 'active')
        .where((expires) =>
          expires
            .whereNull('license.expires_at')
            .orWhere('license.expires_at', '>', DateTime.utc().toSQL({ includeOffset: false })!)
        )
    )
    .select(
      'project.id',
      'project.published_name',
      'project.published_slug',
      'project.published_kind',
      'project.published_at',
      'entry.purchased_title',
      'entry.hidden_at',
      'license.status',
      'license.expires_at'
    )
    .orderBy('entry.created_at', 'desc')
    .then((rows) =>
      rows.map((row) => ({
        id: Number(row.id),
        name: String(row.published_name ?? row.purchased_title),
        slug: row.published_at ? String(row.published_slug) : null,
        kind: row.published_kind as 'game' | 'app' | null,
        hidden: !!row.hidden_at,
        status:
          row.status === 'active' &&
          row.expires_at &&
          new Date(row.expires_at).getTime() <= Date.now()
            ? 'expired'
            : String(row.status),
      }))
    )
}
