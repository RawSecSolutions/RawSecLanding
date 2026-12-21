'use client'

import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, PerformanceMonitor } from '@react-three/drei'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js'
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js'
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js'
import type { StageTier, ThemeName } from './capability'
import { CRYSTAL_HEIGHT, useCrystalGeometry } from './crystal-geometry'

/**
 * La escena 3D de la marca. Atrás, la misma grilla de puntos del fondo de la página, alineada
 * al píxel. Encima, una red de partículas en profundidad que el mouse y el dedo empujan.
 * Adelante, el cristal de vidrio con la R adentro, que refracta la grilla y la red.
 *
 * «hero»: el lienzo cubre toda la portada y el cristal se ubica sobre `anchor`.
 * «box»: el lienzo llena su caja y el cristal va al centro (llamado final e imágenes fijas).
 */

export type StageMode = 'hero' | 'box'

/** Igual que la grilla del fondo en globals.css: un punto de 1 px de radio cada 24 px. */
const DOT_SPACING = 24

type Palette = {
  bg: string
  dot: string
  net: string
  env: string
  floor: string
  core: string
  coreEmissive: string
  coreIntensity: number
  attenuation: string
  attenuationDistance: number
  glassGlow: number
  shadow: string
  shadowOpacity: number
  pointStrength: number
  lineStrength: number
}

const PALETTE: Record<ThemeName, Palette> = {
  light: {
    bg: '#eef2ef', dot: '#d2dbd5', net: '#0a6a4b', env: '#f3f6f4', floor: '#1d2b24',
    core: '#0a6a4b', coreEmissive: '#1f9a6a', coreIntensity: 0.12,
    attenuation: '#cdeede', attenuationDistance: 2.4, glassGlow: 0,
    shadow: '#0e1f17', shadowOpacity: 0.2,
    pointStrength: 1, lineStrength: 1.2,
  },
  dark: {
    bg: '#07110d', dot: '#1c2822', net: '#4fcf9c', env: '#0b1712', floor: '#000000',
    core: '#4fcf9c', coreEmissive: '#4fcf9c', coreIntensity: 0.85,
    attenuation: '#a9ecd1', attenuationDistance: 2.8, glassGlow: 0.035,
    shadow: '#000000', shadowOpacity: 0.55,
    pointStrength: 1, lineStrength: 0.8,
  },
}

const BASE_Z = 7.4
const FOV = 34
/** Alto visible en el plano del cristal (z = 0), en unidades de la escena. */
const VIS_H = 2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * BASE_Z
/** Parte del alto de su caja que ocupa el cristal, y cuánto se sube para que quepa la sombra. */
const CRYSTAL_FILL = 0.78
const CRYSTAL_LIFT = 0.05

const clamp = (x: number, min: number, max: number) => (x < min ? min : x > max ? max : x)

function smooth(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1)
  return t * t * (3 - 2 * t)
}

/** Generador de números al azar con semilla: la red sale igual en cada visita. */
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

/** Dónde está el cristal, para que la red brille más a su alrededor que detrás del texto. */
type Focus = { x: number; y: number; r: number }

// ---------- entrada: mouse, dedo y scroll ----------

type Input = { x: number; y: number; inside: boolean; pulseX: number; pulseY: number; pulseT: number; scroll: number }

/**
 * Lee el mouse, los toques y el scroll en la ventana, en coordenadas del lienzo (-1 a 1).
 * En «hero» el mouse cuenta dentro de la portada; en «box» cuenta en toda la ventana,
 * así el cristal de abajo también mira hacia el mouse.
 */
function useInput(mode: StageMode): React.MutableRefObject<Input> {
  const { gl } = useThree()
  const input = useRef<Input>({ x: 0, y: 0, inside: false, pulseX: 0, pulseY: 0, pulseT: -1e9, scroll: 0 })

  useEffect(() => {
    const el = gl.domElement
    let rect: DOMRect | null = null
    let lastY = window.scrollY
    const getRect = () => (rect ??= el.getBoundingClientRect())
    const forget = () => {
      rect = null
    }
    const locate = (event: PointerEvent) => {
      const r = getRect()
      const s = input.current
      s.x = ((event.clientX - r.left) / r.width) * 2 - 1
      s.y = ((event.clientY - r.top) / r.height) * 2 - 1
      const within = Math.abs(s.x) <= 1 && Math.abs(s.y) <= 1
      s.inside = mode === 'box' ? event.pointerType === 'mouse' || within : within
    }
    const down = (event: PointerEvent) => {
      locate(event)
      const s = input.current
      if (Math.abs(s.x) <= 1 && Math.abs(s.y) <= 1) {
        s.pulseX = s.x
        s.pulseY = s.y
        s.pulseT = performance.now()
      }
    }
    // Con el dedo, al soltar deja de empujar; con el mouse sigue hasta que sale de la ventana.
    const up = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') input.current.inside = false
    }
    const leave = () => {
      input.current.inside = false
    }
    const scroll = () => {
      const y = window.scrollY
      input.current.scroll += y - lastY
      lastY = y
      rect = null
    }
    window.addEventListener('pointermove', locate, { passive: true })
    window.addEventListener('pointerdown', down, { passive: true })
    window.addEventListener('pointerup', up, { passive: true })
    window.addEventListener('pointercancel', up, { passive: true })
    document.documentElement.addEventListener('pointerleave', leave)
    window.addEventListener('scroll', scroll, { passive: true })
    window.addEventListener('resize', forget, { passive: true })
    return () => {
      window.removeEventListener('pointermove', locate)
      window.removeEventListener('pointerdown', down)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      document.documentElement.removeEventListener('pointerleave', leave)
      window.removeEventListener('scroll', scroll)
      window.removeEventListener('resize', forget)
    }
  }, [gl, mode])

  return input
}

// ---------- la grilla de puntos del fondo ----------

const BACKDROP_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`

const BACKDROP_FRAGMENT = /* glsl */ `
uniform vec3 uBg;
uniform vec3 uDot;
uniform vec2 uSize;
uniform vec2 uOffset;
uniform float uSpacing;
varying vec2 vUv;
void main() {
  // Posición en píxeles CSS de la página: así los puntos calzan con los del fondo.
  vec2 p = vec2(vUv.x, 1.0 - vUv.y) * uSize + uOffset;
  float d = length(mod(p, uSpacing) - 1.0);
  float w = fwidth(p.x) * 0.5;
  float a = 1.0 - smoothstep(1.0 - w, 1.5 + w, d);
  gl_FragColor = vec4(mix(uBg, uDot, a), 1.0);
  #include <colorspace_fragment>
}
`

/** El fondo del lienzo: el color y la grilla de la página. Es opaco, así el vidrio lo refracta. */
function Backdrop({ colors }: { colors: Palette }) {
  const { gl } = useThree()
  const tick = useRef(0)
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: BACKDROP_VERTEX,
        fragmentShader: BACKDROP_FRAGMENT,
        depthTest: false,
        depthWrite: false,
        uniforms: {
          uBg: { value: new THREE.Color() },
          uDot: { value: new THREE.Color() },
          uSize: { value: new THREE.Vector2(1, 1) },
          uOffset: { value: new THREE.Vector2() },
          uSpacing: { value: DOT_SPACING },
        },
      }),
    [],
  )

  useEffect(() => {
    material.uniforms.uBg.value.set(colors.bg)
    material.uniforms.uDot.value.set(colors.dot)
  }, [colors, material])

  useEffect(() => () => material.dispose(), [material])

  useFrame(() => {
    // El lienzo solo se corre si cambia el diseño de la página: se revisa cada tanto.
    if (tick.current++ % 20 !== 0) return
    const r = gl.domElement.getBoundingClientRect()
    const mod = (v: number) => ((v % DOT_SPACING) + DOT_SPACING) % DOT_SPACING
    material.uniforms.uSize.value.set(r.width, r.height)
    material.uniforms.uOffset.value.set(mod(r.left + window.scrollX), mod(r.top + window.scrollY))
  })

  return (
    <mesh renderOrder={-10} frustumCulled={false} material={material}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  )
}

// ---------- la red de partículas ----------

const POINT_VERTEX = /* glsl */ `
attribute float aSize;
uniform float uScale;
varying vec3 vColor;
void main() {
  vColor = color;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = aSize * uScale / -mv.z;
}
`

// Opaca a propósito: así el vidrio la ve en su pasada de transmisión y la refracta.
const POINT_FRAGMENT = /* glsl */ `
uniform vec3 uBg;
varying vec3 vColor;
void main() {
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  gl_FragColor = vec4(mix(uBg, vColor, 1.0 - smoothstep(0.32, 0.5, d)), 1.0);
  #include <colorspace_fragment>
}
`

/** Cuántas partículas según el área del lienzo en píxeles, y sus medidas en píxeles. */
const NET = {
  hero: { alta: { per: 6800, min: 80, max: 200 }, media: { per: 7400, min: 50, max: 120 }, link: 168, repel: 150, spread: 1.12, z: [-2.2, 0.8] },
  box: { alta: { per: 3600, min: 26, max: 48 }, media: { per: 4000, min: 22, max: 40 }, link: 104, repel: 120, spread: 1.04, z: [-1.4, 0.6] },
} as const
const SIZE_PX: [number, number] = [3, 6]
const LINE_PX = 1.2
const DRIFT_PX = 0.4
const MAX_SPEED_PX = 8
const PUSH_PX = 2.4
const PULSE_PX = 4

type NetworkProps = {
  mode: StageMode
  tier: StageTier
  colors: Palette
  input: React.MutableRefObject<Input>
  focus: React.MutableRefObject<Focus>
}

/**
 * Red de partículas en 3D. Cada cuadro se arma una cuadrícula espacial del tamaño del enlace:
 * cada punto solo se compara con los de sus 9 celdas vecinas, así el costo crece con n y no con n².
 * Las líneas no son transparentes: su color ya viene mezclado con el fondo (más barato y el vidrio las ve).
 * Las medidas van en píxeles y se pasan a la escena según la profundidad de cada punto,
 * así el mouse empuja donde está en la pantalla.
 */
function Network({ mode, tier, colors, input, focus }: NetworkProps) {
  const { size, viewport } = useThree()
  const config = NET[mode]

  const sim = useMemo(() => {
    const h = Math.max(1, size.height)
    const aspect = size.width / h
    const plan = config[tier]
    const n = Math.round(clamp((size.width * h) / plan.per, plan.min, plan.max))
    const k = VIS_H / h
    const [zMin, zMax] = config.z
    const halfW = VIS_H * aspect * 0.5 * config.spread
    const halfH = VIS_H * 0.5 * config.spread
    const rand = random(20261221 + n)
    const pos = new Float32Array(n * 3)
    const vel = new Float32Array(n * 3)
    const drift = new Float32Array(n * 3)
    const dotSize = new Float32Array(n)
    for (let i = 0; i < n; i++) {
      const z = zMin + rand() * (zMax - zMin)
      const ds = (BASE_Z - z) / BASE_Z
      pos[i * 3] = (rand() * 2 - 1) * halfW * ds
      pos[i * 3 + 1] = (rand() * 2 - 1) * halfH * ds
      pos[i * 3 + 2] = z
      drift[i * 3] = (rand() * 2 - 1) * DRIFT_PX * k
      drift[i * 3 + 1] = (rand() * 2 - 1) * DRIFT_PX * k
      drift[i * 3 + 2] = (rand() * 2 - 1) * 0.0012
      vel[i * 3] = drift[i * 3]
      vel[i * 3 + 1] = drift[i * 3 + 1]
      vel[i * 3 + 2] = drift[i * 3 + 2]
      dotSize[i] = (SIZE_PX[0] + rand() * (SIZE_PX[1] - SIZE_PX[0])) * k
    }
    const maxSeg = n * 6
    return {
      n, pos, vel, drift, dotSize, zMin, zMax, maxSeg,
      fade: new Float32Array(n),
      cell: new Int32Array(n),
      next: new Int32Array(n),
      pointColor: new Float32Array(n * 3),
      linePos: new Float32Array(maxSeg * 6),
      lineColor: new Float32Array(maxSeg * 6),
      head: new Int32Array(512),
    }
    // La red se arma una vez por modo y calidad; con el resize solo cambian los bordes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, tier])

  const pointGeometry = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(sim.pos, 3).setUsage(THREE.DynamicDrawUsage))
    g.setAttribute('color', new THREE.BufferAttribute(sim.pointColor, 3).setUsage(THREE.DynamicDrawUsage))
    g.setAttribute('aSize', new THREE.BufferAttribute(sim.dotSize, 1))
    return g
  }, [sim])

  // Líneas con grosor real en píxeles (cada tramo es un rectángulo), nítidas en cualquier pantalla.
  const lineGeometry = useMemo(() => {
    const g = new LineSegmentsGeometry()
    g.setPositions(sim.linePos)
    g.setColors(sim.lineColor)
    for (const name of ['instanceStart', 'instanceColorStart'] as const) {
      ;(g.attributes[name] as THREE.InterleavedBufferAttribute).data.setUsage(THREE.DynamicDrawUsage)
    }
    g.instanceCount = 0
    return g
  }, [sim])

  const pointMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: POINT_VERTEX,
        fragmentShader: POINT_FRAGMENT,
        vertexColors: true,
        uniforms: { uBg: { value: new THREE.Color() }, uScale: { value: 1 } },
      }),
    [],
  )
  const lineMaterial = useMemo(() => new LineMaterial({ vertexColors: true, linewidth: LINE_PX, worldUnits: false, toneMapped: false }), [])
  const lines = useMemo(() => {
    const object = new LineSegments2(lineGeometry, lineMaterial)
    object.frustumCulled = false
    return object
  }, [lineGeometry, lineMaterial])
  const bg = useMemo(() => new THREE.Color(colors.bg), [colors.bg])
  const net = useMemo(() => new THREE.Color(colors.net), [colors.net])

  useEffect(() => {
    pointMaterial.uniforms.uBg.value.copy(bg)
  }, [bg, pointMaterial])

  useEffect(() => {
    // Tamaño de los puntos en píxeles del lienzo, según la distancia a la cámara.
    pointMaterial.uniforms.uScale.value = (size.height * viewport.dpr) / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2))
    lineMaterial.resolution.set(size.width, size.height)
  }, [size.width, size.height, viewport.dpr, pointMaterial, lineMaterial])

  useEffect(
    () => () => {
      pointGeometry.dispose()
      lineGeometry.dispose()
      pointMaterial.dispose()
      lineMaterial.dispose()
    },
    [pointGeometry, lineGeometry, pointMaterial, lineMaterial],
  )

  useFrame((state, delta) => {
    const s = sim
    const h = Math.max(1, state.size.height)
    const aspect = state.size.width / h
    const k = VIS_H / h
    const halfVisW = VIS_H * aspect * 0.5
    const halfVisH = VIS_H * 0.5
    const halfW = halfVisW * config.spread
    const halfH = halfVisH * config.spread
    const zSpan = s.zMax - s.zMin
    const { pos, vel, drift, fade, cell, next, pointColor } = s
    const step = Math.min(delta, 1 / 20) * 60
    const cam = state.camera.position
    const p = input.current
    const f = focus.current
    const R = config.repel * k
    const maxSpeed = MAX_SPEED_PX * k
    const pulseAge = (performance.now() - p.pulseT) / 800
    const pulsing = pulseAge < 1
    const ring = pulseAge * R * 2.6
    const band = R * 0.45
    const strengthP = colors.pointStrength
    const edge = 1 / config.spread

    for (let i = 0; i < s.n; i++) {
      const ix = i * 3
      let x = pos[ix]
      let y = pos[ix + 1]
      let z = pos[ix + 2]
      let vx = vel[ix]
      let vy = vel[ix + 1]
      let vz = vel[ix + 2]
      const ds = (BASE_Z - z) / BASE_Z
      const Rz = R * ds

      // El mouse o el dedo empujan los puntos hacia afuera, según dónde se ven en la pantalla.
      if (p.inside) {
        const dx = x - (cam.x + p.x * halfVisW * ds)
        const dy = y - (cam.y - p.y * halfVisH * ds)
        const d2 = dx * dx + dy * dy
        if (d2 < Rz * Rz) {
          const d = Math.sqrt(d2) + 1e-5
          const push = (1 - d / Rz) * PUSH_PX * k * ds
          vx += (dx / d) * push
          vy += (dy / d) * push
        }
      }
      // Un toque deja una onda que se abre.
      if (pulsing) {
        const dx = x - (cam.x + p.pulseX * halfVisW * ds)
        const dy = y - (cam.y - p.pulseY * halfVisH * ds)
        const d = Math.sqrt(dx * dx + dy * dy) + 1e-5
        if (Math.abs(d - ring * ds) < band * ds) {
          const push = (1 - pulseAge) * PULSE_PX * k * ds
          vx += (dx / d) * push
          vy += (dy / d) * push
        }
      }

      vx += (drift[ix] - vx) * 0.025 * step
      vy += (drift[ix + 1] - vy) * 0.025 * step
      vz += (drift[ix + 2] - vz) * 0.025 * step
      const speed2 = vx * vx + vy * vy
      if (speed2 > maxSpeed * maxSpeed) {
        const scale = maxSpeed / Math.sqrt(speed2)
        vx *= scale
        vy *= scale
      }

      x += vx * step
      y += vy * step
      z += vz * step
      if (z < s.zMin || z > s.zMax) {
        z = clamp(z, s.zMin, s.zMax)
        vz = -vz
        drift[ix + 2] = -drift[ix + 2]
      }
      // Al salir por un borde, vuelve por el otro.
      const bw = halfW * ds
      const bh = halfH * ds
      if (x < -bw) x += 2 * bw
      else if (x > bw) x -= 2 * bw
      if (y < -bh) y += 2 * bh
      else if (y > bh) y -= 2 * bh

      pos[ix] = x
      pos[ix + 1] = y
      pos[ix + 2] = z
      vel[ix] = vx
      vel[ix + 1] = vy
      vel[ix + 2] = vz

      // Más lejos, más tenue. En la portada se apaga abajo y brilla más cerca del cristal;
      // en la caja se apaga hacia los bordes.
      const nx = x / bw
      const ny = y / bh
      let a = 0.45 + 0.55 * ((z - s.zMin) / zSpan)
      if (mode === 'hero') {
        // El borde visible está en ±1/spread: ahí la red ya se apagó del todo.
        const near = Math.hypot(x / ds - f.x, y / ds - f.y)
        a *= smooth(-edge, -edge + 0.3, ny) * smooth(edge, edge - 0.1, ny) * (0.45 + 0.55 * (1 - smooth(f.r * 0.9, f.r * 3.6, near)))
      } else {
        a *= 1 - smooth(0.5, 0.98, Math.hypot(nx, ny))
      }
      fade[i] = a
      const c = a * strengthP
      pointColor[ix] = bg.r + (net.r - bg.r) * c
      pointColor[ix + 1] = bg.g + (net.g - bg.g) * c
      pointColor[ix + 2] = bg.b + (net.b - bg.b) * c
    }

    // Cuadrícula espacial: celdas del tamaño del enlace, sobre el área más grande (el fondo).
    const L = config.link * k
    const L2 = L * L
    const dsMax = (BASE_Z - s.zMin) / BASE_Z
    const gx = halfW * dsMax
    const gy = halfH * dsMax
    const gw = Math.max(1, Math.ceil((2 * gx) / L))
    const gh = Math.max(1, Math.ceil((2 * gy) / L))
    if (s.head.length < gw * gh) s.head = new Int32Array(gw * gh * 2)
    const head = s.head
    head.fill(-1, 0, gw * gh)
    for (let i = 0; i < s.n; i++) {
      const cx = clamp(((pos[i * 3] + gx) / L) | 0, 0, gw - 1)
      const cy = clamp(((pos[i * 3 + 1] + gy) / L) | 0, 0, gh - 1)
      const c = cy * gw + cx
      next[i] = head[c]
      head[c] = i
      cell[i] = c
    }

    let seg = 0
    const lp = s.linePos
    const lc = s.lineColor
    const strengthL = colors.lineStrength
    outer: for (let i = 0; i < s.n; i++) {
      const ci = cell[i]
      const cx = ci % gw
      const cy = (ci / gw) | 0
      const ix = i * 3
      const fi = fade[i]
      if (fi < 0.02) continue
      for (let oy = -1; oy <= 1; oy++) {
        const yy = cy + oy
        if (yy < 0 || yy >= gh) continue
        for (let ox = -1; ox <= 1; ox++) {
          const xx = cx + ox
          if (xx < 0 || xx >= gw) continue
          for (let j = head[yy * gw + xx]; j !== -1; j = next[j]) {
            if (j <= i) continue
            const jx = j * 3
            const dx = pos[ix] - pos[jx]
            const dy = pos[ix + 1] - pos[jx + 1]
            const dz = pos[ix + 2] - pos[jx + 2]
            const d2 = dx * dx + dy * dy + dz * dz
            if (d2 >= L2) continue
            const a = (1 - Math.sqrt(d2) / L) * strengthL * Math.min(fi, fade[j])
            if (a < 0.015) continue
            const o = seg * 6
            lp[o] = pos[ix]
            lp[o + 1] = pos[ix + 1]
            lp[o + 2] = pos[ix + 2]
            lp[o + 3] = pos[jx]
            lp[o + 4] = pos[jx + 1]
            lp[o + 5] = pos[jx + 2]
            const r = bg.r + (net.r - bg.r) * a
            const g = bg.g + (net.g - bg.g) * a
            const b = bg.b + (net.b - bg.b) * a
            lc[o] = r
            lc[o + 1] = g
            lc[o + 2] = b
            lc[o + 3] = r
            lc[o + 4] = g
            lc[o + 5] = b
            if (++seg >= s.maxSeg) break outer
          }
        }
      }
    }

    ;(pointGeometry.attributes.position as THREE.BufferAttribute).needsUpdate = true
    ;(pointGeometry.attributes.color as THREE.BufferAttribute).needsUpdate = true
    // De las líneas solo se sube a la tarjeta de video el tramo usado.
    for (const name of ['instanceStart', 'instanceColorStart'] as const) {
      const buffer = (lineGeometry.attributes[name] as THREE.InterleavedBufferAttribute).data
      buffer.clearUpdateRanges()
      buffer.addUpdateRange(0, Math.max(1, seg * 6))
      buffer.needsUpdate = true
    }
    lineGeometry.instanceCount = seg
  })

  return (
    <group>
      <primitive object={lines} />
      <points geometry={pointGeometry} material={pointMaterial} frustumCulled={false} />
    </group>
  )
}

// ---------- el cristal ----------

function makeShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const ctx = canvas.getContext('2d')!
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  gradient.addColorStop(0, 'rgba(255,255,255,1)')
  gradient.addColorStop(0.5, 'rgba(255,255,255,0.45)')
  gradient.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 128, 128)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

type CrystalProps = {
  mode: StageMode
  anchor?: React.RefObject<HTMLElement | null>
  still: boolean
  colors: Palette
  input: React.MutableRefObject<Input>
  focus: React.MutableRefObject<Focus>
}

function Crystal({ mode, anchor, still, colors, input, focus }: CrystalProps) {
  const holder = useRef<THREE.Group>(null)
  const spinner = useRef<THREE.Group>(null)
  const placement = useRef({ x: 0, y: 0, s: 0 })
  const base = useRef({ x: 0.06, y: -0.42 })
  const spin = useRef({ angle: 0, velocity: 0 })
  const tick = useRef(0)
  const { glass, letter } = useCrystalGeometry()
  const shadowTexture = useMemo(() => makeShadowTexture(), [])
  const { gl, size } = useThree()

  const place = useMemo(
    () => () => {
      const canvas = gl.domElement.getBoundingClientRect()
      if (canvas.width === 0 || canvas.height === 0) return
      const visW = VIS_H * (canvas.width / canvas.height)
      const anchorBox = mode === 'hero' ? anchor?.current?.getBoundingClientRect() : null
      const box = anchorBox && anchorBox.height > 0 ? anchorBox : canvas
      const cx = (box.left + box.width / 2 - canvas.left) / canvas.width
      const cy = (box.top + box.height / 2 - canvas.top) / canvas.height
      const boxH = (box.height / canvas.height) * VIS_H
      const x = (cx - 0.5) * visW
      const y = -(cy - 0.5) * VIS_H + boxH * CRYSTAL_LIFT
      placement.current = { x, y, s: (boxH * CRYSTAL_FILL) / CRYSTAL_HEIGHT }
      focus.current = { x, y, r: (boxH * CRYSTAL_FILL) / 2 }
    },
    [gl, mode, anchor, focus],
  )

  useEffect(() => {
    place()
  }, [place, size.width, size.height])

  useEffect(() => () => shadowTexture.dispose(), [shadowTexture])

  useFrame((state, delta) => {
    const h = holder.current
    const sp = spinner.current
    if (!h || !sp) return
    // La portada cambia de alto cuando cargan las letras: se reubica cada tanto.
    if (tick.current++ % 30 === 0) place()
    const p = placement.current
    h.position.set(p.x, p.y, 0)
    h.scale.setScalar(p.s || 1e-3)
    if (still) {
      sp.rotation.set(0.06, -0.42, 0)
      sp.position.y = 0
      return
    }
    const dt = Math.min(delta, 1 / 15)
    const t = state.clock.elapsedTime
    const s = input.current
    const px = s.inside ? clamp(s.x, -1, 1) : 0
    const py = s.inside ? clamp(s.y, -1, 1) : 0
    // Gira solo, mira hacia el mouse y vuelve suave.
    const targetY = -0.38 + Math.sin(t * 0.55) * 0.34 + px * 0.55
    const targetX = 0.06 + Math.sin(t * 0.8) * 0.06 + py * 0.3
    const k = 1 - Math.exp(-dt * 3)
    base.current.y += (targetY - base.current.y) * k
    base.current.x += (targetX - base.current.x) * k
    // El scroll le da un giro con resorte que lo devuelve al frente.
    const v = spin.current
    v.velocity += clamp(s.scroll, -400, 400) * 0.011
    s.scroll = 0
    v.velocity += -v.angle * 6 * dt
    v.velocity *= Math.exp(-dt * 3.2)
    v.velocity = clamp(v.velocity, -8, 8)
    v.angle += v.velocity * dt
    sp.rotation.set(base.current.x, base.current.y + v.angle, 0)
    sp.position.y = Math.sin(t * 1.1) * 0.06
  })

  const glassProps = {
    color: '#ffffff',
    emissive: colors.net,
    emissiveIntensity: colors.glassGlow,
    side: THREE.DoubleSide,
    transmission: 1,
    ior: 1.45,
    dispersion: 0.6,
    attenuationColor: colors.attenuation,
    attenuationDistance: colors.attenuationDistance,
    specularIntensity: 1,
    envMapIntensity: 1,
  }

  return (
    <group ref={holder} scale={1e-3}>
      <group ref={spinner} rotation={[0.06, -0.42, 0]}>
        <mesh geometry={letter}>
          <meshStandardMaterial color={colors.core} emissive={colors.coreEmissive} emissiveIntensity={colors.coreIntensity} roughness={0.25} metalness={0.15} envMapIntensity={0.45} />
        </mesh>
        {/* Caras del frente y de atrás de vidrio limpio; los cantos esmerilados, que con vidrio
            limpio deforman la R de lado como un prisma. */}
        <mesh geometry={glass}>
          <meshPhysicalMaterial attach="material-0" {...glassProps} roughness={0.03} thickness={0.8} />
          <meshPhysicalMaterial attach="material-1" {...glassProps} roughness={0.22} thickness={0.45} />
        </mesh>
      </group>
      <mesh position={[0, -CRYSTAL_HEIGHT * 0.58, -0.6]} scale={[2.8, 0.5, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={shadowTexture} color={colors.shadow} transparent opacity={colors.shadowOpacity} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  )
}

function CameraRig({ input, still }: { input: React.MutableRefObject<Input>; still: boolean }) {
  useFrame((state, delta) => {
    if (still) return
    const s = input.current
    const cam = state.camera
    const k = 1 - Math.exp(-Math.min(delta, 1 / 15) * 2)
    // La cámara se corre un poco con el mouse: la red de adelante y la de atrás se separan.
    cam.position.x += ((s.inside ? clamp(s.x, -1, 1) * 0.32 : 0) - cam.position.x) * k
    cam.position.y += ((s.inside ? -clamp(s.y, -1, 1) * 0.2 : 0) - cam.position.y) * k
    cam.lookAt(0, 0, 0)
  })
  return null
}

function Ready({ onReady }: { onReady: () => void }) {
  const frames = useRef(0)
  useFrame(() => {
    frames.current += 1
    if (frames.current === 3) onReady()
  })
  return null
}

function Scene({ mode, tier, theme, still, stillBackground, anchor, onReady }: Omit<StageProps, 'active'>) {
  const colors = PALETTE[theme]
  const input = useInput(mode)
  const focus = useRef<Focus>({ x: 0, y: 0, r: 1 })
  return (
    <>
      <color attach="background" args={[still ? (stillBackground ?? colors.bg) : colors.bg]} />
      {still ? null : <Backdrop colors={colors} />}
      <ambientLight intensity={0.55} />
      <directionalLight position={[3, 5, 4]} intensity={1.1} />
      {still ? null : <Network mode={mode} tier={tier} colors={colors} input={input} focus={focus} />}
      <Crystal mode={mode} anchor={anchor} still={still} colors={colors} input={input} focus={focus} />
      <CameraRig input={input} still={still} />
      {/* Estudio de fotos: fondo del color de la página, barras de luz a los lados y arriba (no al frente,
          así la cara del cristal queda limpia y solo brillan los bordes), un piso oscuro que define la base
          y un anillo verde de la marca abajo a la izquierda. Se dibuja una sola vez. */}
      <Environment key={theme} resolution={256} frames={1}>
        <color attach="background" args={[colors.env]} />
        <Lightformer form="rect" intensity={5} position={[-6, 0.5, -1]} rotation-y={Math.PI / 2} scale={[2.6, 10, 1]} />
        <Lightformer form="rect" intensity={3.5} position={[6, 0, -1.5]} rotation-y={-Math.PI / 2} scale={[1.6, 10, 1]} />
        <Lightformer form="rect" intensity={2.5} position={[0, 6, -1.5]} rotation-x={Math.PI / 2} scale={[10, 2.4, 1]} />
        <Lightformer form="rect" color={colors.floor} intensity={1} position={[0, -6, 0]} rotation-x={-Math.PI / 2} scale={[20, 20, 1]} />
        <Lightformer form="ring" color={colors.net} intensity={2.5} position={[-5, -3, 0.5]} rotation-y={Math.PI / 2.5} scale={2.5} />
      </Environment>
      <Ready onReady={onReady} />
    </>
  )
}

export type StageProps = {
  mode: StageMode
  tier: StageTier
  theme: ThemeName
  still: boolean
  stillBackground?: string
  active: boolean
  anchor?: React.RefObject<HTMLElement | null>
  onReady: () => void
}

export default function Stage(props: StageProps) {
  const { active, still, tier } = props
  // Parte en 1,5 (computador) o 1,75 (celular, que tiene más píxeles por pulgada) y sube o baja
  // según cómo le va al equipo, entre 1 y 2.
  const maxDpr = 2
  const [dpr, setDpr] = useState(() => (still ? 2 : Math.min(window.devicePixelRatio || 1, tier === 'media' ? 1.75 : 1.5)))
  return (
    <Canvas
      className="stage-canvas"
      flat
      dpr={dpr}
      frameloop={active ? 'always' : 'never'}
      camera={{ position: [0, 0, BASE_Z], fov: FOV, near: 0.1, far: 40 }}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance', stencil: false }}
      onCreated={({ gl }) => {
        if (tier === 'media') gl.transmissionResolutionScale = 0.85
      }}
      aria-hidden="true"
    >
      {still ? null : (
        <PerformanceMonitor
          flipflops={3}
          onIncline={() => setDpr(d => Math.min(maxDpr, d + 0.25))}
          onDecline={() => setDpr(d => Math.max(1, d - 0.25))}
          onFallback={() => setDpr(1)}
        />
      )}
      <Scene {...props} />
    </Canvas>
  )
}
