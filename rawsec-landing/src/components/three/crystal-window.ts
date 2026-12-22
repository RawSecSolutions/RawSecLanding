/**
 * El recuadro de la ventana que ocupa un cristal. Sin three.js, para probarlo aparte
 * (tests/unit/crystal-window.test.ts).
 *
 * El vidrio necesita una copia de lo que tiene detrás para refractarlo, y three.js la saca de toda la
 * pantalla aunque el cristal ocupe una parte. Dibujándolo en su propio recuadro, la copia mide lo
 * que mide el recuadro: el costo pasa de O(pantalla) a O(cristal), con la misma imagen.
 */

/** Medidas del cristal en sus unidades, girado hacia cualquier lado: medio ancho (con la sombra), medio alto y fondo. */
const HALF_W = 1.45
const HALF_H = 1.83
const REACH_Z = 1.83
/** Cuánto se acerca al mouse y cuánto flota, más lo que el vidrio mira hacia afuera de su borde. */
const SWAY = 0.2
const REFRACTION = 0.35

export type Box = { w: number; h: number }

/**
 * Tamaño del recuadro en píxeles CSS, para un cristal con `unit` píxeles por unidad, a `offX` del
 * centro de la ventana. No depende del scroll: así la copia se crea una vez y no se rehace.
 * `depth` es la distancia de la cámara, en píxeles.
 */
export function crystalBox(unit: number, offX: number, viewH: number, depth: number): Box {
  // Lo que queda más cerca de la cámara se ve más grande y más lejos del centro de la ventana.
  const near = depth / Math.max(depth * 0.5, depth - REACH_Z * unit)
  const extra = (SWAY + REFRACTION) * unit
  return {
    w: 2 * (HALF_W * unit * near + Math.abs(offX) * (near - 1) + extra),
    h: 2 * (HALF_H * unit * near + (viewH / 2) * (near - 1) + extra),
  }
}

/** El recuadro en píxeles del lienzo (enteros), centrado en (cx, cy) de la ventana, y hacia abajo. */
export function crystalRect(box: Box, cx: number, cy: number, dpr: number, out: { x: number; y: number; w: number; h: number }) {
  out.w = Math.ceil(box.w * dpr)
  out.h = Math.ceil(box.h * dpr)
  out.x = Math.round(cx * dpr - out.w / 2)
  out.y = Math.round(cy * dpr - out.h / 2)
  return out
}
