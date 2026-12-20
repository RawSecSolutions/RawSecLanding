import type { MetadataRoute } from 'next'
import { SITE } from '@/content/site'

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date()
  return [
    { url: SITE.url, lastModified, changeFrequency: 'monthly', priority: 1 },
    { url: `${SITE.url}/rescate`, lastModified, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${SITE.url}/privacidad`, lastModified, changeFrequency: 'yearly', priority: 0.3 },
  ]
}
