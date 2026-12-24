'use client'

import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import type { StageTier, ThemeName } from './capability'
import type { WebLayout } from './cosmic-web'
import { CosmicWeb } from './CosmicWeb'
import { CRYSTAL_HEIGHT, useCrystalGeometry } from './crystal-geometry'
import { crystalBox, crystalRect, type Box } from './crystal-window'
import { useInput, type Input } from './input'
import { lookDirection, lookTarget } from './look'
import { createPace, startDpr, stepPace } from './pace'
import { WEB_Z } from './page-measure'
import { probe } from './probe'
import { nextTile, TILE_KEEP, tileRange } from './tiles'

/**
 * La escena 3D de toda la página, en un lienzo fijo del tamaño de la ventana, detrás del contenido.
 * Atrás, el fondo de la página con su grilla de puntos y las franjas de las secciones alternas,
 * pegados al scroll. Encima, la red cósmica (CosmicWeb.tsx), también pegada a la página, que el
 * mouse corta como un cuchillo y que se vuelve a tejer sola; el dedo no la toca. Adelante, los dos
 * cristales de vidrio con la R adentro, cada uno sobre su lugar (CrystalSpot), que refractan la red
 * y miran siempre al mouse o al dedo.
 *
 * Cada cuadro se dibuja en dos partes (Painter): el fondo y la red en toda la ventana, y después cada
 * cristal que se ve, solo en su recuadro. La copia que el vidrio refracta mide lo que mide el
 * recuadro y no la pantalla entera, que era lo más caro del cuadro.
 *
 * En pantallas táctiles el lienzo no es fijo: va pegado a la página, sobre el cristal que se ve, y el
 * resto del fondo son pedazos ya pintados (AnchoredPainter y tiles.ts). Así nada persigue al scroll.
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

/** Lo que las piezas de la escena le dejan al Painter para dibujar cada cuadro. */
type Shared = {
  /** El material del fondo: necesita saber qué pedazo de la ventana se está dibujando. */
  backdrop: React.MutableRefObject<THREE.ShaderMaterial | null>
  showWeb: React.MutableRefObject<((from: number, to: number) => void) | null>
  crystals: React.MutableRefObject<Partial<Record<CrystalName, CrystalView>>>
  /** Los primeros cuadros se dibujan los dos cristales aunque no se vean, para que quede todo creado durante la carga. */
  warming: React.MutableRefObject<boolean>
  anchor?: Anchor
}

/** En pantallas táctiles: dónde van los pedazos, la caja que mueve el lienzo y el alto de ventana para la perspectiva. */
export type Anchor = { tiles: React.RefObject<HTMLDivElement | null>; frame: React.RefObject<HTMLDivElement | null>; viewH: number }

/** Un cristal: su grupo, si se ve, dónde está su centro en la ventana (`pageY`, el de su lugar en la página) y qué tamaño tiene su recuadro (en píxeles CSS). */
type CrystalView = { group: THREE.Group | null; shown: boolean; x: number; y: number; pageY: number; box: Box }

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
function Backdrop({ colors, bands, still, stillBackground, shared }: { shared: Shared; colors: Palette; bands: [number, number][]; still: boolean; stillBackground?: string }) {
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

  useEffect(() => {
    shared.backdrop.current = material
    return () => {
      shared.backdrop.current = null
      material.dispose()
    }
  }, [material, shared])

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
  shared: Shared
}

/** Dónde está el lugar del cristal en la página (en píxeles de la página). */
type Spot = { x: number; y: number; w: number; h: number; ok: boolean }

function Crystal({ name, still, colors, input, shared }: CrystalProps) {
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
    const anchor = shared.anchor
    if (anchor || tick.current++ % 30 === 0) measure()
    const b = spot.current
    const vw = size.width
    // Alto de la ventana: con el lienzo pegado a la página, el lienzo mide menos que ella.
    const vh = anchor ? anchor.viewH : size.height
    // Centro del lugar en la ventana, en píxeles.
    const cx = b.x + b.w / 2 - window.scrollX
    const cy = b.y + b.h / 2 - window.scrollY
    // Pegado a la página se dibuja desde antes, para que esté listo aunque el scroll venga rápido.
    const early = anchor ? 1 : 0.25
    const onScreen = shown && b.ok && cy + b.h > -vh * early && cy - b.h < vh * (1 + early)
    const k = VIS_H / Math.max(1, vh)
    const boxH = b.h * k
    const scale = (boxH * CRYSTAL_FILL) / CRYSTAL_HEIGHT
    // Lo que necesita el Painter: si se dibuja y en qué recuadro.
    const drawn = onScreen || (shared.warming.current && shown && b.ok)
    const view = (shared.crystals.current[name] ??= { group: null, shown: false, x: 0, y: 0, pageY: 0, box: { w: 0, h: 0 } })
    view.group = h
    view.shown = drawn
    view.x = cx
    view.y = cy - b.h * CRYSTAL_LIFT
    view.pageY = b.y + b.h / 2
    if (b.ok && !still) view.box = crystalBox(scale / k, cx - vw / 2, vh, BASE_Z / k)
    h.visible = drawn
    if (!drawn) return
    h.scale.setScalar(scale)
    if (still) {
      // De frente, con el lente corrido para que quede sobre su lugar: así salen igual que antes.
      h.position.set(0, boxH * CRYSTAL_LIFT, 0)
      camera.setViewOffset(vw, vh, vw / 2 - cx, vh / 2 - cy, vw, vh)
      sp.rotation.set(0.06, -0.42, 0)
      sp.position.set(0, 0, 0)
      return
    }
    // El lienzo pegado a la página ya va centrado en el cristal.
    h.position.set((cx - vw / 2) * k, (anchor ? 0 : -(cy - vh / 2) * k) + boxH * CRYSTAL_LIFT, 0)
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

// ---------- cada cuadro ----------

/**
 * Dibuja el cuadro: primero el fondo y la red en toda la ventana, después cada cristal en su
 * recuadro, con la misma cámara recortada. La imagen es la misma que dibujando todo junto, pero el
 * vidrio cuesta O(recuadro) y no O(pantalla). Si no hay cristal a la vista, es una sola pasada.
 */
function Painter({ shared }: { shared: Shared }) {
  const own = useMemo(() => ({ camera: new THREE.PerspectiveCamera(), rect: { x: 0, y: 0, w: 0, h: 0 }, box: { w: 0, h: 0 } }), [])
  // Con prioridad 1, React Three Fiber deja de dibujar por su cuenta y corre después de mover todo.
  useFrame(({ gl, scene, camera, size, viewport }) => {
    const views = shared.crystals.current
    const list = [views.hero, views.final]
    const scrollX = window.scrollX
    const scrollY = window.scrollY
    for (const view of list) if (view?.group) view.group.visible = false
    shared.showWeb.current?.(scrollY, scrollY + size.height)
    gl.render(scene, camera)

    // Los dos recuadros del mismo tamaño: así la copia para el vidrio no se rehace al pasar de uno a otro.
    const box = own.box
    box.w = 0
    box.h = 0
    for (const view of list) {
      if (!view) continue
      box.w = Math.max(box.w, view.box.w)
      box.h = Math.max(box.h, view.box.h)
    }
    const dpr = viewport.dpr
    const fullW = Math.round(size.width * dpr)
    const fullH = Math.round(size.height * dpr)
    const backdrop = shared.backdrop.current
    for (const view of list) {
      if (!view?.group || !view.shown || !box.w) continue
      const r = crystalRect(box, view.x, view.y, dpr, own.rect)
      const cam = own.camera
      cam.copy(camera as THREE.PerspectiveCamera, false)
      cam.setViewOffset(fullW, fullH, r.x, r.y, r.w, r.h)
      if (backdrop) {
        backdrop.uniforms.uSize.value.set(r.w / dpr, r.h / dpr)
        backdrop.uniforms.uScroll.value.set(scrollX + r.x / dpr, scrollY + r.y / dpr)
      }
      shared.showWeb.current?.(scrollY + r.y / dpr, scrollY + (r.y + r.h) / dpr)
      view.group.visible = true
      const y = (fullH - r.y - r.h) / dpr
      gl.setViewport(r.x / dpr, y, r.w / dpr, r.h / dpr)
      gl.setScissor(r.x / dpr, y, r.w / dpr, r.h / dpr)
      gl.setScissorTest(true)
      gl.autoClear = false
      gl.render(scene, cam)
      gl.autoClear = true
      gl.setScissorTest(false)
      gl.setViewport(0, 0, size.width, size.height)
      view.group.visible = false
    }
    for (const view of list) if (view?.group) view.group.visible = view.shown
  }, 1)
  return null
}

type Tile = { canvas: HTMLCanvasElement; version: number }

/** Un pedazo ya dibujado cuyos píxeles vienen en camino desde la tarjeta de video. */
type Copy = { index: number; version: number; width: number; height: number; buffer: WebGLBuffer; fence: WebGLSync }

/**
 * Pide los píxeles de lo recién dibujado sin esperarlos: leerlos de una vez congela la página, y en iPhone
 * los textos quedaban en blanco al deslizar rápido. Tampoco sirve `drawImage`: en Safari copia lo que se
 * dibuja después en el mismo lienzo, y los pedazos salían con el logo repetido.
 */
function startCopy(gl: WebGL2RenderingContext, index: number, version: number): Copy | null {
  const buffer = gl.createBuffer()
  if (!buffer) return null
  const { drawingBufferWidth: width, drawingBufferHeight: height } = gl
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buffer)
  gl.bufferData(gl.PIXEL_PACK_BUFFER, width * height * 4, gl.STREAM_READ)
  gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, 0)
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)
  const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
  gl.flush()
  if (fence) return { index, version, width, height, buffer, fence }
  gl.deleteBuffer(buffer)
  return null
}

/** Deja en `to` los píxeles que ya llegaron. */
function finishCopy(gl: WebGL2RenderingContext, copy: Copy, to: HTMLCanvasElement) {
  const { width, height } = copy
  const row = width * 4
  const from = new Uint8Array(row * height)
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, copy.buffer)
  gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, from)
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)
  // WebGL cuenta las filas de abajo hacia arriba.
  const image = new ImageData(width, height)
  for (let y = 0; y < height; y++) image.data.set(from.subarray((height - 1 - y) * row, (height - y) * row), y * row)
  if (to.width !== width) to.width = width
  if (to.height !== height) to.height = height
  to.getContext('2d', { alpha: false })?.putImageData(image, 0, 0)
}

function dropCopy(gl: WebGL2RenderingContext, copy: Copy) {
  gl.deleteSync(copy.fence)
  gl.deleteBuffer(copy.buffer)
}

/** Sin tamaño, el teléfono suelta la memoria del pedazo de inmediato. */
function dropTile({ canvas }: Tile) {
  canvas.width = canvas.height = 0
  canvas.remove()
}

/**
 * El cuadro en pantallas táctiles (tiles.ts). Pinta con el mismo lienzo los pedazos del fondo que faltan, de
 * a uno, y al final dibuja el cristal que se ve. Mientras la página se desliza no hay nada que perseguir:
 * si ya están los pedazos y no hay cristal cerca, no dibuja, y el teléfono queda libre para los textos.
 */
function AnchoredPainter({ shared, anchor, layout, bands, theme, busy }: { shared: Shared; anchor: Anchor; layout: WebLayout | null; bands: [number, number][]; theme: ThemeName; busy: React.MutableRefObject<boolean> }) {
  const size = useThree(s => s.size)
  const dpr = useThree(s => s.viewport.dpr)
  const camera = useMemo(() => new THREE.PerspectiveCamera(), [])
  const tiles = useRef(new Map<number, Tile>())
  const copy = useRef<Copy | null>(null)
  const quietAt = useRef(0)
  // Cambia cuando los pedazos ya pintados quedan viejos.
  const version = useRef(0)

  useEffect(() => {
    version.current++
  }, [layout, bands, theme, dpr, size.width, size.height])

  useEffect(() => {
    const all = tiles.current
    // Si cambia el alto, los pedazos van en otro lugar; si cambia el tema, son de otro color.
    return () => {
      for (const tile of all.values()) dropTile(tile)
      all.clear()
    }
  }, [size.height, theme])

  useEffect(() => {
    const moving = () => {
      quietAt.current = performance.now() + 250
    }
    const events = ['scroll', 'touchstart', 'touchmove'] as const
    for (const name of events) window.addEventListener(name, moving, { passive: true })
    return () => {
      for (const name of events) window.removeEventListener(name, moving)
    }
  }, [])

  useFrame(({ gl, scene, camera: main, size: { width: W, height: H } }) => {
    const box = anchor.tiles.current
    const frame = anchor.frame.current
    const context = gl.getContext() as WebGL2RenderingContext
    if (context.isContextLost()) copy.current = null
    if (!box || !frame || !layout || context.isContextLost()) return
    camera.copy(main as THREE.PerspectiveCamera, false)
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan((Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * H) / anchor.viewH))
    camera.aspect = W / H
    camera.updateProjectionMatrix()
    /** Dibuja la franja de la página que empieza en `top`. */
    const draw = (top: number) => {
      const uniforms = shared.backdrop.current?.uniforms
      uniforms?.uSize.value.set(W, H)
      uniforms?.uScroll.value.set(0, top)
      shared.showWeb.current?.(top, top + H)
      gl.render(scene, camera)
    }

    const list = [shared.crystals.current.hero, shared.crystals.current.final]
    for (const view of list) if (view?.group) view.group.visible = false

    const all = tiles.current
    const scrollY = window.scrollY
    const viewH = window.innerHeight
    const pageH = document.body.offsetHeight
    // Durante la carga solo los que se ven, para medir bien cuánto da el equipo.
    const quiet = !shared.warming.current && performance.now() > quietAt.current
    const [first, last] = tileRange(scrollY, viewH, pageH, H, TILE_KEEP)
    for (const [i, tile] of all) {
      if (i >= first && i <= last) continue
      dropTile(tile)
      all.delete(i)
    }
    const next = () => nextTile(scrollY, viewH, pageH, H, quiet, i => all.get(i)?.version === version.current)

    const ready = copy.current
    if (ready && context.getSyncParameter(ready.fence, context.SYNC_STATUS) === context.SIGNALED) {
      const i = ready.index
      if (ready.version === version.current && i >= first && i <= last) {
        const canvas = all.get(i)?.canvas ?? document.createElement('canvas')
        finishCopy(context, ready, canvas)
        canvas.style.cssText = `top:${i * H}px;height:${H}px`
        if (!canvas.isConnected) box.appendChild(canvas)
        all.set(i, { canvas, version: ready.version })
      }
      dropCopy(context, ready)
      copy.current = null
    } else if (!ready) {
      const i = next()
      if (i !== null) {
        draw(i * H)
        copy.current = startCopy(context, i, version.current)
      }
    }
    // Mientras falten pedazos, el lienzo no se duerme.
    if (copy.current || next() !== null) busy.current = true

    // El cristal más cercano al centro de la ventana va al final: es el que queda en el lienzo.
    const middle = scrollY + viewH / 2
    const near = list.filter(view => view?.group && view.shown).sort((a, b) => Math.abs(b!.pageY - middle) - Math.abs(a!.pageY - middle))
    for (const view of near) {
      const top = Math.round(view!.pageY - H / 2)
      view!.group!.visible = true
      draw(top)
      view!.group!.visible = false
      frame.style.transform = `translateY(${top}px)`
    }
    // Lejos de los cristales el lienzo solo sirve para pintar pedazos, y no se tiene que ver.
    const visibility = near.length ? 'visible' : 'hidden'
    if (frame.style.visibility !== visibility) frame.style.visibility = visibility
    for (const view of list) if (view?.group) view.group.visible = view.shown
  }, 1)
  return null
}

// ---------- cuándo está listo ----------

/**
 * Avisa en dos pasos: «listo» cuando, con los materiales ya armados en la tarjeta de video,
 * dibujó sus primeros cuadros, y «fluido» cuando encontró la resolución con la que corre sin saltos
 * (pace.ts). Recién ahí se va la pantalla de carga, así la página no aparece a tirones.
 */
function Ready({ armed, forced, tier, still, shared, onDpr, onReady, onSmooth }: { armed: boolean; forced: boolean; tier: StageTier; still: boolean; shared: Shared; onDpr: (dpr: number) => void; onReady: () => void; onSmooth: () => void }) {
  const { gl, scene, camera } = useThree()
  const state = useRef({ compiled: false, frames: 0, readyAt: 0, done: false })
  const pace = useRef(createPace(startDpr(window.devicePixelRatio || 1, tier === 'media')))
  const quietAt = useRef(0)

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

  // Para no cambiar la resolución a mitad de un scroll.
  useEffect(() => {
    const busy = () => {
      quietAt.current = performance.now() + 250
    }
    const events = ['scroll', 'touchstart', 'touchmove', 'pointermove'] as const
    for (const name of events) window.addEventListener(name, busy, { passive: true })
    return () => {
      for (const name of events) window.removeEventListener(name, busy)
    }
  }, [])

  useFrame((_, delta) => {
    const s = state.current
    if (!armed || !s.compiled) return
    if (s.frames < 3) {
      if (++s.frames === 3) {
        shared.warming.current = false
        s.readyAt = performance.now()
        onReady()
      }
      return
    }
    // Con WebGL por software (las pruebas) nunca va fluido: basta con unos cuadros más.
    if (forced || still) {
      if (!s.done && ++s.frames >= 6) {
        s.done = true
        onSmooth()
      }
      return
    }
    const p = pace.current
    // Un cuadro de más de un cuarto de segundo es el lienzo que despierta o la pestaña que vuelve, no el ritmo.
    if (delta < 0.25 && stepPace(p, delta * 1000, performance.now() > quietAt.current)) onDpr(p.dpr)
    if (!s.done && (p.smooth || performance.now() - s.readyAt > 3000)) {
      p.smooth = true
      s.done = true
      onSmooth()
    }
  })
  return null
}

/**
 * El teléfono le puede quitar la tarjeta de video a la página (pasa en iPhone al volver a la pestaña o con
 * poca memoria). three.js la recupera solo; mientras tanto se avisa, para mostrar la imagen fija.
 */
function Lost({ onLost }: { onLost: (lost: boolean) => void }) {
  const gl = useThree(s => s.gl)
  useEffect(() => {
    const canvas = gl.domElement
    const lost = () => onLost(true)
    const back = () => onLost(false)
    canvas.addEventListener('webglcontextlost', lost)
    canvas.addEventListener('webglcontextrestored', back)
    return () => {
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', back)
    }
  }, [gl, onLost])
  return null
}

function Code({ onCode }: { onCode: () => void }) {
  useEffect(() => {
    onCode()
  }, [onCode])
  return null
}

const Scene = memo(function Scene({ tier, theme, still, stillBackground, layout, bands, anchor, cutting, forced, onDpr, onCode, onReady, onSmooth, onLost }: Omit<StageProps, 'awake'> & { onDpr: (dpr: number) => void }) {
  const colors = PALETTE[theme]
  const backdrop = useRef<THREE.ShaderMaterial | null>(null)
  const showWeb = useRef<((from: number, to: number) => void) | null>(null)
  const crystals = useRef<Partial<Record<CrystalName, CrystalView>>>({})
  const warming = useRef(!still)
  const shared = useMemo<Shared>(() => ({ backdrop, showWeb, crystals, warming, anchor }), [anchor])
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
      <Lost onLost={onLost} />
      <color attach="background" args={[still ? (stillBackground ?? colors.bg) : colors.bg]} />
      <Backdrop colors={colors} bands={bands} still={still} stillBackground={stillBackground} shared={shared} />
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
          show={showWeb}
          flatView={anchor?.viewH}
        />
      )}
      <Crystal name="hero" still={still} colors={colors} input={input} shared={shared} />
      <Crystal name="final" still={still} colors={colors} input={input} shared={shared} />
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
      {still ? null : anchor ? <AnchoredPainter shared={shared} anchor={anchor} layout={layout} bands={bands} theme={theme} busy={cutting} /> : <Painter shared={shared} />}
      <Ready armed={still || Boolean(layout)} forced={forced} tier={tier} still={still} shared={shared} onDpr={onDpr} onReady={onReady} onSmooth={onSmooth} />
    </>
  )
})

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
  /** Solo en pantallas táctiles: el lienzo va pegado a la página y no a la ventana. */
  anchor?: Anchor
  /** Si queda trabajo (hilos cortados o pedazos por pintar), para no dormirse a medio camino. */
  cutting: React.MutableRefObject<boolean>
  onCode: () => void
  onReady: () => void
  onSmooth: () => void
  /** true si el equipo le quitó la tarjeta de video a la página, false cuando la recupera. */
  onLost: (lost: boolean) => void
}

export default function Stage({ awake, ...scene }: StageProps) {
  const { still, tier } = scene
  // La resolución se elige durante la carga y después solo puede bajar, con la página quieta (pace.ts).
  const [dpr, setDpr] = useState(() => (still ? 2 : startDpr(window.devicePixelRatio || 1, tier === 'media')))
  const onDpr = useCallback((next: number) => setDpr(next), [])
  return (
    <Canvas
      className="stage-canvas"
      flat
      dpr={dpr}
      frameloop={awake ? 'always' : 'never'}
      // El lienzo es fijo: no hace falta volver a medir dónde está con cada scroll.
      resize={{ scroll: false }}
      camera={{ position: [0, 0, BASE_Z], fov: FOV, near: 0.1, far: 40 }}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance', stencil: false }}
      onCreated={({ gl }) => {
        if (tier === 'media') gl.transmissionResolutionScale = 0.85
      }}
      aria-hidden="true"
    >
      <Scene {...scene} onDpr={onDpr} />
    </Canvas>
  )
}
