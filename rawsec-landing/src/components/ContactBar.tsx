import { MESSAGES } from '@/content/site'
import { contactHref, contactTarget, hasWhatsApp, phoneHref } from '@/lib/contact'
import { Icon } from '@/components/Icon'

/** Botón flotante de WhatsApp en escritorio y barra fija abajo en celular. */
export function ContactBar({ message = MESSAGES.general, source = 'general', tone = 'brand' }: { message?: string; source?: string; tone?: 'brand' | 'rescate' }) {
  const href = contactHref(message)
  return (
    <>
      {hasWhatsApp ? (
        <a className="wa-float" href={href} aria-label="Escríbeme por WhatsApp" data-track={`whatsapp_flotante_${source}`} {...contactTarget}>
          <Icon name="message" size={26} />
        </a>
      ) : null}
      <div className="contact-bar">
        <a className={`contact-bar-main${hasWhatsApp ? ' is-wa' : tone === 'rescate' ? ' is-rescue' : ''}`} href={href} data-track={`contacto_barra_movil_${source}`} {...contactTarget}>
          <Icon name={hasWhatsApp ? 'message' : 'mail'} size={18} /> {hasWhatsApp ? 'Escríbeme por WhatsApp' : 'Escríbeme'}
        </a>
        {/* Solo en la página de webs hackeadas, que es urgente: en el resto, WhatsApp usa toda la barra. */}
        {phoneHref && tone === 'rescate' ? (
          <a className="contact-bar-call" href={phoneHref} data-track={`llamar_barra_movil_${source}`}>
            <Icon name="phone" size={18} /> Llamar
          </a>
        ) : null}
      </div>
    </>
  )
}
