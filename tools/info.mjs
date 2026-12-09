// 描画の数（draw call・三角形）を数える。node tools/info.mjs
import '../mute-auto.mjs'
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
const ROOT = import.meta.dirname + '/..'
const server = spawn(process.execPath, ['server.mjs'], { cwd: ROOT, env: { ...process.env, PORT: '5949' } })
await new Promise(r => setTimeout(r, 500))
const b = await chromium.launch({ args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage()
await p.goto('http://localhost:5949/'); await p.waitForFunction(() => window.__plushReady); await p.waitForTimeout(500)
console.log(await p.evaluate(() => JSON.stringify({ calls: plush.renderer.info.render.calls, tris: plush.renderer.info.render.triangles, geos: plush.renderer.info.memory.geometries, tex: plush.renderer.info.memory.textures })))
await b.close(); server.kill()
