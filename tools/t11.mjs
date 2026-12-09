import { create } from '../sim.js'
const S = create()
for (const c of S.claws) { const q = c.qF; const f = v => q.vmult(v).toArray().map(x => x.toFixed(2)).join(','); const C_ = S.claws[0].qF.constructor; console.log('alpha', (c.alpha*180/Math.PI).toFixed(0), 'x->', f(new (q.vmult(new (S.hub.position.constructor)(1,0,0)).constructor)(1,0,0)), 'y->', f(new (S.hub.position.constructor)(0,1,0)), 'z->', f(new (S.hub.position.constructor)(0,0,1)), 'axisA', c.hinge.axisA.toArray().map(x=>x.toFixed(2)).join(','), 'axisB', c.hinge.axisB.toArray().join(',')) }
