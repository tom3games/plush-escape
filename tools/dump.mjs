// 形の確認用: 球の位置を JSON に出す（手前から見た x-y と 横から見た z-y）
import { create, settle } from '../sim.js'
import { writeFileSync } from 'node:fs'
export function dumpShapes(S) {
  const out = []
  const add = (b, kind) => b.shapes.forEach((sh, i) => { const o = b.shapeOffsets[i]; const w = b.pointToWorldFrame(o); out.push({ kind, x: w.x, y: w.y, z: w.z, r: sh.radius }) })
  for (const k in S.parts) add(S.parts[k], 'plush')
  S.claws.forEach((c, i) => add(c.b, 'claw' + i))
  return out
}
if (process.argv[1].endsWith('dump.mjs')) {
  const S = create(); settle(S, +process.argv[2] || 1.0)
  const steps = +process.argv[3] || 0
  for (let i = 0; i < steps; i++) S.step()
  writeFileSync(process.argv[4] || '/private/tmp/claude-501/s/439904715930/scratchpad/shapes.json', JSON.stringify(dumpShapes(S)))
}
