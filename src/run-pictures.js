import { ImageBitmapLoader, LinearFilter, NoColorSpace, RepeatWrapping, SRGBColorSpace, Texture, TextureLoader } from 'three'
import { runAsset } from './run-assets'

// Unpacking a picture while drawing would stop everything for a moment, so the browser does it beforehand in the
// background. Older versions of Safari and Firefox cannot do that well (three.js draws the same line for its models).
const agent = navigator.userAgent
const old = (name, version) => +(agent.match(name)?.[1] ?? 99) < version
const bitmaps = typeof createImageBitmap === 'function' && !(/^((?!chrome|android).)*safari/i.test(agent) && old(/Version\/(\d+)/, 17)) && !old(/Firefox\/(\d+)/, 98)

// Pictures from public/lauf. "ready" resolves when all of them have arrived.
export function pictures() {
  const all = new Set()
  const loading = []
  // One controller per scene, so leaving it cannot cancel the next attempt.
  const loader = bitmaps ? new ImageBitmapLoader() : null
  loader?.setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })
  const load = (name, { colour = false, repeat = true, mips = true } = {}) => {
    const url = runAsset(name)
    let texture
    const job = new Promise((resolve, reject) => {
      if (!loader) return (texture = new TextureLoader().load(url, resolve, undefined, reject))
      texture = new Texture()
      texture.flipY = false
      loader.load(url, (image) => {
        // Aborting a fetch cannot stop a decode that has already started.
        if (all.has(texture)) {
          texture.image = image
          texture.needsUpdate = true
        } else image.close()
        resolve()
      }, undefined, reject)
    })
    // Only the first pictures are waited for, see "ready".
    job.catch(() => {})
    loading.push(job)
    texture.colorSpace = colour ? SRGBColorSpace : NoColorSpace
    if (repeat) texture.wrapS = texture.wrapT = RepeatWrapping
    texture.anisotropy = 8
    // Without smaller copies: only good for pictures that are never drawn smaller than they are
    if (!mips) (texture.generateMipmaps = false), (texture.minFilter = LinearFilter)
    all.add(texture)
    return texture
  }
  const drop = (texture) => {
    if (!all.delete(texture)) return
    texture.dispose()
    texture.image?.close?.()
    texture.image = null
  }
  return {
    load,
    ready: () => Promise.all(loading),
    drop,
    dispose() {
      loader?.abort()
      for (const texture of all) drop(texture)
    },
  }
}
