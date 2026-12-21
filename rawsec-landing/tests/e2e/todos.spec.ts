import { expect, test } from '@playwright/test'
import { loaderInfo, watch } from './helpers'

// Lo que tiene que seguir igual, en computador y en celular.

test('sin tarjeta de video no carga el 3D, se ve la imagen fija y la pantalla de carga se va enseguida', async ({ page }) => {
  await watch(page)
  await page.goto('/')
  await expect(page.locator('.loader')).toBeHidden({ timeout: 10_000 })
  const info = (await loaderInfo(page))!
  expect(info.reason).toBe('sin-3d')
  // Se fue apenas cargó la letra, sin esperar a ningún 3D.
  expect(info.hiddenAt).toBeLessThan(info.phases.letra + 1500)
  await page.waitForTimeout(1500)
  expect(await page.locator('canvas').count()).toBe(0)
  const poster = page.locator('.hero-crystal .crystal-poster-light')
  await expect(poster).toBeVisible()
  expect(await poster.evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
})

test.describe('sin JavaScript', () => {
  test.use({ javaScriptEnabled: false })
  test('no hay pantalla de carga que tape la página', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('h1')).toBeVisible()
    await expect(page.locator('.loader')).toBeHidden()
  })
})

test('en «Qué hago» todos los botones son de un solo color', async ({ page }) => {
  await page.goto('/')
  const colors = await page.locator('.service .text-link').evaluateAll(links => links.map(link => getComputedStyle(link).color))
  expect(colors.length).toBeGreaterThan(3)
  expect(new Set(colors).size).toBe(1)
})

test('la página usa Figtree', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  const family = await page.locator('h1').evaluate(h => getComputedStyle(h).fontFamily)
  expect(family.toLowerCase()).toContain('figtree')
})
