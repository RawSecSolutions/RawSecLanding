/**
 * CSP de cada página: el navegador solo ejecuta los archivos del sitio y los scripts escritos en la
 * página cuya huella (SHA-256) está en la lista. Un script que alguien logre inyectar no calza y no corre.
 *
 * Se suma a la regla general de security-headers.json: el navegador exige cumplir las dos.
 * - 'unsafe-inline' en estilos: React y el 3D escriben estilos en los elementos.
 * - static.cloudflareinsights.com: Cloudflare agrega ahí su contador de visitas (Web Analytics) al servir
 *   la página; los datos vuelven por rawsec.cl/cdn-cgi/rum.
 * - blob: en worker-src: capability.ts prueba la tarjeta de video en un worker armado al vuelo.
 */
import { createHash } from 'node:crypto'

/** Largo máximo de una línea de `_headers` en Cloudflare. */
export const HEADER_LINE_LIMIT = 2000

const VISITS = 'https://static.cloudflareinsights.com'

const INLINE_SCRIPT = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi

/** Huellas de los scripts escritos en la página. Los de datos (JSON-LD) no se ejecutan y no la necesitan. */
export function inlineScriptHashes(html) {
  const hashes = new Set()
  for (const [, attributes, code] of html.matchAll(INLINE_SCRIPT)) {
    if (/\ssrc=/i.test(attributes) || /type="application\/(ld\+)?json"/i.test(attributes)) continue
    hashes.add(`'sha256-${createHash('sha256').update(code, 'utf8').digest('base64')}'`)
  }
  return [...hashes]
}

export function pagePolicy(html, { analytics = false } = {}) {
  const tag = analytics ? ' https://www.googletagmanager.com' : ''
  const measure = analytics ? ' https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com' : ''
  return [
    "default-src 'self'",
    [`script-src 'self' ${VISITS}`, ...inlineScriptHashes(html)].join(' ') + tag,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob:${measure}`,
    `connect-src 'self'${measure}`,
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ')
}

/** Deja la regla dentro de la página, antes de cualquier script. */
export function withMetaPolicy(html, policy) {
  const result = html.replace(/<head>/i, head => `${head}<meta http-equiv="Content-Security-Policy" content="${policy}"/>`)
  if (result === html) throw new Error('La página no tiene <head>: no se pudo poner el CSP.')
  return result
}
