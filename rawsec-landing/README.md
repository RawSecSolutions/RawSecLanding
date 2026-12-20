# RawSec · Landing

Stack: **Next.js 15 (App Router, estático)** · React 19 · TypeScript · Inter (self-hosted) · lucide-react

## Editar textos, precios y contacto

Todo el contenido está en `src/content/site.ts`. Para cambiar una frase o un precio, edita ese archivo y nada más.

- `SITE.whatsapp`: tu número en formato internacional, sin `+` ni espacios (ej. `56912345678`). Mientras esté vacío, los botones abren un correo y el botón flotante de WhatsApp no aparece.
- `SITE.url`: cámbialo a `https://rawsec.cl` cuando ese dominio apunte a Vercel.
- `SITE.email`: cámbialo a `hola@rawsec.cl` cuando tengas el correo con el dominio nuevo.

## Páginas

- `/`: portada del Saco A, con 12 secciones.
- `/rescate`: landing para Google Ads, sin menú.
- `/privacidad`: política de privacidad.

## Medición (opcional)

Define `NEXT_PUBLIC_GA_ID` en Vercel para activar Google Analytics. Solo carga si la persona acepta el aviso. Los botones con `data-track` se registran como eventos.

## Modo oscuro

La página parte en claro. El botón de la luna activa el modo oscuro y la elección queda guardada en el navegador.

## Desarrollo

```bash
pnpm install
pnpm dev
pnpm build
```

## Volver atrás

La versión anterior del sitio quedó guardada en la rama `respaldo-antes-rebrand`. Si algo sale mal después de publicar, usa «Revert» en el pull request de GitHub: Vercel vuelve a publicar la versión anterior.
