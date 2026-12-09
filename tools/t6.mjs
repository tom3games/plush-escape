import { create } from '../sim.js'
const S = create({ grip: 4, gripSpeed: 2 })
for (const o of S.claws) o.open = false
const items = () => { const it = []
for (const k in S.parts) { const b = S.parts[k]; b.shapes.forEach((sh, i) => { const w = b.pointToWorldFrame(b.shapeOffsets[i]); it.push({ n: k + i, w, r: sh.radius, g: 'p' }) }) }
S.claws.forEach((c, ci) => c.b.shapes.forEach((sh, i) => { const w = c.b.pointToWorldFrame(c.b.shapeOffsets[i]); it.push({ n: 'c' + ci + '_' + i, w, r: sh.radius, g: 'c' }) })); return it }
for (let s = 0; s < 120; s++) {
  S.step()
  const it = items(); let best = null
  for (const a of it) if (a.g === 'p') for (const b of it) if (b.g === 'c') { const pen = a.r + b.r - a.w.distanceTo(b.w); if (pen > 0.02 && (!best || pen > best.pen)) best = { pen, a: a.n, b: b.n } }
  if (best) { console.log('step', s, JSON.stringify(best), 'ang', S.claws.map(c => (c.angle * 180 / Math.PI).toFixed(0)).join(' '), 'contacts', S.world.contacts.length); break }
}
