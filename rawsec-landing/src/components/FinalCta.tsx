import { FINAL_CTA, MESSAGES } from '@/content/site'
import { contactHref, contactTarget, hasWhatsApp, phoneHref } from '@/lib/contact'
import { ContactForm } from '@/components/ContactForm'
import { Icon } from '@/components/Icon'

export function FinalCta() {
  return (
    <section className="section" id="contacto">
      <div className="container final-cta">
        <div>
          <h2>{FINAL_CTA.title}</h2>
          <p className="lead">{FINAL_CTA.text}</p>
          <div className="cta-row">
            <a className="btn btn-primary" href={contactHref(MESSAGES.general)} data-track="contacto_final" {...contactTarget}>
              <Icon name={hasWhatsApp ? 'message' : 'mail'} size={18} />
              {hasWhatsApp ? 'Escríbeme por WhatsApp' : 'Escríbeme'}
            </a>
            {phoneHref ? (
              <a className="btn btn-secondary" href={phoneHref} data-track="llamar_final">
                <Icon name="phone" size={18} /> Llámame
              </a>
            ) : null}
          </div>
          <div className="final-crystal" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="crystal-img-light" src="/img/cristal-claro.webp" alt="" width={230} height={270} loading="lazy" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="crystal-img-dark" src="/img/cristal-oscuro.webp" alt="" width={230} height={270} loading="lazy" />
          </div>
        </div>
        <ContactForm />
      </div>
    </section>
  )
}
