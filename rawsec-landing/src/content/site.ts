/**
 * Todo el contenido de la página vive aquí: datos de contacto, precios y textos.
 * Para cambiar un precio o una frase, edita este archivo y nada más.
 * Regla de los textos: palabras de todos los días. Si un niño no entiende una palabra, se cambia.
 * Quién habla: siempre Emilio («yo») a su cliente («tú»). Las preguntas frecuentes van sin «yo», «tú»,
 * «me» ni «te», para que no se confunda quién pregunta y quién responde.
 */

export const SITE = {
  brand: 'RawSec',
  tagline: 'Páginas web a medida y recuperación de webs hackeadas',
  person: 'Emilio Castillo',
  role: 'Desarrollador de software',
  zones: 'La Serena y Santiago',
  // Dominio público. En Cloudflare es https://rawsec.cl (lo pone scripts/cloudflare.mjs); en Vercel, el de siempre.
  url: (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.rawsecsolutions.com').replace(/\/+$/, ''),
  // Cuando tengas el correo con el dominio nuevo, cámbialo a 'hola@rawsec.cl'.
  email: 'rawsecsolutions@gmail.com',
  // WhatsApp en formato internacional, sin '+' ni espacios. Ejemplo: '56912345678'.
  // Mientras esté vacío, los botones abren un correo y el botón flotante no aparece.
  whatsapp: '56973837785',
  instagram: 'https://www.instagram.com/rawsec.cl/',
  github: 'https://github.com/RawSecSolutions',
  // Perfil personal: va junto a la foto en «Sobre mí».
  linkedin: 'https://www.linkedin.com/in/emilio-castillo-schmidt-124665285/',
}

/** Precios con boleta de honorarios, sin IVA. */
export const PRICES = {
  landing: 59990,
  sitio: 149990,
  webConPanel: 350000,
  rescate: 150000,
  cuidadoPagina: 9990,
  cuidadoPaginaAnual: 99990,
  cuidadoWeb: 30000,
  /** Hasta 2 horas al mes. Las mejoras no van incluidas: se cotizan antes. */
  cuidadoSistemas: 50000,
}

/**
 * Las webs hackeadas no llevan un plazo fijo: la fecha va por escrito al revisarla, porque depende
 * del daño. Mientras la limpio, queda una página temporal con el contacto del cliente.
 */
export const CARE_HOURS = 24
/**
 * Plazos de páginas, en días hábiles, desde que pagas la mitad y tengo lo que acordamos para partir.
 * El mercado: freelancers en 2x3.cl, de 5 a 10 días una landing y unos 10 un sitio de 5 páginas;
 * agencias, de 2 a 4 semanas. Con textos incluidos y una vuelta de cambios, esto deja margen.
 */
export const LANDING_DAYS = 7
export const SITE_DAYS = 15
/** Horas para entregar código, claves y una copia si el cliente se quiere ir. */
export const EXIT_HOURS = 48
/**
 * Si me atraso, pagas menos. No hay devoluciones por atraso: el descuento sale de lo que falta por
 * pagar y siempre cabe ahí. Páginas y webs hackeadas: % del precio por día hábil de atraso, con
 * tope (el último pago es la mitad). Sistemas: % del pago de la etapa atrasada por semana, con tope.
 */
export const DELAY = { pagePerDay: 5, pageMax: 25, stagePerWeek: 10, stageMax: 30 }
/** Si pasan estos días hábiles sin respuesta del cliente, el proyecto queda en pausa. */
export const SILENCE_DAYS = 15
/** Si el mismo hackeo vuelve dentro de estos días, la limpio de nuevo gratis. */
export const RECLEAN_DAYS = 30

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
  lead: 'Recupero webs hackeadas y hago páginas a medida protegidas desde el primer día. Si algo falla, te respondo yo.',
  rescue: 'Me hackearon la web',
  primary: 'Quiero una web nueva',
  trust: [SITE.zones, `Página simple en ${LANDING_DAYS} días hábiles`, '12 meses de garantía'],
}

export const GUARANTEES = {
  title: 'Cero letra chica',
  lead: 'Todo esto va por escrito en cada cotización.',
  items: [
    { icon: 'key', title: 'La página es tuya', text: 'Queda a tu nombre. Si te quieres ir, te llevas todo.' },
    { icon: 'clock', title: 'Si me atraso, pagas menos', text: `Te descuento el ${DELAY.pagePerDay}% del precio por cada día hábil de atraso, hasta el ${DELAY.pageMax}%. En sistemas, por etapa.` },
    { icon: 'eye', title: 'Pagas el resto cuando funciona', text: 'La mitad al partir y el resto cuando la ves funcionando.' },
    { icon: 'wrench', title: 'Si falla, lo arreglo gratis', text: 'Durante 12 meses arreglo las fallas de lo que hice. Lo que no hice yo va aparte.' },
  ],
  /** Cómo corre el plazo: a la vista, no en letra chica. */
  rules: {
    title: 'Cero sorpresas a mitad de camino',
    items: [
      { icon: 'play', title: 'El plazo parte', text: 'Cuando pagas la mitad y me mandas lo que acordamos para partir: por ejemplo, tu logo, fotos, datos del negocio o los accesos.' },
      { icon: 'pause', title: 'Se detiene', text: 'Mientras espero tu respuesta o a otra empresa, como la de tu dominio o la que guarda tu página. Sigue apenas llega.' },
      { icon: 'plus', title: 'Lo nuevo se cotiza antes', text: 'Si pides algo que no estaba, te digo cuánto cuesta y cuánto mueve la fecha antes de hacerlo.' },
    ],
    more: 'El detalle de todo está en las preguntas frecuentes.',
  },
} as const

export type ServiceTone = 'brand' | 'rescate' | 'cuidado' | 'cumplimiento'

export const SERVICES = {
  title: 'Qué hago',
  lead: 'El precio publicado es el total, con boleta de honorarios: no se suma IVA. Si dice «desde», el total queda escrito en tu cotización antes de partir.',
  main: [
    {
      id: 'rescate',
      tone: 'rescate',
      icon: 'alert',
      title: 'Recuperación de webs hackeadas',
      text: 'La limpio, cierro por donde entraron y te explico qué pasó. También WordPress.',
      prices: [
        { label: 'Limpieza completa', value: `Desde ${clp(PRICES.rescate)}` },
        { label: 'Revisión', value: 'Gratis' },
      ],
      terms: `Te doy el precio y la fecha por escrito antes de partir. Si el mismo hackeo vuelve en ${RECLEAN_DAYS} días, la limpio gratis.`,
      cta: 'Me hackearon la web',
      href: '/rescate',
    },
    {
      id: 'paginas',
      tone: 'brand',
      icon: 'globe',
      title: 'Páginas web a medida',
      text: 'Hechas para tu negocio, con formulario de contacto y protegidas desde el primer día.',
      prices: [
        { label: 'Página simple', value: clp(PRICES.landing) },
        { label: 'Sitio de hasta 5 páginas', value: clp(PRICES.sitio) },
        { label: 'Página editable', value: `Desde ${clp(PRICES.webConPanel)}` },
      ],
      terms: `Solo la página simple va en ${LANDING_DAYS} días hábiles. El sitio toma ${SITE_DAYS} y la editable (la cambias tú) lleva su fecha en la cotización. El plazo corre desde que pagas la mitad y me mandas tu material. El resto lo pagas cuando la ves funcionando.`,
      cta: 'Cotiza tu página',
      message: MESSAGES.pagina,
    },
    {
      id: 'sistemas',
      tone: 'brand',
      icon: 'workflow',
      title: 'Sistemas a medida',
      text: 'Lo que hoy haces a mano en Excel o WhatsApp, funcionando solo: reservas, pagos, inventario o cuentas para tus clientes.',
      prices: [
        { label: 'Sistema a medida', value: 'A cotizar' },
        { label: 'Cotización', value: 'Gratis' },
      ],
      terms: 'Cada etapa con su fecha. 50% al partir, 25% al ver la primera versión y 25% al publicar.',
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
      text: 'Reviso que tu web funcione, la actualizo y guardo respaldos. Si yo hice o arreglé tu web, el primer mes es gratis.',
      price: `Desde ${clp(PRICES.cuidadoPagina)} al mes`,
      cta: 'Ver planes',
      href: '/#planes',
    },
    {
      id: 'cumplimiento',
      tone: 'cumplimiento',
      icon: 'scale',
      title: 'Ley de datos personales',
      text: 'Desde octubre de 2027 la Ley 21.719 obliga a cuidar los datos de tus clientes. Te ayudo a prepararte, junto a un abogado.',
      price: 'A cotizar, según tu empresa',
      cta: 'Prepara tu empresa',
      message: MESSAGES.cumplimiento,
    },
  ],
  addon: 'Si tu sistema cobra o guarda datos delicados, sumo la revisión de un experto en seguridad certificado. Se cobra aparte.',
} as const

export const STEPS = {
  title: 'Cómo trabajo',
  lead: 'Pagas la mitad al partir y el resto cuando la ves funcionando.',
  items: [
    {
      title: 'Conversamos gratis',
      text: 'Me cuentas qué necesita tu negocio y te digo cómo lo resolvería.',
    },
    {
      title: 'Precio y fecha por escrito',
      text: 'Si te parece bien, pagas la mitad y tu dirección web se inscribe a tu nombre.',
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
  // Ofrece solo el contacto de los tres de La Serena. Los otros dos van sin nombre ni contacto.
  lead: 'Lo que ya arreglé y construí. Si quieres, te paso el contacto de los tres negocios de La Serena para que les preguntes.',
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
      client: 'Proveedor de internet con 1.500 clientes',
      kind: 'Proyecto universitario para una empresa real',
      text: 'Llevaban todo en planillas y WhatsApp. Entre 22 personas les construimos un sistema completo. Mi grupo hizo la puerta de entrada de todo: la página, el portal donde cada cliente ve y paga su cuenta, y el chatbot que responde sus dudas. Lo hicimos para que cada solicitud entrara por ahí y llegara a ventas, a inventario o a los técnicos en terreno.',
    },
    {
      client: 'Plataforma de cursos en línea',
      kind: 'Sistema hecho desde cero',
      text: 'Tiene videos, pruebas, certificados y pago en línea. Para entrar pide un código que llega al correo, cada alumno ve solo sus datos y el precio lo confirma el sistema, para que nadie lo cambie al pagar.',
    },
  ],
}

export const CARE_PLANS = {
  title: 'Mantención mensual',
  lead: `Si yo hice o arreglé tu web, el primer mes es gratis. Si la hizo otra persona, la reviso gratis antes de aceptarla y pagas desde el primer mes. Si se cae por algo de mi parte y no la levanto en ${CARE_HOURS} horas, ese mes no pagas. Te sales cuando quieras.`,
  plans: [
    {
      id: 'pagina',
      name: 'Página simple',
      price: PRICES.cuidadoPagina,
      note: `o ${clp(PRICES.cuidadoPaginaAnual)} al año`,
      items: ['Para páginas que no editas tú', 'Reviso que funcione y guardo respaldos', 'Dominio y certificado SSL (el candado del navegador) al día', '3 cambios de texto o foto al mes'],
    },
    {
      id: 'web',
      name: 'Página editable o WordPress',
      short: 'Página editable',
      price: PRICES.cuidadoWeb,
      featured: true,
      items: ['Actualizaciones de seguridad', 'Reviso que funcione y guardo respaldos', 'Arreglo de fallas', 'Si te la hackean con el plan activo, la arreglo gratis (una vez al año)'],
    },
    {
      id: 'sistemas',
      name: 'Sistema',
      price: PRICES.cuidadoSistemas,
      from: true,
      items: ['Todo lo de Página editable', 'Hasta 2 horas de mantención al mes', 'Atención prioritaria', 'Las mejoras se cotizan antes de hacerlas'],
    },
  ],
}

export const ABOUT = {
  title: 'Sobre mí',
  paragraphs: [
    'Soy Emilio Castillo, estudiante de quinto año de Ingeniería Civil Informática en la UNAB. Trabajo en La Serena, en Santiago y a distancia.',
    'Me enfoco en sistemas, ciberseguridad y aprendizaje automático, que son programas que aprenden de los datos de tu negocio.',
    'Tomo pocos proyectos a la vez: yo te cotizo, yo te contesto y yo respondo por el resultado. Cuando el proyecto lo necesita, sumo a mi equipo de confianza.',
  ],
}

export const FAQ = {
  title: 'Preguntas frecuentes',
  items: [
    {
      q: '¿Qué diferencia hay entre una página y un sistema?',
      a: 'Una página muestra tu negocio y recibe mensajes. Puede tener formulario de contacto, WhatsApp o mapa, y sigue siendo una página. Los cambios me los pides a mí o, si quieres hacerlos tú, eliges la página editable. Un sistema hace trabajo por ti: toma reservas, cobra, lleva el inventario o maneja cuentas de usuario.',
    },
    {
      q: '¿Qué diferencia hay entre WordPress y una página a medida?',
      a: 'WordPress es un programa para armar páginas y editarlas tú. Suele usar plugins, que son agregados hechos por otras personas, y hay que mantener todo actualizado: un plugin viejo es una entrada común para un hackeo. Una página a medida lleva solo lo que tu negocio necesita, así que tiene menos cosas que actualizar y menos por donde entrar, aunque ninguna web es imposible de hackear. Las páginas nuevas las hago a medida. Si ya tienes WordPress, lo arreglo y lo mantengo.',
    },
    {
      q: '¿Cómo se paga?',
      a: 'La mitad al partir. En páginas y webs hackeadas, el resto cuando la ves funcionando. En sistemas, 25% al ver la primera versión y 25% al publicar. Con el pago completo, publico y te entrego todo.',
    },
    {
      q: '¿Se entrega boleta o factura?',
      a: 'Boleta de honorarios electrónica, incluida en el precio y sin IVA. Si paga una empresa, retiene de ese mismo total el porcentaje que fija el SII, así que no paga más. Si necesitas factura, dímelo antes de partir y vemos si se puede.',
    },
    {
      q: '¿Quién escribe los textos?',
      a: 'Los escribo yo y van incluidos en el precio. Si prefieres mandarlos tú, te descuento esa parte y el plazo parte cuando me llegan.',
    },
    {
      q: '¿Se pueden pedir cambios?',
      a: 'Sí. Antes de partir acordamos cómo va a quedar, y el precio incluye una vuelta de cambios en páginas y dos por etapa en sistemas. Si pides algo que no estaba en la cotización, te digo cuánto cuesta antes de hacerlo.',
    },
    {
      q: '¿Cuánto demora?',
      a: `Depende de lo que necesites. Solo la página simple se entrega en ${LANDING_DAYS} días hábiles, y un sitio de hasta 5 páginas toma ${SITE_DAYS}. Una página editable o más grande lleva su fecha por escrito en la cotización. En una web hackeada depende del daño: la reviso gratis y te doy la fecha por escrito antes de partir. Un sistema va por etapas, cada una con su fecha.`,
    },
    {
      q: '¿Desde cuándo corre el plazo?',
      a: `Desde que pagas la mitad y me mandas lo que acordamos en la cotización para partir: por ejemplo, tu logo, fotos, datos del negocio o los accesos. Se detiene mientras espero tu respuesta o la de otra empresa, como la de tu dominio, y sigue apenas llega. Si pasan ${SILENCE_DAYS} días hábiles sin respuesta tuya, dejo el proyecto en pausa: lo pagado cubre lo avanzado y, cuando vuelvas, lo retomamos con una fecha nueva.`,
    },
    {
      q: '¿Qué pasa si la entrega se atrasa?',
      a: `Si me atraso yo, pagas menos. En páginas y webs hackeadas te descuento del último pago el ${DELAY.pagePerDay}% del precio por cada día hábil, hasta el ${DELAY.pageMax}%. En sistemas, por cada semana te descuento el ${DELAY.stagePerWeek}% del pago de la etapa atrasada, hasta el ${DELAY.stageMax}%.`,
    },
    {
      q: '¿A nombre de quién queda la web?',
      a: 'Al tuyo. Tu dirección web (el dominio) se inscribe con tu RUT desde el primer pago, y lo puedes revisar en nic.cl. Al terminar, el lugar donde está guardada la página, el código y las cuentas también pasan a tu nombre. Yo trabajo con un acceso que me puedes quitar cuando quieras.',
    },
    {
      q: '¿Qué cubre la garantía de 12 meses?',
      a: 'Las fallas de lo que hice, desde que se publica: si algo que construí deja de funcionar, lo arreglo gratis. No cubre cosas nuevas, cambios de tu negocio, fallas de otras empresas (como la que guarda tu página) ni cambios que haga otra persona: eso va con la mantención o se cotiza aparte.',
    },
    {
      q: '¿Se puede cambiar de proveedor más adelante?',
      a: `Sí, cuando quieras y sin multa. En ${EXIT_HOURS} horas te entrego el código, las claves, una copia completa y la explicación de cómo está hecha, para que otro programador pueda seguir. Si tienes mantención, termina al final del mes pagado.`,
    },
    {
      q: '¿Qué hacer si otra empresa no entrega la web?',
      a: 'Te ayudo a recuperarla. Si la dirección web está a tu nombre, recuperas el control en NIC Chile y yo paso la web a una cuenta tuya. Si está a nombre de esa empresa, solo ella la puede traspasar: te ayudo a pedírselo y, si se niega, a reclamar en NIC Chile con un abogado.',
    },
    {
      q: '¿Hay atención fuera de La Serena y Santiago?',
      a: 'Sí, todo se puede hacer a distancia.',
    },
  ],
}

export const FINAL_CTA = {
  title: '¿Conversamos? Cotizar es gratis',
  text: 'Escríbeme o déjame tus datos. Te respondo yo.',
}

export const RESCUE_PAGE = {
  title: '¿Te hackearon la web? La reviso gratis',
  lead: 'La limpio, cierro por donde entraron y te explico qué pasó. Te doy el precio y la fecha por escrito antes de partir, y si me atraso, pagas menos.',
  signals: [
    'Revisión gratis',
    `Precio y fecha antes de empezar, desde ${clp(PRICES.rescate)}`,
    'Explicación por escrito',
  ],
  steps: [
    { title: 'Me escribes', text: 'Por WhatsApp o teléfono, con el link de tu web.' },
    { title: 'Reviso gratis', text: 'Te digo qué pasó, cuánto cuesta y en qué fecha queda limpia, antes de tocar nada. Si te parece, pagas la mitad y parto.' },
    { title: 'Dejo tu contacto a la vista', text: 'Mientras la limpio, pongo una página temporal con tu contacto para que tus clientes te puedan escribir.' },
    { title: 'Limpia en la fecha acordada', text: 'Saco el código malo, cierro por donde entraron y te explico por escrito qué pasó. Ahí pagas el resto.' },
  ],
  case: {
    title: 'Caso real: inmobiliaria en La Serena',
    text: 'Su WordPress estaba hackeado y además tenía otro hackeo de 2020. Lo limpié, cerré la entrada y les dejé todo explicado por escrito.',
  },
  faq: [
    {
      q: '¿Qué pasa si la vuelven a hackear?',
      a: `Si el mismo hackeo vuelve en ${RECLEAN_DAYS} días, la limpio de nuevo gratis, siempre que hayas cambiado las claves que te pido. Después la puedo mantener al día por ${clp(PRICES.cuidadoWeb)} al mes, con el primer mes gratis. Si la hackean con ese plan activo, la arreglo sin costo, una vez al año.`,
    },
    {
      q: '¿Cómo se paga?',
      a: 'La mitad al aceptar el precio y la fecha, y el resto cuando te entrego la web limpia y la explicación.',
    },
    {
      q: '¿Qué pasa si la entrega se atrasa?',
      a: `Pagas menos: por cada día hábil que me atraso, te descuento del último pago el ${DELAY.pagePerDay}% del precio, hasta el ${DELAY.pageMax}%. El plazo corre desde que pagas la mitad y tengo los accesos.`,
    },
    {
      q: '¿Hay que entregar las claves?',
      a: 'Solo accesos temporales. Cuando termino, los cambias.',
    },
    {
      q: '¿Se puede arreglar si la web la maneja otra empresa que no responde?',
      a: 'Sí. Si la dirección web está a tu nombre, recuperas el control en NIC Chile y yo dejo la web limpia en una cuenta tuya. Si está a nombre de esa empresa, te ayudo a pedir el traspaso.',
    },
    {
      q: '¿Hay atención fuera de La Serena y Santiago?',
      a: 'Sí, se arregla a distancia.',
    },
  ],
}
