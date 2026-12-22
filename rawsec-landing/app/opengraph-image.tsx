import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'
import { HERO } from '@/content/site'

// Se arma una vez al compilar. Cloudflare lo necesita: ahí la página son solo archivos.
export const dynamic = 'force-static'

export const alt = `RawSec: ${HERO.title}`
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

// Colores del manual de marca: niebla, pino, esmeralda y liquen.
const NIEBLA = '#EEF2EF'
const PINO = '#0E1F17'
const ESMERALDA = '#0A6A4B'
const LIQUEN = '#4B5B53'

export default async function OpengraphImage() {
  const [crystal, heavy, regular] = await Promise.all([
    readFile(join(process.cwd(), 'public/img/cristal-og.png')),
    // Figtree 800 y 400, sacadas de la fuente variable (licencia OFL).
    readFile(join(process.cwd(), 'src/assets/fonts/figtree-800.ttf')),
    readFile(join(process.cwd(), 'src/assets/fonts/figtree-400.ttf')),
  ])
  const crystalSrc = `data:image/png;base64,${crystal.toString('base64')}`

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: NIEBLA, color: PINO, padding: '64px 56px 64px 80px', fontFamily: 'Figtree' }}>
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: 700 }}>
          <div style={{ display: 'flex', fontFamily: 'Figtree', fontWeight: 800, fontSize: 40, letterSpacing: 0.4 }}>
            <span>RAW</span>
            <span style={{ color: ESMERALDA }}>SEC</span>
          </div>
          <div style={{ display: 'flex', maxWidth: 530, fontFamily: 'Figtree', fontWeight: 800, fontSize: 76, lineHeight: 1.02, letterSpacing: -2 }}>{HERO.title}</div>
          <div style={{ display: 'flex', maxWidth: 500, fontSize: 25, color: LIQUEN }}>Recupero webs hackeadas en 24 horas y hago páginas a medida</div>
        </div>
        <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={crystalSrc} width={400} height={470} alt="" />
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: 'Figtree', data: heavy, weight: 800, style: 'normal' },
        { name: 'Figtree', data: regular, weight: 400, style: 'normal' },
      ],
    },
  )
}
