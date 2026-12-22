/**
 * Ordena la red de arriba hacia abajo y la parte en bloques, para dibujar solo los que se ven.
 *
 * La red cubre toda la página, pero en la ventana cabe una parte chica. Sin orden, cada cuadro
 * tendría que mandar a la tarjeta de video la red entera: O(página). Con los bloques, cada cuadro
 * manda los que tocan la ventana: O(ventana), sin importar cuánto crezca la página.
 *
 * Solo cambia el orden, nunca una posición ni un color. Y como la red se mezcla con «mínimo» o
 * «máximo», el orden no se nota: la imagen es la misma, punto por punto.
 *
 * Sin React ni three.js, para probarlo aparte (tests/unit/web-order.test.ts).
 */

/** Alto de cada bloque, en píxeles de la página. */
export const BLOCK_PX = 400

/** Números por bloque: primer elemento, el que sigue al último, borde de arriba y borde de abajo (y hacia arriba). */
export const BLOCK_STRIDE = 4

export type HeightOrder = {
  /** Las piezas, de arriba hacia abajo. */
  order: Int32Array
  /** Los bloques, uno tras otro (BLOCK_STRIDE números cada uno). */
  blocks: Float64Array
}

/**
 * Ordena piezas por su borde de arriba. Cada pieza ocupa `counts` elementos seguidos (los tramos de
 * un hilo, por ejemplo), que quedan siempre juntos y en el mismo bloque. O(n log n), una sola vez.
 */
export function orderByHeight(tops: ArrayLike<number>, bottoms: ArrayLike<number>, counts: ArrayLike<number>, blockPx = BLOCK_PX): HeightOrder {
  const order = new Int32Array(tops.length)
  for (let i = 0; i < order.length; i++) order[i] = i
  order.sort((a, b) => tops[b] - tops[a] || a - b)
  const blocks: number[] = []
  let at = 0
  let band = NaN
  for (const piece of order) {
    const next = Math.floor(-tops[piece] / blockPx)
    if (next !== band) {
      blocks.push(at, at, tops[piece], bottoms[piece])
      band = next
    }
    const b = blocks.length - BLOCK_STRIDE
    at += counts[piece]
    blocks[b + 1] = at
    blocks[b + 3] = Math.min(blocks[b + 3], bottoms[piece])
  }
  return { order, blocks: Float64Array.from(blocks) }
}

/** Si el bloque que empieza en `b` toca la franja entre `top` y `bottom` (y hacia arriba). */
export function blockVisible(blocks: Float64Array, b: number, top: number, bottom: number): boolean {
  return blocks[b + 2] >= bottom && blocks[b + 3] <= top
}

/** Los elementos que hay que dibujar para cubrir la franja: escribe [desde, hasta) en `out`. */
export function visibleRange(blocks: Float64Array, top: number, bottom: number, out: [number, number]): [number, number] {
  out[0] = 0
  out[1] = 0
  let found = false
  for (let b = 0; b < blocks.length; b += BLOCK_STRIDE) {
    if (!blockVisible(blocks, b, top, bottom)) continue
    if (!found) out[0] = blocks[b]
    found = true
    out[1] = blocks[b + 1]
  }
  return out
}
