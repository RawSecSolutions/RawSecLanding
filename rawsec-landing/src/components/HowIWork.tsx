import { STEPS } from '@/content/site'
import { SectionTitle } from '@/components/SectionTitle'

export function HowIWork() {
  return (
    <section className="section section-alt" id="como-trabajo">
      <div className="container">
        <SectionTitle title={STEPS.title} lead={STEPS.lead} />
        <ol className="steps">
          {STEPS.items.map((step, index) => (
            <li key={step.title} className="step" data-tilt>
              <span className="step-number" aria-hidden="true">{index + 1}</span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
