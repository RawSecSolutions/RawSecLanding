import type { Metadata, Viewport } from 'next'
import '@fontsource-variable/archivo/wdth.css'
import './globals.css'
import { Analytics } from '@/components/Analytics'
import { SITE } from '@/content/site'

const TITLE = 'RawSec · Páginas web y sistemas a tu nombre, sin rehenes'
const DESCRIPTION = 'Páginas web y sistemas con el dominio a tu nombre, fecha por escrito y 12 meses de garantía. Te vas cuando quieras. Rescate de webs hackeadas: en línea en 24 horas. La Serena y Santiago.'

// Fija el tema antes de pintar para que no parpadee. Por defecto, claro.
const THEME_SCRIPT = `(function(){var t='light';try{if(localStorage.getItem('rawsec-theme')==='dark')t='dark'}catch(e){}document.documentElement.dataset.theme=t})()`

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: TITLE, template: '%s · RawSec' },
  description: DESCRIPTION,
  applicationName: 'RawSec',
  authors: [{ name: SITE.person }],
  openGraph: {
    type: 'website',
    locale: 'es_CL',
    siteName: 'RawSec',
    title: TITLE,
    description: DESCRIPTION,
  },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION },
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  manifest: '/site.webmanifest',
  formatDetection: { telephone: false },
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#EEF2EF' },
    { media: '(prefers-color-scheme: dark)', color: '#07110D' },
  ],
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-CL" data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <a className="skip-link" href="#contenido">Saltar al contenido</a>
        {children}
        <Analytics />
      </body>
    </html>
  )
}
