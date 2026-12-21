'use client'

import dynamic from 'next/dynamic'
import { useEffect, useRef, useState } from 'react'
import type { CrystalQuality, CrystalTheme } from './CrystalScene'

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

/** El celular pidió ahorrar datos o tiene poca memoria: ahí se queda la imagen fija. */
function prefersLight(): boolean {
  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number }
  return Boolean(nav.connection?.saveData) || (typeof nav.deviceMemory === 'number' && nav.deviceMemory < 3)
}

/**
 * El cristal se mueve en computador y en celular. En computador, el 3D carga con calidad alta
 * cuando la página queda libre. En celulares y tablets, la imagen del cristal flota desde el inicio
 * y el 3D liviano carga al primer toque, para que la página abra rápido.
 * Se queda quieto con «movimiento reducido», sin WebGL o si el celular ahorra datos.
 * Con ?cristal=quieto se carga siempre y sin movimiento: así se sacan las imágenes fijas.
 */
export function HeroCrystal() {
  const box = useRef<HTMLDivElement>(null)
  const [enabled, setEnabled] = useState(false)
  const [still, setStill] = useState(false)
  const [quality, setQuality] = useState<CrystalQuality>('alta')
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
    let idleId: number | undefined
    let timerId: ReturnType<typeof setTimeout> | undefined
    let onFirstTouch: (() => void) | undefined
    const touchEvents = ['touchstart', 'pointerdown', 'keydown'] as const
    const startWhenIdle = (timeout: number) => {
      const start = () => setEnabled(true)
      if ('requestIdleCallback' in window) idleId = window.requestIdleCallback(start, { timeout })
      else timerId = setTimeout(start, 1200)
    }
    const cancel = () => {
      if (idleId !== undefined) window.cancelIdleCallback(idleId)
      if (timerId !== undefined) clearTimeout(timerId)
      if (onFirstTouch) touchEvents.forEach(type => window.removeEventListener(type, onFirstTouch!))
    }
    if (forced) {
      setStill(true)
      setEnabled(true)
    } else if (!calm && !prefersLight() && supportsWebGL()) {
      if (desktop) {
        startWhenIdle(2500)
      } else {
        // En celular, al primer toque: mientras tanto flota la imagen.
        setQuality('liviana')
        onFirstTouch = () => {
          touchEvents.forEach(type => window.removeEventListener(type, onFirstTouch!))
          startWhenIdle(1500)
        }
        touchEvents.forEach(type => window.addEventListener(type, onFirstTouch!, { passive: true }))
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
      {enabled ? <CrystalScene theme={theme} still={still} active={active} quality={quality} onReady={() => setReady(true)} /> : null}
    </div>
  )
}
