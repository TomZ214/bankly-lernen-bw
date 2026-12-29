import React, { useLayoutEffect, useRef } from 'react'
import './launch.css'

export function shouldLaunch(data, account) {
  return (
    !account.open && data.startAnimation && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

// On phones the browser bar belongs to the top edge of the curtain. Switch
// it when the wave leaves the top, even though the modal still covers the bottom.
export function syncThemeColor(covered) {
  const dark = document.documentElement.dataset.theme === 'dark'
  document.querySelector('meta[name="theme-color"]').content = covered ? '#081424' : dark ? '#0f1929' : '#ffffff'
}

function Glint({ x, y, delay, size }) {
  return (
    <svg
      className="brand-glint"
      style={{ left: x, top: y, width: size, animationDelay: delay + 'ms' }}
      viewBox="0 0 24 24"
    >
      <path d="M12 0C13.5 9.5 14.5 10.5 24 12C14.5 13.5 13.5 14.5 12 24C10.5 14.5 9.5 13.5 0 12C9.5 10.5 10.5 9.5 12 0" />
    </svg>
  )
}

// The raised bank on the coin has the same outline as the live header mark.
// The face stops turning before the two meet, then the gold runs under the name.
function Coin() {
  return (
    <span className="brand-mint">
      <span className="brand-edge" />
      <span className="brand-edge middle" />
      <span className="brand-face">
        <span className="brand-sheen" />
      </span>
    </span>
  )
}

function Signature() {
  return (
    <span className="brand-streak">
      <svg viewBox="0 0 300 40" preserveAspectRatio="none">
        <defs>
          <linearGradient id="bankly-ink">
            <stop stopColor="#0dc7b6" />
            <stop offset=".38" stopColor="#70ffdb" />
            <stop offset=".82" stopColor="#fff4b6" />
            <stop offset="1" stopColor="#ffba45" />
          </linearGradient>
        </defs>
        <path fill="url(#bankly-ink)" d="M0 33Q101 -3 300 14Q111 5 0 36Z" />
      </svg>
      <span className="brand-nib" />
    </span>
  )
}

// Start at (100,100) and land at (0,0). The control points match the
// two easing curves in launch.css, even when the header moves on resize.
function FlightTrail() {
  return (
    <span className="brand-trail" aria-hidden="true">
      <svg viewBox="0 0 128 100" preserveAspectRatio="none" fill="none">
        <defs>
          <linearGradient id="bankly-trace" x1="0" x2="0" y1="1" y2="0">
            <stop stopColor="#1cdbbe" stopOpacity="0" />
            <stop offset=".23" stopColor="#48ffdf" />
            <stop offset=".84" stopColor="#fff8b6" />
            <stop offset="1" stopColor="#ffba45" />
          </linearGradient>
        </defs>
        <path d="M100 100C167 92 10 0 0 0" stroke="url(#bankly-trace)" strokeWidth="4" vectorEffect="non-scaling-stroke" />
        <path d="M100 100C180 92 10 0 0 0" stroke="url(#bankly-trace)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        <path d="M100 100C141 88 16 0 0 0" stroke="#ffd274" vectorEffect="non-scaling-stroke" />
      </svg>
    </span>
  )
}

// Fine, interlacing lines like the engraving on a banknote. Each entire
// sheet moves as a single layer, the individual lines never need redrawing.
function Engraving({ lower = false }) {
  return (
    <svg
      className={lower ? 'brand-engraving lower' : 'brand-engraving'}
      viewBox="0 0 640 290"
      preserveAspectRatio="none"
      fill="none"
    >
      {Array.from({ length: 19 }, (_, i) => (
        <path
          key={i}
          d={`M-12 ${149 + i * 6} C168 ${312 - i * 10} 245 ${-87 + i * 16} 415 ${54 + i * 6} S616 ${212 - i * 14} 677 ${-15 + i * 6}`}
          stroke={i === 6 ? '#ffdb8d' : 'currentColor'}
          strokeWidth={i === 6 ? 1.5 : 0.85}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  )
}

function Curtain() {
  return (
    <span
      className="brand-curtain"
      aria-hidden="true"
      onAnimationStart={(e) => {
        if (e.target === e.currentTarget) syncThemeColor(false)
      }}
    >
      <svg className="brand-crest" viewBox="0 0 600 200" preserveAspectRatio="none">
        <defs>
          <linearGradient id="bankly-crest" x2="1" y2="0.35">
            <stop stopColor="#baffea" />
            <stop offset=".52" stopColor="#3df2c5" />
            <stop offset="1" stopColor="#00a8ac" />
          </linearGradient>
        </defs>
        <path fill="#71edd54d" d="M0 134 C220 163 330 -30 600 14 V200 H0Z" />
        <path fill="url(#bankly-crest)" d="M0 158 C236 172 350 -14 600 27 V200 H0Z" />
        <path fill="#087d7e" d="M0 173 C240 200 376 13 600 44 V200 H0Z" />
        <path fill="#081424" d="M0 182 C261 218 376 34 600 70 V200 H0Z" />
        <path fill="#ffe38d" d="M0 154 C209 206 365 -31 600 29 C365 -23 209 211 0 154Z" />
        <path fill="none" stroke="#d3fff2" strokeWidth="1.5" d="M0 145 C192 191 398 -25 600 19" />
      </svg>
      <span className="brand-sky">
        <span className="brand-glow" />
        <Engraving />
        <Engraving lower />
      </span>
    </span>
  )
}

// The header, sidebar and public welcome page each have a different logo.
// Check the destination again at take-off in case a font or header image
// arrived late. The flight itself runs entirely in CSS.
function aimAtBrand(dialog) {
  const frame = dialog.getBoundingClientRect()
  const visible = (box) =>
    box.width > 0 && box.left >= 0 && box.top >= 0 && box.bottom <= frame.height && box.right <= frame.width
  const target = Array.from(document.querySelectorAll('header .brand, aside .brand')).find(
    (node) => visible(node.getBoundingClientRect()) && getComputedStyle(node).visibility === 'visible',
  )
  const icon = target?.querySelector('img')?.getBoundingClientRect()
  const size = parseFloat(getComputedStyle(dialog.querySelector('.brand-emblem')).width)
  // On compact phones only the B is visible. When replaying from scrolled
  // settings the whole header can be off screen, so fly out through the top.
  const mark = icon && visible(icon)
  const box = mark ? icon : target?.getBoundingClientRect()
  const width = mark ? box.width : (box?.height || 24) * 0.55
  const x = box ? box.left + width / 2 : 0.22 * frame.width
  const y = box ? box.top + box.height / 2 : -width
  dialog.dataset.dock = mark ? 'mark' : target ? 'word' : 'away'
  dialog.style.setProperty('--fly-x', x - frame.width / 2 + 'px')
  dialog.style.setProperty('--fly-y', y - frame.height / 2 + 'px')
  dialog.style.setProperty('--dock-size', width / size)
}

export function BrandLaunch({ close }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    const dialog = ref.current
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    dialog.showModal()
    const aim = () => aimAtBrand(dialog)
    if (!motion.matches) {
      aim()
      window.addEventListener('resize', aim)
    }
    // Release the modal even if the browser interrupts the animation.
    const timer = setTimeout(close, motion.matches ? 1400 : 3100)
    motion.addEventListener('change', close)
    return () => {
      window.removeEventListener('resize', aim)
      motion.removeEventListener('change', close)
      clearTimeout(timer)
      dialog.close()
    }
  }, [close])
  return (
    <dialog
      ref={ref}
      className="bankly-launch"
      aria-label="Bankly"
      onCancel={close}
      onAnimationEnd={(e) => {
        if (e.animationName === 'brand-slide') aimAtBrand(e.currentTarget)
        if (e.animationName === 'brand-uncover') close()
      }}
    >
      <button className="skip-launch" aria-label="Startanimation überspringen" onClick={close}>
        <Curtain />
        <FlightTrail />
        <span className="brand-lockup" aria-hidden="true">
          <span className="brand-seal" />
          <span className="brand-carriage">
            <span className="brand-emblem">
              <Coin />
              <span className="brand-wave" />
              <span className="brand-wave late" />
              {Array.from({ length: 8 }, (_, i) => (
                <i
                  key={i}
                  style={{ '--angle': i * 45 + 17 + 'deg', '--length': i % 2 ? '2.32em' : '1.98em' }}
                />
              ))}
              {[2, 1, 0].map((step) => (
                <span key={step} className="brand-flight" style={{ '--lag': step * 22 + 'ms' }}>
                  <span>
                    {step ? (
                      <i className="brand-spark" />
                    ) : (
                      <>
                        <img src="/mark.svg" alt="" fetchPriority="high" />
                        <Glint x="67%" y="-19%" size=".44em" delay={2370} />
                      </>
                    )}
                  </span>
                </span>
              ))}
            </span>
          </span>
          {'Bankly'.split('').map((letter, i) => (
            <span
              className="brand-glyph"
              key={letter}
              style={{ '--in': 568 + i * 46 + 'ms', '--out': 1450 + (5 - i) * 29 + 'ms' }}
            >
              <span>{letter}</span>
            </span>
          ))}
          <Glint x="-.5%" y="-9%" size=".27em" delay={675} />
          <Glint x="94%" y="-8%" size=".26em" delay={1030} />
          <Glint x="99%" y="14%" size=".13em" delay={1130} />
          <Signature />
        </span>
        <span className="brand-skip">
          Überspringen
          <svg aria-hidden="true" width="15" height="15" viewBox="0 0 16 16" fill="none">
            <path d="m3 4 4 4-4 4m6-8 4 4-4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </button>
    </dialog>
  )
}
