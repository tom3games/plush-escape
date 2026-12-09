import { create } from '../sim.js'
import { dumpShapes } from './dump.mjs'
const opt = JSON.parse(process.argv[2] || '{}')
const S = create(opt)
if (opt.iter) S.world.solver.iterations = opt.iter
if (opt.dt) S.p.dt = opt.dt
for (const o of S.claws) o.open = false
let w = 0, end = 0
const n = Math.round(1.0 / S.p.dt)
for (let i = 0; i < n; i++) {
  S.step(S.p.dt)
  const d = dumpShapes(S); let worst = 0
  for (const a of d) if (a.kind === 'plush') for (const b of d) if (b.kind !== 'plush') { const pen = a.r + b.r - Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z); if (pen > worst) worst = pen }
  w = Math.max(w, worst); end = worst
}
console.log(process.argv[2], 'max', w.toFixed(3), 'end', end.toFixed(3), 'ang', S.claws.map(c => (c.angle * 180 / Math.PI).toFixed(0)).join(' '))
