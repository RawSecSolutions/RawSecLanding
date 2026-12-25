import { describe, expect, it } from 'vitest'
import { crystalBox } from '../../src/components/three/crystal-window'
import { frameHeight, nextTile, TILE_AHEAD, TILE_KEEP, tileRange } from '../../src/components/three/tiles'

const VIEW = 664
const PAGE = 13251

describe('los pedazos del fondo en celular', () => {
  it('el cristal cabe entero en el alto del lienzo, con la sombra', () => {
    // Alto de su lugar en celular y en tablet; 0,78 y 3,5 son la parte que ocupa y su alto en la escena.
    for (const h of [270, 574]) {
      for (const view of [550, 844, 1366]) expect(crystalBox((h * 0.78) / 3.5, 0, 0, view * 1.636).h + h * 0.1).toBeLessThanOrEqual(frameHeight(h))
    }
  })

  it('el alto mide píxeles enteros con todas las resoluciones', () => {
    for (const h of [230, 270, 271.3, 574]) for (const dpr of [1, 1.25, 1.5, 1.75]) expect((frameHeight(h) * dpr) % 1).toBe(0)
  })

  /** Los pinta de a uno, en orden, hasta que no falte ninguno. */
  function paintAll(y: number, quiet: boolean) {
    const tile = frameHeight(270)
    const order: number[] = []
    for (;;) {
      const next = nextTile(y, VIEW, PAGE, tile, quiet, i => order.includes(i))
      if (next === null) return { tile, order }
      order.push(next)
      expect(order.length).toBeLessThan(60)
    }
  }

  it('en cualquier parte de la página, deslizando, pinta justo lo que se ve', () => {
    for (let y = 0; y <= PAGE - VIEW; y += 97) {
      const { tile, order } = paintAll(y, false)
      for (let p = y; p < y + VIEW; p += 10) expect(order).toContain(Math.floor(p / tile))
      expect(order.length).toBeLessThanOrEqual(Math.ceil(VIEW / tile) + 1)
    }
  })

  it('con la página quieta parte por lo que se ve y sigue con lo que viene', () => {
    const { tile, order } = paintAll(5000, true)
    const [from, to] = tileRange(5000, VIEW, PAGE, tile, 0)
    expect(order.slice(0, to - from + 1).sort((a, b) => a - b)).toEqual(Array.from({ length: to - from + 1 }, (_, i) => from + i))
    const [first, last] = tileRange(5000, VIEW, PAGE, tile, TILE_AHEAD)
    expect(order.length).toBe(last - first + 1)
    // No suelta lo que recién pintó.
    expect(TILE_KEEP).toBeGreaterThan(TILE_AHEAD)
  })

  it('no se sale de la página, tampoco con el rebote del iPhone', () => {
    expect(tileRange(-200, VIEW, PAGE, 380, 1.5)[0]).toBe(0)
    expect(tileRange(PAGE, VIEW, PAGE, 380, 1.5)[1]).toBe(Math.ceil(PAGE / 380) - 1)
  })
})
