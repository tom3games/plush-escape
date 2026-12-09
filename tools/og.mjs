import '../mute-auto.mjs'
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
const ROOT = import.meta.dirname + '/..'
const server = spawn(process.execPath, ['server.mjs'], { cwd: ROOT, env: { ...process.env, PORT: '5948' } })
await new Promise(r => setTimeout(r, 500))
const b = await chromium.launch({ args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const p = await (await b.newContext({ viewport: { width: 1200, height: 630 }, locale: 'ja-JP' })).newPage()
await p.goto('http://localhost:5948/?lang=ja'); await p.waitForFunction(() => window.__plushReady)
await p.evaluate(() => { document.querySelector('.bottomcol').style.display = 'none'; document.querySelector('#vTitle .top').style.display = 'none'; const t = document.getElementById('ttl'); t.style.top = '24px'; t.style.left = '0'; t.style.right = '52%'; t.style.textAlign = 'left'; t.style.paddingLeft = '48px'; document.getElementById('tT').style.fontSize = '58px'; document.getElementById('tS').style.fontSize = '22px'; document.getElementById('tK').style.fontSize = '20px' })
await p.waitForTimeout(1500)
await p.screenshot({ path: ROOT + '/og.png' })
await b.close(); server.kill()
