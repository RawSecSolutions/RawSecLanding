/**
 * Todo el contenido de la página vive aquí: datos de contacto, precios y textos.
 * Para cambiar un precio o una frase, edita este archivo y nada más.
 * Regla de los textos: palabras de todos los días. Si un niño no entiende una palabra, se cambia.
 */

export const SITE = {
  brand: 'RawSec',
  tagline: 'Páginas web a medida y recuperación de webs hackeadas',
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

/** Web hackeada: horas para que vuelva a funcionar y para que quede limpia, desde que tengo los accesos. */
export const RESCUE_ONLINE_HOURS = 24
export const RESCUE_CLEAN_HOURS = 72
export const RESCUE_CLEAN_DAYS = RESCUE_CLEAN_HOURS / 24
export const CARE_HOURS = 24
export const LANDING_DAYS = 3
export const SITE_DAYS = 7
/** Horas para entregar código, claves y una copia si el cliente se quiere ir. */
export const EXIT_HOURS = 48
/** Atraso de mi parte. Páginas: pasados estos días hábiles, el cliente cancela y le devuelvo lo que pagó al partir. */
export const PAGE_REFUND_DAYS = 5
/** Atraso de mi parte en sistemas: descuento por semana y tope. */
export const DELAY_DISCOUNT = { perWeek: 10, max: 30 }

/** Formatea pesos chilenos: 150000 → "$150.000". */
export function clp(value: number): string {
  return `$${new Intl.NumberFormat('es-CL').format(value)}`
}

export const MESSAGES = {
  general: 'Hola Emilio, vengo de la web y quiero cotizar.',
  rescate: 'Hola Emilio, me hackearon la web y necesito ayuda urgente.',
  pagina: 'Hola Emilio, quiero una web nueva para mi negocio.',
  sistema: 'Hola Emilio, quiero cotizar un sistema para mi negocio.',
  cuidado: 'Hola Emilio, quiero saber más de la mantención mensual.',
  cumplimiento: 'Hola Emilio, quiero preparar mi empresa para la ley de datos personales.',
}

export const HERO = {
  title: 'Tu web, a salvo y a tu nombre',
  lead: `Recupero webs hackeadas en ${RESCUE_ONLINE_HOURS} horas y hago páginas a medida protegidas desde el primer día. Si algo falla, te responde el que la hizo.`,
  rescue: 'Me hackearon la web',
  primary: 'Quiero una web nueva',
  trust: [SITE.zones, `Página lista en ${LANDING_DAYS} días hábiles`, '12 meses de garantía'],
}

export const GUARANTEES = {
  title: 'Lo que te garantizo',
  lead: 'Por escrito en cada cotización.',
  items: [
    { icon: 'key', title: 'La página es tuya', text: 'Queda a tu nombre. Si te quieres ir, te llevas todo.' },
    { icon: 'file', title: 'Si me atraso, pierdo yo', text: 'En páginas te devuelvo la plata; en sistemas, te descuento.' },
    { icon: 'eye', title: 'Pagas el resto cuando funciona', text: 'La mitad al partir y el resto cuando la ves funcionando.' },
    { icon: 'wrench', title: 'Si falla, lo arreglo gratis', text: 'Durante 12 meses desde que se publica.' },
  ],
  fineprint: 'Los días corren desde que pagas la mitad y me mandas tus textos y fotos. No incluye cosas nuevas que pidas después ni fallas de otras empresas. El detalle va en cada cotización y en las preguntas.',
} as const

export type ServiceTone = 'brand' | 'rescate' | 'cuidado' | 'cumplimiento'

export const SERVICES = {
  title: 'Qué hago',
  lead: 'Con boleta y sin IVA. Cotizar es gratis.',
  main: [
    {
      id: 'rescate',
      tone: 'rescate',
      icon: 'alert',
      title: 'Recuperación de webs hackeadas',
      text: `Vuelve a funcionar en ${RESCUE_ONLINE_HOURS} horas, la limpio y cierro por donde entraron. También WordPress.`,
      prices: [
        { label: 'Limpieza completa', value: `Desde ${clp(PRICES.rescate)}` },
        { label: 'Vuelve a funcionar', value: `En ${RESCUE_ONLINE_HOURS} horas` },
      ],
      terms: `Queda limpia en ${RESCUE_CLEAN_DAYS} días. Si no, te devuelvo la plata.`,
      cta: 'Me hackearon la web',
      href: '/rescate',
    },
    {
      id: 'paginas',
      tone: 'brand',
      icon: 'globe',
      title: 'Páginas web a medida',
      text: 'Hechas para tu negocio y protegidas desde el primer día.',
      prices: [
        { label: 'Página simple', value: clp(PRICES.landing) },
        { label: 'Sitio de hasta 5 páginas', value: clp(PRICES.sitio) },
      ],
      terms: `Lista en ${LANDING_DAYS} días hábiles. Pagas la mitad al partir y el resto al verla.`,
      cta: 'Cotiza tu página',
      message: MESSAGES.pagina,
    },
    {
      id: 'sistemas',
      tone: 'brand',
      icon: 'workflow',
      title: 'Sistemas a medida',
      text: 'Lo que hoy haces a mano en Excel o WhatsApp, funcionando solo en tu web.',
      prices: [
        { label: 'Página editable', value: `Desde ${clp(PRICES.webConPanel)}` },
        { label: 'Sistema a medida', value: `Desde ${clp(PRICES.sistema)}` },
      ],
      terms: '50% al partir, 25% al ver la primera versión y 25% al publicar.',
      cta: 'Cotiza tu sistema',
      message: MESSAGES.sistema,
    },
  ],
  extra: [
    {
      id: 'cuidado',
      tone: 'cuidado',
      icon: 'lifebuoy',
      title: 'Mantención mensual',
      text: 'La reviso, la actualizo y guardo copias para que no se caiga. El primer mes es gratis.',
      price: `Desde ${clp(PRICES.cuidadoPagina)} al mes`,
      cta: 'Ver planes',
      href: '/#planes',
    },
    {
      id: 'cumplimiento',
      tone: 'cumplimiento',
      icon: 'scale',
      title: 'Ley de datos personales',
      text: 'Desde octubre de 2027 la Ley 21.719 obliga a cuidar los datos de tus clientes. Te dejo al día junto a un abogado.',
      price: 'A cotizar, según tu empresa',
      cta: 'Prepara tu empresa',
      message: MESSAGES.cumplimiento,
    },
  ],
  addon: 'Si tu sistema cobra o guarda datos delicados, sumo la revisión de un experto en seguridad certificado. Se cobra aparte.',
} as const

export const STEPS = {
  title: 'Cómo trabajo',
  lead: 'Pagas la mitad al partir y el resto cuando lo ves funcionando.',
  items: [
    {
      title: 'Conversamos gratis',
      text: 'Me cuentas qué necesitas y te muestro algo parecido que ya hice.',
    },
    {
      title: 'Precio y fecha por escrito',
      text: 'Precio cerrado, tu dirección web a tu nombre y pagas la mitad.',
    },
    {
      title: 'La ves funcionando',
      text: 'La revisas antes de publicarla y ahí pagas el resto.',
    },
    {
      title: 'Queda a tu nombre',
      text: 'Te entrego todas las claves, 12 meses de garantía y un mes de mantención gratis.',
    },
  ],
}

export const CASES = {
  title: 'Proyectos reales',
  lead: 'Negocios de La Serena y la Cuarta Región que ya trabajaron conmigo.',
  items: [
    {
      client: 'Inmobiliaria en La Serena',
      kind: 'Web hackeada',
      text: 'Su WordPress estaba hackeado y tenía otro hackeo de 2020. La limpié, cerré la entrada y les expliqué todo por escrito.',
    },
    {
      client: 'Mar y Cielo',
      kind: 'Inmobiliaria · La Serena',
      text: 'Recorridos virtuales en 360° de sus proyectos.',
    },
    {
      client: 'Dominga Norte',
      kind: 'Inmobiliaria · La Serena',
      text: 'Conexión con el SII y sus datos contables.',
    },
    {
      client: 'Minox',
      kind: 'Empresa · Cuarta Región',
      text: 'Control de accesos y dirección web de la empresa.',
    },
    {
      client: 'Academia de estética',
      kind: 'Plataforma de cursos · La Serena',
      text: 'Cursos en línea con pagos, certificados y clases en vivo.',
    },
  ],
}

export const CARE_PLANS = {
  title: 'Mantención mensual',
  lead: `Si tu web se cae y no la levanto en ${CARE_HOURS} horas, ese mes no pagas. El primer mes es gratis y te sales cuando quieras.`,
  plans: [
    {
      id: 'pagina',
      name: 'Página simple',
      price: PRICES.cuidadoPagina,
      note: `o ${clp(PRICES.cuidadoPaginaAnual)} al año`,
      items: ['Para páginas que no editas tú', 'Reviso que funcione y guardo copias', 'Dirección web y candado de seguridad al día', '3 cambios de texto o foto al mes'],
    },
    {
      id: 'web',
      name: 'Página editable o WordPress',
      short: 'Página editable',
      price: PRICES.cuidadoWeb,
      featured: true,
      items: ['Actualizaciones de seguridad', 'Reviso que funcione y guardo copias', 'Arreglo de fallas', 'Si te la hackean con el plan activo, la arreglo gratis'],
    },
    {
      id: 'sistemas',
      name: 'Sistema',
      price: PRICES.cuidadoSistemas,
      items: ['Todo lo de Página editable', '3 horas de mejoras al mes', 'Te respondo primero', 'Para sistemas con pagos o reservas'],
    },
  ],
}

export const ABOUT = {
  title: 'Sobre mí',
  paragraphs: [
    'Soy Emilio Castillo, desarrollador de software en La Serena y Santiago.',
    'Trabajo solo y tomo pocos proyectos a la vez: el que te cotiza es el mismo que la hace y el que te contesta. Cuando hace falta, sumo a un experto en seguridad y a un abogado.',
  ],
  formation: 'Formación: Ingeniería Civil Informática, UNAB (4.º año).',
}

export const FAQ = {
  title: 'Preguntas frecuentes',
  items: [
    {
      q: '¿Qué diferencia hay entre una página y un sistema?',
      a: 'Una página muestra tu negocio y recibe mensajes; los cambios me los pides a mí. Un sistema hace trabajo por ti: tomas reservas, cobras, llevas el inventario o editas tú mismo la página.',
    },
    {
      q: '¿Cómo se paga?',
      a: 'La mitad al partir. En páginas y webs hackeadas, el resto cuando lo ves funcionando. En sistemas, 25% al ver la primera versión y 25% al publicar. Publico y te paso todo cuando está pagado completo.',
    },
    {
      q: '¿Y si no me gusta cómo va quedando?',
      a: 'Antes de partir te muestro trabajos parecidos, y cada etapa trae cambios incluidos: una vuelta de cambios en páginas y dos por etapa en sistemas. Lo que no estaba en la cotización te lo cotizo antes de hacerlo.',
    },
    {
      q: '¿Cuánto demora?',
      a: `Una página simple, ${LANDING_DAYS} días hábiles, y un sitio de 5 páginas, ${SITE_DAYS}, desde que tengo tus textos y fotos. Una web hackeada vuelve a funcionar en ${RESCUE_ONLINE_HOURS} horas y queda limpia en ${RESCUE_CLEAN_DAYS} días, desde que tengo los accesos. Un sistema, según lo que conversemos.`,
    },
    {
      q: '¿Qué pasa si te atrasas?',
      a: `En una página, si me paso ${PAGE_REFUND_DAYS} días hábiles de la fecha por mi culpa, puedes cancelar y te devuelvo lo que pagaste al partir. En un sistema, te descuento el ${DELAY_DISCOUNT.perWeek}% por semana de atraso, hasta el ${DELAY_DISCOUNT.max}%. Si lo que se atrasa es tu material, la fecha se corre lo mismo.`,
    },
    {
      q: '¿Das boleta o factura?',
      a: 'Boleta de honorarios electrónica, sin IVA. Si me paga una empresa, ella retiene el 16% y lo declara.',
    },
    {
      q: '¿Qué significa que todo quede a mi nombre?',
      a: 'Tu dirección web (el dominio) se inscribe con tu RUT desde el primer pago, y lo puedes revisar tú en nic.cl. Al terminar, el lugar donde está guardada la página, el código y las cuentas pasan a tu nombre. Yo trabajo con un acceso que me puedes quitar cuando quieras.',
    },
    {
      q: '¿Qué cubre la garantía de 12 meses?',
      a: 'Cualquier falla de lo que hice, desde que se publica. No cubre cosas nuevas ni fallas de otras empresas, como la que guarda tu página.',
    },
    {
      q: '¿Y si después me quiero cambiar?',
      a: `Te vas cuando quieras, sin multa. En ${EXIT_HOURS} horas te entrego el código, las claves y una copia completa. Si tienes mantención, termina al final del mes pagado.`,
    },
    {
      q: '¿Y si a ti te pasa algo?',
      a: 'Tu web no depende de mí: la dirección web, el código y las cuentas están a tu nombre, y al entregar te dejo por escrito todas las claves y cómo está hecha. Cualquier programador la puede tomar al día siguiente.',
    },
    {
      q: '¿Trabajas con WordPress?',
      a: 'Sí: arreglo y mantengo WordPress. Las páginas nuevas las hago a medida, rápidas y fáciles de mantener.',
    },
    {
      q: 'La empresa que me hizo la web no me la entrega, ¿me ayudas?',
      a: 'Sí. Si la dirección web está a tu nombre, recuperas el control en NIC Chile y yo paso la web a una cuenta tuya. Si está a nombre de esa empresa, solo ella la puede traspasar: te ayudo a pedírselo y, si se niega, a reclamar en NIC Chile con un abogado.',
    },
    {
      q: '¿Atiendes fuera de La Serena y Santiago?',
      a: 'Sí, todo se puede hacer a distancia.',
    },
  ],
}

export const FINAL_CTA = {
  title: '¿Conversamos? Cotizar es gratis',
  text: 'Escríbeme o déjame tus datos y te contacto en el día.',
}

export const RESCUE_PAGE = {
  title: `¿Te hackearon la web? En ${RESCUE_ONLINE_HOURS} horas vuelve a funcionar`,
  lead: `Y en ${RESCUE_CLEAN_DAYS} días queda limpia, con una explicación por escrito de qué pasó. Si no queda limpia, te devuelvo la plata.`,
  signals: [
    'Revisión gratis',
    `Precio cerrado antes de empezar, desde ${clp(PRICES.rescate)}`,
    'Explicación por escrito',
  ],
  steps: [
    { title: 'Me escribes', text: 'Por WhatsApp o teléfono, con el link de tu web.' },
    { title: 'Reviso gratis', text: 'Te digo qué pasó y cuánto cuesta, antes de tocar nada. Si te parece, pagas la mitad y parto.' },
    { title: `En ${RESCUE_ONLINE_HOURS} horas, funcionando`, text: 'Tu web vuelve a funcionar: limpia, si alcanzo, o con una página temporal con tu contacto mientras termino.' },
    { title: `En ${RESCUE_CLEAN_DAYS} días, limpia`, text: 'Saco el código malo, cierro por donde entraron y te explico por escrito qué pasó. Ahí pagas el resto.' },
  ],
  case: {
    title: 'Caso real: inmobiliaria en La Serena',
    text: 'Su WordPress estaba hackeado y además tenía otro hackeo de 2020. Lo limpié, cerré la entrada y les dejé todo explicado por escrito.',
  },
  faq: [
    {
      q: '¿Y si vuelve a pasar?',
      a: `Con la mantención para páginas editables o WordPress, ${clp(PRICES.cuidadoWeb)} al mes, la mantengo al día, y si te la hackean con el plan activo, la arreglo gratis. El primer mes es gratis.`,
    },
    {
      q: '¿Cómo se paga?',
      a: `La mitad al aceptar el precio y el resto cuando te entrego la web limpia y la explicación. Si en ${RESCUE_CLEAN_DAYS} días no queda limpia, te devuelvo la plata.`,
    },
    {
      q: '¿Te tengo que dar mis claves?',
      a: 'Solo accesos temporales, que cambias cuando termino.',
    },
    {
      q: 'La web la maneja otra empresa que no me responde. ¿Igual puedes?',
      a: 'Sí. Si la dirección web está a tu nombre, recuperas el control en NIC Chile y yo dejo la web limpia en una cuenta tuya. Si está a nombre de esa empresa, te ayudo a pedir el traspaso.',
    },
    {
      q: '¿Atiendes fuera de La Serena y Santiago?',
      a: 'Sí, se arregla a distancia.',
    },
  ],
}
