import Link from 'next/link'

/** Símbolo Cristal-R + RAWSEC, sin «Solutions» ni «SpA». */
export function Logo() {
  return (
    <Link href="/" className="logo" aria-label="RawSec, inicio">
      <svg className="logo-symbol" viewBox="0 0 120 150" width="22" height="28" aria-hidden="true">
        <path d="M60 6 L108 40 L108 110 L60 144 L12 110 L12 40 Z" fill="none" stroke="currentColor" strokeWidth="9" strokeLinejoin="miter" />
        <g fill="none" stroke="currentColor" strokeWidth="14" strokeLinecap="butt" strokeLinejoin="miter">
          <path d="M46 50 L46 104" />
          <path d="M46 50 L72 50 L80 58 L80 70 L72 78 L46 78" />
          <path d="M58 78 L80 104" />
        </g>
      </svg>
      <span className="logo-text">
        <span>RAW</span><span className="logo-sec">SEC</span>
      </span>
    </Link>
  )
}
