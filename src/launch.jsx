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
          strokeWidth={i === 6 ? 1.4 : 0.8}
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
        <path fill="#71edd553" d="M0 134 C220 163 330 -30 600 14 V200 H0Z" />
        <path fill="url(#bankly-crest)" d="M0 158 C236 172 350 -14 600 27 V200 H0Z" />
        <path fill="#087d7e" d="M0 173 C240 200 376 13 600 44 V200 H0Z" />
        <path fill="#081424" d="M0 182 C261 218 376 34 600 70 V200 H0Z" />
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
        <span className="brand-lockup" aria-hidden="true">
          <span className="brand-carriage">
            <span className="brand-emblem">
              <span className="brand-wave" />
              <span className="brand-wave echo" />
              <span className="brand-wave late" />
              {Array.from({ length: 10 }, (_, i) => (
                <i
                  key={i}
                  style={{ '--angle': i * 36 + 12 + 'deg', '--length': i % 2 ? '1.85em' : '1.58em' }}
                />
              ))}
              {[3, 2, 1, 0].map((step) => (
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
              style={{ '--in': 506 + i * 61 + 'ms', '--out': 1350 + (5 - i) * 42 + 'ms' }}
            >
              <span>{letter}</span>
            </span>
          ))}
          <Glint x="-1%" y="-8%" size=".29em" delay={655} />
          <Glint x="94%" y="-7%" size=".26em" delay={1040} />
          <Glint x="99%" y="14%" size=".13em" delay={1150} />
          <Glint x="83%" y="94%" size=".19em" delay={983} />
          <svg className="brand-streak" viewBox="0 0 300 40" fill="none">
            <path pathLength="1" d="M5 31 Q113 -4 293 14" strokeLinecap="round" />
          </svg>
        </span>
        <span className="brand-skip">Überspringen</span>
      </button>
    </dialog>
  )
}
