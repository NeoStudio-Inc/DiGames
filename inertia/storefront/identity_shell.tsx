import { Head } from '@inertiajs/react'
import { graphiteColors, graphiteStyle } from '~/components/graphite_theme'
import { Brand } from './ui'
import '../css/developers.css'
import '../css/storefront.css'
import '../css/account.css'
import type { ReactNode } from 'react'

export function IdentityShell({ title, children }: { title: string; children: ReactNode }) {
  const dark =
    typeof localStorage === 'undefined' || localStorage.getItem('digames-console-theme') !== 'light'
  return (
    <div
      className="dg-page sf-page sf-graphite sf-personal"
      data-theme={dark ? 'dark' : 'light'}
      style={graphiteStyle(graphiteColors(dark))}
      lang="uk"
    >
      <Head title={title + ' · DGames ID'} />
      <header className="dg-header">
        <div className="dg-wrap sf-personal-header">
          <Brand />
        </div>
      </header>
      <main className="dg-wrap sf-personal-main">
        <h1>{title}</h1>
        {children}
      </main>
    </div>
  )
}

export const scopeLabels: Record<string, string> = {
  'openid': 'Підтвердити вашу особу',
  'profile': 'Дізнатися ваше ім’я',
  'email': 'Отримати вашу електронну пошту',
  'license.read': 'Перевірити ліцензію на цей продукт',
  'offline_access': 'Зберігати підключення після завершення сеансу',
}
