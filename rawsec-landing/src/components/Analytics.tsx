'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { track } from '@/lib/track'

const GA_ID = process.env.NEXT_PUBLIC_GA_ID ?? ''
const CONSENT_KEY = 'rawsec-consentimiento'

function loadGoogleTag(id: string) {
  if (document.getElementById('gtag-src')) return
  const script = document.createElement('script')
  script.id = 'gtag-src'
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`
  document.head.appendChild(script)
  const w = window as unknown as { dataLayer: unknown[]; gtag: (...args: unknown[]) => void }
  w.dataLayer = w.dataLayer || []
  w.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    w.dataLayer.push(arguments)
  }
  w.gtag('js', new Date())
  w.gtag('config', id)
}

/**
 * Medición opcional: solo funciona si existe la variable NEXT_PUBLIC_GA_ID
 * y la persona acepta el aviso. Los clics en elementos con data-track se
 * registran como eventos.
 */
export function Analytics() {
  const [consent, setConsent] = useState<'si' | 'no' | null>(null)

  useEffect(() => {
    if (!GA_ID) return
    let saved: string | null = null
    try { saved = localStorage.getItem(CONSENT_KEY) } catch { saved = null }
    if (saved === 'si' || saved === 'no') setConsent(saved)
  }, [])

  useEffect(() => {
    if (!GA_ID || consent !== 'si') return
    loadGoogleTag(GA_ID)
    function onClick(event: MouseEvent) {
      const target = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-track]')
      if (target?.dataset.track) track(target.dataset.track)
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [consent])

  function choose(value: 'si' | 'no') {
    try { localStorage.setItem(CONSENT_KEY, value) } catch { /* sin almacenamiento */ }
    setConsent(value)
  }

  if (!GA_ID || consent !== null) return null
  return (
    <div className="consent" role="dialog" aria-label="Aviso de medición">
      <p>Uso Google Analytics para saber qué partes de la página sirven. <Link href="/privacidad">Más información</Link></p>
      <div className="consent-actions">
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => choose('no')}>No, gracias</button>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => choose('si')}>Aceptar</button>
      </div>
    </div>
  )
}
