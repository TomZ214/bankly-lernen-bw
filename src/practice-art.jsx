import React from 'react'

// Small, solid silhouettes stay legible on a 320 px screen in both themes.
const icons = {
  all: (
    <>
      {['#15c8a9', '#ffb631', '#9171f8', '#42a2fc'].map((color, i) => (
        <g key={color} transform={'translate(' + (5 + (i % 2) * 16) + ' ' + (4 + Math.floor(i / 2) * 16) + ')'}>
          <rect y="2" width="13" height="13" rx="4" fill={['#078c74', '#da7712', '#6436cc', '#1462c7'][i]} />
          <rect width="13" height="12" rx="4" fill={color} />
          <path d="M3 4Q3 2 6 2H9" stroke="#fff9" strokeWidth="1.8" />
        </g>
      ))}
    </>
  ),
  games: (
    <g transform="rotate(-9 20 20)">
      <path d="M3 19C5 9 10 8 15 11Q20 13 25 11C32 8 35 12 37 19L39 29Q39 38 32 35L25 29H15L9 35Q1 39 1 29Z" fill="#1856bd" />
      <path d="M3 17C5 7 11 5 16 8Q20 10 24 8C31 5 35 9 37 18L39 27Q38 34 32 31L26 25H14L8 31Q1 34 1 26Z" fill="#499ffc" />
      <path d="M6 14Q8 8 14 10" stroke="#bce6ff" strokeWidth="2.4" />
      <path d="M8 18H16M12 14V22" stroke="#fff" strokeWidth="3.5" />
      <circle cx="26" cy="20" r="2.6" fill="#fff585" />
      <circle cx="31" cy="15" r="2.6" fill="#ffb5ad" />
    </g>
  ),
  films: (
    <g transform="rotate(-6 20 20)">
      <rect x="3" y="7" width="34" height="28" rx="8" fill="#6040c2" />
      <rect x="3" y="5" width="34" height="26" rx="8" fill="#9977fc" />
      <path d="M6 13Q7 8 12 8H23" stroke="#d8caff" strokeWidth="2" />
      <path d="M17 13L26 18.5L17 24Z" fill="#fff" stroke="#fff" strokeWidth="3" />
    </g>
  ),
  cases: (
    <g transform="rotate(5 20 20)">
      <rect x="14" y="5" width="12" height="9" rx="3" stroke="#cf7011" fill="none" strokeWidth="4" />
      <rect x="3" y="10" width="34" height="25" rx="5" fill="#cc5e09" />
      <rect x="3" y="10" width="34" height="22" rx="5" fill="#fa8a20" />
      <path d="M3 16Q3 10 9 10H31Q37 10 37 16V20Q20 28 3 20Z" fill="#ffbf35" />
      <path d="M6 16Q6 13 10 13H23" stroke="#ffe4a8" strokeWidth="2" />
      <rect x="16" y="19" width="8" height="8" rx="2.4" fill="#a05211" />
      <rect x="17" y="19" width="6" height="6" rx="1.5" fill="#fff7cd" />
    </g>
  ),
  topic: (
    <>
      <path d="M2 11Q12 8 20 13Q28 8 38 11V34Q27 31 20 36Q12 31 2 34Z" fill="#027763" />
      <path d="M2 9Q12 6 20 11Q28 6 38 9V31Q27 28 20 33Q12 28 2 31Z" fill="#19c9a5" />
      <path d="M5 6Q14 5 20 9V30Q14 26 5 27Z" fill="#ecfff9" stroke="#60e9cf" />
      <path d="M35 6Q26 5 20 9V30Q26 26 35 27Z" fill="#b9f1e5" stroke="#60e9cf" />
      <path d="M9 13Q12 12 16 14M9 18Q12 17 16 19M24 19Q28 17 31 18" fill="none" stroke="#45aa9c" strokeWidth="2" />
      <path d="M26 6L31 5V15L28.5 13L26 15Z" fill="#fc786b" />
    </>
  ),
  cards: (
    <>
      <rect x="5" y="6" width="22" height="29" rx="5" fill="#be325b" transform="rotate(-14 16 20)" />
      <rect x="12" y="5" width="23" height="31" rx="5" fill="#da4777" transform="rotate(10 23 20)" />
      <g transform="rotate(10 23 20)">
        <rect x="12" y="3" width="23" height="29" rx="5" fill="#ff7297" />
        <path d="M15 10Q15 6 19 6H25" stroke="#ffbed2" strokeWidth="2" />
        <path d="M23 10L25.4 15L31 16L27 20L28 25L23 22.6L18 25L19 20L15 16L21 15Z" fill="#fff3cd" />
      </g>
    </>
  ),
  calc: (
    <g transform="rotate(-9 20 20)">
      <rect x="7" y="4" width="26" height="34" rx="6" fill="#0c5888" />
      <rect x="7" y="2" width="26" height="33" rx="6" fill="#28acdf" />
      <rect x="11" y="6" width="18" height="9" rx="2" fill="#09699f" />
      <rect x="11" y="8" width="18" height="7" rx="2" fill="#c6fff7" />
      <path d="M13 21H14M20 21H21M13 28H14M20 28H21" stroke="#fff" strokeWidth="4" />
      <path d="M27 21V28" stroke="#ffcf4c" strokeWidth="5" />
    </g>
  ),
  mix: (
    <>
      <path d="M5 29C18 29 18 12 29 12M26 6L34 12L27 18" fill="none" stroke="#c77704" strokeWidth="6" />
      <path d="M5 27C18 27 18 10 29 10M26 4L34 10L27 16" fill="none" stroke="#ffbf36" strokeWidth="6" />
      <path d="M5 12C18 12 18 30 29 30M26 24L34 30L27 36" fill="none" stroke="#6945ba" strokeWidth="6" />
      <path d="M5 10C18 10 18 28 29 28M26 22L34 28L27 34" fill="none" stroke="#a27cfa" strokeWidth="6" />
    </>
  ),
}

export function ModeIcon({ mode }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 40 40" width="34" height="34" strokeLinejoin="round" strokeLinecap="round" fill="none">
      {icons[mode]}
    </svg>
  )
}
