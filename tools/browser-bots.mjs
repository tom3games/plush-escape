// ブラウザの本物の指の入力（pointer イベント）で 無操作／連打／狙った操作 を回す。node tools/browser-bots.mjs <idle|mash|pump> <回数> <ポート>
import '../mute-auto.mjs'
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
const ROOT = import.meta.dirname + '/..'
const mode = process.argv[2] || 'pump', N = +process.argv[3] || 3, PORT = +process.argv[4] || 5940
const server = spawn(process.execPath, ['server.mjs'], { cwd: ROOT, env: { ...process.env, PORT: String(PORT) } })
await new Promise(r => setTimeout(r, 500))
const b = await chromium.launch({ args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: false })
const p = await ctx.newPage(); const errs = []
p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()) })
await p.goto(`http://localhost:${PORT}/`); await p.waitForFunction(() => window.__plushReady, null, { timeout: 30000 })
const out = []
const swipe = (sx, sy, dx, dy, ms = 70) => p.evaluate((args) => new Promise(res => { const [sx, sy, dx, dy, ms] = args, c = document.getElementById('gl'); const ev = (t, x, y) => c.dispatchEvent(new PointerEvent(t, { pointerId: 1, clientX: x, clientY: y, bubbles: true, isPrimary: true })); ev('pointerdown', sx, sy); let i = 0; const tick = () => { i++; ev('pointermove', sx + dx * i / 5, sy + dy * i / 5); if (i < 5) setTimeout(tick, ms / 5); else { ev('pointerup', sx + dx, sy + dy); res() } }; setTimeout(tick, ms / 5) }), [sx, sy, dx, dy, ms])
const info = () => p.evaluate(() => {
  const S = plush.S, T = S.parts.torso, v = new plush.THREE.Vector3(T.position.x, T.position.y, T.position.z).project(plush.camera)
  return { t: S.t, state: plush.G.state, loosenN: S.loosenN, loosen: S.loosen, x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, dxs: T.position.x - S.hub.position.x, side: S.loosenSide, result: S.result }
})
for (let run = 0; run < N; run++) {
  await p.evaluate(() => plush.startPlay())
  let lastN = 0, fire = [], rn = 0
  for (let it = 0; it < 600; it++) {
    const s = await info()
    if (s.state !== 'play') break
    if (mode === 'mash') { await swipe(s.x + (Math.random() - .5) * 80, s.y + (Math.random() - .5) * 80, Math.cos(Math.random() * 6.28) * 120, Math.sin(Math.random() * 6.28) * 120, 60); await p.waitForTimeout(40 + Math.random() * 40) }
    else if (mode === 'pump') {
      if (s.loosenN > lastN && s.loosen > 0) { lastN = s.loosenN; fire = [s.t + 0.18 + Math.random() * 0.08, s.t + 0.4 + Math.random() * 0.08] }
      if (fire.length && s.t >= fire[0]) { fire.shift(); const side = s.side; const a = (Math.random() - .5) * 0.6; await swipe(s.x, s.y, side * Math.cos(a) * 130, -Math.sin(a) * 130 - 30, 60) }
      else await p.waitForTimeout(25)
    } else await p.waitForTimeout(100)
  }
  await p.waitForTimeout(100)
  const r = await p.evaluate(() => ({ res: plush.S.result, flicks: plush.G.flicks }))
  out.push(r); console.log(mode, run, JSON.stringify(r))
}
console.log(mode, 'escape', out.filter(r => r.res && r.res.win).length + '/' + N, 'errs', JSON.stringify(errs.slice(0, 3)))
await b.close(); server.kill()
