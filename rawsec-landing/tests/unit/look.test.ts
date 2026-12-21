import { describe, expect, it } from 'vitest'
import { LOOK_MAX_DEG, TOUCH_HOLD_MS, lookDirection, lookTarget, type Pointers } from '../../src/components/three/look'

const pointers = (over: Partial<Pointers> = {}): Pointers => ({
  mouse: { x: 100, y: 200, seen: false },
  touch: { x: 50, y: 60, active: false, until: 0, since: 0 },
  ...over,
})

describe('a quién mira el logo', () => {
  it('sin mouse ni dedo no mira a nadie (se mueve solo)', () => {
    expect(lookTarget(pointers(), 1000)).toBeNull()
  })
  it('en computador mira siempre al mouse una vez que se movió', () => {
    expect(lookTarget(pointers({ mouse: { x: 10, y: 20, seen: true } }), 1000)).toEqual({ x: 10, y: 20, touch: false })
  })
  it('si hay dedo y mouse, manda el dedo', () => {
    const both = pointers({ mouse: { x: 1, y: 2, seen: true }, touch: { x: 7, y: 8, active: true, until: 0, since: 1 } })
    expect(lookTarget(both, 1000)).toEqual({ x: 7, y: 8, touch: true })
  })
  it('en celular mira al dedo mientras toca y un rato después de soltar', () => {
    const touching = pointers({ touch: { x: 5, y: 6, active: true, until: 0, since: 900 } })
    expect(lookTarget(touching, 1000)).toEqual({ x: 5, y: 6, touch: true })
    const released = pointers({ touch: { x: 5, y: 6, active: false, until: 1000 + TOUCH_HOLD_MS, since: 900 } })
    expect(lookTarget(released, 1000 + TOUCH_HOLD_MS - 1)).toMatchObject({ x: 5, y: 6, touch: true })
    expect(lookTarget(released, 1000 + TOUCH_HOLD_MS + 1)).toBeNull()
  })
})

describe('hacia dónde apunta el logo', () => {
  const H = 2
  it('dedo abajo a la izquierda: mira abajo a la izquierda', () => {
    const [x, y, z] = lookDirection(-1.5, -1, H)
    expect(x).toBeLessThan(0)
    expect(y).toBeLessThan(0)
    expect(z).toBeGreaterThan(0)
  })
  it('dedo arriba a la derecha: mira arriba a la derecha', () => {
    const [x, y] = lookDirection(1.5, 1.2, H)
    expect(x).toBeGreaterThan(0)
    expect(y).toBeGreaterThan(0)
  })
  it('dedo arriba: mira arriba; dedo abajo: mira abajo', () => {
    expect(lookDirection(0, 2, H)[1]).toBeGreaterThan(0.3)
    expect(lookDirection(0, -2, H)[1]).toBeLessThan(-0.3)
  })
  it('justo enfrente: mira derecho a la cámara', () => {
    const [x, y, z] = lookDirection(0, 0, H)
    expect([x, y]).toEqual([0, 0])
    expect(z).toBeCloseTo(1)
  })
  it('nunca gira más del máximo, aunque el mouse esté muy lejos', () => {
    const [x, y, z] = lookDirection(-500, 300, H)
    expect(Math.hypot(x, y, z)).toBeCloseTo(1)
    const deg = (Math.acos(z) * 180) / Math.PI
    expect(deg).toBeLessThanOrEqual(LOOK_MAX_DEG + 1e-6)
    expect(deg).toBeGreaterThan(LOOK_MAX_DEG - 1)
  })
})
