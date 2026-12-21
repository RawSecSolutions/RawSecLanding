import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'
import { HERO } from '@/content/site'

export const alt = `RawSec: ${HERO.title}`
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

// Colores del manual de marca: niebla, pino, esmeralda y liquen.
const NIEBLA = '#EEF2EF'
const PINO = '#0E1F17'
const ESMERALDA = '#0A6A4B'
const LIQUEN = '#4B5B53'

export default async function OpengraphImage() {
  const [crystal, wide, regular] = await Promise.all([
    readFile(join(process.cwd(), 'public/img/cristal-og.png')),
    // Archivo ancha 800 y Archivo 400, sacadas de la fuente variable (licencia OFL).
    readFile(join(process.cwd(), 'src/assets/fonts/archivo-ancha-800.ttf')),
    readFile(join(process.cwd(), 'src/assets/fonts/archivo-400.ttf')),
  ])
  const crystalSrc = `data:image/png;base64,${crystal.toString('base64')}`

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: NIEBLA, color: PINO, padding: '64px 56px 64px 80px', fontFamily: 'Archivo' }}>
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: 700 }}>
          <div style={{ display: 'flex', fontFamily: 'Archivo Ancha', fontSize: 38 }}>
            <span>RAW</span>
            <span style={{ color: ESMERALDA }}>SEC</span>
          </div>
          <div style={{ display: 'flex', fontFamily: 'Archivo Ancha', fontSize: 56, lineHeight: 1.06, letterSpacing: -0.5 }}>{HERO.title.replace(' sin ', ' sin\u00a0')}</div>
          <div style={{ display: 'flex', fontSize: 25, color: LIQUEN }}>Dominio con tu RUT, fecha por escrito y 12 meses de garantía</div>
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
        { name: 'Archivo Ancha', data: wide, weight: 800, style: 'normal' },
        { name: 'Archivo', data: regular, weight: 400, style: 'normal' },
      ],
    },
  )
}
