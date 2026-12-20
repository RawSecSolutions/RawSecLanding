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
import { Nav } from '@/components/Nav'
import { RescueStrip } from '@/components/RescueStrip'
import { Services } from '@/components/Services'
import { FAQ, SITE } from '@/content/site'

export const metadata: Metadata = {
  alternates: { canonical: '/' },
}

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'ProfessionalService',
  name: SITE.brand,
  description: 'Webs y sistemas a medida, rescate de webs hackeadas y mantención mensual.',
  url: SITE.url,
  email: SITE.email,
  founder: { '@type': 'Person', name: SITE.person },
  areaServed: [
    { '@type': 'City', name: 'La Serena' },
    { '@type': 'City', name: 'Santiago' },
    { '@type': 'Country', name: 'Chile' },
  ],
  sameAs: [SITE.instagram, SITE.github],
}

export default function HomePage() {
  return (
    <>
      <Nav />
      <main id="contenido">
        <Hero />
        <RescueStrip />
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
