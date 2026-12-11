import { router } from '@inertiajs/react'
import { Alert, Button, Card, Form, Input, Space, Table, Tag, Typography } from 'antd'
import { Star } from 'lucide-react'
import { useState } from 'react'
import { reviewStatusLabels, type UserReviewForDeveloper } from './project_types'
import { root } from './model'
import { timestamp } from './model'
import { Heading } from './ui'

function Stars({ rating }: { rating: number }) {
  return (
    <span style={{ display: 'inline-flex', gap: 1 }} aria-label={`${rating} з 10`}>
      {Array.from({ length: 10 }, (_, i) => (
        <Star
          key={i}
          size={13}
          fill={i < rating ? '#f59e0b' : 'none'}
          color={i < rating ? '#f59e0b' : 'currentColor'}
          aria-hidden
        />
      ))}
      <span style={{ marginLeft: 5, fontSize: 12 }}>{rating}/10</span>
    </span>
  )
}

function StatusTag({ status }: { status: string }) {
  const color = status === 'approved' ? 'success' : status === 'pending' ? 'gold' : 'error'
  return <Tag color={color}>{reviewStatusLabels[status as keyof typeof reviewStatusLabels] ?? status}</Tag>
}

function ReplyForm({
  projectId,
  reviewId,
  currentReply,
  onDone,
}: {
  projectId: number
  reviewId: number
  currentReply: string | null
  onDone: () => void
}) {
  const [reply, setReply] = useState(currentReply ?? '')
  const [busy, setBusy] = useState(false)

  function submit() {
    setBusy(true)
    router.post(
      `${root}/projects/${projectId}/reviews/${reviewId}/reply`,
      { reply: reply.trim() || null },
      {
        preserveScroll: true,
        onFinish: () => { setBusy(false); onDone() },
      }
    )
  }

  return (
    <Form layout="vertical">
      <Form.Item label="Відповідь розробника">
        <Input.TextArea
          value={reply}
          onChange={(e) => setReply(e.target.value)}
          maxLength={2000}
          showCount
          rows={3}
          placeholder="Напишіть відповідь на відгук…"
        />
      </Form.Item>
      <Space>
        <Button type="primary" loading={busy} onClick={submit}>
          {currentReply ? 'Оновити відповідь' : 'Відповісти'}
        </Button>
        {currentReply && (
          <Button
            loading={busy}
            danger
            onClick={() => {
              setBusy(true)
              router.post(
                `${root}/projects/${projectId}/reviews/${reviewId}/reply`,
                { reply: null },
                { preserveScroll: true, onFinish: () => { setBusy(false); onDone() } }
              )
            }}
          >
            Видалити відповідь
          </Button>
        )}
        <Button onClick={onDone}>Скасувати</Button>
      </Space>
    </Form>
  )
}

export function ProjectReviews({
  projectId,
  reviews,
}: {
  projectId: number
  reviews: UserReviewForDeveloper[]
}) {
  const [replyingTo, setReplyingTo] = useState<number | null>(null)

  const avg =
    reviews.length
      ? Math.round(
          (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length) * 10
        ) / 10
      : null

  const pendingCount = reviews.filter((r) => r.status === 'pending').length

  return (
    <>
      <Heading
        title="Відгуки"
        subtitle={avg !== null ? `Середня оцінка: ${avg.toFixed(1)} / 10` : 'Відгуків ще немає'}
      />
      {pendingCount > 0 && (
        <Alert
          type="warning"
          showIcon
          message={`${pendingCount} відгук(и) очікують перевірки модератором.`}
        />
      )}
      {reviews.length === 0 ? (
        <Card>
          <Typography.Text type="secondary">
            Відгуків до цього проєкту ще немає.
          </Typography.Text>
        </Card>
      ) : (
        <Card>
          <Table<UserReviewForDeveloper>
            rowKey="id"
            dataSource={reviews}
            scroll={{ x: 700 }}
            pagination={{ pageSize: 20, hideOnSinglePage: true }}
            locale={{ emptyText: 'Відгуків немає' }}
            expandable={{
              expandedRowKeys: replyingTo !== null ? [replyingTo] : [],
              expandedRowRender: (record) => (
                <ReplyForm
                  projectId={projectId}
                  reviewId={record.id}
                  currentReply={record.reply}
                  onDone={() => setReplyingTo(null)}
                />
              ),
              rowExpandable: () => true,
              showExpandColumn: false,
            }}
            columns={[
              {
                title: 'Автор',
                render: (_, r) => (
                  <div>
                    <div>{r.authorName || '—'}</div>
                    <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                      {r.authorEmail}
                    </Typography.Text>
                  </div>
                ),
              },
              {
                title: 'Оцінка',
                render: (_, r) => <Stars rating={r.rating} />,
              },
              {
                title: 'Відгук',
                render: (_, r) => (
                  <div style={{ maxWidth: 360 }}>
                    <Typography.Paragraph
                      ellipsis={{ rows: 2, expandable: true, symbol: 'більше' }}
                      style={{ margin: 0 }}
                    >
                      {r.body}
                    </Typography.Paragraph>
                    {r.reply && (
                      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                        ↳ {r.reply.slice(0, 80)}{r.reply.length > 80 ? '…' : ''}
                      </Typography.Text>
                    )}
                  </div>
                ),
              },
              {
                title: 'Статус',
                render: (_, r) => <StatusTag status={r.status} />,
              },
              {
                title: 'Дата',
                render: (_, r) => timestamp(r.createdAt),
              },
              {
                title: 'Дія',
                fixed: 'right',
                width: 160,
                render: (_, r) => (
                  <Button
                    size="small"
                    onClick={() => setReplyingTo(replyingTo === r.id ? null : r.id)}
                  >
                    {r.reply ? 'Змінити відповідь' : 'Відповісти'}
                  </Button>
                ),
              },
            ]}
          />
        </Card>
      )}
    </>
  )
}
