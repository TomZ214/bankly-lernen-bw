import React from 'react'
import { LiveFino } from './fino-live'

// Small objects from the bank, one for each subject. Only the detail marked
// "detail" moves when the learner opens a field.
function Coin({ x, y, r = 13 }) {
  return (
    <g transform={'translate(' + x + ' ' + y + ') scale(' + r / 14 + ')'}>
      <circle cy="2.5" r="14" fill="#ca670c" />
      <circle r="14" fill="#ffb531" />
      <circle r="11.6" fill="#ffda54" stroke="#fff094" strokeWidth="1.7" />
      <path d="M4-5.7C-4-10-8 7 0 7Q2 7 4 5.5M-6-2H2M-6 2H1" stroke="#c67515" strokeWidth="2.6" fill="none" strokeLinecap="round" />
    </g>
  )
}

function Book({ top, edge }) {
  return (
    <>
      <path d="M17 48H71V70H17Q6 70 6 59Q6 48 17 48" fill={edge} />
      <path d="M20 50H68Q63 59 68 66H20Q12 65 12 58Q12 51 20 50" fill="#fff5d5" />
      <path d="M24 60H66" stroke="#e9c597" strokeWidth="2.6" />
      <path d="M8 52L23 38Q25 36 30 36H72Q76 36 75 40L71 53H16Q11 53 8 56" fill={top} />
      <path d="M43 53H55V69L49 65L43 69" fill="#fb674f" />
    </>
  )
}

function Globe() {
  return (
    <>
      <circle cx="37" cy="42" r="29" fill="#1973c8" />
      <circle cx="35" cy="39" r="27" fill="#51beff" />
      <path fill="#50e8bb" d="M11 30Q17 16 32 13L38 20L33 27L27 25L24 33L17 32L18 39L25 44L25 50L19 47L12 39ZM40 26L45 22L51 25L58 23L62 32L51 33L54 37L47 41L44 36L36 35L33 31ZM30 42L38 39L50 44L47 52L40 53L38 61L32 62L29 54L24 50Z" />
      <path d="M12 27Q19 14 35 13" fill="none" stroke="#8aeaff" strokeWidth="3" strokeLinecap="round" />
    </>
  )
}

function Sheet() {
  return (
    <>
      <path d="M15 12H49L62 25V68Q62 73 57 73H15Q10 73 10 68V17Q10 12 15 12" fill="#6990b7" />
      <path d="M15 8H48L62 22V64Q62 69 57 69H15Q10 69 10 64V13Q10 8 15 8" fill="#e1f3ff" />
      <path d="M10 44V13Q10 8 15 8H48L62 22V31Q40 44 10 44" fill="#fff" />
      <path d="M48 8V18Q48 22 52 22H62" fill="#9dd4fa" />
      <path d="M20 22H36M20 32H49M20 41H42" stroke="#6b9dc7" strokeWidth="4" strokeLinecap="round" />
    </>
  )
}

const objects = {
  1: (
    <>
      <Book top="#b19afb" edge="#6b4abc" />
      <g className="detail balance">
        <path d="M21 19L10 38H32ZM59 12L49 31H70Z" fill="none" stroke="#fcc456" strokeWidth="3.3" strokeLinejoin="round" />
        <path d="M7 36H35C34 51 8 51 7 36M45 29H73C72 44 46 44 45 29" fill="#f3a528" />
        <path d="M8 37H34M46 30H72M14 20L66 11" stroke="#ffdb67" strokeWidth="4.3" strokeLinecap="round" />
      </g>
      <path d="M38 13H43L45 43H36Z" fill="#ffba34" />
      <path d="M31 44H50" stroke="#ffdc65" strokeWidth="6" strokeLinecap="round" />
      <circle cx="40" cy="15" r="6.8" fill="#fff0a0" /><circle cx="40" cy="15" r="3" fill="#da8617" />
    </>
  ),
  2: (
    <>
      <g transform="rotate(10 40 33)">
        <rect x="14" y="13" width="57" height="38" rx="7" fill="#1775bd" />
        <rect x="14" y="10" width="57" height="37" rx="7" fill="#68c7ff" />
        <path d="M14 23H71" stroke="#144d82" strokeWidth="7" />
      </g>
      <g transform="rotate(-10 33 46)">
        <rect x="5" y="26" width="59" height="39" rx="7" fill="#007865" />
        <rect x="5" y="23" width="59" height="38" rx="7" fill="#0cd1a8" />
        <path d="M5 30Q5 23 12 23H52Q40 39 5 46" fill="#65edc6" />
        <rect x="13" y="32" width="13" height="10" rx="2.5" fill="#ffe18b" />
        <path d="M14 52H25M31 52H39M49 32Q53 36 49 40M54 29Q61 36 54 43" fill="none" stroke="#f1fff6" strokeWidth="3.2" strokeLinecap="round" />
      </g>
      <g className="detail euro-turn"><Coin x={58} y={55} r={16} /></g>
    </>
  ),
  3: (
    <>
      <Globe />
      <path d="M8 62Q23 77 63 21" fill="none" stroke="#faffff" strokeWidth="3.3" strokeDasharray="4 5" />
      <g className="detail plane" strokeLinejoin="round">
        <path d="M31 19L75 6L63 47L50 32L42 39L41 26Z" fill="#f57b32" />
        <path d="M31 19L75 6L45 26ZM46 29L75 6L63 44Z" fill="#fff6dc" />
        <path d="M45 26L75 6L46 29L42 39Z" fill="#ffd47a" />
      </g>
    </>
  ),
  4: (
    <>
      <g className="detail deposit"><Coin x={45} y={17} r={13} /></g>
      <path d="M60 42C78 46 79 25 70 30Q65 34 74 40" fill="none" stroke="#fa86ac" strokeWidth="3.8" strokeLinecap="round" />
      <path d="M19 54L31 57V67Q31 72 26 72H23Q19 72 19 67ZM49 54L61 51V67Q61 72 56 72H53Q49 72 49 67Z" fill="#e35a8c" />
      <ellipse cx="39" cy="45" rx="30" ry="22" fill="#ef6593" />
      <ellipse cx="37.5" cy="42" rx="28.5" ry="20.5" fill="#ff98b3" />
      <path d="M15 31L11 19Q11 16 14 17L31 24" fill="#ff98b3" />
      <path d="M20 29L16 22L25 25" fill="#ed5d81" />
      <path d="M36 28Q45 26 51 30" stroke="#a63563" strokeWidth="4" strokeLinecap="round" fill="none" />
      <ellipse cx="14" cy="47" rx="11" ry="9" fill="#ffbace" />
      <circle cx="10" cy="47" r="2" fill="#b13d68" /><circle cx="17" cy="47" r="2" fill="#b13d68" />
      <circle cx="27" cy="37" r="3.4" fill="#472737" />
      <ellipse cx="35" cy="46" rx="5.8" ry="3" fill="#fe7196" />
    </>
  ),
  5: (
    <>
      <g transform="rotate(-7 40 40)">
        <Sheet />
        <path d="M18 57Q31 42 25 56T36 53" fill="none" stroke="#325eaf" strokeWidth="3.2" strokeLinecap="round" />
      </g>
      <g className="detail signature">
        <path d="M66 14Q70 8 75 13L78 15L54 59L40 69L42 52Z" fill="#df790e" />
        <path d="M74 14L51 57L39 66L41 52L62 13Q66 9 70 12Z" fill="#ffbc30" />
        <path d="M41 52L51 57L39 66Z" fill="#ffeaba" /><path d="M40 59L45 62L39 66Z" fill="#212f5c" />
        <path d="M58 21L71 28" stroke="#3567ba" strokeWidth="6" />
      </g>
    </>
  ),
  6: (
    <>
      <path d="M13 30H67V66H13Z" fill="#f6bc6c" />
      <path d="M20 31H60V56H20Z" fill="#29537f" />
      <path d="M10 69H70M10 55H70" stroke="#e68534" strokeWidth="7" strokeLinecap="round" />
      <path d="M11 56H69V66H11Z" fill="#ffda7c" />
      <path d="M18 46C18 40 30 40 30 46V53H18ZM49 45C52 39 62 44 61 47V53H49Z" fill="#73d775" />
      <path d="M32 46Q39 39 46 46V53H32Z" fill="#ff8661" />
      <g className="detail">
        <path d="M15 10H65L75 29H5Z" fill="#fff5d6" />
        <path d="M15 10H25L19 29H5ZM35 10H45L47 29H33ZM55 10H65L75 29H61Z" fill="#ff7060" />
        <path d="M5 29H19V32A7 7 0 0 1 5 32ZM33 29H47V32A7 7 0 0 1 33 32ZM61 29H75V32A7 7 0 0 1 61 32" fill="#d94b47" />
        <path d="M19 29H33V32A7 7 0 0 1 19 32ZM47 29H61V32A7 7 0 0 1 47 32" fill="#ffdfae" />
      </g>
    </>
  ),
  7: (
    <>
      <g transform="rotate(-7 40 40)">
        <rect x="10" y="10" width="56" height="62" rx="8" fill="#28736c" />
        <rect x="10" y="7" width="56" height="61" rx="7" fill="#35c2ac" />
        <rect x="17" y="12" width="43" height="50" rx="4" fill="#fffbed" />
        <path d="M23 23H54M23 32H54M23 41H54M23 50H54" stroke="#90c6db" strokeWidth="2.6" />
        <path d="M37 18V55" stroke="#ec8076" strokeWidth="2.8" />
        <path d="M7 20H18M7 30H18M7 40H18M7 50H18" stroke="#ffbf52" strokeWidth="4.3" strokeLinecap="round" />
      </g>
      <g className="detail euro-turn"><Coin x={58} y={55} r={16} /></g>
    </>
  ),
  8: (
    <>
      {[21, 33, 48].map((h,i) => (
        <g key={h} transform={'translate(' + (9+i*22) + ' ' + (70-h) + ')'}>
          <rect y="3" width="17" height={h} rx="4" fill="#1e7194" />
          <rect width="17" height={h} rx="4" fill={['#629fff','#39cced','#30dda4'][i]} />
          <rect x="2" y="1" width="13" height="4" rx="2" fill="#fff" opacity=".38" />
        </g>
      ))}
      <g className="detail" strokeLinecap="round" fill="none" stroke="#ffc445" strokeLinejoin="round" strokeWidth="6.8">
        <path d="M8 37L24 22L37 27L62 8M48 8H62V21" />
        <path d="M8 34L24 19L37 24L61 6M48 6H62" stroke="#ffed96" strokeWidth="2.5" />
      </g>
    </>
  ),
  9: (
    <>
      <path d="M56 11H64V40H56Z" fill="#c75a4c" />
      <path d="M12 32L38 10L64 32V66H12Z" fill="#ffda91" />
      <path d="M12 40L38 17L64 40V48L38 26L12 48Z" fill="#edb371" />
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M7 40L38 12L69 40" stroke="#c8463e" strokeWidth="10" />
        <path d="M7 36L38 9L69 36" stroke="#ff745b" strokeWidth="9" />
      </g>
      <path d="M31 66V47A8 8 0 0 1 47 47V66" fill="#92544a" />
      <path d="M16 42H26V54H16ZM51 42H61V54H51Z" fill="#4aabda" stroke="#fffbea" strokeWidth="2" />
      <path d="M10 67H66" stroke="#48965d" strokeWidth="7" strokeLinecap="round" />
      <g className="detail" fill="none" strokeLinecap="round">
        <path d="M47 72L62 56M52 67L58 72" stroke="#b8690b" strokeWidth="7" />
        <path d="M47 69L62 53M52 64L58 69" stroke="#ffc548" strokeWidth="6" />
        <circle cx="65" cy="51" r="9" stroke="#ffdc68" strokeWidth="6.5" />
      </g>
    </>
  ),
  10: (
    <>
      <path d="M12 29H68V66H12Z" fill="#3c74b4" />
      {[13, 28, 43, 58].map(x =>
        <g key={x}>
          <path d={'M'+x+' 33h9v28h-9z'} fill="#b9ddff" />
          <path d={'M'+x+' 33h5v28h-5z'} fill="#f3faff" />
        </g>)}
      <path d="M6 69H74M10 62H70" fill="none" strokeLinecap="round" stroke="#799acc" strokeWidth="7" />
      <path d="M10 60H70" fill="none" strokeLinecap="round" stroke="#e8f4ff" strokeWidth="5" />
      <path d="M6 28L40 7L74 28V34H6Z" fill="#6ba6ee" />
      <path d="M6 27L40 6L74 27Z" fill="#cbeaff" />
      <g className="detail euro-turn"><Coin x={40} y={19} r={11}/></g>
    </>
  ),
  11: (
    <>
      <g transform="rotate(-10 40 40)">
        <rect x="15" y="10" width="50" height="64" rx="9" fill="#4a498d" />
        <rect x="15" y="6" width="50" height="63" rx="8" fill="#9d8def" />
        <rect x="21" y="12" width="38" height="17" rx="4" fill="#363775" />
        <path d="M31 17H35V24H31ZM40 17H44V24H40ZM49 17H53V24H49Z" fill="none" stroke="#86f6db" strokeWidth="2" />
        {[0,1,2,3,4,5,6].map(i => <rect key={i} x={21+i%3*13} y={34+Math.floor(i/3)*10} width="10" height="7" rx="2.5" fill="#faf6ff" />)}
        <rect x="34" y="54" width="10" height="7" rx="2.5" fill="#73decc" />
        <g className="detail enter-key"><rect x="47" y="44" width="10" height="17" rx="2.5" fill="#ffb448" /></g>
      </g>
    </>
  ),
  12: (
    <>
      <path d="M21 57A9 9 0 0 0 39 57V26" fill="none" stroke="#febf51" strokeWidth="6" strokeLinecap="round" />
      <path d="M40 11V7" stroke="#fdd590" strokeWidth="5" strokeLinecap="round" />
      <path d="M4 39C9 0 71 0 76 39Q65 32 57 40Q39 31 22 40Q16 32 4 39" fill="#31d4c6" />
      <path d="M22 40Q24 14 40 10Q54 12 57 40Q39 31 22 40" fill="#1292b9" />
      <path d="M9 29Q15 16 31 13" fill="none" stroke="#8ff9ed" strokeLinecap="round" strokeWidth="3" />
      <g className="detail">
        <path d="M57 35Q63 40 73 41L72 53Q70 65 57 72Q42 66 40 54L39 41Q49 40 57 35" fill="#2c8a68" />
        <path d="M57 33Q63 38 73 39L72 51Q70 63 57 69Q43 63 41 51L40 39Q49 38 57 33" fill="#62d778" />
        <path d="M49 51L55 57L65 45" stroke="white" fill="none" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </>
  ),
  13: (
    <>
      <path d="M12 57L15 10H25L28 57" fill="#ec7d61" />
      <path d="M15 17H25" stroke="#ffe0bd" strokeWidth="6" />
      <path d="M7 69V41L31 25V41L53 25V41L73 27V69Z" fill="#65b4eb" />
      <path d="M7 57H73V69H7Z" fill="#3576bf" />
      <path d="M14 49H22M27 49H35M40 49H48" stroke="#eafbff" strokeWidth="8" />
      <path d="M7 40L31 24M31 40L53 24M53 40L72 26" stroke="#acdeff" strokeWidth="4" strokeLinecap="round" />
      <g className="detail euro-turn"><Coin x={60} y={54} r={16} /></g>
    </>
  ),
  A: (
    <>
      <path d="M6 22Q6 16 12 16H31L38 23H67Q73 23 73 29V64H6Z" fill="#f99525" />
      <g className="detail" transform="translate(9 4) scale(.83)"><Sheet /></g>
      <path d="M6 40H74L69 62Q68 67 62 67H13Q9 67 9 63Z" fill="#e7891e" />
      <path d="M4 42Q3 36 11 36H70Q78 36 76 44L71 60Q70 64 64 64H14Q9 64 8 60Z" fill="#ffcb4e" />
      <path d="M13 44H34" stroke="#fff4ba" strokeWidth="5" strokeLinecap="round" />
      <path d="M55 43Q66 43 66 53Q66 59 55 69Q44 59 44 53Q44 43 55 43" fill="#e8523d" />
      <circle cx="55" cy="53" r="4.5" fill="white" />
    </>
  ),
  W: (
    <>
      <Book top="#61dab1" edge="#128b7e" />
      <g fill="#558de0"><circle cx="19" cy="24" r="9" /><path d="M6 44Q6 31 19 31Q32 31 32 44Z" /></g>
      <g fill="#fb886e"><circle cx="60" cy="24" r="9" /><path d="M47 44Q47 31 60 31Q73 31 73 44Z" /></g>
      <g className="detail" fill="#ffc549">
        <circle cx="40" cy="17" r="12" />
        <path d="M23 45Q23 27 40 27Q57 27 57 45Z" />
      </g>
    </>
  ),
  B: (
    <>
      <rect x="27" y="12" width="26" height="19" rx="6" stroke="#e59842" strokeWidth="7" fill="none" />
      <rect x="6" y="23" width="68" height="45" rx="8" fill="#835136" />
      <rect x="6" y="20" width="68" height="44" rx="7" fill="#c16a42" />
      <path d="M6 28Q6 20 14 20H66Q74 20 74 28V37L40 46L6 37" fill="#f89458" />
      <rect x="33" y="35" width="14" height="15" rx="4" fill="#ffdf73" />
      <g className="detail euro-turn"><Coin x={61} y={57} r={14} /></g>
    </>
  ),
}

export function SubjectArt({ lf }) {
  return (
    <svg viewBox="0 0 80 80" className="subject-art" aria-hidden="true">
      <ellipse cx="40" cy="71" rx="28" ry="4" fill="#081835" opacity=".15" />
      {objects[lf]}
    </svg>
  )
}

// Fino looks over an open book. The two leaves meet at the spine, just below his nose.
export function LibraryArt({ avatar, title }) {
  return (
    <div className="library-art" aria-hidden="true">
      <svg viewBox="0 0 196 104">
        <path d="M23 97Q17 70 40 56C75 41 73 13 114 17C145 20 154 52 172 59Q187 65 182 97Z" fill="var(--blue-wash)" />
        <path d="M24 96H4M33 96H188" stroke="var(--edge)" strokeWidth="4" strokeLinecap="round" />
        <g transform="rotate(-17 44 95)">
          <rect x="34" y="46" width="17" height="49" rx="3" fill="#7956bb" />
          <path d="M36 55H49M36 86H49" stroke="#cdb3ff" strokeWidth="3" />
        </g>
        <rect x="51" y="32" width="19" height="64" rx="3" fill="#468cde" />
        <path d="M55 39H66M55 87H66" stroke="#a2d9ff" strokeWidth="4" />
        <path d="M60 51V72" stroke="#cdeaff" strokeWidth="4" strokeLinecap="round" />
        <g stroke="#ffba38" strokeWidth="3.5" strokeLinecap="round">
          <path d="M26 27H38M32 21V33M161 18H169M165 14V22" />
        </g>
        <circle cx="12" cy="49" r="3" fill="#36c8b3" />
        <circle cx="152" cy="30" r="2.5" fill="#93b9f1" />
      </svg>
      <LiveFino headOnly className="reader" avatar={avatar} title={title} />
      <svg viewBox="0 0 196 104" className="shelf">
        <path d="M158 55L184 34L186 28L180 29L151 50" fill="#ffb331" />
        <path d="M179 30L187 27L184 35" fill="#ffdeb4" />
        <path d="M152 51H177L173 94H156Z" fill="#ff8856" />
        <path d="M167 52H178L174 94H163Z" fill="#da523b" />
        <path d="M156 58H174" stroke="#ffba83" strokeWidth="4" />
        <path d="M64 49Q88 46 108 62Q122 46 148 47L144 84L108 96L69 86Z" fill="#fff3cd" />
        <path d="M64 50L68 45L75 46L77 43Q99 44 108 62Q90 50 64 54M108 62Q120 44 141 43L144 46H149V51Q123 50 108 62" fill="#fff" />
        <path d="M60 53Q59 50 62 50Q89 50 108 62Q123 50 152 49Q155 49 154 53L149 91Q126 90 112 99H103Q88 90 65 91Z" fill="#006c70" />
        <path d="M64 54Q89 55 105 65V94Q88 86 69 87Z" fill="#16bf99" />
        <path d="M111 65Q125 56 150 53L145 87Q126 86 111 94Z" fill="#00977e" />
        <path d="M107 62V97" stroke="#33d0ae" strokeWidth="5" />
        <path d="M132 55L141 53L139 72L135 68L130 72Z" fill="#ffd24b" />
        <path d="M77 67L86 63L95 70ZM79 69L93 71L93 79L80 77Z" fill="#fff1a7" />
        <g fill="#ff964a" stroke="#cb5422" strokeWidth="2">
          <rect x="56" y="71" width="17" height="15" rx="7" />
          <rect x="141" y="71" width="17" height="15" rx="7" />
        </g>
      </svg>
    </div>
  )
}
