import Link from 'next/link'
import { HERO, MESSAGES } from '@/content/site'
import { contactHref, contactTarget } from '@/lib/contact'
import { Icon } from '@/components/Icon'
import { CrystalSpot } from '@/components/three/CrystalSpot'

export function Hero() {
  return (
    <section className="hero" id="inicio">
      <div className="container hero-grid">
        <div className="hero-copy">
          <h1>{HERO.title}</h1>
          <p className="lead">{HERO.lead}</p>
          <div className="cta-row">
            <Link className="btn btn-rescue" href="/rescate" data-track="ir_rescate">
              {HERO.rescue}
            </Link>
            <a className="btn btn-primary" href={contactHref(MESSAGES.pagina)} data-track="contacto_portada" {...contactTarget}>
              {HERO.primary}
            </a>
          </div>
          <ul className="trust-row">
            {HERO.trust.map(item => (
              <li key={item}><Icon name="check" size={16} /> {item}</li>
            ))}
          </ul>
        </div>
        <CrystalSpot name="hero" />
      </div>
    </section>
  )
}
