import type { Metadata } from 'next'
import { About } from '@/components/About'
import { CarePlans } from '@/components/CarePlans'
import { Cases } from '@/components/Cases'
import { ContactBar } from '@/components/ContactBar'
import { Faq } from '@/components/Faq'
import { FinalCta } from '@/components/FinalCta'
import { Footer } from '@/components/Footer'
import { Guarantees } from '@/components/Guarantees'
import { Hero } from '@/components/Hero'
import { HowIWork } from '@/components/HowIWork'
import { Loader } from '@/components/Loader'
import { LoaderLock } from '@/components/LoaderLock'
import { Nav } from '@/components/Nav'
import { Services } from '@/components/Services'
import { SiteStage } from '@/components/three/SiteStage'
import { FAQ, PRICES, SITE } from '@/content/site'

export const metadata: Metadata = {
  alternates: { canonical: '/' },
}

function offer(name: string, price: number) {
  return { '@type': 'Offer', itemOffered: { '@type': 'Service', name }, price, priceCurrency: 'CLP' }
}

function offerFrom(name: string, minPrice: number) {
  return {
    '@type': 'Offer',
    itemOffered: { '@type': 'Service', name },
    priceSpecification: { '@type': 'PriceSpecification', minPrice, priceCurrency: 'CLP' },
  }
}

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'ProfessionalService',
  name: SITE.brand,
  description: 'Recuperación de webs hackeadas en 24 horas, páginas web y sistemas a medida a nombre del cliente, y mantención mensual.',
  url: SITE.url,
  email: SITE.email,
  founder: { '@type': 'Person', name: SITE.person, sameAs: [SITE.linkedin] },
  areaServed: [
    { '@type': 'City', name: 'La Serena' },
    { '@type': 'City', name: 'Santiago' },
    { '@type': 'Country', name: 'Chile' },
  ],
  sameAs: [SITE.instagram, SITE.github],
  hasOfferCatalog: {
    '@type': 'OfferCatalog',
    name: 'Servicios',
    itemListElement: [
      offer('Página simple', PRICES.landing),
      offer('Sitio de hasta 5 páginas', PRICES.sitio),
      offerFrom('Página editable', PRICES.webConPanel),
      // Sin precio: se cotiza según lo que necesite cada negocio.
      { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Sistema a medida' } },
      offerFrom('Recuperación de webs hackeadas', PRICES.rescate),
    ],
  },
}

export default function HomePage() {
  return (
    <>
      <LoaderLock />
      <Loader />
      <Nav />
      <main id="contenido">
        <Hero />
        <Guarantees />
        <Services />
        <HowIWork />
        <Cases />
        <CarePlans />
        <About />
        <Faq title={FAQ.title} items={FAQ.items} alt />
        <FinalCta />
      </main>
      <Footer />
      <ContactBar />
      <SiteStage />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </>
  )
}
