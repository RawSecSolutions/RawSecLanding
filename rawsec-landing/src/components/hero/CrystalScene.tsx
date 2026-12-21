'use client'

import { Canvas, useFrame } from '@react-three/fiber'
import { ContactShadows, Environment, Float, Lightformer, MeshTransmissionMaterial } from '@react-three/drei'
import { useEffect, useMemo, useRef } from 'react'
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

export type CrystalTheme = 'light' | 'dark'
/** «alta» en computador; «liviana» en celulares y tablets, con menos muestras de vidrio. */
export type CrystalQuality = 'alta' | 'liviana'

const QUALITY: Record<CrystalQuality, { samples: number; resolution: number; backside: boolean; dpr: [number, number]; shadow: number }> = {
  alta: { samples: 8, resolution: 1024, backside: true, dpr: [1, 1.75], shadow: 512 },
  liviana: { samples: 4, resolution: 512, backside: false, dpr: [1, 1.5], shadow: 256 },
}

type Palette = { background: string; letter: string; glow: string; glowIntensity: number; shadow: string; shadowOpacity: number; attenuation: string; attenuationDistance: number }

// Un cristal esmeralda en los dos modos: en claro, con la R casi blanca adentro.
const PALETTE: Record<CrystalTheme, Palette> = {
  light: { background: '#eef2ef', letter: '#ffffff', glow: '#c9f3df', glowIntensity: 0.5, shadow: '#0e1f17', shadowOpacity: 0.3, attenuation: '#1f9a6a', attenuationDistance: 1.9 },
  dark: { background: '#07110d', letter: '#4fcf9c', glow: '#2f9e74', glowIntensity: 0.35, shadow: '#000000', shadowOpacity: 0.7, attenuation: '#bfe9d6', attenuationDistance: 2.6 },
}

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

function useGeometries() {
  return useMemo(() => {
    const glassDepth = 0.8
    const glass = new THREE.ExtrudeGeometry(shapeFrom(offsetPolygon(HEXAGON, 4.5)), {
      depth: glassDepth,
      bevelEnabled: true,
      bevelThickness: 0.12,
      bevelSize: 0.09,
      bevelSegments: 5,
      curveSegments: 1,
    })
    glass.translate(0, 0, -glassDepth / 2)

    const letterDepth = 0.34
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

type PointerRef = React.MutableRefObject<{ x: number; y: number }>

function Crystal({ theme, still, pointer, quality }: { theme: CrystalTheme; still: boolean; pointer: PointerRef; quality: CrystalQuality }) {
  const group = useRef<THREE.Group>(null)
  const { glass, letter } = useGeometries()
  const colors = PALETTE[theme]
  const background = useMemo(() => new THREE.Color(colors.background), [colors.background])
  const q = QUALITY[quality]

  useFrame((state, delta) => {
    const g = group.current
    if (!g || still) return
    // Se mueve solo, despacio, y además sigue el mouse o el dedo.
    const t = state.clock.elapsedTime
    const targetY = -0.42 + Math.sin(t * 0.6) * 0.32 + pointer.current.x * 0.45
    const targetX = 0.06 + Math.sin(t * 0.8) * 0.05 - pointer.current.y * 0.25
    const k = 1 - Math.exp(-delta * 3)
    g.rotation.y += (targetY - g.rotation.y) * k
    g.rotation.x += (targetX - g.rotation.x) * k
  })

  return (
    <group ref={group} position={[0, 0.25, 0]} rotation={[0.06, -0.42, 0]}>
      <mesh geometry={letter}>
        <meshStandardMaterial color={colors.letter} emissive={colors.glow} emissiveIntensity={colors.glowIntensity} metalness={0.25} roughness={0.28} />
      </mesh>
      <mesh geometry={glass}>
        <MeshTransmissionMaterial
          background={background}
          backside={q.backside}
          backsideThickness={0.35}
          samples={q.samples}
          resolution={still ? 2048 : q.resolution}
          thickness={1.1}
          roughness={0.02}
          ior={1.45}
          chromaticAberration={0.03}
          anisotropy={0.1}
          distortion={0.02}
          distortionScale={0.2}
          temporalDistortion={0}
          clearcoat={1}
          attenuationDistance={colors.attenuationDistance}
          attenuationColor={colors.attenuation}
          color="#ffffff"
        />
      </mesh>
    </group>
  )
}

function Ready({ onReady }: { onReady: () => void }) {
  const frames = useRef(0)
  useFrame(() => {
    frames.current += 1
    if (frames.current === 3) onReady()
  })
  return null
}

export default function CrystalScene({
  theme,
  still,
  active,
  quality,
  onReady,
}: {
  theme: CrystalTheme
  still: boolean
  active: boolean
  quality: CrystalQuality
  onReady: () => void
}) {
  const pointer = useRef({ x: 0, y: 0 })
  const colors = PALETTE[theme]
  const q = QUALITY[quality]

  useEffect(() => {
    if (still) return
    const move = (event: PointerEvent) => {
      pointer.current.x = (event.clientX / window.innerWidth) * 2 - 1
      pointer.current.y = (event.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => window.removeEventListener('pointermove', move)
  }, [still])

  return (
    <Canvas
      className="crystal-canvas"
      frameloop={active ? 'always' : 'never'}
      dpr={q.dpr}
      camera={{ position: [0, 0.4, 7.4], fov: 34 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      aria-hidden="true"
    >
      <ambientLight intensity={0.35} />
      <directionalLight position={[3, 5, 4]} intensity={1.4} />
      <Float speed={still ? 0 : 1.2} rotationIntensity={still ? 0 : 0.25} floatIntensity={still ? 0 : 0.6} floatingRange={[-0.08, 0.08]}>
        <Crystal theme={theme} still={still} pointer={pointer} quality={quality} />
      </Float>
      <ContactShadows position={[0, -1.75, 0]} opacity={colors.shadowOpacity} scale={5} blur={2.4} far={3} resolution={q.shadow} color={colors.shadow} />
      <Environment resolution={256} frames={1}>
        <group rotation={[-Math.PI / 3, 0, 1]}>
          <Lightformer form="circle" intensity={4} rotation-x={Math.PI / 2} position={[0, 5, -9]} scale={2} />
          <Lightformer form="circle" intensity={2} rotation-y={Math.PI / 2} position={[-5, 1, -1]} scale={2} />
          <Lightformer form="circle" intensity={2} rotation-y={Math.PI / 2} position={[-5, -1, -1]} scale={2} />
          <Lightformer form="circle" intensity={2} rotation-y={-Math.PI / 2} position={[10, 1, 0]} scale={8} />
          <Lightformer form="ring" color={colors.glow} intensity={6} rotation-y={-Math.PI / 2} position={[-6, 2, 3]} scale={4} />
        </group>
      </Environment>
      <Ready onReady={onReady} />
    </Canvas>
  )
}
