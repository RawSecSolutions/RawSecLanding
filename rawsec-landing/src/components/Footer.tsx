import Link from 'next/link'
import { Logo } from '@/components/Logo'
import { SITE, MESSAGES } from '@/content/site'
import { contactHref, contactTarget, hasWhatsApp } from '@/lib/contact'

export function Footer() {
  const year = new Date().getFullYear()
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <div className="footer-brand">
          <Logo />
          <p>{SITE.tagline}, por {SITE.person}.</p>
          <p>{SITE.zones}.</p>
        </div>
        <nav className="footer-links" aria-label="Contacto y legales">
          {hasWhatsApp ? <a href={contactHref(MESSAGES.general)} {...contactTarget}>WhatsApp</a> : null}
          <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
          <a href={SITE.instagram} target="_blank" rel="noopener noreferrer">Instagram</a>
          <Link href="/privacidad">Política de privacidad</Link>
        </nav>
      </div>
      <div className="container footer-legal">
        <p>© {year} {SITE.brand} · {SITE.person}</p>
      </div>
    </footer>
  )
}
