import { SectionTitle } from '@/components/SectionTitle'

type Item = { q: string; a: string }

export function Faq({ title, items, id = 'preguntas', alt = false }: { title: string; items: readonly Item[]; id?: string; alt?: boolean }) {
  return (
    <section className={`section${alt ? ' section-alt' : ''}`} id={id}>
      <div className="container container-narrow">
        <SectionTitle title={title} />
        <div className="faq">
          {items.map(item => (
            <details key={item.q} className="faq-item">
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
