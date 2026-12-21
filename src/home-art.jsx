import React from 'react'

// The river and the town stay behind Fino as the banner changes width.
export function Riverside() {
  const houses = [
    [111, 163, 39, 23],
    [150, 157, 31, 20],
    [181, 171, 34, 17],
    [215, 151, 35, 22],
    [249, 157, 42, 26],
    [317, 139, 32, 28],
    [350, 153, 42, 18],
    [392, 158, 30, 18],
    [421, 147, 36, 26],
    [457, 141, 33, 19],
    [490, 153, 43, 18],
    [533, 149, 55, 14],
    [592, 151, 37, 18],
    [633, 151, 33, 20],
    [668, 160, 29, 25],
  ]
  return (
    <svg className="riverside" viewBox="0 0 720 260" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <g id="river-tree">
          <path fill="var(--leaf)" d="M0 0C-31 1-28-29-15-47C-6-61 7-60 15-46C28-25 29 1 0 0Z" />
          <path fill="var(--tree)" d="M0 0C28-2 26-28 13-48Q12-24-11-3Z" />
          <path
            d="M0 9V-29M0-13L-8-21M0-22L7-32"
            stroke="var(--pine)"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </g>
        <path id="river-cloud" d="M0 23Q2 12 13 14Q20 -5 37 4Q51-5 60 11Q70 7 76 16Q89 14 92 23Z" />
        <path id="shine" d="M0-11Q1-1 9 0Q1 1 0 11Q-1 1-9 0Q-1-1 0-11" />
      </defs>
      <g className="sunlight">
        <circle cx="372" cy="111" r="85" fill="#ffffdd" opacity=".24" />
        <circle cx="372" cy="111" r="64" fill="#fffdd5" opacity=".5" />
        <circle cx="372" cy="111" r="46" fill="#ffefab" />
      </g>
      <path className="moonlight" fill="#fff3ba" d="M676 20a24 24 0 1 0 23 36a27 27 0 0 1-23-36" />
      <g className="river-clouds" fill="white" opacity=".86">
        <use href="#river-cloud" transform="translate(95 89) scale(1.09 .8)" />
        <use href="#river-cloud" transform="translate(216 32) scale(.74 .58)" />
        <use href="#river-cloud" transform="translate(620 68) scale(1.24 .86)" />
        <use href="#river-cloud" transform="translate(416 98) scale(.78 .6)" />
      </g>
      <path
        fill="var(--far)"
        d="M0 161Q93 100 175 135T318 129Q406 92 485 128Q563 151 657 103Q692 80 720 93V260H0Z"
      />
      <path
        fill="var(--hill)"
        d="M0 147Q124 183 211 135Q249 116 296 138T433 141Q495 88 556 120T720 130V260H0Z"
      />
      <g fill="var(--roof)">
        <path d="M646 169L651 89V62H654V90L659 169Z M644 92H661L659 100H646Z" />
        <path d="M650 78L652 30L655 78Z" />
      </g>
      {houses.map(([x, y, w, h], i) => (
        <g key={i} transform={'translate(' + x + ' ' + y + ')'}>
          <path
            fill={i % 3 === 0 ? 'var(--cream)' : 'var(--house)'}
            d={`M0 0 L${w / 2} ${-h} L${w} 0 V39 H0Z`}
          />
          <path fill={i % 3 === 0 ? 'var(--tiles)' : 'var(--roof)'} d={`M-3 1L${w / 2} ${-h}L${w + 3} 1Z`} />
          {[7, w - 12].map((g) => (
            <path key={g} fill="var(--glass)" d={`M${g} 7h5v9h-5zM${g} 22h5v8h-5z`} />
          ))}
        </g>
      ))}
      <g transform="translate(291 110)">
        <path fill="var(--cream)" d="M-19 0H19V76H-19Z" />
        <path fill="var(--tiles)" d="M-24 0L-8-17L0-44L8-17L24 0Z" />
        <path fill="var(--roof)" d="M0-44L8-17L24 0H9Z" />
        <circle cy="-44" r="3" fill="#ffb63c" />
        <circle cy="18" r="12" fill="#fffadf" stroke="var(--roof)" strokeWidth="3" />
        <path d="M0 10V18L6 21" fill="none" stroke="#286675" strokeWidth="2.7" strokeLinecap="round" />
        <path fill="var(--glass)" d="M-10 42a4 4 0 1 1 8 0v12h-8ZM2 42a4 4 0 1 1 8 0v12H2Z" />
      </g>
      <rect x="0" y="182" width="720" height="78" fill="var(--water)" />
      <path
        d="M0 184H720M225 193H283M290 193H322M372 192H438M170 220H340M355 220H446M224 227H316M310 238H357"
        stroke="#e0fff8"
        opacity=".65"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        fill="var(--bridge)"
        d="M144 183H512V216H480Q457 168 431 216H416Q391 168 366 216H351Q326 168 301 216H286Q261 168 236 216H221Q196 168 171 216H144Z"
      />
      <path d="M147 178H499" stroke="var(--bridge)" strokeWidth="5" strokeDasharray="3 7" />
      <path d="M140 174H502M140 184H502" stroke="var(--roof)" strokeWidth="3" />
      <path fill="var(--grass)" d="M0 170Q118 152 215 214T430 220Q531 168 720 167V260H0Z" />
      {[
        [37, 205, 1.3],
        [116, 183, 1.14],
        [154, 188, 0.67],
        [190, 196, 0.94],
        [226, 221, 0.67],
        [398, 224, 0.72],
        [434, 220, 1.21],
        [621, 196, 0.84],
        [676, 201, 1.3],
        [721, 221, 1.72],
      ].map(([x, y, s]) => (
        <use key={x} href="#river-tree" transform={`translate(${x} ${y}) scale(${s})`} />
      ))}
      <path fill="var(--leaf)" d="M0 225Q81 194 182 229T405 242Q511 216 720 237V260H0Z" />
      <path
        fill="var(--pine)"
        d="M0 210Q53 180 81 216Q122 198 139 232Q176 214 197 243Q231 237 242 260H0ZM303 260Q332 240 358 250Q371 226 396 234Q424 206 452 223L507 260ZM563 260Q588 229 625 238Q635 204 673 212Q696 178 720 184V260Z"
      />
      <g fill="#ffdf77">
        {[
          [153, 241],
          [241, 228],
          [377, 247],
          [403, 241],
          [658, 236],
          [680, 219],
          [699, 237],
        ].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r={3.5} />
        ))}
      </g>
      <g fill="#fff" className="sky-shine">
        <use href="#shine" x="431" y="132" />
        <use href="#shine" x="625" y="106" />
        <use href="#shine" transform="translate(585 20) scale(.67)" />
        <use href="#shine" transform="translate(188 54) scale(.66)" />
        <use href="#shine" transform="translate(358 122) scale(.56)" />
      </g>
    </svg>
  )
}

export function ScreenArt() {
  return (
    <svg viewBox="0 0 160 110" aria-hidden="true">
      <ellipse cx="80" cy="99" rx="49" ry="6" fill="#7860bc" opacity=".22" />
      <g transform="rotate(-8 80 53)">
        <rect x="26" y="17" width="109" height="79" rx="15" fill="#5440b3" />
        <rect x="26" y="12" width="109" height="79" rx="15" fill="#8d70ed" />
        <rect x="33" y="19" width="95" height="65" rx="10" fill="#5038a2" />
        <path d="M33 66V29Q33 19 43 19H113L60 84H43Q33 84 33 74Z" fill="#654ec1" />
        <rect x="43" y="71" width="75" height="4" rx="2" fill="#a898ee" />
        <rect x="43" y="71" width="27" height="4" rx="2" fill="#f3efff" />
        <circle cx="68" cy="73" r="4" fill="white" />
        <path d="M72 33Q68 31 68 36V57Q68 62 73 60L94 49Q98 46 94 44Z" fill="white" />
      </g>
      <path
        fill="#ffc247"
        d="M130 7Q132 21 145 22Q132 24 130 37Q128 24 115 22Q128 20 130 7M15 68Q17 76 24 77Q16 79 15 86Q14 79 6 77Q14 76 15 68"
      />
    </svg>
  )
}

export function PadArt() {
  return (
    <svg viewBox="0 0 160 110" aria-hidden="true">
      <ellipse cx="80" cy="99" rx="53" ry="6" fill="#c77724" opacity=".18" />
      <g transform="rotate(9 80 55)">
        <path
          d="M81 30Q65 22 75 13T102 12Q118 19 125 6"
          fill="none"
          stroke="#eb8736"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path
          d="M26 50Q31 22 54 24H107Q129 23 134 50L144 84Q144 105 125 101Q117 100 101 81H59Q43 101 35 101Q16 105 16 84Z"
          fill="#d36531"
        />
        <path
          d="M26 43Q31 15 54 18H107Q129 16 134 43L144 76Q144 97 125 94Q117 93 101 74H59Q43 94 35 94Q16 98 16 76Z"
          fill="#ff9952"
        />
        <path d="M80 18H54Q31 15 26 43L16 76Q16 86 21 89L96 18Z" fill="#ffb557" />
        <path
          d="M48 38H59V49H70V60H59V71H48V60H37V49H48Z"
          fill="#633760"
          stroke="#633760"
          strokeLinejoin="round"
          strokeWidth="4"
        />
        <circle cx="103" cy="58" r="9" fill="#8d3751" />
        <circle cx="120" cy="42" r="9" fill="#8d3751" />
        <circle cx="103" cy="55" r="9" fill="#ffffeb" />
        <circle cx="120" cy="39" r="9" fill="#39d8b8" />
      </g>
      <path
        d="M15 13V27M8 20H22M144 28V38M139 33H149"
        stroke="#ffa126"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
    </svg>
  )
}
