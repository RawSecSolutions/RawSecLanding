import Image from 'next/image'
import { ABOUT } from '@/content/site'

export function About() {
  return (
    <section className="section" id="sobre-mi">
      <div className="container about">
        <Image className="about-photo" src="/team/emilio.jpg" alt="Emilio Castillo" width={160} height={160} />
        <div>
          <h2>{ABOUT.title}</h2>
          {ABOUT.paragraphs.map(text => <p key={text}>{text}</p>)}
          <p className="about-formation">{ABOUT.formation}</p>
        </div>
      </div>
    </section>
  )
}
