import { GUARANTEES } from '@/content/site'
import { Icon } from '@/components/Icon'
import { SectionTitle } from '@/components/SectionTitle'

export function Guarantees() {
  const { rules } = GUARANTEES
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
        <div className="rules" aria-labelledby="reglas-plazo">
          <h3 id="reglas-plazo" className="rules-title">{rules.title}</h3>
          <ul className="rules-list">
            {rules.items.map(item => (
              <li key={item.title} className="rule">
                <span className="rule-icon"><Icon name={item.icon} size={18} /></span>
                <div>
                  <h4>{item.title}</h4>
                  <p>{item.text}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="rules-more"><a className="text-link" href="#preguntas">{rules.more}</a></p>
        </div>
      </div>
    </section>
  )
}
