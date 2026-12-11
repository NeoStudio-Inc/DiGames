import { useId, useState, type Key, type ReactNode } from 'react'
import {
  Alert,
  Avatar,
  Button,
  Card,
  Checkbox,
  Empty as AntEmpty,
  Flex,
  Input,
  Modal as AntModal,
  Select,
  Space,
  Table,
  Tag,
  Typography,
  Upload as AntUpload,
  type TableColumnsType,
} from 'antd'
import { Search, UploadCloud, X } from 'lucide-react'
import { labels, permissions, webhookEvents, type Field } from './definitions'
import { day, timestamp, hryvnia, type Row } from './model'

export function Heading({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle?: string
  children?: ReactNode
}) {
  return (
    <Flex className="dc-heading" justify="space-between" align="flex-start" gap={12} wrap>
      <div>
        <Typography.Title level={1} className="dc-page-title" style={{ marginBlock: 0 }}>
          {title}
        </Typography.Title>
        {subtitle && <Typography.Text type="secondary">{subtitle}</Typography.Text>}
      </div>
      {children && <Space wrap>{children}</Space>}
    </Flex>
  )
}

export function Badge({ children }: { children: string }) {
  const color = /Помилка|Відхилено|Заблоковано|Відкликано/.test(children)
    ? 'error'
    : /Очікує|модерації|Запрошено|Заплановано/.test(children)
      ? 'warning'
      : /Опубліковано|Активн|Видано|Оплачено|Підключено/.test(children)
        ? 'success'
        : 'default'
  return <Tag color={color}>{children}</Tag>
}

export function Empty({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children?: ReactNode
}) {
  return (
    <Card size="small">
      <AntEmpty
        image={AntEmpty.PRESENTED_IMAGE_SIMPLE}
        description={
          <>
            <Typography.Text strong>{title}</Typography.Text>
            {description && (
              <div>
                <Typography.Text type="secondary">{description}</Typography.Text>
              </div>
            )}
          </>
        }
      >
        {children}
      </AntEmpty>
    </Card>
  )
}

export function ErrorBox({ children }: { children: ReactNode }) {
  return <Alert type="error" showIcon message={children} />
}

export function Modal({
  title,
  close,
  children,
  wide = false,
}: {
  title: string
  close: () => void
  children: ReactNode
  wide?: boolean
}) {
  return (
    <AntModal
      open
      getContainer={false}
      title={title}
      onCancel={close}
      footer={null}
      width={wide ? 900 : 520}
      centered
      className={wide ? 'dc-wide-modal' : undefined}
      classNames={{ body: 'dc-modal-body' }}
    >
      {children}
    </AntModal>
  )
}

export function Confirm({
  title,
  text,
  phrase,
  close,
  confirm,
}: {
  title: string
  text: string
  phrase?: string
  close: () => void
  confirm: () => void
}) {
  const [value, setValue] = useState('')
  return (
    <AntModal
      open
      centered
      getContainer={false}
      title={title}
      onCancel={close}
      onOk={confirm}
      okText="Підтвердити"
      cancelText="Скасувати"
      okButtonProps={{ danger: true, disabled: !!phrase && value !== phrase }}
    >
      <Space direction="vertical" style={{ width: '100%' }}>
        <Typography.Paragraph>{text}</Typography.Paragraph>
        {phrase && (
          <label>
            Введіть «{phrase}»
            <Input value={value} onChange={(event) => setValue(event.target.value)} required />
          </label>
        )}
      </Space>
    </AntModal>
  )
}

export function Upload({
  label,
  value,
  change,
  multiple = false,
}: {
  label: string
  value: string[]
  change: (value: string[]) => void
  multiple?: boolean
}) {
  const [error, setError] = useState('')
  async function read(files: File[]) {
    const selected = files.slice(0, multiple ? Math.max(0, 5 - value.length) : 1)
    if (!selected.length) {
      setError('Можна зберегти до п’яти зображень.')
      return
    }
    if (
      selected.some(
        (file) =>
          !['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type) ||
          file.size > 300_000
      )
    ) {
      setError('Виберіть PNG, JPG, WebP або GIF до 300 КБ на файл.')
      return
    }
    try {
      const urls = await Promise.all(
        selected.map(
          (file) =>
            new Promise<string>((resolve, reject) => {
              const reader = new FileReader()
              reader.onload = () => resolve(String(reader.result))
              reader.onerror = reject
              reader.readAsDataURL(file)
            })
        )
      )
      setError('')
      change(multiple ? [...value, ...urls] : urls)
    } catch {
      setError('Не вдалося прочитати зображення.')
    }
  }
  return (
    <div className="dc-upload">
      <AntUpload.Dragger
        accept="image/png,image/jpeg,image/webp,image/gif"
        multiple={multiple}
        showUploadList={false}
        beforeUpload={(file, files) => {
          if (file.uid === files[0]?.uid) void read(files)
          return AntUpload.LIST_IGNORE
        }}
      >
        <p className="ant-upload-drag-icon">
          <UploadCloud size={24} />
        </p>
        <p className="ant-upload-text">{label}</p>
        <p className="ant-upload-hint">Оберіть файл або перетягніть сюди</p>
      </AntUpload.Dragger>
      {value.length > 0 && (
        <div className="dc-previews">
          {value.map((url, index) => (
            <div key={index}>
              <img src={url} alt={'Попередній перегляд ' + (index + 1)} />
              <Button
                type="text"
                size="small"
                className="dc-icon-action"
                htmlType="button"
                aria-label={'Видалити зображення ' + (index + 1)}
                onClick={() => change(value.filter((_, i) => i !== index))}
              >
                <X size={13} />
              </Button>
            </div>
          ))}
        </div>
      )}
      {error && <ErrorBox>{error}</ErrorBox>}
    </div>
  )
}

export function FormField({
  field,
  value,
  change,
  rows = 5,
}: {
  field: Field
  value: string
  change: (value: string) => void
  rows?: number
}) {
  const fieldId = useId()
  if (field.type === 'image')
    return (
      <Upload
        label={field.label}
        value={value ? [value] : []}
        change={(files) => change(files[0] ?? '')}
      />
    )
  const choices =
    field.type === 'events' ? webhookEvents : field.type === 'permissions' ? permissions : null
  if (choices)
    return (
      <fieldset className="dc-choice-list">
        <legend>{field.label}</legend>
        {choices.map((choice) => (
          <label key={choice}>
            <Checkbox
              checked={value.split(', ').includes(choice)}
              onChange={(event) => {
                const items = value.split(', ').filter(Boolean)
                change(
                  (event.target.checked
                    ? [...items, choice]
                    : items.filter((item) => item !== choice)
                  ).join(', ')
                )
              }}
            />
            {choice}
          </label>
        ))}
      </fieldset>
    )
  if (field.type === 'file')
    return (
      <label className="dc-field">
        {field.label}
        <input
          type="file"
          onChange={(event) => change(event.currentTarget.files?.[0]?.name ?? '')}
        />
        {value && <small>{value}</small>}
      </label>
    )
  const long = ['json', 'textarea', 'markdown'].includes(field.type ?? '')
  return (
    <div className="dc-field">
      {field.type === 'markdown' && (
        <div className="dc-actions dc-format">
          {[
            ['Заголовок', '\n## Заголовок\n'],
            ['Список', '\n- Пункт\n'],
            ['Посилання', '[назва](https://example.test)'],
            ['Зображення', '![опис](https://example.test/image.jpg)'],
            ['Цитата', '\n> Цитата\n'],
            ['Код', '\n' + '~~~' + '\nКод\n' + '~~~' + '\n'],
          ].map(([label, snippet]) => (
            <Button
              htmlType="button"

              key={label}
              onClick={() => change(value + snippet)}
            >
              {label}
            </Button>
          ))}
        </div>
      )}
      <label htmlFor={fieldId}>
        {field.label}
        {field.options ? (
          <Select
            id={fieldId}
            aria-required={!field.optional}
            value={value || undefined}
            placeholder="Оберіть варіант"
            allowClear={!!field.optional}
            onChange={(next) => change(next || '')}
            options={field.options.map((option) => ({ label: option, value: option }))}
          />
        ) : long ? (
          <Input.TextArea
            id={fieldId}
            className={field.type === 'json' ? 'dc-code' : undefined}
            required={!field.optional}
            rows={rows}
            value={value}
            onChange={(event) => change(event.target.value)}
          />
        ) : (
          <Input
            id={fieldId}
            required={!field.optional}
            type={field.type === 'coupon' ? 'text' : field.type || 'text'}
            min={field.type === 'number' ? 0 : undefined}
            step={field.key === 'price' ? '.01' : undefined}
            value={value}
            onChange={(event) => change(event.target.value)}
          />
        )}
      </label>
      {field.options && !field.optional && (
        <input
          className="dc-required-choice"
          required
          tabIndex={-1}
          value={value}
          onChange={() => {}}
          aria-hidden="true"
          onInvalid={() => document.getElementById(fieldId)?.focus()}
        />
      )}
      {field.type === 'coupon' && (
        <Button
          htmlType="button"
          onClick={() => change('DG-' + crypto.randomUUID().slice(0, 8).toUpperCase())}
        >
          Згенерувати код
        </Button>
      )}
    </div>
  )
}

export function DataTable({
  rows,
  columns,
  inspect,
  bulk,
  empty = 'Записів поки немає',
}: {
  rows: Row[]
  columns: readonly string[]
  inspect?: (row: Row) => void
  bulk?: (ids: string[]) => void
  empty?: string
}) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<Key[]>([])
  const filters = Array.from(new Set(rows.map((row) => row.status || row.payment).filter(Boolean)))
  const visible = rows.filter(
    (row) =>
      (!filter || (row.status || row.payment) === filter) &&
      columns.some((key) =>
        String(row[key] || '')
          .toLocaleLowerCase('uk')
          .includes(query.trim().toLocaleLowerCase('uk'))
      )
  )
  const picked = selected.filter((id) => rows.some((row) => row.id === id)).map(String)
  const widths: Record<string, number> = {
    name: 240,
    created: 176,
    updated: 152,
    email: 214,
    id: 150,
    plan: 134,
    users: 120,
    products: 108,
    product: 184,
    platform: 126,
    status: 144,
    provider: 156,
    delivery: 160,
    payment: 128,
    path: 220,
    url: 220,
  }
  const columnWidth = (key: string) => widths[key] ?? 118
  const tableColumns: TableColumnsType<Row> = columns.map((key) => ({
    title: labels[key] ?? key,
    dataIndex: key,
    key,
    defaultSortOrder: key === 'created' ? 'descend' : undefined,
    sorter: (a, b) =>
      String(a[key] ?? '').localeCompare(String(b[key] ?? ''), 'uk', { numeric: true }),
    width: columnWidth(key),
    render: (value: string, row) => {
      if (!value) return '—'
      if (key === 'name' && row.image)
        return (
          <span className="dc-table-name">
            <Avatar src={row.image} size="small" shape="square" />
            <span>{value}</span>
          </span>
        )
      if (['status', 'payment', 'delivery', 'environment'].includes(key))
        return <Badge>{value}</Badge>
      if (['price', 'amount'].includes(key) && Number.isFinite(Number(value)))
        return hryvnia(Number(value))
      if (key === 'created' || key === 'date') return timestamp(value)
      if (key === 'updated') return day(value)
      if (['start', 'end', 'expires', 'next'].includes(key) && !Number.isNaN(Date.parse(value)))
        return day(value)
      return <span className="dc-table-value">{value}</span>
    },
  }))
  if (inspect)
    tableColumns.push({
      title: 'Дії',
      key: 'actions',
      width: 98,
      render: (_, row) => (
        <Button type="link" size="small" onClick={() => inspect(row)}>
          Відкрити
        </Button>
      ),
    })
  return (
    <Card size="small" className="dc-ant-table">
      <Flex align="center" justify="space-between" gap={8} wrap className="dc-table-controls">
        <Input
          allowClear
          prefix={<Search size={16} />}
          aria-label="Пошук у таблиці"
          placeholder="Пошук у таблиці…"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setPage(1)
          }}
        />
        <Space wrap>
          {filters.length > 0 && (
            <Select
              aria-label="Фільтр за статусом"
              value={filter}
              onChange={(value) => {
                setFilter(value)
                setPage(1)
              }}
              options={[
                { label: 'Усі статуси', value: '' },
                ...filters.map((value) => ({ label: value, value })),
              ]}
            />
          )}
          {bulk && picked.length > 0 && (
            <Button
              danger
              onClick={() => {
                bulk(picked)
                setSelected([])
              }}
            >
              Видалити вибрані ({picked.length})
            </Button>
          )}
        </Space>
      </Flex>
      <Table<Row>
        size="middle"
        rowKey="id"
        dataSource={visible}
        columns={tableColumns}
        tableLayout="auto"
        scroll={{
          x: columns.reduce(
            (total, key) => total + columnWidth(key),
            (inspect ? 98 : 0) + (bulk ? 40 : 0)
          ),
        }}
        locale={{
          emptyText: (
            <AntEmpty
              image={AntEmpty.PRESENTED_IMAGE_SIMPLE}
              description={rows.length ? 'За цим запитом нічого не знайдено' : empty}
            />
          ),
        }}
        rowSelection={
          bulk
            ? { selectedRowKeys: picked, preserveSelectedRowKeys: true, onChange: setSelected }
            : undefined
        }
        pagination={{
          current: Math.min(page, Math.max(1, Math.ceil(visible.length / 7))),
          pageSize: 7,
          hideOnSinglePage: true,
          showSizeChanger: false,
          showTotal: (total) => 'Записів: ' + total,
        }}
        onChange={({ current }) => setPage(current || 1)}
      />
    </Card>
  )
}

export async function copyValue(value: string, message: (value: string) => void) {
  try {
    await navigator.clipboard.writeText(value)
    message('Скопійовано')
  } catch {
    message('Не вдалося скопіювати. Виділіть значення вручну.')
  }
}
