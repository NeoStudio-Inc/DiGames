import { Link } from '@adonisjs/inertia/react'
import MarketingLayout from '~/layouts/marketing'

export default function NotFound() {
  return (
    <div className="home">
      <article className="prose-card">
        <div className="pc-top">
          <span className="pc-status mono tag" style={{ color: 'var(--subtle)' }}>
            <span className="dot" /> 404
          </span>
        </div>
        <div className="pc-lead">
          <span>Сторінку не знайдено.</span>
          <em>Схоже, такої адреси не існує.</em>
        </div>
        <p className="pc-para">Перевірте адресу або поверніться на головну.</p>
        <div className="pc-actions">
          <Link href="/" className="btn btn--primary btn--sm">
            На головну
          </Link>
        </div>
      </article>
    </div>
  )
}

NotFound.layout = [MarketingLayout]
