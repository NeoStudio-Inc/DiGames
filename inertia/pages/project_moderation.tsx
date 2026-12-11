import { Link } from '@adonisjs/inertia/react'
import { router, useForm } from '@inertiajs/react'
import {
  Alert,
  Button,
  Card,
  Descriptions,
  Form,
  Input,
  Modal,
  Space,
  Table,
  Tabs,
  Timeline,
  Typography,
} from 'antd'
import { ArrowLeft, Check, ExternalLink, History } from 'lucide-react'
import { useState } from 'react'
import { ActionLink } from '~/console/action_link'
import { ConsoleShell } from '~/console/layout'
import { moderationMenu } from '~/console/moderation_menu'
import { timestamp } from '~/console/model'
import {
  kindLabels,
  statusLabels,
  type ModerationReview,
  type Review,
  type ReviewStatus,
} from '~/console/project_types'
import { ProjectBadge } from '~/console/project_ui'
import { ReviewMedia } from '~/console/project_media'
import { Heading } from '~/console/ui'
import { Star } from 'lucide-react'
import { type ModerationUserReview } from '~/console/project_types'

const route = '/moderation/projects'
const historyRoute = route + '/history'
type HistoryReview = Review & { reviewer: string | null }
type Filter = ReviewStatus | 'all'
type Decision = 'approved' | 'changes_requested' | 'rejected'
type Props = {
  reviews: ModerationReview[]
  selected: ModerationReview | null
  pendingCount: number
  history: boolean
  previous: HistoryReview[]
  filters: { status: Filter; search: string; projectId: number | null }
  pagination: { page: number; pageSize: number; total: number }
  pendingUserReviews: ModerationUserReview[]
}

function ReviewDetail({
  review,
  back,
  history,
  previous,
}: {
  review: ModerationReview
  back: string
  history: boolean
  previous: HistoryReview[]
}) {
  const { snapshot } = review
  const { metadata } = snapshot
  const form = useForm<{ decision: Decision; reason: string }>({ decision: 'approved', reason: '' })
  const [open, setOpen] = useState(false)
  const choices = {
    approved: 'Схвалити й опублікувати',
    changes_requested: 'Повернути на доопрацювання',
    rejected: 'Відхилити заявку',
  }
  function choose(decision: Decision) {
    form.setData({ decision, reason: '' })
    setOpen(true)
  }
  return (
    <>
      <Heading
        title={snapshot.name}
        subtitle={`Заявка №${review.id} · ${kindLabels[snapshot.kind]}`}
      >
        <ActionLink href={back} icon={<ArrowLeft size={16} />}>
          {history ? 'До історії' : 'До черги'}
        </ActionLink>
        <ProjectBadge status={review.status} />
      </Heading>
      {review.ownProject && review.status === 'pending' && (
        <Alert type="info" showIcon message="Цю заявку має розглянути інший модератор." />
      )}
      {review.isUpdate && review.status === 'pending' && (
        <Alert
          type="info"
          showIcon
          message="Це оновлення вже опублікованого проєкту. До схвалення у вітрині залишається попередня версія."
        />
      )}
      <div className="dc-review-layout">
        <div className="dc-stack">
          <Card title="Вміст заявки">
            <Descriptions
              column={{ xs: 1, sm: 1, md: 2, lg: 2, xl: 2, xxl: 2 }}
              items={[
                {
                  key: 'address',
                  label: 'Адреса в каталозі',
                  children: '/catalog/' + snapshot.slug,
                },
                { key: 'studio', label: 'Студія', children: metadata.studio },
                { key: 'category', label: 'Категорія', children: metadata.category },
                { key: 'age', label: 'Віковий рейтинг', children: metadata.ageRating || '—' },
                {
                  key: 'genres',
                  label: snapshot.kind === 'game' ? 'Жанри' : 'Типи застосунку',
                  children: metadata.genres.join(', ') || '—',
                },
                {
                  key: 'platforms',
                  label: 'Платформи',
                  children: metadata.platforms.join(', ') || '—',
                },
                { key: 'languages', label: 'Мови', children: metadata.languages.join(', ') || '—' },
                {
                  key: 'support',
                  label: 'Контакт підтримки',
                  children: metadata.supportEmail || '—',
                },
                {
                  key: 'site',
                  label: 'Сайт',
                  children: metadata.website ? (
                    <a href={metadata.website} target="_blank" rel="noreferrer">
                      Відкрити <ExternalLink size={14} />
                    </a>
                  ) : (
                    '—'
                  ),
                },
              ]}
            />
            <Typography.Title level={5}>{metadata.summary}</Typography.Title>
            <Typography.Paragraph className="dc-preserve-lines">
              {metadata.description}
            </Typography.Paragraph>
          </Card>
          <ReviewMedia metadata={metadata} />
          <Card
            title="Попередні рішення щодо проєкту"
            extra={
              <ActionLink href={historyRoute + '?project=' + review.projectId}>
                Усі рішення
              </ActionLink>
            }
          >
            {previous.length ? (
              <Space direction="vertical" style={{ width: '100%' }}>
                {previous.map((item) => (
                  <div key={item.id} className="dc-review-history-item">
                    <div className="dc-actions">
                      <Link href={historyRoute + '/' + item.id + '?project=' + review.projectId}>
                        Заявка №{item.id}
                      </Link>
                      <ProjectBadge status={item.status} />
                      <Typography.Text type="secondary">
                        {timestamp(item.decidedAt ?? '')}
                      </Typography.Text>
                    </div>
                    {item.reason && (
                      <Typography.Paragraph className="dc-preserve-lines">
                        {item.reason}
                      </Typography.Paragraph>
                    )}
                  </div>
                ))}
              </Space>
            ) : (
              <Typography.Text type="secondary">Попередніх рішень ще немає.</Typography.Text>
            )}
          </Card>
        </div>
        <Card title="Перебіг розгляду">
          <Timeline
            items={[...previous, review]
              .flatMap((item) => [
                {
                  at: item.createdAt,
                  children: (
                    <>
                      <Typography.Text strong>Заявку №{item.id} надіслано</Typography.Text>
                      <br />
                      {review.owner}
                      <br />
                      {timestamp(item.createdAt)}
                    </>
                  ),
                },
                ...(item.decidedAt
                  ? [
                      {
                        at: item.decidedAt,
                        children: (
                          <>
                            <Typography.Text strong>
                              {statusLabels[item.status]} · №{item.id}
                            </Typography.Text>
                            <br />
                            {item.reviewer && (
                              <>
                                {item.reviewer}
                                <br />
                              </>
                            )}
                            {timestamp(item.decidedAt)}
                            {item.reason && (
                              <Typography.Paragraph className="dc-preserve-lines">
                                {item.reason}
                              </Typography.Paragraph>
                            )}
                          </>
                        ),
                      },
                    ]
                  : []),
              ])
              .sort((left, right) => left.at.localeCompare(right.at))
              .map(({ children }) => ({ children }))}
          />
          {review.status === 'pending' && !review.ownProject && (
            <Space direction="vertical" style={{ width: '100%' }}>
              <Button
                block
                type="primary"
                icon={<Check size={16} />}
                onClick={() => choose('approved')}
              >
                {choices.approved}
              </Button>
              <Button block onClick={() => choose('changes_requested')}>
                {choices.changes_requested}
              </Button>
              <Button block danger onClick={() => choose('rejected')}>
                {choices.rejected}
              </Button>
            </Space>
          )}
        </Card>
      </div>
      <Modal
        open={open}
        title={choices[form.data.decision]}
        onCancel={() => {
          if (!form.processing) setOpen(false)
        }}
        okText="Зберегти рішення"
        cancelText="Скасувати"
        confirmLoading={form.processing}
        okButtonProps={{
          danger: form.data.decision === 'rejected',
          disabled: form.data.decision !== 'approved' && !form.data.reason.trim(),
        }}
        onOk={() =>
          form.post(`${route}/${review.id}/decision`, {
            preserveScroll: true,
            onSuccess: () => setOpen(false),
          })
        }
      >
        <Form layout="vertical">
          <Form.Item
            label="Коментар для розробника"
            htmlFor="review-reason"
            required={form.data.decision !== 'approved'}
            help={form.errors.reason}
            validateStatus={form.errors.reason ? 'error' : undefined}
          >
            <Input.TextArea
              id="review-reason"
              value={form.data.reason}
              maxLength={2000}
              showCount
              rows={5}
              onChange={(event) => form.setData('reason', event.target.value)}
            />
          </Form.Item>
        </Form>
      </Modal>
    </>
  )
}

export default function ProjectModeration({
  reviews,
  selected,
  pendingCount,
  history,
  previous,
  filters,
  pagination,
  pendingUserReviews,
}: Props) {
  const [search, setSearch] = useState(filters.search)
  const sectionRoute = history ? historyRoute : route
  const params = new URLSearchParams()
  if (history && filters.status !== 'all') params.set('status', filters.status)
  if (filters.projectId) params.set('project', String(filters.projectId))
  if (filters.search) params.set('q', filters.search)
  if (pagination.page > 1) params.set('page', String(pagination.page))
  const suffix = params.size ? '?' + params.toString() : ''
  const back = sectionRoute + suffix
  const query = (status: Filter, q: string, page = 1) => {
    router.get(
      sectionRoute,
      { status, q: q.trim(), page, ...(filters.projectId ? { project: filters.projectId } : {}) },
      { preserveState: true }
    )
  }
  return (
    <ConsoleShell
      title="Модерація проєктів"
      moderation
      menu={moderationMenu}
      breadcrumbs={[
        { title: <Link href={back}>{history ? 'Історія модерації' : 'Черга модерації'}</Link> },
        ...(selected ? [{ title: `Заявка №${selected.id}` }] : []),
      ]}
    >
      {selected ? (
        <ReviewDetail
          key={`${selected.id}:${selected.status}`}
          review={selected}
          back={back}
          history={history}
          previous={previous}
        />
      ) : (
        <>
          <Heading title={history ? 'Історія модерації' : 'Черга модерації'}>
            {history ? (
              <ActionLink href={route}>До черги</ActionLink>
            ) : (
              <>
                <Typography.Text type="secondary">
                  Очікують розгляду: {pendingCount}
                </Typography.Text>
                <ActionLink type="primary" href={historyRoute} icon={<History size={16} />}>
                  Історія модерації
                </ActionLink>
              </>
            )}
          </Heading>
          <Card>
            {history && (
              <Tabs
                activeKey={filters.status}
                onChange={(key) => query(key as Filter, filters.search)}
                items={(
                  ['all', 'rejected', 'changes_requested', 'approved', 'withdrawn'] as const
                ).map((key) => ({
                  key,
                  label: key === 'all' ? 'Усі рішення' : statusLabels[key],
                }))}
              />
            )}
            <Space wrap style={{ marginBottom: 16 }}>
              <Input.Search
                style={{ maxWidth: 360 }}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                onSearch={(value) => query(filters.status, value)}
                placeholder="Пошук за назвою або адресою"
                aria-label="Пошук заявок"
                allowClear
              />
              {filters.projectId && (
                <ActionLink href={sectionRoute}>Скинути фільтр за проєктом</ActionLink>
              )}
            </Space>
            <Table<ModerationReview>
              rowKey="id"
              dataSource={reviews}
              scroll={{ x: history ? 1050 : 760 }}
              locale={{ emptyText: 'За цими умовами заявок немає' }}
              pagination={{
                current: pagination.page,
                pageSize: pagination.pageSize,
                total: pagination.total,
                showSizeChanger: false,
                onChange: (page) => query(filters.status, filters.search, page),
              }}
              columns={[
                {
                  title: 'Заявка',
                  render: (_, row) => (
                    <Space direction="vertical" size={0}>
                      <Link href={sectionRoute + '/' + row.id + suffix}>{row.snapshot.name}</Link>
                      <Typography.Text type="secondary">
                        №{row.id} · {kindLabels[row.snapshot.kind]}
                      </Typography.Text>
                    </Space>
                  ),
                },
                { title: 'Відправник', dataIndex: 'owner' },
                { title: 'Статус', render: (_, row) => <ProjectBadge status={row.status} /> },
                {
                  title: history ? 'Дата рішення' : 'Надіслано',
                  render: (_, row) => timestamp(history ? (row.decidedAt ?? '') : row.createdAt),
                },
                ...(history
                  ? [
                      {
                        title: 'Модератор',
                        render: (_: unknown, row: ModerationReview) => row.reviewer || '—',
                      },
                      {
                        title: 'Причина / коментар',
                        render: (_: unknown, row: ModerationReview) =>
                          row.reason ? (
                            <Typography.Paragraph
                              ellipsis={{ rows: 2, tooltip: true }}
                              style={{ minWidth: 160, maxWidth: 300, margin: 0 }}
                            >
                              {row.reason}
                            </Typography.Paragraph>
                          ) : (
                            '—'
                          ),
                      },
                    ]
                  : []),
                {
                  title: 'Дія',
                  fixed: 'right',
                  width: 130,
                  render: (_, row) => (
                    <ActionLink href={sectionRoute + '/' + row.id + suffix}>Відкрити</ActionLink>
                  ),
                },
              ]}
            />
          </Card>
          {!history && pendingUserReviews.length > 0 && (
            <>
              <Heading
                title="Відгуки на перевірку"
                subtitle={`Очікують рішення: ${pendingUserReviews.length}`}
              />
              <Card>
                <Table<ModerationUserReview>
                  rowKey="id"
                  dataSource={pendingUserReviews}
                  scroll={{ x: 760 }}
                  pagination={{ pageSize: 20, hideOnSinglePage: true }}
                  locale={{ emptyText: 'Відгуків немає' }}
                  columns={[
                    {
                      title: 'Проєкт',
                      dataIndex: 'projectName',
                      render: (v: string | null) => v || '—',
                    },
                    {
                      title: 'Оцінка',
                      render: (_: unknown, r: ModerationUserReview) => (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Star size={13} fill="#f59e0b" color="#f59e0b" />
                          {r.rating}/5
                        </span>
                      ),
                    },
                    {
                      title: 'Автор',
                      render: (_: unknown, r: ModerationUserReview) => (
                        <div>
                          <div>{r.authorName || '—'}</div>
                          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                            {r.authorEmail}
                          </Typography.Text>
                        </div>
                      ),
                    },
                    {
                      title: 'Текст відгуку',
                      render: (_: unknown, r: ModerationUserReview) => (
                        <Typography.Paragraph
                          ellipsis={{ rows: 2, expandable: true, symbol: 'більше' }}
                          style={{ maxWidth: 320, margin: 0 }}
                        >
                          {r.body}
                        </Typography.Paragraph>
                      ),
                    },
                    {
                      title: 'Дата',
                      render: (_: unknown, r: ModerationUserReview) => timestamp(r.createdAt),
                    },
                    {
                      title: 'Дія',
                      fixed: 'right' as const,
                      width: 200,
                      render: (_: unknown, r: ModerationUserReview) => (
                        <Space>
                          <Button
                            size="small"
                            type="primary"
                            onClick={() =>
                              router.post(
                                `/moderation/reviews/${r.id}/decision`,
                                { decision: 'approved' },
                                { preserveScroll: true }
                              )
                            }
                          >
                            Схвалити
                          </Button>
                          <Button
                            size="small"
                            danger
                            onClick={() =>
                              router.post(
                                `/moderation/reviews/${r.id}/decision`,
                                { decision: 'rejected' },
                                { preserveScroll: true }
                              )
                            }
                          >
                            Відхилити
                          </Button>
                        </Space>
                      ),
                    },
                  ]}
                />
              </Card>
            </>
          )}
        </>
      )}
    </ConsoleShell>
  )
}
