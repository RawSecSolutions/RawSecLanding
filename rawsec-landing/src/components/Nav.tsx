'use client'

import { Menu, X } from 'lucide-react'
import { useState } from 'react'
import { Logo } from '@/components/Logo'
import { ThemeToggle } from '@/components/ThemeToggle'
import { MESSAGES } from '@/content/site'
import { contactHref, contactTarget, hasWhatsApp } from '@/lib/contact'

const LINKS = [
  { href: '/#agencias', label: 'Por qué yo' },
  { href: '/#servicios', label: 'Servicios' },
  { href: '/#garantias', label: 'Garantías' },
  { href: '/#planes', label: 'Planes' },
  { href: '/#casos', label: 'Casos' },
  { href: '/#preguntas', label: 'Preguntas' },
]

export function Nav() {
  const [open, setOpen] = useState(false)
  const cta = hasWhatsApp ? 'WhatsApp' : 'Escríbeme'

  return (
    <header className="nav">
      <div className="container nav-inner">
        <Logo />
        <nav className="nav-links" aria-label="Secciones">
          {LINKS.map(link => (
            <a key={link.href} href={link.href}>{link.label}</a>
          ))}
        </nav>
        <div className="nav-actions">
          <ThemeToggle />
          <a className="btn btn-primary btn-sm nav-cta" href={contactHref(MESSAGES.general)} data-track="contacto_barra" {...contactTarget}>
            {cta}
          </a>
          <button
            type="button"
            className="icon-btn nav-burger"
            aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={open}
            aria-controls="menu-movil"
            onClick={() => setOpen(value => !value)}
          >
            {open ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>
      </div>
      <nav id="menu-movil" className={`nav-mobile${open ? ' is-open' : ''}`} aria-label="Menú">
        {LINKS.map(link => (
          <a key={link.href} href={link.href} onClick={() => setOpen(false)}>{link.label}</a>
        ))}
      </nav>
    </header>
  )
}
