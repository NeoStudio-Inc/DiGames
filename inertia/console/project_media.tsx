import { router } from '@inertiajs/react'
import { Alert, Button, Card, Image, Popconfirm, Progress, Tabs, Typography, Upload } from 'antd'
import { ExternalLink, ImageIcon, Trash2, Upload as UploadIcon, Video } from 'lucide-react'
import { useState } from 'react'
import { Heading } from './ui'
import { ActionLink } from './action_link'
import { projectHref } from './project_ui'
import type { Project, ProjectMetadata } from './project_types'

const images = [
  ['iconUrl', 'Іконка'],
  ['coverUrl', 'Обкладинка'],
  ['bannerUrl', 'Банер'],
] as const
type Field = (typeof images)[number][0] | 'screenshotUrls' | 'trailerUrl'

export function MediaPreview({
  url,
  label,
  video = false,
}: {
  url: string
  label: string
  video?: boolean
}) {
  const [failedUrl, setFailedUrl] = useState<string>()
  if (failedUrl === url) {
    return <Alert type="warning" showIcon message={label + ': файл недоступний'} />
  }
  if (!video)
    return (
      <Image
        className="dc-media-image"
        src={url}
        alt={label}
        loading="lazy"
        referrerPolicy={url.startsWith('/project-media/') ? 'same-origin' : 'no-referrer'}
        onError={() => setFailedUrl(url)}
        width="100%"
      />
    )
  if (url.startsWith('/project-media/')) {
    return (
      <video
        className="dc-media-video"
        src={url}
        aria-label={label}
        controls
        playsInline
        preload="metadata"
        onError={() => setFailedUrl(url)}
      />
    )
  }
  return (
    <Button href={url} target="_blank" rel="noreferrer" icon={<ExternalLink size={15} />}>
      Переглянути трейлер
    </Button>
  )
}

export function ReviewMedia({ metadata }: { metadata: ProjectMetadata }) {
  const items = [
    ...images.map(([field, label]) => ({ url: metadata[field], label })),
    ...metadata.screenshotUrls.map((url, index) => ({ url, label: 'Скриншот ' + (index + 1) })),
  ].filter((item) => item.url)
  if (!items.length && !metadata.trailerUrl) return null

  return (
    <Card title="Медіаматеріали заявки">
      {items.length > 0 && (
        <Image.PreviewGroup>
          <div className="dc-media-grid">
            {items.map(({ url, label }) => (
              <figure key={label} className="dc-media-tile">
                <MediaPreview url={url!} label={label} />
                <figcaption>{label}</figcaption>
              </figure>
            ))}
          </div>
        </Image.PreviewGroup>
      )}
      {metadata.trailerUrl && (
        <div className="dc-media-trailer">
          <MediaPreview url={metadata.trailerUrl} label="Трейлер" video />
        </div>
      )}
    </Card>
  )
}

export function ProjectMedia({ project }: { project: Project }) {
  const locked = project.status === 'pending'
  const [tab, setTab] = useState('images')
  const [busy, setBusy] = useState<Field>()
  const [progress, setProgress] = useState<number>()
  const [error, setError] = useState('')
  const endpoint = projectHref(project.id, 'media')
  const { metadata } = project

  function upload(field: Field, file: File) {
    if (locked || busy) return
    const limit = field === 'trailerUrl' ? 18 : 8
    if (file.size === 0 || file.size > limit * 1024 ** 2) {
      setError(`Розмір файлу має бути від 1 байта до ${limit} МБ.`)
      return
    }
    setError('')
    setBusy(field)
    setProgress(0)
    router.post(
      endpoint,
      { field, file, version: project.version },
      {
        forceFormData: true,
        preserveScroll: true,
        onProgress: (event) => setProgress(event?.percentage),
        onHttpException: () => {
          setError(
            'Сервер не прийняв файл. Спробуйте файл меншого розміру або повторіть завантаження.'
          )
          return false
        },
        onFinish: () => {
          setBusy(undefined)
          setProgress(undefined)
        },
      }
    )
  }

  function remove(field: Field, url: string) {
    if (locked || busy) return
    setError('')
    setBusy(field)
    router.delete(endpoint, {
      data: { field, url, version: project.version },
      preserveScroll: true,
      onFinish: () => setBusy(undefined),
    })
  }

  function picker(field: Field, text: string) {
    const accept =
      field === 'trailerUrl' ? 'video/mp4,video/webm' : 'image/jpeg,image/png,image/webp,image/gif'
    return (
      <Upload
        accept={accept}
        showUploadList={false}
        disabled={locked || !!busy}
        beforeUpload={(file) => {
          upload(field, file)
          return Upload.LIST_IGNORE
        }}
      >
        <Button
          disabled={locked || !!busy}
          loading={busy === field}
          icon={<UploadIcon size={16} />}
        >
          {text}
        </Button>
      </Upload>
    )
  }

  function removeButton(field: Field, url: string) {
    if (locked) return null
    return (
      <Popconfirm
        title="Прибрати файл із проєкту?"
        okText="Прибрати"
        cancelText="Залишити"
        onConfirm={() => remove(field, url)}
        disabled={!!busy}
      >
        <Button danger disabled={!!busy} aria-label="Прибрати файл" icon={<Trash2 size={16} />} />
      </Popconfirm>
    )
  }

  return (
    <>
      <Heading title="Медіафайли" subtitle="Іконка, обкладинка, банер, скриншоти та трейлер">
        <ActionLink href={projectHref(project.id, 'store')}>Інформація про проєкт</ActionLink>
      </Heading>
      {locked ? (
        <Alert
          type="info"
          showIcon
          message={
            project.publishedAt
              ? 'Оновлення перебуває на модерації. Опубліковані файли залишаються у вітрині. Щоб змінити медіафайли чернетки, відкличте заявку.'
              : 'Файли не можна змінювати під час модерації. Відкличте заявку, щоб редагувати медіа.'
          }
          action={<ActionLink href={projectHref(project.id, 'publication')}>Публікація</ActionLink>}
        />
      ) : (
        project.publishedAt && (
          <Alert
            type="info"
            showIcon
            message="Проєкт опубліковано у вітрині. Зміни медіафайлів стосуються лише чернетки без зняття з публікації."
            action={
              <ActionLink href={projectHref(project.id, 'publication')}>Публікація</ActionLink>
            }
          />
        )
      )}
      {error && <Alert type="error" showIcon message={error} />}
      {progress !== undefined && <Progress percent={progress} status="active" />}
      <Tabs
        activeKey={tab}
        onChange={setTab}
        items={[
          {
            key: 'images',
            label: 'Зображення',
            children: (
              <div className="dc-grid dc-three">
                {images.map(([field, label]) => {
                  const url = metadata[field]
                  return (
                    <Card key={field} title={label} classNames={{ body: 'dc-stack' }}>
                      {url ? (
                        <MediaPreview url={url} label={label} />
                      ) : (
                        <div className="dc-media-empty">
                          <ImageIcon size={26} />
                          <span>Файл ще не додано</span>
                        </div>
                      )}
                      <Typography.Text type="secondary">
                        JPG, PNG, WebP або GIF · до 8 МБ
                      </Typography.Text>
                      {!locked && (
                        <div className="dc-actions">
                          {picker(field, url ? 'Замінити файл' : 'Вибрати файл')}
                          {url && removeButton(field, url)}
                        </div>
                      )}
                    </Card>
                  )
                })}
              </div>
            ),
          },
          {
            key: 'screenshots',
            label: `Скриншоти (${metadata.screenshotUrls.length}/8)`,
            children: (
              <Card
                title="Скриншоти"
                classNames={{ body: 'dc-stack' }}
                extra={
                  !locked &&
                  metadata.screenshotUrls.length < 8 &&
                  picker('screenshotUrls', 'Додати скриншот')
                }
              >
                {metadata.screenshotUrls.length === 0 && (
                  <Typography.Text type="secondary">
                    Скриншотів ще немає. До 8 файлів, до 8 МБ кожен.
                  </Typography.Text>
                )}
                <Image.PreviewGroup>
                  <div className="dc-media-grid">
                    {metadata.screenshotUrls.map((url, index) => (
                      <figure key={url} className="dc-media-tile">
                        <MediaPreview url={url} label={`Скриншот ${index + 1}`} />
                        <figcaption className="dc-actions">
                          Скриншот {index + 1}
                          {removeButton('screenshotUrls', url)}
                        </figcaption>
                      </figure>
                    ))}
                  </div>
                </Image.PreviewGroup>
              </Card>
            ),
          },
          {
            key: 'trailer',
            label: 'Трейлер',
            children: (
              <Card title="Трейлер" classNames={{ body: 'dc-stack' }}>
                <div className="dc-media-trailer">
                  {metadata.trailerUrl ? (
                    <MediaPreview url={metadata.trailerUrl} label="Трейлер" video />
                  ) : (
                    <div className="dc-media-empty">
                      <Video size={26} />
                      <span>Відео ще не додано</span>
                    </div>
                  )}
                </div>
                <Typography.Text type="secondary">MP4 або WebM · до 18 МБ</Typography.Text>
                {!locked && (
                  <div className="dc-actions">
                    {picker(
                      'trailerUrl',
                      metadata.trailerUrl ? 'Замінити трейлер' : 'Вибрати відео'
                    )}
                    {metadata.trailerUrl && removeButton('trailerUrl', metadata.trailerUrl)}
                  </div>
                )}
              </Card>
            ),
          },
        ]}
      />
    </>
  )
}
