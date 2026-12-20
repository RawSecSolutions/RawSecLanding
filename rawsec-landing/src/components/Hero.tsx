import Image from 'next/image'
import Link from 'next/link'
import { HERO, MESSAGES } from '@/content/site'
import { contactHref, contactTarget } from '@/lib/contact'
import { Icon } from '@/components/Icon'
import { HeroCrystal } from '@/components/hero/HeroCrystal'

export function Hero() {
  return (
    <section className="hero" id="inicio">
      <div className="container hero-grid">
        <div className="hero-copy">
          <h1>{HERO.title}</h1>
          <p className="lead">{HERO.lead}</p>
          <div className="cta-row">
            <a className="btn btn-primary" href={contactHref(MESSAGES.general)} data-track="contacto_portada" {...contactTarget}>
              {HERO.primary}
            </a>
            <Link className="btn btn-secondary" href="/rescate" data-track="ir_rescate">
              {HERO.secondary}
            </Link>
          </div>
          <ul className="trust-row">
            {HERO.trust.map(item => (
              <li key={item}><Icon name="check" size={16} /> {item}</li>
            ))}
          </ul>
          <div className="hero-person">
            <Image src="/team/emilio.jpg" alt="Emilio Castillo" width={56} height={56} />
            <p>{HERO.photoCaption}</p>
          </div>
        </div>
        <HeroCrystal />
      </div>
    </section>
  )
}
