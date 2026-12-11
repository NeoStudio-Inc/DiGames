import { router } from '@inertiajs/react'
import { Card, Progress, Segmented, Space, Table, Tag, Tooltip, Typography } from 'antd'
import { useState } from 'react'
import { ActionLink } from './action_link'
import { hryvnia, timestamp } from './model'
import { projectHref } from './project_ui'
import type { Project } from './project_types'
import { Heading } from './ui'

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

const periodOptions = [
  { label: '7 днів', value: 7 },
  { label: '30 днів', value: 30 },
  { label: '90 днів', value: 90 },
  { label: 'Весь час', value: 0 },
]

function shortDay(iso: string) {
  const [, m, d] = iso.split('-')
  return `${d}.${m}`
}

function BarChart({
  title,
  subtitle,
  points,
  valueKey,
  color,
  format = (v) => String(v),
}: {
  title: string
  subtitle?: string
  points: AnalyticsSeriesPoint[]
  valueKey: keyof Omit<AnalyticsSeriesPoint, 'day'>
  color: string
  format?: (value: number) => string
}) {
  const values = points.map((point) => point[valueKey])
  const max = Math.max(1, ...values)
  const total = values.reduce((sum, item) => sum + item, 0)
  const step = points.length > 35 ? 10 : points.length > 14 ? 5 : 1

  return (
    <Card
      title={title}
      extra={
        <Typography.Text strong>
          Разом: {format(total)}
        </Typography.Text>
      }
    >
      {subtitle && (
        <Typography.Paragraph type="secondary" style={{ marginBottom: 14 }}>
          {subtitle}
        </Typography.Paragraph>
      )}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${points.length}, minmax(4px, 1fr))`,
          alignItems: 'end',
          gap: points.length > 40 ? 2 : 4,
          height: 180,
          paddingTop: 12,
          borderBottom: '1px solid var(--dc-border)',
        }}
      >
        {points.map((point) => {
          const val = point[valueKey]
          const heightPct = val > 0 ? Math.max(6, Math.round((val / max) * 100)) : 2
          return (
            <Tooltip
              key={point.day}
              title={`${shortDay(point.day)} · ${format(val)}`}
            >
              <div
                style={{
                  height: '100%',
                  display: 'flex',
                  alignItems: 'flex-end',
                }}
              >
                <div
                  style={{
                    width: '100%',
                    height: `${heightPct}%`,
                    borderRadius: '4px 4px 0 0',
                    background: val > 0 ? color : 'var(--dc-soft)',
                    transition: 'height 0.2s ease',
                  }}
                />
              </div>
            </Tooltip>
          )
        })}
      </div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          marginTop: 8,
          fontSize: 11,
          color: 'var(--dc-muted)',
        }}
      >
        {points
          .filter((_, idx) => idx === 0 || idx === points.length - 1 || idx % step === 0)
          .map((point) => (
            <span key={point.day}>{shortDay(point.day)}</span>
          ))}
      </div>
    </Card>
  )
}

export function ProjectAnalytics({
  project,
  data,
  section,
}: {
  project: Project
  data: ProjectAnalyticsPayload
  section: 'analytics' | 'analytics/sales' | 'analytics/audience'
}) {
  const [salesMetric, setSalesMetric] = useState<'revenueUah' | 'purchases'>('revenueUah')
  const { overview, sources, ratings, series, recentPurchases, periodDays } = data

  function changePeriod(days: number | string) {
    router.get(
      projectHref(project.id, section),
      { days: Number(days) },
      { preserveScroll: true, preserveState: true }
    )
  }

  const periodLabel =
    periodDays === 0 ? 'За весь час' : `За останні ${periodDays} дн.`
  const totalSourceCount = Math.max(
    1,
    sources.purchase + sources.activation_key + sources.free_claim + sources.other
  )
  const replyRate =
    overview.reviewsApproved > 0
      ? Math.round((overview.reviewsReplied / overview.reviewsApproved) * 100)
      : 0

  if (section === 'analytics/sales') {
    return (
      <>
        <Heading
          title="Аналітика продажів"
          subtitle={`Виручка, покупки у вітрині та середній чек · ${periodLabel}.`}
        >
          <Segmented
            value={periodDays}
            options={periodOptions}
            onChange={changePeriod}
          />
          <ActionLink href={projectHref(project.id, 'licenses')}>Усі ліцензії</ActionLink>
        </Heading>

        <div className="dc-grid dc-three">
          <Card size="small">
            <Typography.Text type="secondary">Виручка ({periodLabel})</Typography.Text>
            <Typography.Title level={3} style={{ margin: 0 }}>
              {hryvnia(overview.revenuePeriodUah)}
            </Typography.Title>
            <Typography.Text type="secondary">
              Усього за весь час: {hryvnia(overview.revenueTotalUah)}
            </Typography.Text>
          </Card>
          <Card size="small">
            <Typography.Text type="secondary">Покупки ({periodLabel})</Typography.Text>
            <Typography.Title level={3} style={{ margin: 0 }}>
              {overview.purchasesPeriod}
            </Typography.Title>
            <Typography.Text type="secondary">
              Середній чек: {overview.avgOrderUah > 0 ? hryvnia(overview.avgOrderUah) : '—'}
            </Typography.Text>
          </Card>
          <Card size="small">
            <Typography.Text type="secondary">Поточна ціна у вітрині</Typography.Text>
            <Typography.Title level={3} style={{ margin: 0 }}>
              {project.distribution === 'paid' ? hryvnia(project.finalPriceUah) : 'Безкоштовно'}
            </Typography.Title>
            <Typography.Text type="secondary">
              {project.activeDiscountPercent > 0
                ? `Активна знижка −${project.activeDiscountPercent}% (базова ${hryvnia(project.priceUah)})`
                : `Відкликаних ліцензій: ${overview.revokedLicenses}`}
            </Typography.Text>
          </Card>
        </div>

        <Card>
          <Space style={{ marginBottom: 12 }} wrap>
            <Segmented
              value={salesMetric}
              onChange={(val) => setSalesMetric(val as 'revenueUah' | 'purchases')}
              options={[
                { label: 'Виручка (грн)', value: 'revenueUah' },
                { label: 'Кількість покупок', value: 'purchases' },
              ]}
            />
          </Space>
          <BarChart
            title={
              salesMetric === 'revenueUah'
                ? 'Динаміка виручки по днях'
                : 'Динаміка покупок по днях'
            }
            points={series}
            valueKey={salesMetric}
            color={salesMetric === 'revenueUah' ? '#10b981' : '#3b82f6'}
            format={salesMetric === 'revenueUah' ? hryvnia : (v) => `${v} шт.`}
          />
        </Card>

        <Card title="Останні покупки у вітрині">
          <Table<AnalyticsRecentPurchase>
            rowKey="id"
            dataSource={recentPurchases}
            scroll={{ x: 640 }}
            pagination={{ pageSize: 10, hideOnSinglePage: true }}
            locale={{ emptyText: 'Покупок за баланс ще не було.' }}
            columns={[
              { title: 'Дата', render: (_, row) => timestamp(row.createdAt) },
              {
                title: 'Покупець',
                render: (_, row) => (
                  <span>
                    <strong>{row.buyerName}</strong>{' '}
                    <Typography.Text type="secondary">#{row.userId}</Typography.Text>
                  </span>
                ),
              },
              {
                title: 'Сума',
                render: (_, row) => <Typography.Text strong>{hryvnia(row.amountUah)}</Typography.Text>,
              },
              {
                title: 'Стан ліцензії',
                render: (_, row) => (
                  <Tag
                    color={
                      row.licenseStatus === 'active'
                        ? 'success'
                        : row.licenseStatus === 'revoked'
                          ? 'error'
                          : 'default'
                    }
                  >
                    {row.licenseStatus === 'active'
                      ? 'Активна'
                      : row.licenseStatus === 'revoked'
                        ? 'Відкликана'
                        : row.licenseStatus ?? '—'}
                  </Tag>
                ),
              },
            ]}
          />
        </Card>
      </>
    )
  }

  if (section === 'analytics/audience') {
    return (
      <>
        <Heading
          title="Популярність та відгуки"
          subtitle={`Перегляди сторінки у вітрині, конверсія в ліцензії та оцінки гравців · ${periodLabel}.`}
        >
          <Segmented
            value={periodDays}
            options={periodOptions}
            onChange={changePeriod}
          />
          <ActionLink href={projectHref(project.id, 'reviews')}>Керування відгуками</ActionLink>
        </Heading>

        <div className="dc-grid dc-three">
          <Card size="small">
            <Typography.Text type="secondary">Перегляди вітрини ({periodLabel})</Typography.Text>
            <Typography.Title level={3} style={{ margin: 0 }}>
              {overview.viewsPeriod}
            </Typography.Title>
            <Typography.Text type="secondary">
              Усього за весь час: {overview.viewsTotal}
            </Typography.Text>
          </Card>
          <Card size="small">
            <Typography.Text type="secondary">Конверсія в бібліотеку</Typography.Text>
            <Typography.Title level={3} style={{ margin: 0 }}>
              {overview.conversionPercent}%
            </Typography.Title>
            <Typography.Text type="secondary">
              Ліцензій за період: {overview.licensesPeriod} · DGames ID: {overview.dgamesIdConnected}
            </Typography.Text>
          </Card>
          <Card size="small">
            <Typography.Text type="secondary">Середня оцінка</Typography.Text>
            <Typography.Title level={3} style={{ margin: 0 }}>
              {overview.avgRating !== null ? `★ ${overview.avgRating.toFixed(1)} / 5` : '—'}
            </Typography.Title>
            <Typography.Text type="secondary">
              Схвалених відгуків: {overview.reviewsApproved} · Відповідей: {replyRate}%
            </Typography.Text>
          </Card>
        </div>

        <BarChart
          title="Перегляди сторінки проєкту по днях"
          subtitle="Кожне відкриття сторінки вашого проєкту у вітрині Дігеймс."
          points={series}
          valueKey="views"
          color="#6366f1"
          format={(v) => `${v} перегл.`}
        />

        <div className="dc-grid dc-two">
          <Card title="Розподіл оцінок гравців">
            <Space direction="vertical" style={{ width: '100%' }} size="small">
              {ratings.map((row) => (
                <div
                  key={row.stars}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '52px 1fr 48px',
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <Typography.Text strong>★ {row.stars}</Typography.Text>
                  <Progress
                    percent={row.percent}
                    showInfo={false}
                    strokeColor={row.stars >= 4 ? '#10b981' : row.stars === 3 ? '#f59e0b' : '#ef4444'}
                  />
                  <Typography.Text type="secondary" style={{ textAlign: 'right' }}>
                    {row.count}
                  </Typography.Text>
                </div>
              ))}
            </Space>
          </Card>

          <Card title="Стан відгуків та залученості">
            <Space direction="vertical" style={{ width: '100%' }} size="middle">
              <div className="dc-section-title">
                <span>Усього відгуків (у т.ч. на модерації)</span>
                <strong>{overview.reviewsTotal}</strong>
              </div>
              <div className="dc-section-title">
                <span>Нових відгуків ({periodLabel})</span>
                <strong>{overview.reviewsPeriod}</strong>
              </div>
              <div className="dc-section-title">
                <span>Очікують перевірки модератором</span>
                <Tag color={overview.reviewsPending > 0 ? 'gold' : 'default'}>
                  {overview.reviewsPending}
                </Tag>
              </div>
              <div className="dc-section-title">
                <span>Із відповіддю розробника</span>
                <strong>
                  {overview.reviewsReplied} ({replyRate}%)
                </strong>
              </div>
              <div className="dc-section-title">
                <span>Активних підключень DGames ID</span>
                <strong>{overview.dgamesIdConnected}</strong>
              </div>
            </Space>
          </Card>
        </div>
      </>
    )
  }

  return (
    <>
      <Heading
        title="Загальна аналітика"
        subtitle={`Зведені показники продажів, популярності, ліцензій і відгуків · ${periodLabel}.`}
      >
        <Segmented
          value={periodDays}
          options={periodOptions}
          onChange={changePeriod}
        />
      </Heading>

      <div className="dc-grid dc-three">
        <Card size="small">
          <Typography.Text type="secondary">Виручка ({periodLabel})</Typography.Text>
          <Typography.Title level={3} style={{ margin: 0 }}>
            {hryvnia(overview.revenuePeriodUah)}
          </Typography.Title>
          <Typography.Text type="secondary">
            Покупок: {overview.purchasesPeriod} · Всього: {hryvnia(overview.revenueTotalUah)}
          </Typography.Text>
        </Card>
        <Card size="small">
          <Typography.Text type="secondary">Популярність ({periodLabel})</Typography.Text>
          <Typography.Title level={3} style={{ margin: 0 }}>
            {overview.viewsPeriod} перегл.
          </Typography.Title>
          <Typography.Text type="secondary">
            Конверсія в ліцензію: {overview.conversionPercent}% · Ліцензій: {overview.licensesPeriod}
          </Typography.Text>
        </Card>
        <Card size="small">
          <Typography.Text type="secondary">Оцінка та спільнота</Typography.Text>
          <Typography.Title level={3} style={{ margin: 0 }}>
            {overview.avgRating !== null ? `★ ${overview.avgRating.toFixed(1)}` : 'Без оцінок'}
          </Typography.Title>
          <Typography.Text type="secondary">
            Відгуків: {overview.reviewsApproved} · Активних копій: {overview.activeLicenses}
          </Typography.Text>
        </Card>
      </div>

      <div className="dc-grid dc-two">
        <BarChart
          title="Перегляди сторінки"
          points={series}
          valueKey="views"
          color="#6366f1"
          format={(v) => `${v} перегл.`}
        />
        <BarChart
          title="Нові ліцензії (покупки, ключі, отримання)"
          points={series}
          valueKey="licenses"
          color="#10b981"
          format={(v) => `${v} копій`}
        />
      </div>

      <div className="dc-grid dc-two">
        <Card
          title="Джерела отримання ліцензій"
          extra={<ActionLink href={projectHref(project.id, 'licenses')}>Детальніше</ActionLink>}
        >
          <Space direction="vertical" style={{ width: '100%' }} size="middle">
            <div>
              <div className="dc-section-title">
                <span>Покупки у вітрині</span>
                <strong>{sources.purchase}</strong>
              </div>
              <Progress
                percent={Math.round((sources.purchase / totalSourceCount) * 100)}
                strokeColor="#10b981"
                showInfo={false}
              />
            </div>
            <div>
              <div className="dc-section-title">
                <span>Активація ліцензійними ключами</span>
                <strong>{sources.activation_key}</strong>
              </div>
              <Progress
                percent={Math.round((sources.activation_key / totalSourceCount) * 100)}
                strokeColor="#3b82f6"
                showInfo={false}
              />
            </div>
            <div>
              <div className="dc-section-title">
                <span>Безкоштовне отримання</span>
                <strong>{sources.free_claim}</strong>
              </div>
              <Progress
                percent={Math.round((sources.free_claim / totalSourceCount) * 100)}
                strokeColor="#8b5cf6"
                showInfo={false}
              />
            </div>
          </Space>
        </Card>

        <Card
          title="Стан ключів та інтеграцій"
          extra={<ActionLink href={projectHref(project.id, 'analytics/audience')}>До відгуків</ActionLink>}
        >
          <Space direction="vertical" style={{ width: '100%' }} size="middle">
            <div className="dc-section-title">
              <span>Випущено / активовано ключів</span>
              <strong>
                {overview.keysActivated} / {overview.keysTotal}
              </strong>
            </div>
            <div className="dc-section-title">
              <span>Активні ліцензійні копії</span>
              <strong>{overview.activeLicenses}</strong>
            </div>
            <div className="dc-section-title">
              <span>Відкликані ліцензії</span>
              <Tag color={overview.revokedLicenses > 0 ? 'error' : 'default'}>
                {overview.revokedLicenses}
              </Tag>
            </div>
            <div className="dc-section-title">
              <span>Підключення DGames ID</span>
              <strong>{overview.dgamesIdConnected}</strong>
            </div>
          </Space>
        </Card>
      </div>
    </>
  )
}
