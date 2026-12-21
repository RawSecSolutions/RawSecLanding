/**
 * Todo el contenido de la página vive aquí: datos de contacto, precios y textos.
 * Para cambiar un precio o una frase, edita este archivo y nada más.
 */

export const SITE = {
  brand: 'RawSec',
  tagline: 'Páginas web, sistemas y rescate de webs hackeadas',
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

/** Precios con boleta de honorarios, sin IVA. */
export const PRICES = {
  landing: 59990,
  sitio: 149990,
  webConPanel: 350000,
  sistema: 600000,
  rescate: 150000,
  cuidadoPagina: 9990,
  cuidadoPaginaAnual: 99990,
  cuidadoWeb: 30000,
  cuidadoSistemas: 150000,
}

/** Rescate: horas para volver a estar en línea y para quedar limpia, desde que tengo los accesos. */
export const RESCUE_ONLINE_HOURS = 24
export const RESCUE_CLEAN_HOURS = 72
export const CARE_HOURS = 24
export const LANDING_DAYS = 3
export const SITE_DAYS = 7
/** Horas para entregar código, accesos y respaldo si el cliente se quiere ir. */
export const EXIT_HOURS = 48
/** Atraso de mi parte. Páginas: pasados estos días hábiles, el cliente cancela y le devuelvo el anticipo. */
export const PAGE_REFUND_DAYS = 5
/** Atraso de mi parte en sistemas: descuento por semana y tope. */
export const DELAY_DISCOUNT = { perWeek: 10, max: 30 }

/** Formatea pesos chilenos: 150000 → "$150.000". */
export function clp(value: number): string {
  return `$${new Intl.NumberFormat('es-CL').format(value)}`
}

export const MESSAGES = {
  general: 'Hola Emilio, vengo de la web y quiero un diagnóstico gratis.',
  rescate: 'Hola Emilio, me hackearon la web y necesito ayuda urgente.',
  pagina: 'Hola Emilio, quiero cotizar una página web.',
  sistema: 'Hola Emilio, quiero cotizar un sistema web.',
  cuidado: 'Hola Emilio, quiero saber más de los planes Cuidado.',
  cumplimiento: 'Hola Emilio, quiero preparar mi empresa para la Ley 21.719.',
}

export const HERO = {
  title: 'Páginas web y sistemas a tu nombre, sin rehenes',
  lead: `El dominio va con tu RUT desde el primer pago, ves la web funcionando antes de pagar el resto y, si un día te quieres ir, te llevas todo en ${EXIT_HOURS} horas.`,
  primary: 'Pide tu diagnóstico gratis',
  secondary: 'Me hackearon la web',
  trust: [SITE.zones, 'Boleta electrónica', `Landing en ${LANDING_DAYS} días hábiles`],
  photoCaption: 'Emilio Castillo: el que te cotiza es el que construye y el que contesta.',
}

export const RESCUE_STRIP = {
  title: '¿Te hackearon la web?',
  text: `En ${RESCUE_ONLINE_HOURS} horas vuelve a estar en línea y en ${RESCUE_CLEAN_HOURS} queda limpia, con informe de qué pasó. Si no queda limpia, te devuelvo lo que pagaste.`,
  cta: 'Rescate urgente',
}

export const AGENCY = {
  title: 'Con una agencia o conmigo',
  lead: 'Pagas la mitad, esperas semanas y te entregan algo que no puedes tocar. Al año llega el cobro, «paga o te la bajo», y el dominio estaba a nombre de ellos. No todas las agencias son así, pero es lo que más se repite en los reclamos de Reclamos.cl.',
  agencyLabel: 'Con una agencia',
  meLabel: 'Conmigo',
  rows: [
    {
      stage: 'Contacto',
      agency: 'Te atiende un ejecutivo y, después de pagar, cuesta que te contesten.',
      me: 'Te responde el que programa, el mismo día hábil.',
    },
    {
      stage: 'Precio',
      agency: '«Cotiza con nosotros», y lo que cuesta renovar aparece después.',
      me: 'Precio publicado aquí, y lo que cuesta mantenerla después también.',
    },
    {
      stage: 'Dominio',
      agency: 'Muchas veces queda a nombre de la agencia.',
      me: 'Con tu RUT desde el primer pago. Lo revisas tú en NIC Chile.',
    },
    {
      stage: 'Plazo',
      agency: 'La fecha se corre semanas y tú esperas.',
      me: `Fecha por escrito. En páginas, si me paso ${PAGE_REFUND_DAYS} días hábiles, te devuelvo el anticipo; en sistemas, te descuento el ${DELAY_DISCOUNT.perWeek}% por semana.`,
    },
    {
      stage: 'Entrega',
      agency: 'Te la entregan sin claves ni respaldo.',
      me: 'Pagas el resto al verla funcionando y recibes un acta con todas las claves.',
    },
    {
      stage: 'Después',
      agency: '«Paga o te la bajo», y si la hackean nadie contesta.',
      me: `Te vas cuando quieras, con todo, en ${EXIT_HOURS} horas. Con Cuidado, si se cae o la hackean, la arreglo y ese mes no pagas.`,
    },
  ],
  cta: 'Pide tu diagnóstico gratis',
}

export const GUARANTEES = {
  title: 'Garantía Sin rehenes',
  lead: 'Cuatro promesas que van por escrito en cada cotización.',
  items: [
    {
      icon: 'key',
      title: 'Tuya de verdad',
      text: `El dominio va con tu RUT desde el primer pago y al terminar el código y las cuentas pasan a tu nombre. Si te quieres ir, te entrego todo en ${EXIT_HOURS} horas, sin permanencia.`,
    },
    {
      icon: 'file',
      title: 'Si me atraso, pierdo yo',
      text: `Precio cerrado y fecha por escrito. En páginas, si me paso ${PAGE_REFUND_DAYS} días hábiles de la fecha, cancelas y te devuelvo el anticipo. En sistemas, te descuento el ${DELAY_DISCOUNT.perWeek}% por semana de atraso, hasta el ${DELAY_DISCOUNT.max}%.`,
    },
    {
      icon: 'eye',
      title: 'Pagas el resto cuando la ves funcionando',
      text: 'La mitad para partir y el resto cuando ves tu página o tu sistema funcionando en una versión de prueba. En sistemas, el resto va en dos partes.',
    },
    {
      icon: 'wrench',
      title: 'Si falla, pago yo',
      text: `12 meses de garantía contra fallas. Con Cuidado, si se cae más de ${CARE_HOURS} horas o la hackean, la arreglo sin costo y ese mes no pagas.`,
    },
  ],
  fineprint: 'La fecha corre desde el primer pago y tus textos y fotos; si el material se atrasa, la fecha se corre lo mismo. La garantía no cubre cambios nuevos ni caídas de proveedores externos. Publico y traspaso cuando el proyecto está pagado completo.',
} as const

export type ServiceTone = 'brand' | 'rescate' | 'cuidado' | 'cumplimiento'

export const SERVICES = {
  title: 'Qué hago',
  lead: 'Precios con boleta de honorarios, sin IVA. Cada proyecto parte con un diagnóstico gratis.',
  main: [
    {
      id: 'paginas',
      tone: 'brand',
      icon: 'globe',
      title: 'Páginas web',
      text: 'Para mostrar tu negocio y recibir consultas por WhatsApp. Rápidas, listas para Google y con política de privacidad. Los cambios me los pides a mí.',
      prices: [
        { label: 'Landing de una página', value: clp(PRICES.landing) },
        { label: 'Sitio de hasta 5 páginas', value: clp(PRICES.sitio) },
      ],
      terms: `Lista en ${LANDING_DAYS} días hábiles. La mitad para partir y el resto al verla funcionando.`,
      cta: 'Cotiza tu página',
      message: MESSAGES.pagina,
    },
    {
      id: 'sistemas',
      tone: 'brand',
      icon: 'workflow',
      title: 'Sistemas web',
      text: 'Webs con panel para que edites tú (autoadministrables), reservas con pago, catálogos con consultas y lo que tu negocio hoy hace a mano.',
      prices: [
        { label: 'Web con panel', value: `Desde ${clp(PRICES.webConPanel)}` },
        { label: 'Sistema a medida', value: `Desde ${clp(PRICES.sistema)}` },
      ],
      terms: 'La mitad para partir, 25% al ver la primera versión funcionando y 25% al publicar.',
      cta: 'Cotiza tu sistema',
      message: MESSAGES.sistema,
    },
    {
      id: 'rescate',
      tone: 'rescate',
      icon: 'alert',
      title: 'Rescate de webs hackeadas',
      text: 'Limpieza, cierre de la puerta por donde entraron e informe de qué pasó. WordPress incluido.',
      prices: [
        { label: 'Limpieza e informe', value: `Desde ${clp(PRICES.rescate)}` },
        { label: 'En línea y limpia', value: `${RESCUE_ONLINE_HOURS} h y ${RESCUE_CLEAN_HOURS} h` },
      ],
      terms: `Precio cerrado tras el diagnóstico. Si en ${RESCUE_CLEAN_HOURS} horas no queda limpia, te devuelvo lo que pagaste.`,
      cta: 'Rescate urgente',
      href: '/rescate',
    },
  ],
  extra: [
    {
      id: 'cuidado',
      tone: 'cuidado',
      icon: 'lifebuoy',
      title: 'Cuidado mensual',
      text: 'Monitoreo, respaldos, actualizaciones y cambios, según lo que tengas. El primer mes va incluido en cada proyecto.',
      price: `Desde ${clp(PRICES.cuidadoPagina)} al mes`,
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
  lead: 'Pagas la mitad para partir y el resto cuando lo ves funcionando.',
  items: [
    {
      title: 'Diagnóstico gratis',
      text: 'Me cuentas qué necesitas y te muestro un trabajo parecido funcionando. Sin compromiso.',
    },
    {
      title: 'Precio y fecha por escrito',
      text: 'Te mando la cotización con lo que incluye, el precio cerrado, la fecha y la lista de lo que necesito de ti. Inscribimos el dominio con tu RUT, pagas la mitad y parto.',
    },
    {
      title: 'Lo ves funcionando',
      text: 'Lo revisas en una versión de prueba, con cambios incluidos, y ahí pagas el resto. En sistemas, 25% al ver la primera versión y 25% al publicar.',
    },
    {
      title: 'Publico a tu nombre',
      text: 'Te entrego un acta con todas las claves. Dominio, código y cuentas quedan tuyos, con 12 meses de garantía y el primer mes de Cuidado incluido.',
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
  lead: `Eliges según lo que tengas. En todos los planes, si tu web se cae y no la levanto en ${CARE_HOURS} horas, ese mes no lo pagas. El primer mes va incluido en cada proyecto y no hay permanencia: te vas cuando quieras.`,
  plans: [
    {
      id: 'pagina',
      name: 'Página',
      price: PRICES.cuidadoPagina,
      note: `o ${clp(PRICES.cuidadoPaginaAnual)} al año`,
      items: ['Para páginas sin panel', 'Monitoreo y respaldo', 'Dominio y certificado al día', '1 cambio de texto o foto al mes'],
    },
    {
      id: 'web',
      name: 'Web con panel o WordPress',
      short: 'Web con panel',
      price: PRICES.cuidadoWeb,
      featured: true,
      items: ['Actualizaciones de seguridad', 'Respaldos y monitoreo', 'Arreglo de fallas', 'Si te vuelven a hackear con el plan activo, el rescate va por mi cuenta'],
    },
    {
      id: 'sistemas',
      name: 'Sistemas',
      price: PRICES.cuidadoSistemas,
      items: ['Todo lo de Web con panel', '3 horas de mejoras al mes', 'Respuesta prioritaria', 'Para sistemas con pagos o reservas'],
    },
  ],
}

export const ABOUT = {
  title: 'Sobre mí',
  paragraphs: [
    'Soy Emilio Castillo, desarrollador de software. Construyo páginas web y sistemas para negocios de La Serena, Santiago y el resto de Chile.',
    'Trabajo solo: el que te cotiza es el mismo que construye y el que contesta cuando algo falla. Tomo pocos proyectos a la vez para cumplir cada fecha. Cuando el proyecto lo pide, sumo especialistas: un pentester certificado para la seguridad y un abogado para el cumplimiento.',
  ],
  formation: 'Formación: Ingeniería Civil Informática, UNAB (4.º año).',
}

export const FAQ = {
  title: 'Preguntas frecuentes',
  items: [
    {
      q: '¿Qué diferencia hay entre una página y un sistema?',
      a: 'Una página muestra tu negocio y recibe consultas; los cambios me los pides a mí. Un sistema tiene panel, base de datos o pagos: editas tú, agendas, vendes o automatizas.',
    },
    {
      q: '¿Cómo se paga?',
      a: 'La mitad para partir. En páginas y rescates, el resto cuando lo ves funcionando. En sistemas, 25% al ver la primera versión y 25% al publicar. Publico y traspaso cuando está pagado completo.',
    },
    {
      q: '¿Y si no me gusta cómo va quedando?',
      a: 'Antes de partir te muestro trabajos parecidos funcionando, y cada etapa trae cambios incluidos: una ronda en páginas y dos por etapa en sistemas. Lo que sale de lo cotizado te lo cotizo antes de hacerlo.',
    },
    {
      q: '¿Cuánto demora?',
      a: `Una landing, ${LANDING_DAYS} días hábiles, y un sitio de 5 páginas, ${SITE_DAYS}, desde que tengo tus textos y fotos. Un rescate: en ${RESCUE_ONLINE_HOURS} horas tu web vuelve a estar en línea y en ${RESCUE_CLEAN_HOURS} queda limpia, desde que tengo los accesos. Un sistema, según el diagnóstico.`,
    },
    {
      q: '¿Qué pasa si te atrasas?',
      a: `En una página, si me paso ${PAGE_REFUND_DAYS} días hábiles de la fecha por mi causa, puedes cancelar y te devuelvo el anticipo. En un sistema, te descuento el ${DELAY_DISCOUNT.perWeek}% por semana de atraso, hasta el ${DELAY_DISCOUNT.max}%. Si lo que se atrasa es tu material, la fecha se corre lo mismo.`,
    },
    {
      q: '¿Das boleta o factura?',
      a: 'Boleta de honorarios electrónica, sin IVA. Si tu empresa la recibe, retiene el 16% y lo declara.',
    },
    {
      q: '¿Qué significa que todo quede a mi nombre?',
      a: 'El dominio se inscribe con tu RUT como titular desde el primer pago, y lo puedes revisar tú en nic.cl. Al terminar, el hosting, el código y las cuentas pasan a tu nombre. Yo trabajo con un acceso que me puedes quitar cuando quieras.',
    },
    {
      q: '¿Qué cubre la garantía de 12 meses?',
      a: 'Cualquier falla de lo que construí, desde que se publica. No cubre cambios nuevos ni caídas de proveedores externos.',
    },
    {
      q: '¿Y si después me quiero cambiar?',
      a: `Te vas cuando quieras, sin multa. En ${EXIT_HOURS} horas te entrego el código, los accesos y un respaldo completo. Si tienes Cuidado, termina al final del mes pagado.`,
    },
    {
      q: '¿Y si a ti te pasa algo?',
      a: 'Tu web no depende de mí: el dominio, el código y las cuentas están a tu nombre, y el acta de entrega trae todas las claves y cómo está hecha. Cualquier desarrollador la puede tomar al día siguiente.',
    },
    {
      q: '¿Trabajas con WordPress?',
      a: 'Sí: rescato y mantengo WordPress. Las webs nuevas las hago a medida, rápidas y fáciles de mantener.',
    },
    {
      q: 'Mi agencia no me entrega el dominio, ¿me ayudas?',
      a: 'Sí. Si el dominio está a tu nombre, recuperas el control en NIC Chile y yo muevo la web a una cuenta tuya. Si está a nombre de la agencia, solo ella puede traspasarlo: te ayudo a pedirlo y, si se niega, a ver con un abogado el procedimiento de revocación de NIC Chile.',
    },
    {
      q: '¿Atiendes fuera de La Serena y Santiago?',
      a: 'Sí, todo se puede hacer a distancia.',
    },
  ],
}

export const FINAL_CTA = {
  title: '¿Partimos por un diagnóstico gratis?',
  text: 'Escríbeme o déjame tus datos y te contacto en el día.',
}

export const RESCUE_PAGE = {
  title: `¿Te hackearon la web? En ${RESCUE_ONLINE_HOURS} horas vuelve a estar en línea`,
  lead: `Y en ${RESCUE_CLEAN_HOURS} horas queda limpia, con informe de qué pasó y cómo se cerró. Si no queda limpia, te devuelvo lo que pagaste.`,
  signals: [
    'Diagnóstico gratis',
    `Precio cerrado antes de empezar, desde ${clp(PRICES.rescate)}`,
    'Informe por escrito',
  ],
  steps: [
    { title: 'Me escribes', text: 'Por WhatsApp o teléfono, con el link de tu web.' },
    { title: 'Reviso gratis', text: 'Te digo qué pasó y cuánto cuesta, antes de tocar nada. Si te parece, pagas la mitad y parto.' },
    { title: `En ${RESCUE_ONLINE_HOURS} horas, en línea`, text: 'Tu web vuelve a funcionar: limpia, si alcanza, o con una página temporal con tu contacto mientras termino.' },
    { title: `En ${RESCUE_CLEAN_HOURS} horas, limpia`, text: 'Saco el código malicioso, cierro por donde entraron y te entrego un informe de qué pasó. Ahí pagas el resto.' },
  ],
  case: {
    title: 'Caso real: inmobiliaria en La Serena',
    text: 'Su WordPress estaba hackeado, y además tenía un hackeo antiguo de 2020. Lo limpié, cerré la entrada y les dejé un informe documentado.',
  },
  faq: [
    {
      q: '¿Y si vuelve a pasar?',
      a: `Con el plan Cuidado para web con panel o WordPress, ${clp(PRICES.cuidadoWeb)} al mes, la mantengo al día, y si te vuelven a hackear con el plan activo, el rescate va por mi cuenta. El primer mes va incluido.`,
    },
    {
      q: '¿Cómo se paga?',
      a: `La mitad al aceptar el precio y el resto cuando te entrego la web limpia y el informe. Si en ${RESCUE_CLEAN_HOURS} horas no queda limpia, te devuelvo lo que pagaste.`,
    },
    {
      q: '¿Te tengo que dar mis claves?',
      a: 'Solo accesos temporales, que cambias cuando termino.',
    },
    {
      q: 'La web la maneja una agencia que no me responde. ¿Igual puedes?',
      a: 'Sí. Si el dominio está a tu nombre, recuperas el control en NIC Chile y yo dejo la web limpia en una cuenta tuya. Si está a nombre de la agencia, te ayudo a pedir el traspaso.',
    },
    {
      q: '¿Atiendes fuera de La Serena y Santiago?',
      a: 'Sí, el rescate se hace a distancia.',
    },
  ],
}
