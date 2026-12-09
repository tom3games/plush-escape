// 技能差の測定。node tools/bots.mjs [回数] ['{"param":値}']   （物理は sim.js をそのまま回す。人の反応の遅れ・向きのぶれも入れる）
import { create, settle } from '../sim.js'
const isMain = process.argv[1].endsWith('bots.mjs')
const N = isMain ? +process.argv[2] || 20 : 1
const opt = isMain ? JSON.parse(process.argv[3] || '{}') : {}
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
const ang = (x, y, e) => { const a = Math.atan2(y, x) + e; return [Math.cos(a), Math.sin(a)] }
export const BOTS = {
  idle: () => () => null,
  // ランダムな連打: 0.12〜0.2秒おきに向きも強さも位置もばらばら
  mash: (rng) => { let next = 0; return (S) => { if (S.t < next) return null; next = S.t + 0.12 + rng() * 0.08; const [dx, dy] = ang(1, 0, rng() * 6.283); return { dx, dy, k: 0.5 + rng() * 0.5, px: (rng() - .5) * 0.5, py: (rng() - .5) * 0.5 } } },
  // 狙った操作: 爪が緩んだ瞬間（見えて聞こえる）に、緩んだ隙間のある横向き（いま寄っている側）へはじく。反応の遅れ・向きのぶれつき
  pump: (rng, o = {}) => {
    const delay = o.delay ?? 0.18, noise = o.noise ?? 0.3; let lastN = 0, fire = []
    return (S) => {
      if (S.loosenN > lastN && S.loosen > 0) { lastN = S.loosenN; fire = [S.t + delay + rng() * 0.08, S.t + delay + 0.22 + rng() * 0.08] }
      if (fire.length && S.t >= fire[0]) {
        fire.shift()
        const T = S.parts.torso, side = Math.sign(T.position.x - S.hub.position.x) || (rng() < .5 ? -1 : 1)
        const [dx, dy] = ang(side, 0.25, (rng() - .5) * 2 * noise)
        return { dx, dy, k: 1, px: 0, py: 0 }
      }
      return null
    }
  },
}
// 光った側（ゆるんだ爪の側）へはじく。遊び方の説明どおりの操作
BOTS.pumpS = (rng, o = {}) => {
  const delay = o.delay ?? 0.25, noise = o.noise ?? 0.4; let lastN = 0, fire = []
  return (S) => {
    if (S.loosenN > lastN && S.loosen > 0) { lastN = S.loosenN; fire = [S.t + delay + rng() * 0.1, S.t + delay + 0.4 + rng() * 0.1] }
    if (fire.length && S.t >= fire[0]) { fire.shift(); const [dx, dy] = ang(S.loosenSide, 0.25, (rng() - .5) * 2 * noise); return { dx, dy, k: 1, px: 0, py: 0 } }
    return null
  }
}
BOTS.pumpH = (rng) => BOTS.pump(rng, { delay: 0.28, noise: 0.6 })
BOTS.pumpL = (rng) => BOTS.pump(rng, { delay: 0.42, noise: 0.9 })
export function run(botName, seed, o = {}) {
  const rng = mulberry(seed)
  const S = create({ ...opt, rng })
  settle(S, 1.0)
  const bot = BOTS[botName](rng, o)
  let flicks = 0
  for (let i = 0; i < Math.ceil((S.p.carryT + 3.5) / S.p.dt) && !S.result; i++) {
    if (i % 4 === 0) { const f = bot(S); if (f) { const T = S.parts.torso; S.flick(f.dx, f.dy, f.k, T.position.x + (f.px || 0), T.position.y + (f.py || 0)); flicks++ } }
    S.step()
  }
  return { win: !!(S.result && S.result.win), t: S.result ? S.result.t : null, flicks, openMax: S.openMax }
}
if (isMain) {
  for (const name of Object.keys(BOTS)) {
    const rs = []; const t0 = Date.now()
    for (let s = 1; s <= N; s++) rs.push(run(name, s))
    const w = rs.filter(r => r.win)
    console.log(name.padEnd(6), 'escape', w.length + '/' + N, (100 * w.length / N).toFixed(0) + '%', 'meanT', w.length ? (w.reduce((a, r) => a + r.t, 0) / w.length).toFixed(1) : '-', 'openMax°', (rs.reduce((a, r) => a + (r.openMax || 0), 0) / N * 57.3).toFixed(0), 'ms/run', ((Date.now() - t0) / N).toFixed(0))
  }
}
