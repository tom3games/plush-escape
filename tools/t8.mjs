import { create } from '../sim.js'
const S = create()
for (const o of S.claws) o.open = false
for (let i = 0; i < 120; i++) S.step()
const it = []
for (const k in S.parts) { const b = S.parts[k]; b.shapes.forEach((sh, i) => { const w = b.pointToWorldFrame(b.shapeOffsets[i]); it.push({ n: k + i, w, r: sh.radius, g: 'p', b }) }) }
S.claws.forEach((c, ci) => c.b.shapes.forEach((sh, i) => { const w = c.b.pointToWorldFrame(c.b.shapeOffsets[i]); it.push({ n: 'c' + ci + '_' + i, w, r: sh.radius, g: 'c', b: c.b }) }))
const pairs = new Set(S.world.contacts.map(c => c.bi.id + '-' + c.bj.id + ':' + c.si.id + '-' + c.sj.id))
let k = 0
for (const a of it) if (a.g === 'p') for (const b of it) if (b.g === 'c') { const pen = a.r + b.r - a.w.distanceTo(b.w); if (pen > 0.08 && k++ < 8) console.log(a.n, b.n, pen.toFixed(3), 'contact?', S.world.contacts.some(c => (c.bi === a.b && c.bj === b.b) || (c.bj === a.b && c.bi === b.b))) }
console.log('masses', S.parts.torso.mass, S.parts.torso.type, S.claws[0].b.mass, S.claws[0].b.invMass, S.claws[0].b.invInertia.toArray())
