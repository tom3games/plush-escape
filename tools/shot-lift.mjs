import '../mute-auto.mjs'
// 持ち上げの途中から始まるかを撮る（開始直後と 1.6 秒後）。node tools/shot-lift.mjs
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
const ROOT = import.meta.dirname + '/..'
const PORT = 5949
const server = spawn(process.execPath, ['server.mjs'], { cwd: ROOT, env: { ...process.env, PORT: String(PORT) } })
await new Promise(r => setTimeout(r, 500))
const b = await chromium.launch({ args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })).newPage()
await p.goto(`http://localhost:${PORT}/`); await p.waitForFunction(() => window.__plushReady)
const y = () => p.evaluate(() => ({ t: +plush.S.t.toFixed(2), torsoY: +plush.S.parts.torso.position.y.toFixed(3) }))
await p.evaluate(() => plush.startPlay()); await p.waitForTimeout(150)
console.log('開始直後', JSON.stringify(await y())); await p.screenshot({ path: ROOT + '/shots/lift-0.png' })
await p.waitForTimeout(1900)
console.log('2秒後', JSON.stringify(await y())); await p.screenshot({ path: ROOT + '/shots/lift-2.png' })
await b.close(); server.kill()
