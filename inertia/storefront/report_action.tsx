import { Link } from '@adonisjs/inertia/react'
import { useForm, usePage } from '@inertiajs/react'
import { Ellipsis } from 'lucide-react'
import { useRef } from 'react'

export const reportReasons = {
  spam: 'Спам',
  harassment: 'Образи або переслідування',
  hate: 'Мова ворожнечі',
  scam: 'Шахрайство',
  privacy: 'Розголошення приватних даних',
  other: 'Інше',
}

export function ReportAction({ kind, id }: { kind: 'review' | 'message'; id: number }) {
  const { props } = usePage()
  const menu = useRef<HTMLDetailsElement>(null)
  const form = useForm({ reason: '' })

  return (
    <details className="sf-report-menu" ref={menu}>
      <summary aria-label={kind === 'review' ? 'Дії з відгуком' : 'Дії з повідомленням'}>
        <Ellipsis size={20} aria-hidden />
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
              {Object.entries(reportReasons).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          {form.errors.reason && <p role="alert">{form.errors.reason}</p>}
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
