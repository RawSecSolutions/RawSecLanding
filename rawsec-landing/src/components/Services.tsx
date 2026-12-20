import Link from 'next/link'
import { SERVICES } from '@/content/site'
import { contactHref, contactTarget } from '@/lib/contact'
import { Icon } from '@/components/Icon'
import { SectionTitle } from '@/components/SectionTitle'

export function Services() {
  return (
    <section className="section" id="servicios">
      <div className="container">
        <SectionTitle title={SERVICES.title} lead={SERVICES.lead} />
        <div className="services">
          {SERVICES.items.map(service => {
            const className = `service tone-${service.tone}${'wide' in service && service.wide ? ' service-wide' : ''}`
            return (
              <article key={service.id} className={className} id={`servicio-${service.id}`}>
                <span className="service-icon"><Icon name={service.icon} size={22} /></span>
                <h3>{service.title}</h3>
                <p>{service.text}</p>
                <p className="service-price">{service.price}</p>
                {'href' in service ? (
                  <Link className="text-link" href={service.href} data-track={`servicio_${service.id}`}>
                    {service.cta} <Icon name="arrow" size={16} />
                  </Link>
                ) : (
                  <a className="text-link" href={contactHref(service.message)} data-track={`servicio_${service.id}`} {...contactTarget}>
                    {service.cta} <Icon name="arrow" size={16} />
                  </a>
                )}
              </article>
            )
          })}
        </div>
        <p className="addon">{SERVICES.addon}</p>
      </div>
    </section>
  )
}
