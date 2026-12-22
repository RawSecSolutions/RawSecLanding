import { describe, expect, it } from 'vitest'
import { buildCosmicWeb } from '../../src/components/three/cosmic-web'
import { BLOCK_STRIDE, blockVisible, orderByHeight, visibleRange } from '../../src/components/three/web-order'

const phone = { width: 412, height: 11400, z: -1.2, cellPx: 100, seed: 20261221 }

describe('la red por bloques: se dibuja solo lo que se ve', () => {
  const web = buildCosmicWeb(phone)

  it('ordena de arriba hacia abajo, sin perder piezas y con cada pieza entera en un bloque', () => {
    const { order, blocks } = orderByHeight([-900, -10, -450, -20], [-950, -500, -460, -30], [2, 3, 1, 4], 400)
    expect(Array.from(order)).toEqual([1, 3, 2, 0])
    expect(Array.from(blocks)).toEqual([0, 7, -10, -500, 7, 8, -450, -460, 8, 10, -900, -950])
  })

  it('en cualquier parte de la página, los bloques cubren todo lo que toca la ventana', () => {
    const out: [number, number] = [0, 0]
    for (let scroll = 0; scroll < phone.height; scroll += 317) {
      const top = -scroll
      const bottom = -scroll - 839
      const drawn = new Uint8Array(web.segments)
      for (let b = 0; b < web.segBlocks.length; b += BLOCK_STRIDE) if (blockVisible(web.segBlocks, b, top, bottom)) drawn.fill(1, web.segBlocks[b], web.segBlocks[b + 1])
      for (let s = 0; s < web.segments; s++) {
        const y0 = web.segBase[s * 6 + 1]
        const y1 = web.segBase[s * 6 + 4]
        if (Math.max(y0, y1) >= bottom && Math.min(y0, y1) <= top && !drawn[s]) throw new Error(`falta el tramo ${s} con el scroll en ${scroll}`)
      }
      for (const [blocks, pos, count] of [[web.dotBlocks, web.dotPos, web.dots], [web.haloBlocks, web.haloPos, web.halos]] as const) {
        const [from, to] = visibleRange(blocks, top, bottom, out)
        for (let d = 0; d < count; d++) {
          const y = pos[d * 3 + 1]
          if (y <= top && y >= bottom && (d < from || d >= to)) throw new Error(`falta el punto ${d} con el scroll en ${scroll}`)
        }
      }
    }
  })

  it('cuesta lo mismo aunque la página sea el doble de larga', () => {
    const most = (height: number) => {
      const w = buildCosmicWeb({ ...phone, height })
      let segments = 0
      for (let scroll = 0; scroll + 839 < height; scroll += 400) {
        let sum = 0
        for (let b = 0; b < w.segBlocks.length; b += BLOCK_STRIDE) if (blockVisible(w.segBlocks, b, -scroll, -scroll - 839)) sum += w.segBlocks[b + 1] - w.segBlocks[b]
        segments = Math.max(segments, sum)
      }
      return { segments, total: w.segments }
    }
    const short = most(6000)
    const long = most(12000)
    expect(long.total / short.total).toBeGreaterThan(1.8)
    expect(long.segments / short.segments).toBeLessThan(1.25)
    expect(long.segments).toBeLessThan(long.total * 0.25)
  })
})
