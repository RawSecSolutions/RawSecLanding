import type { QuietRect, WebPlan } from './cosmic-web'

/**
 * Lo que la red y el fondo del 3D necesitan saber de la página: su ancho y alto, dónde van las
 * secciones de fondo alterno, dónde hay texto (ahí la red baja) y dónde están los cristales.
 * Todo en píxeles de la página; los textos y los cristales, en las medidas de la red
 * (x desde el centro, y hacia arriba, con 0 arriba de la página).
 */
export type PageMeasure = {
  width: number
  height: number
  /** Secciones de fondo alterno: desde y hasta dónde, medido desde arriba de la página. */
  bands: [number, number][]
  quiet: QuietRect[]
  hints: [number, number][]
}

/**
 * Los textos que van sobre la red sin tarjeta debajo: ahí la red baja para que se lean. En la
 * portada baja menos (el título es grande); en el resto de la página, con letra más chica, más.
 */
export const QUIET_HERO = '.hero-copy'
export const QUIET_AMOUNT_TEXT = 0.62
export const QUIET_SELECTOR = [
  QUIET_HERO,
  '.section-title',
  '.fineprint',
  '.services-more',
  '.plan-note',
  '.about',
  '.final-cta > div:first-child > h2',
  '.final-cta > div:first-child > .lead',
  '.final-cta > div:first-child > .cta-row',
  '.footer-inner',
  '.footer-legal',
].join(', ')

/** Cuánta red se arma de más bajo el final de la página, para que alargarla un poco no obligue a rearmarla. */
export const EXTRA_HEIGHT = 600

/** Profundidad del plano de la red: detrás de los cristales, así el vidrio la refracta y ningún hilo lo cruza. */
export const WEB_Z = -1.2

const round = (v: number) => Math.round(v * 10) / 10

export function measurePage(): PageMeasure {
  const doc = document.documentElement
  const W = doc.clientWidth
  const sx = window.scrollX
  const sy = window.scrollY
  const quiet: QuietRect[] = []
  for (const element of document.querySelectorAll(QUIET_SELECTOR)) {
    const r = element.getBoundingClientRect()
    if (r.width < 1 || r.height < 1) continue
    const amount = element.matches(QUIET_HERO) ? undefined : QUIET_AMOUNT_TEXT
    quiet.push({ x0: round(r.left + sx - W / 2), x1: round(r.right + sx - W / 2), y0: round(-(r.bottom + sy)), y1: round(-(r.top + sy)), amount })
  }
  const bands: [number, number][] = []
  for (const element of document.querySelectorAll('.section-alt')) {
    const r = element.getBoundingClientRect()
    if (r.height >= 1) bands.push([round(r.top + sy), round(r.bottom + sy)])
  }
  const hints: [number, number][] = []
  for (const element of document.querySelectorAll('[data-crystal]')) {
    const r = element.getBoundingClientRect()
    if (r.height >= 1) hints.push([round(r.left + r.width / 2 + sx - W / 2), round(-(r.top + r.height / 2 + sy))])
  }
  return { width: W, height: doc.scrollHeight, bands, quiet, hints }
}

/** Distancia entre centros de vacíos: un poco más tupida en celular. */
export function cellFor(touch: boolean): number {
  return touch ? 100 : 112
}

export function planFor(page: PageMeasure, touch: boolean, z: number): WebPlan {
  return {
    width: page.width,
    height: page.height + EXTRA_HEIGHT,
    z,
    cellPx: cellFor(touch),
    seed: 20261221,
    quiet: page.quiet,
    hints: page.hints,
  }
}

const moved = (a: number, b: number) => Math.abs(a - b) > 6

/**
 * Si la página cambió lo suficiente para volver a armar la red: otro ancho, más alta que la red
 * armada, o textos y cristales en otro lugar. Si solo se movieron las franjas, no hace falta.
 */
export function needsRebuild(built: PageMeasure, now: PageMeasure): boolean {
  if (Math.abs(built.width - now.width) > 1) return true
  if (now.height > built.height + EXTRA_HEIGHT) return true
  if (built.quiet.length !== now.quiet.length || built.hints.length !== now.hints.length) return true
  for (let i = 0; i < now.quiet.length; i++) {
    const a = built.quiet[i]
    const b = now.quiet[i]
    if (moved(a.x0, b.x0) || moved(a.x1, b.x1) || moved(a.y0, b.y0) || moved(a.y1, b.y1)) return true
  }
  for (let i = 0; i < now.hints.length; i++) {
    if (moved(built.hints[i][0], now.hints[i][0]) || moved(built.hints[i][1], now.hints[i][1])) return true
  }
  return false
}
