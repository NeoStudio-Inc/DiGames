import { Link } from '@adonisjs/inertia/react'
import { useForm } from '@inertiajs/react'
import { Button, Card, Form, Modal, Select, Space, Tag, Typography } from 'antd'
import { useState } from 'react'
import { ConsoleShell } from '~/console/layout'
import { moderationMenu } from '~/console/moderation_menu'
import { projectReportReasons, reportReasons } from '~/storefront/report_action'

const decisions = {
  dismiss: 'Відхилити скаргу',
  remove: 'Видалити',
  remove_block: 'Видалити й обмежити автора',
}
const reportKinds = { project: 'Проєкт', review: 'Відгук', message: 'Особисте повідомлення' }
const reasonLabels = { ...reportReasons, ...projectReportReasons }
const durations = { '1': '1 день', '7': '7 днів', '30': '30 днів', 'permanent': 'Безстроково' }
type Decision = keyof typeof decisions
type Duration = keyof typeof durations
type Report = {
  id: number
  kind: 'review' | 'message' | 'project'
  reason: keyof typeof reportReasons | keyof typeof projectReportReasons
  snapshot: string
  description: string | null
  projectSlug: string | null
  author: string
  decision: Decision | null
  duration: Duration | null
  canDecide: boolean
}

export default function ModerationReports({
  reports,
  history,
  page,
  lastPage,
}: {
  reports: Report[]
  history: boolean
  page: number
  lastPage: number
}) {
  const [active, setActive] = useState<Report | null>(null)
  const form = useForm<{ decision: Decision; duration?: Duration }>({ decision: 'dismiss' })
  const path = '/moderation/reports'
  return (
    <ConsoleShell title="Скарги користувачів" moderation menu={moderationMenu}>
      <div className="dc-stack">
        <h1>Скарги користувачів</h1>
        <Space size="large">
          <Link href={path} aria-current={!history ? 'page' : undefined}>
            На розгляді
          </Link>
          <Link href={path + '?history=1'} aria-current={history ? 'page' : undefined}>
            Ухвалені рішення
          </Link>
        </Space>
        {!reports.length && (
          <Card>
            <Typography.Text type="secondary">Скарг у цьому розділі немає.</Typography.Text>
          </Card>
        )}
        {reports.map((report) => (
          <Card
            key={report.id}
            title={`${reportKinds[report.kind]} · №${report.id}`}
            extra={<Tag>{reasonLabels[report.reason]}</Tag>}
          >
            <p>Автор · {report.author}</p>
            <Typography.Paragraph className="dc-preserve-lines">
              {report.projectSlug ? (
                <Link href={'/catalog/' + report.projectSlug}>{report.snapshot}</Link>
              ) : (
                report.snapshot
              )}
            </Typography.Paragraph>
            {report.description && (
              <Typography.Paragraph className="dc-preserve-lines">
                {report.description}
              </Typography.Paragraph>
            )}
            {report.decision ? (
              <Typography.Text strong>
                {report.kind === 'project' ? 'Розгляд закрито' : decisions[report.decision]}
                {report.duration && ` · ${durations[report.duration]}`}
              </Typography.Text>
            ) : report.canDecide ? (
              <Button
                onClick={() => {
                  form.reset()
                  setActive(report)
                }}
              >
                Розглянути скаргу
              </Button>
            ) : (
              <Typography.Text type="secondary">
                Цю скаргу має розглянути інший модератор.
              </Typography.Text>
            )}
          </Card>
        ))}
        {lastPage > 1 && (
          <Space size="large">
            {page > 1 && (
              <Link href={`${path}?history=${Number(history)}&page=${page - 1}`}>Попередня</Link>
            )}
            <span>
              {page} / {lastPage}
            </span>
            {page < lastPage && (
              <Link href={`${path}?history=${Number(history)}&page=${page + 1}`}>Наступна</Link>
            )}
          </Space>
        )}
      </div>
      <Modal
        title={`Рішення щодо скарги №${active?.id ?? ''}`}
        open={!!active}
        onCancel={() => setActive(null)}
        okText="Зберегти рішення"
        confirmLoading={form.processing}
        okButtonProps={{ disabled: form.data.decision === 'remove_block' && !form.data.duration }}
        onOk={() =>
          active &&
          form.post(`${path}/${active.id}`, {
            preserveScroll: true,
            onSuccess: () => setActive(null),
          })
        }
      >
        <Form layout="vertical">
          <Form.Item label="Рішення">
            <Select
              value={form.data.decision}
              onChange={(value) => form.setData('decision', value)}
              options={
                active?.kind === 'project'
                  ? [{ value: 'dismiss', label: 'Закрити розгляд скарги' }]
                  : Object.entries(decisions).map(([value, label]) => ({ value, label }))
              }
            />
          </Form.Item>
          {form.data.decision === 'remove_block' && (
            <Form.Item label="Строк обмеження відгуків і повідомлень" required>
              <Select
                value={form.data.duration}
                onChange={(value) => form.setData('duration', value)}
                options={Object.entries(durations).map(([value, label]) => ({ value, label }))}
              />
            </Form.Item>
          )}
        </Form>
      </Modal>
    </ConsoleShell>
  )
}
