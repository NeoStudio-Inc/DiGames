import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'
import { fromSqlTime } from '#services/license_keys'

export type AnalyticsPeriod = 7 | 30 | 90 | 0

export type AnalyticsSeriesPoint = {
  day: string
  views: number
  purchases: number
  revenueUah: number
  licenses: number
  reviews: number
}

export type AnalyticsRecentPurchase = {
  id: number
  userId: number
  buyerName: string
  amountUah: number
  licenseStatus: string | null
  createdAt: string
}

export type ProjectAnalyticsPayload = {
  periodDays: AnalyticsPeriod
  overview: {
    viewsPeriod: number
    viewsTotal: number
    revenuePeriodUah: number
    revenueTotalUah: number
    purchasesPeriod: number
    purchasesTotal: number
    avgOrderUah: number
    licensesPeriod: number
    licensesTotal: number
    activeLicenses: number
    revokedLicenses: number
    conversionPercent: number
    dgamesIdConnected: number
    keysTotal: number
    keysActivated: number
    reviewsPeriod: number
    reviewsTotal: number
    reviewsApproved: number
    reviewsPending: number
    reviewsReplied: number
    avgRating: number | null
  }
  sources: {
    purchase: number
    activation_key: number
    free_claim: number
    other: number
  }
  ratings: {
    stars: 5 | 4 | 3 | 2 | 1
    count: number
    percent: number
  }[]
  series: AnalyticsSeriesPoint[]
  recentPurchases: AnalyticsRecentPurchase[]
}

export async function recordProjectView(projectId: number) {
  const day = DateTime.utc().toISODate()!
  const updated = await db
    .from('project_daily_stats')
    .where({ project_id: projectId, day })
    .increment('views', 1)
  if (!updated) {
    await db
      .table('project_daily_stats')
      .insert({ project_id: projectId, day, views: 1 })
      .onConflict(['project_id', 'day'])
      .ignore()
  }
}

export function normalizeAnalyticsPeriod(raw: unknown): AnalyticsPeriod {
  const num = Number(raw)
  if (num === 7 || num === 30 || num === 90 || num === 0) return num
  return 30
}

export async function getProjectAnalytics(
  projectId: number,
  periodDays: AnalyticsPeriod
): Promise<ProjectAnalyticsPayload> {
  const now = DateTime.utc()
  const cutoff = periodDays > 0 ? now.minus({ days: periodDays - 1 }).startOf('day') : null
  const cutoffIsoDate = cutoff ? cutoff.toISODate()! : null
  const nowSeconds = Math.floor(Date.now() / 1000)

  const [viewRows, purchaseRows, licenseRows, reviewRows, grantCountRow, keyRows] =
    await Promise.all([
      db
        .from('project_daily_stats')
        .where('project_id', projectId)
        .select('day', 'views')
        .orderBy('day', 'asc'),
      db
        .from('balance_transactions as tx')
        .join('users as buyer', 'buyer.id', 'tx.user_id')
        .leftJoin('product_licenses as license', (join) =>
          join
            .on('license.user_id', '=', 'tx.user_id')
            .andOn('license.project_id', '=', 'tx.project_id')
        )
        .where('tx.project_id', projectId)
        .where('tx.type', 'purchase')
        .select(
          'tx.id',
          'tx.user_id',
          'tx.amount_uah',
          'tx.created_at',
          'buyer.full_name as buyer_name',
          'license.status as license_status'
        )
        .orderBy('tx.id', 'desc'),
      db
        .from('product_licenses')
        .where('project_id', projectId)
        .select('source', 'status', 'issued_at', 'expires_at'),
      db
        .from('user_reviews')
        .where('project_id', projectId)
        .select('rating', 'status', 'reply', 'created_at'),
      db
        .from('oauth_artifacts as artifact')
        .join('oauth_clients as client', 'client.id', 'artifact.client_id')
        .where('client.project_id', projectId)
        .where('artifact.model', 'Grant')
        .whereNotNull('artifact.account_id')
        .where((query) =>
          query.whereNull('artifact.expires_at').orWhere('artifact.expires_at', '>', nowSeconds)
        )
        .countDistinct('artifact.account_id as total')
        .first(),
      db
        .from('license_keys as key')
        .join('license_key_batches as batch', 'batch.id', 'key.batch_id')
        .where('batch.project_id', projectId)
        .select('key.license_id'),
    ])

  const chartDays = periodDays > 0 ? periodDays : 30
  const chartStart = now.minus({ days: chartDays - 1 }).startOf('day')
  const bucketMap = new Map<string, AnalyticsSeriesPoint>()
  for (let i = 0; i < chartDays; i++) {
    const dayKey = chartStart.plus({ days: i }).toISODate()!
    bucketMap.set(dayKey, {
      day: dayKey,
      views: 0,
      purchases: 0,
      revenueUah: 0,
      licenses: 0,
      reviews: 0,
    })
  }

  let viewsTotal = 0
  let viewsPeriod = 0
  for (const row of viewRows) {
    const dayKey = String(row.day)
    const count = Number(row.views ?? 0)
    viewsTotal += count
    if (!cutoffIsoDate || dayKey >= cutoffIsoDate) viewsPeriod += count
    const bucket = bucketMap.get(dayKey)
    if (bucket) bucket.views += count
  }

  let revenueTotalUah = 0
  let revenuePeriodUah = 0
  let purchasesTotal = 0
  let purchasesPeriod = 0
  const recentPurchases: AnalyticsRecentPurchase[] = []

  for (const row of purchaseRows) {
    const amount = Math.abs(Number(row.amount_uah ?? 0))
    const dt = fromSqlTime(row.created_at)
    const dayKey = dt.toISODate()!
    revenueTotalUah += amount
    purchasesTotal += 1
    if (!cutoff || dt >= cutoff) {
      revenuePeriodUah += amount
      purchasesPeriod += 1
    }
    const bucket = bucketMap.get(dayKey)
    if (bucket) {
      bucket.purchases += 1
      bucket.revenueUah += amount
    }
    if (recentPurchases.length < 25) {
      const userId = Number(row.user_id)
      recentPurchases.push({
        id: Number(row.id),
        userId,
        buyerName: row.buyer_name ? String(row.buyer_name) : `Гравець #${userId}`,
        amountUah: amount,
        licenseStatus: row.license_status ? String(row.license_status) : null,
        createdAt: dt.toISO()!,
      })
    }
  }

  let licensesTotal = 0
  let licensesPeriod = 0
  let activeLicenses = 0
  let revokedLicenses = 0
  const sources = { purchase: 0, activation_key: 0, free_claim: 0, other: 0 }

  for (const row of licenseRows) {
    const dt = fromSqlTime(row.issued_at)
    const dayKey = dt.toISODate()!
    licensesTotal += 1
    if (!cutoff || dt >= cutoff) licensesPeriod += 1
    const bucket = bucketMap.get(dayKey)
    if (bucket) bucket.licenses += 1

    const isExpired =
      row.status === 'active' && row.expires_at && fromSqlTime(row.expires_at) <= now
    if (row.status === 'active' && !isExpired) activeLicenses += 1
    if (row.status === 'revoked') revokedLicenses += 1

    const src = String(row.source)
    if (src === 'purchase') sources.purchase += 1
    else if (src === 'activation_key') sources.activation_key += 1
    else if (src === 'free_claim') sources.free_claim += 1
    else sources.other += 1
  }

  let reviewsTotal = 0
  let reviewsPeriod = 0
  let reviewsApproved = 0
  let reviewsPending = 0
  let reviewsReplied = 0
  let ratingSum = 0
  const ratingCounts = new Map<number, number>([
    [5, 0],
    [4, 0],
    [3, 0],
    [2, 0],
    [1, 0],
  ])

  for (const row of reviewRows) {
    const dt = fromSqlTime(row.created_at)
    const dayKey = dt.toISODate()!
    const status = String(row.status)
    const rating = Number(row.rating)
    reviewsTotal += 1
    if (!cutoff || dt >= cutoff) reviewsPeriod += 1
    const bucket = bucketMap.get(dayKey)
    if (bucket) bucket.reviews += 1
    if (row.reply) reviewsReplied += 1
    if (status === 'pending') reviewsPending += 1
    if (status === 'approved') {
      reviewsApproved += 1
      ratingSum += rating
      ratingCounts.set(rating, (ratingCounts.get(rating) ?? 0) + 1)
    }
  }

  const ratings = ([5, 4, 3, 2, 1] as const).map((stars) => {
    const count = ratingCounts.get(stars) ?? 0
    return {
      stars,
      count,
      percent: reviewsApproved > 0 ? Math.round((count / reviewsApproved) * 100) : 0,
    }
  })

  const conversionBase = viewsPeriod > 0 ? (licensesPeriod / viewsPeriod) * 100 : 0
  const conversionPercent = Math.min(100, Math.round(conversionBase * 10) / 10)
  const avgOrderUah = purchasesPeriod > 0 ? Math.round(revenuePeriodUah / purchasesPeriod) : 0
  const avgRating =
    reviewsApproved > 0 ? Math.round((ratingSum / reviewsApproved) * 10) / 10 : null

  return {
    periodDays,
    overview: {
      viewsPeriod,
      viewsTotal,
      revenuePeriodUah,
      revenueTotalUah,
      purchasesPeriod,
      purchasesTotal,
      avgOrderUah,
      licensesPeriod,
      licensesTotal,
      activeLicenses,
      revokedLicenses,
      conversionPercent,
      dgamesIdConnected: Number(grantCountRow?.total ?? 0),
      keysTotal: keyRows.length,
      keysActivated: keyRows.filter((row) => Boolean(row.license_id)).length,
      reviewsPeriod,
      reviewsTotal,
      reviewsApproved,
      reviewsPending,
      reviewsReplied,
      avgRating,
    },
    sources,
    ratings,
    series: Array.from(bucketMap.values()),
    recentPurchases,
  }
}
