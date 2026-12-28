import React, { createContext, useContext, useEffect, useRef, useState } from 'react'
import { reducedMotion } from './motion'
import { GoldCard, Headwear, Scarf } from './outfits'
import './lively.css'

// True while the launch covers the app. The banner waits until it is over, or it would cost the launch its pictures.
export const Covered = createContext(false)

// Fino's picture in parts, see media/fino_teile.py. The still picture is there at once and stays for people who do not
// want movement, the parts take over as soon as all of them have arrived.
const src = (name) => '/fino/' + name + '.webp'
const names = ['schweif', 'rumpf', 'ohrL', 'ohrR', 'kopf', 'arm', 'aermel']
let loaded = null
const load = () =>
  (loaded ??= Promise.all(
    names.map((name) => {
      const image = new Image()
      image.src = src(name)
      return image.decode().then(() => image)
    }),
  ).catch(() => (loaded = null)))
const Part = ({ name }) => <img src={src(name)} alt="" draggable="false" />

const eyes = [
  'M211 246C211 218 226 195.5 248 195.5C268 195.5 276 215 276 237C276 262 264 282.5 247 282.5C225 282.5 211 268 211 246Z',
  'M353.5 276C353.5 246 372 215.5 396 215.5C417 215.5 426 234 426 254C426 282 408 306.5 387 306.5C366 306.5 353.5 294 353.5 276Z',
]
// Eyelids: the eye is covered with the colours of the face around it.
function Lids({ kind, lines, cover }) {
  const wide = ['translate(243.5 239) scale(1.09) translate(-243.5 -239)', 'translate(390 261) scale(1.09) translate(-390 -261)']
  return (
    <svg className={'fino-lids ' + kind} viewBox="0 0 600 600" aria-hidden="true">
      <clipPath id={'lids-' + kind}>
        {eyes.map((d, i) => (
          <path key={d} d={d} transform={wide[i]} />
        ))}
      </clipPath>
      <g clipPath={`url(#lids-${kind})`}>
        <path fill="#fb650d" d={cover} />
        {kind !== 'half' && (
          <path
            fill="#fbebdd"
            d="M200 264Q208 262 214 265Q240 282 270 266L282 262V290H200ZM340 276L354 284Q386 306 413 291L432 288V314H340Z"
          />
        )}
      </g>
      <path d={lines} fill="none" stroke="#35160f" strokeWidth="8" strokeLinecap="round" />
    </svg>
  )
}

export function LiveFino({ className, alt = '', avatar, title, headOnly = false }) {
  const box = useRef(null)
  const [ready, setReady] = useState(false)
  const [glad, cheer] = useState(0)
  const covered = useContext(Covered)
  useEffect(() => {
    if (covered) return
    let active = true
    const sync = () => {
      if (reducedMotion.matches) {
        setReady(false)
        cheer(0)
      } else if (headOnly) {
        // The portrait already uses the three head layers, even without motion.
        setReady(true)
      } else {
        load().then((all) => active && all && !reducedMotion.matches && setReady(true))
      }
    }
    sync()
    reducedMotion.addEventListener('change', sync)
    return () => {
      active = false
      reducedMotion.removeEventListener('change', sync)
    }
  }, [covered, headOnly])
  // He is glad when somebody taps him. The text of the banner lies above him, so the banner listens.
  useEffect(() => {
    if (!ready) return
    const banner = box.current.parentElement
    const tap = (e) => {
      const { left, right, top } = box.current.getBoundingClientRect()
      if (!e.target.closest('button, a') && e.clientX > left && e.clientX < right && e.clientY > top) cheer(Date.now())
    }
    banner.addEventListener('click', tap)
    return () => banner.removeEventListener('click', tap)
  }, [ready])
  useEffect(() => {
    if (!glad) return
    const timer = setTimeout(() => cheer(0), 1500)
    return () => clearTimeout(timer)
  }, [glad])
  // Nothing moves while the banner is out of sight.
  useEffect(() => {
    const banner = box.current.parentElement
    if (covered || !window.IntersectionObserver) return
    const seen = new IntersectionObserver(([e]) => banner.classList.toggle('asleep', !e.isIntersecting))
    seen.observe(banner)
    return () => seen.disconnect()
  }, [covered])
  return (
    <div ref={box} className={className + ' fino-live' + (ready ? ' ready' : '') + (glad ? ' glad' : '')}>
      {!headOnly && <img className="fino-still" src="/fox.webp" alt={alt} fetchPriority="high" />}
      {!headOnly && !ready && (
        <>
          <Scarf avatar={avatar} className="fino-gear" />
          <Headwear avatar={avatar} title={title} className="fino-gear" />
          <GoldCard title={title} className="fino-gear" />
        </>
      )}
      {(ready || headOnly) && (
        <div className="fino-whole" key={glad}>
          {!headOnly && (
            <>
              <div className="fino-tail">
                <Part name="schweif" />
              </div>
              <Part name="rumpf" />
              <Scarf avatar={avatar} />
            </>
          )}
          <div className="fino-head">
            <div className="fino-look">
              <div className="fino-nod">
                <div className="fino-ear left">
                  <Part name="ohrL" />
                </div>
                <div className="fino-ear right">
                  <Part name="ohrR" />
                </div>
                <Part name="kopf" />
                <Lids kind="half" cover="M190 180H290V238Q246 252 200 250ZM340 200H440V272Q390 276 340 262Z" lines="M212 250Q246 253 276 240M355 264Q390 277 425 272" />
                <Lids kind="shut" cover="M190 180H450V320H190Z" lines="M213 252Q242 278 274 250M356 280Q388 304 424 274" />
                <Lids kind="joy" cover="M190 180H450V320H190Z" lines="M214 258Q240 214 275 250M357 286Q386 236 425 274" />
                <Headwear avatar={avatar} title={title} className="fino-gear" />
              </div>
            </div>
          </div>
          {!headOnly && (
            <>
              <div className="fino-arm">
                <div className="fino-wave">
                  <Part name="arm" />
                  <GoldCard title={title} />
                  <svg viewBox="0 0 600 600" aria-hidden="true">
                    <clipPath id="fino-card">
                      <path d="M26 236L164 206.5Q180 206 184 223L202 317Q204 334 190 339L136 350Q130 330 104 330Q74 334 60 362L44 366Q27 368 23 350L7 262Q4 243 26 236Z" />
                    </clipPath>
                    <g clipPath="url(#fino-card)">
                      <path className="fino-shine" d="M-80 180H-46L-6 400H-40ZM-34 180H-24L16 400H6Z" fill="#fff" opacity=".3" />
                    </g>
                  </svg>
                </div>
              </div>
              <Part name="aermel" />
            </>
          )}
          {glad > 0 && (
            <svg className="fino-sparks" viewBox="0 0 600 600" aria-hidden="true">
              <path d="M92 159Q108 147 115 161Q126 137 144 150Q165 171 122 206Q72 179 92 159" fill="#ff6464" stroke="white" strokeWidth="7" />
              <path d="M477 80Q481 109 506 110Q480 114 477 140Q473 114 448 110Q474 106 477 80" fill="#ffce30" stroke="#fff9cc" strokeWidth="5" />
              <path d="M48 102Q50 122 69 124Q50 126 48 146Q45 125 26 124Q46 121 48 102" fill="white" />
            </svg>
          )}
        </div>
      )}
    </div>
  )
}
