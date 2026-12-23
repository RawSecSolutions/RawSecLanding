import Image from 'next/image'
import { ABOUT, SITE } from '@/content/site'

export function About() {
  return (
    <section className="section" id="sobre-mi">
      <div className="container about">
        <div className="about-person">
          <Image className="about-photo" src="/team/emilio.jpg" alt="" width={160} height={160} />
          <p className="about-name">{SITE.person}</p>
          <a className="about-linkedin" href={SITE.linkedin} target="_blank" rel="noopener noreferrer" aria-label={`LinkedIn de ${SITE.person}`}>
            LinkedIn
          </a>
        </div>
        <div>
          <h2>{ABOUT.title}</h2>
          {ABOUT.paragraphs.map(text => <p key={text}>{text}</p>)}
        </div>
      </div>
    </section>
  )
}
