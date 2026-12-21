'use client'

import dynamic from 'next/dynamic'
import { useEffect, useRef, useState } from 'react'
import { check3D, readTheme, watchTheme, whenIdle, type StageTier, type ThemeName } from './capability'

const Stage = dynamic(() => import('./Stage'), { ssr: false })

type Run = { tier: StageTier; still: boolean; stillBackground?: string }

/**
 * Las imágenes fijas del cristal, con fondo transparente: se ven mientras carga el 3D o si el equipo
 * no lo corre. Cada una en dos tamaños; el navegador baja la que le sirve según la pantalla.
 */
export function CrystalPoster({ priority = false, sizes }: { priority?: boolean; sizes: string }) {
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className="crystal-poster crystal-poster-light"
        src="/img/cristal-claro.webp"
        srcSet="/img/cristal-claro-460.webp 460w, /img/cristal-claro.webp 920w"
        sizes={sizes}
        alt=""
        width={460}
        height={540}
        fetchPriority={priority ? 'high' : undefined}
        loading={priority ? undefined : 'lazy'}
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className="crystal-poster crystal-poster-dark"
        src="/img/cristal-oscuro.webp"
        srcSet="/img/cristal-oscuro-460.webp 460w, /img/cristal-oscuro.webp 920w"
        sizes={sizes}
        alt=""
        width={460}
        height={540}
        loading="lazy"
      />
    </>
  )
}

/** Avisa cuándo correr el 3D: cuando la página terminó de cargar y quedó libre. */
function useStageRun(): Run | null {
  const [run, setRun] = useState<Run | null>(null)
  useEffect(() => {
    let alive = true
    const start = () => {
      check3D().then(capability => {
        if (alive && capability.ok) setRun({ tier: capability.tier, still: capability.still, stillBackground: capability.stillBackground })
      })
    }
    if (new URLSearchParams(window.location.search).get('cristal') === 'quieto') {
      start()
      return () => {
        alive = false
      }
    }
    const cancel = whenIdle(start, window.matchMedia('(pointer: coarse)').matches ? 3500 : 2500)
    return () => {
      alive = false
      cancel()
    }
  }, [])
  return run
}

export function useTheme(): ThemeName {
  const [theme, setTheme] = useState<ThemeName>('light')
  useEffect(() => {
    setTheme(readTheme())
    return watchTheme(setTheme)
  }, [])
  return theme
}

/**
 * La portada en 3D: el lienzo cubre toda la portada, detrás del texto, con la grilla, la red
 * de partículas y el cristal. El cristal se dibuja donde está la caja `.hero-crystal`, que
 * muestra la imagen fija hasta que el 3D está listo. Corre en computador y en celular.
 */
export function HeroStage() {
  const anchor = useRef<HTMLDivElement>(null)
  const run = useStageRun()
  const theme = useTheme()
  const [ready, setReady] = useState(false)
  const [active, setActive] = useState(true)

  useEffect(() => {
    const hero = anchor.current?.closest('.hero')
    if (!hero || !run) return
    const io = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting))
    io.observe(hero)
    return () => io.disconnect()
  }, [run])

  const state = ready ? 'true' : 'false'
  return (
    <>
      <div ref={anchor} className="hero-crystal" data-ready={state} aria-hidden="true">
        <CrystalPoster priority sizes="(min-width: 900px) 460px, 230px" />
      </div>
      <div className="stage hero-stage" data-ready={state} aria-hidden="true">
        {run ? (
          <Stage
            mode="hero"
            tier={run.tier}
            theme={theme}
            still={run.still}
            stillBackground={run.stillBackground}
            active={active}
            anchor={anchor}
            onReady={() => setReady(true)}
          />
        ) : null}
      </div>
    </>
  )
}

/**
 * El cristal del llamado final: el mismo 3D que arriba, en su caja. Se arma cuando la sección
 * está por aparecer y se pausa cuando no se ve.
 */
export function FinalCrystal() {
  const box = useRef<HTMLDivElement>(null)
  const run = useStageRun()
  const theme = useTheme()
  const [near, setNear] = useState(false)
  const [active, setActive] = useState(false)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const node = box.current
    if (!node || !run) return
    const io = new IntersectionObserver(
      ([entry]) => {
        setActive(entry.isIntersecting)
        if (entry.isIntersecting) setNear(true)
      },
      { rootMargin: '300px 0px' },
    )
    io.observe(node)
    return () => io.disconnect()
  }, [run])

  const state = ready ? 'true' : 'false'
  return (
    <div ref={box} className="final-crystal" data-ready={state} aria-hidden="true">
      <CrystalPoster sizes="(min-width: 900px) 340px, 230px" />
      <div className="stage" data-ready={state}>
        {run && near ? (
          <Stage
            mode="box"
            tier={run.tier}
            theme={theme}
            still={run.still}
            stillBackground={run.stillBackground}
            active={active}
            onReady={() => setReady(true)}
          />
        ) : null}
      </div>
    </div>
  )
}
