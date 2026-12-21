'use client'

import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js'
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js'
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js'
import type { StageTier, ThemeName } from './capability'
import { buildCosmicWeb } from './cosmic-web'
import type { Input } from './input'
import { probe, testing } from './probe'
import { createCuts, cutAlong, stepCuts } from './web-cuts'

/**
 * La red cósmica dibujada: hilos, galaxias, cúmulos que brillan y las puntas que se tejen.
 * La red no se mueve; solo cambian los hilos que corta el mouse, así cada cuadro cuesta
 * lo que se está animando y no toda la red.
 *
 * Todo es opaco y se mezcla con «mínimo» en claro y «máximo» en oscuro: lo más marcado gana,
 * sin bordes entre puntos que se tocan, y el vidrio del cristal la ve y la refracta.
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
uniform float uScale;
uniform float uTime;
uniform float uTwinkle;
varying float vInt;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  float twinkle = 1.0 - uTwinkle * 0.24 * (0.5 + 0.5 * sin(uTime * (0.6 + aPhase * 1.7) + aPhase * 40.0));
  vInt = aInt * twinkle;
  gl_PointSize = aSize > 0.0 ? aSize * uScale / -mv.z : 0.0;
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

function pointMaterial(soft: number, twinkle: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: POINT_VERTEX,
    fragmentShader: POINT_FRAGMENT,
    uniforms: {
      uBg: { value: new THREE.Color() },
      uNet: { value: new THREE.Color() },
      uScale: { value: 1 },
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

type Props = {
  stage: 'hero' | 'box'
  tier: StageTier
  theme: ThemeName
  colors: WebColors
  input: React.MutableRefObject<Input>
  /** Si el mouse corta la red (solo en computador). */
  knife: boolean
  /** Profundidad del plano de la red y alto visible en z = 0, para pasar de la pantalla a la red. */
  z: number
  visibleHeight: number
  cameraZ: number
}

export function CosmicWeb({ stage, tier, theme, colors, input, knife, z, visibleHeight, cameraZ }: Props) {
  const { size, viewport, gl } = useThree()
  const [planned, setPlanned] = useState({ w: size.width, h: size.height })

  // La red se arma para el tamaño del lienzo; solo se vuelve a armar si cambia bastante (girar el celular).
  useEffect(() => {
    const far = Math.abs(size.width - planned.w) > planned.w * 0.12 || Math.abs(size.height - planned.h) > planned.h * 0.12
    if (!far) return
    const id = setTimeout(() => setPlanned({ w: size.width, h: size.height }), 300)
    return () => clearTimeout(id)
  }, [size.width, size.height, planned])

  const plane = useMemo(() => {
    const depth = (cameraZ - z) / cameraZ
    const height = visibleHeight * depth
    const width = height * (planned.w / Math.max(1, planned.h))
    return { width, height, k: height / Math.max(1, planned.h) }
  }, [planned, cameraZ, z, visibleHeight])

  const layout = useMemo(() => {
    // En la portada, la red baja detrás del texto para que se lea.
    let quiet = null
    const copy = stage === 'hero' ? gl.domElement.closest('.hero')?.querySelector('.hero-copy') : null
    if (copy) {
      const c = gl.domElement.getBoundingClientRect()
      const b = copy.getBoundingClientRect()
      if (c.width > 0 && c.height > 0) {
        const x = (v: number) => ((v - c.left) / c.width - 0.5) * plane.width
        const y = (v: number) => -((v - c.top) / c.height - 0.5) * plane.height
        quiet = { x0: x(b.left), x1: x(b.right), y0: y(b.bottom), y1: y(b.top) }
      }
    }
    return buildCosmicWeb({
      width: plane.width,
      height: plane.height,
      k: plane.k,
      z,
      mode: stage,
      cellPx: stage === 'box' ? 74 : tier === 'alta' ? 112 : 100,
      seed: 20261221,
      quiet,
    })
  }, [plane, z, stage, tier, gl])

  const parts = useMemo(() => {
    const live = Float32Array.from(layout.segBase)
    const lineColors = new Float32Array(layout.segments * 6)
    const lineGeometry = new LineSegmentsGeometry()
    lineGeometry.setPositions(live)
    lineGeometry.setColors(lineColors)
    for (const name of ['instanceStart', 'instanceColorStart'] as const) {
      ;(lineGeometry.attributes[name] as THREE.InterleavedBufferAttribute).data.setUsage(THREE.DynamicDrawUsage)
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
    tipGeometry.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(MAX_TIPS).fill(TIP_PX * plane.k), 1))
    tipGeometry.setAttribute('aInt', new THREE.BufferAttribute(tipInt, 1).setUsage(THREE.DynamicDrawUsage))
    tipGeometry.setAttribute('aPhase', new THREE.BufferAttribute(new Float32Array(MAX_TIPS), 1))
    tipGeometry.setDrawRange(0, 0)

    let baseSum = 0
    for (let i = 0; i < layout.segBase.length; i++) baseSum += layout.segBase[i]

    const cuts = createCuts(layout)
    if (testing()) cuts.history = []
    return { live, lineColors, lineGeometry, dotSize, dotGeometry, haloGeometry, tipData, tipPos, tipInt, tipGeometry, baseSum, cuts }
  }, [layout, plane.k])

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
    const lines = new LineSegments2(parts.lineGeometry, materials.line)
    const dots = new THREE.Points(parts.dotGeometry, materials.dot)
    const halos = new THREE.Points(parts.haloGeometry, materials.halo)
    const tips = new THREE.Points(parts.tipGeometry, materials.tip)
    halos.renderOrder = -6
    lines.renderOrder = -5
    dots.renderOrder = -4
    tips.renderOrder = -3
    for (const object of [lines, dots, halos, tips]) object.frustumCulled = false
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
    const colorBuffer = (parts.lineGeometry.attributes.instanceColorStart as THREE.InterleavedBufferAttribute).data
    colorBuffer.clearUpdateRanges()
    colorBuffer.needsUpdate = true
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
    const scale = (size.height * viewport.dpr) / 2 / Math.tan(THREE.MathUtils.degToRad(17))
    for (const material of [materials.dot, materials.halo, materials.tip]) material.uniforms.uScale.value = scale
    materials.line.resolution.set(size.width, size.height)
  }, [size.width, size.height, viewport.dpr, materials])

  useEffect(
    () => () => {
      parts.lineGeometry.dispose()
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

  const previous = useRef<{ x: number; y: number; t: number } | null>(null)
  const tipsShown = useRef(0)
  /** Cuántos puntos del recorrido del mouse vio el cuchillo (para las pruebas). */
  const seen = useRef(0)

  // Para las pruebas en navegador (tests/e2e): no hace nada para un visitante.
  useEffect(() => {
    const toPlane = (clientX: number, clientY: number): [number, number] => {
      const r = input.current.rect()
      return [((clientX - r.left) / r.width - 0.5) * plane.width, -((clientY - r.top) / r.height - 0.5) * plane.height]
    }
    probe(stage, 'web', {
      filaments: layout.filaments,
      segments: layout.segments,
      dots: layout.dots,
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
      toPlane,
      liveSum: () => parts.live.reduce((sum, v) => sum + v, 0),
      knife,
      samples: () => seen.current,
      baseSum: parts.baseSum,
    })
  }, [stage, layout, parts, plane, input, knife])

  useFrame(() => {
    const now = performance.now() / 1000
    materials.dot.uniforms.uTime.value = now
    const s = input.current

    // El cuchillo: une los puntos del recorrido del mouse y corta lo que cruza.
    if (s.trail.length) {
      if (knife) {
        const r = s.rect()
        for (const sample of s.trail) {
          if (now - sample.t > 10 || r.width === 0) {
            previous.current = null
            continue
          }
          seen.current++
          const x = ((sample.x - r.left) / r.width - 0.5) * plane.width
          const y = -((sample.y - r.top) / r.height - 0.5) * plane.height
          const prev = previous.current
          if (prev && sample.joined) cutAlong(parts.cuts, layout, prev.x, prev.y, x, y, prev.t, sample.t)
          previous.current = { x, y, t: sample.t }
        }
      }
      s.trail.length = 0
    }

    if (!parts.cuts.active.length) {
      if (tipsShown.current) {
        parts.tipGeometry.setDrawRange(0, 0)
        tipsShown.current = 0
      }
      return
    }
    const step = stepCuts(parts.cuts, layout, now, plane.k, parts.live, parts.dotSize, parts.tipData)
    if (step.segHi > step.segLo) {
      const buffer = (parts.lineGeometry.attributes.instanceStart as THREE.InterleavedBufferAttribute).data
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
    <group>
      <primitive object={objects.halos} />
      <primitive object={objects.lines} />
      <primitive object={objects.dots} />
      <primitive object={objects.tips} />
    </group>
  )
}
