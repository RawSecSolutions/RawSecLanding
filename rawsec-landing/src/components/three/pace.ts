/**
 * El ritmo del 3D: mide los cuadros y elige con cuánta resolución dibujar. Sin React ni three.js,
 * para probarlo aparte (tests/unit/pace.test.ts).
 *
 * Mientras se ve la pantalla de carga prueba la resolución y la baja hasta que corre fluido. Después
 * no la vuelve a subir, y si hace falta bajarla espera a que la página esté quieta: cambiarla obliga
 * a rehacer los lienzos, y eso a mitad de un scroll es justo el tirón que hay que evitar.
 */
export const PACE = {
  /** Con la mitad de los cuadros en este tiempo o menos (milisegundos), va a 60 por segundo. */
  smoothMs: 18.5,
  /** Un cuadro más largo que esto es un salto. */
  jumpMs: 28,
  /** Cuántos cuadros mira en la carga, cuántos saltos perdona y cuántos cuadros bota tras un cambio. */
  loadFrames: 14,
  loadJumps: 2,
  skipFrames: 4,
  /** Después de la carga mira tramos más largos y es más paciente, para no bajar por un tropiezo. */
  runFrames: 60,
  runMs: 21,
  minDpr: 1,
  stepDpr: 0.25,
} as const

export type Pace = { dpr: number; smooth: boolean; skip: number; frames: number[]; wanted: number }

export function createPace(dpr: number): Pace {
  return { dpr, smooth: false, skip: PACE.skipFrames, frames: [], wanted: dpr }
}

/** Con cuánta resolución partir. El celular tiene más píxeles por pulgada: con 1,75 se ve nítido. */
export function startDpr(device: number, touch: boolean): number {
  return touch ? Math.min(Math.max(1, device), 1.75) : Math.min(Math.max(1.5, device), 2)
}

const median = (values: number[]) => [...values].sort((a, b) => a - b)[values.length >> 1]
const lower = (dpr: number, by: number) => Math.max(PACE.minDpr, dpr - by)

/**
 * Anota un cuadro que duró `ms`. `still` dice si la página está quieta (sin scroll ni dedo).
 * Devuelve true si cambió la resolución (`pace.dpr`).
 */
export function stepPace(pace: Pace, ms: number, still: boolean): boolean {
  if (pace.skip > 0) {
    pace.skip--
    return false
  }
  pace.frames.push(ms)
  const size = pace.smooth ? PACE.runFrames : PACE.loadFrames
  if (pace.frames.length >= size) {
    const mid = median(pace.frames)
    const jumps = pace.frames.filter(v => v > PACE.jumpMs).length
    pace.frames.length = 0
    if (pace.smooth) {
      if (mid > PACE.runMs) pace.wanted = lower(pace.dpr, PACE.stepDpr)
      else pace.wanted = pace.dpr
    } else if (mid <= PACE.smoothMs && jumps <= PACE.loadJumps) {
      pace.smooth = true
    } else if (pace.dpr > PACE.minDpr) {
      // Si va muy pesado baja dos pasos de una vez, para no alargar la carga.
      pace.wanted = lower(pace.dpr, mid > PACE.jumpMs ? PACE.stepDpr * 2 : PACE.stepDpr)
    } else {
      // Ya no hay más que bajar: esto es lo que da el equipo.
      pace.smooth = true
    }
  }
  if (pace.wanted === pace.dpr || (pace.smooth && !still)) return false
  pace.dpr = pace.wanted
  pace.skip = PACE.skipFrames
  pace.frames.length = 0
  return true
}
