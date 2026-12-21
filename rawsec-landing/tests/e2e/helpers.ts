import { expect, type Page } from '@playwright/test'

/** Lo que la página deja ver a las pruebas (src/components/three/probe.ts). */
export type Cut = { f: number; t: number; cutTime: number; regrowAt: number }

/** Abre la página con el 3D encendido (aunque no haya tarjeta de video) y espera a que esté listo. */
export async function openWith3D(page: Page, path = '/?cristal=forzar') {
  await page.addInitScript(() => {
    ;(window as unknown as { __rawsecTest: boolean }).__rawsecTest = true
  })
  await page.goto(path)
  await page.waitForSelector('.hero-stage[data-ready="true"]', { timeout: 120_000 })
  await page.waitForFunction(() => {
    const w = window as unknown as { __rawsec?: Record<string, Record<string, unknown>> }
    return Boolean(w.__rawsec?.hero?.web && w.__rawsec?.hero?.crystal)
  })
}

/** Llama una función de la ventana de pruebas: por ejemplo web(page, 'total'). */
export async function web<T>(page: Page, name: string, ...args: unknown[]): Promise<T> {
  return page.evaluate(
    ([key, rest]) => {
      const w = window as unknown as { __rawsec: Record<string, Record<string, unknown>> }
      const value = w.__rawsec.hero.web as Record<string, unknown>
      const item = value[key as string]
      return typeof item === 'function' ? (item as (...a: unknown[]) => unknown)(...(rest as unknown[])) : item
    },
    [name, args] as const,
  ) as Promise<T>
}

/** Hacia dónde apunta el frente del cristal (x a la derecha, y hacia arriba, z hacia la pantalla). */
export async function crystalDir(page: Page, stage = 'hero'): Promise<[number, number, number]> {
  return page.evaluate(s => {
    const w = window as unknown as { __rawsec: Record<string, Record<string, { dir: () => [number, number, number] }>> }
    return w.__rawsec[s].crystal.dir()
  }, stage)
}

/** El centro del cristal en la ventana. */
export async function crystalCenter(page: Page, stage = 'hero'): Promise<[number, number]> {
  return page.evaluate(s => {
    const w = window as unknown as { __rawsec: Record<string, Record<string, { center: () => [number, number] }>> }
    return w.__rawsec[s].crystal.center()
  }, stage)
}

/** Espera a que el cristal apunte como dice `check` (el 3D por software va a pocos cuadros por segundo). */
export async function expectCrystal(page: Page, check: (d: [number, number, number]) => boolean, stage = 'hero') {
  await expect.poll(async () => check(await crystalDir(page, stage)), { timeout: 45_000, intervals: [250] }).toBe(true)
}
