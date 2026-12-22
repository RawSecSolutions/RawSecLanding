import type { StagePhase } from './stage-events'

/**
 * Cuándo se va la pantalla de carga. Sin React, para probarlo aparte (tests/unit/loader-plan.test.ts).
 * Los tiempos van en milisegundos desde que se abrió la página.
 */
export const LOADER = {
  /** Lo mínimo que se ve, para que no sea un parpadeo. */
  minMs: 650,
  /** Si este equipo no corre el 3D, solo espera la letra. */
  minNoStageMs: 200,
  /** Lo máximo, para no dejar a nadie esperando si algo falla: la página se muestra igual y el 3D aparece cuando esté. */
  maxMs: 8000,
} as const

/** Los pasos que llenan la barra, en orden. */
export const STEPS: StagePhase[] = ['letra', 'codigo', 'red', 'listo', 'fluido']

export type LoaderReason = 'listo' | 'sin-3d' | 'tope'

export type LoaderState = {
  /** Cuánto se llena la barra, de 0 a 1. */
  progress: number
  done: boolean
  reason: LoaderReason | null
}

export function loaderState(elapsedMs: number, phases: Partial<Record<StagePhase, number>>): LoaderState {
  const has = (phase: StagePhase) => phases[phase] !== undefined
  const late = elapsedMs >= LOADER.maxMs
  if (has('sin-3d')) {
    const ok = has('letra') && elapsedMs >= LOADER.minNoStageMs
    return { progress: has('letra') ? 1 : 0.5, done: ok || late, reason: ok ? 'sin-3d' : late ? 'tope' : null }
  }
  const progress = Math.max(0.08, STEPS.filter(has).length / STEPS.length)
  if (has('letra') && has('fluido') && elapsedMs >= LOADER.minMs) return { progress: 1, done: true, reason: 'listo' }
  if (late) return { progress, done: true, reason: 'tope' }
  return { progress, done: false, reason: null }
}
