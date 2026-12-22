/**
 * La red cósmica: una espuma de hilos parecida a la estructura del universo a gran escala.
 * Los vacíos son celdas, los hilos son sus bordes y en cada cruce hay un cúmulo que brilla.
 *
 * Cubre toda la página, de arriba abajo. Las medidas van en píxeles CSS de la página:
 * x va de -ancho/2 a ancho/2 e y va de 0 (arriba) a -alto (abajo). La profundidad (z) va en
 * unidades de la escena.
 *
 * Siempre es la misma red: cada pieza saca su azar de su propio lugar (la celda de la grilla,
 * el cúmulo, los dos extremos del hilo) y no de una sola tira de números. Así, si la página se
 * alarga, lo de arriba queda igual y solo aparece red nueva abajo.
 *
 * Cómo: se reparten centros de vacíos en una grilla con ruido, se triangulan (Delaunay) y los
 * bordes de las celdas de Voronoi de esos centros son los hilos.
 */

import { orderByHeight } from './web-order'

export type Rect = { x0: number; y0: number; x1: number; y1: number }
/** Una zona tranquila: cuánto baja la red ahí (0,45 = queda al 55 %). */
export type QuietRect = Rect & { amount?: number }

/** Lo que baja la red detrás de un texto si no se dice otra cosa (en la portada). */
export const QUIET_AMOUNT = 0.45

export type WebPlan = {
  /** Ancho y alto de la página, en píxeles CSS. */
  width: number
  height: number
  /** Profundidad del plano de la red, en unidades de la escena. */
  z: number
  /** Distancia entre centros de vacíos, en píxeles. */
  cellPx: number
  seed: number
  /** Zonas tranquilas (detrás de los textos): ahí la red baja, para que se lean. */
  quiet?: QuietRect[]
  /** Dónde poner un supercúmulo a propósito (detrás de los cristales). */
  hints?: [number, number][]
}

export type WebLayout = {
  width: number
  height: number
  segments: number
  /** Puntas de cada tramo de hilo: x, y, z, x, y, z. No cambia: de aquí se restaura al regenerar. */
  segBase: Float32Array
  /** Intensidad (0 a 1) en cada punta del tramo. */
  segInt: Float32Array
  /** A qué hilo pertenece cada tramo y dónde empieza y termina, medido a lo largo del hilo. */
  segFil: Int32Array
  segT0: Float32Array
  segT1: Float32Array

  filaments: number
  filStart: Int32Array
  filCount: Int32Array
  filLen: Float32Array
  filDotStart: Int32Array
  filDotCount: Int32Array

  dots: number
  dotPos: Float32Array
  /** Tamaño en píxeles (diámetro). */
  dotSize: Float32Array
  dotInt: Float32Array
  dotPhase: Float32Array
  /** Posición a lo largo de su hilo, o -1 si es de un cúmulo o del fondo. */
  dotT: Float32Array

  halos: number
  haloPos: Float32Array
  haloSize: Float32Array
  haloInt: Float32Array

  /** Los tramos, los puntos y los brillos van de arriba hacia abajo, en bloques (web-order.ts): se dibujan solo los que se ven. */
  segBlocks: Float64Array
  dotBlocks: Float64Array
  haloBlocks: Float64Array

  /** Grilla espacial de los tramos (CSR), para que el corte del mouse mire solo lo que tiene cerca. */
  grid: { x0: number; y0: number; cell: number; cols: number; rows: number; start: Int32Array; items: Int32Array }
}

/** Generador de azar con semilla (mulberry32). */
function random(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Mezcla enteros en una semilla: el mismo lugar da siempre el mismo azar. */
function hash(seed: number, kind: number, a = 0, b = 0, c = 0, d = 0): number {
  let h = (seed ^ Math.imul(kind + 1, 0x9e3779b1)) >>> 0
  for (const v of [a, b, c, d]) {
    h = Math.imul(h ^ (v | 0), 0x85ebca6b)
    h ^= h >>> 13
    h = Math.imul(h, 0xc2b2ae35)
    h ^= h >>> 16
  }
  return h >>> 0
}

/** Pasa una posición a enteros (cuartos de píxel), para usarla de semilla. */
const q = (v: number) => Math.round(v * 4)

function smooth(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

/**
 * Triangulación de Delaunay (Bowyer–Watson). Devuelve los triángulos como índices de a tres.
 * Recorre los puntos de arriba hacia abajo y da por cerrados los triángulos cuyo círculo ya
 * quedó entero arriba: así cada punto se compara con una franja y no con toda la página.
 */
export function delaunay(px: Float64Array, py: Float64Array, n: number): Int32Array {
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (let i = 0; i < n; i++) {
    minX = Math.min(minX, px[i])
    minY = Math.min(minY, py[i])
    maxX = Math.max(maxX, px[i])
    maxY = Math.max(maxY, py[i])
  }
  const span = Math.max(maxX - minX, maxY - minY) * 20
  const cx = (minX + maxX) / 2
  const cy = (minY + maxY) / 2
  // Tres puntos extra que encierran a todos: el «súper triángulo».
  const X = new Float64Array(n + 3)
  const Y = new Float64Array(n + 3)
  X.set(px.subarray(0, n))
  Y.set(py.subarray(0, n))
  X[n] = cx - span
  Y[n] = cy - span
  X[n + 1] = cx + span
  Y[n + 1] = cy - span
  X[n + 2] = cx
  Y[n + 2] = cy + span

  type Tri = { a: number; b: number; c: number; x: number; y: number; r2: number; low: number }
  const make = (a: number, b: number, c: number): Tri => {
    const ax = X[a]
    const ay = Y[a]
    const bx = X[b]
    const by = Y[b]
    const qx = X[c]
    const qy = Y[c]
    const d = 2 * (ax * (by - qy) + bx * (qy - ay) + qx * (ay - by))
    const a2 = ax * ax + ay * ay
    const b2 = bx * bx + by * by
    const c2 = qx * qx + qy * qy
    const x = (a2 * (by - qy) + b2 * (qy - ay) + c2 * (ay - by)) / d
    const y = (a2 * (qx - bx) + b2 * (ax - qx) + c2 * (bx - ax)) / d
    const r2 = (ax - x) ** 2 + (ay - y) ** 2
    // Lo más bajo que alcanza su círculo; los que tocan el súper triángulo nunca se cierran.
    const low = a >= n || b >= n || c >= n ? -Infinity : y - Math.sqrt(r2)
    return { a, b, c, x, y, r2, low }
  }

  const order = Array.from({ length: n }, (_, i) => i).sort((i, j) => Y[j] - Y[i] || X[i] - X[j])
  const done: Tri[] = []
  let open: Tri[] = [make(n, n + 1, n + 2)]
  const edges = new Map<number, [number, number, number]>()
  for (const i of order) {
    const x = X[i]
    const y = Y[i]
    const keep: Tri[] = []
    edges.clear()
    for (const t of open) {
      if (t.low > y + 1e-9) {
        // Su círculo quedó entero arriba de este punto, y los que vienen están más abajo.
        done.push(t)
        continue
      }
      if ((x - t.x) ** 2 + (y - t.y) ** 2 < t.r2) {
        for (const [u, v] of [
          [t.a, t.b],
          [t.b, t.c],
          [t.c, t.a],
        ]) {
          const key = u < v ? u * 100003 + v : v * 100003 + u
          const seen = edges.get(key)
          if (seen) seen[2]++
          else edges.set(key, [u, v, 1])
        }
      } else keep.push(t)
    }
    for (const [u, v, count] of edges.values()) if (count === 1) keep.push(make(u, v, i))
    open = keep
  }
  const out: number[] = []
  for (const t of done) out.push(t.a, t.b, t.c)
  for (const t of open) out.push(t.a, t.b, t.c)
  return Int32Array.from(out)
}

/** Alto de cada franja de la página con chance de tener un supercúmulo. */
const CLUSTER_BAND = 760
/** Lado de las celdas donde se reparten las estrellas sueltas. */
const STAR_CELL = 160

/** Arma la red cósmica para una página. Misma semilla y mismo ancho: misma red. */
export function buildCosmicWeb(plan: WebPlan): WebLayout {
  const { width: W, height: H, z: zBase, seed } = plan
  const S = plan.cellPx
  const halfW = W / 2
  const margin = S * 1.3
  const gaussOf = (rand: () => number) => (rand() + rand() + rand() - 1.5) * 1.15

  // 1. Supercúmulos: casi uno por franja, más los que se piden (detrás de los cristales).
  const clusters: [number, number][] = []
  const clusterSeeds: [number, number, number][] = []
  const bands = Math.ceil(H / CLUSTER_BAND)
  for (let b = 0; b < bands; b++) {
    const rand = random(hash(seed, 2, b))
    if (rand() > 0.82) continue
    clusters.push([(rand() - 0.5) * W * 0.85, -(b + 0.1 + rand() * 0.8) * CLUSTER_BAND])
    clusterSeeds.push([clusters[clusters.length - 1][0], clusters[clusters.length - 1][1], hash(seed, 3, b)])
  }
  for (const [hx, hy] of plan.hints ?? []) {
    clusters.push([hx, hy])
    clusterSeeds.push([hx, hy, hash(seed, 4, q(hx), q(hy))])
  }

  // 2. Centros de los vacíos: una grilla con ruido, con huecos y algunos centros de más, y
  //    racimos alrededor de cada supercúmulo, donde la red es más tupida.
  const seedsX: number[] = []
  const seedsY: number[] = []
  const cols = Math.ceil((W + 2 * margin) / S)
  const rowFirst = -Math.ceil(margin / S)
  const rowLast = Math.ceil((H + margin) / S)
  for (let r = rowFirst; r < rowLast; r++) {
    for (let c = 0; c < cols; c++) {
      const rand = random(hash(seed, 1, c, r))
      if (rand() < 0.18) continue
      const x0 = -halfW - margin + c * S
      const y0 = -r * S
      seedsX.push(x0 + (0.12 + rand() * 0.76) * S)
      seedsY.push(y0 - (0.12 + rand() * 0.76) * S)
      if (rand() < 0.16) {
        seedsX.push(x0 + rand() * S)
        seedsY.push(y0 - rand() * S)
      }
    }
  }
  for (const [cx, cy, h] of clusterSeeds) {
    const rand = random(h)
    const extra = 5 + Math.floor(rand() * 4)
    for (let i = 0; i < extra; i++) {
      seedsX.push(cx + gaussOf(rand) * S * 1.1)
      seedsY.push(cy + gaussOf(rand) * S * 1.1)
    }
  }
  const n = seedsX.length
  const tri = delaunay(Float64Array.from(seedsX), Float64Array.from(seedsY), n)
  const triCount = tri.length / 3

  // 3. Cúmulos: el centro de cada círculo de la triangulación. Brillan más cerca de un supercúmulo.
  const nodeX = new Float64Array(triCount)
  const nodeY = new Float64Array(triCount)
  const nodeZ = new Float64Array(triCount)
  const nodeMass = new Float64Array(triCount)
  const nodeOk = new Uint8Array(triCount)
  for (let t = 0; t < triCount; t++) {
    const a = tri[t * 3]
    const b = tri[t * 3 + 1]
    const c = tri[t * 3 + 2]
    if (a >= n || b >= n || c >= n) continue
    const ax = seedsX[a]
    const ay = seedsY[a]
    const bx = seedsX[b]
    const by = seedsY[b]
    const cx = seedsX[c]
    const cy = seedsY[c]
    const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by))
    if (Math.abs(d) < 1e-9) continue
    const a2 = ax * ax + ay * ay
    const b2 = bx * bx + by * by
    const c2 = cx * cx + cy * cy
    const x = (a2 * (by - cy) + b2 * (cy - ay) + c2 * (ay - by)) / d
    const y = (a2 * (cx - bx) + b2 * (ax - cx) + c2 * (bx - ax)) / d
    const rand = random(hash(seed, 5, q(x), q(y)))
    nodeX[t] = x
    nodeY[t] = y
    nodeZ[t] = zBase + (rand() - 0.5) * 0.4
    let boost = 0
    for (const [qx, qy] of clusters) boost += Math.exp(-((x - qx) ** 2 + (y - qy) ** 2) / (2 * (S * 2.2) ** 2))
    nodeMass[t] = Math.min(1, 0.12 + 0.5 * rand() ** 2.4 + 0.65 * Math.min(1, boost))
    nodeOk[t] = 1
  }

  // 4. Hilos: el borde entre dos celdas vecinas une los centros de sus dos triángulos.
  const edgeTris = new Map<number, number>()
  const links: [number, number][] = []
  for (let t = 0; t < triCount; t++) {
    for (let e = 0; e < 3; e++) {
      const u = tri[t * 3 + e]
      const v = tri[t * 3 + ((e + 1) % 3)]
      const key = u < v ? u * 100003 + v : v * 100003 + u
      const other = edgeTris.get(key)
      if (other === undefined) edgeTris.set(key, t)
      else if (nodeOk[t] && nodeOk[other]) links.push([other, t])
    }
  }

  // Detrás de los textos la red baja, con un borde suave, para que se lean.
  const quiet = plan.quiet ?? []
  const pad = 56
  const calm = (x: number, y: number): number => {
    let drop = 0
    for (const r of quiet) {
      const dx = Math.max(r.x0 - x, 0, x - r.x1)
      const dy = Math.max(r.y0 - y, 0, y - r.y1)
      if (dx >= pad || dy >= pad) continue
      drop = Math.max(drop, (r.amount ?? QUIET_AMOUNT) * (1 - smooth(0, pad, Math.hypot(dx, dy))))
    }
    return 1 - drop
  }
  const inView = (x: number, y: number, extra: number) => Math.abs(x) < halfW + extra && y < extra && y > -H - extra

  const segBase: number[] = []
  const segInt: number[] = []
  const segT0: number[] = []
  const segT1: number[] = []
  const filStart: number[] = []
  const filCount: number[] = []
  const filLen: number[] = []
  const filDotStart: number[] = []
  const filDotCount: number[] = []
  const dotPos: number[] = []
  const dotSize: number[] = []
  const dotInt: number[] = []
  const dotPhase: number[] = []
  const dotT: number[] = []

  const stepPx = 13
  const px = new Float64Array(64)
  const py = new Float64Array(64)
  const pz = new Float64Array(64)
  const cum = new Float64Array(64)

  for (const [first, second] of links) {
    // Siempre en el mismo orden, así el hilo sale igual venga de donde venga.
    const swap = q(nodeY[first]) < q(nodeY[second]) || (q(nodeY[first]) === q(nodeY[second]) && q(nodeX[first]) > q(nodeX[second]))
    const i = swap ? second : first
    const j = swap ? first : second
    const ax = nodeX[i]
    const ay = nodeY[i]
    const bx = nodeX[j]
    const by = nodeY[j]
    const len = Math.hypot(bx - ax, by - ay)
    if (len < S * 0.08 || len > S * 3) continue
    if (!inView(ax, ay, margin * 0.4) && !inView(bx, by, margin * 0.4)) continue
    const rand = random(hash(seed, 6, q(ax), q(ay), q(bx), q(by)))
    const strength = Math.min(1, Math.max(0.1, (0.14 + 0.86 * Math.sqrt(nodeMass[i] * nodeMass[j])) * (0.7 + 0.6 * rand())))
    // Un poco curvo, como los hilos de verdad.
    const nx = -(by - ay) / len
    const ny = (bx - ax) / len
    const bend = (rand() - 0.5) * 0.24 * len
    const mx = (ax + bx) / 2 + nx * bend
    const my = (ay + by) / 2 + ny * bend
    const pieces = Math.min(63, Math.max(2, Math.ceil(len / stepPx)))
    for (let p = 0; p <= pieces; p++) {
      const u = p / pieces
      const w0 = (1 - u) * (1 - u)
      const w1 = 2 * u * (1 - u)
      const w2 = u * u
      px[p] = w0 * ax + w1 * mx + w2 * bx
      py[p] = w0 * ay + w1 * my + w2 * by
      pz[p] = nodeZ[i] + (nodeZ[j] - nodeZ[i]) * u
      cum[p] = p === 0 ? 0 : cum[p - 1] + Math.hypot(px[p] - px[p - 1], py[p] - py[p - 1])
    }
    const total = cum[pieces]
    const f = filLen.length
    filStart.push(segT0.length)
    filCount.push(pieces)
    filLen.push(total)
    for (let p = 0; p < pieces; p++) {
      segBase.push(px[p], py[p], pz[p], px[p + 1], py[p + 1], pz[p + 1])
      // Más fuerte cerca de los cúmulos, más tenue a la mitad del hilo.
      const ua = p / pieces
      const ub = (p + 1) / pieces
      segInt.push(
        strength * (0.6 + 0.4 * (1 - Math.sin(Math.PI * ua))) * calm(px[p], py[p]),
        strength * (0.6 + 0.4 * (1 - Math.sin(Math.PI * ub))) * calm(px[p + 1], py[p + 1]),
      )
      segT0.push(cum[p])
      segT1.push(cum[p + 1])
    }
    // Galaxias a lo largo del hilo: más juntas y más anchas en los hilos fuertes.
    filDotStart.push(dotInt.length)
    const spacing = 16 - 9 * strength
    const count = Math.max(1, Math.round(total / spacing))
    const spread = 0.8 + 2.6 * strength
    for (let d = 0; d < count; d++) {
      const u = rand()
      const idx = Math.min(pieces - 1, Math.floor(u * pieces))
      const frac = u * pieces - idx
      const x = px[idx] + (px[idx + 1] - px[idx]) * frac
      const y = py[idx] + (py[idx + 1] - py[idx]) * frac
      const off = gaussOf(rand) * spread
      const dx = x + nx * off
      const dy = y + ny * off
      dotPos.push(dx, dy, pz[idx] + (rand() - 0.5) * 0.06)
      dotSize.push(1.5 + rand() * 1.5 + strength)
      dotInt.push(strength * (0.5 + 0.5 * rand()) * calm(dx, dy))
      dotPhase.push(rand())
      dotT.push(cum[idx] + (cum[idx + 1] - cum[idx]) * frac)
    }
    filDotCount.push(dotInt.length - filDotStart[f])
  }

  // 5. Cúmulos: un racimo de puntos en cada cruce y un brillo suave en los más grandes.
  const haloPos: number[] = []
  const haloSize: number[] = []
  const haloInt: number[] = []
  for (let t = 0; t < triCount; t++) {
    if (!nodeOk[t] || !inView(nodeX[t], nodeY[t], S * 0.5)) continue
    const m = nodeMass[t]
    const x = nodeX[t]
    const y = nodeY[t]
    const f = calm(x, y)
    const rand = random(hash(seed, 7, q(x), q(y)))
    const count = Math.round(2 + m ** 1.5 * 20)
    const sigma = 2.2 + m * 7
    for (let d = 0; d < count; d++) {
      const dx = x + gaussOf(rand) * sigma
      const dy = y + gaussOf(rand) * sigma
      dotPos.push(dx, dy, nodeZ[t] + (rand() - 0.5) * 0.05)
      dotSize.push(1.6 + rand() * 1.8 + m * 1.2)
      dotInt.push((0.55 + 0.45 * rand()) * (0.45 + 0.55 * m) * f)
      dotPhase.push(rand())
      dotT.push(-1)
    }
    dotPos.push(x, y, nodeZ[t] + 0.02)
    dotSize.push(3 + m * 4.5)
    dotInt.push((0.6 + 0.4 * m) * f)
    dotPhase.push(rand())
    dotT.push(-1)
    if (m > 0.72) {
      haloPos.push(x, y, nodeZ[t] - 0.02)
      haloSize.push(16 + m * 34)
      haloInt.push(m * f)
    }
  }

  // 6. Estrellas sueltas en los vacíos, muy tenues: unas ocho por celda de 160 px.
  const starCols = Math.ceil(W / STAR_CELL)
  const starRows = Math.ceil(H / STAR_CELL)
  for (let r = 0; r < starRows; r++) {
    for (let c = 0; c < starCols; c++) {
      const rand = random(hash(seed, 8, c, r))
      const count = 8 + (rand() < 0.53 ? 1 : 0)
      for (let i = 0; i < count; i++) {
        const x = -halfW + (c + rand()) * STAR_CELL
        const y = -(r + rand()) * STAR_CELL
        if (x > halfW || y < -H) {
          // Se gastan los mismos números que una estrella dibujada: así las demás de la celda no cambian.
          for (let skip = 0; skip < 4; skip++) rand()
          continue
        }
        dotPos.push(x, y, zBase + (rand() - 0.5) * 0.5)
        dotSize.push(1 + rand() * 1.1)
        dotInt.push((0.08 + 0.2 * rand()) * calm(x, y))
        dotPhase.push(rand())
        dotT.push(-1)
      }
    }
  }

  // 7. De arriba hacia abajo, en bloques: cada cuadro dibuja solo los que toca la ventana.
  const sorted = sortWeb({ segBase, segInt, segT0, segT1, filStart, filCount, filLen, filDotStart, filDotCount, dotPos, dotSize, dotInt, dotPhase, dotT, haloPos, haloSize, haloInt })

  // 8. Grilla espacial de los tramos, para cortar sin recorrer todos.
  const base = sorted.segBase
  const segments = sorted.segments
  const cell = 34
  const x0 = -halfW - margin * 1.5
  const y0 = -H - margin * 1.5
  const gcols = Math.max(1, Math.ceil((W + margin * 3) / cell))
  const grows = Math.max(1, Math.ceil((H + margin * 3) / cell))
  const cellOf = (v: number, origin: number, max: number) => Math.min(max - 1, Math.max(0, Math.floor((v - origin) / cell)))
  const counts = new Int32Array(gcols * grows + 1)
  const ranges = new Int32Array(segments * 4)
  for (let s = 0; s < segments; s++) {
    const o = s * 6
    const c0 = cellOf(Math.min(base[o], base[o + 3]), x0, gcols)
    const c1 = cellOf(Math.max(base[o], base[o + 3]), x0, gcols)
    const r0 = cellOf(Math.min(base[o + 1], base[o + 4]), y0, grows)
    const r1 = cellOf(Math.max(base[o + 1], base[o + 4]), y0, grows)
    ranges.set([c0, c1, r0, r1], s * 4)
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) counts[r * gcols + c + 1]++
  }
  for (let i = 1; i < counts.length; i++) counts[i] += counts[i - 1]
  const fill = counts.slice(0, gcols * grows)
  const items = new Int32Array(counts[gcols * grows])
  for (let s = 0; s < segments; s++) {
    const [c0, c1, r0, r1] = ranges.subarray(s * 4, s * 4 + 4)
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) items[fill[r * gcols + c]++] = s
  }

  return {
    width: W,
    height: H,
    ...sorted,
    grid: { x0, y0, cell, cols: gcols, rows: grows, start: counts, items },
  }
}

type RawWeb = Record<
  | 'segBase' | 'segInt' | 'segT0' | 'segT1'
  | 'filStart' | 'filCount' | 'filLen' | 'filDotStart' | 'filDotCount'
  | 'dotPos' | 'dotSize' | 'dotInt' | 'dotPhase' | 'dotT'
  | 'haloPos' | 'haloSize' | 'haloInt',
  number[]
>

/** Copia `count` elementos de `size` números, desde `from` en `source` hasta `to` en `target`. */
function copy(target: Float32Array, to: number, source: number[], from: number, count: number, size: number) {
  for (let i = 0; i < count * size; i++) target[to * size + i] = source[from * size + i]
}

/**
 * La misma red, con sus piezas ordenadas de arriba hacia abajo. Los tramos de un hilo siguen juntos
 * y en su orden, y sus galaxias también (el cuchillo cuenta con eso).
 */
function sortWeb(raw: RawWeb): Omit<WebLayout, 'width' | 'height' | 'grid'> {
  const segments = raw.segT0.length
  const filaments = raw.filLen.length
  const dots = raw.dotInt.length
  const halos = raw.haloInt.length

  const tops = new Float64Array(filaments)
  const bottoms = new Float64Array(filaments)
  for (let f = 0; f < filaments; f++) {
    let top = -Infinity
    let bottom = Infinity
    for (let s = raw.filStart[f]; s < raw.filStart[f] + raw.filCount[f]; s++) {
      top = Math.max(top, raw.segBase[s * 6 + 1], raw.segBase[s * 6 + 4])
      bottom = Math.min(bottom, raw.segBase[s * 6 + 1], raw.segBase[s * 6 + 4])
    }
    tops[f] = top
    bottoms[f] = bottom
  }
  const lines = orderByHeight(tops, bottoms, raw.filCount)
  const out = {
    segments,
    segBase: new Float32Array(segments * 6),
    segInt: new Float32Array(segments * 2),
    segFil: new Int32Array(segments),
    segT0: new Float32Array(segments),
    segT1: new Float32Array(segments),
    filaments,
    filStart: new Int32Array(filaments),
    filCount: new Int32Array(filaments),
    filLen: new Float32Array(filaments),
    filDotStart: new Int32Array(filaments),
    filDotCount: new Int32Array(filaments),
    dots,
    dotPos: new Float32Array(dots * 3),
    dotSize: new Float32Array(dots),
    dotInt: new Float32Array(dots),
    dotPhase: new Float32Array(dots),
    dotT: new Float32Array(dots),
    halos,
    haloPos: new Float32Array(halos * 3),
    haloSize: new Float32Array(halos),
    haloInt: new Float32Array(halos),
    segBlocks: lines.blocks,
  }
  const place = new Int32Array(filaments)
  let at = 0
  for (let f = 0; f < filaments; f++) {
    const old = lines.order[f]
    const from = raw.filStart[old]
    const count = raw.filCount[old]
    place[old] = f
    out.filStart[f] = at
    out.filCount[f] = count
    out.filLen[f] = raw.filLen[old]
    copy(out.segBase, at, raw.segBase, from, count, 6)
    copy(out.segInt, at, raw.segInt, from, count, 2)
    copy(out.segT0, at, raw.segT0, from, count, 1)
    copy(out.segT1, at, raw.segT1, from, count, 1)
    out.segFil.fill(f, at, at + count)
    at += count
  }

  // Las galaxias de un hilo van juntas; los puntos de los cúmulos y las estrellas, de a uno. Los
  // puntos de los hilos están primero, hilo por hilo, y después todos los sueltos.
  const loose = filaments ? raw.filDotStart[filaments - 1] + raw.filDotCount[filaments - 1] : 0
  const pieces = filaments + dots - loose
  const first = (piece: number) => (piece < filaments ? raw.filDotStart[piece] : loose + piece - filaments)
  const counts = new Int32Array(pieces).fill(1)
  const dotTops = new Float64Array(pieces)
  const dotBottoms = new Float64Array(pieces)
  for (let piece = 0; piece < pieces; piece++) {
    if (piece < filaments) counts[piece] = raw.filDotCount[piece]
    let top = -Infinity
    let bottom = Infinity
    for (let d = first(piece); d < first(piece) + counts[piece]; d++) {
      top = Math.max(top, raw.dotPos[d * 3 + 1])
      bottom = Math.min(bottom, raw.dotPos[d * 3 + 1])
    }
    dotTops[piece] = top
    dotBottoms[piece] = bottom
  }
  const points = orderByHeight(dotTops, dotBottoms, counts)
  at = 0
  for (const piece of points.order) {
    const from = first(piece)
    const count = counts[piece]
    if (piece < filaments) {
      out.filDotStart[place[piece]] = at
      out.filDotCount[place[piece]] = count
    }
    copy(out.dotPos, at, raw.dotPos, from, count, 3)
    copy(out.dotSize, at, raw.dotSize, from, count, 1)
    copy(out.dotInt, at, raw.dotInt, from, count, 1)
    copy(out.dotPhase, at, raw.dotPhase, from, count, 1)
    copy(out.dotT, at, raw.dotT, from, count, 1)
    at += count
  }

  const haloY = raw.haloInt.map((_, h) => raw.haloPos[h * 3 + 1])
  const glows = orderByHeight(haloY, haloY, new Int32Array(halos).fill(1))
  glows.order.forEach((old, h) => {
    copy(out.haloPos, h, raw.haloPos, old, 1, 3)
    copy(out.haloSize, h, raw.haloSize, old, 1, 1)
    copy(out.haloInt, h, raw.haloInt, old, 1, 1)
  })
  return { ...out, dotBlocks: points.blocks, haloBlocks: glows.blocks }
}

/** Los arreglos de la red, para mandarlos de un hilo a otro sin copiarlos. */
export function layoutBuffers(layout: WebLayout): ArrayBuffer[] {
  const out: ArrayBuffer[] = []
  for (const value of Object.values(layout)) if (ArrayBuffer.isView(value)) out.push(value.buffer as ArrayBuffer)
  out.push(layout.grid.start.buffer as ArrayBuffer, layout.grid.items.buffer as ArrayBuffer)
  return out
}

/** Dónde se cruzan dos tramos (a-b y c-d). Devuelve la fracción sobre c-d, o -1 si no se cruzan. */
export function crossing(ax: number, ay: number, bx: number, by: number, cx: number, cy: number, dx: number, dy: number): number {
  const rx = bx - ax
  const ry = by - ay
  const sx = dx - cx
  const sy = dy - cy
  const denom = rx * sy - ry * sx
  if (Math.abs(denom) < 1e-12) return -1
  const qx = cx - ax
  const qy = cy - ay
  const u = (qx * sy - qy * sx) / denom
  const v = (qx * ry - qy * rx) / denom
  return u >= 0 && u <= 1 && v >= 0 && v <= 1 ? v : -1
}

/** La fracción sobre a-b del mismo cruce. */
export function crossingOnKnife(ax: number, ay: number, bx: number, by: number, cx: number, cy: number, dx: number, dy: number): number {
  const rx = bx - ax
  const ry = by - ay
  const sx = dx - cx
  const sy = dy - cy
  const denom = rx * sy - ry * sx
  if (Math.abs(denom) < 1e-12) return 0
  return ((cx - ax) * sy - (cy - ay) * sx) / denom
}
