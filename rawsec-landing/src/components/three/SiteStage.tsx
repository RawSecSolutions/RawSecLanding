'use client'

import dynamic from 'next/dynamic'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { reachPhase } from '@/lib/stage-events'
import { check3D, readTheme, watchTheme, type StageTier, type ThemeName } from './capability'
import { measurePage, needsRebuild, planFor, WEB_Z, type PageMeasure } from './page-measure'
import { probe } from './probe'
import { frameHeight } from './tiles'
import type { WebLayout } from './cosmic-web'
import { useWebLayout } from './use-web-layout'

const Stage = dynamic(() => import('./Stage'), { ssr: false })

type Run = { tier: StageTier; still: boolean; stillBackground?: string }

/**
 * Si este equipo corre el 3D. Se pregunta apenas abre la página: mientras tanto la tapa la
 * pantalla de carga, así lo que tarde no se ve.
 */
function useStageRun(): Run | null {
  const [run, setRun] = useState<Run | null>(null)
  useEffect(() => {
    let alive = true
    check3D().then(capability => {
      if (!alive) return
      if (capability.ok) setRun({ tier: capability.tier, still: capability.still, stillBackground: capability.stillBackground })
      else reachPhase('sin-3d')
    })
    return () => {
      alive = false
    }
  }, [])
  return run
}

function useTheme(): ThemeName {
  const [theme, setTheme] = useState<ThemeName>('light')
  useEffect(() => {
    setTheme(readTheme())
    return watchTheme(setTheme)
  }, [])
  return theme
}

type Frame = { width: number; crystal: number; height: number; viewH: number }

/**
 * En pantallas táctiles, el alto del lienzo pegado a la página y el de la ventana para la perspectiva. Solo
 * cambia si cambia el ancho o el cristal: la barra del navegador que aparece o se va no lo toca.
 */
function useFrameSize(page: PageMeasure | null, touch: boolean): Frame | null {
  const last = useRef<Frame | null>(null)
  return useMemo(() => {
    if (!page || !touch) return null
    const crystal = Math.max(...[...document.querySelectorAll('[data-crystal]')].map(element => element.getBoundingClientRect().height))
    if (last.current?.width !== page.width || last.current.crystal !== crystal) {
      last.current = { width: page.width, crystal, height: frameHeight(crystal), viewH: window.innerHeight }
    }
    return last.current
  }, [page, touch])
}

const sameBands = (a: [number, number][], b: [number, number][]) => a.length === b.length && a.every((band, i) => band[0] === b[i][0] && band[1] === b[i][1])

/**
 * Mide la página cuando cargó la letra (antes los textos no tienen su tamaño final) y la vuelve a
 * medir si cambia de tamaño. La red se rearma solo si hace falta; las franjas se mueven siempre.
 */
function usePage(enabled: boolean): { built: PageMeasure | null; bands: [number, number][] } {
  const [built, setBuilt] = useState<PageMeasure | null>(null)
  const [bands, setBands] = useState<[number, number][]>([])
  useEffect(() => {
    if (!enabled) return
    let alive = true
    let timer: ReturnType<typeof setTimeout> | undefined
    let current: PageMeasure | null = null
    const update = () => {
      if (!alive) return
      const next = measurePage()
      setBands(previous => (sameBands(previous, next.bands) ? previous : next.bands))
      if (!current || needsRebuild(current, next)) {
        current = next
        setBuilt(next)
      }
    }
    const later = () => {
      clearTimeout(timer)
      timer = setTimeout(update, 350)
    }
    ;(document.fonts?.ready ?? Promise.resolve()).then(update, update)
    // Basta con el tamaño del cuerpo de la página. En el celular la ventana también cambia de alto
    // cada vez que se esconde la barra del navegador, y ahí no hay nada que volver a medir.
    const observer = new ResizeObserver(later)
    observer.observe(document.body)
    return () => {
      alive = false
      clearTimeout(timer)
      observer.disconnect()
    }
  }, [enabled])
  return { built, bands }
}

/**
 * Cuándo dibujar. El lienzo cubre toda la ventana, pero solo se dibuja si hay algo que mover: un
 * cristal a la vista, un hilo cortado, la carga, o el mouse, el dedo o el scroll en el último
 * segundo y medio. Si no, se duerme y queda la última imagen, sin gastar batería.
 */
function useWake(on: boolean, theme: ThemeName, layout: WebLayout | null, bands: [number, number][], cutting: React.MutableRefObject<boolean>, starting: React.MutableRefObject<boolean>): boolean {
  const [awake, setAwake] = useState(true)
  const awakeRef = useRef(true)
  const last = useRef(0)
  const wake = useCallback(() => {
    last.current = performance.now()
    if (!awakeRef.current) {
      awakeRef.current = true
      setAwake(true)
    }
  }, [])

  useEffect(() => {
    if (!on) return
    last.current = performance.now()
    const visible = new Set<Element>()
    const events = ['scroll', 'pointermove', 'pointerdown', 'touchstart', 'touchmove', 'resize', 'keydown'] as const
    for (const name of events) window.addEventListener(name, wake, { passive: true })
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target)
        else visible.delete(entry.target)
      }
      if (visible.size) wake()
    })
    for (const element of document.querySelectorAll('[data-crystal]')) observer.observe(element)
    const timer = setInterval(() => {
      if (!awakeRef.current || visible.size || cutting.current || starting.current) return
      if (performance.now() - last.current < 1500) return
      awakeRef.current = false
      setAwake(false)
    }, 400)
    probe('page', 'stage', { awake: () => awakeRef.current })
    return () => {
      for (const name of events) window.removeEventListener(name, wake)
      observer.disconnect()
      clearInterval(timer)
    }
  }, [on, wake, cutting, starting])

  // Un cambio de modo claro u oscuro, o de la página, se dibuja aunque esté quieto.
  useEffect(() => {
    wake()
  }, [theme, layout, bands, wake])

  return awake
}

/**
 * El 3D de toda la página: un solo lienzo fijo detrás de todo, con la grilla, la red cósmica
 * pegada a la página (se mueve con el scroll) y los dos cristales, cada uno sobre su lugar
 * (CrystalSpot). En pantallas táctiles el lienzo y el fondo van dentro de la página, no fijos (tiles.ts). Corre en computador y en celular; si el equipo no lo corre, quedan la página
 * normal y las imágenes fijas del cristal.
 */
export function SiteStage() {
  const run = useStageRun()
  const theme = useTheme()
  const { built, bands } = usePage(Boolean(run && !run.still))
  const touch = run?.tier === 'media'
  const plan = useMemo(() => (built && run && !run.still ? planFor(built, touch, WEB_Z) : null), [built, run, touch])
  const layout = useWebLayout(plan)
  const anchored = touch && !run?.still
  const frame = useFrameSize(built, anchored)
  const tilesRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  const viewH = frame?.viewH
  const anchor = useMemo(() => (viewH ? { tiles: tilesRef, frame: frameRef, viewH } : undefined), [viewH])
  const cutting = useRef(false)
  const starting = useRef(true)
  const awake = useWake(Boolean(run), theme, layout, bands, cutting, starting)
  const [drawn, setReady] = useState(false)
  const [lost, setLost] = useState(false)
  const ready = drawn && !lost
  const forced = useMemo(() => typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('cristal') === 'forzar', [])

  useEffect(() => {
    if (layout) reachPhase('red')
  }, [layout])

  useEffect(() => {
    if (!ready) return
    document.documentElement.dataset.stage = 'on'
    return () => {
      delete document.documentElement.dataset.stage
    }
  }, [ready])

  const onCode = useCallback(() => reachPhase('codigo'), [])
  const onReady = useCallback(() => {
    setReady(true)
    reachPhase('listo')
  }, [])
  const onSmooth = useCallback(() => {
    starting.current = false
    reachPhase('fluido')
  }, [])

  const stage = run ? (
    <Stage
      tier={run.tier}
      theme={theme}
      still={run.still}
      stillBackground={run.stillBackground}
      awake={awake}
      forced={forced}
      layout={layout}
      bands={bands}
      anchor={anchor}
      cutting={cutting}
      onCode={onCode}
      onReady={onReady}
      onSmooth={onSmooth}
      onLost={setLost}
    />
  ) : null

  return (
    <div className={`site-stage${anchored ? ' is-anchored' : ''}`} data-ready={ready ? 'true' : 'false'} aria-hidden="true">
      {anchored ? (
        <>
          {/* Las franjas alternas van aparte: si un pedazo todavía no está pintado, el color igual calza. */}
          {bands.map(([from, to]) => (
            <div key={from} className="stage-band" style={{ top: from, height: to - from }} />
          ))}
          <div className="stage-tiles" ref={tilesRef} />
          {/* El lienzo parte cuando ya se sabe cuánto mide. */}
          <div className="stage-frame" ref={frameRef} style={{ height: frame?.height }}>
            {frame ? stage : null}
          </div>
        </>
      ) : (
        stage
      )}
    </div>
  )
}
