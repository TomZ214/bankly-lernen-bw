import React from 'react'
import { Layer } from './layer'
import { RewardSky } from './art'

const river = [720, 260]
const cloud = 'M0 23Q2 12 13 14Q20 -5 37 4Q51-5 60 11Q70 7 76 16Q89 14 92 23Z'
const shine = 'M0-11Q1-1 9 0Q1 1 0 11Q-1 1-9 0Q-1-1 0-11'
// Twice side by side: when the first half has left the picture, the second one is where the first one began.
const Clouds = ({ name, list, box: [y, h] }) => (
  <Layer of={river} name={'clouds ' + name} box={[0, y, 1440, h]}>
    {[0, 720].map((shift) =>
      list.map(([x, at, wide, high]) => (
        <path key={x + shift} d={cloud} transform={`translate(${x + shift} ${at}) scale(${wide} ${high})`} />
      )),
    )}
  </Layer>
)
const Stars = ({ name, list }) => (
  <Layer of={river} name={'stars ' + name} box={[0, 0, 720, 150]}>
    {list.map(([x, y, s]) => (
      <path key={x} d={shine} transform={`translate(${x} ${y}) scale(${s})`} />
    ))}
  </Layer>
)
const Tree = ({ x, y, s }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path fill="var(--leaf)" d="M0 0C-31 1-28-29-15-47C-6-61 7-60 15-46C28-25 29 1 0 0Z" />
    <path fill="var(--tree)" d="M0 0C28-2 26-28 13-48Q12-24-11-3Z" />
    <path
      d="M0 9V-29M0-13L-8-21M0-22L7-32"
      stroke="var(--pine)"
      strokeWidth="3"
      strokeLinecap="round"
      fill="none"
    />
  </g>
)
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
// The clock tower tells the real time.
function Hands() {
  const now = new Date()
  const minutes = now.getHours() * 60 + now.getMinutes()
  return (
    <g fill="none" stroke="#286675" strokeWidth="2.7" strokeLinecap="round">
      <path d="M0 0V-5.5" transform={`translate(0 18) rotate(${minutes / 2})`} />
      <path d="M0 0V-8" strokeWidth="2" transform={`translate(0 18) rotate(${minutes * 6})`} />
    </g>
  )
}

// The river and the town stay behind Fino as the banner changes width. What is far away moves more than what is near, as
// if somebody walked slowly around Fino.
export function Riverside({ scene }) {
  return (
    <div className="riverside" aria-hidden="true">
      {scene && <RewardSky scene={scene} />}
      <div className="depth far">
        <Layer of={river} name="sunlight" box={[272, 11, 200, 200]}>
          <circle cx="372" cy="111" r="85" fill="#ffffdd" opacity=".24" />
          <circle cx="372" cy="111" r="64" fill="#fffdd5" opacity=".5" />
          <circle cx="372" cy="111" r="46" fill="#ffefab" />
        </Layer>
        <Layer of={river} name="moonlight glow" box={[637, 4, 88, 88]}>
          <radialGradient id="moon-glow">
            <stop offset=".3" stopColor="#fff3ba" stopOpacity=".38" />
            <stop offset=".65" stopColor="#fff3ba" stopOpacity=".1" />
            <stop offset="1" stopColor="#fff3ba" stopOpacity="0" />
          </radialGradient>
          <circle cx="681" cy="48" r="44" fill="url(#moon-glow)" />
        </Layer>
        <Layer of={river} name="moonlight" box={[650, 15, 60, 60]}>
          <path fill="#fff3ba" d="M676 20a24 24 0 1 0 23 36a27 27 0 0 1-23-36" />
        </Layer>
        <Stars name="one" list={[[431, 132, 1], [585, 20, 0.67], [262, 28, 0.42], [505, 66, 0.4], [336, 62, 0.36]]} />
        <Stars name="two" list={[[625, 106, 1], [188, 54, 0.66], [470, 24, 0.5], [398, 40, 0.34], [548, 96, 0.36]]} />
        <Stars name="three" list={[[358, 122, 0.56], [300, 88, 0.36], [442, 82, 0.42], [528, 34, 0.38], [650, 96, 0.34]]} />
        <Layer of={river} name="comet" box={[430, 12, 74, 34]}>
          <path fill="#fff" d="M430 43.5L432 46L504 12Z" opacity=".7" />
          <circle cx="432.5" cy="44" r="2" fill="#fff" />
        </Layer>
      </div>
      <Clouds name="slow" box={[20, 90]} list={[[216, 32, 0.74, 0.58], [416, 92, 0.78, 0.6], [560, 40, 0.6, 0.46], [20, 60, 0.7, 0.54]]} />
      <div className="depth far">
        <Layer of={river} box={[-20, 24, 760, 236]}>
          <path fill="var(--far)" d="M-20 160L0 161Q93 100 175 135T318 129Q406 92 485 128Q563 151 657 103Q692 80 720 93L740 99V260H-20Z" />
        </Layer>
      </div>
      <Clouds name="fast" box={[60, 80]} list={[[95, 89, 1.09, 0.8], [350, 74, 0.9, 0.62], [600, 78, 1.24, 0.86]]} />
      <Layer of={river} name="birds" box={[0, 0, 60, 34]}>
        {[[14, 12, 1], [34, 22, 0.75], [44, 8, 0.65]].map(([x, y, s]) => (
          <path key={x} d="M-9-4Q-4-6 0 0Q4-6 9-4" transform={`translate(${x} ${y}) scale(${s})`} fill="none" stroke="var(--roof)" strokeWidth="2.2" strokeLinecap="round" />
        ))}
      </Layer>
      <div className="depth town">
        <Layer of={river} box={[-20, 24, 760, 236]}>
          <path fill="var(--hill)" d="M-20 146L0 147Q124 183 211 135Q249 116 296 138T433 141Q495 88 556 120T720 130L740 132V260H-20Z" />
          <g fill="var(--roof)">
            <path d="M646 169L651 89V62H654V90L659 169Z M644 92H661L659 100H646Z" />
            <path d="M650 78L652 30L655 78Z" />
          </g>
          {houses.map(([x, y, w, h], i) => (
            <g key={i} transform={'translate(' + x + ' ' + y + ')'}>
              {i % 4 === 1 && <path fill="var(--roof)" d={`M${w * 0.68} ${-h * 0.95}h6v${h * 0.7}h-6z`} />}
              <path fill={i % 3 === 0 ? 'var(--cream)' : 'var(--house)'} d={`M0 0 L${w / 2} ${-h} L${w} 0 V39 H0Z`} />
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
            <Hands />
            <path fill="var(--glass)" d="M-10 42a4 4 0 1 1 8 0v12h-8ZM2 42a4 4 0 1 1 8 0v12H2Z" />
          </g>
        </Layer>
        {[[324, 146, 0], [440, 154, 1], [375, 160, 0], [269, 164, 1], [497, 160, 0]].map(([x, y, dark], i) => (
          <Layer key={x} of={river} name="lamp" box={[x, y, 5, 9]} style={{ '--late': i * -3.7 + 's' }}>
            <path d={`M${x} ${y}h5v9h-5z`} fill={dark ? 'var(--house)' : 'var(--roof)'} />
          </Layer>
        ))}
        {[[375, 139], [523, 137]].map(([x, y], n) => (
          <React.Fragment key={x}>
            {[0, 1, 2].map((i) => (
              <Layer key={i} of={river} name="smoke" box={[x - 7, y - 14, 14, 14]} style={{ '--late': i * -2.2 - n + 's' }}>
                <circle cx={x} cy={y - 7} r="5.5" fill="#fff" />
              </Layer>
            ))}
          </React.Fragment>
        ))}
        <Layer of={river} box={[-20, 172, 760, 88]}>
          <rect x="-20" y="182" width="760" height="78" fill="var(--water)" />
          <path
            fill="var(--bridge)"
            d="M144 183H512V216H480Q457 168 431 216H416Q391 168 366 216H351Q326 168 301 216H286Q261 168 236 216H221Q196 168 171 216H144Z"
          />
          <path d="M147 178H499" stroke="var(--bridge)" strokeWidth="5" strokeDasharray="3 7" />
          <path d="M140 174H502M140 184H502" stroke="var(--roof)" strokeWidth="3" />
        </Layer>
        <Layer of={river} name="glitter" box={[160, 188, 300, 54]}>
          <path d="M225 193H283M372 192H438M170 220H340M310 238H357" />
        </Layer>
        <Layer of={river} name="glitter back" box={[160, 188, 300, 54]}>
          <path d="M290 193H322M355 220H446M224 227H316M330 206H352M250 206H266" />
        </Layer>
        <Layer of={river} name="boat" box={[230, 194, 34, 34]}>
          <path fill="#fff" d="M247 196V217H234Q243 208 247 196Z" />
          <path fill="var(--tiles)" d="M250 199Q259 208 260 217H250Z" />
          <path fill="var(--roof)" d="M231 219H263Q260 227 253 227H241Q234 227 231 219Z" />
        </Layer>
      </div>
      <div className="depth shore">
        <Layer of={river} box={[-20, 140, 760, 120]}>
          <path fill="var(--grass)" d="M-20 171L0 170Q118 152 215 214T430 220Q531 168 720 167H740V260H-20Z" />
          {[[37, 205, 1.3], [116, 183, 1.14], [154, 188, 0.67], [190, 196, 0.94]].map(([x, y, s]) => (
            <Tree key={x} {...{ x, y, s }} />
          ))}
        </Layer>
        {[[226, 221, 0.67], [398, 224, 0.72], [434, 220, 1.21], [621, 196, 0.84], [676, 201, 1.3], [721, 221, 1.72]].map(([x, y, s], i) => (
          <Layer
            key={x}
            of={river}
            name="tree"
            box={[x - 28 * s, y - 60 * s, 56 * s, 70 * s]}
            style={{ '--late': i * -1.3 + 's' }}
          >
            <Tree {...{ x, y, s }} />
          </Layer>
        ))}
      </div>
      <div className="depth near">
        <Layer of={river} box={[-20, 176, 760, 84]}>
          <path fill="var(--leaf)" d="M-20 229L0 225Q81 194 182 229T405 242Q511 216 720 237L740 239V260H-20Z" />
          <path
            fill="var(--pine)"
            d="M-20 214L0 210Q53 180 81 216Q122 198 139 232Q176 214 197 243Q231 237 242 260H-20ZM303 260Q332 240 358 250Q371 226 396 234Q424 206 452 223L507 260ZM563 260Q588 229 625 238Q635 204 673 212Q696 178 720 184L740 188V260Z"
          />
          <g fill="#ffdf77">
            {[[153, 241], [241, 228], [377, 247], [403, 241], [658, 236], [680, 219], [699, 237]].map(([x, y]) => (
              <circle key={x} cx={x} cy={y} r="3.5" />
            ))}
          </g>
        </Layer>
      </div>
      {[[34, 78, 0], [41, 88, 1], [48, 72, 2], [54, 84, 3], [60, 66, 4], [90, 70, 5], [95, 82, 6]].map(([x, y, i]) => (
        <i key={x} className="firefly" style={{ left: x + '%', top: y + '%', '--late': i * -2.3 + 's' }} />
      ))}
    </div>
  )
}

// The same little branch belongs on the riverbank, the lesson card and the path.
export function BranchArt({ className }) {
  return (
    <svg viewBox="0 0 160 110" className={className} aria-hidden="true">
      <ellipse cx="80" cy="99" rx="70" ry="6" fill="#00785c" opacity=".14" />
      <path d="M37 95Q25 89 30 68Q22 45 14 67Q0 90 23 95ZM121 94Q110 75 126 67T144 87Q151 92 141 95Z" fill="#43bd8d" />
      <path d="M20 94V75M138 93L135 75" stroke="#146b5d" strokeWidth="3" strokeLinecap="round" />
      <path d="M31 34H129V91H31Z" fill="#2b7980" />
      <path d="M39 43H121V91H39Z" fill="#50b9bc" />
      <path d="M39 43H121L50 90H39Z" fill="#9be0d9" />
      <path d="M67 89V66a13 13 0 0 1 26 0v23" stroke="#f8d7a2" strokeWidth="4" fill="#126169" />
      <path d="M80 61V86" stroke="#69c8c0" strokeWidth="2" />
      <g fill="#f3ce91">
        {[34, 57, 91, 114].map((x) => (
          <g key={x} transform={'translate(' + x + ' 0)'}>
            <path d="M1 43H12V84H1Z" />
            <path d="M1 48H8V84H1Z" fill="#fff1d2" />
            <rect x="-2" y="81" width="17" height="6" rx="2" fill="#ffeac1" />
            <path d="M-2 42H15V48H-2Z" />
          </g>
        ))}
      </g>
      <rect x="26" y="35" width="108" height="9" rx="3" fill="#ffefc9" />
      <path d="M25 35L76 9Q80 7 84 9L135 35Z" fill="#087e6b" stroke="#075257" strokeWidth="6" strokeLinejoin="round" />
      <path d="M25 32L76 7Q80 5 84 7L135 32Z" fill="#0ab593" stroke="#0ab593" strokeWidth="5" strokeLinejoin="round" />
      <path d="M24 32L78 6" stroke="#7ee8be" strokeWidth="3" strokeLinecap="round" />
      <circle cx="80" cy="24" r="8" fill="#087d67" />
      <circle cx="80" cy="23" r="7" fill="#ffbd39" />
      <circle cx="80" cy="23" r="4" fill="#ffec94" />
      <rect x="27" y="86" width="106" height="9" rx="3" fill="#e1ae6d" />
      <rect x="22" y="92" width="116" height="8" rx="4" fill="#157368" />
      <rect x="22" y="90" width="116" height="6" rx="3" fill="#38b89d" />
      <path d="M21 21Q22 31 31 32Q22 33 21 43Q19 33 11 32Q19 31 21 21M132 7Q133 14 139 15Q133 16 132 23Q131 16 125 15Q131 14 132 7" fill="#f3b63d" />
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
