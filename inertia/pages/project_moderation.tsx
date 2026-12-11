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
import { ArrowLeft, Check, ClipboardList, ExternalLink, Shield } from 'lucide-react'
import { useState } from 'react'
import { ActionLink } from '~/console/action_link'
import { ConsoleShell } from '~/console/layout'
import { root, timestamp } from '~/console/model'
import {
  kindLabels,
  statusLabels,
  type ModerationReview,
  type ReviewStatus,
} from '~/console/project_types'
import { ProjectBadge } from '~/console/project_ui'
import { Heading } from '~/console/ui'

const route = '/moderation/projects'
type Filter = ReviewStatus | 'all'
type Decision = 'approved' | 'changes_requested' | 'rejected'
type Props = {
  reviews: ModerationReview[]
  selected: ModerationReview | null
  pendingCount: number
  filters: { status: Filter; search: string }
  pagination: { page: number; pageSize: number; total: number }
}

function ReviewDetail({ review, back }: { review: ModerationReview; back: string }) {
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
  const media = [
    ['Іконка', metadata.iconUrl],
    ['Обкладинка', metadata.coverUrl],
    ['Банер', metadata.bannerUrl],
    ...metadata.screenshotUrls.map((url, index) => ['Скриншот ' + (index + 1), url]),
    ['Трейлер', metadata.trailerUrl],
  ].filter((entry) => entry[1])
  return (
    <>
      <Heading
        title={snapshot.name}
        subtitle={`Заявка №${review.id} · ${kindLabels[snapshot.kind]}`}
      >
        <ActionLink href={back} icon={<ArrowLeft size={16} />}>
          До черги
        </ActionLink>
        <ProjectBadge status={review.status} />
      </Heading>
      {review.ownProject && review.status === 'pending' && (
        <Alert type="info" showIcon message="Цю заявку має розглянути інший модератор." />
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
                { key: 'genres', label: 'Жанри', children: metadata.genres.join(', ') || '—' },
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
          {media.length > 0 && (
            <Card title="Медіаматеріали">
              <Space wrap>
                {media.map(([label, href]) => (
                  <Button
                    key={label}
                    href={href!}
                    target="_blank"
                    rel="noreferrer"
                    icon={<ExternalLink size={15} />}
                  >
                    {label}
                  </Button>
                ))}
              </Space>
            </Card>
          )}
        </div>
        <Card title="Перебіг розгляду">
          <Timeline
            items={[
              {
                children: (
                  <>
                    <Typography.Text strong>Заявку надіслано</Typography.Text>
                    <br />
                    {review.owner}
                    <br />
                    {timestamp(review.createdAt)}
                  </>
                ),
              },
              ...(review.decidedAt
                ? [
                    {
                      children: (
                        <>
                          <Typography.Text strong>{statusLabels[review.status]}</Typography.Text>
                          <br />
                          {review.reviewer && (
                            <>
                              {review.reviewer}
                              <br />
                            </>
                          )}
                          {timestamp(review.decidedAt)}
                          {review.reason && (
                            <Typography.Paragraph className="dc-preserve-lines">
                              {review.reason}
                            </Typography.Paragraph>
                          )}
                        </>
                      ),
                    },
                  ]
                : []),
            ]}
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
  filters,
  pagination,
}: Props) {
  const [search, setSearch] = useState(filters.search)
  const params = new URLSearchParams({ status: filters.status })
  if (filters.search) params.set('q', filters.search)
  if (pagination.page > 1) params.set('page', String(pagination.page))
  const back = route + '?' + params.toString()
  const query = (status: Filter, q: string, page = 1) => {
    router.get(route, { status, q: q.trim(), page }, { preserveState: true })
  }
  return (
    <ConsoleShell
      title="Модерація проєктів"
      moderation
      menu={[
        { path: route, name: 'Заявки проєктів', icon: <Shield size={17} /> },
        { path: root, name: 'Кабінет розробника', icon: <ClipboardList size={17} /> },
      ]}
      breadcrumbs={[
        { title: <Link href={back}>Модерація проєктів</Link> },
        ...(selected ? [{ title: `Заявка №${selected.id}` }] : []),
      ]}
    >
      {selected ? (
        <ReviewDetail key={`${selected.id}:${selected.status}`} review={selected} back={back} />
      ) : (
        <>
          <Heading title="Модерація проєктів" subtitle="Черга заявок і журнал рішень">
            <ProjectBadge status="pending" />{' '}
            <Typography.Text strong>{pendingCount}</Typography.Text>
          </Heading>
          <Card>
            <Tabs
              activeKey={filters.status}
              onChange={(key) => query(key as Filter, filters.search)}
              items={(
                [
                  'pending',
                  'changes_requested',
                  'approved',
                  'rejected',
                  'withdrawn',
                  'all',
                ] as const
              ).map((key) => ({
                key,
                label: key === 'all' ? 'Усі заявки' : statusLabels[key],
              }))}
            />
            <Input.Search
              style={{ maxWidth: 360, marginBottom: 16 }}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onSearch={(value) => query(filters.status, value)}
              placeholder="Пошук за назвою або адресою"
              aria-label="Пошук заявок"
              allowClear
            />
            <Table<ModerationReview>
              rowKey="id"
              dataSource={reviews}
              scroll={{ x: 820 }}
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
                      <Link href={route + '/' + row.id + '?' + params.toString()}>
                        {row.snapshot.name}
                      </Link>
                      <Typography.Text type="secondary">
                        №{row.id} · {kindLabels[row.snapshot.kind]}
                      </Typography.Text>
                    </Space>
                  ),
                },
                { title: 'Відправник', dataIndex: 'owner' },
                { title: 'Статус', render: (_, row) => <ProjectBadge status={row.status} /> },
                { title: 'Надіслано', render: (_, row) => timestamp(row.createdAt) },
                { title: 'Модератор', render: (_, row) => row.reviewer || '—' },
                {
                  title: 'Дія',
                  render: (_, row) => (
                    <ActionLink href={route + '/' + row.id + '?' + params.toString()}>
                      Відкрити
                    </ActionLink>
                  ),
                },
              ]}
            />
          </Card>
        </>
      )}
    </ConsoleShell>
  )
}
