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
- `respaldo-antes-cristal-epico`: lo publicado antes de la red de partículas, el cristal transparente arriba y abajo, la textura del fondo y la letra Figtree.

Si algo sale mal después de publicar, usa «Revert» en el pull request de GitHub: Vercel vuelve a publicar la versión anterior.

## El 3D, la textura y la letra

- Todo el 3D está en `src/components/three/`, hecho con three.js, React Three Fiber y drei:
  - `Stage.tsx` arma la escena: atrás la misma grilla de puntos del fondo de la página, alineada al píxel; encima una red de partículas en profundidad; adelante el cristal de vidrio con la R adentro, que refracta la grilla y la red.
  - `crystal-geometry.ts` pasa el logo Cristal-R a 3D. `capability.ts` decide si el equipo corre el 3D y con qué calidad. `HeroStage.tsx` pone el 3D en la portada (detrás de todo el texto) y en el llamado final (el mismo cristal, en su caja).
- Cómo se comporta: en computador y en celular carga cuando la página terminó de cargar y quedó libre. La red se aparta del mouse y del dedo, y un toque deja una onda. El cristal gira solo, mira hacia el mouse y da un giro con resorte al hacer scroll. Cada lienzo se pausa cuando no se ve.
- Rápido a propósito: la red usa una cuadrícula espacial, así cada punto se compara solo con sus vecinos (el costo crece con n y no con n²); todo va en arreglos fijos, sin crear memoria cada cuadro; la resolución sube o baja según los cuadros por segundo; y la tarjeta de video se revisa en un hilo aparte para no trabar la página.
- Queda la imagen fija con «movimiento reducido», ahorro de datos, poca memoria o sin tarjeta de video (por eso Lighthouse ve la imagen). Para ver el 3D igual, agrega `?cristal=forzar` a la dirección.
- Imágenes fijas: `public/img/cristal-claro.webp` y `cristal-oscuro.webp` (920 × 1080, y la mitad en `-460.webp`), con fondo transparente. Si cambias el cristal, vuelve a sacarlas con `scripts/cristal-fijo.py`, que explica los pasos.
- La textura es una grilla de puntos cada 24 px (`--dot` en `app/globals.css`) y un grano fino fijo encima de todo (`body::after`). Si cambias el espaciado, cambia también `DOT_SPACING` en `Stage.tsx`.
- Las tarjetas con `data-tilt` se inclinan hacia el mouse (`src/components/Tilt.tsx`); solo con mouse y sin «movimiento reducido».
- La letra es Figtree, una sola familia de 300 a 900 (`src/assets/fonts/figtree-latin-wght.woff2`, licencia OFL), cargada en `app/layout.tsx` con `next/font/local`, que la precarga y arma una letra de reemplazo con las mismas medidas.
- Tu foto está en `public/team/emilio.jpg`: reemplázala por otra cuadrada de al menos 512 px con el mismo nombre.

## Imagen para compartir, íconos y colores

- La imagen que aparece al compartir el link (WhatsApp, redes) la arma `app/opengraph-image.tsx` con el cristal (`public/img/cristal-og.png`) y Figtree 800 y 400 (`src/assets/fonts/`, sacadas de la fuente variable, licencia OFL).
- Los íconos (`public/favicon*.png`, `apple-touch-icon.png`, `android-chrome-*.png`) salen de `public/favicon.svg`. Si cambias el SVG, vuelve a generarlos en esos mismos tamaños.
- Los colores de marca viven en `app/globals.css` (claro y oscuro) y se repiten en `site.webmanifest`, `browserconfig.xml`, el `themeColor` de `app/layout.tsx` y la imagen para compartir.
