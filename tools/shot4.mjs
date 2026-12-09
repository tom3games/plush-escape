// 背景・暴れ・負け（本当に落ちるまで）を撮る。node tools/shot4.mjs [出力先]
import '../mute-auto.mjs'
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
const ROOT = import.meta.dirname + '/..', OUT = process.argv[2] || ROOT + '/shots'
const PORT = 5948
const server = spawn(process.execPath, ['server.mjs'], { cwd: ROOT, env: { ...process.env, PORT: String(PORT) } })
await new Promise(r => setTimeout(r, 500))
const b = await chromium.launch({ args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })).newPage()
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()) })
await p.goto(`http://localhost:${PORT}/`); await p.waitForFunction(() => window.__plushReady)
await p.waitForTimeout(800); await p.screenshot({ path: OUT + '/n-title.png' })
const swipe = (sx, sy, dx, dy, ms) => p.evaluate((args) => new Promise(res => { const [sx, sy, dx, dy, ms] = args, c = document.getElementById('gl'); const ev = (t, x, y) => c.dispatchEvent(new PointerEvent(t, { pointerId: 1, clientX: x, clientY: y, bubbles: true, isPrimary: true })); ev('pointerdown', sx, sy); let i = 0; const tick = () => { i++; ev('pointermove', sx + dx * i / 5, sy + dy * i / 5); if (i < 5) setTimeout(tick, ms / 5); else { ev('pointerup', sx + dx, sy + dy); res() } }; setTimeout(tick, ms / 5) }), [sx, sy, dx, dy, ms])
const tp = () => p.evaluate(() => { const T = plush.S.parts.torso, v = new plush.THREE.Vector3(T.position.x, T.position.y, T.position.z).project(plush.camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight } })
await p.evaluate(() => plush.startPlay()); await p.waitForTimeout(1000)
await p.screenshot({ path: OUT + '/n-play.png' })
// 掴まれている間に連打して、暴れ方をコマで撮る
for (let i = 0; i < 4; i++) { const t = await tp(); await swipe(t.x, t.y, (i % 2 ? -1 : 1) * 140, -40, 50); await p.waitForTimeout(40); await p.screenshot({ path: OUT + `/n-thrash${i}.png` }) }
// 何もしないで運ばれる → 本当に景品口へ落ちたか
const r = await p.waitForFunction(() => plush.S.result, null, { timeout: 30000 }).then(h => h.jsonValue())
const T = await p.evaluate(() => { const T = plush.S.parts.torso.position; return [T.x, T.y, T.z].map(v => +v.toFixed(2)) })
console.log('result', JSON.stringify(r), 'torso', T)
await p.waitForTimeout(1200); await p.screenshot({ path: OUT + '/n-lose.png' })
await p.waitForTimeout(1500); await p.screenshot({ path: OUT + '/n-lose-res.png' })
await p.waitForFunction(() => window.__plushShot, null, { timeout: 8000 }); const { writeFileSync } = await import('node:fs'); writeFileSync(OUT + '/n-lose-share.png', Buffer.from((await p.evaluate(() => plush.G.shot.toDataURL('image/png'))).split(',')[1], 'base64'))
// 左の端（景品口の上）のカメラ
console.log('errs', errs.length, errs.slice(0, 5))
await b.close(); server.kill()
