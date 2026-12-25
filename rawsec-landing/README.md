# RawSec · Landing

Stack: **Next.js 15 (App Router, estático)** · React 19 · TypeScript · Figtree (self-hosted) · three.js · lucide-react

## Editar textos, precios y contacto

Todo el contenido está en `src/content/site.ts`. Para cambiar una frase o un precio, edita ese archivo y nada más.

Los precios están en `PRICES`, con boleta de honorarios y sin IVA, y los plazos en `LANDING_DAYS` y `SITE_DAYS`. Las webs hackeadas no tienen plazo fijo: la fecha se da por escrito al revisarlas.

Las condiciones de «Cero letra chica» salen de `DELAY` (cuánto se descuenta si me atraso y su tope), `SILENCE_DAYS` (cuándo un proyecto queda en pausa si el cliente no responde) y `RECLEAN_DAYS` (en cuántos días limpio gratis si vuelve el mismo hackeo). Ojo: lo que la página promete va al contrato. No hay devoluciones por atraso: el descuento sale del último pago y su tope tiene que caber ahí (`tests/unit/condiciones.test.ts` lo revisa).

- `SITE.whatsapp`: tu número en formato internacional, sin `+` ni espacios (ej. `56912345678`). Mientras esté vacío, los botones abren un correo y el botón flotante de WhatsApp no aparece.
- `SITE.url`: el dominio público. En Cloudflare es `https://rawsec.cl` y en Vercel queda `https://www.rawsecsolutions.com`; se puede cambiar con la variable `NEXT_PUBLIC_SITE_URL`. De aquí salen el canonical, el sitemap, robots.txt, los datos para Google y la imagen al compartir.
- `SITE.email`: cámbialo a `hola@rawsec.cl` cuando tengas el correo con el dominio nuevo.

## Páginas

- `/`: portada del Saco A, con 12 secciones.
- `/rescate`: landing para Google Ads, sin menú.
- `/privacidad`: política de privacidad.

## Publicar en Cloudflare

`pnpm build:cloudflare` deja la página como archivos en `out/`, sin servidor, y `wrangler.jsonc` le dice a Cloudflare qué publicar. En el panel, el proyecto se llama `rawsec-landing` (igual que en `wrangler.jsonc`), la carpeta raíz es `rawsec-landing`, el comando de compilación es `pnpm build:cloudflare` y el de publicación, `npx wrangler deploy`.

Cada cambio que entra a `main` se publica solo, siempre que la app «Cloudflare Workers and Pages» de GitHub tenga acceso a este repositorio (GitHub, Settings > Applications > Configure). Si el commit no muestra una revisión de Cloudflare, falta ese acceso o hay que revisar Settings > Builds en el proyecto de Cloudflare.

Las cabeceras de seguridad están en `security-headers.json` y valen para Cloudflare y para Vercel. En Cloudflare, `scripts/csp.mjs` agrega a cada página un CSP con la huella de sus scripts, calculada al compilar: si algún día sumas un servicio externo (chat, mapa, píxel), hay que autorizarlo ahí o el navegador lo frena. `packageManager` en `package.json` fija la versión de pnpm: con la que trae Cloudflare, la instalación falla. Para probarla en tu computador: `pnpm build:cloudflare && npx wrangler dev`.

## Medición (opcional)

Define `NEXT_PUBLIC_GA_ID` en Cloudflare (variables de compilación) o en Vercel para activar Google Analytics. Solo carga si la persona acepta el aviso. Los botones con `data-track` se registran como eventos.

## Modo oscuro

La página parte en claro. El botón de la luna activa el modo oscuro y la elección queda guardada en el navegador.

## Desarrollo

```bash
pnpm install
pnpm dev
pnpm build
pnpm test        # pruebas de la lógica y de las condiciones: la red, el cuchillo, el logo, la pantalla de carga y lo que promete la página (sin navegador, en segundos)
pnpm test:e2e    # pruebas en el navegador, en computador y en celular (primero haz pnpm build)
```

Las pruebas en navegador abren la página con el 3D forzado y WebGL por software, así corren en cualquier equipo. Si no tienes los navegadores de Playwright, instala uno con `pnpm exec playwright install chromium` o usa tu Chrome con `CHROME_PATH=/ruta/a/chrome pnpm test:e2e`.

- `tests/unit/`: la red sale siempre igual y cubre toda la página, de arriba abajo; si la página se alarga, lo de arriba queda igual; detrás de los textos baja; la triangulación es Delaunay de verdad; el cuchillo corta justo los hilos que cruza (también al final de la página) y se tejen en el mismo orden del corte en cuatro direcciones; las puntas cuelgan; al terminar la red queda idéntica; el logo apunta hacia el mouse o el dedo; la pantalla de carga espera al 3D fluido, tiene mínimo y tope, y se va enseguida si no hay 3D; la red solo se rearma cuando la página cambia de verdad; en cada parte de la página los bloques cubren todo lo que se ve y cuestan lo mismo aunque la página sea el doble de larga; el cristal cabe entero en su recuadro mire donde mire; y la resolución baja en la carga hasta ir fluido y nunca cambia a mitad de un scroll. `condiciones.test.ts` revisa lo que la página promete: nada de «te devuelvo la plata», el título «Cero letra chica», descuentos por atraso que caben en el último pago, que quede claro desde cuándo corre el plazo, que la limpieza de una web hackeada no tenga plazo fijo y que en «Proyectos reales» solo estén los clientes que se pueden mostrar.
- `tests/e2e/computador.spec.ts`: la pantalla de carga tapa la página hasta que el 3D corre fluido; la red cubre toda la página y se mueve con el scroll; un corte en «Preguntas frecuentes» corta solo por donde pasó el mouse, se teje de arriba hacia abajo y vuelve la misma red; el logo de arriba y el de abajo miran al mouse; y el lienzo se duerme si no hay nada que mover.
- `tests/e2e/celular.spec.ts`: está la misma red en toda la página; al arrastrar el dedo, el logo de arriba y el de abajo lo siguen y la red no se corta; mientras carga, el dedo no mueve la página de atrás; cada cuadro dibuja solo la red que se ve; al deslizar, el fondo y el cristal van pegados a la página aunque el JavaScript llegue tarde; y abrir el menú no mueve la página.
- `tests/e2e/todos.spec.ts`: sin tarjeta de video se ve la imagen fija y la pantalla de carga se va enseguida; sin JavaScript no hay pantalla de carga; cada tarjeta de «Qué hago» tiene el mismo botón verde del «Escríbeme»; «Cero letra chica» muestra a la vista, en letra normal, cuándo parte el plazo; la letra es Figtree.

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
- `respaldo-antes-carga-y-red-completa`: lo publicado antes de la pantalla de carga y de la red cósmica en toda la página.
- `respaldo-antes-cero-letra-chica`: lo publicado antes de «Cero letra chica», los plazos nuevos, el descuento por atraso en vez de devolver la plata y los botones verdes en «Qué hago».
- `respaldo-antes-fluidez`: lo publicado antes de fijar la página durante la carga y de dibujar solo lo que se ve.

Si algo sale mal después de publicar, usa «Revert» en el pull request de GitHub: Vercel vuelve a publicar la versión anterior.

## El 3D, la textura y la letra

- Todo el 3D está en `src/components/three/`, hecho con three.js, React Three Fiber y drei. Es un solo lienzo detrás de todo el contenido, fijo y del tamaño de la ventana en computador:
  - `SiteStage.tsx` lo pone en la página: pregunta si el equipo corre el 3D, mide la página y decide cuándo dibujar. `Stage.tsx` arma la escena: atrás el fondo de la página con su grilla de puntos y las franjas de las secciones alternas, pegados al scroll; encima la red cósmica; adelante los dos cristales de vidrio con la R adentro, cada uno sobre su lugar, que refractan la red.
  - `cosmic-web.ts` arma la red cósmica, como la del universo: vacíos rodeados de hilos curvos que unen cúmulos, con galaxias a lo largo de los hilos y estrellas sueltas en los vacíos. Cubre toda la página, en píxeles de la página, y baja detrás de los textos (`page-measure.ts` dice cuáles). Siempre es la misma red: cada pieza saca su azar de su propio lugar, así que si la página se alarga, lo de arriba no cambia. Se arma en un hilo aparte (`web.worker.ts`, `use-web-layout.ts`) y `CosmicWeb.tsx` la dibuja y la corre con el scroll.
  - `web-order.ts` ordena la red de arriba hacia abajo y la parte en bloques de 400 px, y `crystal-window.ts` calcula el recuadro de cada cristal: así cada cuadro dibuja solo lo que se ve. `pace.ts` elige la resolución.
  - `tiles.ts` es para pantallas táctiles: ahí el lienzo no es fijo. En iPhone la página se desliza sin esperar al JavaScript, y un lienzo fijo que persigue el scroll queda atrás: la red y el cristal se cruzaban con los textos. Por eso el fondo se pinta en pedazos pegados a la página, un poco antes de que se vean, y el lienzo solo va sobre el cristal que está cerca. En computador sigue fijo.
  - `web-cuts.ts` es el cuchillo: el mouse corta solo los hilos por donde pasa, las puntas sueltas saltan hacia atrás y cuelgan, y después de un momento cada hilo se vuelve a tejer en el mismo orden en que se cortó (si cortaste de arriba hacia abajo, se teje de arriba hacia abajo) hasta quedar la misma red de antes.
  - `look.ts` calcula hacia dónde mira el logo e `input.ts` lee el mouse y el dedo. `probe.ts` solo sirve para las pruebas: no hace nada si la página no la abre una prueba.
  - `crystal-geometry.ts` pasa el logo Cristal-R a 3D. `capability.ts` decide si el equipo corre el 3D y con qué calidad. `CrystalSpot.tsx` marca el lugar de cada cristal (portada y llamado final) y muestra la imagen fija hasta que el 3D está listo.
- Cómo se comporta: en computador el mouse corta la red en cualquier parte de la página y los dos logos lo miran, esté donde esté. En celular la red es la misma, pero el dedo no la toca: solo los logos siguen al dedo (al tocar abajo miran abajo y, mientras arrastras, van apuntando hacia donde va el dedo, aunque la página se mueva). Sin mouse ni dedo, el cristal se mece solo. Si no hay nada que mover (ningún cristal a la vista, ningún hilo cortado y sin mouse, dedo ni scroll en el último segundo y medio), el lienzo se duerme y queda la última imagen.
- Pantalla de carga (`src/components/Loader.tsx`, cuándo se va en `src/lib/loader-plan.ts`): viene en el HTML, así se ve desde el primer momento, con el Cristal-R que se dibuja, RAWSEC, «Tu web, a salvo» y una barra que avanza con cada paso real (la letra, el código del 3D, la red armada, los primeros cuadros y el 3D fluido; `src/lib/stage-events.ts`). Se va cuando el 3D corre sin saltos, se ve al menos 0,65 segundos y nunca más de 8: si el 3D tarda más, aparece después, detrás del contenido. Si el equipo no corre el 3D, se va apenas carga la letra. Sin JavaScript no se muestra, y si el JavaScript falla, se va sola a los 10 segundos. Mientras está, la página de atrás no se mueve (`src/components/LoaderLock.tsx`) y la tapa entera aunque se esconda la barra del navegador.
- Rápido a propósito: la red se arma una sola vez, en un hilo aparte, y no se mueve, así cada cuadro solo trabaja con los hilos cortados. Para saber qué hilos cruza el mouse usa una cuadrícula espacial y revisa solo los hilos de las celdas por donde pasó (no toda la red); todo va en arreglos fijos, sin crear memoria cada cuadro; a la tarjeta de video se suben solo los tramos que cambiaron; la resolución se elige durante la carga y después solo puede bajar, con la página quieta; y la tarjeta de video se revisa en un hilo aparte para no trabar la página.
- Cuánto cuesta cada cuadro (Notación O):

  | Parte | Antes | Ahora |
  | --- | --- | --- |
  | Dibujar la red | O(página): los hilos y puntos de toda la página | O(ventana): solo los bloques que se ven |
  | El vidrio | O(pantalla): copiaba la pantalla entera para refractarla | O(cristal): copia solo su recuadro |
  | Cortar con el mouse | O(celdas que toca) | igual |
  | Armar la red (una vez, en otro hilo) | O(n log n) | O(n log n), con el orden incluido |
  | Barra del navegador que aparece o se va | O(pantalla): rehacía el lienzo a mitad del scroll | O(1): el lienzo no cambia de tamaño |

- Queda la imagen fija con «movimiento reducido», ahorro de datos, poca memoria o sin tarjeta de video (por eso Lighthouse ve la imagen). Para ver el 3D igual, agrega `?cristal=forzar` a la dirección.
- Imágenes fijas: `public/img/cristal-claro.webp` y `cristal-oscuro.webp` (920 × 1080, y la mitad en `-460.webp`), con fondo transparente. Si cambias el cristal, vuelve a sacarlas con `scripts/cristal-fijo.py`, que explica los pasos.
- Los tamaños en `app/globals.css` van en `rem`: para agrandar o achicar la página entera en proporción, cambia el `font-size` de `html` (100 % en celular, 112,5 % en computador). Los bordes y la grilla de puntos quedan en px.
- La textura es una grilla de puntos cada 24 px (`--dot` en `app/globals.css`) y un grano fino fijo encima de todo (`body::after`). Si cambias el espaciado, cambia también `DOT_SPACING` en `Stage.tsx`.
- Las tarjetas con `data-tilt` se inclinan hacia el mouse (`src/components/Tilt.tsx`); solo con mouse y sin «movimiento reducido».
- La letra es Figtree, una sola familia de 300 a 900 (`src/assets/fonts/figtree-latin-wght.woff2`, licencia OFL), cargada en `app/layout.tsx` con `next/font/local`, que la precarga y arma una letra de reemplazo con las mismas medidas.
- Tu foto está en `public/team/emilio.jpg`: reemplázala por otra cuadrada de al menos 512 px con el mismo nombre.

## Imagen para compartir, íconos y colores

- La imagen que aparece al compartir el link (WhatsApp, redes) la arma `app/opengraph-image.tsx` con el cristal (`public/img/cristal-og.png`) y Figtree 800 y 400 (`src/assets/fonts/`, sacadas de la fuente variable, licencia OFL).
- Los íconos (`public/favicon*.png`, `apple-touch-icon.png`, `android-chrome-*.png`) salen de `public/favicon.svg`. Si cambias el SVG, vuelve a generarlos en esos mismos tamaños.
- Los colores de marca viven en `app/globals.css` (claro y oscuro) y se repiten en `site.webmanifest`, `browserconfig.xml`, el `themeColor` de `app/layout.tsx` y la imagen para compartir.
