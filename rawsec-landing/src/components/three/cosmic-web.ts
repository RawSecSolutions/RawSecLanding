/**
 * La red cósmica: una espuma de hilos parecida a la estructura del universo a gran escala.
 * Los vacíos son celdas, los hilos son sus bordes y en cada cruce hay un cúmulo que brilla.
 *
 * Se arma una sola vez por tamaño de lienzo y con semilla fija, así siempre es la misma red.
 * Cómo: se reparten centros de vacíos en una grilla con ruido, se triangulan (Delaunay) y los
 * bordes de las celdas de Voronoi de esos centros son los hilos. Todo es O(n) u O(n log n)
 * salvo la triangulación, que con unos 150 puntos cuesta menos de un milisegundo.
 *
 * Las medidas van en unidades de la escena, en el plano de la red; `k` pasa de píxeles a unidades.
 */

export type WebPlan = {
  /** Ancho y alto visibles en el plano de la red. */
  width: number
  height: number
  /** Unidades de la escena por píxel CSS, en ese plano. */
  k: number
  /** Profundidad del plano de la red. */
  z: number
  /** «hero» se apaga abajo; «box» se apaga hacia los bordes. */
  mode: 'hero' | 'box'
  /** Distancia entre centros de vacíos, en píxeles. */
  cellPx: number
  seed: number
  /** Zona tranquila (en el plano): detrás del texto la red baja a menos de la mitad, para que se lea. */
  quiet?: { x0: number; y0: number; x1: number; y1: number } | null
}

export type WebLayout = {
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
  /** Tamaño en unidades de la escena (diámetro). */
  dotSize: Float32Array
  dotInt: Float32Array
  dotPhase: Float32Array
  /** Posición a lo largo de su hilo, o -1 si es de un cúmulo o del fondo. */
  dotT: Float32Array

  halos: number
  haloPos: Float32Array
  haloSize: Float32Array
  haloInt: Float32Array

  /** Grilla espacial de los tramos (CSR), para que el corte del mouse mire solo lo que tiene cerca. */
  grid: { x0: number; y0: number; cell: number; cols: number; rows: number; start: Int32Array; items: Int32Array }
}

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

function smooth(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

/** Triangulación de Delaunay (Bowyer–Watson). Devuelve los triángulos como índices de a tres. */
function delaunay(px: Float64Array, py: Float64Array, n: number): Int32Array {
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

  type Tri = { a: number; b: number; c: number; x: number; y: number; r2: number }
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
    return { a, b, c, x, y, r2: (ax - x) ** 2 + (ay - y) ** 2 }
  }

  let tris: Tri[] = [make(n, n + 1, n + 2)]
  for (let i = 0; i < n; i++) {
    const x = X[i]
    const y = Y[i]
    const keep: Tri[] = []
    const edges = new Map<number, [number, number, number]>()
    for (const t of tris) {
      if ((x - t.x) ** 2 + (y - t.y) ** 2 < t.r2) {
        for (const [u, v] of [
          [t.a, t.b],
          [t.b, t.c],
          [t.c, t.a],
        ]) {
          const key = u < v ? u * 100000 + v : v * 100000 + u
          const seen = edges.get(key)
          if (seen) seen[2]++
          else edges.set(key, [u, v, 1])
        }
      } else keep.push(t)
    }
    for (const [u, v, count] of edges.values()) if (count === 1) keep.push(make(u, v, i))
    tris = keep
  }
  const out: number[] = []
  for (const t of tris) out.push(t.a, t.b, t.c)
  return Int32Array.from(out)
}

/** Arma la red cósmica para un lienzo. Misma semilla y mismo tamaño: misma red. */
export function buildCosmicWeb(plan: WebPlan): WebLayout {
  const { width: W, height: H, k, z: zBase, mode } = plan
  const rand = random(plan.seed)
  const gauss = () => {
    // Suma de tres uniformes: casi una campana, sin logaritmos.
    return (rand() + rand() + rand() - 1.5) * 1.15
  }
  const S = plan.cellPx * k
  const halfW = W / 2
  const halfH = H / 2
  const margin = S * 1.3

  // 1. Centros de los vacíos: una grilla con ruido, con huecos y algunos centros de más,
  //    y racimos cerca de dos a cuatro supercúmulos, donde la red es más tupida.
  const clusters: [number, number][] = []
  const clusterCount = mode === 'box' ? 1 : 2 + Math.floor(rand() * 3)
  for (let i = 0; i < clusterCount; i++) {
    clusters.push(mode === 'box' ? [0, 0] : [(rand() - 0.5) * W * 0.85, (rand() - 0.5) * H * 0.8])
  }
  const seedsX: number[] = []
  const seedsY: number[] = []
  const cols = Math.ceil((W + 2 * margin) / S)
  const rows = Math.ceil((H + 2 * margin) / S)
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (rand() < 0.18) continue
      const x0 = -halfW - margin + c * S
      const y0 = -halfH - margin + r * S
      seedsX.push(x0 + (0.12 + rand() * 0.76) * S)
      seedsY.push(y0 + (0.12 + rand() * 0.76) * S)
      if (rand() < 0.16) {
        seedsX.push(x0 + rand() * S)
        seedsY.push(y0 + rand() * S)
      }
    }
  }
  for (const [cx, cy] of clusters) {
    const extra = 5 + Math.floor(rand() * 4)
    for (let i = 0; i < extra; i++) {
      seedsX.push(cx + gauss() * S * 1.1)
      seedsY.push(cy + gauss() * S * 1.1)
    }
  }
  const n = seedsX.length
  const tri = delaunay(Float64Array.from(seedsX), Float64Array.from(seedsY), n)
  const triCount = tri.length / 3

  // 2. Cúmulos: el centro de cada círculo de la triangulación. Brillan más cerca de un supercúmulo.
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
    nodeX[t] = x
    nodeY[t] = y
    nodeZ[t] = zBase + (rand() - 0.5) * 0.4
    let boost = 0
    for (const [qx, qy] of clusters) boost += Math.exp(-((x - qx) ** 2 + (y - qy) ** 2) / (2 * (S * 2.2) ** 2))
    nodeMass[t] = Math.min(1, 0.12 + 0.5 * rand() ** 2.4 + 0.65 * Math.min(1, boost))
    nodeOk[t] = 1
  }

  // 3. Hilos: el borde entre dos celdas vecinas une los centros de sus dos triángulos.
  const edgeTris = new Map<number, number>()
  const links: [number, number][] = []
  for (let t = 0; t < triCount; t++) {
    for (let e = 0; e < 3; e++) {
      const u = tri[t * 3 + e]
      const v = tri[t * 3 + ((e + 1) % 3)]
      const key = u < v ? u * 100000 + v : v * 100000 + u
      const other = edgeTris.get(key)
      if (other === undefined) edgeTris.set(key, t)
      else if (nodeOk[t] && nodeOk[other]) links.push([other, t])
    }
  }

  const quiet = plan.quiet
  const pad = 56 * k
  const calm = (x: number, y: number): number => {
    if (!quiet) return 1
    const dx = Math.max(quiet.x0 - x, 0, x - quiet.x1)
    const dy = Math.max(quiet.y0 - y, 0, y - quiet.y1)
    return 1 - 0.45 * (1 - smooth(0, pad, Math.hypot(dx, dy)))
  }
  const fade = (x: number, y: number): number => {
    if (mode === 'hero') return smooth(-halfH, -halfH + H * 0.14, y) * calm(x, y)
    return 1 - smooth(0.42, 0.98, Math.hypot(x / halfW, y / halfH))
  }
  const inView = (x: number, y: number, pad: number) => Math.abs(x) < halfW + pad && Math.abs(y) < halfH + pad

  const segBase: number[] = []
  const segInt: number[] = []
  const segFil: number[] = []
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

  for (const [i, j] of links) {
    const ax = nodeX[i]
    const ay = nodeY[i]
    const bx = nodeX[j]
    const by = nodeY[j]
    const len = Math.hypot(bx - ax, by - ay)
    if (len < S * 0.08 || len > S * 3) continue
    if (!inView(ax, ay, margin * 0.4) && !inView(bx, by, margin * 0.4)) continue
    const strength = Math.min(1, Math.max(0.1, (0.14 + 0.86 * Math.sqrt(nodeMass[i] * nodeMass[j])) * (0.7 + 0.6 * rand())))
    // Un poco curvo, como los hilos de verdad.
    const nx = -(by - ay) / len
    const ny = (bx - ax) / len
    const bend = (rand() - 0.5) * 0.24 * len
    const mx = (ax + bx) / 2 + nx * bend
    const my = (ay + by) / 2 + ny * bend
    const pieces = Math.min(63, Math.max(2, Math.ceil(len / (stepPx * k))))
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
    filStart.push(segFil.length)
    filCount.push(pieces)
    filLen.push(total)
    for (let p = 0; p < pieces; p++) {
      segBase.push(px[p], py[p], pz[p], px[p + 1], py[p + 1], pz[p + 1])
      // Más fuerte cerca de los cúmulos, más tenue a la mitad del hilo.
      const ua = p / pieces
      const ub = (p + 1) / pieces
      segInt.push(
        strength * (0.6 + 0.4 * (1 - Math.sin(Math.PI * ua))) * fade(px[p], py[p]),
        strength * (0.6 + 0.4 * (1 - Math.sin(Math.PI * ub))) * fade(px[p + 1], py[p + 1]),
      )
      segFil.push(f)
      segT0.push(cum[p])
      segT1.push(cum[p + 1])
    }
    // Galaxias a lo largo del hilo: más juntas y más anchas en los hilos fuertes.
    filDotStart.push(dotInt.length)
    const spacing = (16 - 9 * strength) * k
    const count = Math.max(1, Math.round(total / spacing))
    const spread = (0.8 + 2.6 * strength) * k
    for (let d = 0; d < count; d++) {
      const u = rand()
      const idx = Math.min(pieces - 1, Math.floor(u * pieces))
      const frac = u * pieces - idx
      const x = px[idx] + (px[idx + 1] - px[idx]) * frac
      const y = py[idx] + (py[idx + 1] - py[idx]) * frac
      const off = gauss() * spread
      const dx = x + nx * off
      const dy = y + ny * off
      dotPos.push(dx, dy, pz[idx] + (rand() - 0.5) * 0.06)
      dotSize.push((1.5 + rand() * 1.5 + strength) * k)
      dotInt.push(strength * (0.5 + 0.5 * rand()) * fade(dx, dy))
      dotPhase.push(rand())
      dotT.push(cum[idx] + (cum[idx + 1] - cum[idx]) * frac)
    }
    filDotCount.push(dotInt.length - filDotStart[f])
  }

  // 4. Cúmulos: un racimo de puntos en cada cruce y un brillo suave en los más grandes.
  const haloPos: number[] = []
  const haloSize: number[] = []
  const haloInt: number[] = []
  for (let t = 0; t < triCount; t++) {
    if (!nodeOk[t] || !inView(nodeX[t], nodeY[t], S * 0.5)) continue
    const m = nodeMass[t]
    const x = nodeX[t]
    const y = nodeY[t]
    const f = fade(x, y)
    if (f < 0.02) continue
    const count = Math.round(2 + m ** 1.5 * 20)
    const sigma = (2.2 + m * 7) * k
    for (let d = 0; d < count; d++) {
      const dx = x + gauss() * sigma
      const dy = y + gauss() * sigma
      dotPos.push(dx, dy, nodeZ[t] + (rand() - 0.5) * 0.05)
      dotSize.push((1.6 + rand() * 1.8 + m * 1.2) * k)
      dotInt.push((0.55 + 0.45 * rand()) * (0.45 + 0.55 * m) * f)
      dotPhase.push(rand())
      dotT.push(-1)
    }
    dotPos.push(x, y, nodeZ[t] + 0.02)
    dotSize.push((3 + m * 4.5) * k)
    dotInt.push((0.6 + 0.4 * m) * f)
    dotPhase.push(rand())
    dotT.push(-1)
    if (m > 0.72) {
      haloPos.push(x, y, nodeZ[t] - 0.02)
      haloSize.push((16 + m * 34) * k)
      haloInt.push(m * f)
    }
  }

  // 5. Estrellas sueltas en los vacíos, muy tenues.
  const field = Math.round((W * H) / (k * k * 3000))
  for (let i = 0; i < field; i++) {
    const x = (rand() - 0.5) * W * 1.06
    const y = (rand() - 0.5) * H * 1.06
    dotPos.push(x, y, zBase + (rand() - 0.5) * 0.5)
    dotSize.push((1 + rand() * 1.1) * k)
    dotInt.push((0.08 + 0.2 * rand()) * fade(x, y))
    dotPhase.push(rand())
    dotT.push(-1)
  }

  // 6. Grilla espacial de los tramos, para cortar sin recorrer todos.
  const segments = segFil.length
  const cell = 34 * k
  const x0 = -halfW - margin * 1.5
  const y0 = -halfH - margin * 1.5
  const gcols = Math.max(1, Math.ceil((W + margin * 3) / cell))
  const grows = Math.max(1, Math.ceil((H + margin * 3) / cell))
  const cellOf = (v: number, origin: number, max: number) => Math.min(max - 1, Math.max(0, Math.floor((v - origin) / cell)))
  const counts = new Int32Array(gcols * grows + 1)
  const ranges = new Int32Array(segments * 4)
  for (let s = 0; s < segments; s++) {
    const o = s * 6
    const c0 = cellOf(Math.min(segBase[o], segBase[o + 3]), x0, gcols)
    const c1 = cellOf(Math.max(segBase[o], segBase[o + 3]), x0, gcols)
    const r0 = cellOf(Math.min(segBase[o + 1], segBase[o + 4]), y0, grows)
    const r1 = cellOf(Math.max(segBase[o + 1], segBase[o + 4]), y0, grows)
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
    segments,
    segBase: Float32Array.from(segBase),
    segInt: Float32Array.from(segInt),
    segFil: Int32Array.from(segFil),
    segT0: Float32Array.from(segT0),
    segT1: Float32Array.from(segT1),
    filaments: filLen.length,
    filStart: Int32Array.from(filStart),
    filCount: Int32Array.from(filCount),
    filLen: Float32Array.from(filLen),
    filDotStart: Int32Array.from(filDotStart),
    filDotCount: Int32Array.from(filDotCount),
    dots: dotInt.length,
    dotPos: Float32Array.from(dotPos),
    dotSize: Float32Array.from(dotSize),
    dotInt: Float32Array.from(dotInt),
    dotPhase: Float32Array.from(dotPhase),
    dotT: Float32Array.from(dotT),
    halos: haloInt.length,
    haloPos: Float32Array.from(haloPos),
    haloSize: Float32Array.from(haloSize),
    haloInt: Float32Array.from(haloInt),
    grid: { x0, y0, cell, cols: gcols, rows: grows, start: counts, items },
  }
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
