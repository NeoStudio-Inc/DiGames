import { Link } from '@adonisjs/inertia/react'
import { useForm } from '@inertiajs/react'
import {
  Alert,
  Avatar,
  Button,
  Card,
  Descriptions,
  Form,
  Input,
  Select,
  Space,
  Table,
  Tag,
  Typography,
} from 'antd'
import { ArrowUpRight, Layers3, Plus } from 'lucide-react'
import { useState } from 'react'
import { ActionLink } from './action_link'
import { root, slugify, timestamp } from './model'
import { kindLabels, statusLabels, type Project, type Review } from './project_types'
import { Empty, Heading, Confirm } from './ui'

export const projectHref = (id: number, section = '') =>
  `${root}/projects/${id}${section ? '/' + section : ''}`

export function ProjectBadge({ status }: { status: keyof typeof statusLabels }) {
  const color = {
    approved: 'success',
    published: 'success',
    pending: 'gold',
    changes_requested: 'warning',
    rejected: 'error',
    draft: 'default',
    withdrawn: 'default',
  }[status]
  return <Tag color={color}>{statusLabels[status]}</Tag>
}

export function ProjectAvatar({ project }: { project: Pick<Project, 'metadata'> }) {
  return (
    <Avatar
      shape="square"
      size={42}
      src={project.metadata.iconUrl || undefined}
      icon={<Layers3 size={20} />}
    />
  )
}

export function ProjectList({ projects, overview }: { projects: Project[]; overview?: boolean }) {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<Project['status']>()
  const visible = projects.filter(
    (project) =>
      (!status || project.status === status) &&
      (project.name + ' ' + project.slug).toLowerCase().includes(search.trim().toLowerCase())
  )
  return (
    <>
      <Heading title={overview ? 'Огляд кабінету' : 'Мої проєкти'}>
        <ActionLink href={root + '/projects/create'} type="primary" icon={<Plus size={16} />}>
          Створити проєкт
        </ActionLink>
      </Heading>
      {overview && projects.length > 0 && (
        <div className="dc-grid dc-three">
          {[
            ['Усі проєкти', projects.length],
            ['На модерації', projects.filter((project) => project.status === 'pending').length],
            ['Опубліковано', projects.filter((project) => project.status === 'published').length],
          ].map(([label, count]) => (
            <Card key={label}>
              <Typography.Text type="secondary">{label}</Typography.Text>
              <Typography.Title level={2} style={{ margin: 0, fontSize: 28 }}>
                {count}
              </Typography.Title>
            </Card>
          ))}
        </div>
      )}
      {projects.length === 0 ? (
        <Empty title="Проєктів ще немає" description="Створіть чернетку гри або застосунку." />
      ) : (
        <Card>
          <Space wrap style={{ marginBottom: 16 }}>
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Пошук проєктів"
              placeholder="Назва або адреса"
              allowClear
            />
            <Select
              allowClear
              value={status}
              onChange={setStatus}
              placeholder="Усі статуси"
              aria-label="Фільтр за статусом"
              style={{ minWidth: 180 }}
              options={(
                ['draft', 'pending', 'changes_requested', 'rejected', 'published'] as const
              ).map((value) => ({ value, label: statusLabels[value] }))}
            />
          </Space>
          <Table<Project>
            rowKey="id"
            dataSource={visible}
            scroll={{ x: 660 }}
            pagination={{ pageSize: 10, hideOnSinglePage: true }}
            locale={{ emptyText: 'Проєктів не знайдено' }}
            columns={[
              {
                title: 'Проєкт',
                render: (_, project) => (
                  <Space>
                    <ProjectAvatar project={project} />
                    <div>
                      <Link href={projectHref(project.id)}>{project.name}</Link>
                      <div>
                        <Typography.Text type="secondary">{project.slug}</Typography.Text>
                      </div>
                    </div>
                  </Space>
                ),
              },
              { title: 'Тип', render: (_, project) => kindLabels[project.kind] },
              { title: 'Статус', render: (_, project) => <ProjectBadge status={project.status} /> },
              { title: 'Оновлено', render: (_, project) => timestamp(project.updatedAt) },
              {
                title: 'Дії',
                width: 132,
                fixed: 'right',
                render: (_, project) => (
                  <ActionLink
                    href={projectHref(project.id)}
                    aria-label={'Відкрити ' + project.name}
                  >
                    Відкрити
                  </ActionLink>
                ),
              },
            ]}
          />
        </Card>
      )}
    </>
  )
}

const optionalFields = [
  ['ageRating', 'Віковий рейтинг'],
  ['supportEmail', 'Електронна пошта підтримки'],
  ['website', 'Сайт проєкту'],
] as const
const lists = [
  ['genres', 'Жанри'],
  ['platforms', 'Платформи'],
  ['languages', 'Мови'],
] as const
const splitValues = (text: string, separator: RegExp) =>
  Array.from(
    new Set(
      text
        .split(separator)
        .map((value) => value.trim())
        .filter(Boolean)
    )
  )

export function ProjectEditor({ project }: { project?: Project }) {
  const metadata = project?.metadata
  const locked = project?.status === 'pending' || project?.status === 'published'
  const form = useForm({
    name: project?.name ?? '',
    slug: project?.slug ?? '',
    kind: project?.kind ?? 'game',
    version: project?.version ?? 1,
    summary: metadata?.summary ?? '',
    description: metadata?.description ?? '',
    studio: metadata?.studio ?? '',
    category: metadata?.category ?? '',
    genres: metadata?.genres.join(', ') ?? '',
    platforms: metadata?.platforms.join(', ') ?? '',
    languages: metadata?.languages.join(', ') ?? '',
    ageRating: metadata?.ageRating ?? '',
    supportEmail: metadata?.supportEmail ?? '',
    website: metadata?.website ?? '',
  })
  type Key = keyof typeof form.data
  const errorFor = (key: Key) =>
    Object.entries(form.errors).find(([field]) => field === key || field.startsWith(key + '.'))?.[1]
  const suggestSlug = (name: string) => slugify(name).slice(0, 80).replace(/-$/, '')
  const input = (
    key: Exclude<Key, 'version' | 'kind'>,
    label: string,
    options: {
      required?: boolean
      lines?: number
      extra?: string
      maxLength?: number
    } = {}
  ) => {
    const error = errorFor(key)
    const props = {
      id: key,
      value: form.data[key],
      maxLength: options.maxLength,
      onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const value = event.target.value
        if (
          key === 'name' &&
          !project &&
          (!form.data.slug || form.data.slug === suggestSlug(form.data.name))
        ) {
          form.setData({ ...form.data, name: value, slug: suggestSlug(value) })
          return
        }
        form.setData(key, value)
      },
    }
    return (
      <Form.Item
        key={key}
        label={label}
        htmlFor={key}
        required={options.required}
        help={error || options.extra}
        validateStatus={error ? 'error' : undefined}
      >
        {options.lines ? <Input.TextArea {...props} rows={options.lines} /> : <Input {...props} />}
      </Form.Item>
    )
  }
  function submit() {
    if (locked || form.processing) return
    form.transform((values) => ({
      ...values,
      ...Object.fromEntries(optionalFields.map(([field]) => [field, values[field].trim() || null])),
      genres: splitValues(values.genres, /[,\n]/),
      platforms: splitValues(values.platforms, /[,\n]/),
      languages: splitValues(values.languages, /[,\n]/),
    }))
    if (project) form.patch(projectHref(project.id), { preserveScroll: true })
    else form.post(root + '/projects')
  }
  return (
    <>
      <Heading title={project ? 'Інформація про проєкт' : 'Створити проєкт'}>
        {project && <ProjectBadge status={project.status} />}
        {project && <ActionLink href={projectHref(project.id, 'media')}>Медіафайли</ActionLink>}
      </Heading>
      {locked && (
        <Alert
          showIcon
          type="info"
          message={
            project.status === 'pending'
              ? 'Для внесення змін відкличте заявку на модерацію.'
              : 'Щоб редагувати проєкт, спочатку зніміть його з публікації.'
          }
          action={<ActionLink href={projectHref(project.id, 'publication')}>Публікація</ActionLink>}
        />
      )}
      <Form layout="vertical" onFinish={submit} disabled={locked || form.processing}>
        <div className="dc-stack">
          <Card title="Основні відомості">
            <div className="dc-grid dc-two">
              {input('name', 'Назва', { required: true, maxLength: 120 })}
              {input('slug', 'Адреса у вітрині', {
                required: true,
                maxLength: 80,
                extra: 'Наприклад, my-project',
              })}
              <Form.Item label="Тип" htmlFor="project-kind" required>
                <Select
                  id="project-kind"
                  value={form.data.kind}
                  onChange={(value) => form.setData('kind', value)}
                  options={Object.entries(kindLabels).map(([value, label]) => ({ value, label }))}
                />
              </Form.Item>
              {input('studio', 'Студія або розробник', { required: true, maxLength: 120 })}
              {input('category', 'Категорія', { required: true, maxLength: 60 })}
              {input('summary', 'Короткий опис', { required: true, maxLength: 240 })}
            </div>
            {input('description', 'Повний опис', { required: true, lines: 5, maxLength: 12000 })}
          </Card>
          <Card title="Каталог і контакти">
            <div className="dc-grid dc-two">
              {lists.map(([key, label]) => input(key, label, { extra: 'Через кому' }))}
              {optionalFields.map(([key, label]) => input(key, label))}
            </div>
          </Card>
          {!project && (
            <Typography.Text type="secondary">
              Іконку, обкладинку та інші файли можна додати після створення чернетки.
            </Typography.Text>
          )}
          {!locked && (
            <div className="dc-actions">
              <Button type="primary" htmlType="submit" loading={form.processing}>
                {project ? 'Зберегти зміни' : 'Створити чернетку'}
              </Button>
              <ActionLink href={project ? projectHref(project.id) : root + '/projects'}>
                Скасувати
              </ActionLink>
            </div>
          )}
        </div>
      </Form>
    </>
  )
}

export function CreateProject() {
  const form = useForm({ name: '', kind: 'game' })
  return (
    <>
      <Heading title="Створити проєкт" />
      <Card>
        <Form
          layout="vertical"
          onFinish={() => form.post(root + '/projects')}
          disabled={form.processing}
        >
          <Form.Item
            label="Назва"
            htmlFor="draft-name"
            required
            help={form.errors.name}
            validateStatus={form.errors.name ? 'error' : undefined}
          >
            <Input
              id="draft-name"
              required
              maxLength={120}
              value={form.data.name}
              onChange={(event) => form.setData('name', event.target.value)}
            />
          </Form.Item>
          <Form.Item label="Тип" htmlFor="draft-kind" required>
            <Select
              id="draft-kind"
              value={form.data.kind}
              onChange={(value) => form.setData('kind', value)}
              options={Object.entries(kindLabels).map(([value, label]) => ({ value, label }))}
            />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={form.processing}>
            Створити чернетку
          </Button>
        </Form>
      </Card>
    </>
  )
}

function metadataReady({ metadata: { summary, description, studio, category } }: Project) {
  return [summary, description, studio, category].every((value) => value.trim())
}

export function ProjectSummary({ project }: { project: Project }) {
  return (
    <>
      <Heading title={project.name} subtitle={project.metadata.summary}>
        <ActionLink href={projectHref(project.id, 'store')}>Інформація</ActionLink>
        <ActionLink href={projectHref(project.id, 'media')}>Медіафайли</ActionLink>
        <ActionLink href={projectHref(project.id, 'publication')} type="primary">
          Публікація
        </ActionLink>
      </Heading>
      <Card title="Чекліст підготовки">
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          {(
            [
              ['Інформація про проєкт', 'store', metadataReady(project), 'Обов’язково'],
              [
                'Іконка й обкладинка',
                'media',
                !!(project.metadata.iconUrl && project.metadata.coverUrl),
                'За бажанням',
              ],
              [
                'Скриншоти й трейлер',
                'media',
                !!(project.metadata.screenshotUrls.length && project.metadata.trailerUrl),
                'За бажанням',
              ],
            ] as const
          ).map(([label, section, ready, requirement]) => (
            <div className="dc-section-title" key={label}>
              <ActionLink href={projectHref(project.id, section)}>{label}</ActionLink>
              <Tag color={ready ? 'success' : 'default'}>{ready ? 'Готово' : requirement}</Tag>
            </div>
          ))}
          <div className="dc-section-title">
            <ActionLink href={projectHref(project.id, 'publication')}>
              Модерація та публікація
            </ActionLink>
            <ProjectBadge status={project.status} />
          </div>
        </Space>
      </Card>
      <Card>
        <Descriptions
          column={{ xs: 1, md: 2 }}
          items={[
            { key: 'status', label: 'Статус', children: <ProjectBadge status={project.status} /> },
            { key: 'type', label: 'Тип', children: kindLabels[project.kind] },
            { key: 'studio', label: 'Розробник', children: project.metadata.studio },
            { key: 'category', label: 'Категорія', children: project.metadata.category },
            { key: 'updated', label: 'Оновлено', children: timestamp(project.updatedAt) },
          ]}
        />
        <Typography.Paragraph className="dc-preserve-lines">
          {project.metadata.description}
        </Typography.Paragraph>
      </Card>
    </>
  )
}

export function ProjectPublication({
  project,
  reviews,
  canRepublish,
}: {
  project: Project
  reviews: Review[]
  canRepublish: boolean
}) {
  const current = reviews[0]
  const action =
    project.status === 'published'
      ? 'unpublish'
      : project.status === 'pending'
        ? 'withdraw'
        : 'submit'
  const labels = {
    submit: canRepublish ? 'Опублікувати знову' : 'Надіслати на модерацію',
    withdraw: 'Відкликати заявку',
    unpublish: 'Зняти з публікації',
  }
  const details = {
    submit: canRepublish
      ? 'Схвалена версія знову з’явиться у вітрині.'
      : 'Модератор отримає поточні метадані. Під час перевірки редагування буде тимчасово заблоковано.',
    withdraw: 'Заявку буде закрито, після чого можна буде редагувати чернетку.',
    unpublish:
      'Проєкт зникне з вітрини. Його можна опублікувати знову, якщо схвалені дані залишаться тими самими.',
  }
  const form = useForm({ version: project.version, action })
  const [confirm, setConfirm] = useState(false)
  return (
    <>
      <Heading title="Публікація">
        <ProjectBadge status={project.status} />
      </Heading>
      <Card title="Дії з публікацією">
        <Space direction="vertical" size="middle">
          <Typography.Text>{details[action]}</Typography.Text>
          {action === 'submit' && !canRepublish && !metadataReady(project) && (
            <Alert
              type="warning"
              message="Спочатку заповніть інформацію про проєкт."
              action={<ActionLink href={projectHref(project.id, 'store')}>Заповнити</ActionLink>}
            />
          )}
          {current?.reason && (
            <Alert
              type="info"
              showIcon
              message="Останній коментар модератора"
              description={current.reason}
            />
          )}
          <Space wrap>
            <Button
              type={action === 'submit' ? 'primary' : 'default'}
              danger={action === 'unpublish'}
              loading={form.processing}
              disabled={action === 'submit' && !canRepublish && !metadataReady(project)}
              onClick={() => setConfirm(true)}
            >
              {labels[action]}
            </Button>
            {project.status === 'published' && (
              <ActionLink href={'/catalog/' + project.slug} icon={<ArrowUpRight size={16} />}>
                Відкрити у вітрині
              </ActionLink>
            )}
          </Space>
        </Space>
      </Card>
      <Card title="Історія модерації">
        <Table<Review>
          rowKey="id"
          dataSource={reviews}
          scroll={{ x: 620 }}
          locale={{ emptyText: 'Заявок ще немає' }}
          pagination={{ pageSize: 10, hideOnSinglePage: true }}
          columns={[
            { title: 'Надіслано', render: (_, review) => timestamp(review.createdAt) },
            { title: 'Рішення', render: (_, review) => <ProjectBadge status={review.status} /> },
            { title: 'Дата рішення', render: (_, review) => timestamp(review.decidedAt ?? '') },
            {
              title: 'Коментар',
              render: (_, review) => (
                <span className="dc-preserve-lines">{review.reason || '—'}</span>
              ),
            },
          ]}
        />
      </Card>
      {confirm && (
        <Confirm
          title={labels[action] + '?'}
          text={details[action]}
          close={() => setConfirm(false)}
          confirm={() => {
            setConfirm(false)
            form.post(projectHref(project.id, 'publication'), { preserveScroll: true })
          }}
        />
      )}
    </>
  )
}
