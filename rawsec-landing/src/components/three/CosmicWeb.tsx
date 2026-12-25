'use client'

import { useFrame, useThree } from '@react-three/fiber'
import { useCallback, useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js'
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js'
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js'
import type { ThemeName } from './capability'
import type { WebLayout } from './cosmic-web'
import type { Input } from './input'
import { probe, testing } from './probe'
import { createCuts, cutAlong, stepCuts } from './web-cuts'
import { BLOCK_STRIDE, blockVisible, visibleRange } from './web-order'

/**
 * La red cósmica dibujada: hilos, galaxias, cúmulos que brillan y las puntas que se tejen.
 * Va pegada a la página: se arma en píxeles de la página (cosmic-web.ts) y cada cuadro solo se
 * corre con el scroll. La red no se mueve; solo cambian los hilos que corta el mouse, así cada
 * cuadro cuesta lo que se está animando y no toda la red. Y se dibujan solo los bloques que tocan la
 * ventana (web-order.ts): el cuadro cuesta lo mismo aunque la página crezca.
 *
 * Todo es opaco y se mezcla con «mínimo» en claro y «máximo» en oscuro: lo más marcado gana,
 * sin bordes entre puntos que se tocan, y el vidrio de los cristales la ve y la refracta.
 */

export type WebColors = {
  bg: string
  net: string
  line: number
  dot: number
  halo: number
}

const POINT_VERTEX = /* glsl */ `
attribute float aSize;
attribute float aInt;
attribute float aPhase;
uniform float uDpr;
uniform float uDepth;
uniform float uTime;
uniform float uTwinkle;
varying float vInt;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  float twinkle = 1.0 - uTwinkle * 0.24 * (0.5 + 0.5 * sin(uTime * (0.6 + aPhase * 1.7) + aPhase * 40.0));
  vInt = aInt * twinkle;
  // aSize va en píxeles CSS a la profundidad de la red.
  gl_PointSize = aSize > 0.0 ? aSize * uDpr * uDepth / -mv.z : 0.0;
}
`

const POINT_FRAGMENT = /* glsl */ `
uniform vec3 uBg;
uniform vec3 uNet;
uniform float uStrength;
uniform float uSoft;
varying float vInt;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  if (d > 1.0) discard;
  float fall = uSoft > 0.0 ? 1.0 - smoothstep(1.0 - uSoft, 1.0, d) : (1.0 - d) * (1.0 - d);
  gl_FragColor = vec4(mix(uBg, uNet, clamp(vInt * uStrength * fall, 0.0, 1.0)), 1.0);
  #include <colorspace_fragment>
}
`

/** Lo que queda de la profundidad de la red cuando va plana (`flatView`). */
const FLAT = 1e-6

function pointMaterial(soft: number, twinkle: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: POINT_VERTEX,
    fragmentShader: POINT_FRAGMENT,
    uniforms: {
      uBg: { value: new THREE.Color() },
      uNet: { value: new THREE.Color() },
      uDpr: { value: 1 },
      uDepth: { value: 1 },
      uTime: { value: 0 },
      uTwinkle: { value: twinkle },
      uStrength: { value: 1 },
      uSoft: { value: soft },
    },
  })
}

/** Mezcla de tinta: en claro gana lo más oscuro y en oscuro lo más claro. */
function ink(material: THREE.Material, theme: ThemeName) {
  material.blending = THREE.CustomBlending
  material.blendEquation = theme === 'light' ? THREE.MinEquation : THREE.MaxEquation
  material.blendSrc = THREE.OneFactor
  material.blendDst = THREE.OneFactor
  material.depthWrite = false
  material.transparent = false
}

const MAX_TIPS = 256
const TIP_PX = 8
const LINE_PX = 1.15
/** Cuánto más allá de la ventana se dibuja, en píxeles: el brillo de un cúmulo, lo que cuelga un hilo y la profundidad. */
const EDGE_PX = 90

type Props = {
  layout: WebLayout
  theme: ThemeName
  colors: WebColors
  input: React.MutableRefObject<Input>
  /** Si el mouse corta la red (solo en computador). */
  knife: boolean
  /** Profundidad del plano de la red, alto visible en z = 0 y distancia de la cámara, para pasar de la página a la escena. */
  z: number
  visibleHeight: number
  cameraZ: number
  /** Se pone en true mientras hay hilos cortados, para que el lienzo no se duerma a medio tejer. */
  cutting: React.MutableRefObject<boolean>
  /** Deja acá la función que elige qué franja de la página se dibuja (desde y hasta, en píxeles desde arriba). */
  show: React.MutableRefObject<((from: number, to: number) => void) | null>
  /**
   * En pantallas táctiles: el alto de ventana con que se calcula la perspectiva. El lienzo no sigue al
   * scroll sino que dibuja la franja que le piden, y la red va plana y sin titilar, para que los pedazos
   * calcen entre sí (tiles.ts).
   */
  flatView?: number
}

export function CosmicWeb({ layout, theme, colors, input, knife, z, visibleHeight, cameraZ, cutting, show, flatView }: Props) {
  const size = useThree(s => s.size)
  const viewport = useThree(s => s.viewport)
  const group = useRef<THREE.Group>(null)
  const flat = flatView !== undefined

  const parts = useMemo(() => {
    const live = Float32Array.from(layout.segBase)
    const lineColors = new Float32Array(layout.segments * 6)
    // Un solo arreglo en la tarjeta de video para todos los hilos; cada bloque lee su pedazo.
    const lineBuffer = new THREE.InstancedInterleavedBuffer(live, 6, 1).setUsage(THREE.DynamicDrawUsage)
    const colorBuffer = new THREE.InstancedInterleavedBuffer(lineColors, 6, 1)
    const lineGeometries: LineSegmentsGeometry[] = []
    for (let b = 0; b < layout.segBlocks.length; b += BLOCK_STRIDE) {
      const start = layout.segBlocks[b]
      const geometry = new LineSegmentsGeometry()
      geometry.setAttribute('instanceStart', new THREE.InterleavedBufferAttribute(lineBuffer, 3, start * 6))
      geometry.setAttribute('instanceEnd', new THREE.InterleavedBufferAttribute(lineBuffer, 3, start * 6 + 3))
      geometry.setAttribute('instanceColorStart', new THREE.InterleavedBufferAttribute(colorBuffer, 3, start * 6))
      geometry.setAttribute('instanceColorEnd', new THREE.InterleavedBufferAttribute(colorBuffer, 3, start * 6 + 3))
      geometry.instanceCount = layout.segBlocks[b + 1] - start
      // three.js la calcularía leyendo el arreglo desde el principio, sin mirar qué pedazo es de este bloque.
      const [top, bottom] = [layout.segBlocks[b + 2], layout.segBlocks[b + 3]]
      geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, (top + bottom) / 2, z), Math.hypot(layout.width, top - bottom))
      lineGeometries.push(geometry)
    }

    const dotSize = Float32Array.from(layout.dotSize)
    const dotGeometry = new THREE.BufferGeometry()
    dotGeometry.setAttribute('position', new THREE.BufferAttribute(layout.dotPos, 3))
    dotGeometry.setAttribute('aSize', new THREE.BufferAttribute(dotSize, 1).setUsage(THREE.DynamicDrawUsage))
    dotGeometry.setAttribute('aInt', new THREE.BufferAttribute(layout.dotInt, 1))
    dotGeometry.setAttribute('aPhase', new THREE.BufferAttribute(layout.dotPhase, 1))

    const haloGeometry = new THREE.BufferGeometry()
    haloGeometry.setAttribute('position', new THREE.BufferAttribute(layout.haloPos, 3))
    haloGeometry.setAttribute('aSize', new THREE.BufferAttribute(layout.haloSize, 1))
    haloGeometry.setAttribute('aInt', new THREE.BufferAttribute(layout.haloInt, 1))
    haloGeometry.setAttribute('aPhase', new THREE.BufferAttribute(new Float32Array(layout.halos), 1))

    const tipData = new Float32Array(MAX_TIPS * 4)
    const tipPos = new Float32Array(MAX_TIPS * 3)
    const tipInt = new Float32Array(MAX_TIPS)
    const tipGeometry = new THREE.BufferGeometry()
    tipGeometry.setAttribute('position', new THREE.BufferAttribute(tipPos, 3).setUsage(THREE.DynamicDrawUsage))
    tipGeometry.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(MAX_TIPS).fill(TIP_PX), 1))
    tipGeometry.setAttribute('aInt', new THREE.BufferAttribute(tipInt, 1).setUsage(THREE.DynamicDrawUsage))
    tipGeometry.setAttribute('aPhase', new THREE.BufferAttribute(new Float32Array(MAX_TIPS), 1))
    tipGeometry.setDrawRange(0, 0)

    let baseSum = 0
    for (let i = 0; i < layout.segBase.length; i++) baseSum += layout.segBase[i]

    const cuts = createCuts(layout)
    if (testing()) cuts.history = []
    return { live, lineColors, lineBuffer, colorBuffer, lineGeometries, dotSize, dotGeometry, haloGeometry, tipData, tipPos, tipInt, tipGeometry, baseSum, cuts }
  }, [layout, z])

  const materials = useMemo(
    () => ({
      line: new LineMaterial({ vertexColors: true, linewidth: LINE_PX, worldUnits: false, toneMapped: false }),
      dot: pointMaterial(0.45, 1),
      halo: pointMaterial(0, 0),
      tip: pointMaterial(0.3, 0),
    }),
    [],
  )

  const objects = useMemo(() => {
    const lines = parts.lineGeometries.map(geometry => new LineSegments2(geometry, materials.line))
    const dots = new THREE.Points(parts.dotGeometry, materials.dot)
    const halos = new THREE.Points(parts.haloGeometry, materials.halo)
    const tips = new THREE.Points(parts.tipGeometry, materials.tip)
    halos.renderOrder = -6
    for (const line of lines) line.renderOrder = -5
    dots.renderOrder = -4
    tips.renderOrder = -3
    for (const object of [...lines, dots, halos, tips]) object.frustumCulled = false
    return { lines, dots, halos, tips }
  }, [parts, materials])

  // Colores y mezcla según el tema.
  useEffect(() => {
    const bg = new THREE.Color(colors.bg)
    const net = new THREE.Color(colors.net)
    const c = parts.lineColors
    for (let s = 0; s < layout.segments; s++) {
      for (let end = 0; end < 2; end++) {
        const a = Math.min(1, layout.segInt[s * 2 + end] * colors.line)
        const o = s * 6 + end * 3
        c[o] = bg.r + (net.r - bg.r) * a
        c[o + 1] = bg.g + (net.g - bg.g) * a
        c[o + 2] = bg.b + (net.b - bg.b) * a
      }
    }
    parts.colorBuffer.needsUpdate = true
    for (const [material, strength] of [
      [materials.dot, colors.dot],
      [materials.halo, colors.halo],
      [materials.tip, 1],
    ] as const) {
      material.uniforms.uBg.value.copy(bg)
      material.uniforms.uNet.value.copy(net)
      material.uniforms.uStrength.value = strength
    }
    for (const material of [materials.line, materials.dot, materials.halo, materials.tip]) ink(material, theme)
  }, [colors, theme, layout, parts, materials])

  useEffect(() => {
    for (const material of [materials.dot, materials.halo, materials.tip]) {
      material.uniforms.uDpr.value = viewport.dpr
      material.uniforms.uDepth.value = cameraZ - z
    }
    materials.dot.uniforms.uTwinkle.value = flat ? 0 : 1
    materials.line.resolution.set(size.width, size.height)
  }, [size.width, size.height, viewport.dpr, materials, cameraZ, z, flat])

  /** Corre la red para que arriba del lienzo quede el punto (x, y) de la página. */
  const place = useCallback((x: number, y: number) => {
    const g = group.current
    if (!g) return
    // La red está en píxeles de la página: se escala a la escena y se corre con el scroll.
    const k = (visibleHeight * ((cameraZ - z) / cameraZ)) / Math.max(1, flatView ?? size.height)
    g.scale.set(k, k, flat ? FLAT : 1)
    g.position.set((layout.width / 2 - size.width / 2 - x) * k, (y + size.height / 2) * k, flat ? z : 0)
  }, [visibleHeight, cameraZ, z, flatView, flat, size.width, size.height, layout])

  useEffect(
    () => () => {
      for (const geometry of parts.lineGeometries) geometry.dispose()
      parts.dotGeometry.dispose()
      parts.haloGeometry.dispose()
      parts.tipGeometry.dispose()
    },
    [parts],
  )
  useEffect(
    () => () => {
      for (const material of Object.values(materials)) material.dispose()
    },
    [materials],
  )

  // Qué se dibuja: solo los bloques que tocan la franja pedida.
  useEffect(() => {
    const range: [number, number] = [0, 0]
    show.current = (from, to) => {
      if (flat) place(0, from)
      const top = -from + EDGE_PX
      const bottom = -to - EDGE_PX
      for (let i = 0; i < objects.lines.length; i++) objects.lines[i].visible = blockVisible(layout.segBlocks, i * BLOCK_STRIDE, top, bottom)
      visibleRange(layout.dotBlocks, top, bottom, range)
      parts.dotGeometry.setDrawRange(range[0], range[1] - range[0])
      visibleRange(layout.haloBlocks, top, bottom, range)
      parts.haloGeometry.setDrawRange(range[0], range[1] - range[0])
    }
    return () => {
      show.current = null
    }
  }, [layout, objects, parts, show, flat, place])

  const previous = useRef<{ x: number; y: number; t: number } | null>(null)
  const tipsShown = useRef(0)
  /** Cuántos puntos del recorrido del mouse vio el cuchillo (para las pruebas). */
  const seen = useRef(0)

  /** De la ventana (píxeles, con el scroll de ese momento) a la red. */
  const toLayout = useMemo(() => (clientX: number, clientY: number, scrollX: number, scrollY: number): [number, number] => [clientX + scrollX - layout.width / 2, -(clientY + scrollY)], [layout])

  // Para las pruebas en navegador (tests/e2e): no hace nada para un visitante.
  useEffect(() => {
    probe('page', 'web', {
      filaments: layout.filaments,
      segments: layout.segments,
      dots: layout.dots,
      width: layout.width,
      height: layout.height,
      total: () => parts.cuts.total,
      active: () => parts.cuts.active.length,
      cuts: () => (parts.cuts.history ?? []).map(f => ({ f, t: parts.cuts.cutT[f], cutTime: parts.cuts.cutTime[f], regrowAt: parts.cuts.regrowAt[f] })),
      cutPoint: (f: number, t: number): [number, number] => {
        for (let s = layout.filStart[f]; s < layout.filStart[f] + layout.filCount[f]; s++) {
          if (t <= layout.segT1[s] + 1e-6) {
            const u = (t - layout.segT0[s]) / (layout.segT1[s] - layout.segT0[s])
            const o = s * 6
            return [layout.segBase[o] + (layout.segBase[o + 3] - layout.segBase[o]) * u, layout.segBase[o + 1] + (layout.segBase[o + 4] - layout.segBase[o + 1]) * u]
          }
        }
        return [NaN, NaN]
      },
      toLayout: (clientX: number, clientY: number) => toLayout(clientX, clientY, window.scrollX, window.scrollY),
      /** Tramos visibles (no apagados) con el centro dentro de la ventana, tal como está ahora. */
      inView: () => {
        const [x0, y1] = toLayout(0, 0, window.scrollX, window.scrollY)
        const [x1, y0] = toLayout(window.innerWidth, window.innerHeight, window.scrollX, window.scrollY)
        let count = 0
        for (let s = 0; s < layout.segments; s++) {
          const o = s * 6
          const x = (layout.segBase[o] + layout.segBase[o + 3]) / 2
          const y = (layout.segBase[o + 1] + layout.segBase[o + 4]) / 2
          if (x > x0 && x < x1 && y > y0 && y < y1 && layout.segInt[s * 2] > 0.05) count++
        }
        return count
      },
      /** Dónde dibuja la escena la red en este momento: el corrimiento vertical del grupo, en píxeles. */
      /** Cuántos tramos y puntos se mandaron a dibujar en el último cuadro. */
      drawn: () => ({
        segments: objects.lines.reduce((sum, line) => sum + (line.visible ? line.geometry.instanceCount : 0), 0),
        dots: parts.dotGeometry.drawRange.count,
      }),
      shift: () => {
        const g = group.current
        if (!g) return NaN
        return g.position.y / g.scale.y
      },
      liveSum: () => parts.live.reduce((sum, v) => sum + v, 0),
      knife,
      samples: () => seen.current,
      baseSum: parts.baseSum,
    })
  }, [layout, parts, objects, knife, toLayout])

  useFrame(() => {
    const now = performance.now() / 1000
    materials.dot.uniforms.uTime.value = now
    if (!flat) place(window.scrollX, window.scrollY)
    const s = input.current

    // El cuchillo: une los puntos del recorrido del mouse y corta lo que cruza.
    if (s.trail.length) {
      if (knife) {
        for (const sample of s.trail) {
          if (now - sample.t > 10) {
            previous.current = null
            continue
          }
          seen.current++
          const [x, y] = toLayout(sample.x, sample.y, sample.sx, sample.sy)
          const prev = previous.current
          if (prev && sample.joined) cutAlong(parts.cuts, layout, prev.x, prev.y, x, y, prev.t, sample.t)
          previous.current = { x, y, t: sample.t }
        }
      }
      s.trail.length = 0
    }

    cutting.current = parts.cuts.active.length > 0
    if (!parts.cuts.active.length) {
      if (tipsShown.current) {
        parts.tipGeometry.setDrawRange(0, 0)
        tipsShown.current = 0
      }
      return
    }
    const step = stepCuts(parts.cuts, layout, now, 1, parts.live, parts.dotSize, parts.tipData)
    if (step.segHi > step.segLo) {
      const buffer = parts.lineBuffer
      buffer.clearUpdateRanges()
      buffer.addUpdateRange(step.segLo * 6, (step.segHi - step.segLo) * 6)
      buffer.needsUpdate = true
    }
    if (step.dotHi > step.dotLo) {
      const attribute = parts.dotGeometry.attributes.aSize as THREE.BufferAttribute
      attribute.clearUpdateRanges()
      attribute.addUpdateRange(step.dotLo, step.dotHi - step.dotLo)
      attribute.needsUpdate = true
    }
    for (let i = 0; i < step.tips; i++) {
      parts.tipPos[i * 3] = parts.tipData[i * 4]
      parts.tipPos[i * 3 + 1] = parts.tipData[i * 4 + 1]
      parts.tipPos[i * 3 + 2] = parts.tipData[i * 4 + 2]
      parts.tipInt[i] = parts.tipData[i * 4 + 3]
    }
    if (step.tips || tipsShown.current) {
      ;(parts.tipGeometry.attributes.position as THREE.BufferAttribute).needsUpdate = true
      ;(parts.tipGeometry.attributes.aInt as THREE.BufferAttribute).needsUpdate = true
      parts.tipGeometry.setDrawRange(0, step.tips)
      tipsShown.current = step.tips
    }
  })

  return (
    <group ref={group}>
      <primitive object={objects.halos} />
      {objects.lines.map((line, i) => (
        <primitive key={i} object={line} />
      ))}
      <primitive object={objects.dots} />
      <primitive object={objects.tips} />
    </group>
  )
}
