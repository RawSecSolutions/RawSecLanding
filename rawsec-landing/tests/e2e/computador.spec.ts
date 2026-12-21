import { expect, test } from '@playwright/test'
import { crystalCenter, expectCrystal, openWith3D, web, type Cut } from './helpers'

test.beforeEach(async ({ page }) => {
  await openWith3D(page)
})

test('la red cósmica cubre la portada', async ({ page }) => {
  expect(await web<number>(page, 'filaments')).toBeGreaterThan(150)
  expect(await web<number>(page, 'segments')).toBeGreaterThan(900)
  expect(await web<number>(page, 'total')).toBe(0)
})

test('el mouse corta solo los hilos por donde pasa, se tejen de arriba hacia abajo y vuelve la misma red', async ({ page }) => {
  const box = (await page.locator('.hero-stage').boundingBox())!
  const x = box.x + box.width * 0.58
  const top = box.y + box.height * 0.12
  const bottom = box.y + box.height * 0.8
  await page.mouse.move(x, top)
  await page.mouse.move(x, bottom, { steps: 30 })

  await expect.poll(() => web<number>(page, 'total'), { timeout: 45_000 }).toBeGreaterThan(3)
  const cuts = await web<Cut[]>(page, 'cuts')
  expect(cuts.length).toBe(await web<number>(page, 'total'))

  // Cada corte quedó justo sobre la línea por donde pasó el mouse.
  const [knifeX] = await web<[number, number]>(page, 'toPlane', x, top)
  const points = await Promise.all(cuts.map(c => web<[number, number]>(page, 'cutPoint', c.f, c.t)))
  for (const [px] of points) expect(Math.abs(px - knifeX)).toBeLessThan(1e-3)

  // Ordenados por cuándo empiezan a tejerse, van de arriba hacia abajo, como el corte.
  const order = cuts.map((c, i) => ({ regrowAt: c.regrowAt, y: points[i][1] })).sort((a, b) => a.regrowAt - b.regrowAt)
  for (let i = 1; i < order.length; i++) expect(order[i].y).toBeLessThanOrEqual(order[i - 1].y + 1e-6)

  // Al rato no queda nada cortado y la red es exactamente la de antes.
  await expect.poll(() => web<number>(page, 'active'), { timeout: 60_000 }).toBe(0)
  const live = await web<number>(page, 'liveSum')
  const base = await web<number>(page, 'baseSum')
  expect(Math.abs(live - base)).toBeLessThan(1e-3)
})

test('el logo mira siempre al mouse, esté donde esté', async ({ page }) => {
  const [cx, cy] = await crystalCenter(page)
  await page.mouse.move(cx - 520, cy + 20)
  await expectCrystal(page, ([x]) => x < -0.3)
  await page.mouse.move(cx + 140, cy - 300)
  await expectCrystal(page, ([x, y]) => x > 0.1 && y > 0.3)
  await page.mouse.move(cx - 30, cy + 320)
  await expectCrystal(page, ([, y]) => y < -0.3)
})

test('el logo de abajo hace lo mismo', async ({ page }) => {
  await page.locator('.final-crystal').scrollIntoViewIfNeeded()
  await page.waitForSelector('.final-crystal[data-ready="true"]', { timeout: 120_000 })
  await page.waitForFunction(() => Boolean((window as unknown as { __rawsec?: Record<string, Record<string, unknown>> }).__rawsec?.box?.crystal))
  const [cx, cy] = await crystalCenter(page, 'box')
  await page.mouse.move(cx + 460, cy - 80)
  await expectCrystal(page, ([x]) => x > 0.3, 'box')
  await page.mouse.move(cx - 220, cy + 240)
  await expectCrystal(page, ([x, y]) => x < -0.1 && y < -0.2, 'box')
})
