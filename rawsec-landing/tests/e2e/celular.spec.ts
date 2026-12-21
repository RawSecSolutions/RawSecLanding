import { expect, test } from '@playwright/test'
import { centerOn, crystalCenter, expectCrystal, finger, openWith3D, scrollToFraction, web } from './helpers'

test('en celular está la misma red cósmica, en toda la página', async ({ page }) => {
  await openWith3D(page)
  expect(await web<boolean>(page, 'knife')).toBe(false)
  for (const fraction of [0, 0.33, 0.66, 1]) {
    await scrollToFraction(page, fraction)
    expect(await web<number>(page, 'inView')).toBeGreaterThan(150)
  }
})

test('el dedo no corta la red: solo el logo lo sigue, de abajo a la izquierda hacia arriba a la derecha', async ({ page }) => {
  await openWith3D(page)
  // El cristal queda al medio de la pantalla para poder tocar alrededor.
  await centerOn(page, '.hero-crystal')
  const send = await finger(page)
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
  await openWith3D(page)
  await centerOn(page, '.hero-crystal')
  const send = await finger(page)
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

test('el logo de abajo también sigue al dedo, y la red tampoco se corta ahí', async ({ page }) => {
  await openWith3D(page)
  await centerOn(page, '.final-crystal')
  const send = await finger(page)
  const view = page.viewportSize()!
  const [cx, cy] = await crystalCenter(page, 'final')
  // En diagonal y más vertical que horizontal: un arrastre de lado a lado el navegador lo toma como «volver».
  const from = { x: Math.max(12, cx - 120), y: Math.min(view.height - 12, cy + 220) }
  const to = { x: Math.min(view.width - 12, cx + 120), y: Math.max(12, cy - 220) }

  await send('touchStart', from.x, from.y)
  await expectCrystal(page, ([x, y]) => x < -0.15 && y < -0.15, 'final')
  for (let i = 1; i <= 14; i++) {
    const u = i / 14
    await send('touchMove', from.x + (to.x - from.x) * u, from.y + (to.y - from.y) * u)
    await page.waitForTimeout(50)
  }
  await expectCrystal(page, ([x, y]) => x > 0.15 && y > 0.15, 'final')
  await send('touchEnd')
  await page.waitForTimeout(1500)
  expect(await web<number>(page, 'total')).toBe(0)
})
