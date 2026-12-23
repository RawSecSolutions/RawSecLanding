import type { Metadata } from 'next'
import { Footer } from '@/components/Footer'
import { Nav } from '@/components/Nav'
import { SITE } from '@/content/site'

export const metadata: Metadata = {
  title: 'Política de privacidad',
  description: 'Qué datos pide esta página, para qué los uso y cómo pedir que los corrija o los borre.',
  alternates: { canonical: '/privacidad' },
}

export default function PrivacyPage() {
  return (
    <>
      <Nav />
      <main id="contenido" className="section">
        <article className="container container-narrow legal">
          <h1>Política de privacidad</h1>
          <p className="legal-date">Última actualización: 23 de diciembre de 2026</p>

          <h2>Quién responde por tus datos</h2>
          <p>{SITE.person}, a cargo de {SITE.brand}. Me puedes escribir a <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.</p>

          <h2>Qué datos pido</h2>
          <p>En el formulario: tu nombre, tu teléfono, tu web (si quieres darla), qué necesitas y el detalle que quieras contarme. Si me escribes por WhatsApp o correo, también los datos de esa conversación.</p>

          <h2>Para qué los uso</h2>
          <p>Solo para responderte y, si trabajamos juntos, para llevar el proyecto. Si alguien de mi equipo participa en tu proyecto, ve solo los datos que necesita para hacer su parte. No los vendo ni se los paso a nadie para publicidad.</p>

          <h2>Dónde quedan</h2>
          <p>El formulario de esta página no guarda nada en un servidor: arma el mensaje y lo abre en tu WhatsApp o tu correo, y lo envías tú. La conversación queda en WhatsApp o en mi correo.</p>

          <h2>Tus derechos</h2>
          <ul>
            <li>Saber qué datos tengo tuyos.</li>
            <li>Pedir que los corrija.</li>
            <li>Pedir que los borre o que deje de usarlos.</li>
          </ul>
          <p>Para cualquiera de estas solicitudes, escríbeme a <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.</p>

          <h2>Medición</h2>
          <p>Si en esta página está activa la medición de Google Analytics, solo funciona cuando aceptas el aviso. Registra visitas y clics en los botones, no tu nombre ni tu teléfono.</p>

          <h2>Ley aplicable</h2>
          <p>Esta política se rige por la Ley 19.628 sobre protección de la vida privada y, desde el 15 de octubre de 2027, por las modificaciones de la Ley 21.719.</p>

          <h2>Cambios</h2>
          <p>Si cambio esta política, actualizo la fecha de arriba.</p>
        </article>
      </main>
      <Footer />
    </>
  )
}
