/**
 * Decide si el 3D corre en este equipo y con qué calidad. Se calcula una vez por visita.
 *
 * Se queda la imagen fija con «movimiento reducido», si el celular pide ahorrar datos o tiene
 * poca memoria, y cuando el navegador no tiene tarjeta de video de verdad (SwiftShader, llvmpipe):
 * ahí el 3D se dibuja con el procesador y traba la página.
 *
 * ?cristal=forzar corre el 3D igual (para probar). ?cristal=quieto lo dibuja sin movimiento ni red
 * y ?fondo=ffffff le cambia el color de fondo: así se sacan las imágenes fijas (ver el README).
 */

export type StageTier = 'alta' | 'media'
export type Capability = { ok: true; tier: StageTier; still: boolean; stillBackground?: string } | { ok: false; reason: string }

let pending: Promise<Capability> | null = null

/** Pregunta qué tarjeta de video hay. Lo que el navegador dice sobre la tarjeta (o null si no hay WebGL). */
function probe(canvas: HTMLCanvasElement | OffscreenCanvas): string | null {
  const options = { failIfMajorPerformanceCaveat: true }
  const gl = (canvas.getContext('webgl2', options) || canvas.getContext('webgl', options)) as WebGLRenderingContext | null
  if (!gl) return null
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  const renderer = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
  gl.getExtension('WEBGL_lose_context')?.loseContext()
  return renderer
}

// La misma pregunta, pero en un hilo aparte: abrir WebGL sin tarjeta de video puede trabar la página
// un cuarto de segundo, y así no la traba.
const WORKER_SOURCE = `onmessage = () => {
  let renderer = null
  try {
    const canvas = new OffscreenCanvas(1, 1)
    const options = { failIfMajorPerformanceCaveat: true }
    const gl = canvas.getContext('webgl2', options) || canvas.getContext('webgl', options)
    if (gl) {
      const info = gl.getExtension('WEBGL_debug_renderer_info')
      renderer = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
      const lose = gl.getExtension('WEBGL_lose_context')
      if (lose) lose.loseContext()
    }
  } catch (error) {}
  postMessage(renderer)
}`

function rendererInWorker(): Promise<string | null> {
  return new Promise(resolve => {
    const mainThread = () => {
      try {
        resolve(probe(document.createElement('canvas')))
      } catch {
        resolve(null)
      }
    }
    if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') return mainThread()
    try {
      const url = URL.createObjectURL(new Blob([WORKER_SOURCE], { type: 'text/javascript' }))
      const worker = new Worker(url)
      const done = (renderer: string | null | undefined) => {
        worker.terminate()
        URL.revokeObjectURL(url)
        if (renderer === undefined) mainThread()
        else resolve(renderer)
      }
      worker.onmessage = event => done(event.data as string | null)
      worker.onerror = () => done(undefined)
      worker.postMessage(0)
    } catch {
      mainThread()
    }
  })
}

const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|basic render/i

async function decide(): Promise<Capability> {
  const touch = window.matchMedia('(pointer: coarse)').matches
  const tier: StageTier = touch ? 'media' : 'alta'
  const params = new URLSearchParams(window.location.search)
  const forced = params.get('cristal')
  if (forced === 'quieto') {
    const fondo = params.get('fondo')
    const stillBackground = fondo && /^[0-9a-f]{6}$/i.test(fondo) ? `#${fondo}` : undefined
    return { ok: true, tier: 'alta', still: true, stillBackground }
  }
  if (forced === 'forzar') return { ok: true, tier, still: false }

  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number }
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return { ok: false, reason: 'movimiento reducido' }
  if (nav.connection?.saveData) return { ok: false, reason: 'ahorro de datos' }
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory < 3) return { ok: false, reason: 'poca memoria' }
  const renderer = await rendererInWorker()
  if (renderer === null || SOFTWARE.test(renderer)) return { ok: false, reason: 'sin tarjeta de video' }
  return { ok: true, tier, still: false }
}

/** Se calcula una vez por visita, aunque la pidan la portada y el cristal de abajo. */
export function check3D(): Promise<Capability> {
  return (pending ??= decide())
}

export type ThemeName = 'light' | 'dark'

export function readTheme(): ThemeName {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
}

/** Avisa cuando cambia el modo claro u oscuro. Devuelve la función para dejar de escuchar. */
export function watchTheme(onChange: (theme: ThemeName) => void): () => void {
  const observer = new MutationObserver(() => onChange(readTheme()))
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  return () => observer.disconnect()
}

/**
 * Corre la función cuando la página terminó de cargar y el navegador queda libre
 * (a más tardar `timeout` ms después). Devuelve la función para cancelarlo.
 */
export function whenIdle(run: () => void, timeout: number): () => void {
  let cancelled = false
  let idleId: number | undefined
  let timerId: ReturnType<typeof setTimeout> | undefined
  const schedule = () => {
    if (cancelled) return
    if ('requestIdleCallback' in window) idleId = window.requestIdleCallback(run, { timeout })
    else timerId = setTimeout(run, 900)
  }
  if (document.readyState === 'complete') schedule()
  else window.addEventListener('load', schedule, { once: true })
  return () => {
    cancelled = true
    window.removeEventListener('load', schedule)
    if (idleId !== undefined) window.cancelIdleCallback(idleId)
    if (timerId !== undefined) clearTimeout(timerId)
  }
}
