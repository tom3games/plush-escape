import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
const ROOT = import.meta.dirname + '/..'
const server = spawn(process.execPath, ['server.mjs'], { cwd: ROOT, env: { ...process.env, PORT: '5932' } })
await new Promise(r => setTimeout(r, 500))
const b = await chromium.launch({ args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const p = await b.newPage(); p.on('pageerror', e => console.log('pageerror', e.message)); p.on('console', m => console.log('console', m.type(), m.text().slice(0, 300))); p.on('requestfailed', r => console.log('reqfail', r.url()))
await p.goto('http://localhost:5932/?dev=1'); await p.waitForTimeout(6000)
console.log(await p.evaluate(() => JSON.stringify(window.__errs)))
await b.close(); server.kill()
