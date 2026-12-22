'use client'

import { useEffect, useRef, useState } from 'react'
import { probe } from '@/components/three/probe'
import { loaderState } from '@/lib/loader-plan'
import { onPhase, reachedPhases, reachPhase } from '@/lib/stage-events'

/**
 * La pantalla de carga de la portada. Tapa la página mientras carga la letra y el 3D (la red
 * cósmica y los cristales) y se va cuando el 3D ya corre fluido, así la página no aparece a
 * tirones. Si el equipo no corre el 3D, se va apenas carga la letra. Nunca dura más de
 * 8 segundos: si el 3D tarda más, aparece después, detrás del contenido.
 *
 * Mientras está, la página de atrás no se mueve: LoaderLock la deja fija antes de que se pinte nada y
 * acá se suelta. Viene en el HTML, así se ve desde el primer momento. Sin JavaScript no se muestra
 * (layout.tsx), y si el JavaScript falla, se va sola a los 10 segundos y la página se suelta.
 */
/** Suelta el scroll de la página. */
const unlock = () => {
  delete document.documentElement.dataset.carga
}

export function Loader() {
  const [state, setState] = useState<'on' | 'out' | 'off'>('on')
  const [progress, setProgress] = useState(0.08)
  const box = useRef<HTMLDivElement>(null)

  /** Si hay un dedo puesto en la pantalla de carga, y si ya le toca salir de la página. */
  const touch = useRef({ held: false, leave: false })

  useEffect(() => {
    const element = box.current
    if (!element) return
    // Safari en iPhone deja arrastrar la página aunque esté fija: aquí el dedo no arrastra nada.
    const hold = (event: TouchEvent) => {
      touch.current.held = true
      if (event.type === 'touchmove' && event.cancelable) event.preventDefault()
    }
    // Si se sacara del todo con un dedo encima, el navegador no avisaría cuando se levanta y el
    // cristal se quedaría mirando ese punto: espera a que lo suelte.
    const release = (event: TouchEvent) => {
      if (event.touches.length) return
      touch.current.held = false
      if (touch.current.leave) setTimeout(() => setState('off'), 0)
    }
    element.addEventListener('touchstart', hold, { passive: true })
    element.addEventListener('touchmove', hold, { passive: false })
    element.addEventListener('touchend', release)
    element.addEventListener('touchcancel', release)
    return () => {
      element.removeEventListener('touchstart', hold)
      element.removeEventListener('touchmove', hold)
      element.removeEventListener('touchend', release)
      element.removeEventListener('touchcancel', release)
    }
  }, [])

  useEffect(() => {
    let alive = true
    let finished = false
    let timer: ReturnType<typeof setTimeout> | undefined
    let tick: ReturnType<typeof setInterval> | undefined
    let stop: (() => void) | undefined

    const check = () => {
      if (!alive || finished) return
      const now = performance.now()
      const phases = reachedPhases()
      const s = loaderState(now, phases)
      setProgress(s.progress)
      if (!s.done) return
      finished = true
      probe('page', 'loader', { hiddenAt: now, reason: s.reason, phases })
      stop?.()
      clearInterval(tick)
      // La barra alcanza a llenarse antes de que se vaya.
      timer = setTimeout(() => {
        if (!alive) return
        setState('out')
        unlock()
        timer = setTimeout(() => {
          if (!alive) return
          touch.current.leave = true
          if (!touch.current.held) setState('off')
        }, 500)
      }, 160)
    }

    if (document.fonts) document.fonts.ready.then(() => reachPhase('letra'), () => reachPhase('letra'))
    else reachPhase('letra')
    stop = onPhase(check)
    tick = setInterval(check, 120)
    check()
    return () => {
      alive = false
      stop?.()
      clearInterval(tick)
      clearTimeout(timer)
      unlock()
    }
  }, [])

  if (state === 'off') return null
  return (
    <div ref={box} className={`loader${state === 'out' ? ' is-out' : ''}`} aria-hidden="true">
      <div className="loader-lockup">
        <svg className="loader-mark" viewBox="0 0 120 150" width="52" height="65">
          <path className="loader-hex" pathLength={1} d="M60 6 L108 40 L108 110 L60 144 L12 110 L12 40 Z" fill="none" stroke="currentColor" strokeWidth="9" strokeLinejoin="miter" />
          <g fill="none" stroke="currentColor" strokeWidth="14" strokeLinecap="butt" strokeLinejoin="miter">
            <path className="loader-r1" pathLength={1} d="M46 50 L46 104" />
            <path className="loader-r2" pathLength={1} d="M46 50 L72 50 L80 58 L80 70 L72 78 L46 78" />
            <path className="loader-r3" pathLength={1} d="M58 78 L80 104" />
          </g>
        </svg>
        <span className="loader-divider" />
        <span className="loader-word">
          <span>RAW</span>
          <span className="logo-sec">SEC</span>
        </span>
      </div>
      <p className="loader-line">Tu web, a salvo</p>
      <span className="loader-bar">
        <span className="loader-fill" style={{ transform: `scaleX(${progress})` }} />
      </span>
    </div>
  )
}
