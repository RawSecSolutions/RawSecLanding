import { describe, expect, it } from 'vitest'
import { buildCosmicWeb, crossing, type WebLayout, type WebPlan } from '../../src/components/three/cosmic-web'
import { CUT, HIDDEN_Z, createCuts, cutAlong, gapAt, regrowTime, stepCuts } from '../../src/components/three/web-cuts'

// Una pantalla de computador (1440 × 900) de la página: x va de -720 a 720 e y de 0 a -900, en píxeles.
const plan: WebPlan = { width: 1440, height: 900, z: -1.2, cellPx: 112, seed: 20261221 }
/** En la página la red se mide en píxeles: un píxel es una unidad. */
const k = 1

function setup(over: Partial<WebPlan> = {}) {
  const web = buildCosmicWeb({ ...plan, ...over })
  const cuts = createCuts(web)
  const live = Float32Array.from(web.segBase)
  const dotSize = Float32Array.from(web.dotSize)
  const tips = new Float32Array(4 * 256)
  return { web, cuts, live, dotSize, tips }
}

/** Los hilos que cruza el cuchillo, revisando todos los tramos uno por uno (sin la grilla). */
function crossedByBruteForce(web: WebLayout, ax: number, ay: number, bx: number, by: number): Set<number> {
  const out = new Set<number>()
  for (let s = 0; s < web.segments; s++) {
    const o = s * 6
    if (crossing(ax, ay, bx, by, web.segBase[o], web.segBase[o + 1], web.segBase[o + 3], web.segBase[o + 4]) >= 0) out.add(web.segFil[s])
  }
  return out
}

/** Dónde quedó el corte de un hilo, en la red. */
function cutPoint(web: WebLayout, f: number, t: number): [number, number] {
  for (let s = web.filStart[f]; s < web.filStart[f] + web.filCount[f]; s++) {
    if (t <= web.segT1[s] + 1e-6) {
      const u = (t - web.segT0[s]) / (web.segT1[s] - web.segT0[s])
      const o = s * 6
      return [web.segBase[o] + (web.segBase[o + 3] - web.segBase[o]) * u, web.segBase[o + 1] + (web.segBase[o + 4] - web.segBase[o + 1]) * u]
    }
  }
  throw new Error('corte fuera del hilo')
}

const cutList = (cuts: ReturnType<typeof createCuts>) => cuts.active.map(f => ({ f, time: cuts.cutTime[f], regrowAt: cuts.regrowAt[f], t: cuts.cutT[f] }))

describe('el cuchillo del mouse', () => {
  it('corta exactamente los hilos que cruza, ni uno más', () => {
    const { web, cuts } = setup()
    const knife = [-549, -176, 480, -697] as const
    const count = cutAlong(cuts, web, ...knife, 0, 0.3)
    const expected = crossedByBruteForce(web, ...knife)
    expect(count).toBeGreaterThan(5)
    expect(new Set(cuts.active)).toEqual(expected)
  })

  it('corta justo donde pasa el mouse', () => {
    const { web, cuts } = setup()
    cutAlong(cuts, web, -549, -176, 480, -697, 0, 0.3)
    // Distancia de cada corte a la recta del cuchillo.
    const [ax, ay, bx, by] = [-549, -176, 480, -697]
    const len = Math.hypot(bx - ax, by - ay)
    for (const { f, t } of cutList(cuts)) {
      const [x, y] = cutPoint(web, f, t)
      expect(Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / len).toBeLessThan(0.01)
    }
  })

  it('un hilo cortado no se vuelve a cortar mientras se teje', () => {
    const { web, cuts } = setup()
    const first = cutAlong(cuts, web, -549, -450, 549, -450, 0, 0.2)
    expect(first).toBeGreaterThan(0)
    expect(cutAlong(cuts, web, -549, -450, 549, -450, 0.3, 0.5)).toBe(0)
  })

  it('corta en cualquier parte de la página, también al final', () => {
    const { web, cuts } = setup({ height: 7250 })
    const knife = [-300, -6100, 260, -6560] as const
    const count = cutAlong(cuts, web, ...knife, 0, 0.3)
    expect(count).toBeGreaterThan(3)
    expect(new Set(cuts.active)).toEqual(crossedByBruteForce(web, ...knife))
  })
})

describe('el retejido', () => {
  it.each([
    ['de arriba hacia abajo', 41, -121, 27, -779],
    ['de abajo hacia arriba', -27, -779, 55, -121],
    ['de izquierda a derecha', -686, -409, 686, -505],
    ['en diagonal, de abajo a la izquierda hacia arriba a la derecha', -617, -752, 617, -148],
  ])('si se corta %s, se teje en ese mismo orden', (_name, ax, ay, bx, by) => {
    const { web, cuts } = setup()
    cutAlong(cuts, web, ax, ay, bx, by, 10, 10.4)
    const list = cutList(cuts)
    expect(list.length).toBeGreaterThan(3)
    // Ordenados por cuándo empiezan a tejerse, quedan en el orden del recorrido del mouse.
    const along = (f: number, t: number) => {
      const [x, y] = cutPoint(web, f, t)
      return ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)
    }
    const ordered = [...list].sort((a, b) => a.regrowAt - b.regrowAt).map(c => along(c.f, c.t))
    for (let i = 1; i < ordered.length; i++) expect(ordered[i]).toBeGreaterThanOrEqual(ordered[i - 1] - 1e-9)
  })

  it('espera un rato antes de empezar a tejer y el retraso crece con el trazo, con tope', () => {
    expect(regrowTime(5, 5)).toBeCloseTo(5 + CUT.delay)
    expect(regrowTime(5.5, 5)).toBeGreaterThan(regrowTime(5.4, 5))
    expect(regrowTime(60, 5)).toBeCloseTo(60 + CUT.delay + CUT.stretchMax)
  })

  it('mientras está cortado, el hueco esconde sus tramos y apaga sus galaxias', () => {
    const { web, cuts, live, dotSize, tips } = setup()
    cutAlong(cuts, web, -549, -450, 549, -423, 0, 0.1)
    const now = 0.5
    const step = stepCuts(cuts, web, now, k, live, dotSize, tips)
    expect(step.segHi).toBeGreaterThan(step.segLo)
    let hidden = 0
    for (const f of cuts.active) {
      const gap = gapAt(cuts, web, f, now, k)
      expect(gap).not.toBeNull()
      const [gl, gr] = gap!
      expect(gr - gl).toBeGreaterThan(0)
      for (let s = web.filStart[f]; s < web.filStart[f] + web.filCount[f]; s++) {
        if (web.segT0[s] >= gl && web.segT1[s] <= gr) {
          expect(live[s * 6 + 2]).toBe(HIDDEN_Z)
          hidden++
        }
      }
      for (let d = web.filDotStart[f]; d < web.filDotStart[f] + web.filDotCount[f]; d++) {
        if (web.dotT[d] > gl && web.dotT[d] < gr) expect(dotSize[d]).toBe(0)
      }
    }
    expect(hidden).toBeGreaterThan(0)
  })

  it('mientras está abierto, las puntas sueltas cuelgan un poco, como hilo de telaraña', () => {
    const { web, cuts, live, dotSize, tips } = setup()
    cutAlong(cuts, web, -549, -450, 549, -423, 0, 0.1)
    stepCuts(cuts, web, 0.5, k, live, dotSize, tips)
    let lowest = 0
    for (const f of cuts.active) {
      for (let s = web.filStart[f]; s < web.filStart[f] + web.filCount[f]; s++) {
        const o = s * 6
        // Solo los tramos enteros (sin recortar): ahí la única diferencia con la red es lo que cuelga.
        if (live[o + 2] === HIDDEN_Z || live[o] !== web.segBase[o] || live[o + 3] !== web.segBase[o + 3]) continue
        lowest = Math.min(lowest, live[o + 1] - web.segBase[o + 1], live[o + 4] - web.segBase[o + 4])
      }
    }
    expect(lowest).toBeLessThan(-k * 2)
    expect(lowest).toBeGreaterThan(-k * (CUT.sagPx + 1))
  })

  it('al terminar vuelve a ser exactamente la misma red', () => {
    const { web, cuts, live, dotSize, tips } = setup()
    cutAlong(cuts, web, -549, -176, 480, -697, 0, 0.3)
    cutAlong(cuts, web, -686, -587, 686, -244, 0.35, 0.6)
    const last = Math.max(...cuts.active.map(f => cuts.regrowAt[f]))
    for (let now = 0; now <= last + CUT.regrow + 0.05; now += 1 / 30) stepCuts(cuts, web, now, k, live, dotSize, tips)
    expect(cuts.active.length).toBe(0)
    expect(Array.from(cuts.state).every(s => s === 0)).toBe(true)
    expect(Array.from(live)).toEqual(Array.from(web.segBase))
    expect(Array.from(dotSize)).toEqual(Array.from(web.dotSize))
  })

  it('sin cortes, un cuadro no toca nada', () => {
    const { web, cuts, live, dotSize, tips } = setup()
    const step = stepCuts(cuts, web, 1, k, live, dotSize, tips)
    expect(step.segHi).toBe(-1)
    expect(step.tips).toBe(0)
  })
})
