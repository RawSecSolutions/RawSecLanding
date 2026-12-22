'use client'

import Link from 'next/link'
import { useState } from 'react'
import { contactHref, hasWhatsApp } from '@/lib/contact'
import { track } from '@/lib/track'

const NEEDS = ['Recuperar una web hackeada', 'Página web nueva', 'Sistema a medida', 'Mantención mensual', 'Ley de datos personales', 'Otra cosa']

/**
 * El formulario no guarda nada en un servidor: arma el mensaje y lo abre en
 * WhatsApp (o en tu correo, si no hay número configurado) para que lo envíes tú.
 */
export function ContactForm() {
  const [error, setError] = useState('')

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const name = String(data.get('nombre') ?? '').trim()
    const phone = String(data.get('telefono') ?? '').trim()
    const site = String(data.get('web') ?? '').trim()
    const need = String(data.get('necesidad') ?? '').trim()
    const detail = String(data.get('detalle') ?? '').trim()

    if (!name || !phone || !need) {
      setError('Completa tu nombre, tu teléfono y qué necesitas.')
      return
    }
    if (data.get('consentimiento') !== 'si') {
      setError('Para responderte necesito que aceptes el uso de tus datos.')
      return
    }
    setError('')

    const lines = [
      `Hola Emilio, soy ${name}.`,
      `Necesito: ${need}.`,
      detail ? `Detalle: ${detail}` : '',
      site ? `Mi web: ${site}` : '',
      `Mi teléfono: ${phone}`,
    ].filter(Boolean)

    track('formulario_enviado', { necesidad: need })
    const href = contactHref(lines.join('\n'), `Consulta: ${need}`)
    if (hasWhatsApp) window.open(href, '_blank', 'noopener,noreferrer')
    else window.location.href = href
  }

  return (
    <form className="form" onSubmit={onSubmit} noValidate>
      <label>
        Nombre
        <input name="nombre" type="text" maxLength={80} autoComplete="name" required />
      </label>
      <label>
        WhatsApp o teléfono
        <input name="telefono" type="tel" maxLength={30} autoComplete="tel" inputMode="tel" required />
      </label>
      <label>
        Tu web (opcional)
        <input name="web" type="url" maxLength={200} inputMode="url" placeholder="https://" />
      </label>
      <label>
        Qué necesitas
        <select name="necesidad" required defaultValue="">
          <option value="" disabled>Elige una opción</option>
          {NEEDS.map(need => <option key={need} value={need}>{need}</option>)}
        </select>
      </label>
      <label className="form-wide">
        Cuéntame más (opcional)
        <textarea name="detalle" rows={3} maxLength={1000} />
      </label>
      <label className="form-check form-wide">
        <input name="consentimiento" type="checkbox" value="si" />
        <span>Acepto que uses estos datos solo para responderme. <Link href="/privacidad">Política de privacidad</Link></span>
      </label>
      {error ? <p className="form-error form-wide" role="alert">{error}</p> : null}
      <button type="submit" className="btn btn-primary form-wide">
        {hasWhatsApp ? 'Enviar por WhatsApp' : 'Enviar por correo'}
      </button>
      <p className="form-note form-wide">
        No guardo tus datos en esta página: el mensaje se abre en {hasWhatsApp ? 'WhatsApp' : 'tu correo'} y lo envías tú.
      </p>
    </form>
  )
}
