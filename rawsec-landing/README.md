# RawSec · Landing

Stack: **Next.js 15 (App Router, estático)** · React 19 · TypeScript · Figtree (self-hosted) · three.js · lucide-react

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
pnpm test        # pruebas de la lógica: la red, el cuchillo y hacia dónde mira el logo (sin navegador, en segundos)
pnpm test:e2e    # pruebas en el navegador, en computador y en celular (primero haz pnpm build)
```

Las pruebas en navegador abren la página con el 3D forzado y WebGL por software, así corren en cualquier equipo. Si no tienes los navegadores de Playwright, instala uno con `pnpm exec playwright install chromium` o usa tu Chrome con `CHROME_PATH=/ruta/a/chrome pnpm test:e2e`.

- `tests/unit/`: la red sale siempre igual y cubre toda la portada; el cuchillo corta justo los hilos que cruza y ninguno más; se vuelven a tejer en el mismo orden del corte (de arriba hacia abajo, de abajo hacia arriba, de izquierda a derecha y en diagonal); las puntas cuelgan hacia abajo; al terminar la red queda idéntica; y el logo apunta hacia el mouse o el dedo.
- `tests/e2e/computador.spec.ts`: la red cubre la portada; un corte de arriba hacia abajo corta solo por donde pasó el mouse, se teje de arriba hacia abajo y vuelve la misma red; el logo de arriba y el de abajo miran al mouse.
- `tests/e2e/celular.spec.ts`: está la misma red; al arrastrar el dedo de abajo a la izquierda hacia arriba a la derecha, y de arriba hacia abajo, el logo lo sigue y la red no se corta.
- `tests/e2e/todos.spec.ts`: sin tarjeta de video se ve la imagen fija; los botones de «Qué hago» son de un solo color; la letra es Figtree.

## Volver atrás

Cada cambio grande va en un solo commit, con su pull request y una rama de respaldo de la versión anterior:

- `respaldo-antes-rebrand`: el sitio antes del rediseño.
- `respaldo-antes-precios`: el sitio antes de separar páginas, sistemas y rescate, con el cobro nuevo.
- `respaldo-antes-sin-rehenes`: el sitio antes de la comparación con agencias y la garantía Sin rehenes.
- `respaldo-antes-3d`: el sitio antes del rediseño con el cristal 3D y la letra Archivo.
- `respaldo-antes-publicar`: lo que estaba publicado antes de juntar los PR #2, #3 y #4 en `main`.
- `respaldo-antes-menos-texto`: lo publicado antes de pasar los textos a palabras simples, sacar la comparación con agencias y mover el cristal en celular.
- `respaldo-antes-cristal-epico`: lo publicado antes de la red de partículas, el cristal transparente arriba y abajo, la textura del fondo y la letra Figtree.
- `respaldo-antes-red-cosmica`: lo publicado antes de la red cósmica que el mouse corta y se vuelve a tejer, y del logo que mira al mouse y al dedo.

Si algo sale mal después de publicar, usa «Revert» en el pull request de GitHub: Vercel vuelve a publicar la versión anterior.

## El 3D, la textura y la letra

- Todo el 3D está en `src/components/three/`, hecho con three.js, React Three Fiber y drei:
  - `Stage.tsx` arma la escena: atrás la misma grilla de puntos del fondo de la página, alineada al píxel; encima la red cósmica; adelante el cristal de vidrio con la R adentro, que refracta la grilla y la red.
  - `cosmic-web.ts` arma la red cósmica, como la del universo: vacíos rodeados de hilos curvos que unen cúmulos, con galaxias a lo largo de los hilos y estrellas sueltas en los vacíos. Sale siempre igual (semilla fija), cubre toda la portada y se aclara detrás del texto. `CosmicWeb.tsx` la dibuja.
  - `web-cuts.ts` es el cuchillo: el mouse corta solo los hilos por donde pasa, las puntas sueltas saltan hacia atrás y cuelgan, y después de un momento cada hilo se vuelve a tejer en el mismo orden en que se cortó (si cortaste de arriba hacia abajo, se teje de arriba hacia abajo) hasta quedar la misma red de antes.
  - `look.ts` calcula hacia dónde mira el logo e `input.ts` lee el mouse y el dedo. `probe.ts` solo sirve para las pruebas: no hace nada si la página no la abre una prueba.
  - `crystal-geometry.ts` pasa el logo Cristal-R a 3D. `capability.ts` decide si el equipo corre el 3D y con qué calidad. `HeroStage.tsx` pone el 3D en la portada (detrás de todo el texto) y en el llamado final (el mismo cristal, en su caja).
- Cómo se comporta: en computador y en celular carga cuando la página terminó de cargar y quedó libre. En computador el mouse corta la red y los dos logos lo miran, esté donde esté. En celular la red es la misma, pero el dedo no la toca: solo los logos siguen al dedo (al tocar abajo miran abajo y, mientras arrastras, van apuntando hacia donde va el dedo, aunque la página se mueva). Sin mouse ni dedo, el cristal se mece solo. Cada lienzo se pausa cuando no se ve.
- Rápido a propósito: la red se arma una sola vez al cargar y no se mueve, así cada cuadro solo trabaja con los hilos cortados. Para saber qué hilos cruza el mouse usa una cuadrícula espacial y revisa solo los hilos de las celdas por donde pasó (no toda la red); todo va en arreglos fijos, sin crear memoria cada cuadro; a la tarjeta de video se suben solo los tramos que cambiaron; la resolución sube o baja según los cuadros por segundo; y la tarjeta de video se revisa en un hilo aparte para no trabar la página.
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
