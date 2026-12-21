/**
 * Los pasos de la carga, para que la pantalla de carga sepa cuándo irse sin depender del 3D:
 * el 3D avisa cada paso con un evento y la pantalla los escucha (y también los que ya pasaron).
 *
 * letra: cargó Figtree · sin-3d: este equipo no corre el 3D · codigo: llegó el código del 3D ·
 * red: la red cósmica está armada · listo: el 3D dibujó sus primeros cuadros · fluido: ya corre
 * sin saltos.
 */
export type StagePhase = 'letra' | 'sin-3d' | 'codigo' | 'red' | 'listo' | 'fluido'

const EVENT = 'rawsec:carga'

type PhaseWindow = Window & { __rawsecPhases?: Record<string, number> }

/** Avisa que pasó un paso (una sola vez por paso), con el momento en que pasó. */
export function reachPhase(phase: StagePhase): void {
  if (typeof window === 'undefined') return
  const w = window as PhaseWindow
  w.__rawsecPhases ??= {}
  if (w.__rawsecPhases[phase] !== undefined) return
  w.__rawsecPhases[phase] = performance.now()
  window.dispatchEvent(new CustomEvent(EVENT, { detail: phase }))
}

/** Los pasos que ya pasaron y cuándo (en milisegundos desde que se abrió la página). */
export function reachedPhases(): Partial<Record<StagePhase, number>> {
  if (typeof window === 'undefined') return {}
  return { ...((window as PhaseWindow).__rawsecPhases ?? {}) }
}

/** Escucha los pasos nuevos. Devuelve la función para dejar de escuchar. */
export function onPhase(listener: (phase: StagePhase) => void): () => void {
  const handler = (event: Event) => listener((event as CustomEvent<StagePhase>).detail)
  window.addEventListener(EVENT, handler)
  return () => window.removeEventListener(EVENT, handler)
}
