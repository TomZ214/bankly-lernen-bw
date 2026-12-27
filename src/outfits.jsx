import React, { useId } from 'react'

// All pieces share Fino's artwork coordinates. The head and arm attach to
// their matching joints in LiveFino, while the preview uses the same SVGs.
function Fabric({ id, color }) {
  return (
    <defs>
      <linearGradient id={id} x2=".25" y2="1">
        <stop stopColor={color} />
        <stop offset=".55" stopColor={color} />
        <stop offset="1" stopColor="#0d1a42" stopOpacity=".96" />
      </linearGradient>
      <linearGradient id={id + '-gold'} x2=".45" y2="1">
        <stop stopColor="#fff7a4" />
        <stop offset=".47" stopColor="#ffdc56" />
        <stop offset="1" stopColor="#ee8618" />
      </linearGradient>
    </defs>
  )
}

function Star({ x, y, size = 1 }) {
  return (
    <path
      transform={'translate(' + x + ' ' + y + ') scale(' + size + ')'}
      fill="#fff9cf"
      d="M0-22Q4-4 20 0Q4 4 0 22Q-4 4-20 0Q-4-4 0-22"
    />
  )
}

function Crown({ gold }) {
  return (
    <g stroke="#823814" strokeWidth="7" strokeLinejoin="round">
      <path d="M-89 34L-123-46L-52-12L0-85L49-12L120-48L90 34Z" fill={gold} />
      <path d="M-112-36L-55-3L-32 24H-81ZM0-75L0 21L-39-15Z" fill="#ffffcd" opacity=".6" stroke="none" />
      <path d="M-95 21Q0-8 95 21Q105 25 97 48Q94 57 84 54Q0 33-84 54Q-97 56-100 31Z" fill={gold} />
      <path d="M-90 29Q0 5 90 29" fill="none" stroke="#fff9ad" strokeWidth="6" />
      <path d="M0-14L24 21L0 55L-24 21Z" fill="#26bfff" strokeWidth="5" />
      <path d="M0-4L0 44L-16 21Z" fill="#c6ffff" stroke="none" />
      <circle cx="-123" cy="-46" r="13" fill={gold} />
      <circle cy="-85" r="14" fill={gold} />
      <circle cx="120" cy="-48" r="13" fill={gold} />
      <Star x={70} y={-9} size={0.85} />
    </g>
  )
}

function WinterCap({ fabric, color, gold }) {
  return (
    <g stroke="#182754" strokeWidth="7" strokeLinejoin="round" strokeLinecap="round">
      <path d="M-116 5Q-116-69-27-89Q83-94 114 4Z" fill={fabric} />
      <path
        d="M-91-22Q-81-49-43-64M-48-28Q-35-65-13-77M12-28Q17-58 5-78M70-20Q65-50 47-61"
        stroke="#fff"
        opacity=".29"
        fill="none"
      />
      <path
        d="M-116-9Q0-56 116-9Q142 0 130 43Q126 53 114 47Q0 4-114 47Q-130 54-132 31Q-138 0-116-9Z"
        fill={color}
      />
      <path d="M-116 4Q0-38 116 4" stroke="#fff" strokeWidth="9" strokeOpacity=".44" fill="none" />
      <circle cx="-11" cy="-92" r="26" fill="#fff" />
      <path d="M-29-85Q-11-71 7-92Q4-67-18-73Z" fill="#bfebff" stroke="none" />
      <circle cx="53" cy="5" r="26" fill={gold} strokeWidth="5" />
      <Star x={53} y={5} size={0.9} />
    </g>
  )
}

function SportCap({ color, fabric, gold, summer }) {
  return (
    <g stroke="#20274c" strokeWidth="7" strokeLinejoin="round">
      {!summer && (
        <>
          <path d="M-112 14Q-104-86-8-83Q100-77 108 16Z" fill={fabric} />
          <path d="M-96-16Q-74-72 0-77Q-43-60-45-24Z" fill="#fff" opacity=".3" stroke="none" />
          <ellipse cx="-5" cy="-84" rx="14" ry="7" fill={gold} />
        </>
      )}
      <path d="M-113 6Q-75-38 94-22L114 23L-109 27Z" fill={color} />
      <path d="M-118 6Q-50-21 124 6C183 16 198 61 131 48Q40 20-91 35Q-124 30-118 6Z" fill={fabric} />
      <path
        d="M-96 9Q-41-6 114 13Q144 15 163 32"
        stroke="#fff"
        fill="none"
        strokeOpacity=".47"
        strokeWidth="8"
      />
      <circle cx="-65" cy={summer ? -8 : -41} r="23" fill={gold} strokeWidth="5" />
      <Star x={-65} y={summer ? -8 : -41} size={0.85} />
    </g>
  )
}

function ScoutHat({ fabric, color, gold }) {
  return (
    <g stroke="#592937" strokeWidth="7" strokeLinejoin="round">
      <path d="M-110 8L-84-73Q-80-90-58-85Q-11-67 58-85Q80-90 85-71L107 9Z" fill={fabric} />
      <path d="M-99-23Q-17-40 97-23L108 7H-108Z" fill={gold} />
      <path d="M-18-3Q106-4 156 19Q187 60 99 42Q22 21-108 43Q-188 53-154 20Q-122 5-18-3Z" fill={color} />
      <path d="M-141 28Q-18-10 118 18" opacity=".44" stroke="#fff" fill="none" />
      <path d="M-70 2Q-134-37-120-85Q-51-53-70 2Z" fill={gold} strokeWidth="5" />
    </g>
  )
}

function Pilot({ fabric, gold, space }) {
  return (
    <g stroke="#161c3c" strokeWidth="8" strokeLinejoin="round">
      <path d="M-111 34Q-130-77-9-85Q112-78 114 32Z" fill={space ? '#f4faff' : fabric} />
      <path d="M-112 1Q0-47 113 7" fill="none" stroke={gold} strokeWidth="24" />
      {space ? (
        <>
          <path d="M-111-6Q-129 66-29 37Q0 24 48 41Q129 62 110-5C97-40-91-46-111-6Z" fill={fabric} />
          <path d="M-81 17L-63-11M-60 17L-44-11" stroke="#8beaff" strokeWidth="9" strokeLinecap="round" />
          <Star x={64} y={3} />
        </>
      ) : (
        [-57, 57].map((x) => (
          <g key={x} transform={'translate(' + x + ' 0)'}>
            <rect x="-52" y="-44" width="104" height="87" rx="36" fill={gold} />
            <rect x="-39" y="-31" width="78" height="61" rx="25" fill="#244a83" strokeWidth="5" />
            <path d="M-24 10L-6-17M-3 10L13-15" stroke="#8beaff" strokeWidth="9" strokeLinecap="round" />
          </g>
        ))
      )}
    </g>
  )
}

export function Headwear({ avatar, title, className }) {
  const id = useId()
  const month = Number(avatar?.id.slice(5, 7))
  const props = {
    fabric: 'url(#' + id + ')',
    gold: 'url(#' + id + '-gold)',
    color: avatar?.color || '#247de2',
  }
  const master = title?.style === 'master'
  if (!avatar && !master) return null
  return (
    <svg className={className} viewBox="0 0 600 600" aria-hidden="true">
      <Fabric id={id} color={props.color} />
      <g transform="translate(342 120) rotate(6)">
        <path d="M-125 26Q-11-17 127 24L118 54Q3 16-114 53Z" fill="#792c16" opacity=".27" />
        {avatar &&
          (avatar.style !== 'fino' ? (
            <Pilot {...props} space={avatar.style === 'space'} />
          ) : month === 12 || month < 3 ? (
            <WinterCap {...props} />
          ) : month < 9 ? (
            <SportCap {...props} summer={month >= 6} />
          ) : (
            <ScoutHat {...props} />
          ))}
        {master && (
          <g transform={avatar ? 'translate(92 -44) rotate(16) scale(.67)' : undefined}>
            <Crown {...props} />
          </g>
        )}
      </g>
    </svg>
  )
}

export function Scarf({ avatar, className }) {
  const id = useId()
  if (!avatar) return null
  return (
    <svg className={className} viewBox="0 0 600 600" aria-hidden="true">
      <Fabric id={id} color={avatar.color} />
      <g stroke="#132544" strokeWidth="6" strokeLinejoin="round" fill={'url(#' + id + ')'}>
        <path d="M322 445Q373 437 400 483L379 502L353 505Q354 474 320 470Z" />
        <path d="M210 420Q284 448 381 423L372 453Q285 484 214 444Z" />
        <path d="M223 431Q277 451 361 438" fill="none" stroke="#fff" opacity=".52" />
        <circle cx="298" cy="449" r="23" fill={'url(#' + id + '-gold)'} />
        <Star x={298} y={449} size={0.85} />
      </g>
    </svg>
  )
}

export function GoldCard({ title, className }) {
  const id = useId()
  if (title?.style !== 'master') return null
  return (
    <svg className={className} viewBox="0 0 600 600" aria-hidden="true">
      <Fabric id={id} color="#fdb545" />
      <path
        d="M26 236L164 206.5Q180 206 184 223L202 317Q204 334 190 339L136 350Q130 330 104 330Q74 334 60 362L44 366Q27 368 23 350L7 262Q4 243 26 236Z"
        fill={'url(#' + id + '-gold)'}
        stroke="#a6590a"
        strokeWidth="5"
      />
      <g transform="translate(6 241) rotate(-12)">
        <path d="M74 2H103L27 114L23 80Z" fill="#fff" opacity=".3" />
        <path d="M4 96H173" stroke="#ad5611" strokeWidth="10" />
        <rect x="14" y="37" rx="8" width="48" height="36" fill="#ffe89c" stroke="#9e580d" strokeWidth="4" />
        <path
          d="M14 55H62M38 37V73M148 35Q164 52 148 69M140 40Q152 52 140 64M132 45Q139 52 132 59"
          stroke="#9e580d"
          strokeWidth="4"
          fill="none"
          strokeLinecap="round"
        />
        <path
          d="M121 116H161"
          fill="none"
          stroke="#fff9cd"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray=".1 13"
        />
        <Star x={100} y={31} size={1.18} />
      </g>
    </svg>
  )
}

export function FinoPortrait({ avatar, title }) {
  return (
    <span className="costumed" aria-hidden="true">
      <img src="/fox.webp" alt="" width="600" height="600" />
      <Scarf avatar={avatar} />
      <Headwear avatar={avatar} title={title} />
      <GoldCard title={title} />
    </span>
  )
}
