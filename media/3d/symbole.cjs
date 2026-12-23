// Zeichnet die sechs Symbole des Kleiderschranks mit den Materialien des Spiels.
// Aufruf: Vorschau starten (npx vite preview --port 3413), dann node symbole.cjs 3413. Braucht playwright und PIL (python3).
const { chromium } = require('playwright')
const fs = require('fs')
const { execFileSync } = require('child_process')
const views = {
  muetze: [[-0.9, 0.55, 2.4], [0, 1.74, 0], 1.0],
  brille: [[-0.8, 0.35, 2.4], [0.02, 1.27, 0.24], 1.2],
  hoerer: [[-2.2, 0.35, 1.5], [0, 1.36, -0.05], 1.3],
  helm: [[-1.0, 0.6, 2.4], [0, 1.6, 0.05], 1.2],
  bollenhut: [[-0.8, 0.8, 2.4], [0, 1.72, 0], 1.32],
  krone: [[-0.7, 0.75, 2.4], [0, 1.72, 0], 0.86],
}
;(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const p = await b.newPage({ viewport: { width: 400, height: 400 } })
  p.on('pageerror', (e) => console.log(e.stack))
  await p.addInitScript(() => localStorage.setItem('bankly.de.v1', JSON.stringify({ started: true, introduced: true, startAnimation: false, runner: { coins: 9000, level: 0 } })))
  await p.goto('http://127.0.0.1:' + process.argv[2] + '/?lernen')
  await p.waitForTimeout(300)
  await p.evaluate(() => [...document.querySelectorAll('button')].find((b) => /^Üben/.test(b.textContent.trim()))?.click())
  await p.click('.run-promo')
  await p.waitForSelector('.lauf.menu')
  const out = await p.evaluate((views) => {
    window.requestAnimationFrame = () => 0
    const st = document.querySelector('.lauf canvas').stage
    const pics = {}
    const half = (h) => {
      const e = (h >> 10) & 31
      const m = h & 1023
      return (h & 32768 ? -1 : 1) * (e ? 2 ** (e - 15) * (1 + m / 1024) : (2 ** -14 * m) / 1024)
    }
    st.setLevel(3)
    st.view = 'shop'
    for (const [name, [from, to, size]] of Object.entries(views)) {
      st.wear(name)
      st.post.render = () => {}
      for (let i = 0; i < 60; i++) st.frame(1 / 30)
      const { renderer, scene, camera, fino, look, sun } = st
      const kept = [...scene.children]
      for (const o of kept) if (!o.isLight && o !== fino.root && o !== sun.target && o !== st.fill.target) o.visible = false
      for (const o of [...fino.root.children]) o.visible = false
      fino.root.rotation.y = 0
      fino.root.position.set(0, 0, 0)
      fino.cap.identity()
      fino.hat.frame(fino.cap)
      const N = 384
      const target = new st.post.main.constructor(N, N, { type: 1016, samples: 4 })
      look.now.dir.set(-0.45, 0.62, 0.65).normalize()
      sun.position.copy(look.now.dir).multiplyScalar(20)
      sun.target.position.set(0, 0, 0)
      sun.castShadow = false
      sun.intensity = 3.6
      sun.color.set('#fff6e8')
      look.u.uSunColor.value.set(3.4, 3.2, 3)
      const d = Math.hypot(...from)
      camera.fov = (Math.atan(size / 2 / (d * 2)) * 360) / Math.PI
      camera.aspect = 1
      camera.position.set(to[0] + from[0] * 2, to[1] + from[1] * 2, to[2] + from[2] * 2)
      camera.lookAt(...to)
      camera.updateProjectionMatrix()
      look.u.uEye.value.copy(camera.position)
      renderer.setRenderTarget(target)
      renderer.setClearColor(0, 0)
      renderer.clear()
      renderer.render(scene, camera)
      const raw = new Uint16Array(N * N * 4)
      renderer.readRenderTargetPixels(target, 0, 0, N, N, raw)
      renderer.setRenderTarget(null)
      target.dispose()
      const c = document.createElement('canvas')
      c.width = c.height = N
      const g = c.getContext('2d')
      const im = g.createImageData(N, N)
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++) {
          const a = ((N - 1 - y) * N + x) * 4
          const o = (y * N + x) * 4
          const al = Math.min(1, half(raw[a + 3]))
          for (let k = 0; k < 3; k++) {
            let v = al ? half(raw[a + k]) / al : 0
            v = v < 0.7 ? v : 0.7 + 0.3 * (1 - Math.exp(-(v - 0.7) / 0.3))
            im.data[o + k] = 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)
          }
          im.data[o + 3] = al * 255
        }
      g.putImageData(im, 0, 0)
      pics[name] = c.toDataURL('image/png')
      for (const o of kept) o.visible = true
      sun.castShadow = true
    }
    return pics
  }, views)
  await b.close()
  for (const [name, url] of Object.entries(out)) {
    fs.writeFileSync(`${__dirname}/${name}.png`, Buffer.from(url.split(',')[1], 'base64'))
    execFileSync(process.env.PYTHON || 'python3', ['-c', `from PIL import Image; Image.open('${__dirname}/${name}.png').resize((192,192), Image.LANCZOS).save('${__dirname}/../../public/lauf/${name}.webp', quality=88, method=6)`])
    fs.unlinkSync(`${__dirname}/${name}.png`)
  }
})()
