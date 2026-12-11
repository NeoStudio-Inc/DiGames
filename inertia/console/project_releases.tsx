import { useForm, router } from '@inertiajs/react'
import { Alert, Button, Card, Form, Input, Modal, Popconfirm, Select, Table, Tag } from 'antd'
import { useState } from 'react'
import type { Project } from './project_types'
import { channels, releaseStatuses, type ConsoleRelease } from './release_types'
import { projectHref } from './project_ui'
import { Heading } from './ui'

export function ProjectReleases({
  project,
  releases,
}: {
  project: Project
  releases: ConsoleRelease[]
}) {
  const path = projectHref(project.id, 'versions')
  const form = useForm({
    platform: '',
    channel: 'stable',
    version: '',
    title: '',
    notes: '',
    downloadUrl: '',
    moderatorNote: '',
  })
  const platforms = project.metadata.platforms
  const platformCards = [...new Set([...platforms, ...releases.map((release) => release.platform)])]
  const [open, setOpen] = useState(false)
  const textField = (
    key: 'version' | 'title' | 'downloadUrl' | 'notes' | 'moderatorNote',
    label: string,
    maxLength: number,
    multiline = false
  ) => {
    const props = {
      id: `release-${key}`,
      value: form.data[key],
      maxLength,
      onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        form.setData(key, event.target.value),
    }
    return (
      <Form.Item
        label={label}
        htmlFor={props.id}
        required={key !== 'moderatorNote'}
        help={form.errors[key]}
        validateStatus={form.errors[key] ? 'error' : undefined}
      >
        {multiline ? <Input.TextArea {...props} rows={4} /> : <Input {...props} />}
      </Form.Item>
    )
  }
  return (
    <>
      <Heading title="Версії та оновлення">
        <Button type="primary" disabled={!platforms.length} onClick={() => setOpen(true)}>
          Новий реліз
        </Button>
      </Heading>
      {!platforms.length && (
        <Alert
          type="info"
          showIcon
          message="Щоб додати версію, виберіть принаймні одну платформу в інформації про проєкт."
        />
      )}
      <Modal
        title="Новий реліз"
        open={open}
        width={860}
        footer={null}
        maskClosable={false}
        onCancel={() => {
          if (!form.processing) setOpen(false)
        }}
      >
        <Form
          layout="vertical"
          disabled={form.processing}
          onFinish={() =>
            form.post(path, {
              preserveScroll: true,
              onSuccess: (page) => {
                if (!page.flash.error) {
                  form.reset()
                  setOpen(false)
                }
              },
            })
          }
        >
          <div className="dc-grid dc-two">
            <Form.Item
              label="Платформа"
              htmlFor="release-platform"
              required
              help={form.errors.platform}
            >
              <Select
                id="release-platform"
                placeholder="Оберіть платформу"
                value={form.data.platform || undefined}
                options={platforms.map((value) => ({ value, label: value }))}
                onChange={(value) => form.setData('platform', value)}
              />
            </Form.Item>
            <Form.Item label="Гілка" htmlFor="release-channel" required help={form.errors.channel}>
              <Select
                id="release-channel"
                value={form.data.channel}
                onChange={(value) => form.setData('channel', value)}
                options={Object.entries(channels).map(([value, label]) => ({ value, label }))}
              />
            </Form.Item>
            {textField('version', 'Номер версії', 64)}
            {textField('title', 'Назва релізу', 120)}
          </div>
          <p>
            Для застосунків та ігор додайте пряме HTTPS-посилання на інсталятор або портативний
            файл. Для Web вкажіть адресу запуску.
          </p>
          {textField('downloadUrl', 'Посилання на файл або вебверсію', 2048)}
          {textField('notes', 'Що нового', 6000, true)}
          <p>
            Якщо для перевірки потрібен вхід чи платний доступ, надайте тимчасовий тестовий
            обліковий запис з необхідним доступом. Для входу через DiGames ID окремі дані не
            потрібні. Якщо входу немає, поле можна залишити порожнім або додати інструкції з
            перевірки.
          </p>
          {textField('moderatorNote', 'Коментар модератору', 3000, true)}
          <Button type="primary" htmlType="submit" loading={form.processing}>
            Надіслати на модерацію
          </Button>
        </Form>
      </Modal>
      {platformCards.map((platform) => (
        <Card key={platform} title={platform}>
          <Table<ConsoleRelease>
            rowKey="id"
            dataSource={releases.filter((release) => release.platform === platform)}
            scroll={{ x: 800 }}
            pagination={{ pageSize: 10, hideOnSinglePage: true }}
            locale={{ emptyText: 'Релізів ще немає' }}
            columns={[
              { title: 'Версія', render: (_, row) => `${row.version} · ${row.title}` },
              { title: 'Гілка', render: (_, row) => channels[row.channel] },
              { title: 'Стан', render: (_, row) => <Tag>{releaseStatuses[row.status]}</Tag> },
              {
                title: 'Коментар модератора',
                dataIndex: 'decisionNote',
                render: (value) => value || '—',
              },
              {
                title: 'Дії',
                render: (_, row) => {
                  if (row.status === 'pending') {
                    return (
                      <Popconfirm
                        title="Відкликати реліз?"
                        onConfirm={() =>
                          router.post(
                            `${path}/${row.id}`,
                            { action: 'withdraw' },
                            { preserveScroll: true }
                          )
                        }
                      >
                        <Button size="small">Відкликати</Button>
                      </Popconfirm>
                    )
                  }
                  const previous = releases.find(
                    (item) =>
                      item.status === 'previous' &&
                      item.platform === row.platform &&
                      item.channel === row.channel
                  )
                  if (row.status !== 'active' || !previous) return '—'
                  return (
                    <Popconfirm
                      title={`Повернути версію ${previous.version}?`}
                      description="Цей відкат можна виконати лише один раз для поточного релізу."
                      onConfirm={() =>
                        router.post(
                          `${path}/${row.id}`,
                          { action: 'rollback' },
                          { preserveScroll: true }
                        )
                      }
                    >
                      <Button size="small">Повернути попередню</Button>
                    </Popconfirm>
                  )
                },
              },
            ]}
          />
        </Card>
      ))}
    </>
  )
}
