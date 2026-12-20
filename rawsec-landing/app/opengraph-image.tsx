import { ImageResponse } from 'next/og'
import { HERO } from '@/content/site'

export const alt = `RawSec · ${HERO.title}`
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: '#06090C',
          color: '#EAF2F4',
          padding: '72px 80px',
        }}
      >
        <div style={{ display: 'flex', fontSize: 44, letterSpacing: -1 }}>
          <span>RAW</span>
          <span style={{ color: '#34D399' }}>SEC</span>
        </div>
        <div style={{ display: 'flex', fontSize: 66, lineHeight: 1.12, letterSpacing: -1.5 }}>
          {HERO.title.replace('12 meses', '12\u00a0meses')}
        </div>
        <div style={{ display: 'flex', fontSize: 30, color: '#8FA2AA' }}>
          Precio cerrado · A tu nombre · La Serena y Santiago
        </div>
      </div>
    ),
    { ...size },
  )
}
