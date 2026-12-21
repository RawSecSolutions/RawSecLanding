import { useMemo } from 'react'
import * as THREE from 'three'

/**
 * El símbolo Cristal-R en 3D: un hexágono de vidrio con la R adentro.
 * Las coordenadas salen del SVG del logo (viewBox 0 0 120 150, y hacia abajo).
 */

type Point = [number, number]

const SCALE = 1 / 45
const CENTER: Point = [60, 75]

const HEXAGON: Point[] = [[60, 6], [108, 40], [108, 110], [60, 144], [12, 110], [12, 40]]
// La R, con el mismo grosor de trazo que el logo (14) ya convertido en contornos.
const R_BODY: Point[] = [[39, 43], [74.9, 43], [87, 55.1], [87, 72.9], [74.9, 85], [53, 85], [53, 104], [39, 104]]
const R_HOLE: Point[] = [[53, 57], [69.1, 57], [73, 60.9], [73, 67.1], [69.1, 71], [53, 71]]
const R_LEG: Point[] = [[63.34, 73.48], [85.34, 99.48], [74.66, 108.52], [52.66, 82.52]]

const GLASS_OFFSET = 4.5
/** Alto del cristal en unidades de la escena, con el borde y el bisel: sirve para escalarlo a su caja. */
export const CRYSTAL_HEIGHT = ((144 - 6) + GLASS_OFFSET * 2) * SCALE + 0.24

function toVector([x, y]: Point): THREE.Vector2 {
  return new THREE.Vector2((x - CENTER[0]) * SCALE, -(y - CENTER[1]) * SCALE)
}

/** Corre cada lado de un polígono convexo hacia afuera y corta los lados vecinos. */
function offsetPolygon(points: Point[], distance: number): Point[] {
  const n = points.length
  let area = 0
  for (let i = 0; i < n; i++) {
    const [x1, y1] = points[i]
    const [x2, y2] = points[(i + 1) % n]
    area += x1 * y2 - x2 * y1
  }
  const sign = area > 0 ? -1 : 1
  const lines = points.map((p, i) => {
    const q = points[(i + 1) % n]
    const dx = q[0] - p[0]
    const dy = q[1] - p[1]
    const length = Math.hypot(dx, dy)
    const nx = (sign * dy) / length
    const ny = (-sign * dx) / length
    return { p: [p[0] + nx * distance, p[1] + ny * distance] as Point, d: [dx, dy] as Point }
  })
  return lines.map((line, i) => {
    const prev = lines[(i - 1 + n) % n]
    const [x1, y1] = prev.p
    const [dx1, dy1] = prev.d
    const [x2, y2] = line.p
    const [dx2, dy2] = line.d
    const det = dx1 * dy2 - dy1 * dx2
    const t = ((x2 - x1) * dy2 - (y2 - y1) * dx2) / det
    return [x1 + dx1 * t, y1 + dy1 * t] as Point
  })
}

function shapeFrom(points: Point[], holes: Point[][] = []): THREE.Shape {
  const shape = new THREE.Shape(points.map(toVector))
  holes.forEach(hole => shape.holes.push(new THREE.Path(hole.map(toVector))))
  return shape
}

export function useCrystalGeometry() {
  return useMemo(() => {
    const glassDepth = 0.72
    const glass = new THREE.ExtrudeGeometry(shapeFrom(offsetPolygon(HEXAGON, GLASS_OFFSET)), {
      depth: glassDepth,
      bevelEnabled: true,
      bevelThickness: 0.15,
      bevelSize: 0.12,
      bevelSegments: 8,
      curveSegments: 1,
    })
    glass.translate(0, 0, -glassDepth / 2)
    glass.computeVertexNormals()

    const letterDepth = 0.3
    const letter = new THREE.ExtrudeGeometry([shapeFrom(R_BODY, [R_HOLE]), shapeFrom(R_LEG)], {
      depth: letterDepth,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.025,
      bevelSegments: 3,
      curveSegments: 1,
    })
    letter.translate(0.07, 0, -letterDepth / 2)
    return { glass, letter }
  }, [])
}
