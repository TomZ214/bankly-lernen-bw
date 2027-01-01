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
    // When replayed from scrolled settings the header can be off screen.
    dialog.dataset.dock = 'away'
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
  place(mark, box.left, hasMark ? icon.width : 0)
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
    const timer = setTimeout(close, motion.matches ? 1400 : 2700)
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
          <span className="brand-stage">
            <span className="brand-lockup">
              <span className="brand-mark">
                <span className="brand-flight">
                  <Bank />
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
            </span>
          </span>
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
