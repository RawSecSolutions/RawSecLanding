import { expect, test } from '@playwright/test'
import { awake, centerOn, crystalCenter, expectCrystal, loaderInfo, openWith3D, scrollToFraction, watch, web, type Cut } from './helpers'

test('la pantalla de carga tapa la página hasta que el 3D corre fluido, y después se va', async ({ page }) => {
  await watch(page)
  await page.goto('/?cristal=forzar', { waitUntil: 'commit' })
  const loader = page.locator('.loader')
  await expect(loader).toBeVisible()
  await expect(loader).toContainText('Tu web, a salvo')
  await expect(loader).toBeHidden({ timeout: 60_000 })
  const info = (await loaderInfo(page))!
  expect(['listo', 'tope']).toContain(info.reason)
  for (const phase of ['letra', 'codigo', 'red']) expect(info.phases[phase]).toBeGreaterThan(0)
  // Si se fue por estar listo, fue después de que el 3D corriera fluido (no antes).
  if (info.reason === 'listo') expect(info.hiddenAt).toBeGreaterThanOrEqual(info.phases.fluido)
  else expect(info.hiddenAt).toBeLessThan(8000 + 1500)
  await page.waitForSelector('.site-stage[data-ready="true"]', { timeout: 120_000 })
  expect(await page.evaluate(() => document.documentElement.dataset.stage)).toBe('on')
  // Y la página quedó suelta.
  expect(await page.evaluate(() => 'carga' in document.documentElement.dataset)).toBe(false)
})

test('la red cósmica cubre toda la página, de arriba abajo, y se mueve con ella', async ({ page }) => {
  await openWith3D(page)
  expect(await web<number>(page, 'height')).toBeGreaterThanOrEqual(await page.evaluate(() => document.documentElement.scrollHeight))
  for (const fraction of [0, 0.25, 0.5, 0.75, 1]) {
    await scrollToFraction(page, fraction)
    expect(await web<number>(page, 'inView')).toBeGreaterThan(400)
    // Dibujada donde va: corrida justo lo que bajó la página.
    await expect
      .poll(async () => page.evaluate(() => {
        const w = window as unknown as { __rawsec: Record<string, Record<string, { shift: () => number }>> }
        return w.__rawsec.page.web.shift() - window.scrollY - innerHeight / 2
      }), { timeout: 30_000 })
      .toBeCloseTo(0, 0)
  }
})

test('el mouse corta la red también abajo, en «Preguntas frecuentes», y se teje en el orden del corte', async ({ page }) => {
  await openWith3D(page)
  await centerOn(page, '#preguntas')
  const view = page.viewportSize()!
  // Por el margen izquierdo, donde la red se ve (las preguntas van al centro).
  const x = view.width * 0.1
  const top = view.height * 0.15
  const bottom = view.height * 0.85
  await page.mouse.move(x, top)
  // Un trazo de un cuarto de segundo, movido desde la página. Con page.mouse y el 3D por software el mismo
  // trazo tarda 4 segundos, y una pausa de más de 0,6 cuenta como un corte nuevo (strokeGap en web-cuts.ts).
  await page.evaluate(([px, from, to]) => {
    const start = performance.now()
    for (let i = 1; i <= 30; i++) {
      while (performance.now() - start < i * 8);
      window.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse', clientX: px, clientY: from + ((to - from) * i) / 30 }))
    }
  }, [x, top, bottom] as const)

  await expect.poll(() => web<number>(page, 'total'), { timeout: 45_000 }).toBeGreaterThan(3)
  const cuts = await web<Cut[]>(page, 'cuts')
  expect(cuts.length).toBe(await web<number>(page, 'total'))

  // Cada corte quedó justo sobre la línea por donde pasó el mouse, ahí abajo en la página.
  const [knifeX, knifeTop] = await web<[number, number]>(page, 'toLayout', x, top)
  expect(knifeTop).toBeLessThan(-2000)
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

test('el logo de arriba mira siempre al mouse, esté donde esté', async ({ page }) => {
  await openWith3D(page)
  const [cx, cy] = await crystalCenter(page)
  await page.mouse.move(cx - 520, cy + 20)
  await expectCrystal(page, ([x]) => x < -0.3)
  await page.mouse.move(cx + 140, cy - 300)
  await expectCrystal(page, ([x, y]) => x > 0.1 && y > 0.3)
  await page.mouse.move(cx - 30, cy + 320)
  await expectCrystal(page, ([, y]) => y < -0.3)
})

test('el logo de abajo hace lo mismo', async ({ page }) => {
  await openWith3D(page)
  await centerOn(page, '.final-crystal')
  const [cx, cy] = await crystalCenter(page, 'final')
  await page.mouse.move(cx + 460, cy - 80)
  await expectCrystal(page, ([x]) => x > 0.3, 'final')
  await page.mouse.move(cx - 220, cy + 240)
  await expectCrystal(page, ([x, y]) => x < -0.1 && y < -0.2, 'final')
})

test('si no hay nada que mover, el lienzo se duerme, y despierta con el mouse', async ({ page }) => {
  await openWith3D(page)
  // En «Proyectos reales» no se ve ningún cristal.
  await centerOn(page, '#casos')
  await expect.poll(() => awake(page), { timeout: 20_000 }).toBe(false)
  await page.mouse.move(300, 300)
  await page.mouse.move(340, 320)
  expect(await awake(page)).toBe(true)
})

test('las tarjetas de servicios y de mantención quedan parejas: misma altura y botones alineados', async ({ page }) => {
  await page.goto('/')
  for (const [card, parts] of [['.services > .service', ['h3', '.service-prices', '.service-cta']], ['.plans > .plan', ['h3', '.plan-price', '.btn']]] as const) {
    for (const part of ['', ...parts]) {
      const tops = await page.locator(`${card} ${part}`.trim()).evaluateAll((els, whole) => els.map(el => el.getBoundingClientRect()[whole ? 'bottom' : 'top']), !part)
      expect(tops).toHaveLength(3)
      expect(Math.max(...tops) - Math.min(...tops), `${card} ${part}`).toBeLessThanOrEqual(2)
    }
  }
})

test('el menú de arriba se lee bien y marca la sección donde está la persona', async ({ page }) => {
  await page.goto('/')
  const links = page.locator('.nav-links a')
  const look = await links.first().evaluate(a => ({ weight: Number(getComputedStyle(a).fontWeight), color: getComputedStyle(a).color, ink: getComputedStyle(document.querySelector('h1')!).color }))
  expect(look.weight).toBeGreaterThanOrEqual(700)
  expect(look.color).toBe(look.ink)
  await expect(page.locator('.nav-links a[aria-current]')).toHaveCount(0)
  await centerOn(page, '#planes')
  await expect(page.locator('.nav-links a[aria-current]')).toHaveText('Planes')
})
