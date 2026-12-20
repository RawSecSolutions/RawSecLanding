import { GUARANTEES } from '@/content/site'
import { Icon } from '@/components/Icon'
import { SectionTitle } from '@/components/SectionTitle'

export function Guarantees() {
  return (
    <section className="section section-alt" id="garantias">
      <div className="container">
        <SectionTitle title={GUARANTEES.title} lead={GUARANTEES.lead} />
        <ul className="guarantees">
          {GUARANTEES.items.map(item => (
            <li key={item.title} className="guarantee">
              <span className="guarantee-icon"><Icon name={item.icon} size={22} /></span>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </li>
          ))}
        </ul>
        <p className="fineprint">{GUARANTEES.fineprint}</p>
      </div>
    </section>
  )
}
