# RawSec · Landing

Stack: **Next.js 15 (App Router, estático)** · React 19 · TypeScript · Inter (self-hosted) · lucide-react

## Editar textos, precios y contacto

Todo el contenido está en `src/content/site.ts`. Para cambiar una frase o un precio, edita ese archivo y nada más.

Los precios están en `PRICES`, con boleta de honorarios y sin IVA, y los plazos en `LANDING_DAYS`, `SITE_DAYS` y `RESCUE_HOURS`.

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

Cada cambio grande va en un solo commit, con su pull request y una rama de respaldo de la versión anterior:

- `respaldo-antes-rebrand`: el sitio antes del rediseño.
- `respaldo-antes-precios`: el sitio antes de separar páginas, sistemas y rescate, con el cobro nuevo.
- `respaldo-antes-sin-rehenes`: el sitio antes de la comparación con agencias y la garantía Sin rehenes.
- `respaldo-antes-3d`: el sitio antes del rediseño con el cristal 3D y la letra Archivo.
- `respaldo-antes-publicar`: lo que estaba publicado antes de juntar los PR #2, #3 y #4 en `main`.
- `respaldo-antes-menos-texto`: lo publicado antes de pasar los textos a palabras simples, sacar la comparación con agencias y mover el cristal en celular.

Si algo sale mal después de publicar, usa «Revert» en el pull request de GitHub: Vercel vuelve a publicar la versión anterior.

## El cristal 3D de la portada

- Está en `src/components/hero/`: `CrystalScene.tsx` dibuja el logo Cristal-R en vidrio con React Three Fiber y drei, y `HeroCrystal.tsx` decide cuándo cargarlo.
- En computador el 3D carga cuando la página queda libre, se mueve solo y sigue el mouse. En celular la imagen del cristal flota desde el inicio y el 3D liviano carga al primer toque, para que la página abra rápido. Con «movimiento reducido», sin WebGL o si el celular ahorra datos, queda la imagen fija.
- Las imágenes fijas son `public/img/cristal-claro.webp` y `public/img/cristal-oscuro.webp`. Si cambias el cristal, ábrelas de nuevo con `?cristal=quieto` (carga el 3D sin movimiento) y guarda una captura del cuadro con fondo transparente.
- Tu foto está en `public/team/emilio.jpg`: reemplázala por otra cuadrada de al menos 512 px con el mismo nombre.

## Imagen para compartir, íconos y colores

- La imagen que aparece al compartir el link (WhatsApp, redes) la arma `app/opengraph-image.tsx` con el cristal (`public/img/cristal-og.png`) y Archivo (`src/assets/fonts/`, sacada de la fuente variable, licencia OFL).
- Los íconos (`public/favicon*.png`, `apple-touch-icon.png`, `android-chrome-*.png`) salen de `public/favicon.svg`. Si cambias el SVG, vuelve a generarlos en esos mismos tamaños.
- Los colores de marca viven en `app/globals.css` (claro y oscuro) y se repiten en `site.webmanifest`, `browserconfig.xml`, el `themeColor` de `app/layout.tsx` y la imagen para compartir.
