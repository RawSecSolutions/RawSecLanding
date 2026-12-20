import type { Metadata } from 'next'
import { About } from '@/components/About'
import { AgencyVsMe } from '@/components/AgencyVsMe'
import { CarePlans } from '@/components/CarePlans'
import { Cases } from '@/components/Cases'
import { ContactBar } from '@/components/ContactBar'
import { Faq } from '@/components/Faq'
import { FinalCta } from '@/components/FinalCta'
import { Footer } from '@/components/Footer'
import { Guarantees } from '@/components/Guarantees'
import { Hero } from '@/components/Hero'
import { HowIWork } from '@/components/HowIWork'
import { Nav } from '@/components/Nav'
import { RescueStrip } from '@/components/RescueStrip'
import { Services } from '@/components/Services'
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
  description: 'Páginas web y sistemas a nombre del cliente, rescate de webs hackeadas y mantención mensual sin permanencia.',
  url: SITE.url,
  email: SITE.email,
  founder: { '@type': 'Person', name: SITE.person },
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
      offer('Landing de una página', PRICES.landing),
      offer('Sitio de hasta 5 páginas', PRICES.sitio),
      offerFrom('Web con panel', PRICES.webConPanel),
      offerFrom('Sistema a medida', PRICES.sistema),
      offerFrom('Rescate de webs hackeadas', PRICES.rescate),
    ],
  },
}

export default function HomePage() {
  return (
    <>
      <Nav />
      <main id="contenido">
        <Hero />
        <RescueStrip />
        <AgencyVsMe />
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
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </>
  )
}
