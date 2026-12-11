import { Link } from '@inertiajs/react'
import { Avatar, ConfigProvider } from 'antd'
import ukUA from 'antd/locale/uk_UA'
import { ArrowLeft, Layers3 } from 'lucide-react'
import type { ReactNode } from 'react'
import { graphiteColors, graphiteStyle, graphiteTheme } from '~/components/graphite_theme'
import '../css/auth_graphite.css'

const colors = graphiteColors(true)
const theme = graphiteTheme(true, colors)

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <ConfigProvider locale={ukUA} theme={theme}>
      <div className="dg-auth" lang="uk" style={graphiteStyle(colors)}>
        <header className="dg-auth-header">
          <Link href="/" className="dg-auth-brand">
            <Avatar size={32} shape="square" icon={<Layers3 size={18} />} />
            Дігеймс
          </Link>
          <Link href="/" className="dg-auth-home">
            <ArrowLeft size={16} /> На головну
          </Link>
        </header>
        <main className="dg-auth-main">{children}</main>
      </div>
    </ConfigProvider>
  )
}
