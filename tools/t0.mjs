import { create, settle } from '../sim.js'
const S = create()
settle(S, 1.0)
const rep = () => console.log(S.t.toFixed(2), S.phase, 'torso', S.parts.torso.position.x.toFixed(2), S.parts.torso.position.y.toFixed(2), 'claws', S.claws.map(c => (c.angle*180/Math.PI).toFixed(0)+'/'+c.touch).join(' '), 'free', S.free.toFixed(2), 'open', (S.openMax*180/Math.PI).toFixed(0), S.result ? JSON.stringify(S.result):'')
rep()
for (let i = 0; i < 16*120 && !S.result; i++) { S.step(); if (i%120===0) rep() }
rep()
