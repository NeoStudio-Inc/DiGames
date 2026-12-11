import { Link } from '@adonisjs/inertia/react'
import { useForm, usePage } from '@inertiajs/react'
import { Ellipsis, Flag } from 'lucide-react'
import { useRef } from 'react'

export const reportReasons = {
  spam: 'Спам',
  harassment: 'Образи або переслідування',
  hate: 'Мова ворожнечі',
  scam: 'Шахрайство',
  privacy: 'Розголошення приватних даних',
  other: 'Інше',
}
export const projectReportReasons = {
  malware: 'Підозра на шкідливий файл',
  broken_download: 'Завантаження або запуск не працює',
  misleading: 'Оманливий опис',
  inappropriate: 'Неприйнятний вміст',
  other: 'Інше',
}

export function ReportAction({ kind, id }: { kind: 'review' | 'message' | 'project'; id: number }) {
  const { props } = usePage()
  const menu = useRef<HTMLDetailsElement>(null)
  const form = useForm({ reason: '', description: '' })
  const options = kind === 'project' ? projectReportReasons : reportReasons
  const label = {
    project: 'Поскаржитися на проєкт',
    review: 'Дії з відгуком',
    message: 'Дії з повідомленням',
  }[kind]

  return (
    <details className="sf-report-menu" ref={menu}>
      <summary aria-label={label}>
        {kind === 'project' ? (
          <span className="sf-project-report-label">
            <Flag size={15} aria-hidden /> Поскаржитися
          </span>
        ) : (
          <Ellipsis size={20} aria-hidden />
        )}
      </summary>
      {props.user ? (
        <form
          onSubmit={(event) => {
            event.preventDefault()
            form.post(`/reports/${kind}/${id}`, {
              preserveScroll: true,
              onSuccess: () => {
                if (menu.current) menu.current.open = false
                form.reset()
              },
            })
          }}
        >
          <label>
            Причина скарги
            <select
              required
              value={form.data.reason}
              onChange={(event) => form.setData('reason', event.target.value)}
            >
              <option value="">Оберіть причину</option>
              {Object.entries(options).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          {kind === 'project' && (
            <label>
              Опишіть проблему
              <textarea
                required
                rows={3}
                maxLength={2000}
                value={form.data.description}
                onChange={(event) => form.setData('description', event.target.value)}
              />
            </label>
          )}
          {form.errors.reason && <p role="alert">{form.errors.reason}</p>}
          {form.errors.description && <p role="alert">{form.errors.description}</p>}
          <button className="dg-button dg-primary" disabled={form.processing}>
            Поскаржитися
          </button>
        </form>
      ) : (
        <Link href="/login">Увійти, щоб поскаржитися</Link>
      )}
    </details>
  )
}
