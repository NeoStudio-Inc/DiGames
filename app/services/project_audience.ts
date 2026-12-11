import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'
import { fromSqlTime } from '#services/license_keys'

export type RevocationBrief = {
  id: number
  status: string
  reason: string
}

export type ConsoleLicenseItem = {
  id: string
  userId: number
  userName: string
  publicProfile: boolean
  source: 'free_claim' | 'purchase' | 'activation_key' | 'developer_grant' | 'admin_grant'
  paidAmountUah: number | null
  maskedKey: string | null
  batchName: string | null
  type: 'permanent' | 'temporary'
  status: 'active' | 'expired' | 'suspended' | 'revoked'
  issuedAt: string
  expiresAt: string | null
  revokedAt: string | null
  revocationReason: string | null
  request: RevocationBrief | null
}

export type ConsoleLicensesPayload = {
  summary: {
    total: number
    purchasedCount: number
    keyCount: number
    freeCount: number
    activeCount: number
    revokedCount: number
    pendingRevocationCount: number
    revenueUah: number
  }
  items: ConsoleLicenseItem[]
}

export type ConsoleProjectUserItem = {
  id: number
  name: string
  publicProfile: boolean
  licenseId: string | null
  licenseStatus: 'active' | 'expired' | 'suspended' | 'revoked' | null
  licenseSource: ConsoleLicenseItem['source'] | null
  paidAmountUah: number | null
  revocationRequest: RevocationBrief | null
  hasDgamesId: boolean
  dgamesIdLastUsedAt: string | null
  reviewRating: number | null
  reviewStatus: string | null
  firstSeenAt: string
}

export type ConsoleProjectUsersPayload = {
  summary: {
    totalUsers: number
    activeLicenseHolders: number
    paidBuyers: number
    dgamesIdConnected: number
    reviewers: number
  }
  items: ConsoleProjectUserItem[]
}

const pendingStatuses = new Set(['pending_review', 'under_review', 'requires_information'])

function effectiveLicenseStatus(
  status: string,
  expiresAt: Date | string | null
): ConsoleLicenseItem['status'] {
  if (status === 'active' && expiresAt && fromSqlTime(expiresAt) <= DateTime.utc()) {
    return 'expired'
  }
  return status as ConsoleLicenseItem['status']
}

async function revocationMaps(projectId: number) {
  const requests = await db
    .from('license_revocation_requests as req')
    .leftJoin('license_keys as key', 'key.id', 'req.key_id')
    .leftJoin('license_key_batches as batch', 'batch.id', 'key.batch_id')
    .where((query) => query.where('req.project_id', projectId).orWhere('batch.project_id', projectId))
    .select(
      'req.id',
      'req.status',
      'req.reason',
      'req.key_id',
      db.raw('COALESCE(req.license_id, key.license_id) as resolved_license_id')
    )
    .orderBy('req.id', 'asc')

  const byLicense = new Map<string, RevocationBrief>()
  const byKey = new Map<number, RevocationBrief>()
  for (const row of requests) {
    const brief: RevocationBrief = {
      id: Number(row.id),
      status: String(row.status),
      reason: String(row.reason),
    }
    if (row.resolved_license_id) byLicense.set(String(row.resolved_license_id), brief)
    if (row.key_id) byKey.set(Number(row.key_id), brief)
  }
  return { byLicense, byKey }
}

export async function listProjectLicenses(projectId: number): Promise<ConsoleLicensesPayload> {
  const [rows, purchaseRows, { byLicense }] = await Promise.all([
    db
      .from('product_licenses as license')
      .join('users as buyer', 'buyer.id', 'license.user_id')
      .leftJoin('license_keys as key', 'key.license_id', 'license.id')
      .leftJoin('license_key_batches as batch', 'batch.id', 'key.batch_id')
      .where('license.project_id', projectId)
      .select(
        'license.id',
        'license.user_id',
        'license.source',
        'license.type',
        'license.status',
        'license.issued_at',
        'license.expires_at',
        'license.revoked_at',
        'license.revocation_reason',
        'buyer.full_name as buyer_name',
        'buyer.public_profile as buyer_public',
        'key.suffix as key_suffix',
        'batch.name as batch_name'
      )
      .orderBy('license.issued_at', 'desc'),
    db
      .from('balance_transactions')
      .where('project_id', projectId)
      .where('type', 'purchase')
      .select('user_id', 'amount_uah')
      .orderBy('id', 'asc'),
    revocationMaps(projectId),
  ])

  const paidByUser = new Map<number, number>()
  let revenueUah = 0
  for (const tx of purchaseRows) {
    const paid = Math.abs(Number(tx.amount_uah ?? 0))
    revenueUah += paid
    paidByUser.set(Number(tx.user_id), paid)
  }

  const items: ConsoleLicenseItem[] = rows.map((row) => {
    const id = String(row.id)
    const userId = Number(row.user_id)
    const source = String(row.source) as ConsoleLicenseItem['source']
    const status = effectiveLicenseStatus(String(row.status), row.expires_at)
    return {
      id,
      userId,
      userName: row.buyer_name ? String(row.buyer_name) : `Гравець #${userId}`,
      publicProfile: Boolean(row.buyer_public),
      source,
      paidAmountUah: source === 'purchase' ? (paidByUser.get(userId) ?? null) : null,
      maskedKey: row.key_suffix ? `DG-•••••-•••••-•••••-${row.key_suffix}` : null,
      batchName: row.batch_name ? String(row.batch_name) : null,
      type: String(row.type) as 'permanent' | 'temporary',
      status,
      issuedAt: fromSqlTime(row.issued_at).toISO()!,
      expiresAt: row.expires_at ? fromSqlTime(row.expires_at).toISO() : null,
      revokedAt: row.revoked_at ? fromSqlTime(row.revoked_at).toISO() : null,
      revocationReason: row.revocation_reason ? String(row.revocation_reason) : null,
      request: byLicense.get(id) ?? null,
    }
  })

  return {
    summary: {
      total: items.length,
      purchasedCount: items.filter((item) => item.source === 'purchase').length,
      keyCount: items.filter((item) => item.source === 'activation_key').length,
      freeCount: items.filter((item) => item.source === 'free_claim').length,
      activeCount: items.filter((item) => item.status === 'active').length,
      revokedCount: items.filter((item) => item.status === 'revoked').length,
      pendingRevocationCount: items.filter(
        (item) => item.request && pendingStatuses.has(item.request.status)
      ).length,
      revenueUah,
    },
    items,
  }
}

export async function listProjectUsers(projectId: number): Promise<ConsoleProjectUsersPayload> {
  const nowSeconds = Math.floor(Date.now() / 1000)
  const [licensesPayload, grantRows, reviewRows] = await Promise.all([
    listProjectLicenses(projectId),
    db
      .from('oauth_artifacts as artifact')
      .join('oauth_clients as client', 'client.id', 'artifact.client_id')
      .where('client.project_id', projectId)
      .where('artifact.model', 'Grant')
      .whereNotNull('artifact.account_id')
      .where((query) =>
        query.whereNull('artifact.expires_at').orWhere('artifact.expires_at', '>', nowSeconds)
      )
      .select('artifact.account_id', 'artifact.updated_at', 'artifact.last_used_at'),
    db
      .from('user_reviews')
      .where('project_id', projectId)
      .select('user_id', 'rating', 'status', 'created_at'),
  ])

  const licenseByUser = new Map<number, ConsoleLicenseItem>()
  for (const item of licensesPayload.items) {
    licenseByUser.set(item.userId, item)
  }

  const grantByUser = new Map<number, { connectedAtMs: number; lastUsedAtMs: number | null }>()
  for (const row of grantRows) {
    const userId = Number(row.account_id)
    if (!Number.isSafeInteger(userId) || userId <= 0) continue
    const updatedMs = Number(row.updated_at ?? 0) * 1000
    const lastUsedMs = row.last_used_at ? Number(row.last_used_at) * 1000 : null
    const prev = grantByUser.get(userId)
    if (!prev || (lastUsedMs ?? updatedMs) > (prev.lastUsedAtMs ?? prev.connectedAtMs)) {
      grantByUser.set(userId, { connectedAtMs: updatedMs, lastUsedAtMs: lastUsedMs })
    }
  }

  const reviewByUser = new Map<number, { rating: number; status: string; createdAtIso: string }>()
  for (const row of reviewRows) {
    reviewByUser.set(Number(row.user_id), {
      rating: Number(row.rating),
      status: String(row.status),
      createdAtIso: fromSqlTime(row.created_at).toISO()!,
    })
  }

  const userIds = Array.from(
    new Set([...licenseByUser.keys(), ...grantByUser.keys(), ...reviewByUser.keys()])
  )
  const userRows = userIds.length
    ? await db
        .from('users')
        .whereIn('id', userIds)
        .select('id', 'full_name', 'public_profile', 'created_at')
    : []

  const items: ConsoleProjectUserItem[] = userRows
    .map((user) => {
      const id = Number(user.id)
      const license = licenseByUser.get(id) ?? null
      const grant = grantByUser.get(id) ?? null
      const review = reviewByUser.get(id) ?? null
      const candidateDates = [
        license?.issuedAt,
        grant?.connectedAtMs ? new Date(grant.connectedAtMs).toISOString() : null,
        review?.createdAtIso,
      ].filter((value): value is string => Boolean(value))
      candidateDates.sort()

      return {
        id,
        name: user.full_name ? String(user.full_name) : `Гравець #${id}`,
        publicProfile: Boolean(user.public_profile),
        licenseId: license?.id ?? null,
        licenseStatus: license?.status ?? null,
        licenseSource: license?.source ?? null,
        paidAmountUah: license?.paidAmountUah ?? null,
        revocationRequest: license?.request ?? null,
        hasDgamesId: Boolean(grant),
        dgamesIdLastUsedAt: grant?.lastUsedAtMs
          ? new Date(grant.lastUsedAtMs).toISOString()
          : grant?.connectedAtMs
            ? new Date(grant.connectedAtMs).toISOString()
            : null,
        reviewRating: review?.rating ?? null,
        reviewStatus: review?.status ?? null,
        firstSeenAt: candidateDates[0] ?? fromSqlTime(user.created_at).toISO()!,
      }
    })
    .sort((left, right) => right.firstSeenAt.localeCompare(left.firstSeenAt))

  return {
    summary: {
      totalUsers: items.length,
      activeLicenseHolders: items.filter((item) => item.licenseStatus === 'active').length,
      paidBuyers: items.filter((item) => item.licenseSource === 'purchase').length,
      dgamesIdConnected: items.filter((item) => item.hasDgamesId).length,
      reviewers: items.filter((item) => item.reviewRating !== null).length,
    },
    items,
  }
}
