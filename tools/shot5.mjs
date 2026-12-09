// 抜けて山へ転がり込む所と、共有画像を撮る。node tools/shot5.mjs [出力先]
import '../mute-auto.mjs'
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { writeFileSync } from 'node:fs'
const ROOT = import.meta.dirname + '/..', OUT = process.argv[2] || ROOT + '/shots'
const server = spawn(process.execPath, ['server.mjs'], { cwd: ROOT, env: { ...process.env, PORT: '5946' } })
await new Promise(r => setTimeout(r, 500))
const b = await chromium.launch({ args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const p = await (await b.newContext({ locale: 'ja-JP', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })).newPage()
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()) })
await p.goto(`http://localhost:5946/?lang=ja`); await p.waitForFunction(() => window.__plushReady)
await p.evaluate(() => plush.startPlay()); await p.waitForTimeout(2500)
// 爪をむりやり開いて落とす（抜けた場面の再現）
await p.evaluate(() => { for (const c of plush.S.claws) c.open = true })
const t0 = Date.now()
for (let i = 0; i < 8; i++) { await p.waitForTimeout(350); await p.screenshot({ path: OUT + `/r-${i}.png` }) }
await p.waitForFunction(() => window.__plushShot, null, { timeout: 15000 })
const data = await p.evaluate(() => plush.G.shot.toDataURL('image/png'))
writeFileSync(OUT + '/r-share.png', Buffer.from(data.split(',')[1], 'base64'))
await p.waitForTimeout(600); await p.screenshot({ path: OUT + '/r-res.png' })
console.log('result', await p.evaluate(() => JSON.stringify(plush.S.result)), 'ms', Date.now() - t0, 'errs', errs)
await b.close(); server.kill()
