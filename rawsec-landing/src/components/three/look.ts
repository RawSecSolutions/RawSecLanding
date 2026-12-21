/**
 * Hacia dónde mira el cristal. Sin three.js, para poder probarlo aparte (tests/unit/look.test.ts).
 *
 * En computador mira siempre al mouse, esté donde esté en la ventana. En celular mira al dedo
 * mientras toca la pantalla y un rato después de soltarla; el dedo no toca la red.
 */

/** Ángulo máximo de giro: más allá la R se lee de lado. */
export const LOOK_MAX_DEG = 58
/** Cuánto sigue mirando al dedo después de soltar la pantalla, en milisegundos. */
export const TOUCH_HOLD_MS = 1500

export type Pointers = {
  mouse: { x: number; y: number; seen: boolean }
  /** `since`: cuándo empezó el toque. Sirve para fijar desde dónde se mide mientras la página hace scroll. */
  touch: { x: number; y: number; active: boolean; until: number; since: number }
}

/** A quién mira: al dedo si está tocando (o recién soltó), si no al mouse si ya se movió, si no a nadie. */
export function lookTarget(p: Pointers, now: number): { x: number; y: number; touch: boolean } | null {
  if (p.touch.active || now < p.touch.until) return { x: p.touch.x, y: p.touch.y, touch: true }
  if (p.mouse.seen) return { x: p.mouse.x, y: p.mouse.y, touch: false }
  return null
}

/**
 * La dirección (unitaria) en que debe apuntar el frente del cristal para mirar un punto que está
 * a (dx, dy) de su centro, en el plano del cristal (y hacia arriba). Mira a un punto un poco por
 * delante de la pantalla, a 1,6 veces su alto: así gira más cuando el punto está lejos.
 */
export function lookDirection(dx: number, dy: number, crystalHeight: number): [number, number, number] {
  const depth = Math.max(1e-6, crystalHeight * 1.6)
  const reach = depth * Math.tan((LOOK_MAX_DEG * Math.PI) / 180)
  const len = Math.hypot(dx, dy)
  if (len > reach) {
    dx *= reach / len
    dy *= reach / len
  }
  const norm = Math.hypot(dx, dy, depth)
  return [dx / norm, dy / norm, depth / norm]
}
