import { Link } from '@adonisjs/inertia/react'
import { useForm } from '@inertiajs/react'
import { Button, Card, Input, Modal, Space, Tag, Typography } from 'antd'
import { useState } from 'react'
import { ConsoleShell } from '~/console/layout'
import { moderationMenu } from '~/console/moderation_menu'
import { channels, type ConsoleRelease } from '~/console/release_types'
import { Heading } from '~/console/ui'

type Release = ConsoleRelease & {
  projectName: string
  projectId: number
  downloadUrl: string
  moderatorNote: string | null
  canDecide: boolean
}

const path = '/moderation/releases'

export default function ModerationReleases({
  releases,
  page,
  lastPage,
}: {
  releases: Release[]
  page: number
  lastPage: number
}) {
  const [selected, setSelected] = useState<Release | null>(null)
  const form = useForm({ decision: 'approve', note: '' })
  const choose = (release: Release, decision: 'approve' | 'reject') => {
    form.setData({ decision, note: '' })
    setSelected(release)
  }

  return (
    <ConsoleShell title="Модерація релізів" moderation menu={moderationMenu}>
      <div className="dc-stack">
        <Heading title="Модерація релізів" />
        {!releases.length && <Card>Релізів на перевірці немає.</Card>}
        {releases.map((release) => (
          <Card
            key={release.id}
            title={`${release.projectName} · ${release.version} · ${release.title}`}
            extra={
              <Tag>
                {release.platform} · {channels[release.channel]}
              </Tag>
            }
          >
            <Typography.Paragraph className="dc-preserve-lines">
              {release.notes}
            </Typography.Paragraph>
            <Typography.Paragraph>
              <a href={release.downloadUrl} target="_blank" rel="noreferrer">
                Відкрити файл або вебверсію
              </a>
            </Typography.Paragraph>
            {release.moderatorNote && (
              <Typography.Paragraph className="dc-preserve-lines">
                <Typography.Text strong>Приватний коментар розробника</Typography.Text>
                <br />
                {release.moderatorNote}
              </Typography.Paragraph>
            )}
            {release.canDecide ? (
              <Space wrap>
                <Button type="primary" onClick={() => choose(release, 'approve')}>
                  Схвалити
                </Button>
                <Button danger onClick={() => choose(release, 'reject')}>
                  Відхилити
                </Button>
              </Space>
            ) : (
              <Typography.Text type="secondary">
                Цей реліз має розглянути інший модератор.
              </Typography.Text>
            )}
          </Card>
        ))}
        {lastPage > 1 && (
          <Space>
            {page > 1 && <Link href={`${path}?page=${page - 1}`}>Попередня</Link>}
            <span>
              {page} / {lastPage}
            </span>
            {page < lastPage && <Link href={`${path}?page=${page + 1}`}>Наступна</Link>}
          </Space>
        )}
      </div>
      <Modal
        open={!!selected}
        title={form.data.decision === 'approve' ? 'Схвалити реліз?' : 'Відхилити реліз?'}
        onCancel={() => setSelected(null)}
        okText="Підтвердити"
        confirmLoading={form.processing}
        onOk={() =>
          selected &&
          form.post(`${path}/${selected.id}`, {
            preserveScroll: true,
            onSuccess: () => setSelected(null),
          })
        }
      >
        <label>
          Коментар розробнику{' '}
          <Input.TextArea
            rows={3}
            maxLength={2000}
            value={form.data.note}
            onChange={(event) => form.setData('note', event.target.value)}
          />
        </label>
      </Modal>
    </ConsoleShell>
  )
}
