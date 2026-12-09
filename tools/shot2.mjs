import '../mute-auto.mjs'
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
const ROOT = import.meta.dirname + '/..'
const PORT = 5947
const server = spawn(process.execPath, ['server.mjs'], { cwd: ROOT, env: { ...process.env, PORT: String(PORT) } })
await new Promise(r => setTimeout(r, 500))
const b = await chromium.launch({ args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })).newPage()
await p.goto(`http://localhost:${PORT}/`); await p.waitForFunction(() => window.__plushReady)
const swipe = (sx, sy, dx, dy, ms) => p.evaluate((args) => new Promise(res => { const [sx, sy, dx, dy, ms] = args, c = document.getElementById('gl'); const ev = (t, x, y) => c.dispatchEvent(new PointerEvent(t, { pointerId: 1, clientX: x, clientY: y, bubbles: true, isPrimary: true })); ev('pointerdown', sx, sy); let i = 0; const tick = () => { i++; ev('pointermove', sx + dx * i / 5, sy + dy * i / 5); if (i < 5) setTimeout(tick, ms / 5); else { ev('pointerup', sx + dx, sy + dy); res() } }; setTimeout(tick, ms / 5) }), [sx, sy, dx, dy, ms])
await p.evaluate(() => plush.startPlay()); await p.waitForTimeout(1800)
const info = () => p.evaluate(() => { const S = plush.S, T = S.parts.torso, v = new plush.THREE.Vector3(T.position.x, T.position.y, T.position.z).project(plush.camera); return { t: S.t, loosenN: S.loosenN, loosen: S.loosen, x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, dxs: T.position.x - S.hub.position.x, st: plush.G.state } })
let lastN = 0, shot = 0, fire = []
for (let i = 0; i < 700; i++) {
  const s = await info(); if (s.st !== 'play') break
  if (s.loosenN > lastN && s.loosen > 0) { lastN = s.loosenN; fire = [s.t + 0.18, s.t + 0.4]; if (shot < 1 && s.loosen > .9) { await p.screenshot({ path: ROOT + '/shots/s-loosen.png' }); shot++ } }
  if (fire.length && s.t >= fire[0]) { fire.shift(); const side = Math.sign(s.dxs) || 1; await swipe(s.x, s.y, side * 130, -25, 60); if (shot === 1) { await p.screenshot({ path: ROOT + '/shots/s-flick.png' }); shot++ } } else await p.waitForTimeout(25)
}
await p.waitForTimeout(700)
console.log(await p.evaluate(() => JSON.stringify(plush.S.result)))
await p.screenshot({ path: ROOT + '/shots/s-escape.png' })
await p.waitForTimeout(1300); await p.screenshot({ path: ROOT + '/shots/s-win-res.png' })
await p.evaluate(() => plush.startPlay()); await p.waitForTimeout(300); await p.evaluate(() => { plush.S.t = plush.P.carryT - 0.3 }); await p.waitForTimeout(2700); await p.screenshot({ path: ROOT + '/shots/s-lose.png' })
await p.waitForTimeout(2200); await p.screenshot({ path: ROOT + '/shots/s-lose-res.png' })
await b.close(); server.kill()
