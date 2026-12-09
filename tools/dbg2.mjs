import '../mute-auto.mjs'
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
const ROOT = import.meta.dirname + '/..'
const server = spawn(process.execPath, ['server.mjs'], { cwd: ROOT, env: { ...process.env, PORT: '5944' } })
await new Promise(r => setTimeout(r, 500))
const b = await chromium.launch({ args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const p = await b.newPage({ viewport: { width: 390, height: 844 } })
await p.goto('http://localhost:5944/'); await p.waitForFunction(() => window.__plushReady)
await p.evaluate(() => plush.startPlay()); await p.waitForTimeout(500)
await p.evaluate(() => { window.__log = []; const q = plush.queue; const o = q.push.bind(q); q.push = (f) => { window.__log.push([f.dx, f.dy, f.k, f.wx, f.wy].map(v => +v.toFixed(2))); return o(f) } })
const pos = await p.evaluate(() => { const T = plush.S.parts.torso, v = new plush.THREE.Vector3(T.position.x, T.position.y, T.position.z).project(plush.camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, tx: T.position.x, ty: T.position.y } })
console.log(pos)
for (const ms of [60, 120]) { await p.mouse.move(pos.x, pos.y); await p.mouse.down(); for (let i = 1; i <= 5; i++) { await p.mouse.move(pos.x + 130 * i / 5, pos.y - 20 * i / 5); await p.waitForTimeout(ms / 5) } await p.mouse.up(); await p.waitForTimeout(300) }
console.log(JSON.stringify(await p.evaluate(() => window.__log)), 'fps', await p.evaluate(() => 'n/a'))
await b.close(); server.kill()
