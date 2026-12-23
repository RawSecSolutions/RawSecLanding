'use client'

import { Menu, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Logo } from '@/components/Logo'
import { ThemeToggle } from '@/components/ThemeToggle'
import { MESSAGES } from '@/content/site'
import { contactHref, contactTarget, hasWhatsApp } from '@/lib/contact'

const LINKS = [
  { href: '/#servicios', label: 'Servicios' },
  { href: '/#garantias', label: 'Garantías' },
  { href: '/#planes', label: 'Planes' },
  { href: '/#casos', label: 'Casos' },
  { href: '/#preguntas', label: 'Preguntas' },
]

/** La sección del menú que cruza el centro de la ventana, o vacío si ahí no hay ninguna. */
function useCurrentSection() {
  const [current, setCurrent] = useState('')
  useEffect(() => {
    const visible = new Set<string>()
    const observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) visible.add(target.id)
        else visible.delete(target.id)
      }
      setCurrent([...visible][0] ?? '')
    }, { rootMargin: '-50% 0px -50% 0px' })
    for (const { href } of LINKS) {
      const section = document.getElementById(href.split('#')[1])
      if (section) observer.observe(section)
    }
    return () => observer.disconnect()
  }, [])
  return current
}

export function Nav() {
  const [open, setOpen] = useState(false)
  const current = useCurrentSection()
  const cta = hasWhatsApp ? 'WhatsApp' : 'Escríbeme'

  return (
    <header className="nav">
      <div className="container nav-inner">
        <Logo />
        <nav className="nav-links" aria-label="Secciones">
          {LINKS.map(link => (
            <a key={link.href} href={link.href} aria-current={link.href === `/#${current}` ? 'location' : undefined}>{link.label}</a>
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
            {open ? <X size="1.25rem" aria-hidden="true" /> : <Menu size="1.25rem" aria-hidden="true" />}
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
