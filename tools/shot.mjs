import '../mute-auto.mjs'
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
const ROOT = import.meta.dirname + '/..'
mkdirSync(ROOT + '/shots', { recursive: true })
const PORT = 5931
const server = spawn(process.execPath, ['server.mjs'], { cwd: ROOT, env: { ...process.env, PORT: String(PORT) } })
await new Promise(r => setTimeout(r, 500))
const b = await chromium.launch({ args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
const p = await ctx.newPage(); const errs = []
p.on('pageerror', e => errs.push('pageerror ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text()) })
await p.goto(`http://localhost:${PORT}/?dev=1`); await p.waitForFunction(() => window.__plushReady, null, { timeout: 30000 })
await p.waitForTimeout(800)
await p.screenshot({ path: ROOT + '/shots/s-title.png' })
await p.evaluate(() => window.plush.startPlay())
await p.waitForTimeout(1500)
await p.screenshot({ path: ROOT + '/shots/s-play1.png' })
console.log(await p.evaluate(() => JSON.stringify({ t: plush.S.t, phase: plush.S.phase, torso: plush.S.parts.torso.position, errs: window.__errs })))
console.log('errs', errs)
await b.close(); server.kill()
