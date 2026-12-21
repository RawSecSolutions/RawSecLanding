import type { Metadata } from 'next'
import { ContactBar } from '@/components/ContactBar'
import { Faq } from '@/components/Faq'
import { Footer } from '@/components/Footer'
import { Icon } from '@/components/Icon'
import { Logo } from '@/components/Logo'
import { SectionTitle } from '@/components/SectionTitle'
import { MESSAGES, RESCUE_ONLINE_HOURS, RESCUE_PAGE } from '@/content/site'
import { contactHref, contactTarget, hasWhatsApp, phoneHref } from '@/lib/contact'

export const metadata: Metadata = {
  title: `Rescate de webs hackeadas: en línea en ${RESCUE_ONLINE_HOURS} horas`,
  description: RESCUE_PAGE.lead,
  alternates: { canonical: '/rescate' },
}

function RescueButtons({ source }: { source: string }) {
  return (
    <div className="cta-row">
      <a className="btn btn-rescue" href={contactHref(MESSAGES.rescate, 'Rescate de web hackeada')} data-track={`contacto_rescate_${source}`} {...contactTarget}>
        <Icon name={hasWhatsApp ? 'message' : 'mail'} size={18} />
        {hasWhatsApp ? 'Escríbeme por WhatsApp' : 'Escríbeme ahora'}
      </a>
      {phoneHref ? (
        <a className="btn btn-secondary" href={phoneHref} data-track={`llamar_rescate_${source}`}>
          <Icon name="phone" size={18} /> Llámame
        </a>
      ) : null}
    </div>
  )
}

export default function RescuePage() {
  return (
    <>
      <header className="nav">
        <div className="container nav-inner">
          <Logo />
          <a className="btn btn-rescue btn-sm" href={contactHref(MESSAGES.rescate, 'Rescate de web hackeada')} data-track="contacto_rescate_barra" {...contactTarget}>
            {hasWhatsApp ? 'WhatsApp' : 'Escríbeme'}
          </a>
        </div>
      </header>
      <main id="contenido">
        <section className="hero hero-rescue">
          <div className="container container-narrow">
            <p className="eyebrow eyebrow-rescue"><Icon name="alert" size={18} /> Rescate urgente</p>
            <h1>{RESCUE_PAGE.title}</h1>
            <p className="lead">{RESCUE_PAGE.lead}</p>
            <RescueButtons source="portada" />
            <ul className="trust-row">
              {RESCUE_PAGE.signals.map(signal => (
                <li key={signal}><Icon name="check" size={16} /> {signal}</li>
              ))}
            </ul>
          </div>
        </section>
        <section className="section section-alt">
          <div className="container">
            <SectionTitle title="Cómo funciona" />
            <ol className="steps">
              {RESCUE_PAGE.steps.map((step, index) => (
                <li key={step.title} className="step step-rescue">
                  <span className="step-number" aria-hidden="true">{index + 1}</span>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
        <section className="section">
          <div className="container container-narrow">
            <article className="case case-highlight">
              <h2>{RESCUE_PAGE.case.title}</h2>
              <p>{RESCUE_PAGE.case.text}</p>
            </article>
          </div>
        </section>
        <Faq title="Preguntas" items={RESCUE_PAGE.faq} id="preguntas" alt />
        <section className="section">
          <div className="container container-narrow center">
            <h2>Cada hora cuenta: escríbeme ahora</h2>
            <p className="lead">El diagnóstico es gratis y te digo el precio antes de tocar nada.</p>
            <RescueButtons source="cierre" />
          </div>
        </section>
      </main>
      <Footer />
      <ContactBar message={MESSAGES.rescate} source="rescate" tone="rescate" />
    </>
  )
}
