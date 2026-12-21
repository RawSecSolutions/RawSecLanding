'use client'

import { useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { TOUCH_HOLD_MS, type Pointers } from './look'

/**
 * Un punto del recorrido del mouse: dónde (en la ventana), con cuánto scroll, cuándo (segundos) y
 * si sigue al anterior.
 */
export type KnifeSample = { x: number; y: number; sx: number; sy: number; t: number; joined: boolean }

export type Input = Pointers & {
  /** El rectángulo del lienzo en la ventana (toda la ventana). Se guarda y se vuelve a medir al cambiar de tamaño. */
  rect: () => DOMRect
  /** Recorrido del mouse desde el último cuadro, para el cuchillo. Solo el mouse corta: el dedo no. */
  trail: KnifeSample[]
}

const MAX_TRAIL = 64
/** El cuchillo solo anota el recorrido sobre el lienzo (con este margen en píxeles). El lienzo cubre la ventana. */
const TRAIL_MARGIN = 40
/**
 * Si pasa más que esto entre dos movimientos, el cuchillo no los une. Al salir de la ventana o al
 * hacer scroll tampoco los une (si no, cortaría en línea recta todo lo que pasó por debajo). Es
 * holgado a propósito: en un equipo lento los movimientos llegan espaciados.
 */
const JOIN_GAP = 0.75

/**
 * Lee el mouse y el dedo en toda la ventana. El mouse se usa para mirar y para cortar la red;
 * el dedo solo para que el logo mire, y se lee con eventos táctiles porque siguen llegando
 * mientras la página hace scroll.
 */
export function useInput(): React.MutableRefObject<Input> {
  const { gl } = useThree()
  const input = useRef<Input>({
    mouse: { x: 0, y: 0, seen: false },
    touch: { x: 0, y: 0, active: false, until: 0, since: 0 },
    rect: () => gl.domElement.getBoundingClientRect(),
    trail: [],
  })

  useEffect(() => {
    const s = input.current
    const el = gl.domElement
    let rect: DOMRect | null = null
    let last = -Infinity
    s.rect = () => (rect ??= el.getBoundingClientRect())
    const forget = () => {
      rect = null
    }
    const scrolled = () => {
      last = -Infinity
    }
    const move = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return
      s.mouse.x = event.clientX
      s.mouse.y = event.clientY
      s.mouse.seen = true
      const r = s.rect()
      const over =
        event.clientX > r.left - TRAIL_MARGIN &&
        event.clientX < r.right + TRAIL_MARGIN &&
        event.clientY > r.top - TRAIL_MARGIN &&
        event.clientY < r.bottom + TRAIL_MARGIN
      if (!over) {
        last = -Infinity
        return
      }
      const t = performance.now() / 1000
      const sample = { x: event.clientX, y: event.clientY, sx: window.scrollX, sy: window.scrollY, t, joined: t - last < JOIN_GAP }
      last = t
      if (s.trail.length < MAX_TRAIL) s.trail.push(sample)
      else s.trail[MAX_TRAIL - 1] = sample
    }
    const leave = () => {
      last = -Infinity
    }
    const touch = (event: TouchEvent) => {
      const point = event.touches[0]
      if (!point) return
      if (!s.touch.active) s.touch.since = performance.now()
      s.touch.x = point.clientX
      s.touch.y = point.clientY
      s.touch.active = true
    }
    const release = (event: TouchEvent) => {
      if (event.touches.length) return touch(event)
      s.touch.active = false
      s.touch.until = performance.now() + TOUCH_HOLD_MS
    }
    window.addEventListener('pointermove', move, { passive: true })
    document.documentElement.addEventListener('pointerleave', leave)
    window.addEventListener('touchstart', touch, { passive: true })
    window.addEventListener('touchmove', touch, { passive: true })
    window.addEventListener('touchend', release, { passive: true })
    window.addEventListener('touchcancel', release, { passive: true })
    window.addEventListener('scroll', scrolled, { passive: true })
    window.addEventListener('resize', forget, { passive: true })
    return () => {
      window.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', leave)
      window.removeEventListener('touchstart', touch)
      window.removeEventListener('touchmove', touch)
      window.removeEventListener('touchend', release)
      window.removeEventListener('touchcancel', release)
      window.removeEventListener('scroll', scrolled)
      window.removeEventListener('resize', forget)
    }
  }, [gl])

  return input
}
