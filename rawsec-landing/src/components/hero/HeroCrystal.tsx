'use client'

import dynamic from 'next/dynamic'
import { useEffect, useRef, useState } from 'react'
import type { CrystalTheme } from './CrystalScene'

const CrystalScene = dynamic(() => import('./CrystalScene'), { ssr: false })

function supportsWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'))
  } catch {
    return false
  }
}

function currentTheme(): CrystalTheme {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
}

/**
 * El cristal 3D solo se carga en computador, con mouse, WebGL y sin «movimiento reducido».
 * En el resto se ve la imagen fija del mismo cristal, que también sirve de póster mientras carga.
 * Con ?cristal=quieto se carga siempre y sin movimiento: así se sacan las imágenes fijas.
 */
export function HeroCrystal() {
  const box = useRef<HTMLDivElement>(null)
  const [enabled, setEnabled] = useState(false)
  const [still, setStill] = useState(false)
  const [ready, setReady] = useState(false)
  const [active, setActive] = useState(true)
  const [theme, setTheme] = useState<CrystalTheme>('light')

  useEffect(() => {
    setTheme(currentTheme())
    const observer = new MutationObserver(() => setTheme(currentTheme()))
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })

    const forced = new URLSearchParams(window.location.search).get('cristal') === 'quieto'
    const desktop = window.matchMedia('(min-width: 900px) and (pointer: fine)').matches
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let cancel = () => {}
    if (forced) {
      setStill(true)
      setEnabled(true)
    } else if (desktop && !calm && supportsWebGL()) {
      const start = () => setEnabled(true)
      if ('requestIdleCallback' in window) {
        const id = window.requestIdleCallback(start, { timeout: 2500 })
        cancel = () => window.cancelIdleCallback(id)
      } else {
        const id = setTimeout(start, 1200)
        cancel = () => clearTimeout(id)
      }
    }
    return () => {
      observer.disconnect()
      cancel()
    }
  }, [])

  useEffect(() => {
    const node = box.current
    if (!node || !enabled) return
    const io = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting), { rootMargin: '100px' })
    io.observe(node)
    return () => io.disconnect()
  }, [enabled])

  return (
    <div ref={box} className="hero-crystal" data-ready={ready ? 'true' : 'false'}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="crystal-poster crystal-poster-light" src="/img/cristal-claro.webp" alt="" width={460} height={540} fetchPriority="high" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="crystal-poster crystal-poster-dark" src="/img/cristal-oscuro.webp" alt="" width={460} height={540} loading="lazy" />
      {enabled ? <CrystalScene theme={theme} still={still} active={active} onReady={() => setReady(true)} /> : null}
    </div>
  )
}
