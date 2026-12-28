import React from 'react'
import { Layer } from './layer'

export function Flame({ size = 25 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 34" aria-hidden="true">
      <path
        fill="#ff772a"
        d="M13 1C13-1 24 6 24 16Q27 14 27 11C35 24 26 33 16 33S-2 23 7 11Q8 15 10 15C8 10 15 7 13 1"
      />
      <path fill="#ffca37" d="M17 14C17 19 9 21 10 26A6 6 0 0 0 23 25Q23 19 17 14" />
    </svg>
  )
}
export function Bolt({ size = 25 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 34" aria-hidden="true">
      <path
        fill="#ffbe13"
        stroke="#ffb109"
        strokeWidth="1.5"
        d="M14 2Q14 1 17 1H25Q27 1 26 3L19 14H27Q29 14 27 16L11 32Q8 34 9 30L13 20H5Q3 20 4 18Z"
      />
      <path fill="#ffda38" d="M14 2H25L15 15H8Z" />
    </svg>
  )
}
export function Avatar() {
  return (
    <svg className="avatar" viewBox="0 0 44 44" aria-hidden="true">
      <circle cx="22" cy="22" r="22" fill="#c6e8ff" />
      <path d="M7 44Q9 33 22 33T37 44" fill="#2589c2" />
      <path d="M18 29H26V36Q22 40 18 36Z" fill="#DF8458" />
      <path d="M11 21C6 18 7 28 12 27Q14 34 22 34T32 27C37 27 38 18 33 21V13H11Z" fill="#ffb780" />
      <path d="M11 24Q4 14 12 11C16 1 37 6 35 14Q35 20 32 23L30 15Q22 19 14 15Z" fill="#50312d" />
      <g fill="#382834">
        <circle cx="16.5" cy="23" r="1.4" />
        <circle cx="27.5" cy="23" r="1.4" />
      </g>
      <path d="M19 28Q22 31 25 28" stroke="#843e30" strokeWidth="1.5" fill="none" strokeLinecap="round" />
    </svg>
  )
}
const hills = [410, 190]
// Where no writing can be: beside Fino, and to his left only in wide banners.
const coins = [
  [393, 34, 6.5, ''],
  [287, 27, 7.5, ' coin-top'],
  [150, 49, 9, ' coin-side'],
  [106, 28, 6.5, ' coin-side'],
  [387, 98, 7.5, ' coin-side'],
]
// The default sky follows local time. An equipped sky is an explicit choice.
export function bannerSky(scene, hour = new Date().getHours()) {
  if (scene) return scene.style
  if (hour < 5 || hour >= 21) return 'night'
  if (hour < 9) return 'morning'
  if (hour < 17) return 'day'
  return 'evening'
}

// The same sky in the reward card, in its preview and over the two landscapes.
export function RewardSky({ scene, thumbnail = false }) {
  const id = React.useId()
  const day = scene.style === 'day'
  return (
    <svg
      className={'reward-sky ' + scene.style}
      aria-hidden="true"
      viewBox={thumbnail ? '36 0 132 132' : '0 0 280 128'}
      preserveAspectRatio="xMidYMin meet"
    >
      {day ? (
        [
          [103, 39, 1],
          [60, 54, 0.52],
          [187, 26, 0.6],
        ].map(([x, y, s]) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
            <path d="M-9 22L-5 38H5L9 22" fill="none" stroke="#764221" strokeWidth="2" />
            <path d="M-6 34L-5 42H5L6 34Z" fill="#c07931" />
            <path d="M-8 26C-60-45 60-45 8 26Z" fill="#ffb639" />
            <path d="M-6 26C-42-42 42-42 6 26Z" fill={scene.color} />
            <path d="M-2 26C-17-41 17-41 2 26Z" fill="#fff2b0" />
            <path
              d="M-14-12Q-10-19-3-19"
              fill="none"
              stroke="#fff"
              opacity=".65"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <path d="M-8 27H8" stroke="#964c1b" strokeWidth="3" strokeLinecap="round" />
          </g>
        ))
      ) : (
        <>
          <defs>
            <linearGradient id={id} x1="0" x2=".18" y1="0" y2="1">
              <stop stopColor="#0de0e0" stopOpacity="0" />
              <stop offset=".6" stopColor="#4ddcce" stopOpacity=".4" />
              <stop offset="1" stopColor="#a1ffd7" />
            </linearGradient>
          </defs>
          <path d="M-20 62Q20 5 88 15T197 -14L260 5Q175 63 81 42T-20 83Z" fill={'url(#' + id + ')'} />
          <path
            d="M-6 64Q61 17 95 39T255 0L260 22Q146 86 83 55T-6 82Z"
            fill={'url(#' + id + ')'}
            opacity=".65"
          />
          {[
            [31, 23, 1],
            [56, 36, 0.4],
            [81, 8, 0.45],
            [113, 23, 0.68],
            [147, 54, 1],
            [170, 12, 0.54],
            [202, 60, 0.75],
            [223, 33, 0.52],
            [81, 67, 0.85],
          ].map(([x, y, s]) => (
            <path
              key={x + ':' + y}
              d="M0-7Q1-1 6 0Q1 1 0 7Q-1 1-6 0Q-1-1 0-7"
              transform={`translate(${x} ${y}) scale(${s})`}
              fill="#fffadc"
            />
          ))}
          <path d="M139 8a13 13 0 1 0 14 17q-18 2-14-17" fill="#ffefae" />
        </>
      )}
      {thumbnail && (
        <>
          <path d="M26 112L71 73L114 101L152 65L176 92V136H25Z" fill={scene.color} opacity=".82" />
          <path d="M33 105L75 94L127 110L177 83V136H33Z" fill={day ? '#287b74' : '#0e2450'} />
          <path
            d="M71 121V93H85V121M89 123V87H111V123M132 123V98H148V123"
            fill={day ? '#fff5cd' : '#3b5490'}
          />
          <path
            d="M68 93L78 78L88 93ZM86 87L100 77L114 87ZM128 98L140 88L151 98Z"
            fill={day ? '#eb8054' : '#233868'}
          />
          <path
            d="M75 100H81M75 108H81M94 95H98M103 95H107M94 103H98M103 103H107M136 104H144M136 112H144"
            stroke={day ? '#3e746f' : '#ffe587'}
            strokeWidth="4"
          />
          <path d="M34 119H170V134H34Z" fill={day ? '#77daeb' : '#386ca6'} />
          <path d="M54 124H115M105 128H159" stroke="#fff7c8" strokeWidth="2" opacity=".7" />
        </>
      )}
    </svg>
  )
}

// Far things move more than near ones, as if somebody walked slowly around Fino.
export function Scenery({ scene }) {
  return (
    <div className="scene" aria-hidden="true">
      {scene && <RewardSky scene={scene} />}
      <div className="scene-cover">
        <div className="scene-land">
          <Layer of={hills} name="clouds slow" box={[0, 10, 820, 62]}>
            {[0, 410].map((x) => (
              <path
                key={x}
                transform={`translate(${x} 0)`}
                fill="#fff"
                opacity=".8"
                d="M43 69q2-9 13-9c2-20 35-20 36-2q14-1 17 11M317 53q3-10 15-10c6-26 40-20 42-1q14-2 16 11"
              />
            ))}
          </Layer>
          <div className="depth far tint">
            <Layer of={hills} box={[-10, 18, 430, 172]}>
              <g fill="#91dfc6" opacity=".53">
                <path d="M-10 190V164H20V135H39V147H48V95H74V129H97V80H125V155H175V190M265 190V127H302V98H325V124H345V71H372V108H399V88H420V190" />
                <path d="M79 151V91L75 86V82L79 81L81 23L83 81L87 82V86L83 91V151" />
                <path d="M160 190Q205 131 262 146T340 190Z" />
              </g>
              <g stroke="#c5f6e5" strokeWidth="5" strokeDasharray="5 6" opacity=".75">
                <path d="M56 103v31m10-31v31m39-46v55m11-55v55M353 79v57m11-57v57m16-21v24m10-24v24M311 106v18m7-18v18" />
              </g>
            </Layer>
          </div>
          <div className="depth shore tint">
            <Layer of={hills} box={[-10, 108, 430, 82]}>
              <path
                fill="#5ed5a5"
                opacity=".65"
                d="M12 190Q16 176 38 179Q38 161 55 163Q64 137 84 150Q87 131 107 136L139 190M176 190Q174 170 189 169Q191 153 205 158Q214 143 227 156Q242 151 244 168Q258 168 259 190ZM287 190L309 150Q326 129 347 157Q364 119 390 141Q393 124 420 126V190"
              />
              <path fill="#97e2bc" d="M-10 199L0 190Q53 139 117 151T222 172Q350 140 410 152L420 153V190Z" />
            </Layer>
          </div>
        </div>
        <Layer of={hills} name="beacon" box={[74, 15, 14, 14]}>
          <circle cx="81" cy="22" r="7" fill="#ff6d5e" opacity=".3" />
          <circle cx="81" cy="22" r="2.6" fill="#ff6d5e" />
        </Layer>
        <Layer of={hills} name="stars one" box={[120, 28, 290, 90]}>
          <path fill="white" d="M137 35q2 9 9 10-7 1-9 10-1-8-9-10 8-2 9-10M382 60q1 7 7 8-6 2-7 8-1-6-7-8 6-1 7-8" />
        </Layer>
        <Layer of={hills} name="stars two" box={[120, 10, 290, 100]}>
          <path fill="white" d="M336 81q3 13 12 14-10 2-12 14-2-12-12-14 10-2 12-14M322 12q1 6 6 7-5 1-6 7-1-6-6-7 5-1 6-7" />
        </Layer>
        {coins.map(([x, y, r, place], i) => (
          <div key={x} className={'coin' + place} style={{ left: ((x - r) / 410) * 100 + '%', top: ((y - r) / 190) * 100 + '%', width: (r / 205) * 100 + '%', '--late': i * -2.7 + 's' }}>
            <svg viewBox="0 0 40 40">
              <circle cx="20" cy="20" r="19" fill="#e79a12" />
              <circle cx="20" cy="18.5" r="17.5" fill="#ffc93c" />
              <circle cx="20" cy="18.5" r="13" fill="#ffda6b" />
              <path d="M26 12.5A8 8 0 1 0 26 24.5M10.5 16.5H20.5M10.5 20.5H20.5" fill="none" stroke="#c07a08" strokeWidth="3" strokeLinecap="round" />
              <path d="M9 13Q12 7 18 6" fill="none" stroke="#fff6d0" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
          </div>
        ))}
      </div>
    </div>
  )
}
export function Target() {
  return (
    <svg className="bullseye" viewBox="0 0 96 85" aria-hidden="true">
      <ellipse cx="43" cy="78" rx="31" ry="4" fill="#ebedf2" />
      <g transform="rotate(-13 42 45)">
        <ellipse cx="35" cy="45" rx="31" ry="33" fill="#e24f42" />
        {[32, 25, 18, 11, 5].map((r, i) => (
          <ellipse key={r} cx="41" cy="45" rx={r * 0.95} ry={r} fill={i % 2 ? '#fff9ee' : '#ff7162'} />
        ))}
      </g>
      <path stroke="#37516b" strokeWidth="5" strokeLinecap="round" d="M41 45L78 15" />
      <path fill="#0ab79a" d="M63 25L65 13L82 1L80 13L93 15L76 28Z" />
      <path fill="#008672" d="M63 25L80 13L93 15L76 28Z" />
    </svg>
  )
}
export function Weights() {
  return (
    <svg className="weights" viewBox="0 0 120 108" aria-hidden="true">
      <ellipse cx="58" cy="91" rx="38" ry="5" fill="#dfd5ff" />
      <g transform="rotate(-32 60 53)">
        <rect x="3" y="46" width="112" height="14" rx="6" fill="#6e53c8" />
        <rect x="3" y="46" width="112" height="8" rx="4" fill="#a898ff" />
        {[10, 26, 74, 90].map((x, i) => (
          <g key={x}>
            <rect x={x} y={i % 3 ? 21 : 30} width="19" height={i % 3 ? 64 : 46} rx="7" fill="#6144cb" />
            <rect
              x={x}
              y={i % 3 ? 21 : 30}
              width="16"
              height={i % 3 ? 59 : 41}
              rx="7"
              fill={i % 3 ? '#8868f7' : '#9d82ff'}
            />
            <rect x={x + 3} y={i % 3 ? 26 : 35} width="10" height="6" rx="3" fill="#bbabff" />
          </g>
        ))}
      </g>
      <path
        fill="#a68bff"
        d="M20 6Q21 17 30 18Q21 19 20 30Q19 19 10 18Q19 17 20 6M105 64Q106 72 114 73Q106 74 105 82Q104 74 96 73Q104 72 105 64"
      />
    </svg>
  )
}
export function Coins() {
  return (
    <svg className="coins" viewBox="0 0 162 106" aria-hidden="true">
      <ellipse cx="79" cy="94" rx="75" ry="7" fill="#d9f6e7" />
      <path
        fill="#89dcab"
        d="M30 90Q4 90 8 73Q21 69 26 79Q20 51 35 54T39 88M112 87Q126 46 145 54Q155 61 133 77Q153 66 158 76Q159 88 122 90"
      />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <g key={i} transform={'translate(59 ' + (78 - i * 10) + ')'}>
          <rect x="-29" width="58" height="15" rx="6" fill="#f3a219" />
          <path stroke="#ffdc54" strokeWidth="8" d="M-19 4v9M-10 4v9" />
          <ellipse rx="29" ry="7" fill="#ffde4a" />
          <ellipse rx="23" ry="5" fill="#ffbd1a" />
        </g>
      ))}
      <g transform="rotate(13 103 65)">
        <circle cx="100" cy="65" r="30" fill="#ed9811" />
        <circle cx="104" cy="64" r="30" fill="#ffdf4a" />
        <circle cx="104" cy="64" r="24" fill="#ffb917" />
        <text x="93" y="77" fill="#fff3a7" fontSize="36" fontWeight="1000">
          €
        </text>
      </g>
      <path
        fill="#ffcb23"
        d="M113 1Q114 12 123 13Q114 14 113 25Q112 14 103 13Q112 12 113 1M14 35Q15 42 22 43Q15 44 14 51Q13 44 6 43Q13 42 14 35"
      />
    </svg>
  )
}
