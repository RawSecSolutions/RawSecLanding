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
  whatsapp: '56973837785',
  instagram: 'https://www.instagram.com/raw.sec.solutions/',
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
  cuidadoSistemas: 150000,
}

/**
 * Web hackeada: horas para que vuelva a funcionar, desde que tengo los accesos (limpia o con una
 * página temporal con tu contacto). La limpieza tiene su propia fecha, por escrito al revisarla,
 * porque depende del daño.
 */
export const RESCUE_ONLINE_HOURS = 24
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
  lead: `Recupero webs hackeadas en ${RESCUE_ONLINE_HOURS} horas y hago páginas a medida protegidas desde el primer día. Si algo falla, te responde el que la hizo.`,
  rescue: 'Me hackearon la web',
  primary: 'Quiero una web nueva',
  trust: [SITE.zones, `Página lista en ${LANDING_DAYS} días hábiles`, '12 meses de garantía'],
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
      terms: `La fecha de la limpieza va por escrito al revisarla. Si el mismo hackeo vuelve en ${RECLEAN_DAYS} días, la limpio gratis.`,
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
      terms: `Página simple en ${LANDING_DAYS} días hábiles y sitio en ${SITE_DAYS}. Pagas la mitad al partir y el resto al verla.`,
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
        { label: 'Sistema a medida', value: 'A cotizar' },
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
  lead: `Si tu web se cae por algo de mi parte y no la levanto en ${CARE_HOURS} horas, ese mes no pagas. El primer mes es gratis y te sales cuando quieras.`,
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
    'Soy Emilio Castillo, estudiante de quinto año de Ingeniería Civil Informática en la UNAB. Trabajo en La Serena, en Santiago y a distancia.',
    'Me enfoco en sistemas, ciberseguridad y aprendizaje automático, que son programas que aprenden de los datos de tu negocio.',
    'Trabajo solo y tomo pocos proyectos a la vez: el que te cotiza es el mismo que la hace y el que te contesta. Cuando hace falta, sumo a un experto en seguridad y a un abogado.',
  ],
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
      q: '¿Quién escribe los textos?',
      a: 'Yo, y van incluidos en el precio. Si prefieres escribirlos tú o con tu diseñador, te descuento esa parte, y el plazo parte cuando me los mandas.',
    },
    {
      q: '¿Y si no me gusta cómo va quedando?',
      a: 'Antes de partir te muestro trabajos parecidos, y cada etapa trae cambios incluidos: una vuelta de cambios en páginas y dos por etapa en sistemas. Lo que no estaba en la cotización te lo cotizo antes de hacerlo.',
    },
    {
      q: '¿Cuánto demora?',
      a: `Una página simple, ${LANDING_DAYS} días hábiles, y un sitio de hasta 5 páginas, ${SITE_DAYS}. Una web hackeada vuelve a funcionar en ${RESCUE_ONLINE_HOURS} horas desde que tengo los accesos, y la fecha de la limpieza te la doy por escrito al revisarla, porque depende del daño. Un sistema va por etapas, cada una con su fecha.`,
    },
    {
      q: '¿Desde cuándo corre el plazo?',
      a: 'Desde que pagas la mitad y me mandas lo que acordamos en la cotización para partir: por ejemplo, tu logo, fotos, datos del negocio o los accesos. Se detiene mientras espero tu respuesta, tus cambios o a otra empresa, como la de tu dominio, y sigue apenas llega.',
    },
    {
      q: '¿Qué pasa si te atrasas?',
      a: `Pagas menos. En páginas y webs hackeadas te descuento del último pago el ${DELAY.pagePerDay}% del precio por cada día hábil de atraso por mi culpa, hasta el ${DELAY.pageMax}%: en la página simple, hasta ${clp(Math.round((PRICES.landing * DELAY.pageMax) / 100))}. En sistemas, cada etapa tiene su fecha: por cada semana de atraso te descuento el ${DELAY.stagePerWeek}% del pago de esa etapa, hasta el ${DELAY.stageMax}%.`,
    },
    {
      q: '¿Y si yo me demoro en responder?',
      a: `La fecha se corre lo mismo que te demoras. Si pasan ${SILENCE_DAYS} días hábiles sin respuesta tuya, dejo el proyecto en pausa: lo pagado cubre lo avanzado y, cuando vuelvas, lo retomamos con una fecha nueva.`,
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
      a: 'Las fallas de lo que hice, desde que se publica: si algo que construí deja de funcionar, lo arreglo gratis. No cubre cosas nuevas, cambios de tu negocio, fallas de otras empresas (como la que guarda tu página) ni cambios que haga otra persona: eso va con la mantención o se cotiza aparte.',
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
  lead: 'Después queda limpia, en la fecha que te doy por escrito al revisarla, con una explicación de qué pasó. Si me atraso, pagas menos.',
  signals: [
    'Revisión gratis',
    `Precio y fecha antes de empezar, desde ${clp(PRICES.rescate)}`,
    'Explicación por escrito',
  ],
  steps: [
    { title: 'Me escribes', text: 'Por WhatsApp o teléfono, con el link de tu web.' },
    { title: 'Reviso gratis', text: 'Te digo qué pasó, cuánto cuesta y en qué fecha queda limpia, antes de tocar nada. Si te parece, pagas la mitad y parto.' },
    { title: `En ${RESCUE_ONLINE_HOURS} horas, funcionando`, text: 'Tu web vuelve a funcionar: limpia, si alcanzo, o con una página temporal con tu contacto mientras termino.' },
    { title: 'Limpia en la fecha acordada', text: 'Saco el código malo, cierro por donde entraron y te explico por escrito qué pasó. Ahí pagas el resto.' },
  ],
  case: {
    title: 'Caso real: inmobiliaria en La Serena',
    text: 'Su WordPress estaba hackeado y además tenía otro hackeo de 2020. Lo limpié, cerré la entrada y les dejé todo explicado por escrito.',
  },
  faq: [
    {
      q: '¿Y si vuelve a pasar?',
      a: `Si el mismo hackeo vuelve en ${RECLEAN_DAYS} días, la limpio de nuevo gratis, siempre que hayas cambiado las claves que te pido. Para que no vuelva a pasar, con la mantención para páginas editables o WordPress, ${clp(PRICES.cuidadoWeb)} al mes, la mantengo al día, y si te la hackean con el plan activo, la arreglo gratis. El primer mes es gratis.`,
    },
    {
      q: '¿Cómo se paga?',
      a: 'La mitad al aceptar el precio y la fecha, y el resto cuando te entrego la web limpia y la explicación.',
    },
    {
      q: '¿Y si te atrasas?',
      a: `Pagas menos: te descuento del último pago el ${DELAY.pagePerDay}% del precio por cada día hábil de atraso por mi culpa, hasta el ${DELAY.pageMax}%. Las ${RESCUE_ONLINE_HOURS} horas y la fecha corren desde que tengo los accesos.`,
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
