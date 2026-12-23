import { CARE_PLANS, MESSAGES, clp } from '@/content/site'
import { contactHref, contactTarget } from '@/lib/contact'
import { Icon } from '@/components/Icon'
import { SectionTitle } from '@/components/SectionTitle'

export function CarePlans() {
  return (
    <section className="section section-alt" id="planes">
      <div className="container">
        <SectionTitle title={CARE_PLANS.title} lead={CARE_PLANS.lead} />
        <ul className="plans">
          {CARE_PLANS.plans.map(plan => {
            const featured = 'featured' in plan && plan.featured
            const short = 'short' in plan && plan.short ? plan.short : plan.name
            return (
              <li key={plan.id} className={`plan${featured ? ' plan-featured' : ''}`} data-tilt>
                {featured ? <p className="plan-badge">Recomendado</p> : null}
                <h3>{plan.name}</h3>
                <div>
                  <p className="plan-price">{'from' in plan && plan.from ? 'Desde ' : null}<span>{clp(plan.price)}</span> al mes</p>
                  {'note' in plan && plan.note ? <p className="plan-note">{plan.note}</p> : null}
                </div>
                <ul>
                  {plan.items.map(item => (
                    <li key={item}><Icon name="check" size={16} /> {item}</li>
                  ))}
                </ul>
                <a className="btn btn-secondary btn-block" href={contactHref(`${MESSAGES.cuidado} Me interesa el plan ${plan.name}.`)} data-track={`plan_${plan.id}`} {...contactTarget}>
                  Quiero el plan {short}
                </a>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
