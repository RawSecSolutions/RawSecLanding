import Link from 'next/link'
import { SERVICES } from '@/content/site'
import { contactHref, contactTarget } from '@/lib/contact'
import { Icon } from '@/components/Icon'
import { SectionTitle } from '@/components/SectionTitle'

type ServiceLinkProps = {
  id: string
  cta: string
  href?: string
  message?: string
}

function ServiceLink({ id, cta, href, message }: ServiceLinkProps) {
  if (href) {
    return (
      <Link className="btn btn-primary btn-sm service-cta" href={href} data-track={`servicio_${id}`}>
        {cta}
      </Link>
    )
  }
  return (
    <a className="btn btn-primary btn-sm service-cta" href={contactHref(message ?? '')} data-track={`servicio_${id}`} {...contactTarget}>
      {cta}
    </a>
  )
}

export function Services() {
  return (
    <section className="section" id="servicios">
      <div className="container">
        <SectionTitle title={SERVICES.title} lead={SERVICES.lead} />
        <div className="services">
          {SERVICES.main.map(service => (
            <article key={service.id} className={`service tone-${service.tone}`} id={`servicio-${service.id}`} data-tilt>
              <span className="service-icon"><Icon name={service.icon} size={22} /></span>
              <h3>{service.title}</h3>
              <p>{service.text}</p>
              <dl className="service-prices">
                {service.prices.map(price => (
                  <div key={price.label}>
                    <dt>{price.label}</dt>
                    <dd>{price.value}</dd>
                  </div>
                ))}
              </dl>
              <p className="service-terms">{service.terms}</p>
              <ServiceLink
                id={service.id}
                cta={service.cta}
                href={'href' in service ? service.href : undefined}
                message={'message' in service ? service.message : undefined}
              />
            </article>
          ))}
        </div>
        <div className="services-more">
          {SERVICES.extra.map(service => (
            <article key={service.id} className={`service service-small tone-${service.tone}`} id={`servicio-${service.id}`} data-tilt>
              <span className="service-icon"><Icon name={service.icon} size={20} /></span>
              <h3>{service.title}</h3>
              <p>{service.text}</p>
              <p className="service-price">{service.price}</p>
              <ServiceLink
                id={service.id}
                cta={service.cta}
                href={'href' in service ? service.href : undefined}
                message={'message' in service ? service.message : undefined}
              />
            </article>
          ))}
        </div>
        <p className="addon">{SERVICES.addon}</p>
      </div>
    </section>
  )
}
