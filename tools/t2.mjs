import { create } from '../sim.js'
const S = create()
const c = S.claws[0]
const tip = () => { const n = c.b.shapes.length - 1; const w = c.b.pointToWorldFrame(c.b.shapeOffsets[n]); return [w.x.toFixed(2), w.y.toFixed(2), w.z.toFixed(2)].join(',') }
console.log('pivot', c.b.position.toArray().map(v=>v.toFixed(2)), 'tip0', tip(), 'alpha', c.alpha*180/Math.PI)
for (const o of S.claws) o.open = false
for (let i = 0; i < 100; i++) S.step()
console.log('ang', c.angle*180/Math.PI, 'tip', tip(), 'q', c.b.quaternion.toArray().map(v=>v.toFixed(2)), 'qF', c.qF.toArray().map(v=>v.toFixed(2)))
