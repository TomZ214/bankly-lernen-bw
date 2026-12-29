import React from 'react'

// Small wire-bound exercise pad. The three ticks land in order on entry.
export function StudyArt() {
  const id = React.useId()
  return (
    <svg className="study-art" aria-hidden="true" viewBox="0 0 142 122" fill="none">
      <defs>
        <linearGradient id={id} x2=".22" y2="1">
          <stop stopColor="#fff" />
          <stop offset="1" stopColor="#dcedff" />
        </linearGradient>
      </defs>
      <g transform="rotate(-11 62 62)">
        <rect x="17" y="25" width="82" height="96" rx="10" fill="#072747" opacity=".29" />
        <rect x="14" y="17" width="82" height="97" rx="9" fill="#23758c" />
        <rect x="13" y="14" width="82" height="97" rx="9" fill="#69d1e5" />
        <path d="M92 37h10q4 0 4 4v9q0 4-4 4H92" fill="#ffb356" />
        <path d="M92 56h10q4 0 4 4v9q0 4-4 4H92" fill="#70f1ce" />
        <rect x="19" y="16" width="74" height="91" rx="6" fill="#a2cde6" />
        <rect x="19" y="13" width="74" height="89" rx="6" fill={'url(#' + id + ')'} />
        <path d="M20 31h72" stroke="#b7d7e8" />
        <path d="M50 24h30" stroke="#3e6493" strokeWidth="4" strokeLinecap="round" />
        {[30, 43, 56, 69, 82].map((x) => (
          <g key={x}>
            <circle cx={x} cy="16" r="3.15" fill="#557ca3" />
            <path d={'M' + (x - 3) + ' 11v-1a3 3 0 0 1 6 0v6'} stroke="#a9c8eb" strokeWidth="3" strokeLinecap="round" />
          </g>
        ))}
        {[0, 1, 2].map((n) => (
          <g key={n} transform={'translate(28 ' + (40 + 19 * n) + ')'}>
            <rect width="12.5" height="12.5" rx="3.5" fill="#c6f4ea" stroke="#73ccbf" strokeWidth="1.5" />
            <path d="M3 5.5 6.5 9 14 .3" stroke="#00917a" strokeWidth="3.2" strokeLinejoin="round"
              strokeLinecap="round" pathLength="1" className="study-check" style={{ '--tick': n }} />
            <path d={'M22 6h' + (n === 1 ? 21 : 29)} stroke="#7eaace" strokeWidth="4" strokeLinecap="round" />
          </g>
        ))}
      </g>
      <g transform="rotate(32 98 71)">
        <path d="M95 40h16v61l-8 17-8-17z" fill="#072747" opacity=".18" />
        <path d="M90 95h16l-8 17z" fill="#ffdfae" />
        <path d="M95 105h6l-3 7z" fill="#202c4b" />
        <path d="M90 36h16v59l-5-2-5 3-6-2z" fill="#ffb338" />
        <path d="M90 36h6v60l-6-2z" fill="#ffde75" />
        <path d="M101 36h5v59l-5-2z" fill="#ef7b32" />
        <path d="M90 35v-6a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v6z" fill="#ff886d" />
        <path d="M90 35h16v7H90z" fill="#a6cde9" />
        <path d="M91 36h5v5h-5z" fill="#fff" />
      </g>
    </svg>
  )
}
