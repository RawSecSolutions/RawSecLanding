import { describe, expect, it } from 'vitest'
import { EXTRA_HEIGHT, cellFor, needsRebuild, planFor, type PageMeasure } from '../../src/components/three/page-measure'

const page: PageMeasure = {
  width: 1440,
  height: 7250,
  bands: [
    [764, 1501],
    [2605, 3160],
  ],
  quiet: [
    { x0: -630, x1: 30, y0: -600, y1: -140 },
    { x0: -630, x1: 50, y0: -1000, y1: -880, amount: 0.62 },
  ],
  hints: [
    [380, -420],
    [-420, -6700],
  ],
}

const clone = (): PageMeasure => JSON.parse(JSON.stringify(page))

describe('cuándo volver a armar la red', () => {
  it('no la rearma si la página no cambió, ni si solo se movieron las franjas', () => {
    expect(needsRebuild(page, clone())).toBe(false)
    const bands = clone()
    bands.bands[0][1] += 120
    expect(needsRebuild(page, bands)).toBe(false)
  })

  it('la rearma si cambia el ancho (girar el celular, otra ventana)', () => {
    const wider = clone()
    wider.width = 1280
    expect(needsRebuild(page, wider)).toBe(true)
  })

  it('si la página se alarga poco no hace falta (se armó de más), y si se alarga mucho sí', () => {
    const little = clone()
    little.height += EXTRA_HEIGHT - 50
    expect(needsRebuild(page, little)).toBe(false)
    const lot = clone()
    lot.height += EXTRA_HEIGHT + 50
    expect(needsRebuild(page, lot)).toBe(true)
  })

  it('la rearma si un texto o un cristal se mueve (por ejemplo, al abrir una pregunta), pero no por un par de píxeles', () => {
    const nudged = clone()
    nudged.quiet[1].y0 -= 3
    expect(needsRebuild(page, nudged)).toBe(false)
    const moved = clone()
    moved.quiet[1].y0 -= 120
    moved.quiet[1].y1 -= 120
    expect(needsRebuild(page, moved)).toBe(true)
    const crystal = clone()
    crystal.hints[1][1] -= 120
    expect(needsRebuild(page, crystal)).toBe(true)
  })
})

describe('el plan de la red', () => {
  it('cubre la página y un poco más, con los textos y los cristales', () => {
    const plan = planFor(page, false, -1.2)
    expect(plan.width).toBe(1440)
    expect(plan.height).toBe(7250 + EXTRA_HEIGHT)
    expect(plan.quiet).toEqual(page.quiet)
    expect(plan.hints).toEqual(page.hints)
    expect(plan.z).toBe(-1.2)
  })

  it('en celular la red es un poco más tupida', () => {
    expect(cellFor(true)).toBeLessThan(cellFor(false))
    expect(planFor(page, true, -1.2).cellPx).toBe(cellFor(true))
  })
})
