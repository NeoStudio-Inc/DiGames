import { Link } from '@adonisjs/inertia/react'
import MarketingLayout from '~/layouts/marketing'

export default function Forbidden() {
  return (
    <div className="home">
      <article className="prose-card">
        <div className="pc-top">
          <span className="pc-status mono tag" style={{ color: 'var(--subtle)' }}>
            <span className="dot" /> 403
          </span>
        </div>
        <div className="pc-lead">
          <span>Доступ заборонено.</span>
          <em>У вас немає прав для перегляду цієї сторінки.</em>
        </div>
        <p className="pc-para">Якщо ви вважаєте, що це помилка — зверніться до адміністратора.</p>
        <div className="pc-actions">
          <Link href="/" className="btn btn--primary btn--sm">
            На головну
          </Link>
        </div>
      </article>
    </div>
  )
}

Forbidden.layout = [MarketingLayout]
