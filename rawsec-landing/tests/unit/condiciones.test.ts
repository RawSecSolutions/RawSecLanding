import { describe, expect, it } from 'vitest'
import * as site from '../../src/content/site'

const { CASES, DELAY, FAQ, GUARANTEES, LANDING_DAYS, PRICES, RESCUE_PAGE, SERVICES, SITE_DAYS } = site

// Todo el texto que ve un cliente, en un solo string, para buscar promesas que no queremos.
function allText(value: unknown): string {
  if (typeof value === 'string') return value
  if (Array.isArray(value)) return value.map(allText).join(' \n ')
  if (value && typeof value === 'object') return Object.values(value).map(allText).join(' \n ')
  return ''
}
const everything = allText(Object.values(site).filter(v => typeof v === 'object'))

describe('lo que la página promete (va al contrato: lo que se publica obliga)', () => {
  it('no promete devolver la plata por atraso ni por limpieza', () => {
    expect(everything).not.toMatch(/devuelvo la plata|te devuelvo|reembolso/i)
  })

  it('el título de garantías es «Cero letra chica» y no queda letra chica', () => {
    expect(GUARANTEES.title).toBe('Cero letra chica')
    expect('fineprint' in GUARANTEES).toBe(false)
  })

  it('el descuento por atraso siempre cabe en lo que falta por pagar', () => {
    // Páginas: el último pago es la mitad del precio; el tope tiene que caber ahí.
    expect(DELAY.pageMax).toBeLessThanOrEqual(50)
    // Sistemas: va sobre la etapa atrasada, nunca más que esa etapa.
    expect(DELAY.stageMax).toBeLessThan(100)
    // Con el tope, lo más que dejo de cobrar en la página simple:
    expect(Math.round((PRICES.landing * DELAY.pageMax) / 100)).toBeLessThanOrEqual(PRICES.landing / 2)
  })

  it('los textos de atraso usan los mismos números del descuento', () => {
    const delay = FAQ.items.find(item => item.q === '¿Qué pasa si la entrega se atrasa?')!
    expect(delay.a).toContain(`${DELAY.pagePerDay}%`)
    expect(delay.a).toContain(`${DELAY.pageMax}%`)
    expect(delay.a).toContain(`${DELAY.stagePerWeek}%`)
    expect(delay.a).toContain(`${DELAY.stageMax}%`)
    expect(GUARANTEES.items.map(item => item.text).join(' ')).toContain(`${DELAY.pageMax}%`)
  })

  it('los plazos de páginas dejan margen frente al mercado (5 a 10 días una landing)', () => {
    expect(LANDING_DAYS).toBeGreaterThanOrEqual(5)
    expect(SITE_DAYS).toBeGreaterThanOrEqual(10)
  })

  it('la limpieza gratis de la mantención tiene tope: una vez al año, donde sea que se nombre', () => {
    const plan = site.CARE_PLANS.plans.find(p => p.id === 'web')!
    expect(plan.items.find(item => /hackean/.test(item))).toMatch(/una vez al año/)
    expect(RESCUE_PAGE.faq.find(item => /plan activo/.test(item.a))!.a).toMatch(/una vez al año/)
  })

  it('los 7 días son solo de la página simple, también en la portada', () => {
    expect(site.HERO.trust).toContain(`Página simple en ${LANDING_DAYS} días hábiles`)
    expect(everything).not.toMatch(/página lista en/i)
    expect(SERVICES.main.find(service => service.id === 'paginas')!.terms).toMatch(/^Solo la página simple/)
    expect(FAQ.items.find(item => item.q === '¿Cuánto demora?')!.a).toMatch(/Solo la página simple/)
  })

  it('queda clarísimo desde cuándo corre el plazo', () => {
    const start = GUARANTEES.rules.items[0]
    expect(start.text).toMatch(/pagas la mitad/)
    expect(start.text).toMatch(/lo que acordamos/)
    const faq = FAQ.items.find(item => item.q === '¿Desde cuándo corre el plazo?')!
    expect(faq.a).toMatch(/lo que acordamos en la cotización/)
  })

  it('ya no pide «textos y fotos» para partir: los textos los hago yo', () => {
    expect(everything).not.toMatch(/textos y fotos/)
    expect(FAQ.items.some(item => item.q === '¿Quién escribe los textos?')).toBe(true)
  })

  it('la web hackeada no tiene un plazo fijo de limpieza: la fecha va por escrito al revisarla', () => {
    const rescue = SERVICES.main.find(service => service.id === 'rescate')!
    expect(rescue.terms).toMatch(/por escrito/)
    expect(allText(RESCUE_PAGE)).not.toMatch(/en 3 días/i)
    expect(allText(RESCUE_PAGE)).not.toMatch(/\d+ horas/i)
    expect(allText(rescue)).not.toMatch(/\d+ horas/i)
  })

  it('el primer mes de mantención es gratis solo si yo hice o arreglé la web', () => {
    const care = SERVICES.extra.find(service => service.id === 'cuidado')!
    expect(care.text).toMatch(/Si yo hice o arreglé tu web, el primer mes es gratis/)
    expect(site.CARE_PLANS.lead).toMatch(/Si yo hice o arreglé tu web, el primer mes es gratis/)
    expect(site.CARE_PLANS.lead).toMatch(/la reviso gratis antes de aceptarla/)
    expect(everything).not.toMatch(/\. El primer mes es gratis/)
  })

  it('las preguntas no mezclan voces: sin «yo», «tú», «me» ni «te»', () => {
    const voice = /^(yo|tú|ti|me|te|mi|mis|tu|tus|das|puedes|trabajas|atiendes|ayudas)$/i
    for (const { q } of [...FAQ.items, ...RESCUE_PAGE.faq]) {
      expect(q.split(/[^\p{L}]+/u).filter(word => voice.test(word)), q).toEqual([])
    }
  })

  it('la página editable es una página, no un sistema, y el sistema se cotiza', () => {
    const prices = (id: string) => allText(SERVICES.main.find(service => service.id === id)!.prices)
    expect(prices('paginas')).toMatch(/Página editable/)
    expect(prices('sistemas')).toMatch(/A cotizar/)
    expect(prices('sistemas')).not.toMatch(/\$/)
  })

  it('cada tarjeta de «Qué hago» tiene su botón', () => {
    for (const service of [...SERVICES.main, ...SERVICES.extra]) expect(service.cta.length).toBeGreaterThan(3)
  })
})

describe('proyectos reales', () => {
  it('solo los que puedo mostrar: sin Minox (es de Cristóbal) ni la academia', () => {
    const clients = CASES.items.map(item => item.client)
    expect(clients.join(' ')).not.toMatch(/Minox|Academia/i)
    expect(clients.length).toBeGreaterThanOrEqual(3)
  })
  it('ofrece el contacto de los clientes para preguntarles', () => {
    expect(CASES.lead).toMatch(/contacto de los tres negocios de La Serena/)
  })
  it('el proveedor de internet y la plataforma de cursos llevan un título genérico, sin el nombre de la empresa', () => {
    const clients = CASES.items.map(item => item.client)
    expect(clients).toContain('Proveedor de internet con 1.500 clientes')
    expect(clients).toContain('Plataforma de cursos en línea')
  })
  it('el proveedor de internet se cuenta como trabajo de un equipo y de la universidad', () => {
    const isp = CASES.items.find(item => item.client.startsWith('Proveedor de internet'))!
    expect(isp.kind).toMatch(/universitario/)
    expect(isp.text).toMatch(/Mi grupo/)
  })
})
