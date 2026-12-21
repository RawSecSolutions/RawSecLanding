import { crossing, crossingOnKnife, type WebLayout } from './cosmic-web'

/**
 * El cuchillo del mouse sobre la red cósmica: corta los hilos que cruza, sus puntas se recogen
 * y, al rato, cada hilo se vuelve a tejer en el mismo orden en que se cortó. Así, si el corte
 * fue de arriba hacia abajo, la red se regenera de arriba hacia abajo, y siempre vuelve a ser
 * la misma red.
 *
 * Sin React ni three.js, para poder probarlo aparte (tests/unit/web-cuts.test.ts).
 * Los tiempos van en segundos; las medidas, en las de la red (píxeles de la página), y `k` pasa
 * de píxeles a esas unidades (1 en la página).
 */

export const CUT = {
  /** Lo que tardan las puntas en recogerse después del corte. */
  recoil: 0.22,
  /** Cuánto espera un hilo antes de empezar a tejerse. */
  delay: 0.9,
  /** El retejido va un poco más lento que el corte, para que se vea la dirección. */
  stretch: 1.6,
  /** Tope de esa espera extra, así un corte largo no deja la red rota mucho rato. */
  stretchMax: 1.6,
  /** Lo que tarda un hilo en volver a cerrarse. */
  regrow: 0.6,
  /** Una pausa así de larga sin cortar empieza un trazo nuevo. */
  strokeGap: 0.6,
  /** Hasta dónde se recoge cada punta, en píxeles. */
  recoilPx: 72,
  /** Cuánto cuelgan las puntas sueltas mientras el hilo está abierto, en píxeles. */
  sagPx: 10,
} as const

/** Un tramo escondido se manda acá, detrás de la cámara y fuera de la vista. */
export const HIDDEN_Z = -1000

export type CutState = {
  /** 0 intacto, 1 cortado (recogiéndose, abierto o tejiéndose). */
  state: Uint8Array
  cutT: Float32Array
  cutTime: Float64Array
  regrowAt: Float64Array
  /** Los hilos que se están animando: el resto no se toca, así cada cuadro cuesta lo que se ve moverse. */
  active: number[]
  strokeStart: number
  lastCut: number
  /** Marca por tramo, para no revisar dos veces el mismo en un corte. */
  stamp: Int32Array
  stampId: number
  /** Cortes totales, para las pruebas. */
  total: number
  /** Si existe, anota cada hilo cortado en orden (solo en las pruebas). */
  history?: number[]
}

export function createCuts(layout: WebLayout): CutState {
  return {
    state: new Uint8Array(layout.filaments),
    cutT: new Float32Array(layout.filaments),
    cutTime: new Float64Array(layout.filaments),
    regrowAt: new Float64Array(layout.filaments),
    active: [],
    strokeStart: 0,
    lastCut: -Infinity,
    stamp: new Int32Array(layout.segments),
    stampId: 0,
    total: 0,
  }
}

/** Cuándo empieza a tejerse un hilo cortado en `time`, dentro de un trazo que empezó en `strokeStart`. */
export function regrowTime(time: number, strokeStart: number): number {
  return time + CUT.delay + Math.min((time - strokeStart) * CUT.stretch, CUT.stretchMax)
}

/**
 * Pasa el cuchillo de a a b (en la red), que el mouse recorrió entre `ta` y `tb`.
 * Mira solo los tramos de las celdas que toca. Devuelve cuántos hilos cortó.
 */
export function cutAlong(cuts: CutState, layout: WebLayout, ax: number, ay: number, bx: number, by: number, ta: number, tb: number): number {
  const { grid, segBase, segFil, segT0, segT1 } = layout
  const cellOf = (v: number, origin: number, max: number) => Math.min(max - 1, Math.max(0, Math.floor((v - origin) / grid.cell)))
  const c0 = cellOf(Math.min(ax, bx), grid.x0, grid.cols)
  const c1 = cellOf(Math.max(ax, bx), grid.x0, grid.cols)
  const r0 = cellOf(Math.min(ay, by), grid.y0, grid.rows)
  const r1 = cellOf(Math.max(ay, by), grid.y0, grid.rows)
  if (ta - cuts.lastCut > CUT.strokeGap) cuts.strokeStart = ta
  const id = ++cuts.stampId
  let count = 0
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      const cell = r * grid.cols + c
      for (let i = grid.start[cell]; i < grid.start[cell + 1]; i++) {
        const s = grid.items[i]
        if (cuts.stamp[s] === id) continue
        cuts.stamp[s] = id
        const f = segFil[s]
        if (cuts.state[f]) continue
        const o = s * 6
        const v = crossing(ax, ay, bx, by, segBase[o], segBase[o + 1], segBase[o + 3], segBase[o + 4])
        if (v < 0) continue
        const u = crossingOnKnife(ax, ay, bx, by, segBase[o], segBase[o + 1], segBase[o + 3], segBase[o + 4])
        const time = ta + (tb - ta) * Math.min(1, Math.max(0, u))
        cuts.state[f] = 1
        cuts.cutT[f] = segT0[s] + (segT1[s] - segT0[s]) * v
        cuts.cutTime[f] = time
        cuts.regrowAt[f] = regrowTime(time, cuts.strokeStart)
        cuts.active.push(f)
        cuts.history?.push(f)
        cuts.total++
        count++
      }
    }
  }
  if (count) cuts.lastCut = Math.max(cuts.lastCut, tb)
  return count
}

/** El hueco de un hilo cortado en el instante `now`: [desde, hasta] a lo largo del hilo, o null si ya se cerró. */
export function gapAt(cuts: CutState, layout: WebLayout, f: number, now: number, k: number): [number, number] | null {
  const length = layout.filLen[f]
  const at = cuts.cutT[f]
  const reach = Math.min(CUT.recoilPx * k, 0.45 * length)
  const left = Math.min(reach, at * 0.92)
  const right = Math.min(reach, (length - at) * 0.92)
  let g: number
  if (now < cuts.regrowAt[f]) {
    // Las puntas se recogen de golpe, se pasan un poco y quedan abiertas.
    const p = Math.min(1, Math.max(0, (now - cuts.cutTime[f]) / CUT.recoil))
    const c = 1.70158
    g = p <= 0 ? 0 : 1 + (c + 1) * (p - 1) ** 3 + c * (p - 1) ** 2
  } else {
    const p = (now - cuts.regrowAt[f]) / CUT.regrow
    if (p >= 1) return null
    g = 1 - (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2)
  }
  return [Math.max(0, at - left * g), Math.min(length, at + right * g)]
}

export type StepResult = {
  /** Tramos y puntos que cambiaron este cuadro (para subir solo eso a la tarjeta de video). */
  segLo: number
  segHi: number
  dotLo: number
  dotHi: number
  /** Cuántas puntas brillantes hay en `tips` (x, y, z, intensidad por punta). */
  tips: number
}

/**
 * Avanza la animación de los hilos cortados al instante `now`. Escribe las puntas visibles de sus
 * tramos en `live` (o los esconde) y apaga los puntos que quedan en el hueco. Cuando un hilo termina
 * de tejerse, lo deja exactamente como era.
 */
export function stepCuts(cuts: CutState, layout: WebLayout, now: number, k: number, live: Float32Array, dotSize: Float32Array, tips: Float32Array): StepResult {
  const { segBase, segT0, segT1, filStart, filCount, filDotStart, filDotCount, dotT, dotSize: baseSize } = layout
  const result: StepResult = { segLo: Infinity, segHi: -1, dotLo: Infinity, dotHi: -1, tips: 0 }
  const maxTips = Math.floor(tips.length / 4)

  const pointAt = (f: number, t: number, out: number, sag: number) => {
    const start = filStart[f]
    const end = start + filCount[f]
    let s = start
    while (s < end - 1 && segT1[s] < t) s++
    const span = segT1[s] - segT0[s] || 1
    const u = Math.min(1, Math.max(0, (t - segT0[s]) / span))
    const o = s * 6
    tips[out] = segBase[o] + (segBase[o + 3] - segBase[o]) * u
    tips[out + 1] = segBase[o + 1] + (segBase[o + 4] - segBase[o + 1]) * u - sag
    tips[out + 2] = segBase[o + 2] + (segBase[o + 5] - segBase[o + 2]) * u + 0.01
  }

  for (let a = cuts.active.length - 1; a >= 0; a--) {
    const f = cuts.active[a]
    const start = filStart[f]
    const end = start + filCount[f]
    result.segLo = Math.min(result.segLo, start)
    result.segHi = Math.max(result.segHi, end)
    const dStart = filDotStart[f]
    const dEnd = dStart + filDotCount[f]
    if (dEnd > dStart) {
      result.dotLo = Math.min(result.dotLo, dStart)
      result.dotHi = Math.max(result.dotHi, dEnd)
    }

    const gap = gapAt(cuts, layout, f, now, k)
    if (!gap) {
      // Tejido otra vez: vuelve a ser exactamente el mismo hilo.
      live.set(segBase.subarray(start * 6, end * 6), start * 6)
      for (let d = dStart; d < dEnd; d++) dotSize[d] = baseSize[d]
      cuts.state[f] = 0
      cuts.active[a] = cuts.active[cuts.active.length - 1]
      cuts.active.pop()
      continue
    }
    const [gl, gr] = gap
    // Las puntas sueltas cuelgan un poco, como un hilo de telaraña cortado; más cerca del corte, más.
    const at = cuts.cutT[f]
    const open = Math.min(1, (gr - gl) / Math.max(1e-6, Math.min(CUT.recoilPx * k, 0.45 * layout.filLen[f]) * 2))
    const sagMax = CUT.sagPx * k * open
    const sagSpan = Math.max(1e-6, Math.min(CUT.recoilPx * k, 0.45 * layout.filLen[f]) * 2.5)
    const sagAt = (t: number) => {
      const w = Math.max(0, 1 - Math.abs(t - at) / sagSpan)
      return sagMax * w * w
    }
    for (let s = start; s < end; s++) {
      const o = s * 6
      const t0 = segT0[s]
      const t1 = segT1[s]
      let from = t0
      let to = t1
      if (t1 <= gl || t0 >= gr) {
        // Entero.
      } else if (t0 >= gl && t1 <= gr) {
        from = to = NaN
      } else if (t0 < gl && t1 > gr) {
        to = gl
      } else if (t0 < gl) {
        to = gl
      } else {
        from = gr
      }
      if (Number.isNaN(from)) {
        live[o] = live[o + 3] = 0
        live[o + 1] = live[o + 4] = 0
        live[o + 2] = live[o + 5] = HIDDEN_Z
        continue
      }
      const span = t1 - t0 || 1
      const ua = (from - t0) / span
      const ub = (to - t0) / span
      for (let c = 0; c < 3; c++) {
        const p0 = segBase[o + c]
        const p1 = segBase[o + 3 + c]
        live[o + c] = p0 + (p1 - p0) * ua
        live[o + 3 + c] = p0 + (p1 - p0) * ub
      }
      live[o + 1] -= sagAt(from)
      live[o + 4] -= sagAt(to)
    }
    for (let d = dStart; d < dEnd; d++) dotSize[d] = dotT[d] > gl && dotT[d] < gr ? 0 : baseSize[d]

    // Puntas que brillan: un chispazo al cortar y luego mientras se teje.
    if (gr - gl > 1e-4 && result.tips + 2 <= maxTips) {
      const weaving = now >= cuts.regrowAt[f]
      const glow = weaving ? 1 : Math.max(0, 1 - (now - cuts.cutTime[f]) / 0.45)
      if (glow > 0.01) {
        for (const t of [gl, gr]) {
          const out = result.tips * 4
          pointAt(f, t, out, sagAt(t))
          tips[out + 3] = glow
          result.tips++
        }
      }
    }
  }
  return result
}
