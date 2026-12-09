import { create } from '../sim.js'
import { dumpShapes } from './dump.mjs'
const S = create()
for (const o of S.claws) o.open = false
for (let i = 0; i < 120; i++) {
  S.step()
  if (i % 12 === 11) {
    const d = dumpShapes(S); let worst = 0
    for (const a of d) if (a.kind === 'plush') for (const b of d) if (b.kind !== 'plush') { const pen = a.r + b.r - Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z); if (pen > worst) worst = pen }
    console.log((i / 120).toFixed(2), 'maxPen', worst.toFixed(3), 'ang', S.claws.map(c => (c.angle * 180 / Math.PI).toFixed(0)).join(' '), 'contacts', S.world.contacts.length)
  }
}
