import { router } from '@inertiajs/react'
import { Star } from 'lucide-react'
import { useState } from 'react'
import type { UserReview } from '~/console/project_types'
import { Link } from '@adonisjs/inertia/react'
import { ReportAction } from './report_action'
import '../css/account.css'

function Stars({ rating, max = 5, size = 14 }: { rating: number; max?: number; size?: number }) {
  return (
    <span className="sf-stars" aria-label={`${rating} з ${max}`}>
      {Array.from({ length: max }, (_, i) => (
        <Star
          key={i}
          size={size}
          fill={i < rating ? '#f59e0b' : 'none'}
          color={i < rating ? '#f59e0b' : 'currentColor'}
          aria-hidden
        />
      ))}
    </span>
  )
}

function StarsInput({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const [hover, setHover] = useState(0)
  return (
    <div className="sf-stars-input" role="group" aria-label="Оцінка від 1 до 5">
      {Array.from({ length: 5 }, (_, i) => {
        const v = i + 1
        const active = v <= (hover || value)
        return (
          <button
            key={v}
            type="button"
            data-active={active}
            aria-label={`${v} зірок`}
            onMouseEnter={() => setHover(v)}
            onMouseLeave={() => setHover(0)}
            onClick={() => onChange(v)}
          >
            <Star
              size={22}
              fill={active ? '#f59e0b' : 'none'}
              color={active ? '#f59e0b' : 'currentColor'}
            />
          </button>
        )
      })}
      {value > 0 && (
        <span style={{ fontSize: 13, marginLeft: 6, color: 'var(--dg-muted)' }}>{value} / 5</span>
      )}
    </div>
  )
}

function ReviewItem({
  review,
  isOwn,
  onEdit,
}: {
  review: UserReview
  isOwn: boolean
  onEdit?: () => void
}) {
  const date = new Intl.DateTimeFormat('uk-UA', { dateStyle: 'medium' }).format(
    new Date(review.createdAt)
  )
  return (
    <div className="sf-review-item">
      <div className="sf-review-item-top">
        {review.authorProfile ? (
          <Link className="sf-review-author" href={review.authorProfile}>
            {review.authorName || 'Гравець'}
          </Link>
        ) : (
          <span className="sf-review-author">{review.authorName || 'Анонім'}</span>
        )}
        <Stars rating={review.rating} />
        <span className="sf-review-date">{date}</span>
        {!isOwn && <ReportAction kind="review" id={review.id} />}
        {isOwn && onEdit && (
          <button
            type="button"
            onClick={onEdit}
            style={{
              fontSize: 12,
              color: 'var(--dg-blue)',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: 0,
            }}
          >
            Редагувати
          </button>
        )}
      </div>
      <p className="sf-review-body">{review.body}</p>
      {review.status === 'removed' && isOwn && <p>Відгук видалено модератором.</p>}
      {review.status === 'pending' && isOwn && (
        <p className="sf-review-pending">Відгук на перевірці модератором.</p>
      )}
      {review.reply && (
        <div className="sf-review-reply">
          <p className="sf-review-reply-label">Відповідь розробника</p>
          <p>{review.reply}</p>
        </div>
      )}
    </div>
  )
}

function ReviewForm({
  slug,
  initial,
  onDone,
}: {
  slug: string
  initial?: UserReview
  onDone?: () => void
}) {
  const [rating, setRating] = useState(initial?.rating ?? 0)
  const [body, setBody] = useState(initial?.body ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  function submit() {
    if (rating < 1) {
      setError('Оберіть оцінку від 1 до 5.')
      return
    }
    if (!body.trim()) {
      setError('Напишіть текст відгуку.')
      return
    }
    setError('')
    setBusy(true)
    const url = `/catalog/${slug}/reviews`
    const opts = {
      preserveScroll: true,
      onFinish: () => setBusy(false),
      onSuccess: () => {
        onDone?.()
      },
    }
    if (initial) {
      router.patch(url, { rating, body }, opts)
    } else {
      router.post(url, { rating, body }, opts)
    }
  }

  return (
    <div className="sf-review-form">
      <h3>{initial ? 'Редагувати відгук' : 'Залишити відгук'}</h3>
      <StarsInput value={rating} onChange={setRating} />
      <textarea
        className="sf-review-textarea"
        placeholder="Розкажіть про свій досвід з цим проєктом…"
        value={body}
        maxLength={2000}
        onChange={(e) => setBody(e.target.value)}
        rows={4}
      />
      {error && <p style={{ color: '#c0392b', fontSize: 13, marginBottom: 8 }}>{error}</p>}
      <div className="sf-review-actions">
        <button
          className="dg-button dg-primary"
          type="button"
          disabled={busy}
          onClick={submit}
          style={{ opacity: busy ? 0.6 : 1 }}
        >
          {busy ? 'Збереження…' : initial ? 'Зберегти' : 'Опублікувати відгук'}
        </button>
        {initial && onDone && (
          <button
            type="button"
            onClick={onDone}
            style={{
              fontSize: 13,
              color: 'var(--dg-muted)',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            Скасувати
          </button>
        )}
      </div>
    </div>
  )
}

export function ReviewsTab({
  slug,
  reviews,
  myReview,
  avgRating,
  totalReviews,
  loggedIn,
}: {
  slug: string
  reviews: UserReview[]
  myReview: UserReview | null
  avgRating: number | null
  totalReviews: number
  loggedIn: boolean
}) {
  const [editing, setEditing] = useState(false)

  const showForm = loggedIn && (!myReview || editing)
  const list =
    myReview && myReview.status !== 'approved'
      ? reviews
      : reviews.filter((r) => !myReview || r.id !== myReview.id)

  return (
    <div>
      <div className="sf-reviews-header">
        <h2>Відгуки</h2>
        {avgRating !== null && (
          <span className="sf-reviews-avg">
            <Stars rating={Math.round(avgRating)} size={15} />
            <strong>{avgRating.toFixed(1)}</strong>
            <span>({totalReviews})</span>
          </span>
        )}
        {totalReviews === 0 && (
          <span style={{ fontSize: 13, color: 'var(--dg-muted)' }}>Відгуків ще немає</span>
        )}
      </div>

      {!loggedIn && (
        <div className="sf-review-login-prompt">
          <p style={{ color: 'var(--dg-muted)' }}>Увійдіть, щоб залишити відгук.</p>
          <a className="dg-button dg-primary" href="/login">
            Увійти
          </a>
        </div>
      )}

      {myReview && !editing && (
        <ReviewItem review={myReview} isOwn onEdit={() => setEditing(true)} />
      )}

      {showForm && (
        <ReviewForm
          slug={slug}
          initial={editing ? (myReview ?? undefined) : undefined}
          onDone={editing ? () => setEditing(false) : undefined}
        />
      )}

      {list.length > 0 && (
        <div className="sf-review-list" style={{ marginTop: myReview || showForm ? 20 : 0 }}>
          {list.map((r) => (
            <ReviewItem key={r.id} review={r} isOwn={false} />
          ))}
        </div>
      )}

      {totalReviews === 0 && loggedIn && !myReview && (
        <p className="sf-review-empty">Будьте першим, хто залишить відгук!</p>
      )}
    </div>
  )
}
