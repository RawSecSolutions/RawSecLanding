type Gtag = (...args: unknown[]) => void

/** Envía un evento a Google Analytics si está cargado; si no, no hace nada. */
export function track(event: string, params: Record<string, string> = {}): void {
  if (typeof window === 'undefined') return
  const gtag = (window as unknown as { gtag?: Gtag }).gtag
  if (typeof gtag !== 'function') return
  gtag('event', event, { pagina: window.location.pathname, ...params })
}
