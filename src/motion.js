import { useLayoutEffect, useRef } from 'react'

export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')

// Only animate cards that actually enter from below. Visible content (including a
// restored scroll position after a round) starts in place and is always focusable.
let entrances
const waiting = new WeakSet()
export function arrive(node) {
  if (!window.IntersectionObserver) return
  entrances ??= new IntersectionObserver(
    (entries, observer) => {
      let n = 0
      for (const { target, isIntersecting, boundingClientRect: rect } of entries) {
        if (!isIntersecting && rect.top > 0) {
          waiting.add(target)
          continue
        }
        observer.unobserve(target)
        if (
          isIntersecting &&
          waiting.delete(target) &&
          !reducedMotion.matches &&
          !target.matches(':focus-within')
        ) {
          target.style.setProperty('--delay', Math.min(n++, 3) * 45 + 'ms')
          target.classList.add('arrived')
        }
      }
    },
    { rootMargin: '0px 0px -54px' },
  )
  entrances.observe(node)
  return () => {
    entrances.unobserve(node)
    waiting.delete(node)
  }
}

// Track only the artwork, never the text or the hit area. A tap also works on
// touch screens without capturing a pointer or interfering with native scrolling.
function point(e) {
  if (reducedMotion.matches || (e.pointerType === 'touch' && e.type === 'pointermove')) return
  const el = e.currentTarget
  const { left, top, width, height } = el.getBoundingClientRect()
  const limit = (value) => Math.max(-1, Math.min(1, value))
  el.style.setProperty('--look-x', limit((2 * (e.clientX - left)) / width - 1))
  el.style.setProperty('--look-y', limit((2 * (e.clientY - top)) / height - 1))
}
function release(e) {
  e.currentTarget.style.removeProperty('--look-x')
  e.currentTarget.style.removeProperty('--look-y')
}
export const interactive = {
  onPointerDown: point,
  onPointerMove: point,
  onPointerLeave: release,
  onPointerCancel: release,
}

// One read per frame, only during a scroll and only while in view.
function followScroll(node, draw) {
  if (!window.IntersectionObserver) return () => {}
  let frame
  let disposed = false
  const schedule = () => {
    frame ??= requestAnimationFrame(() => {
      frame = null
      draw(node.getBoundingClientRect())
    })
  }
  const stop = () => {
    window.removeEventListener('scroll', schedule)
    window.removeEventListener('resize', schedule)
    cancelAnimationFrame(frame)
    frame = null
  }
  const visible = new IntersectionObserver((entries) => {
    if (disposed || reducedMotion.matches || !entries.at(-1)?.isIntersecting) return stop()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    schedule()
  })
  const sync = () => {
    stop()
    visible.disconnect()
    // Discard pending entries when leaving a page or changing the motion setting.
    visible.takeRecords()
    if (!disposed && !reducedMotion.matches) visible.observe(node)
  }
  sync()
  reducedMotion.addEventListener('change', sync)
  return () => {
    disposed = true
    sync()
    reducedMotion.removeEventListener('change', sync)
  }
}

export function panorama(node) {
  return followScroll(node, ({ top, height }) => {
    node.style.setProperty('--pan', Math.min(height, Math.max(0, -top)) + 'px')
  })
}

// The trail uses a non-uniform SVG viewBox. Project the curve to the rendered
// width to keep the light round, even when the path narrows on a phone.
function projection(svg, width) {
  const path = svg.querySelector('path')
  const length = path.getTotalLength()
  return (fraction) => {
    const { x, y } = path.getPointAtLength(fraction * length)
    return 'translate(' + (x * width) / 100 + 'px,' + y + 'px)'
  }
}

// Only after advancing the actual lesson, never on a preview, a retry or a scroll.
export function celebrateStep(container, target, from, to) {
  if (reducedMotion.matches || !target.animate) return
  const svg = container.querySelector('svg.trail')
  const light = container.querySelector('.path-light')
  const at = projection(svg, svg.getBoundingClientRect().width)
  const frames = Array.from({ length: 25 }, (_, i) => at(from + ((to - from) * i) / 24))
  const travel = [...light.children].map((spark, i) =>
    spark.animate(
      { transform: frames },
      { delay: i * 48, duration: 640, easing: 'ease-in-out', fill: 'both' },
    ),
  )
  travel.push(light.animate({ opacity: [0, 1, 1, 1, 0] }, 720))
  target.classList.add('new-stop')
  const stop = () => {
    travel.forEach((effect) => effect.cancel())
    target.classList.remove('new-stop')
    reducedMotion.removeEventListener('change', stop)
    window.removeEventListener('resize', stop)
    target.removeEventListener('animationend', finish)
  }
  const finish = (event) => {
    if (event.animationName === 'new-stop') stop()
  }
  target.addEventListener('animationend', finish)
  reducedMotion.addEventListener('change', stop)
  window.addEventListener('resize', stop)
  return stop
}

export function followTrail(svg) {
  const light = svg.parentElement.querySelector('.path-light')
  const sparks = [...light.children]
  let at, lastWidth, previous, timer
  const stop = followScroll(svg, ({ top, width, height }) => {
    const y = innerHeight * 0.48 - top
    const from = previous
    previous = y
    if (from == null || y === from || !height || y < 0 || y > height) return
    if (lastWidth !== width) at = projection(svg, width)
    lastWidth = width
    const direction = Math.sign(y - from)
    for (const [i, spark] of sparks.entries()) {
      spark.style.transform = at((y - direction * i * 13) / height)
    }
    light.classList.add('moving')
    clearTimeout(timer)
    timer = setTimeout(() => light.classList.remove('moving'), 220)
  })
  return () => {
    stop()
    clearTimeout(timer)
    light.classList.remove('moving')
  }
}

// Let the selection move from its old button without ever moving the button itself.
export function useGlide(page) {
  const group = useRef(null)
  const previous = useRef(null)
  useLayoutEffect(() => {
    const active = group.current.querySelector('[aria-current]')
    const last = previous.current
    previous.current = active
    if (!active || !last || reducedMotion.matches || !active.offsetWidth) return
    const x = last.offsetLeft - active.offsetLeft + (last.offsetWidth - active.offsetWidth) / 2
    const y = last.offsetTop - active.offsetTop
    active.style.setProperty('--glide', 'translate(' + x + 'px,' + y + 'px)')
    const clear = () => active.style.removeProperty('--glide')
    const finish = (event) => {
      if (event.animationName === 'bankly-glide') clear()
    }
    active.addEventListener('animationend', finish)
    reducedMotion.addEventListener('change', clear)
    return () => {
      active.removeEventListener('animationend', finish)
      reducedMotion.removeEventListener('change', clear)
      clear()
    }
  }, [page])
  return group
}
