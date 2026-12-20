import { SITE } from '@/content/site'

export const hasWhatsApp = SITE.whatsapp.trim().length > 0

export function whatsappHref(message: string): string {
  return `https://wa.me/${SITE.whatsapp.trim()}?text=${encodeURIComponent(message)}`
}

export function mailHref(subject: string, body = ''): string {
  const query = [`subject=${encodeURIComponent(subject)}`]
  if (body) query.push(`body=${encodeURIComponent(body)}`)
  return `mailto:${SITE.email}?${query.join('&')}`
}

/** WhatsApp cuando hay número configurado; si no, un correo con el mismo mensaje. */
export function contactHref(message: string, subject = 'Consulta desde la web'): string {
  return hasWhatsApp ? whatsappHref(message) : mailHref(subject, message)
}

export const phoneHref: string | null = hasWhatsApp ? `tel:+${SITE.whatsapp.trim()}` : null

/** Abre el contacto en una pestaña nueva solo cuando es WhatsApp. */
export const contactTarget = hasWhatsApp ? { target: '_blank', rel: 'noopener noreferrer' } : {}
