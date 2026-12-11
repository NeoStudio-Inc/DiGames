import { Link } from '@adonisjs/inertia/react'
import { router, useForm } from '@inertiajs/react'
import {
  Alert,
  Avatar,
  Button,
  Card,
  Checkbox,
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
import { root, timestamp } from './model'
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

export function ProjectStatusBadges({
  project,
}: {
  project: Pick<Project, 'status' | 'publishedAt'>
}) {
  if (project.publishedAt && project.status !== 'published') {
    return (
      <Space size={4} wrap>
        <ProjectBadge status="published" />
        <ProjectBadge status={project.status} />
      </Space>
    )
  }
  return <ProjectBadge status={project.status} />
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
      (!status || project.status === status || (status === 'published' && !!project.publishedAt)) &&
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
            ['Опубліковано', projects.filter((project) => !!project.publishedAt).length],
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
              {
                title: 'Статус',
                render: (_, project) => <ProjectStatusBadges project={project} />,
              },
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
  ['supportEmail', 'Електронна пошта підтримки'],
  ['website', 'Сайт проєкту'],
] as const

function selectOptions(options: string[], current: string) {
  const choices = options.map((value) => ({ value, label: value }))
  if (current && !options.includes(current)) {
    choices.unshift({ value: current, label: current + ' (попереднє значення)' })
  }
  return choices
}

function CatalogChecks({
  label,
  options,
  value,
  onChange,
  error,
  max,
}: {
  label: string
  options: string[]
  value: string[]
  onChange: (value: string[]) => void
  error?: string
  max?: number
}) {
  const [search, setSearch] = useState('')
  const query = search.trim().toLocaleLowerCase('uk')
  const choices = [...value.filter((item) => !options.includes(item)), ...options].filter((item) =>
    item.toLocaleLowerCase('uk').includes(query)
  )

  return (
    <div className="dc-catalog-checks" role="group" aria-label={label}>
      <Form.Item
        label={label}
        help={error}
        validateStatus={error ? 'error' : undefined}
        extra={max ? `Вибрано: ${value.length} з ${max}` : `Вибрано: ${value.length}`}
      >
        <Input
          allowClear
          type="search"
          aria-label={`Пошук у списку «${label}»`}
          placeholder="Знайти у списку"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <div className="dc-catalog-options">
          {choices.map((item) => {
            const checked = value.includes(item)
            return (
              <Checkbox
                key={item}
                checked={checked}
                disabled={!checked && max !== undefined && value.length >= max ? true : undefined}
                onChange={(event) =>
                  onChange(
                    event.target.checked
                      ? [...value, item]
                      : value.filter((entry) => entry !== item)
                  )
                }
              >
                {item}
                {!options.includes(item) && (
                  <Typography.Text type="secondary"> (попереднє)</Typography.Text>
                )}
              </Checkbox>
            )
          })}
          {!choices.length && <Typography.Text type="secondary">Збігів немає.</Typography.Text>}
        </div>
      </Form.Item>
    </div>
  )
}

export type ProjectCatalogOptions = {
  ageRatings: string[]
  languages: string[]
  maxGenres: number
  platforms: string[]
  kinds: Record<Project['kind'], { categories: string[]; genres: string[] }>
}

export function ProjectEditor({
  project,
  options: { ageRatings, languages, maxGenres, platforms, kinds },
}: {
  project: Project
  options: ProjectCatalogOptions
}) {
  const { metadata } = project
  const locked = project.status === 'pending'
  const form = useForm({
    name: project.name,
    slug: project.slug,
    kind: project.kind,
    version: project.version,
    summary: metadata.summary,
    description: metadata.description,
    studio: metadata.studio,
    category: metadata.category,
    genres: metadata.genres,
    platforms: metadata.platforms,
    languages: metadata.languages,
    ageRating: metadata.ageRating ?? '',
    supportEmail: metadata.supportEmail ?? '',
    website: metadata.website ?? '',
  })
  const catalog = kinds[form.data.kind]
  type Key = keyof typeof form.data
  const errorFor = (key: Key) =>
    Object.entries(form.errors).find(([field]) => field === key || field.startsWith(key + '.'))?.[1]
  const input = (
    key: 'name' | 'slug' | 'summary' | 'description' | 'studio' | 'supportEmail' | 'website',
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
      onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        form.setData(key, event.target.value),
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
      ageRating: values.ageRating || null,
      supportEmail: values.supportEmail.trim() || null,
      website: values.website.trim() || null,
    }))
    form.patch(projectHref(project.id), { preserveScroll: true })
  }
  return (
    <>
      <Heading title="Інформація про проєкт">
        <ProjectStatusBadges project={project} />
        <ActionLink href={projectHref(project.id, 'media')}>Медіафайли</ActionLink>
      </Heading>
      {locked ? (
        <Alert
          showIcon
          type="info"
          message={
            project.publishedAt
              ? 'Оновлення перебуває на модерації. Поточна версія залишається у вітрині. Щоб редагувати чернетку, відкличте заявку.'
              : 'Для внесення змін відкличте заявку на модерацію.'
          }
          action={<ActionLink href={projectHref(project.id, 'publication')}>Публікація</ActionLink>}
        />
      ) : (
        project.publishedAt && (
          <Alert
            showIcon
            type="info"
            message="Проєкт опубліковано у вітрині. Зміни зберігаються у чернетку без зняття з публікації й з’являться у вітрині після схвалення."
            action={
              <ActionLink href={projectHref(project.id, 'publication')}>Публікація</ActionLink>
            }
          />
        )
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
                  onChange={(kind: Project['kind']) => {
                    const next = kinds[kind]
                    form.setData((values) => ({
                      ...values,
                      kind,
                      category: next.categories.includes(values.category) ? values.category : '',
                      genres: values.genres.filter((value) => next.genres.includes(value)),
                    }))
                  }}
                  options={Object.entries(kindLabels).map(([value, label]) => ({ value, label }))}
                />
              </Form.Item>
              {input('studio', 'Студія або розробник', { required: true, maxLength: 120 })}
              {input('summary', 'Короткий опис', { required: true, maxLength: 240 })}
            </div>
            {input('description', 'Повний опис', { required: true, lines: 5, maxLength: 12000 })}
          </Card>
          <Card title="Класифікація у вітрині">
            <div className="dc-grid dc-two">
              <Form.Item
                label="Категорія"
                htmlFor="project-category"
                required
                help={errorFor('category')}
                validateStatus={errorFor('category') ? 'error' : undefined}
              >
                <Select
                  id="project-category"
                  showSearch
                  optionFilterProp="label"
                  placeholder="Оберіть категорію"
                  value={form.data.category || undefined}
                  options={selectOptions(catalog.categories, form.data.category)}
                  onChange={(value) => form.setData('category', value)}
                />
              </Form.Item>
              <Form.Item
                label="Віковий рейтинг"
                htmlFor="project-age-rating"
                help={errorFor('ageRating')}
                validateStatus={errorFor('ageRating') ? 'error' : undefined}
                extra="Вікова позначка у вітрині Дігеймс."
              >
                <Select
                  id="project-age-rating"
                  allowClear
                  placeholder="Оберіть вікову позначку"
                  value={form.data.ageRating || undefined}
                  options={selectOptions(ageRatings, form.data.ageRating)}
                  onChange={(value) => form.setData('ageRating', value ?? '')}
                />
              </Form.Item>
              <CatalogChecks
                key={form.data.kind}
                label={form.data.kind === 'game' ? 'Жанри' : 'Типи застосунків'}
                options={catalog.genres}
                value={form.data.genres}
                onChange={(value) => form.setData('genres', value)}
                error={errorFor('genres')}
                max={maxGenres}
              />
              <CatalogChecks
                label="Платформи"
                options={platforms}
                value={form.data.platforms}
                onChange={(value) => form.setData('platforms', value)}
                error={errorFor('platforms')}
              />
              <CatalogChecks
                label="Мови"
                options={languages}
                value={form.data.languages}
                onChange={(value) => form.setData('languages', value)}
                error={errorFor('languages')}
              />
            </div>
          </Card>
          <Card title="Контакти">
            <div className="dc-grid dc-two">
              {optionalFields.map(([key, label]) => input(key, label))}
            </div>
          </Card>
          {!locked && (
            <div className="dc-actions">
              <Button type="primary" htmlType="submit" loading={form.processing}>
                Зберегти зміни
              </Button>
              <ActionLink href={projectHref(project.id)}>Скасувати</ActionLink>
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
        {project.publishedSlug && (
          <ActionLink href={'/catalog/' + project.publishedSlug} icon={<ArrowUpRight size={16} />}>
            У вітрині
          </ActionLink>
        )}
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
            <ProjectStatusBadges project={project} />
          </div>
        </Space>
      </Card>
      <Card>
        <Descriptions
          column={{ xs: 1, md: 2 }}
          items={[
            {
              key: 'status',
              label: 'Статус',
              children: <ProjectStatusBadges project={project} />,
            },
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

type PublicationAction = 'submit' | 'withdraw' | 'unpublish' | 'discard'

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
  const isPublished = !!project.publishedAt
  const primaryAction: PublicationAction | null =
    project.status === 'pending' ? 'withdraw' : project.status === 'published' ? null : 'submit'
  const labels: Record<PublicationAction, string> = {
    submit: isPublished
      ? canRepublish
        ? 'Опублікувати оновлення'
        : 'Надіслати оновлення на модерацію'
      : canRepublish
        ? 'Опублікувати знову'
        : 'Надіслати на модерацію',
    withdraw: 'Відкликати заявку',
    unpublish: 'Зняти з публікації',
    discard: 'Скасувати зміни чернетки',
  }
  const details: Record<PublicationAction, string> = {
    submit: isPublished
      ? canRepublish
        ? 'Схвалена версія стане актуальною у вітрині.'
        : 'Модератор перевірить чернетку змін. Під час перевірки редагування чернетки буде заблоковано, але поточна опублікована версія залишиться у вітрині.'
      : canRepublish
        ? 'Схвалена версія знову з’явиться у вітрині.'
        : 'Модератор отримає поточні метадані. Під час перевірки редагування буде тимчасово заблоковано.',
    withdraw: isPublished
      ? 'Заявку на оновлення буде закрито, після чого можна редагувати чернетку. Поточна версія залишається у вітрині.'
      : 'Заявку буде закрито, після чого можна буде редагувати чернетку.',
    unpublish:
      'Проєкт зникне з вітрини. Його можна опублікувати знову, якщо схвалені дані залишаться тими самими.',
    discard:
      'Чернетку буде повернуто до поточної опублікованої версії. Усі незбережені правки у чернетці буде втрачено.',
  }
  const summaryText =
    project.status === 'published'
      ? 'Проєкт опубліковано у вітрині. Ви можете редагувати інформацію або медіафайли без зняття з публікації — усі зміни потраплятимуть у чернетку.'
      : primaryAction
        ? details[primaryAction]
        : ''
  const [confirmAction, setConfirmAction] = useState<PublicationAction | null>(null)
  const [busy, setBusy] = useState(false)
  const submitDisabled = primaryAction === 'submit' && !canRepublish && !metadataReady(project)

  return (
    <>
      <Heading title="Публікація">
        <ProjectStatusBadges project={project} />
      </Heading>
      <Card title="Дії з публікацією">
        <Space direction="vertical" size="middle">
          <Typography.Text>{summaryText}</Typography.Text>
          {primaryAction === 'submit' && !canRepublish && !metadataReady(project) && (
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
            {primaryAction && (
              <Button
                type={primaryAction === 'submit' ? 'primary' : 'default'}
                loading={busy}
                disabled={busy || submitDisabled}
                onClick={() => setConfirmAction(primaryAction)}
              >
                {labels[primaryAction]}
              </Button>
            )}
            {isPublished && project.status !== 'pending' && project.hasUnpublishedChanges && (
              <Button disabled={busy} onClick={() => setConfirmAction('discard')}>
                {labels.discard}
              </Button>
            )}
            {isPublished && project.publishedSlug && (
              <ActionLink
                href={'/catalog/' + project.publishedSlug}
                icon={<ArrowUpRight size={16} />}
              >
                Відкрити у вітрині
              </ActionLink>
            )}
            {isPublished && (
              <Button danger disabled={busy} onClick={() => setConfirmAction('unpublish')}>
                {labels.unpublish}
              </Button>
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
      {confirmAction && (
        <Confirm
          title={labels[confirmAction] + '?'}
          text={details[confirmAction]}
          close={() => setConfirmAction(null)}
          confirm={() => {
            const action = confirmAction
            setConfirmAction(null)
            router.post(
              projectHref(project.id, 'publication'),
              { version: project.version, action },
              {
                preserveScroll: true,
                onStart: () => setBusy(true),
                onFinish: () => setBusy(false),
              }
            )
          }}
        />
      )}
    </>
  )
}
