import { expect, test } from '@playwright/test'

// Lo que tiene que seguir igual, en computador y en celular.

test('sin tarjeta de video no carga el 3D y se ve la imagen fija del cristal', async ({ page }) => {
  await page.goto('/')
  await page.waitForTimeout(5000)
  expect(await page.locator('canvas').count()).toBe(0)
  const poster = page.locator('.hero-crystal .crystal-poster-light')
  await expect(poster).toBeVisible()
  expect(await poster.evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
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
