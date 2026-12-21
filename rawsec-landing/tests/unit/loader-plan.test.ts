import { describe, expect, it } from 'vitest'
import { LOADER, loaderState } from '../../src/lib/loader-plan'

describe('cuándo se va la pantalla de carga', () => {
  it('con 3D, espera a que el 3D corra fluido (y la letra)', () => {
    expect(loaderState(2000, { letra: 300, codigo: 800, red: 600, listo: 1500 }).done).toBe(false)
    expect(loaderState(2000, { codigo: 800, red: 600, listo: 1500, fluido: 1900 }).done).toBe(false)
    const ready = loaderState(2000, { letra: 300, codigo: 800, red: 600, listo: 1500, fluido: 1900 })
    expect(ready).toEqual({ progress: 1, done: true, reason: 'listo' })
  })

  it('nunca es un parpadeo: aunque todo esté listo, se ve un mínimo', () => {
    const phases = { letra: 100, codigo: 200, red: 250, listo: 300, fluido: 400 }
    expect(loaderState(LOADER.minMs - 1, phases).done).toBe(false)
    expect(loaderState(LOADER.minMs, phases).done).toBe(true)
  })

  it('si el equipo no corre el 3D, se va apenas carga la letra', () => {
    expect(loaderState(150, { 'sin-3d': 100, letra: 120 }).done).toBe(false)
    expect(loaderState(LOADER.minNoStageMs, { 'sin-3d': 100, letra: 120 })).toEqual({ progress: 1, done: true, reason: 'sin-3d' })
    expect(loaderState(1000, { 'sin-3d': 100 }).done).toBe(false)
  })

  it('tiene tope: si el 3D tarda, la página se muestra igual', () => {
    const slow = { letra: 300, codigo: 900, red: 700 }
    expect(loaderState(LOADER.maxMs - 1, slow).done).toBe(false)
    expect(loaderState(LOADER.maxMs, slow)).toMatchObject({ done: true, reason: 'tope' })
    expect(loaderState(LOADER.maxMs, { 'sin-3d': 100 })).toMatchObject({ done: true, reason: 'tope' })
  })

  it('la barra avanza con cada paso de verdad y nunca retrocede', () => {
    const order = ['letra', 'red', 'codigo', 'listo', 'fluido'] as const
    let last = 0
    const phases: Record<string, number> = {}
    expect(loaderState(10, phases).progress).toBeGreaterThan(0)
    for (const [i, phase] of order.entries()) {
      phases[phase] = 100 * (i + 1)
      const { progress } = loaderState(100 * (i + 1), phases)
      expect(progress).toBeGreaterThan(last)
      last = progress
    }
    expect(last).toBe(1)
  })
})
