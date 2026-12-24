import { expect, test } from '@playwright/test'
import { centerOn, crystalCenter, expectCrystal, finger, openWith3D, scrollToFraction, watch, web } from './helpers'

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

test('mientras carga, deslizar el dedo no mueve la página de atrás; al irse la carga, sí', async ({ page }) => {
  await watch(page)
  // La letra llega tarde, así la pantalla de carga dura lo suficiente para probarla.
  let deliver = () => {}
  const late = new Promise<void>(resolve => (deliver = resolve))
  await page.route('**/*.woff2', async route => {
    await late
    await route.continue()
  })
  await page.goto('/?cristal=forzar', { waitUntil: 'commit' })
  await page.waitForSelector('.loader')
  const send = await finger(page)
  const swipe = async () => {
    await send('touchStart', 200, 700)
    for (let y = 680; y >= 200; y -= 40) await send('touchMove', 200, y)
    await send('touchEnd')
  }
  await swipe()
  const during = await page.evaluate(() => ({ locked: 'carga' in document.documentElement.dataset, scroll: window.scrollY }))
  expect(during).toEqual({ locked: true, scroll: 0 })
  // Tapa la ventana entera.
  const box = (await page.locator('.loader').boundingBox())!
  expect(box.y).toBeLessThanOrEqual(0)
  expect(box.y + box.height).toBeGreaterThanOrEqual(page.viewportSize()!.height)

  deliver()
  await page.waitForFunction(() => !document.querySelector('.loader'), null, { timeout: 60_000 })
  await swipe()
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100)
})

test('cada cuadro dibuja solo la red que se ve, no la de toda la página', async ({ page }) => {
  await openWith3D(page)
  const total = await web<number>(page, 'segments')
  for (const fraction of [0, 0.5, 1]) {
    await scrollToFraction(page, fraction)
    const drawn = await web<{ segments: number; dots: number }>(page, 'drawn')
    expect(drawn.segments).toBeGreaterThan(150)
    expect(drawn.segments).toBeLessThan(total * 0.3)
  }
})

test('al deslizar, el fondo y el cristal van pegados a la página aunque el JavaScript llegue tarde', async ({ page }) => {
  // En iPhone la página se desliza sin esperar al JavaScript. Acá se imita: se cortan los cuadros y se mueve la página.
  await page.addInitScript(() => {
    const next = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = run => ((window as unknown as { __quieto?: boolean }).__quieto ? 0 : next(run))
  })
  await openWith3D(page)
  // Sin lo fijo (barras y grano), para comparar solo la página.
  await page.addStyleTag({ content: 'body::after, .nav, .contact-bar { display: none !important }' })
  await centerOn(page, '.hero-crystal')
  await page.waitForTimeout(1500)
  await page.evaluate(() => ((window as unknown as { __quieto?: boolean }).__quieto = true))
  await page.waitForTimeout(300)
  const { width, height } = page.viewportSize()!
  const by = 120
  const before = await page.screenshot({ clip: { x: 0, y: by, width, height: height - by } })
  await page.evaluate(y => window.scrollBy({ top: y, behavior: 'instant' }), by)
  await page.waitForTimeout(200)
  const after = await page.screenshot({ clip: { x: 0, y: 0, width, height: height - by } })
  const different = await page.evaluate(async images => {
    const [a, b] = await Promise.all(images.map(async src => {
      const image = new Image()
      image.src = `data:image/png;base64,${src}`
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = image.width
      canvas.height = image.height
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(image, 0, 0)
      return ctx.getImageData(0, 0, image.width, image.height).data
    }))
    let count = 0
    for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) > 24) count++
    return count / (a.length / 4)
  }, [before.toString('base64'), after.toString('base64')])
  expect(different).toBeLessThan(0.002)
})

test('abrir el menú no mueve la página', async ({ page }) => {
  await openWith3D(page)
  const top = () => page.locator('h1').evaluate(h => h.getBoundingClientRect().top)
  const before = await top()
  await page.locator('.nav-burger').click()
  await expect(page.locator('.nav-mobile')).toBeVisible()
  expect(await top()).toBe(before)
})

test('si el teléfono le quita la tarjeta de video a la página, vuelve la imagen fija y después el 3D', async ({ page }) => {
  await openWith3D(page)
  await centerOn(page, '.hero-crystal')
  const poster = page.locator('.hero-crystal .crystal-poster-light')
  await expect(poster).toHaveCSS('opacity', '0')
  await page.evaluate(() => {
    const gl = document.querySelector<HTMLCanvasElement>('.stage-frame canvas')!.getContext('webgl2')!
    const lose = gl.getExtension('WEBGL_lose_context')!
    ;(window as unknown as { __volver: () => void }).__volver = () => lose.restoreContext()
    lose.loseContext()
  })
  await expect(poster).toHaveCSS('opacity', '1')
  await page.evaluate(() => (window as unknown as { __volver: () => void }).__volver())
  await expect(poster).toHaveCSS('opacity', '0')
  // Y sigue dibujando.
  expect(await page.evaluate(() => document.querySelector<HTMLCanvasElement>('.stage-frame canvas')!.getContext('webgl2')!.isContextLost())).toBe(false)
})
