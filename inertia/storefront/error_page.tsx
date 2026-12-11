import { Link } from '@adonisjs/inertia/react'
import { Head } from '@inertiajs/react'
import { CircleAlert } from 'lucide-react'
import { useState } from 'react'
import { graphiteColors, graphiteStyle } from '~/components/graphite_theme'
import { Brand } from './ui'
import '../css/developers.css'
import '../css/storefront.css'
import '../css/account.css'

export function StorefrontError({
  status,
  title,
  description,
}: {
  status: number
  title: string
  description: string
}) {
  const [dark] = useState(() => {
    try {
      return localStorage.getItem('digames-console-theme') !== 'light'
    } catch {
      return true
    }
  })
  return (
    <div
      className="dg-page sf-page sf-graphite sf-personal"
      data-theme={dark ? 'dark' : 'light'}
      style={graphiteStyle(graphiteColors(dark))}
      lang="uk"
    >
      <Head title={title + ' · Дігеймс'} />
      <header className="dg-header">
        <div className="dg-wrap sf-personal-header">
          <Brand />
        </div>
      </header>
      <main className="dg-wrap sf-personal-main">
        <article className="sf-personal-panel sf-personal-form sf-error-panel">
          <p>
            <CircleAlert size={17} aria-hidden /> {status}
          </p>
          <h1>{title}</h1>
          <p>{description}</p>
          <div className="sf-quick">
            <Link href="/" className="dg-button">
              На головну
            </Link>
            <Link href="/catalog" className="dg-button">
              До каталогу
            </Link>
          </div>
        </article>
      </main>
    </div>
  )
}
