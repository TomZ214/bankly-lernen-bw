import React from 'react'

// A view through the arched windows behind Fino. The shades follow the device theme.
export function BankingHall() {
  const arches = [65, 260, 455]
  return (
    <svg viewBox="0 0 640 335" className="bank-hall" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="hall-sky" x2="0" y2="1">
          <stop stopColor="var(--sky)" />
          <stop offset="1" stopColor="var(--horizon)" />
        </linearGradient>
        <clipPath id="hall-view">
          {arches.map((x) => <path key={x} d={'M' + x + ' 261V116a76 76 0 0 1 152 0v145Z'} />)}
        </clipPath>
      </defs>
      <rect width="640" height="335" fill="var(--hall)" />
      <path d="M0 16H640M0 25H640M0 116H640M0 123H640" fill="none" stroke="var(--trim)" strokeWidth="4" />
      {arches.map((x) => (
        <g key={x} transform={'translate(' + x + ' 0)'}>
          <path d="M-9 260V116a85 85 0 0 1 170 0v144" fill="none" stroke="var(--trim)" strokeWidth="10" />
          <path d="M-14 120H166M-13 253H165" stroke="var(--lit)" strokeWidth="7" strokeLinecap="round" />
        </g>
      ))}
      <g clipPath="url(#hall-view)">
        <rect width="640" height="280" fill="url(#hall-sky)" />
        <circle className="sunlight" cx="148" cy="106" r="44" fill="var(--sun)" />
        <g className="moonlight" fill="#fff3ba">
          <path d="M173 73a36 36 0 1 0 18 58a40 40 0 0 1-18-58" />
          {[[191,74],[127,90],[89,133],[177,147],[519,98],[564,127],[588,78]].map(([x,y]) =>
            <path key={x} transform={'translate('+x+' '+y+')'} d="M0-5Q1-1 4 0Q1 1 0 5Q-1 1-4 0Q-1-1 0-5" />)}
        </g>
        <g className="depth far">
          <path d="M0 180Q70 106 174 167T343 189T509 138Q590 111 640 167V280H0Z" fill="var(--far)" />
          <path d="M0 201Q74 142 154 188T321 195T487 177Q589 145 640 185V280H0Z" fill="var(--hill)" />
        </g>
        <g className="depth town">
          {[60,100,161,205,474,524,565,608].map((x,i) => (
            <g key={x} transform={'translate(' + x + ' ' + (193 + (i % 3) * 9) + ')'}>
              <path d="M0 0L17-17L34 0V80H0Z" fill={i % 2 ? 'var(--house)' : 'var(--cream)'} />
              <path d="M-2 0L17-18L36 0" fill="none" stroke="var(--tiles)" strokeWidth="6" strokeLinecap="round" />
              <path d="M10 7V17M23 7V17M10 24V34M23 24V34" stroke="var(--glass)" strokeWidth="7" />
            </g>
          ))}
          <path d="M110 245V150H136V245" fill="var(--cream)" />
          <path d="M105 150L123 120L141 150Z" fill="var(--roof)" />
          <circle cx="123" cy="166" r="10" fill="#fff9dc" />
          <path d="M123 160V166L128 168" fill="none" stroke="#14636b" strokeWidth="2" />
          <path d="M20 233Q102 196 132 227T268 222T492 253Q597 185 640 224V283H20Z" fill="var(--pine)" />
        </g>
        <path d="M-60 235L160 0H212L-43 267M23 267L266 0H310L68 267M478 241L660 42V117L532 250" fill="white" opacity=".14" />
        {arches.map((x) => <path key={x} d={'M' + (x+76) + ' 39V262M'+x+' 116h152'} stroke="var(--frame)" strokeWidth="6" />)}
      </g>
      <path d="M0 268H640M0 281H640" stroke="var(--trim)" strokeWidth="8" />
      <path d="M0 263H640" stroke="var(--lit)" strokeWidth="8" />
      <path d="M246 0V83M442 0V73" stroke="var(--frame)" strokeWidth="4" />
      {[246,442].map((x,i) => (
        <g key={x} transform={'translate('+x+' '+(84-i*10)+')'}>
          <circle r="23" cy="12" fill="#ffd36c" opacity=".22" />
          <circle r="13" cy="12" fill="#ffefb0" />
          <path d="M-23 8L-11-6H11L23 8Z" fill="var(--frame)" />
          <rect x="-24" y="6" width="48" height="4" rx="2" fill="#efb54b" />
        </g>
      ))}
      <g fill="#217961">
        <path d="M615 305Q601 264 612 207Q623 158 640 157Q638 211 623 221Z" />
        <path d="M610 281Q540 259 554 218Q604 216 610 281Z" fill="#56bd88" />
        <path d="M603 260Q567 192 594 179Q626 207 603 260Z" fill="#229a73" />
        <path d="M606 282Q618 239 641 231V273Z" fill="#54b97c" />
        <path d="M580 270H640V313H590Z" fill="#f3a75c" />
        <rect x="578" y="268" width="71" height="9" rx="4" fill="#ffcf89" />
      </g>
    </svg>
  )
}

// Simplified play money. Each group represents exactly one item on the cash sheet.
const inks = {
  50: ['#ffbd76', '#a0471d', '#ffe8bd'],
  20: ['#82c0fe', '#235a98', '#d2f3ff'],
  5: ['#98cfc3', '#286051', '#d3f8df'],
}
export function Money({ value, count }) {
  const indexes = Array.from({ length: count }, (_, i) => i)
  if (value === 2) return (
    <svg viewBox="0 0 144 88" aria-hidden="true">
      {indexes.map((i) => (
        <g key={i} style={{'--note': i * 0.045 + 's'}} transform={'translate(' + (30 + i % 3 * 40 + Math.floor(i / 3) * 5) + ' ' + (23 + Math.floor(i / 3) * 39) + ')'}>
          <circle cy="2" r="19" fill="#b17515" />
          <circle r="18.5" fill="#ffda59" stroke="#cc8b1c" />
          <circle r="13" fill="#eff3ed" stroke="#cc8b1c" strokeWidth="1.5" />
          <text y="6" textAnchor="middle" fontSize="17" fontWeight="800" fill="#526479">2</text>
        </g>
      ))}
    </svg>
  )
  const [paper, ink, light] = inks[value]
  return (
    <svg viewBox="0 0 144 88" aria-hidden="true">
      {indexes.map((i) => (
        <g key={i} transform={'translate('+ (24 + (i - (count-1)/2) * 5) + ' ' + (15 + (i - (count-1)/2) * 3.5) + ')'}
          style={{'--note': i * 0.045 + 's'}}>
          <rect y="2" width="96" height="56" rx="5" fill={ink} />
          <rect width="96" height="56" rx="5" fill={paper} stroke={ink} strokeWidth="1.5" />
          {i === count - 1 && <>
            <path d="M4 35Q25 23 34 31T76 41Q85 38 92 32V52H4Z" fill={light} />
            <path d="M18 3V53" stroke={light} strokeWidth="7" />
            <path d="M33 37H56M36 32V23M44 32V23M52 32V23M33 19L44 14L55 19Z"
              fill={ink} stroke={ink} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="5" y="5" width="86" height="46" rx="3" fill="none" stroke={ink} opacity=".55" />
            <circle cx="74" cy="28" r="15" fill={light} />
            <text x="74" y="34" textAnchor="middle" fontSize="19" fontWeight="800" fill={ink}>{value}</text>
          </>}
        </g>
      ))}
    </svg>
  )
}
