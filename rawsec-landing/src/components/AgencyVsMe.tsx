import { AGENCY, MESSAGES } from '@/content/site'
import { contactHref, contactTarget } from '@/lib/contact'
import { Icon } from '@/components/Icon'
import { SectionTitle } from '@/components/SectionTitle'

export function AgencyVsMe() {
  return (
    <section className="section" id="agencias">
      <div className="container">
        <SectionTitle title={AGENCY.title} lead={AGENCY.lead} />
        <div className="versus">
          <div className="versus-head" aria-hidden="true">
            <span />
            <span className="versus-label versus-label-agency"><Icon name="x" size={18} /> {AGENCY.agencyLabel}</span>
            <span className="versus-label versus-label-me"><Icon name="check" size={18} /> {AGENCY.meLabel}</span>
          </div>
          <ul className="versus-rows">
            {AGENCY.rows.map(row => (
              <li key={row.stage} className="versus-row">
                <h3 className="versus-stage">{row.stage}</h3>
                <div className="versus-cell versus-cell-agency">
                  <span className="versus-label versus-label-agency"><Icon name="x" size={18} /> {AGENCY.agencyLabel}</span>
                  <p>{row.agency}</p>
                </div>
                <div className="versus-cell versus-cell-me">
                  <span className="versus-label versus-label-me"><Icon name="check" size={18} /> {AGENCY.meLabel}</span>
                  <p>{row.me}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <p className="versus-cta">
          <a className="btn btn-primary" href={contactHref(MESSAGES.general)} data-track="agencias_cta" {...contactTarget}>
            {AGENCY.cta}
          </a>
        </p>
      </div>
    </section>
  )
}
