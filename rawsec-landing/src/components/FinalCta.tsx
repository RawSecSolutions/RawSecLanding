import { FINAL_CTA, MESSAGES } from '@/content/site'
import { contactHref, contactTarget, hasWhatsApp, mailHref } from '@/lib/contact'
import { ContactForm } from '@/components/ContactForm'
import { Icon } from '@/components/Icon'
import { CrystalSpot } from '@/components/three/CrystalSpot'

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
            {hasWhatsApp ? (
              <a className="btn btn-secondary" href={mailHref('Consulta desde la web', MESSAGES.general)} data-track="correo_final">
                <Icon name="mail" size={18} /> Prefiero correo
              </a>
            ) : null}
          </div>
          <CrystalSpot name="final" />
        </div>
        <ContactForm />
      </div>
    </section>
  )
}
