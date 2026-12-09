import { create } from '../sim.js'
import { dumpShapes } from './dump.mjs'
const opt = JSON.parse(process.argv[2] || '{}')
const S = create(opt)
for (const o of S.claws) o.open = false
let w = 0
for (let i = 0; i < 120; i++) {
  S.step()
  const d = dumpShapes(S); let worst = 0
  for (const a of d) if (a.kind === 'plush') for (const b of d) if (b.kind !== 'plush') { const pen = a.r + b.r - Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z); if (pen > worst) worst = pen }
  w = Math.max(w, worst)
  if (i === 119) console.log('maxPen overall', w.toFixed(3), 'end', worst.toFixed(3), 'ang', S.claws.map(c => (c.angle * 180 / Math.PI).toFixed(0)).join(' '))
}
