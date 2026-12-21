import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import './globals.css'
import { Analytics } from '@/components/Analytics'
import { Tilt } from '@/components/Tilt'
import { SITE } from '@/content/site'

const TITLE = 'RawSec · Tu web, a salvo y a tu nombre'
const DESCRIPTION = 'Recupero webs hackeadas en 24 horas y hago páginas web a medida, protegidas desde el primer día y a tu nombre, con 12 meses de garantía. La Serena y Santiago.'

// Figtree variable (300 a 900, licencia OFL), servida desde el sitio y precargada. Next arma una
// letra de reemplazo con las mismas medidas, así el texto no salta cuando termina de cargar.
const figtree = localFont({
  src: '../src/assets/fonts/figtree-latin-wght.woff2',
  weight: '300 900',
  style: 'normal',
  display: 'swap',
  variable: '--font-figtree',
  adjustFontFallback: 'Arial',
})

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
    <html lang="es-CL" data-theme="light" className={figtree.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        {/* Sin JavaScript no hay 3D que esperar: la pantalla de carga no se muestra. */}
        <noscript dangerouslySetInnerHTML={{ __html: '<style>.loader{display:none}</style>' }} />
      </head>
      <body>
        <a className="skip-link" href="#contenido">Saltar al contenido</a>
        {children}
        <Analytics />
        <Tilt />
      </body>
    </html>
  )
}
