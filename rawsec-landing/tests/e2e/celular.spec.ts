import { expect, test } from '@playwright/test'
import { crystalCenter, expectCrystal, openWith3D, web } from './helpers'

test.beforeEach(async ({ page }) => {
  await openWith3D(page)
  // El cristal queda al medio de la pantalla para poder tocar alrededor.
  await page.evaluate(() => document.querySelector('.hero-crystal')?.scrollIntoView({ block: 'center' }))
  await page.waitForTimeout(600)
})

test('en celular está la misma red cósmica', async ({ page }) => {
  expect(await web<number>(page, 'filaments')).toBeGreaterThan(60)
})

test('el dedo no corta la red: solo el logo lo sigue, de abajo a la izquierda hacia arriba a la derecha', async ({ page }) => {
  const touch = await page.context().newCDPSession(page)
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', x = 0, y = 0) =>
    touch.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] })
  const view = page.viewportSize()!
  const [cx, cy] = await crystalCenter(page)
  const from = { x: Math.max(12, cx - 150), y: Math.min(view.height - 12, cy + 170) }
  const to = { x: Math.min(view.width - 12, cx + 150), y: Math.max(12, cy - 230) }

  // Toca abajo a la izquierda del logo: mira hacia abajo a la izquierda.
  await send('touchStart', from.x, from.y)
  await expectCrystal(page, ([x, y]) => x < -0.15 && y < -0.15)

  // Arrastra en diagonal hacia arriba a la derecha: va apuntando hacia allá.
  for (let i = 1; i <= 14; i++) {
    const u = i / 14
    await send('touchMove', from.x + (to.x - from.x) * u, from.y + (to.y - from.y) * u)
    await page.waitForTimeout(50)
  }
  await expectCrystal(page, ([x, y]) => x > 0.15 && y > 0.15)
  await send('touchEnd')

  // Y la red no se cortó.
  await page.waitForTimeout(1500)
  expect(await web<number>(page, 'total')).toBe(0)
})

test('de arriba hacia abajo: al tocar arriba mira arriba y al bajar el dedo apunta abajo', async ({ page }) => {
  const touch = await page.context().newCDPSession(page)
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', x = 0, y = 0) =>
    touch.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] })
  const view = page.viewportSize()!
  const [cx, cy] = await crystalCenter(page)
  const x = Math.min(view.width - 12, cx + 20)
  const from = Math.max(12, cy - 260)
  const to = Math.min(view.height - 12, cy + 260)

  await send('touchStart', x, from)
  await expectCrystal(page, ([, y]) => y > 0.2)
  for (let i = 1; i <= 14; i++) {
    await send('touchMove', x, from + ((to - from) * i) / 14)
    await page.waitForTimeout(50)
  }
  await expectCrystal(page, ([, y]) => y < -0.2)
  await send('touchEnd')
  await page.waitForTimeout(1500)
  expect(await web<number>(page, 'total')).toBe(0)
})
