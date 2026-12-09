import { create } from '../sim.js'
const S = create()
const items = []
for (const k in S.parts) { const b = S.parts[k]; b.shapes.forEach((sh, i) => { const w = b.pointToWorldFrame(b.shapeOffsets[i]); items.push({ n: k + i, w, r: sh.radius, g: 'p' }) }) }
S.claws.forEach((c, ci) => c.b.shapes.forEach((sh, i) => { const w = c.b.pointToWorldFrame(c.b.shapeOffsets[i]); items.push({ n: 'c' + ci + '_' + i, w, r: sh.radius, g: 'c' }) }))
for (const a of items) if (a.g === 'p') for (const b of items) if (b.g === 'c') { const pen = a.r + b.r - a.w.distanceTo(b.w); if (pen > 0) console.log(a.n, b.n, pen.toFixed(3), a.w.toArray().map(v=>v.toFixed(2)), b.w.toArray().map(v=>v.toFixed(2))) }
