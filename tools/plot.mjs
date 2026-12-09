// 形の確認用: node tools/plot.mjs <json> <png>
import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'
const d = JSON.parse(readFileSync(process.argv[2], 'utf8'))
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 860, height: 420 } })
await p.setContent('<canvas id=c width=860 height=420></canvas>')
await p.evaluate(d => {
  const g = document.getElementById('c').getContext('2d'), S = 165, W = 410
  g.fillStyle = '#fff'; g.fillRect(0, 0, 860, 420)
  const col = { plush: '#d99aaa', claw0: '#2b6fbe', claw1: '#2aaa6e', claw2: '#be7828' }
  for (const [ix, ox] of [['x', 5], ['z', 435]]) {
    g.strokeStyle = '#000'; g.beginPath(); g.moveTo(ox, 400); g.lineTo(ox + W, 400); g.stroke()
    for (const s of d) { g.globalAlpha = .6; g.fillStyle = col[s.kind]; g.beginPath(); g.arc(ox + (s[ix] + (ix === 'x' ? 1.2 : 1)) * S, 400 - s.y * S, s.r * S, 0, 7); g.fill(); g.globalAlpha = 1; g.strokeStyle = '#000'; g.lineWidth = .5; g.stroke() }
  }
}, d)
await p.screenshot({ path: process.argv[3] }); await b.close()
