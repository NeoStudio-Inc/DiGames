import { Link } from '@adonisjs/inertia/react'
import MarketingLayout from '~/layouts/marketing'

export default function ServerError() {
  return (
    <div className="home">
      <article className="prose-card">
        <div className="pc-top">
          <span className="pc-status mono tag" style={{ color: '#c0392b' }}>
            <span className="dot" /> 500
          </span>
        </div>
        <div className="pc-lead">
          <span>Щось пішло не так.</span>
          <em>Сервер зіткнувся з несподіваною помилкою.</em>
        </div>
        <p className="pc-para">Спробуйте ще раз за мить. Якщо помилка повторюється — зверніться до підтримки.</p>
        <div className="pc-actions">
          <Link href="/" className="btn btn--primary btn--sm">
            На головну
          </Link>
        </div>
      </article>
    </div>
  )
}

ServerError.layout = [MarketingLayout]
