import React, { useLayoutEffect, useRef } from 'react'
import './launch.css'

export function shouldLaunch(data, account) {
  return (
    !account.open && data.startAnimation && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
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

export function BrandLaunch({ close }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    const dialog = ref.current
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    dialog.showModal()
    // CSS controls the timing. A timeout also releases the dialog if animations are interrupted.
    const timer = setTimeout(close, motion.matches ? 1400 : 2900)
    motion.addEventListener('change', close)
    return () => {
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
        if (e.target === ref.current && e.animationName === 'brand-fade') close()
      }}
    >
      <button className="skip-launch" aria-label="Startanimation überspringen" onClick={close}>
        <span className="brand-glow" aria-hidden="true" />
        <span className="brand-lockup" aria-hidden="true">
          <span className="brand-carriage">
            <span className="brand-emblem">
              <span className="brand-wave" />
              <span className="brand-wave echo" />
              <span className="brand-wave late" />
              <span className="brand-wave echo late" />
              {Array.from({ length: 10 }, (_, i) => (
                <i
                  key={i}
                  style={{ '--angle': i * 36 + 12 + 'deg', '--length': i % 2 ? '1.36em' : '1.12em' }}
                />
              ))}
              <img src="/mark.svg" alt="" fetchPriority="high" />
            </span>
          </span>
          {'Bankly'.split('').map((letter, i) => (
            <span
              className="brand-glyph"
              key={letter}
              style={{ '--in': 538 + i * 65 + 'ms', '--out': 1440 + (5 - i) * 54 + 'ms' }}
            >
              <span>{letter}</span>
            </span>
          ))}
          <Glint x="-1%" y="-8%" size=".29em" delay={655} />
          <Glint x="94%" y="-7%" size=".26em" delay={1040} />
          <Glint x="99%" y="14%" size=".13em" delay={1150} />
          <Glint x="44%" y="101%" size=".17em" delay={890} />
        </span>
        <span className="brand-skip">Überspringen</span>
      </button>
    </dialog>
  )
}
