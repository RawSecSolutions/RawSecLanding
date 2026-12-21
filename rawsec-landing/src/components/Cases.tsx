import { CASES } from '@/content/site'
import { SectionTitle } from '@/components/SectionTitle'

export function Cases() {
  return (
    <section className="section" id="casos">
      <div className="container">
        <SectionTitle title={CASES.title} lead={CASES.lead} />
        <ul className="cases">
          {CASES.items.map(item => (
            <li key={item.client} className="case" data-tilt>
              <p className="case-kind">{item.kind}</p>
              <h3>{item.client}</h3>
              <p>{item.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
