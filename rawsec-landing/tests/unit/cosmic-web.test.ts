import { describe, expect, it } from 'vitest'
import { buildCosmicWeb, crossing, delaunay, type WebLayout, type WebPlan } from '../../src/components/three/cosmic-web'

// Tamaños reales de la página: un computador de 1440 de ancho (7250 de alto) y un celular de 412 (11400).
const desktop: WebPlan = { width: 1440, height: 7250, z: -1.2, cellPx: 112, seed: 20261221 }
const phone: WebPlan = { width: 412, height: 11400, z: -1.2, cellPx: 100, seed: 20261221 }

const midpoint = (web: WebLayout, s: number): [number, number] => {
  const o = s * 6
  return [(web.segBase[o] + web.segBase[o + 3]) / 2, (web.segBase[o + 1] + web.segBase[o + 4]) / 2]
}

/** Los tramos que quedan enteros arriba de `limit` (y), redondeados, para comparar dos redes. */
function segmentsAbove(web: WebLayout, limit: number): string[] {
  const out: string[] = []
  for (let s = 0; s < web.segments; s++) {
    const o = s * 6
    if (web.segBase[o + 1] < limit || web.segBase[o + 4] < limit) continue
    out.push(Array.from(web.segBase.subarray(o, o + 6), v => v.toFixed(3)).join(','))
  }
  return out.sort()
}

describe('la red cósmica de la página', () => {
  const big = buildCosmicWeb(desktop)

  it('sale igual con la misma semilla y el mismo tamaño', () => {
    const again = buildCosmicWeb(desktop)
    expect(again.segments).toBe(big.segments)
    expect(again.dots).toBe(big.dots)
    expect(Array.from(again.segBase)).toEqual(Array.from(big.segBase))
    expect(Array.from(again.dotPos)).toEqual(Array.from(big.dotPos))
  })

  it('cambia con otra semilla', () => {
    const other = buildCosmicWeb({ ...desktop, seed: desktop.seed + 1 })
    expect(segmentsAbove(other, -900).slice(0, 40)).not.toEqual(segmentsAbove(big, -900).slice(0, 40))
  })

  it.each([
    ['computador', desktop, 6, 700],
    ['celular', phone, 2, 700],
  ])('cubre toda la página en %s, de arriba abajo: hay hilos en cada zona', (_name, plan, cols, rowPx) => {
    const web = plan === desktop ? big : buildCosmicWeb(plan)
    const rows = Math.floor(plan.height / rowPx)
    const hits = new Uint8Array(cols * rows)
    for (let s = 0; s < web.segments; s++) {
      const [x, y] = midpoint(web, s)
      const visible = Math.min(web.segInt[s * 2], web.segInt[s * 2 + 1]) > 0.05
      if (!visible || Math.abs(x) >= plan.width / 2 || y >= 0 || y <= -rows * rowPx) continue
      const c = Math.floor(((x + plan.width / 2) / plan.width) * cols)
      const r = Math.floor(-y / rowPx)
      hits[r * cols + c] = 1
    }
    expect(Array.from(hits).every(Boolean)).toBe(true)
  })

  it('si la página se alarga, la red de arriba queda igual y solo aparece red nueva abajo', () => {
    const short = buildCosmicWeb({ ...desktop, height: 4000 })
    const long = buildCosmicWeb({ ...desktop, height: 5600 })
    // Lejos del borde de abajo de la corta (la última fila de vacíos puede cambiar).
    const a = segmentsAbove(short, -4000 + 500)
    const b = segmentsAbove(long, -4000 + 500)
    expect(a.length).toBeGreaterThan(800)
    expect(b).toEqual(a)
    expect(long.segments).toBeGreaterThan(short.segments)
  })

  it('detrás de un texto la red baja a algo más de la mitad, y lejos queda igual', () => {
    const quiet = { x0: -600, x1: 0, y0: -620, y1: -140 }
    const calm = buildCosmicWeb({ ...desktop, height: 2000, quiet: [quiet] })
    const plain = buildCosmicWeb({ ...desktop, height: 2000 })
    expect(calm.segments).toBe(plain.segments)
    let inside = 0
    let far = 0
    for (let s = 0; s < calm.segments; s++) {
      const [x, y] = midpoint(calm, s)
      const ratio = calm.segInt[s * 2] / Math.max(1e-6, plain.segInt[s * 2])
      if (x > quiet.x0 + 10 && x < quiet.x1 - 10 && y > quiet.y0 + 10 && y < quiet.y1 - 10) {
        expect(ratio).toBeCloseTo(0.55, 1)
        inside++
      } else if (x > quiet.x1 + 70 || y < quiet.y0 - 70) {
        expect(ratio).toBeCloseTo(1, 5)
        far++
      }
    }
    expect(inside).toBeGreaterThan(50)
    expect(far).toBeGreaterThan(200)
  })

  it('cada zona tranquila puede bajar la red más (la letra chica del resto de la página)', () => {
    const quiet = { x0: -600, x1: 0, y0: -620, y1: -140, amount: 0.62 }
    const calm = buildCosmicWeb({ ...desktop, height: 2000, quiet: [quiet] })
    const plain = buildCosmicWeb({ ...desktop, height: 2000 })
    let inside = 0
    for (let s = 0; s < calm.segments; s++) {
      const [x, y] = midpoint(calm, s)
      if (x > quiet.x0 + 10 && x < quiet.x1 - 10 && y > quiet.y0 + 10 && y < quiet.y1 - 10) {
        expect(calm.segInt[s * 2] / plain.segInt[s * 2]).toBeCloseTo(0.38, 2)
        inside++
      }
    }
    expect(inside).toBeGreaterThan(50)
  })

  it('pone un supercúmulo donde se le pide (detrás del cristal)', () => {
    const hint: [number, number] = [380, -420]
    const near = (web: WebLayout) => {
      let count = 0
      for (let h = 0; h < web.halos; h++) if (Math.hypot(web.haloPos[h * 3] - hint[0], web.haloPos[h * 3 + 1] - hint[1]) < 220) count++
      return count
    }
    const withHint = buildCosmicWeb({ ...desktop, height: 1600, hints: [hint] })
    expect(near(withHint)).toBeGreaterThan(0)
  })

  it('tiene hilos, cúmulos con brillo, galaxias en los hilos y estrellas sueltas', () => {
    expect(big.filaments).toBeGreaterThan(1500)
    expect(big.halos).toBeGreaterThan(30)
    const onFilaments = Array.from(big.dotT).filter(t => t >= 0).length
    expect(onFilaments).toBeGreaterThan(big.filaments)
    expect(big.dots - onFilaments).toBeGreaterThan(2000)
    for (let f = 0; f < big.filaments; f++) {
      expect(big.filCount[f]).toBeGreaterThanOrEqual(2)
      expect(big.filLen[f]).toBeGreaterThan(0)
    }
  })

  it('cada tramo sabe dónde empieza y termina a lo largo de su hilo', () => {
    for (let f = 0; f < big.filaments; f += 3) {
      const start = big.filStart[f]
      const end = start + big.filCount[f]
      expect(big.segT0[start]).toBe(0)
      expect(big.segT1[end - 1]).toBeCloseTo(big.filLen[f], 3)
      for (let s = start; s < end; s++) {
        expect(big.segFil[s]).toBe(f)
        expect(big.segT1[s]).toBeGreaterThan(big.segT0[s])
        if (s > start) expect(big.segT0[s]).toBeCloseTo(big.segT1[s - 1], 3)
      }
    }
  })

  it('la grilla espacial tiene cada tramo en todas las celdas que toca', () => {
    const { grid } = big
    const cellOf = (v: number, origin: number, max: number) => Math.min(max - 1, Math.max(0, Math.floor((v - origin) / grid.cell)))
    for (let s = 0; s < big.segments; s += 11) {
      const o = s * 6
      const c0 = cellOf(Math.min(big.segBase[o], big.segBase[o + 3]), grid.x0, grid.cols)
      const c1 = cellOf(Math.max(big.segBase[o], big.segBase[o + 3]), grid.x0, grid.cols)
      const r0 = cellOf(Math.min(big.segBase[o + 1], big.segBase[o + 4]), grid.y0, grid.rows)
      const r1 = cellOf(Math.max(big.segBase[o + 1], big.segBase[o + 4]), grid.y0, grid.rows)
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) {
          const cell = r * grid.cols + c
          const items = grid.items.subarray(grid.start[cell], grid.start[cell + 1])
          expect(items.includes(s)).toBe(true)
        }
      }
    }
  })

  it('se arma rápido aunque la página sea larga', () => {
    const t0 = performance.now()
    buildCosmicWeb(phone)
    buildCosmicWeb(desktop)
    // En este equipo tarda unas decenas de milisegundos; en el navegador va en un hilo aparte.
    expect(performance.now() - t0).toBeLessThan(2500)
  })
})

describe('la triangulación', () => {
  it('da la misma que comparar con todos los círculos (Delaunay de verdad)', () => {
    const n = 300
    const xs = new Float64Array(n)
    const ys = new Float64Array(n)
    let a = 12345
    const rand = () => ((a = (a * 1103515245 + 12345) >>> 0) / 4294967296)
    for (let i = 0; i < n; i++) {
      xs[i] = rand() * 600
      ys[i] = -rand() * 2400
    }
    const tri = delaunay(xs, ys, n)
    let real = 0
    for (let t = 0; t < tri.length; t += 3) {
      const [i, j, k] = [tri[t], tri[t + 1], tri[t + 2]]
      if (i >= n || j >= n || k >= n) continue
      real++
      // Ningún otro punto cae dentro del círculo de un triángulo.
      const ax = xs[i], ay = ys[i], bx = xs[j], by = ys[j], cx = xs[k], cy = ys[k]
      const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by))
      const ux = ((ax * ax + ay * ay) * (by - cy) + (bx * bx + by * by) * (cy - ay) + (cx * cx + cy * cy) * (ay - by)) / d
      const uy = ((ax * ax + ay * ay) * (cx - bx) + (bx * bx + by * by) * (ax - cx) + (cx * cx + cy * cy) * (bx - ax)) / d
      const r2 = (ax - ux) ** 2 + (ay - uy) ** 2
      for (let p = 0; p < n; p++) {
        if (p === i || p === j || p === k) continue
        expect((xs[p] - ux) ** 2 + (ys[p] - uy) ** 2).toBeGreaterThan(r2 * (1 - 1e-9))
      }
    }
    // Una triangulación de n puntos tiene unos 2n triángulos.
    expect(real).toBeGreaterThan(n * 1.7)
  })
})

describe('el cruce de dos tramos', () => {
  it('encuentra dónde se cruzan', () => {
    expect(crossing(-1, 0, 1, 0, 0, -1, 0, 1)).toBeCloseTo(0.5)
    expect(crossing(-1, 0, 1, 0, 0, -1, 0, 3)).toBeCloseTo(0.25)
  })
  it('no inventa cruces', () => {
    expect(crossing(-1, 0, 1, 0, 0, 0.1, 0, 1)).toBe(-1)
    expect(crossing(0, 0, 1, 0, 0, 1, 1, 1)).toBe(-1)
  })
})
