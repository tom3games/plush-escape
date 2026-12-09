import { BOTS, run } from './bots.mjs'
const base = BOTS.mash
BOTS.mashOut = (rng) => { const f = base(rng); return (S) => (S.loosen > 0 ? null : f(S)) }
BOTS.mashIn = (rng) => { const f = base(rng); return (S) => (S.loosen > 0 ? f(S) : null) }
BOTS.mashWeak = (rng) => { const f = base(rng); return (S) => { const r = f(S); if (r) r.k *= 0.5; return r } }
const N = 20
for (const n of ['mashOut', 'mashIn', 'mashWeak']) { const rs = []; for (let s = 1; s <= N; s++) rs.push(run(n, s)); console.log(n, rs.filter(r => r.win).length + '/' + N) }
