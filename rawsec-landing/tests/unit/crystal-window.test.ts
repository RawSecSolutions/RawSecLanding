import { describe, expect, it } from 'vitest'
import { crystalBox, crystalRect } from '../../src/components/three/crystal-window'

const VIS_H = 2 * Math.tan((17 * Math.PI) / 180) * 7.4

/** Las esquinas del vidrio (con el bisel) y de la sombra, en unidades del cristal. */
const CORNERS: [number, number][] = [[0, 1.754], [1.234, 0.9], [1.234, -0.9], [0, -1.754], [-1.234, -0.9], [-1.234, 0.9]]

describe('el recuadro del cristal', () => {
  it.each([
    ['celular', 412, 839, 270, 206],
    ['computador', 1440, 900, 540, 1070],
  ])('en %s cabe entero, mire donde mire, y es bastante menos que la pantalla', (_name, vw, vh, boxH, cx) => {
    const unit = (boxH * 0.78) / 3.507
    const depth = (7.4 * vh) / VIS_H
    const box = crystalBox(unit, cx - vw / 2, vh, depth)
    expect(box.w * box.h).toBeLessThan(vw * vh * 0.55)
    for (const cy of [0, vh / 2, vh]) {
      for (let yaw = -58; yaw <= 58; yaw += 29) {
        for (let pitch = -58; pitch <= 58; pitch += 29) {
          const a = (yaw * Math.PI) / 180
          const b = (pitch * Math.PI) / 180
          for (const [x, y] of CORNERS) {
            for (const z of [-0.51, 0.51]) {
              const y1 = y * Math.cos(b) - z * Math.sin(b)
              const z1 = y * Math.sin(b) + z * Math.cos(b)
              const x2 = x * Math.cos(a) + z1 * Math.sin(a)
              const z2 = -x * Math.sin(a) + z1 * Math.cos(a)
              const zoom = depth / (depth - z2 * unit)
              const sx = (cx - vw / 2 + x2 * unit) * zoom - (cx - vw / 2)
              const sy = (vh / 2 - cy + y1 * unit) * zoom - (vh / 2 - cy)
              expect(Math.abs(sx)).toBeLessThan(box.w / 2)
              expect(Math.abs(sy)).toBeLessThan(box.h / 2)
            }
          }
        }
      }
    }
  })

  it('no cambia de tamaño con el scroll, y cae en píxeles enteros', () => {
    const box = crystalBox(60, 0, 839, 1372)
    const out = { x: 0, y: 0, w: 0, h: 0 }
    const sizes = new Set<string>()
    for (let y = -200; y < 900; y += 13.7) {
      const r = crystalRect(box, 206.3, y, 1.75, out)
      sizes.add(`${r.w}x${r.h}`)
      expect([r.x, r.y, r.w, r.h].every(Number.isInteger)).toBe(true)
    }
    expect(sizes.size).toBe(1)
  })
})
