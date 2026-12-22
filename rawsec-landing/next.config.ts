import type { NextConfig } from 'next'
/**
 * Reglas de seguridad que el navegador aplica en toda la página: nadie la puede meter dentro de otra
 * para engañar a alguien, ni mandar el formulario a otro lado, ni usar la cámara o la ubicación.
 * En Cloudflare las pone `scripts/cloudflare.mjs`, que lee este mismo archivo.
 */
import SECURITY_HEADERS from './security-headers.json'

/** En Cloudflare la página va como archivos sueltos (carpeta `out`); en Vercel la sirve Next. */
const forCloudflare = process.env.PUBLICAR_EN === 'cloudflare'

const nextConfig: NextConfig = {
  poweredByHeader: false,
  ...(forCloudflare
    ? { output: 'export', images: { unoptimized: true } }
    : { headers: async () => [{ source: '/:path*', headers: SECURITY_HEADERS }] }),
}

export default nextConfig
