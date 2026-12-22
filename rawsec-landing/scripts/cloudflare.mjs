/**
 * Arma la página para Cloudflare en la carpeta `out`: pnpm build:cloudflare
 *
 * Compila con la dirección rawsec.cl y escribe `out/_headers`, donde Cloudflare lee las cabeceras:
 * las de seguridad (las mismas de Vercel), el caché de los archivos que nunca cambian de contenido
 * y el tipo de la imagen para compartir, que Next deja sin extensión.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'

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
const rules = [
  ['/*', security.map(({ key, value }) => `${key}: ${value}`)],
  ['/_next/static/*', ['Cache-Control: public, max-age=31536000, immutable']],
  ['/opengraph-image', ['Content-Type: image/png']],
]
writeFileSync('out/_headers', rules.map(([path, lines]) => [path, ...lines.map(line => `  ${line}`)].join('\n')).join('\n\n') + '\n')
console.log('Listo: página para Cloudflare en out/')
