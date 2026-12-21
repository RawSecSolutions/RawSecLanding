'use client'

import { useEffect, useRef, useState } from 'react'
import type { WebLayout, WebPlan } from './cosmic-web'

/**
 * La red cósmica para un plan, armada en un hilo aparte (web.worker.ts). Si el navegador no
 * puede abrir el hilo, se arma acá mismo. Mientras se arma, devuelve la anterior (o null).
 */
export function useWebLayout(plan: WebPlan | null): WebLayout | null {
  const [layout, setLayout] = useState<WebLayout | null>(null)
  const worker = useRef<Worker | null>(null)
  const latest = useRef(0)
  const key = plan ? JSON.stringify(plan) : ''

  useEffect(() => {
    if (!plan) return
    const id = ++latest.current
    const here = () => {
      import('./cosmic-web').then(({ buildCosmicWeb }) => {
        if (id === latest.current) setLayout(buildCosmicWeb(plan))
      })
    }
    let w = worker.current
    if (!w) {
      try {
        w = new Worker(new URL('./web.worker.ts', import.meta.url))
        worker.current = w
      } catch {
        here()
        return
      }
    }
    w.onmessage = (event: MessageEvent<{ id: number; layout: WebLayout }>) => {
      if (event.data.id === latest.current) setLayout(event.data.layout)
    }
    w.onerror = () => {
      worker.current?.terminate()
      worker.current = null
      here()
    }
    w.postMessage({ id, plan })
    // El plan se compara por su texto: mismo texto, misma red.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  useEffect(
    () => () => {
      worker.current?.terminate()
      worker.current = null
    },
    [],
  )

  return layout
}
