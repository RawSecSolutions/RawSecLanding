'use client'

import { useEffect } from 'react'

const MAX_DEG = 7

/**
 * Las tarjetas con `data-tilt` se inclinan en 3D hacia donde está el mouse y se iluminan bajo él.
 * Un solo escuchador para toda la página y como mucho un cambio por cuadro, sin importar
 * cuántas tarjetas haya. Solo con mouse y sin «movimiento reducido»; el CSS hace el resto.
 */
export function Tilt() {
  useEffect(() => {
    const query = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)')
    if (!query.matches) return

    let current: HTMLElement | null = null
    let rect: DOMRect | null = null
    let x = 0
    let y = 0
    let frame = 0

    const release = () => {
      if (!current) return
      current.classList.remove('is-tilting')
      current.style.removeProperty('--rx')
      current.style.removeProperty('--ry')
      current = null
      rect = null
    }
    const paint = () => {
      frame = 0
      if (!current) return
      rect ??= current.getBoundingClientRect()
      const u = Math.min(1, Math.max(0, (x - rect.left) / rect.width))
      const v = Math.min(1, Math.max(0, (y - rect.top) / rect.height))
      current.style.setProperty('--ry', `${((u - 0.5) * 2 * MAX_DEG).toFixed(2)}deg`)
      current.style.setProperty('--rx', `${((0.5 - v) * 2 * MAX_DEG).toFixed(2)}deg`)
      current.style.setProperty('--mx', `${(u * 100).toFixed(1)}%`)
      current.style.setProperty('--my', `${(v * 100).toFixed(1)}%`)
    }
    const move = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      const target = event.target instanceof Element ? (event.target.closest('[data-tilt]') as HTMLElement | null) : null
      if (target !== current) {
        release()
        if (!target) return
        current = target
        current.classList.add('is-tilting')
      }
      x = event.clientX
      y = event.clientY
      if (!frame) frame = requestAnimationFrame(paint)
    }
    const forget = () => {
      rect = null
    }

    document.addEventListener('pointermove', move, { passive: true })
    document.documentElement.addEventListener('pointerleave', release)
    window.addEventListener('scroll', forget, { passive: true })
    window.addEventListener('resize', forget, { passive: true })
    return () => {
      release()
      cancelAnimationFrame(frame)
      document.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', release)
      window.removeEventListener('scroll', forget)
      window.removeEventListener('resize', forget)
    }
  }, [])

  return null
}
