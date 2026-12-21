'use client'

import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, PerformanceMonitor } from '@react-three/drei'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import type { StageTier, ThemeName } from './capability'
import type { WebLayout } from './cosmic-web'
import { CosmicWeb } from './CosmicWeb'
import { CRYSTAL_HEIGHT, useCrystalGeometry } from './crystal-geometry'
import { useInput, type Input } from './input'
import { lookDirection, lookTarget } from './look'
import { WEB_Z } from './page-measure'
import { probe } from './probe'

/**
 * La escena 3D de toda la página, en un lienzo fijo del tamaño de la ventana, detrás del contenido.
 * Atrás, el fondo de la página con su grilla de puntos y las franjas de las secciones alternas,
 * pegados al scroll. Encima, la red cósmica (CosmicWeb.tsx), también pegada a la página, que el
 * mouse corta como un cuchillo y que se vuelve a tejer sola; el dedo no la toca. Adelante, los dos
 * cristales de vidrio con la R adentro, cada uno sobre su lugar (CrystalSpot), que refractan la red
 * y miran siempre al mouse o al dedo.
 */

/** Igual que la grilla del fondo en globals.css: un punto de 1 px de radio cada 24 px. */
const DOT_SPACING = 24
const MAX_BANDS = 8

type Palette = {
  bg: string
  alt: string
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
    bg: '#eef2ef', alt: '#f7f9f7', dot: '#d2dbd5', net: '#0a6a4b', env: '#f3f6f4', floor: '#1d2b24',
    core: '#0a6a4b', coreEmissive: '#1f9a6a', coreIntensity: 0.12,
    attenuation: '#cdeede', attenuationDistance: 2.4, glassGlow: 0,
    shadow: '#0e1f17', shadowOpacity: 0.2,
    webLine: 0.85, webDot: 1, webHalo: 0.12,
  },
  dark: {
    bg: '#07110d', alt: '#0b1813', dot: '#1c2822', net: '#4fcf9c', env: '#0b1712', floor: '#000000',
    core: '#4fcf9c', coreEmissive: '#4fcf9c', coreIntensity: 0.85,
    attenuation: '#a9ecd1', attenuationDistance: 2.8, glassGlow: 0.035,
    shadow: '#000000', shadowOpacity: 0.55,
    webLine: 0.9, webDot: 1, webHalo: 0.22,
  },
}

const BASE_Z = 7.4
const FOV = 34
/** Alto visible en el plano de los cristales (z = 0), en unidades de la escena. */
const VIS_H = 2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * BASE_Z
/** Parte del alto de su lugar que ocupa el cristal, y cuánto se sube para que quepa la sombra. */
const CRYSTAL_FILL = 0.78
const CRYSTAL_LIFT = 0.05

// ---------- el fondo: color, franjas alternas y grilla de puntos, pegados a la página ----------

const BACKDROP_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`

const BACKDROP_FRAGMENT = /* glsl */ `
uniform vec3 uBg;
uniform vec3 uAlt;
uniform vec3 uDot;
uniform vec2 uSize;
uniform vec2 uScroll;
uniform float uSpacing;
uniform float uGrid;
uniform vec2 uBands[${MAX_BANDS}];
uniform int uBandCount;
varying vec2 vUv;
void main() {
  // Posición en píxeles CSS de la página: así los puntos calzan con los del fondo.
  vec2 p = vec2(vUv.x, 1.0 - vUv.y) * uSize + uScroll;
  vec3 base = uBg;
  for (int i = 0; i < ${MAX_BANDS}; i++) {
    if (i >= uBandCount) break;
    if (p.y >= uBands[i].x && p.y < uBands[i].y) base = uAlt;
  }
  float d = length(mod(p, uSpacing) - 1.0);
  float w = fwidth(p.x) * 0.5;
  float a = (1.0 - smoothstep(1.0 - w, 1.5 + w, d)) * uGrid;
  gl_FragColor = vec4(mix(base, uDot, a), 1.0);
  #include <colorspace_fragment>
}
`

/** El fondo del lienzo: el de la página. Es opaco, así el vidrio lo refracta. */
function Backdrop({ colors, bands, still, stillBackground }: { colors: Palette; bands: [number, number][]; still: boolean; stillBackground?: string }) {
  const size = useThree(s => s.size)
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: BACKDROP_VERTEX,
        fragmentShader: BACKDROP_FRAGMENT,
        depthTest: false,
        depthWrite: false,
        uniforms: {
          uBg: { value: new THREE.Color() },
          uAlt: { value: new THREE.Color() },
          uDot: { value: new THREE.Color() },
          uSize: { value: new THREE.Vector2(1, 1) },
          uScroll: { value: new THREE.Vector2() },
          uSpacing: { value: DOT_SPACING },
          uGrid: { value: 1 },
          uBands: { value: Array.from({ length: MAX_BANDS }, () => new THREE.Vector2()) },
          uBandCount: { value: 0 },
        },
      }),
    [],
  )

  useEffect(() => {
    const u = material.uniforms
    // Para sacar las imágenes fijas: un solo color, sin grilla ni franjas.
    u.uBg.value.set(still ? (stillBackground ?? colors.bg) : colors.bg)
    u.uAlt.value.set(still ? (stillBackground ?? colors.bg) : colors.alt)
    u.uDot.value.set(colors.dot)
    u.uGrid.value = still ? 0 : 1
  }, [colors, still, stillBackground, material])

  useEffect(() => {
    const list = material.uniforms.uBands.value as THREE.Vector2[]
    const count = Math.min(MAX_BANDS, bands.length)
    for (let i = 0; i < count; i++) list[i].set(bands[i][0], bands[i][1])
    material.uniforms.uBandCount.value = count
  }, [bands, material])

  useEffect(() => () => material.dispose(), [material])

  useFrame(() => {
    material.uniforms.uSize.value.set(size.width, size.height)
    material.uniforms.uScroll.value.set(window.scrollX, window.scrollY)
  })

  return (
    <mesh renderOrder={-10} frustumCulled={false} material={material}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  )
}

// ---------- los cristales ----------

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

type CrystalName = 'hero' | 'final'

type CrystalProps = {
  name: CrystalName
  still: boolean
  colors: Palette
  input: React.MutableRefObject<Input>
}

/** Dónde está el lugar del cristal en la página (en píxeles de la página). */
type Spot = { x: number; y: number; w: number; h: number; ok: boolean }

function Crystal({ name, still, colors, input }: CrystalProps) {
  const holder = useRef<THREE.Group>(null)
  const spinner = useRef<THREE.Group>(null)
  const spot = useRef<Spot>({ x: 0, y: 0, w: 0, h: 0, ok: false })
  const tick = useRef(0)
  const aim = useMemo(() => ({ dummy: new THREE.Object3D(), target: new THREE.Quaternion(), euler: new THREE.Euler(), lean: new THREE.Vector2(), dir: new THREE.Vector3() }), [])
  // Con el dedo la página hace scroll y el cristal se mueve con ella: se mide desde donde estaba al empezar el toque.
  const anchorAt = useRef({ since: -1, x: 0, y: 0 })
  const { glass, letter } = useCrystalGeometry()
  const shadowTexture = useMemo(() => makeShadowTexture(), [])
  const size = useThree(s => s.size)
  const camera = useThree(s => s.camera) as THREE.PerspectiveCamera
  // En «quieto» solo se dibuja el de abajo, de frente, para sacar las imágenes fijas.
  const shown = !still || name === 'final'

  const measure = () => {
    const element = document.querySelector(`[data-crystal="${name}"]`)
    const r = element?.getBoundingClientRect()
    spot.current = r && r.height > 0 ? { x: r.left + window.scrollX, y: r.top + window.scrollY, w: r.width, h: r.height, ok: true } : { ...spot.current, ok: false }
  }

  useEffect(() => () => shadowTexture.dispose(), [shadowTexture])

  useFrame((state, delta) => {
    const h = holder.current
    const sp = spinner.current
    if (!h || !sp) return
    // La página cambia de alto cuando cargan las letras o se abre una pregunta: se vuelve a medir cada tanto.
    if (tick.current++ % 30 === 0) measure()
    const b = spot.current
    const vw = size.width
    const vh = size.height
    // Centro del lugar en la ventana, en píxeles.
    const cx = b.x + b.w / 2 - window.scrollX
    const cy = b.y + b.h / 2 - window.scrollY
    const onScreen = shown && b.ok && cy + b.h > -vh * 0.25 && cy - b.h < vh * 1.25
    h.visible = onScreen
    if (!onScreen) return
    const k = VIS_H / Math.max(1, vh)
    const boxH = b.h * k
    const scale = (boxH * CRYSTAL_FILL) / CRYSTAL_HEIGHT
    h.scale.setScalar(scale)
    if (still) {
      // De frente, con el lente corrido para que quede sobre su lugar: así salen igual que antes.
      h.position.set(0, boxH * CRYSTAL_LIFT, 0)
      camera.setViewOffset(vw, vh, vw / 2 - cx, vh / 2 - cy, vw, vh)
      sp.rotation.set(0.06, -0.42, 0)
      sp.position.set(0, 0, 0)
      return
    }
    h.position.set((cx - vw / 2) * k, -(cy - vh / 2) * k + boxH * CRYSTAL_LIFT, 0)
    const dt = Math.min(delta, 1 / 15)
    const t = state.clock.elapsedTime
    const s = input.current
    const target = lookTarget(s, performance.now())
    if (target) {
      // Mira al mouse (o al dedo) esté donde esté en la ventana, y se acerca un poco hacia él.
      let fromX = cx
      let fromY = cy
      if (target.touch) {
        const a = anchorAt.current
        if (a.since !== s.touch.since) {
          a.since = s.touch.since
          a.x = cx
          a.y = cy
        }
        fromX = a.x
        fromY = a.y
      }
      const dx = (target.x - fromX) * k
      const dy = -(target.y - fromY) * k
      const height = scale * CRYSTAL_HEIGHT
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
    const ease = 1 - Math.exp(-dt * 5)
    sp.position.x += (aim.lean.x / scale - sp.position.x) * ease
    sp.position.y += (aim.lean.y / scale + Math.sin(t * 1.1) * 0.05 - sp.position.y) * ease
  })

  // Para las pruebas en navegador (tests/e2e): hacia dónde apunta y dónde está en la pantalla.
  useEffect(() => {
    probe('page', `crystal-${name}`, {
      dir: () => {
        const sp = spinner.current
        if (!sp) return [0, 0, 1]
        aim.dir.set(0, 0, 1).applyQuaternion(sp.quaternion)
        return [aim.dir.x, aim.dir.y, aim.dir.z]
      },
      center: () => {
        const b = spot.current
        return [b.x + b.w / 2 - window.scrollX, b.y + b.h / 2 - window.scrollY]
      },
      shown: () => Boolean(holder.current?.visible),
    })
  }, [name, aim])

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
    <group ref={holder} scale={1e-3} visible={false}>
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

// ---------- cuándo está listo ----------

/**
 * Avisa en dos pasos: «listo» cuando, con los materiales ya armados en la tarjeta de video,
 * dibujó sus primeros cuadros, y «fluido» cuando ya van varios cuadros seguidos sin saltos.
 * Recién ahí se va la pantalla de carga, así la página no aparece a tirones.
 */
function Ready({ armed, forced, onReady, onSmooth }: { armed: boolean; forced: boolean; onReady: () => void; onSmooth: () => void }) {
  const { gl, scene, camera } = useThree()
  const state = useRef({ compiled: false, frames: 0, good: 0, readyAt: 0, done: false })

  useEffect(() => {
    if (!armed) return
    let alive = true
    // Arma los programas de la tarjeta de video antes de dibujar, sin trabar si el navegador puede hacerlo aparte.
    gl.compileAsync(scene, camera)
      .catch(() => undefined)
      .then(() => {
        if (alive) state.current.compiled = true
      })
    return () => {
      alive = false
    }
  }, [armed, gl, scene, camera])

  useFrame((_, delta) => {
    const s = state.current
    if (!armed || !s.compiled || s.done) return
    s.frames++
    if (s.frames === 3) {
      s.readyAt = performance.now()
      onReady()
      return
    }
    if (s.frames < 3) return
    s.good = delta < 1 / 30 ? s.good + 1 : 0
    // Con WebGL por software (las pruebas) nunca va fluido: basta con unos cuadros más.
    if (s.good >= 8 || (forced && s.frames >= 6) || performance.now() - s.readyAt > 2500) {
      s.done = true
      onSmooth()
    }
  })
  return null
}

function Code({ onCode }: { onCode: () => void }) {
  useEffect(() => {
    onCode()
  }, [onCode])
  return null
}

function Scene({ tier, theme, still, stillBackground, layout, bands, cutting, forced, onCode, onReady, onSmooth }: Omit<StageProps, 'awake'>) {
  const colors = PALETTE[theme]
  const input = useInput()
  const webColors = useMemo(() => {
    // La red se mezcla «a tinta» sobre el fondo: su color base es el más claro de los dos fondos en
    // claro (y el más oscuro en oscuro), así no deja marcas sobre las franjas alternas.
    const base = theme === 'light' ? colors.alt : colors.bg
    return { bg: base, net: colors.net, line: colors.webLine, dot: colors.webDot, halo: colors.webHalo }
  }, [colors, theme])
  return (
    <>
      <Code onCode={onCode} />
      <color attach="background" args={[still ? (stillBackground ?? colors.bg) : colors.bg]} />
      <Backdrop colors={colors} bands={bands} still={still} stillBackground={stillBackground} />
      <ambientLight intensity={0.55} />
      <directionalLight position={[3, 5, 4]} intensity={1.1} />
      {still || !layout ? null : (
        <CosmicWeb
          layout={layout}
          theme={theme}
          colors={webColors}
          input={input}
          knife={tier === 'alta'}
          z={WEB_Z}
          visibleHeight={VIS_H}
          cameraZ={BASE_Z}
          cutting={cutting}
        />
      )}
      <Crystal name="hero" still={still} colors={colors} input={input} />
      <Crystal name="final" still={still} colors={colors} input={input} />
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
      <Ready armed={still || Boolean(layout)} forced={forced} onReady={onReady} onSmooth={onSmooth} />
    </>
  )
}

export type StageProps = {
  tier: StageTier
  theme: ThemeName
  still: boolean
  stillBackground?: string
  /** Si dibuja (si no hay nada que mover, el lienzo se duerme). */
  awake: boolean
  /** ?cristal=forzar: con WebGL por software no espera a ir fluido. */
  forced: boolean
  layout: WebLayout | null
  bands: [number, number][]
  /** La red avisa acá si tiene hilos cortados, para no dormirse a medio tejer. */
  cutting: React.MutableRefObject<boolean>
  onCode: () => void
  onReady: () => void
  onSmooth: () => void
}

export default function Stage(props: StageProps) {
  const { awake, still, tier } = props
  // Parte en 1,5 (computador) o 1,75 (celular, que tiene más píxeles por pulgada) y sube o baja
  // según cómo le va al equipo, entre 1 y 2.
  const maxDpr = 2
  const [dpr, setDpr] = useState(() => (still ? 2 : Math.min(window.devicePixelRatio || 1, tier === 'media' ? 1.75 : 1.5)))
  return (
    <Canvas
      className="stage-canvas"
      flat
      dpr={dpr}
      frameloop={awake ? 'always' : 'never'}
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
