import Link from 'next/link'
import { RESCUE_STRIP } from '@/content/site'
import { Icon } from '@/components/Icon'

export function RescueStrip() {
  return (
    <aside className="rescue-strip" aria-label="Rescate de webs hackeadas">
      <div className="container rescue-strip-inner">
        <Icon name="alert" size={22} className="rescue-strip-icon" />
        <p><strong>{RESCUE_STRIP.title}</strong> {RESCUE_STRIP.text}</p>
        <Link className="btn btn-rescue btn-sm" href="/rescate" data-track="ir_rescate_franja">
          {RESCUE_STRIP.cta}
        </Link>
      </div>
    </aside>
  )
}
