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
          {CARE_PLANS.plans.map(plan => (
            <li key={plan.name} className={`plan${'featured' in plan && plan.featured ? ' plan-featured' : ''}`}>
              {'featured' in plan && plan.featured ? <p className="plan-badge">Recomendado</p> : null}
              <h3>{plan.name}</h3>
              <p className="plan-price"><span>{clp(plan.price)}</span> al mes</p>
              <ul>
                {plan.items.map(item => (
                  <li key={item}><Icon name="check" size={16} /> {item}</li>
                ))}
              </ul>
              <a className="btn btn-secondary btn-block" href={contactHref(`${MESSAGES.cuidado} Me interesa el plan ${plan.name}.`)} data-track={`plan_${plan.name.toLowerCase()}`} {...contactTarget}>
                Quiero el plan {plan.name}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
