import { create } from '../sim.js'
const S = create()
for (const c of S.claws) c.open = false
for (let i = 0; i < 120; i++) { S.step(); if (i%12===0) console.log((i/120).toFixed(2), S.claws.map(c => (c.angle*180/Math.PI).toFixed(1)+'/'+c.touch).join(' '), S.claws[0].b.position.y.toFixed(2)) }
