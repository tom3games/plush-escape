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
await p.evaluate(() => { plush.startPlay(); for (let i = 0; i < 1620; i++) plush.S.step() }); await p.waitForTimeout(3600); await p.screenshot({ path: ROOT + '/shots/s-lose-a.png' }); await p.waitForTimeout(1800); await p.screenshot({ path: ROOT + '/shots/s-lose-b.png' })
await b.close(); server.kill()
