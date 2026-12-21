import { expect, type Page } from '@playwright/test'

/** Lo que la página deja ver a las pruebas (src/components/three/probe.ts). */
export type Cut = { f: number; t: number; cutTime: number; regrowAt: number }
export type LoaderInfo = { hiddenAt: number; reason: 'listo' | 'sin-3d' | 'tope'; phases: Record<string, number> }

/** Deja ver a las pruebas lo que pasa adentro de la página (antes de que cargue). */
export async function watch(page: Page) {
  await page.addInitScript(() => {
    ;(window as unknown as { __rawsecTest: boolean }).__rawsecTest = true
  })
}

/**
 * Abre la página con el 3D encendido (aunque no haya tarjeta de video) y espera a que esté listo:
 * el lienzo dibujando, la red armada, los dos cristales y la pantalla de carga ya ida.
 */
export async function openWith3D(page: Page, path = '/?cristal=forzar') {
  await watch(page)
  await page.goto(path)
  await page.waitForSelector('.site-stage[data-ready="true"]', { timeout: 120_000 })
  await page.waitForFunction(() => {
    const p = (window as unknown as { __rawsec?: Record<string, Record<string, unknown>> }).__rawsec?.page
    return Boolean(p?.web && p['crystal-hero'] && p['crystal-final'])
  })
  await page.waitForFunction(() => !document.querySelector('.loader'), null, { timeout: 60_000 })
}

/** Llama una función de la red en la ventana de pruebas: por ejemplo web(page, 'total'). */
export async function web<T>(page: Page, name: string, ...args: unknown[]): Promise<T> {
  return page.evaluate(
    ([key, rest]) => {
      const w = window as unknown as { __rawsec: Record<string, Record<string, unknown>> }
      const value = w.__rawsec.page.web as Record<string, unknown>
      const item = value[key as string]
      return typeof item === 'function' ? (item as (...a: unknown[]) => unknown)(...(rest as unknown[])) : item
    },
    [name, args] as const,
  ) as Promise<T>
}

/** Hacia dónde apunta el frente del cristal (x a la derecha, y hacia arriba, z hacia la pantalla). */
export async function crystalDir(page: Page, name: 'hero' | 'final' = 'hero'): Promise<[number, number, number]> {
  return page.evaluate(n => {
    const w = window as unknown as { __rawsec: Record<string, Record<string, { dir: () => [number, number, number] }>> }
    return w.__rawsec.page[`crystal-${n}`].dir()
  }, name)
}

/** El centro del lugar del cristal en la ventana. */
export async function crystalCenter(page: Page, name: 'hero' | 'final' = 'hero'): Promise<[number, number]> {
  return page.evaluate(n => {
    const w = window as unknown as { __rawsec: Record<string, Record<string, { center: () => [number, number] }>> }
    return w.__rawsec.page[`crystal-${n}`].center()
  }, name)
}

/** Espera a que el cristal apunte como dice `check` (el 3D por software va a pocos cuadros por segundo). */
export async function expectCrystal(page: Page, check: (d: [number, number, number]) => boolean, name: 'hero' | 'final' = 'hero') {
  await expect.poll(async () => check(await crystalDir(page, name)), { timeout: 45_000, intervals: [250] }).toBe(true)
}

/** Si el lienzo está dibujando (o dormido porque no hay nada que mover). */
export async function awake(page: Page): Promise<boolean> {
  return page.evaluate(() => {
    const w = window as unknown as { __rawsec: Record<string, Record<string, { awake: () => boolean }>> }
    return w.__rawsec.page.stage.awake()
  })
}

/** Cuándo y por qué se fue la pantalla de carga. */
export async function loaderInfo(page: Page): Promise<LoaderInfo | undefined> {
  return page.evaluate(() => (window as unknown as { __rawsec?: Record<string, Record<string, unknown>> }).__rawsec?.page?.loader as LoaderInfo | undefined)
}

/**
 * Lleva la página a una fracción de su alto (0 arriba, 1 abajo) de una vez (la página tiene scroll
 * suave, que en las pruebas haría medir a medio camino) y espera un cuadro.
 */
export async function scrollToFraction(page: Page, fraction: number) {
  await page.evaluate(f => window.scrollTo({ top: (document.documentElement.scrollHeight - innerHeight) * f, behavior: 'instant' }), fraction)
  await page.waitForTimeout(400)
}

/** Deja un elemento al medio de la pantalla, de una vez, y espera un cuadro. */
export async function centerOn(page: Page, selector: string) {
  await page.evaluate(s => document.querySelector(s)?.scrollIntoView({ block: 'center', behavior: 'instant' }), selector)
  await page.waitForTimeout(500)
}

/** Toques con el dedo de verdad (eventos táctiles del navegador). */
export async function finger(page: Page) {
  const session = await page.context().newCDPSession(page)
  return (type: 'touchStart' | 'touchMove' | 'touchEnd', x = 0, y = 0) =>
    session.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] })
}

