import React from 'react'
import './lively.css'

// One layer of a landscape: box = x, y, width and height in the units of the whole picture. Every layer is an element of
// its own, so that the graphics chip can move it without drawing it again.
export function Layer({ of: [w, h], box: [x, y, bw, bh], name = '', style, children }) {
  const part = (a, b) => (a / b) * 100 + '%'
  return (
    <svg
      className={'layer ' + name}
      viewBox={[x, y, bw, bh].join(' ')}
      preserveAspectRatio="none"
      style={{ left: part(x, w), top: part(y, h), width: part(bw, w), height: part(bh, h), ...style }}
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}
