import { create } from '../sim.js'
const S = create({ grip: 4 })
for (const o of S.claws) o.open = false
const c = S.claws[0]
for (let i = 0; i < 60; i++) {
  S.step()
  if (i % 8 === 7) { const rel = new c.qF.constructor(); c.qFinv.mult(c.b.quaternion, rel); const wl = c.qFinv.vmult(c.b.angularVelocity); console.log(i, 'rel', rel.toArray().map(v => v.toFixed(2)).join(','), 'wLocal', wl.toArray().map(v => v.toFixed(2)).join(','), 'pos', c.b.position.toArray().map(v=>v.toFixed(2)).join(',')) }
}
