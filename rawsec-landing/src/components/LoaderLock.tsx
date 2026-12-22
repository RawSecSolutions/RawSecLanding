/**
 * Deja fija la página mientras se ve la pantalla de carga, desde antes de pintar nada: la marca
 * `data-carga` apaga el scroll (app/globals.css). La quita el Loader al irse, o este reloj si el
 * resto del código no llega. Sin JavaScript no corre, así que la página nunca queda trabada.
 */
const SCRIPT = `(function(d){d.dataset.carga='on';setTimeout(function(){delete d.dataset.carga},10000)})(document.documentElement)`

export function LoaderLock() {
  return <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />
}
