import { describe, expect, it } from 'vitest'
import { buildCosmicWeb, crossing, type WebPlan } from '../../src/components/three/cosmic-web'

// Tamaños reales: la portada en un computador de 1440 × 720 y en un celular de 390 × 900.
const desktop: WebPlan = { width: 10.5, height: 5.25, k: 10.5 / 1440, z: -1.2, mode: 'hero', cellPx: 112, seed: 20261221 }
const phone: WebPlan = { width: 2.27, height: 5.25, k: 5.25 / 900, z: -1.2, mode: 'hero', cellPx: 100, seed: 20261221 }
const box: WebPlan = { width: 3.4, height: 4, k: 4 / 400, z: -1, mode: 'box', cellPx: 74, seed: 20261221 }

describe('la red cósmica', () => {
  it('sale igual con la misma semilla y el mismo tamaño', () => {
    const a = buildCosmicWeb(desktop)
    const b = buildCosmicWeb(desktop)
    expect(a.segments).toBe(b.segments)
    expect(a.dots).toBe(b.dots)
    expect(Array.from(a.segBase)).toEqual(Array.from(b.segBase))
    expect(Array.from(a.dotPos)).toEqual(Array.from(b.dotPos))
  })

  it('cambia con otra semilla', () => {
    const a = buildCosmicWeb(desktop)
    const b = buildCosmicWeb({ ...desktop, seed: desktop.seed + 1 })
    expect(Array.from(a.segBase.subarray(0, 60))).not.toEqual(Array.from(b.segBase.subarray(0, 60)))
  })

  it.each([
    ['computador', desktop, 8, 4],
    ['celular', phone, 3, 6],
  ])('cubre toda la portada en %s: hay hilos visibles en cada zona', (_name, plan, cols, rows) => {
    const web = buildCosmicWeb(plan)
    const hits = new Uint8Array(cols * rows)
    const top = plan.height / 2
    // Abajo la red se apaga para pasar a la sección siguiente: se mira hasta el 80% del alto.
    const bottom = -plan.height / 2 + plan.height * 0.2
    for (let s = 0; s < web.segments; s++) {
      const o = s * 6
      const x = (web.segBase[o] + web.segBase[o + 3]) / 2
      const y = (web.segBase[o + 1] + web.segBase[o + 4]) / 2
      const visible = Math.min(web.segInt[s * 2], web.segInt[s * 2 + 1]) > 0.05
      if (!visible || Math.abs(x) >= plan.width / 2 || y >= top || y <= bottom) continue
      const c = Math.floor(((x + plan.width / 2) / plan.width) * cols)
      const r = Math.floor(((top - y) / (top - bottom)) * rows)
      hits[r * cols + c] = 1
    }
    expect(Array.from(hits).every(Boolean)).toBe(true)
  })

  it('tiene hilos, cúmulos con brillo, galaxias en los hilos y estrellas sueltas', () => {
    const web = buildCosmicWeb(desktop)
    expect(web.filaments).toBeGreaterThan(120)
    expect(web.halos).toBeGreaterThan(5)
    const onFilaments = Array.from(web.dotT).filter(t => t >= 0).length
    expect(onFilaments).toBeGreaterThan(web.filaments)
    expect(web.dots - onFilaments).toBeGreaterThan(200)
    for (let f = 0; f < web.filaments; f++) {
      expect(web.filCount[f]).toBeGreaterThanOrEqual(2)
      expect(web.filLen[f]).toBeGreaterThan(0)
    }
  })

  it('cada tramo sabe dónde empieza y termina a lo largo de su hilo', () => {
    const web = buildCosmicWeb(desktop)
    for (let f = 0; f < web.filaments; f++) {
      const start = web.filStart[f]
      const end = start + web.filCount[f]
      expect(web.segT0[start]).toBe(0)
      expect(web.segT1[end - 1]).toBeCloseTo(web.filLen[f], 5)
      for (let s = start; s < end; s++) {
        expect(web.segFil[s]).toBe(f)
        expect(web.segT1[s]).toBeGreaterThan(web.segT0[s])
        if (s > start) expect(web.segT0[s]).toBeCloseTo(web.segT1[s - 1], 5)
      }
    }
  })

  it('la grilla espacial tiene cada tramo en todas las celdas que toca', () => {
    const web = buildCosmicWeb(desktop)
    const { grid } = web
    const cellOf = (v: number, origin: number, max: number) => Math.min(max - 1, Math.max(0, Math.floor((v - origin) / grid.cell)))
    for (let s = 0; s < web.segments; s += 7) {
      const o = s * 6
      const c0 = cellOf(Math.min(web.segBase[o], web.segBase[o + 3]), grid.x0, grid.cols)
      const c1 = cellOf(Math.max(web.segBase[o], web.segBase[o + 3]), grid.x0, grid.cols)
      const r0 = cellOf(Math.min(web.segBase[o + 1], web.segBase[o + 4]), grid.y0, grid.rows)
      const r1 = cellOf(Math.max(web.segBase[o + 1], web.segBase[o + 4]), grid.y0, grid.rows)
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) {
          const cell = r * grid.cols + c
          const items = grid.items.subarray(grid.start[cell], grid.start[cell + 1])
          expect(items.includes(s)).toBe(true)
        }
      }
    }
  })

  it('en el llamado final se apaga hacia los bordes', () => {
    const web = buildCosmicWeb(box)
    expect(web.segments).toBeGreaterThan(20)
    for (let s = 0; s < web.segments; s++) {
      const o = s * 6
      const r = Math.hypot(web.segBase[o] / (box.width / 2), web.segBase[o + 1] / (box.height / 2))
      if (r > 1) expect(web.segInt[s * 2]).toBeLessThan(0.01)
    }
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
