/**
 * Las imágenes fijas del cristal, con fondo transparente: se ven mientras carga el 3D o si el equipo
 * no lo corre. Cada una en dos tamaños; el navegador baja la que le sirve según la pantalla.
 */
export function CrystalPoster({ priority = false, sizes }: { priority?: boolean; sizes: string }) {
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className="crystal-poster crystal-poster-light"
        src="/img/cristal-claro.webp"
        srcSet="/img/cristal-claro-460.webp 460w, /img/cristal-claro.webp 920w"
        sizes={sizes}
        alt=""
        width={460}
        height={540}
        fetchPriority={priority ? 'high' : undefined}
        loading={priority ? undefined : 'lazy'}
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className="crystal-poster crystal-poster-dark"
        src="/img/cristal-oscuro.webp"
        srcSet="/img/cristal-oscuro-460.webp 460w, /img/cristal-oscuro.webp 920w"
        sizes={sizes}
        alt=""
        width={460}
        height={540}
        loading="lazy"
      />
    </>
  )
}

/**
 * El lugar del cristal en la portada (`hero`) y en el llamado final (`final`). Muestra la imagen
 * fija; cuando el 3D de la página está listo, el cristal de verdad se dibuja justo encima
 * (SiteStage.tsx) y la imagen se apaga.
 */
export function CrystalSpot({ name }: { name: 'hero' | 'final' }) {
  const hero = name === 'hero'
  return (
    <div className={hero ? 'hero-crystal' : 'final-crystal'} data-crystal={name} aria-hidden="true">
      <CrystalPoster priority={hero} sizes={hero ? '(min-width: 1200px) 518px, (min-width: 900px) 489px, 230px' : '(min-width: 1200px) 383px, (min-width: 900px) 361px, 230px'} />
    </div>
  )
}
