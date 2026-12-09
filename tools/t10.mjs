import { create } from '../sim.js'
const opt = JSON.parse(process.argv[2] || '{}')
const S = create(opt)
for (const o of S.claws) o.open = false
const c = S.claws[0]
for (let i = 0; i < 100; i++) {
  S.step()
  if (i % 6 === 0) {
    let worst = 0
    for (const sh of S.parts.head.shapes) { const hw = S.parts.head.position; c.b.shapes.forEach((fs, j) => { const w = c.b.pointToWorldFrame(c.b.shapeOffsets[j]); worst = Math.max(worst, 0.21 + 0.04 - w.distanceTo(hw)) }) }
    console.log(i, 'ang', (c.angle * 180 / Math.PI).toFixed(1), 'pen', worst.toFixed(3), 'w', c.hinge.motorEquation.targetVelocity.toFixed(2), 'maxF', c.hinge.motorEquation.maxForce, 'angVel', c.b.angularVelocity.length().toFixed(2))
  }
}
