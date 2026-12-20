/**
 * Todo el contenido de la página vive aquí: datos de contacto, precios y textos.
 * Para cambiar un precio o una frase, edita este archivo y nada más.
 */

export const SITE = {
  brand: 'RawSec',
  tagline: 'Webs y sistemas a medida',
  person: 'Emilio Castillo',
  role: 'Desarrollador de software',
  zones: 'La Serena y Santiago',
  // Dominio público. Cuando rawsec.cl apunte a Vercel, cámbialo a 'https://rawsec.cl'.
  url: 'https://www.rawsecsolutions.com',
  // Cuando tengas el correo con el dominio nuevo, cámbialo a 'hola@rawsec.cl'.
  email: 'rawsecsolutions@gmail.com',
  // WhatsApp en formato internacional, sin '+' ni espacios. Ejemplo: '56912345678'.
  // Mientras esté vacío, los botones abren un correo y el botón flotante no aparece.
  whatsapp: '',
  instagram: 'https://www.instagram.com/raw.sec.solutions/',
  github: 'https://github.com/RawSecSolutions',
}

export const PRICES = {
  reserva: 50000,
  rescate: 150000,
  paginaEsencial: 150000,
  webConPanel: 350000,
  sistema: 600000,
  cuidadoBasico: 30000,
  cuidadoRecomendado: 50000,
  cuidadoSistemas: 150000,
}

export const RESCUE_HOURS = 48
export const CARE_HOURS = 24

/** Formatea pesos chilenos: 150000 → "$150.000". */
export function clp(value: number): string {
  return `$${new Intl.NumberFormat('es-CL').format(value)}`
}

export const MESSAGES = {
  general: 'Hola Emilio, vengo de la web y quiero un diagnóstico gratis.',
  rescate: 'Hola Emilio, me hackearon la web y necesito ayuda urgente.',
  sistema: 'Hola Emilio, quiero cotizar un sistema a medida.',
  web: 'Hola Emilio, quiero cotizar una web.',
  cuidado: 'Hola Emilio, quiero saber más de los planes Cuidado.',
  cumplimiento: 'Hola Emilio, quiero preparar mi empresa para la Ley 21.719.',
}

export const HERO = {
  title: 'Webs y sistemas a medida que ves funcionando antes de pagar',
  lead: `Todo queda a tu nombre, con 12 meses de garantía contra fallas. Y si te hackearon la web, la recupero en ${RESCUE_HOURS} horas o no pagas.`,
  primary: 'Pide tu diagnóstico gratis',
  secondary: 'Me hackearon la web',
  trust: [SITE.zones, 'Boleta electrónica', '12 meses de garantía'],
  photoCaption: 'Emilio Castillo: el que te cotiza es el que construye y el que contesta.',
}

export const RESCUE_STRIP = {
  title: '¿Te hackearon la web?',
  text: `La recupero en ${RESCUE_HOURS} horas, con informe de qué pasó. Si no queda limpia, no pagas.`,
  cta: 'Rescate urgente',
}

export const GUARANTEES = {
  title: 'Cuatro garantías',
  lead: 'Lo que te prometo, dicho tal cual.',
  items: [
    {
      icon: 'eye',
      title: 'Lo ves funcionando antes de pagar',
      text: 'Te muestro un prototipo con tus productos. Si no te convence, te devuelvo la reserva completa. En proyectos grandes pagas por etapas, y cada etapa la ves funcionando primero.',
    },
    {
      icon: 'wrench',
      title: '12 meses de garantía contra fallas',
      text: 'Si algo que construí falla durante el primer año, lo arreglo sin costo.',
    },
    {
      icon: 'key',
      title: 'Todo queda a tu nombre',
      text: 'Dominio, hosting, código y cuentas son tuyos desde el primer día.',
    },
    {
      icon: 'clock',
      title: `Con Cuidado, ${CARE_HOURS} horas o ese mes no pagas`,
      text: `Si tu web se cae y no la levanto en ${CARE_HOURS} horas, ese mes no pagas.`,
    },
  ],
  fineprint: 'La garantía no cubre cambios nuevos ni caídas de proveedores externos. Las condiciones van por escrito en cada cotización.',
} as const

export type ServiceTone = 'brand' | 'rescate' | 'cuidado' | 'cumplimiento'

export const SERVICES = {
  title: 'Qué hago',
  lead: 'Precios con boleta de honorarios, sin IVA. Cada proyecto parte con un diagnóstico gratis.',
  items: [
    {
      id: 'sistemas',
      tone: 'brand',
      icon: 'workflow',
      wide: true,
      title: 'Sistemas a medida',
      text: 'Catálogos con consultas, agendas con pago, conciliación de pagos y todo lo que tu negocio hace a mano y se puede automatizar.',
      price: `Desde ${clp(PRICES.sistema)}`,
      cta: 'Cotiza tu sistema',
      message: MESSAGES.sistema,
    },
    {
      id: 'webs',
      tone: 'brand',
      icon: 'globe',
      title: 'Webs a medida',
      text: 'Una página esencial o una web con panel para editar y formulario. Rápida, a tu nombre y lista para Google.',
      price: `Página esencial desde ${clp(PRICES.paginaEsencial)} · con panel y formulario desde ${clp(PRICES.webConPanel)}`,
      cta: 'Cotiza tu web',
      message: MESSAGES.web,
    },
    {
      id: 'rescate',
      tone: 'rescate',
      icon: 'alert',
      title: 'Rescate de webs hackeadas',
      text: 'Limpieza, cierre de la puerta por donde entraron e informe de qué pasó.',
      price: `Desde ${clp(PRICES.rescate)} · en ${RESCUE_HOURS} horas`,
      cta: 'Rescate urgente',
      href: '/rescate',
    },
    {
      id: 'cuidado',
      tone: 'cuidado',
      icon: 'lifebuoy',
      title: 'Cuidado mensual',
      text: 'Monitoreo, respaldos, actualizaciones y soporte. Los primeros 3 meses van incluidos en cada proyecto.',
      price: `Desde ${clp(PRICES.cuidadoBasico)} al mes`,
      cta: 'Ver planes',
      href: '/#planes',
    },
    {
      id: 'cumplimiento',
      tone: 'cumplimiento',
      icon: 'scale',
      title: 'Cumplimiento Ley 21.719',
      text: 'La ley de datos personales parte el 15 de octubre de 2027. Un abogado define qué cumplir y yo lo dejo funcionando en tu web, tus formularios y tus datos.',
      price: 'A cotizar, según tu empresa',
      cta: 'Prepara tu empresa',
      message: MESSAGES.cumplimiento,
    },
  ],
  addon: 'Para sistemas con pagos o datos sensibles, sumo una revisión de seguridad independiente con un pentester certificado (eJPT y eWPTX). Se cotiza aparte.',
} as const

export const STEPS = {
  title: 'Cómo trabajo',
  lead: 'Nunca pagas por algo que no has visto funcionar.',
  items: [
    {
      title: 'Diagnóstico gratis',
      text: 'Me cuentas qué necesitas y reviso tu web. Sin compromiso.',
    },
    {
      title: 'Prototipo con reserva',
      text: `Reservas con ${clp(PRICES.reserva)}, que se descuentan del total, y te muestro un prototipo funcionando con tus productos. Si no te convence, te devuelvo la reserva.`,
    },
    {
      title: 'Pagas cuando funciona',
      text: 'El 50% al aprobar el prototipo y el resto cuando ves todo funcionando en la versión de prueba. En proyectos grandes, por etapas.',
    },
    {
      title: 'Publico a tu nombre',
      text: 'Dominio, código y cuentas quedan tuyos, con 3 meses de Cuidado incluidos.',
    },
  ],
}

export const CASES = {
  title: 'Proyectos reales',
  lead: 'Negocios de La Serena y la Cuarta Región que ya trabajaron conmigo.',
  items: [
    {
      client: 'Inmobiliaria en La Serena',
      kind: 'Rescate',
      text: 'WordPress hackeado, más un hackeo antiguo de 2020: limpieza, cierre e informe documentado.',
    },
    {
      client: 'Mar y Cielo',
      kind: 'Inmobiliaria · La Serena',
      text: 'Experiencia inmersiva 360° para mostrar sus proyectos.',
    },
    {
      client: 'Dominga Norte',
      kind: 'Inmobiliaria · La Serena',
      text: 'Integración con el SII y datos contables.',
    },
    {
      client: 'Minox',
      kind: 'Empresa · Cuarta Región',
      text: 'Control de accesos y dominio corporativo.',
    },
    {
      client: 'Academia de estética',
      kind: 'Plataforma de cursos · La Serena',
      text: 'Cursos en línea con pagos, certificados y clases en vivo.',
    },
  ],
}

export const CARE_PLANS = {
  title: 'Cuidado mensual: tu web no queda botada',
  lead: `En todos los planes, si tu web se cae y no la levanto en ${CARE_HOURS} horas, ese mes no pagas. Te puedes ir avisando con 30 días, y te entrego accesos y respaldo.`,
  plans: [
    {
      name: 'Básico',
      price: PRICES.cuidadoBasico,
      items: ['Monitoreo', 'Respaldos', 'Actualizaciones', 'Arreglo de fallas'],
    },
    {
      name: 'Recomendado',
      price: PRICES.cuidadoRecomendado,
      featured: true,
      items: ['Todo lo del Básico', '4 cambios al mes'],
    },
    {
      name: 'Sistemas',
      price: PRICES.cuidadoSistemas,
      items: ['Todo lo del Recomendado', '3 horas de mejoras al mes', 'Respuesta prioritaria', 'Para sistemas con pagos o reservas'],
    },
  ],
}

export const ABOUT = {
  title: 'Sobre mí',
  paragraphs: [
    'Soy Emilio Castillo, desarrollador de software. Construyo webs y sistemas a medida para negocios de La Serena, Santiago y el resto de Chile.',
    'Trabajo solo: el que te cotiza es el mismo que construye y el que contesta cuando algo falla. Cuando el proyecto lo pide, sumo especialistas: un pentester certificado para la seguridad y un abogado para el cumplimiento.',
  ],
  formation: 'Formación: Ingeniería Civil Informática, UNAB (4.º año).',
}

export const FAQ = {
  title: 'Preguntas frecuentes',
  items: [
    {
      q: '¿Cómo funciona lo de ver antes de pagar?',
      a: `Reservas con ${clp(PRICES.reserva)} y te muestro un prototipo con tus productos. Si no te convence, te devuelvo la reserva. Si te convence, pagas el 50% para construirlo y el resto cuando lo ves funcionando completo.`,
    },
    {
      q: '¿Das boleta o factura?',
      a: 'Boleta de honorarios electrónica, sin IVA. Si tu empresa la recibe, retiene el 16% y lo declara.',
    },
    {
      q: '¿Qué significa que todo quede a mi nombre?',
      a: 'El dominio, el hosting, el código y las cuentas se crean a tu nombre. Yo trabajo con un acceso que me puedes quitar cuando quieras.',
    },
    {
      q: '¿Y si después me quiero cambiar?',
      a: 'Me avisas con 30 días y te entrego accesos y un respaldo completo.',
    },
    {
      q: '¿Trabajas con WordPress?',
      a: 'Sí: rescato y mantengo WordPress. Las webs nuevas las hago a medida, rápidas y fáciles de editar.',
    },
    {
      q: '¿Cuánto demora?',
      a: `Un rescate, hasta ${RESCUE_HOURS} horas desde que tengo los accesos. Una web, de 2 a 4 semanas. Un sistema, según el diagnóstico.`,
    },
    {
      q: '¿Atiendes fuera de La Serena y Santiago?',
      a: 'Sí, todo se puede hacer a distancia.',
    },
    {
      q: '¿Qué cubre la garantía de 12 meses?',
      a: 'Cualquier falla de lo que construí. No cubre cambios nuevos ni caídas de proveedores externos.',
    },
    {
      q: '¿Qué es el diagnóstico gratis?',
      a: 'Reviso tu web y te digo qué está mal y cuánto cuesta arreglarlo, sin compromiso.',
    },
  ],
}

export const FINAL_CTA = {
  title: '¿Partimos por un diagnóstico gratis?',
  text: 'Escríbeme o déjame tus datos y te contacto en el día.',
}

export const RESCUE_PAGE = {
  title: `¿Te hackearon la web? La recupero en ${RESCUE_HOURS} horas`,
  lead: `Con informe de qué pasó y cómo se cerró. Si en ${RESCUE_HOURS} horas desde que tengo los accesos no queda limpia, no pagas.`,
  signals: [
    'Diagnóstico gratis',
    `Precio cerrado antes de empezar, desde ${clp(PRICES.rescate)}`,
    'Informe por escrito',
  ],
  steps: [
    { title: 'Me escribes', text: 'Por WhatsApp o teléfono, con el link de tu web.' },
    { title: 'Reviso gratis', text: 'Te digo qué pasó y cuánto cuesta, antes de tocar nada.' },
    { title: 'Limpio y cierro la puerta', text: 'Saco el código malicioso y cierro por donde entraron.' },
    { title: 'Te entrego el informe', text: 'Qué pasó, qué hice y cómo evitar que se repita.' },
  ],
  case: {
    title: 'Caso real: inmobiliaria en La Serena',
    text: 'Su WordPress estaba hackeado, y además tenía un hackeo antiguo de 2020. Lo limpié, cerré la entrada y les dejé un informe documentado.',
  },
  faq: [
    {
      q: '¿Y si vuelve a pasar?',
      a: `Con un plan Cuidado, desde ${clp(PRICES.cuidadoBasico)} al mes, monitoreo tu web, la respaldo y la mantengo al día.`,
    },
    {
      q: '¿Te tengo que dar mis claves?',
      a: 'Solo accesos temporales, que cambias cuando termino.',
    },
    {
      q: '¿Atiendes fuera de La Serena y Santiago?',
      a: 'Sí, el rescate se hace a distancia.',
    },
  ],
}
