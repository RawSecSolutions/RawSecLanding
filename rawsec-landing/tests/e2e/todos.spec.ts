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
    // Y se puede bajar.
    await page.mouse.wheel(0, 600)
    await expect(page.locator('#garantias')).toBeInViewport()
  })
})

test('en «Qué hago» cada tarjeta tiene el mismo cuadrado verde del «Escríbeme»', async ({ page }) => {
  await page.goto('/')
  const cards = page.locator('#servicios .service')
  const buttons = page.locator('#servicios .service .service-cta')
  expect(await buttons.count()).toBe(await cards.count())
  const looks = await buttons.evaluateAll(els => els.map(el => {
    const css = getComputedStyle(el)
    return `${css.backgroundColor}|${css.color}|${css.borderRadius}`
  }))
  expect(new Set(looks).size).toBe(1)
  const nav = await page.locator('.nav-cta').evaluate(el => {
    const css = getComputedStyle(el)
    return `${css.backgroundColor}|${css.color}|${css.borderRadius}`
  })
  expect(looks[0]).toBe(nav)
  // Relleno, no un link de texto.
  expect(looks[0].split('|')[0]).not.toMatch(/rgba\(0, 0, 0, 0\)|transparent/)
})

test('«Cero letra chica» muestra a la vista cuándo parte el plazo', async ({ page }) => {
  await page.goto('/')
  const section = page.locator('#garantias')
  await expect(section.locator('h2')).toHaveText('Cero letra chica')
  const rules = section.locator('.rule')
  await expect(rules).toHaveCount(3)
  await expect(rules.first()).toContainText('pagas la mitad')
  // Mismo tamaño que el resto del texto, nada de letra chica.
  const size = await rules.first().locator('p').evaluate(p => parseFloat(getComputedStyle(p).fontSize))
  expect(size).toBeGreaterThanOrEqual(16)
  await expect(page.locator('.fineprint')).toHaveCount(0)
})

test('la página usa Figtree', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  const family = await page.locator('h1').evaluate(h => getComputedStyle(h).fontFamily)
  expect(family.toLowerCase()).toContain('figtree')
})

test('WhatsApp es el contacto principal y el formulario arma el mensaje sin mandar nada a un servidor', async ({ page, context }) => {
  await context.route('https://wa.me/**', route => route.fulfill({ body: 'ok' }))
  const response = await page.goto('/')
  expect(response!.headers()['content-security-policy']).toContain("frame-ancestors 'none'")
  const posts: string[] = []
  page.on('request', request => {
    if (request.method() !== 'GET') posts.push(request.url())
  })
  for (const link of ['.contact-bar-main', '.wa-float', '.nav-cta']) {
    await expect(page.locator(link).first()).toHaveAttribute('href', /^https:\/\/wa\.me\/56973837785\?text=/)
  }
  await expect(page.locator('.loader')).toBeHidden({ timeout: 10_000 })
  const form = page.locator('form.form')
  await form.locator('[name=nombre]').fill('Ana & <script>alert(1)</script>')
  await form.locator('[name=telefono]').fill('912345678')
  await form.locator('[name=necesidad]').selectOption('Página web nueva')
  await form.locator('[name=consentimiento]').check()
  const [popup] = await Promise.all([page.waitForEvent('popup'), form.locator('button[type=submit]').click()])
  const url = new URL(popup.url())
  expect(url.origin + url.pathname).toBe('https://wa.me/56973837785')
  // Lo que escribe la persona viaja como texto dentro del mensaje.
  expect([...url.searchParams.keys()]).toEqual(['text'])
  expect(url.searchParams.get('text')).toContain('Ana & <script>alert(1)</script>')
  expect(posts).toEqual([])
})
