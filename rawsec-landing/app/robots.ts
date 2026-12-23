import type { MetadataRoute } from 'next'
import { SITE } from '@/content/site'

// Se arma una vez al compilar. Cloudflare lo necesita: ahí la página son solo archivos.
export const dynamic = 'force-static'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/' },
    sitemap: `${SITE.url}/sitemap.xml`,
  }
}
