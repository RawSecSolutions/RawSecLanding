'use client'

import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, PerformanceMonitor } from '@react-three/drei'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import type { StageTier, ThemeName } from './capability'
import { CosmicWeb } from './CosmicWeb'
import { CRYSTAL_HEIGHT, useCrystalGeometry } from './crystal-geometry'
import { useInput, type Input } from './input'
import { lookDirection, lookTarget } from './look'
import { probe } from './probe'

/**
 * La escena 3D de la marca. Atrás, la misma grilla de puntos del fondo de la página, alineada
 * al píxel. Encima, la red cósmica (CosmicWeb.tsx), que el mouse corta como un cuchillo y que se
 * vuelve a tejer sola; el dedo no la toca. Adelante, el cristal de vidrio con la R adentro, que
 * refracta la red y mira siempre al mouse o al dedo.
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
  /** Fuerza de los hilos, las galaxias y el brillo de los cúmulos de la red cósmica. */
  webLine: number
  webDot: number
  webHalo: number
}

const PALETTE: Record<ThemeName, Palette> = {
  light: {
    bg: '#eef2ef', dot: '#d2dbd5', net: '#0a6a4b', env: '#f3f6f4', floor: '#1d2b24',
    core: '#0a6a4b', coreEmissive: '#1f9a6a', coreIntensity: 0.12,
    attenuation: '#cdeede', attenuationDistance: 2.4, glassGlow: 0,
    shadow: '#0e1f17', shadowOpacity: 0.2,
    webLine: 0.85, webDot: 1, webHalo: 0.12,
  },
  dark: {
    bg: '#07110d', dot: '#1c2822', net: '#4fcf9c', env: '#0b1712', floor: '#000000',
    core: '#4fcf9c', coreEmissive: '#4fcf9c', coreIntensity: 0.85,
    attenuation: '#a9ecd1', attenuationDistance: 2.8, glassGlow: 0.035,
    shadow: '#000000', shadowOpacity: 0.55,
    webLine: 0.9, webDot: 1, webHalo: 0.22,
  },
}

const BASE_Z = 7.4
const FOV = 34
/** Alto visible en el plano del cristal (z = 0), en unidades de la escena. */
const VIS_H = 2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * BASE_Z
/** Parte del alto de su caja que ocupa el cristal, y cuánto se sube para que quepa la sombra. */
const CRYSTAL_FILL = 0.78
const CRYSTAL_LIFT = 0.05

/** Profundidad del plano de la red cósmica: detrás del cristal, así el vidrio la refracta y ningún hilo lo cruza. */
const WEB_Z = { hero: -1.2, box: -1 } as const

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
}

function Crystal({ mode, anchor, still, colors, input }: CrystalProps) {
  const holder = useRef<THREE.Group>(null)
  const spinner = useRef<THREE.Group>(null)
  const placement = useRef({ x: 0, y: 0, s: 0 })
  const tick = useRef(0)
  const aim = useMemo(() => ({ dummy: new THREE.Object3D(), target: new THREE.Quaternion(), euler: new THREE.Euler(), lean: new THREE.Vector2(), dir: new THREE.Vector3() }), [])
  // Con el dedo la página hace scroll y el cristal se mueve con ella: se mide desde donde estaba al empezar el toque.
  const anchorAt = useRef({ since: -1, x: 0, y: 0 })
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
    },
    [gl, mode, anchor],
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
    const target = lookTarget(s, performance.now())
    if (target) {
      // Mira al mouse (o al dedo) esté donde esté en la ventana, y se acerca un poco hacia él.
      const r = s.rect()
      const visW = VIS_H * (r.width / Math.max(1, r.height))
      const toPx = (wx: number, wy: number) => [r.left + (wx / visW + 0.5) * r.width, r.top + (0.5 - wy / VIS_H) * r.height]
      let [cx, cy] = toPx(p.x, p.y)
      if (target.touch) {
        const a = anchorAt.current
        if (a.since !== s.touch.since) {
          a.since = s.touch.since
          a.x = cx
          a.y = cy
        }
        cx = a.x
        cy = a.y
      }
      const dx = ((target.x - cx) / Math.max(1, r.width)) * visW
      const dy = -((target.y - cy) / Math.max(1, r.height)) * VIS_H
      const height = (p.s || 1e-3) * CRYSTAL_HEIGHT
      const [lx, ly, lz] = lookDirection(dx, dy, height)
      aim.dummy.position.set(0, 0, 0)
      aim.dummy.lookAt(lx, ly, lz)
      aim.target.copy(aim.dummy.quaternion)
      aim.lean.set(dx, dy).multiplyScalar(0.035)
      if (aim.lean.length() > height * 0.05) aim.lean.setLength(height * 0.05)
    } else {
      // Sin mouse ni dedo, se mece solo.
      aim.euler.set(0.06 + Math.sin(t * 0.8) * 0.06, -0.38 + Math.sin(t * 0.55) * 0.34, 0)
      aim.target.setFromEuler(aim.euler)
      aim.lean.set(0, 0)
    }
    sp.quaternion.slerp(aim.target, 1 - Math.exp(-dt * 7))
    const k = 1 - Math.exp(-dt * 5)
    const scale = p.s || 1e-3
    sp.position.x += (aim.lean.x / scale - sp.position.x) * k
    sp.position.y += (aim.lean.y / scale + Math.sin(t * 1.1) * 0.05 - sp.position.y) * k
  })

  // Para las pruebas en navegador (tests/e2e): hacia dónde apunta y dónde está en la pantalla.
  useEffect(() => {
    probe(mode, 'crystal', {
      dir: () => {
        const sp = spinner.current
        if (!sp) return [0, 0, 1]
        aim.dir.set(0, 0, 1).applyQuaternion(sp.quaternion)
        return [aim.dir.x, aim.dir.y, aim.dir.z]
      },
      center: () => {
        const r = gl.domElement.getBoundingClientRect()
        const p = placement.current
        const visW = VIS_H * (r.width / Math.max(1, r.height))
        return [r.left + (p.x / visW + 0.5) * r.width, r.top + (0.5 - p.y / VIS_H) * r.height]
      },
    })
  }, [mode, gl, aim])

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
  const input = useInput()
  const webColors = useMemo(
    () => ({ bg: colors.bg, net: colors.net, line: colors.webLine, dot: colors.webDot, halo: colors.webHalo }),
    [colors],
  )
  return (
    <>
      <color attach="background" args={[still ? (stillBackground ?? colors.bg) : colors.bg]} />
      {still ? null : <Backdrop colors={colors} />}
      <ambientLight intensity={0.55} />
      <directionalLight position={[3, 5, 4]} intensity={1.1} />
      {still ? null : (
        <CosmicWeb
          stage={mode}
          tier={tier}
          theme={theme}
          colors={webColors}
          input={input}
          knife={tier === 'alta'}
          z={WEB_Z[mode]}
          visibleHeight={VIS_H}
          cameraZ={BASE_Z}
        />
      )}
      <Crystal mode={mode} anchor={anchor} still={still} colors={colors} input={input} />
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
