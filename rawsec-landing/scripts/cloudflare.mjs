/**
 * Arma la página para Cloudflare en la carpeta `out`: pnpm build:cloudflare
 *
 * Compila con la dirección rawsec.cl y escribe `out/_headers`, donde Cloudflare lee las cabeceras:
 * las de seguridad (las mismas de Vercel), el caché de los archivos que nunca cambian de contenido
 * y el tipo de la imagen para compartir, que Next deja sin extensión. Cada página lleva además su
 * propio CSP con la huella de sus scripts: ver `csp.mjs`.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { HEADER_LINE_LIMIT, pagePolicy, withMetaPolicy } from './csp.mjs'

const env = {
  ...process.env,
  PUBLICAR_EN: 'cloudflare',
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL || 'https://rawsec.cl',
}
const build = spawnSync('pnpm', ['exec', 'next', 'build'], { env, stdio: 'inherit' })
if (build.status !== 0) process.exit(build.status ?? 1)

for (const file of ['index.html', '404.html', 'opengraph-image']) {
  if (!existsSync(`out/${file}`)) throw new Error(`Falta out/${file}: la página no quedó completa.`)
}

const security = JSON.parse(readFileSync('security-headers.json', 'utf8'))

// Las huellas cambian en cada compilación, por eso se calculan acá y no en security-headers.json.
const pageRules = []
for (const name of readdirSync('out', { recursive: true }).filter(name => name.endsWith('.html'))) {
  const html = readFileSync(`out/${name}`, 'utf8')
  const policy = pagePolicy(html, { analytics: Boolean(env.NEXT_PUBLIC_GA_ID) })
  const line = `Content-Security-Policy: ${policy}`
  const path = name === 'index.html' ? '/' : `/${name.replace(/\.html$/, '')}`
  // La 404 responde en cualquier dirección, así que no se le puede asignar una regla. Y Cloudflare no
  // acepta líneas largas. En esos dos casos la regla va escrita dentro de la página.
  if (name.startsWith('404') || line.length + 2 > HEADER_LINE_LIMIT) {
    writeFileSync(`out/${name}`, withMetaPolicy(html, policy))
  } else {
    pageRules.push([path, [line]])
  }
}

const rules = [
  ['/*', security.map(({ key, value }) => `${key}: ${value}`)],
  ['/_next/static/*', ['Cache-Control: public, max-age=31536000, immutable']],
  ['/opengraph-image', ['Content-Type: image/png']],
  ...pageRules,
]
writeFileSync('out/_headers', rules.map(([path, lines]) => [path, ...lines.map(line => `  ${line}`)].join('\n')).join('\n\n') + '\n')
console.log('Listo: página para Cloudflare en out/')
