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

// The same shapes as /mark.svg, separated so the columns can rise from the base.
function Bank() {
  return (
    <svg className="brand-emblem" viewBox="0 0 42 42" aria-hidden="true">
      <defs>
        <linearGradient id="bankly-mint" gradientUnits="userSpaceOnUse" x1="10" y1="0" x2="21" y2="42">
          <stop stopColor="#5cf1c9" />
          <stop offset="1" stopColor="#0dcca4" />
        </linearGradient>
      </defs>
      <g fill="url(#bankly-mint)">
        <rect className="brand-base" x="1" y="35" width="40" height="6" rx="3" />
        {[5, 17.5, 30].map((x, i) => (
          <rect className="brand-column" key={x} style={{ '--i': i }} x={x} y="16" width="7" height="16" rx="2.6" />
        ))}
        <g className="brand-roof">
          <path d="M2 11Q1 9 4 8L19 1Q21 0 23 1L39 8Q43 10 39 13H3Z" />
          <circle cx="21" cy="8" r="2.25" fill="white" />
        </g>
      </g>
    </svg>
  )
}

// One continuous curve for the edge of the curtain and its gold inlay.
// The top fifth of the viewport sits above the screen until the reveal.
function Crest() {
  const edge = 'M0 126 C375 154 558 -22 1000 16'
  return (
    <svg className="brand-crest" viewBox="0 0 1000 200" preserveAspectRatio="none">
      <defs>
        <clipPath id="bankly-edge" clipPathUnits="objectBoundingBox">
          <path transform="scale(.001)" d={edge + ' V1000 H0Z'} />
        </clipPath>
        <linearGradient id="bankly-wave" x2="1" y2=".24">
          <stop stopColor="#baffea" />
          <stop offset=".52" stopColor="#3df2c5" />
          <stop offset="1" stopColor="#00a8ac" />
        </linearGradient>
      </defs>
      <path fill="#05756e" d={edge + ' V50 C558 4 366 186 0 151Z'} />
      <path fill="url(#bankly-wave)" d={edge + ' V31 C558 5 366 168 0 145Z'} />
      <path fill="#ffe397" d="M0 139 C337 168 630 -16 1000 27 C635 -5 332 171 0 139Z" />
    </svg>
  )
}

function Engraving() {
  return (
    <svg className="brand-engraving" viewBox="0 0 640 200" preserveAspectRatio="none" fill="none">
      {Array.from({ length: 15 }, (_, i) => (
        <path
          key={i}
          d={`M-8 ${52 + i * 7} C170 ${-73 + i * 9} 268 ${16 + i * 10} 380 ${82 + i * 2} S543 ${152 - i * 6} 650 ${24 + i * 5}`}
          stroke={i === 6 ? '#ffda82' : 'currentColor'}
          strokeWidth=".8"
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  )
}

// The raised bank on the coin has the same outline as the live header mark.
// The face stops turning before the two meet, then the columns light up.
function Coin() {
  return (
    <>
      <span className="brand-seal" />
      <span className="brand-mint">
        <span className="brand-edge" />
        <span className="brand-edge middle" />
        <span className="brand-face">
          <span className="brand-sheen" />
        </span>
      </span>
    </>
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
        <path fill="url(#bankly-ink)" d="M0 31Q150 -7 300 16Q150 4 0 35Z" />
      </svg>
      <span className="brand-nib" />
    </span>
  )
}

// The two control points correspond to the horizontal and vertical
// easing curves in launch.css. The line ends at the center of the mark.
function FlightLine() {
  return (
    <span className="brand-trail">
      <svg viewBox="0 0 112 100" preserveAspectRatio="none">
        <defs>
          <linearGradient id="bankly-trace" x1="0" x2="0" y1="0" y2="1">
            <stop stopColor="#ffe397" />
            <stop offset=".56" stopColor="#56f8d1" />
            <stop offset="1" stopColor="#15dbba" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M100 100C139 96 0 2 0 0"
          fill="none"
          stroke="url(#bankly-trace)"
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </span>
  )
}

// Measure the stationary slots, never an in-flight child. The symbol and the
// name have different proportions in each header, especially below 376px.
function aimAtBrand(dialog) {
  const frame = dialog.getBoundingClientRect()
  const mark = dialog.querySelector('.brand-mark')
  const name = dialog.querySelector('.brand-name')
  const slot = mark.getBoundingClientRect()
  mark.style.setProperty('--center-x', frame.width / 2 - slot.left - slot.width / 2 + 'px')
  const target = Array.from(document.querySelectorAll('header .brand, aside .brand')).find((node) => {
    const box = node.getBoundingClientRect()
    return box.width > 0 && box.left >= 0 && box.top >= 0 && box.bottom <= frame.height &&
      box.right <= frame.width && getComputedStyle(node).visibility === 'visible'
  })
  if (!target) {
    // Let the mark leave through the top without scrolling the settings page.
    dialog.dataset.dock = 'away'
    mark.style.setProperty('--fly-x', frame.width * 0.22 - slot.left - slot.width / 2 + 'px')
    mark.style.setProperty('--fly-y', -slot.top - slot.height + 'px')
    mark.style.setProperty('--dock-size', 0.42)
    return
  }
  const box = target.getBoundingClientRect()
  const icon = target.querySelector('img')?.getBoundingClientRect()
  const hasMark = icon?.width > 0
  const start = hasMark ? icon.right + parseFloat(getComputedStyle(target).columnGap) : box.left
  dialog.dataset.dock = hasMark ? 'mark' : 'word'
  function place(node, left, width) {
    const origin = node.getBoundingClientRect()
    node.style.setProperty('--fly-x', left - origin.left + (width - origin.width) / 2 + 'px')
    node.style.setProperty('--fly-y', box.top - origin.top + (box.height - origin.height) / 2 + 'px')
    node.style.setProperty('--dock-size', width / origin.width)
  }
  // Narrow headers only have a B. Fade into it at a readable size.
  place(mark, box.left, hasMark ? icon.width : box.height * 0.6)
  place(name, start, box.right - start)
}

export function BrandLaunch({ close }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    const dialog = ref.current
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    dialog.showModal()
    const aim = () => aimAtBrand(dialog)
    let sizes
    if (!motion.matches) {
      aim()
      // Re-read the active header on rotation, even when both headers have
      // fixed sizes. A late font swap can also change the word's width.
      window.addEventListener('resize', aim)
      sizes = new ResizeObserver(aim)
      sizes.observe(dialog.querySelector('.brand-lockup'))
    }
    // Release the modal even if the browser interrupts the animation.
    const timer = setTimeout(close, motion.matches ? 1400 : 3000)
    motion.addEventListener('change', close)
    return () => {
      window.removeEventListener('resize', aim)
      sizes?.disconnect()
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
      onAnimationStart={(e) => {
        if (e.animationName === 'brand-uncover') syncThemeColor(false)
      }}
      onAnimationEnd={(e) => {
        if (e.animationName === 'brand-uncover') close()
      }}
    >
      <button className="skip-launch" aria-label="Startanimation überspringen" onClick={close}>
        <span className="brand-curtain" aria-hidden="true">
          <Engraving />
          <span className="brand-stage">
            <span className="brand-lockup">
              <Coin />
              <span className="brand-mark">
                <FlightLine />
                <span className="brand-course">
                  <span className="brand-flight">
                    <Bank />
                  </span>
                </span>
              </span>
              <span className="brand-name">
                <span className="brand-flight">
                  {'Bankly'.split('').map((letter, i) => (
                    <span className="brand-glyph" key={letter} style={{ '--i': i }}>
                      <span>{letter}</span>
                    </span>
                  ))}
                </span>
              </span>
              <Signature />
            </span>
          </span>
          <Crest />
        </span>
        <span className="brand-skip">
          Überspringen
          <svg aria-hidden="true" width="15" height="15" viewBox="0 0 16 16" fill="none">
            <path d="m6 3.5 4.5 4.5L6 12.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </button>
    </dialog>
  )
}
