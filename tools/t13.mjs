import { create, settle } from '../sim.js'
import { BOTS } from './bots.mjs'
const seed = +process.argv[2] || 1, name = process.argv[3] || 'mash'
let a = seed; const rng = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
const S = create({ rng, ...JSON.parse(process.argv[4]||'{}') }); settle(S, 1.0)
const bot = BOTS[name](rng)
for (let i = 0; i < 14 * 120 && !S.result; i++) {
  if (i % 4 === 0) { const f = bot(S); if (f) { const T = S.parts.torso; S.flick(f.dx, f.dy, f.k, T.position.x + (f.px || 0), T.position.y + (f.py || 0)) } }
  S.step()
  if (i % 30 === 0) { const T = S.parts.torso; const e = new T.quaternion.constructor(); const up = T.quaternion.vmult(new T.position.constructor(0, 1, 0)); const hv = Math.hypot(T.velocity.x, T.velocity.y)
    console.log(S.t.toFixed(2), 'pos', T.position.x.toFixed(2), T.position.y.toFixed(2), T.position.z.toFixed(2), 'up', up.toArray().map(v => v.toFixed(2)).join(','), 'spd', hv.toFixed(2), 'claws', S.claws.map(c => (c.angle * 57.3).toFixed(0) + '/' + c.touch).join(' ')) }
}
console.log(JSON.stringify(S.result))
