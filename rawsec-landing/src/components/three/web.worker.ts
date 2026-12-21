/**
 * Arma la red cósmica en un hilo aparte: en una página larga son miles de hilos y, así,
 * armarla no traba la página ni la pantalla de carga.
 */
import { buildCosmicWeb, layoutBuffers, type WebPlan } from './cosmic-web'

type Job = { id: number; plan: WebPlan }

const scope = self as unknown as {
  onmessage: ((event: MessageEvent<Job>) => void) | null
  postMessage: (message: unknown, transfer: Transferable[]) => void
}

scope.onmessage = event => {
  const { id, plan } = event.data
  const layout = buildCosmicWeb(plan)
  scope.postMessage({ id, layout }, layoutBuffers(layout))
}
