import { describe, expect, it } from 'vitest'
import { crystalBox } from '../../src/components/three/crystal-window'
import { frameHeight, tileRange, tilesToPaint } from '../../src/components/three/tiles'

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

  it('en cualquier parte de la página, lo que se ve queda pintado en un solo cuadro', () => {
    const tile = frameHeight(270)
    for (let y = 0; y <= PAGE - VIEW; y += 97) {
      const painted = new Set(tilesToPaint(y, VIEW, PAGE, tile, () => false))
      for (let p = y; p < y + VIEW; p += 10) expect(painted.has(Math.floor(p / tile))).toBe(true)
    }
  })

  it('después adelanta los que vienen, de a uno, y termina', () => {
    const tile = frameHeight(270)
    const done = new Set<number>()
    let frames = 0
    for (;;) {
      const next = tilesToPaint(5000, VIEW, PAGE, tile, i => done.has(i))
      if (!next.length) break
      if (frames++) expect(next.length).toBe(1)
      next.forEach(i => done.add(i))
      expect(frames).toBeLessThan(30)
    }
    const [from, to] = tileRange(5000, VIEW, PAGE, tile, 1.5)
    expect(done.size).toBe(to - from + 1)
  })

  it('no se sale de la página, tampoco con el rebote del iPhone', () => {
    expect(tileRange(-200, VIEW, PAGE, 380, 1.5)[0]).toBe(0)
    expect(tileRange(PAGE, VIEW, PAGE, 380, 1.5)[1]).toBe(Math.ceil(PAGE / 380) - 1)
  })
})
