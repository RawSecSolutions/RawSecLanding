/**
 * Ventana para las pruebas en navegador (tests/e2e): solo existe si la prueba pone
 * `window.__rawsecTest = true` antes de cargar la página. Para un visitante no hace nada.
 */
type ProbeWindow = Window & { __rawsecTest?: boolean; __rawsec?: Record<string, Record<string, unknown>> }

/** Si la página la abrió una prueba. */
export function testing(): boolean {
  return typeof window !== 'undefined' && (window as ProbeWindow).__rawsecTest === true
}

export function probe(stage: string, key: string, value: unknown): void {
  if (typeof window === 'undefined') return
  const w = window as ProbeWindow
  if (!w.__rawsecTest) return
  w.__rawsec ??= {}
  w.__rawsec[stage] ??= {}
  w.__rawsec[stage][key] = value
}
