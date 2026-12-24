/**
 * El fondo por pedazos, para pantallas táctiles. Sin three.js, para probarlo aparte
 * (tests/unit/tiles.test.ts).
 *
 * En el celular la página se desliza en un hilo aparte del que corre el JavaScript. Un lienzo fijo que
 * persigue el scroll siempre llega tarde: la red y el cristal se quedan atrás y se cruzan con los textos,
 * y en iPhone se nota mucho. Por eso ahí el fondo se pinta en pedazos pegados a la página, con la
 * página quieta y antes de que se vean, y el teléfono los mueve junto con el texto, como a cualquier imagen.
 */

/** Alto del lienzo (y de cada pedazo) según el alto del lugar del cristal: cabe el cristal con su sombra. */
export const FRAME_FILL = 1.5
/** Cuántas ventanas se pintan más arriba y más abajo de lo que se ve: alcanza para el tirón más rápido. */
export const TILE_AHEAD = 6
/** Cuántas ventanas se alcanza a alejar un pedazo antes de soltar su memoria. */
export const TILE_KEEP = 8

/** Múltiplo de 4: así mide píxeles enteros con cualquiera de las resoluciones de pace.ts. */
export function frameHeight(crystalH: number): number {
  return Math.max(256, Math.ceil((crystalH * FRAME_FILL) / 4) * 4)
}

/** Primer y último pedazo que tocan la ventana con `margin` ventanas de más por lado. */
export function tileRange(scrollY: number, viewH: number, pageH: number, tileH: number, margin: number): [number, number] {
  const last = Math.max(0, Math.ceil(pageH / tileH) - 1)
  const clamp = (v: number) => Math.min(last, Math.max(0, v))
  return [clamp(Math.floor((scrollY - viewH * margin) / tileH)), clamp(Math.floor((scrollY + viewH * (1 + margin)) / tileH))]
}

/**
 * Qué pedazo pintar ahora: primero los que se ven y, con la página quieta (`quiet`), los que vienen, del
 * más cercano al más lejano. `null` si no falta ninguno. `fresh` dice si ya está pintado y al día.
 */
export function nextTile(scrollY: number, viewH: number, pageH: number, tileH: number, quiet: boolean, fresh: (index: number) => boolean): number | null {
  const [from, to] = tileRange(scrollY, viewH, pageH, tileH, 0)
  for (let i = from; i <= to; i++) if (!fresh(i)) return i
  if (!quiet) return null
  const [first, last] = tileRange(scrollY, viewH, pageH, tileH, TILE_AHEAD)
  for (let step = 1; to + step <= last || from - step >= first; step++) {
    if (to + step <= last && !fresh(to + step)) return to + step
    if (from - step >= first && !fresh(from - step)) return from - step
  }
  return null
}
