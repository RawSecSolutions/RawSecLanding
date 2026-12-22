import { describe, expect, it } from 'vitest'
import { createPace, PACE, startDpr, stepPace, type Pace } from '../../src/components/three/pace'

/** Corre `n` cuadros de lo que tarde el equipo con la resolución de ese momento. */
function run(pace: Pace, n: number, cost: (dpr: number) => number, still = true): number {
  let changes = 0
  for (let i = 0; i < n; i++) if (stepPace(pace, cost(pace.dpr), still)) changes++
  return changes
}

describe('la resolución del 3D', () => {
  it('si el equipo va a 60 por segundo, no la toca y avisa que va fluido', () => {
    const pace = createPace(1.75)
    expect(run(pace, 30, () => 16.7)).toBe(0)
    expect(pace).toMatchObject({ dpr: 1.75, smooth: true })
  })

  it('en la carga la baja hasta que corre fluido', () => {
    const pace = createPace(1.75)
    run(pace, 200, dpr => (dpr > 1.25 ? 25 : 16.7))
    expect(pace).toMatchObject({ dpr: 1.25, smooth: true })
  })

  it('si ni con la mínima va fluido, igual termina, y rápido', () => {
    const pace = createPace(1.75)
    let ms = 0
    while (!pace.smooth) {
      stepPace(pace, 33, true)
      ms += 33
    }
    expect(pace.dpr).toBe(PACE.minDpr)
    expect(ms).toBeLessThan(2500)
  })

  it('después de la carga no la cambia a mitad de un scroll: espera a que la página esté quieta', () => {
    const pace = createPace(1.75)
    run(pace, 30, () => 16.7)
    expect(run(pace, 200, () => 30, false)).toBe(0)
    expect(pace.dpr).toBe(1.75)
    expect(run(pace, 1, () => 30, true)).toBe(1)
    expect(pace.dpr).toBe(1.5)
  })

  it('nunca la vuelve a subir, y un tropiezo suelto no la baja', () => {
    const pace = createPace(1.5)
    run(pace, 30, () => 16.7)
    let i = 0
    expect(run(pace, 600, () => (i++ % 20 === 0 ? 80 : 16.7))).toBe(0)
    expect(pace.dpr).toBe(1.5)
  })

  it('parte nítida sin pasarse de 2', () => {
    expect(startDpr(2.625, true)).toBe(1.75)
    expect(startDpr(1, false)).toBe(1.5)
    expect(startDpr(3, false)).toBe(2)
  })
})
