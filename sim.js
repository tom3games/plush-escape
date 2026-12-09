// 物理の本体。DOM なし（ブラウザと node の検査で同じものを回す）。cannon-es 0.20.0
// 単位はメートル風。x=右 y=上 z=手前（カメラ側）。ぬいぐるみは胴・頭・手2・足2の7つの剛体、爪は3本（関節＋力に上限のあるモーター）
import * as C from './lib/cannon-es.js?v=1'

export const P = {
  gravity: -9.8,
  dt: 1 / 120,
  // 爪
  clawN: 4, loosenEvery: 2.8, loosenFirst: 1.5, loosenDur: 0.65, loosenOpen: 33, loosenGrip: 0.5, clawR0: 0.64, clawA: 0.62, clawB: 0.42, clawBend: 62, phi0: 78, phiTarget: 125, pivotDrop: 0.7,
  clawRad: 0.04, grip: 90, gripSpeed: 5.5, gripKp: 200, gripKd: 10, clawMass: 4,
  // 入力
  jMax: 3.4,
  // 1プレイ
  carryT: 14, hubX0: 0.5, hubX1: -0.8, hubY: 2.3, hubDrop: 1.25,
  holdLD: 0.7, holdAD: 0.85, freeLD: 0.12, freeAD: 0.15, clawFric: 1.0, lever: 0.1, plushAD: 0.35, fric: 0.9, cStiff: 3e6, cRelax: 4,
}

const V = (x, y, z) => new C.Vec3(x, y, z)
const GP = 1, GC = 2, GW = 4   // plush, claw, world

export function create(opt = {}) {
  const p = { ...P, ...opt }
  const rng = opt.rng || Math.random
  const world = new C.World({ gravity: V(0, p.gravity, 0) })
  world.allowSleep = false
  world.defaultContactMaterial.friction = p.fric
  world.defaultContactMaterial.restitution = 0.05
  world.solver.iterations = 14
  world.solver.tolerance = 1e-4
  const mPlush = new C.Material('plush'), mClaw = new C.Material('claw'), mWorld = new C.Material('world')
  world.addContactMaterial(new C.ContactMaterial(mPlush, mClaw, { friction: p.clawFric, restitution: 0.02, contactEquationStiffness: p.cStiff, contactEquationRelaxation: p.cRelax }))
  world.addContactMaterial(new C.ContactMaterial(mPlush, mWorld, { friction: 0.6, restitution: 0.15 }))

  // 筐体（見えない壁）。床の穴＝景品口は x<-0.45 かつ z>-0.3
  const wall = (hx, hy, hz, x, y, z) => { const b = new C.Body({ mass: 0, material: mWorld, collisionFilterGroup: GW, collisionFilterMask: GP }); b.addShape(new C.Box(V(hx, hy, hz)), V(0, 0, 0)); b.position.set(x, y, z); world.addBody(b); return b }
  wall(0.775, 0.1, 0.8, 0.325, -0.1, 0.1)          // 床の本体 x∈[-0.45,1.1]
  wall(0.325, 0.1, 0.2, -0.775, -0.1, -0.5)        // 床の奥の細い所 x∈[-1.1,-0.45] z∈[-0.7,-0.3]
  wall(0.05, 3, 0.8, 1.15, 1.5, 0.1); wall(0.05, 3, 0.8, -1.15, 1.5, 0.1)
  wall(1.2, 3, 0.05, 0, 1.5, -0.75); wall(1.2, 3, 0.05, 0, 1.5, 0.85)

  // ---- ぬいぐるみ ----
  const plushY = p.hubY - p.hubDrop
  const parts = {}
  const mk = (name, mass, pos, shapes) => {
    const b = new C.Body({ mass: 0, material: mPlush, type: C.Body.KINEMATIC, collisionFilterGroup: GP, collisionFilterMask: GC | GW, linearDamping: 0.12, angularDamping: p.plushAD })
    for (const [r, x, y, z] of shapes) b.addShape(new C.Sphere(r), V(x, y, z))
    b.position.set(pos[0], pos[1], pos[2]); b.userMass = mass; world.addBody(b); parts[name] = b; return b
  }
  const px = p.hubX0
  mk('torso', 1.6, [px, plushY, 0], [[0.34, 0, 0, 0], [0.3, 0, 0.2, 0], [0.28, 0, -0.16, 0]])
  mk('head', 0.6, [px, plushY + 0.6, 0], [[0.25, 0, 0, 0]])
  for (const s of [-1, 1]) {
    const nm = s < 0 ? 'armL' : 'armR'
    mk(nm, 0.18, [px + s * 0.34, plushY + 0.26, 0], [[0.1, 0, 0, 0], [0.09, 0, -0.12, 0], [0.085, 0, -0.24, 0]])
    const ln = s < 0 ? 'legL' : 'legR'
    mk(ln, 0.24, [px + s * 0.16, plushY - 0.3, 0], [[0.12, 0, 0, 0], [0.11, 0, -0.13, 0], [0.1, 0, -0.26, 0]])
  }
  const T = parts.torso
  const cone = (a, pa, b, pb, axis, ang, tw) => world.addConstraint(new C.ConeTwistConstraint(a, b, { pivotA: pa, pivotB: pb, axisA: axis, axisB: axis, angle: ang, twistAngle: tw, collideConnected: false, maxForce: 1e4 }))
  cone(T, V(0, 0.4, 0), parts.head, V(0, -0.2, 0), V(0, 1, 0), 0.9, 0.7)
  cone(T, V(-0.34, 0.26, 0), parts.armL, V(0, 0, 0), V(0, -1, 0), 1.9, 0.5)
  cone(T, V(0.34, 0.26, 0), parts.armR, V(0, 0, 0), V(0, -1, 0), 1.9, 0.5)
  cone(T, V(-0.16, -0.3, 0), parts.legL, V(0, 0, 0), V(0, -1, 0), 1.3, 0.4)
  cone(T, V(0.16, -0.3, 0), parts.legR, V(0, 0, 0), V(0, -1, 0), 1.3, 0.4)

  // ---- アームと爪 ----
  const hub = new C.Body({ mass: 0, type: C.Body.KINEMATIC, collisionFilterGroup: 0, collisionFilterMask: 0 })
  hub.position.set(p.hubX0, p.hubY, 0); world.addBody(hub)
  const claws = []
  const rad = d => d * Math.PI / 180
  for (let i = 0; i < p.clawN; i++) {
    // 前の左右と後ろ（正面から顔が見えるように）。0 は +z（手前）
    const alpha = rad([-45, 45, 135, -135][i])
    const radv = V(Math.sin(alpha), 0, Math.cos(alpha)), up = V(0, 1, 0)
    const zloc = radv.cross(up) // 指の局所 z（= -接線）
    // 局所 x=radv, y=up, z=zloc の回転
    const m = [radv.x, up.x, zloc.x, radv.y, up.y, zloc.y, radv.z, up.z, zloc.z]
    const qF = new C.Quaternion(); matToQuat(m, qF)
    const b = new C.Body({ mass: p.clawMass, material: mClaw, collisionFilterGroup: GC, collisionFilterMask: GP, linearDamping: 0.05, angularDamping: 0.2 })
    // 指の形（ピボット原点・(radial, up) 平面）。向きは下向きに φ
    const f0 = rad(p.phi0), f1 = f0 + rad(p.clawBend)
    const pts = []
    const seg = (len, phi, start) => { const n = Math.ceil(len / 0.045); for (let k = 0; k <= n; k++) { const s = (k / n) * len; pts.push([start[0] + Math.cos(phi) * s, start[1] - Math.sin(phi) * s]) } return [start[0] + Math.cos(phi) * len, start[1] - Math.sin(phi) * len] }
    const e1 = seg(p.clawA, f0, [0, 0]); seg(p.clawB, f1, e1)
    for (const [x, y] of pts) b.addShape(new C.Sphere(p.clawRad), V(x, y, 0))
    b.quaternion.copy(qF)
    const pivotW = V(p.hubX0 + radv.x * p.clawR0, p.hubY - p.pivotDrop, radv.z * p.clawR0)
    b.position.copy(pivotW); world.addBody(b)
    const pivotA = V(radv.x * p.clawR0, -p.pivotDrop, radv.z * p.clawR0)
    const hinge = new C.HingeConstraint(hub, b, { pivotA, axisA: zloc, pivotB: V(0, 0, 0), axisB: V(0, 0, 1), collideConnected: false, maxForce: 1e6 })
    world.addConstraint(hinge)
    claws.push({ zl: zloc.clone(), b, hinge, qF, qFinv: new C.Quaternion(qF.x, qF.y, qF.z, qF.w).inverse(), target: rad(p.phiTarget - p.phi0), angle: 0, open: false, touch: 0, alpha })
  }
  // 接触の記録
  const ctSet = new Set()
  world.addEventListener('postStep', () => {
    for (const c of claws) c.touch = 0
    for (const cn of world.contacts) {
      const a = cn.bi, bb = cn.bj
      for (const c of claws) if ((a === c.b || bb === c.b) && cn.ri) c.touch++
    }
  })

  const S = {
    p, world, parts, hub, claws, t: 0, phase: 'hold', free: 0, result: null, flicks: 0, escapeT: null, maxOpen: 0, rng,
    live: false, loosen: 0, loosenN: 0, loosenSide: -1,
    // フリック。dx,dy: ワールドの向き（長さ不問）、k: 0..1 の強さ、(wx,wy): 指を置いた所のワールド座標
    flick(dx, dy, k, wx, wy) {
      if (!S.live || S.result) return
      const l = Math.hypot(dx, dy); if (l < 1e-6) return
      k = Math.max(0, Math.min(1, k))
      const J = p.jMax * k, jx = dx / l * J, jy = dy / l * J
      const t = parts.torso
      let rx = wx - t.position.x, ry = wy - t.position.y
      const rl = Math.hypot(rx, ry), cap = p.lever; if (rl > cap) { rx *= cap / rl; ry *= cap / rl }
      t.applyImpulse(V(jx, jy, 0), V(rx, ry, 0))
      // いちばん近い部位も振られる（手足・頭が暴れて見える）
      let best = null, bd = 9
      for (const k2 of ['head', 'armL', 'armR', 'legL', 'legR']) { const b = parts[k2]; const d = Math.hypot(b.position.x - wx, b.position.y - wy); if (d < bd) { bd = d; best = b } }
      if (best) best.applyImpulse(V(jx * 0.5, jy * 0.5, 0), V(0, 0, 0))
      S.flicks++
      S.lastFlick = { t: S.t, k }
    },
    go() { // 掴んだまま、ぬいぐるみを動ける物にする
      for (const k in parts) { const b = parts[k]; b.type = C.Body.DYNAMIC; b.mass = b.userMass; b.updateMassProperties(); b.velocity.set(0, 0, 0); b.angularVelocity.set(0, 0, 0); b.wakeUp() }
      S.live = true; S.phase = 'carry'; S.t = 0
    },
    goTitle() { S.go(); S.phase = 'title' },
    start() { S.phase = 'carry'; S.t = 0; S.flicks = 0; S.free = 0; S.result = null },
    step(dt = p.dt) {
      const live = S.live
      // 持ち直しの緩み（爪がゆっくり開いて、また握り直す。見えて聞こえる周期。0..1）
      if (live && S.phase === 'carry') {
        const u = S.t - p.loosenFirst
        const ph = u < 0 ? -1 : u % p.loosenEvery
        const up = 0.15, dn = 0.2, hold = p.loosenDur - up - dn
        S.loosen = ph < 0 || ph > p.loosenDur ? 0 : ph < up ? ph / up : ph < up + hold ? 1 : 1 - (ph - up - hold) / dn
        S.loosenN = u < 0 ? 0 : Math.floor(u / p.loosenEvery) + 1
        S.loosenSide = S.loosenN % 2 ? -1 : 1
      } else S.loosen = 0
      // 爪の駆動（力に上限のある P 制御）
      for (const c of claws) {
        const q = c.b.quaternion
        const rel = new C.Quaternion(); c.qFinv.mult(q, rel)
        // 局所 z まわりに -Δφ 回転している
        const ang = -2 * Math.atan2(rel.z, rel.w)
        c.angle = ang
        const lc = Math.sin(c.alpha) * S.loosenSide > 0 ? S.loosen : 0
        c.lc = lc
        const tgt = c.open ? -rad(45) : c.target - lc * rad(p.loosenOpen)
        // 力に上限のある駆動: トルク = clamp(kp*(目標-角度) - kd*角速度, ±grip)。接触の反作用が上限を超えると指は押し開けられる
        const wz = c.b.angularVelocity.dot(c.zl) // 局所 z まわりの角速度（閉じる向きは負）
        let tq = p.gripKp * (tgt - ang) - p.gripKd * (-wz)
        const lim = c.open ? p.grip * 1.6 : p.grip * (1 - lc * (1 - p.loosenGrip))
        tq = Math.max(-lim, Math.min(lim, tq))
        c.b.torque.x += -c.zl.x * tq; c.b.torque.y += -c.zl.y * tq; c.b.torque.z += -c.zl.z * tq
      }
      // 運び（等速に近い緩急）
      if (live && S.phase === 'carry') {
        const u = Math.min(1, S.t / p.carryT), e = u * u * (3 - 2 * u)
        const x = p.hubX0 + (p.hubX1 - p.hubX0) * e
        hub.velocity.set((x - hub.position.x) / dt, 0, 0)
        hub.position.x = x
        // 爪の根元は hub に付いてくる（ハブは運動学的）
        if (u >= 1) { S.phase = 'release'; for (const c of claws) c.open = true; S.releaseT = S.t }
      } else hub.velocity.set(0, 0, 0)
      // 爪に挟まれている間は布と綿が揺れを吸う（挟みの強さに応じた減衰）。緩んだ瞬間は吸わない
      if (live) {
        const held = S.touching > 0 ? 1 - S.loosen : 0
        for (const k of ['torso', 'head']) { const b = parts[k]; b.linearDamping = p.freeLD + (p.holdLD - p.freeLD) * held; b.angularDamping = p.freeAD + (p.holdAD - p.freeAD) * held }
      }
      world.step(dt)
      if (live) {
        if (S.phase !== 'title') S.t += dt
        S.update()
      }
    },
    // 状態の判定: 爪との接触・脱出・負け
    update() {
      if (S.phase === 'title') return
      const T = parts.torso
      const touching = claws.reduce((n, c) => n + (c.touch > 0 ? 1 : 0), 0)
      S.touching = touching
      // 開き（各爪の開きの最大・指がどれだけ押し開けられたか）
      let op = 0; for (const c of claws) op = Math.max(op, c.target - c.angle); S.openMax = Math.max(S.openMax || 0, op)
      const hubDist = Math.hypot(T.position.x - hub.position.x, T.position.y - (hub.position.y - p.hubDrop))
      S.hubDist = hubDist
      if (touching === 0) S.free += S.p.dt; else S.free = 0
      if (!S.result) {
        const falling = T.position.y < hub.position.y - 1.2
        if (T.position.y < -0.4) S.result = { win: false, why: 'chute', t: S.t }
        else if (S.free > 0.3 && falling && S.phase === 'carry') { S.result = { win: true, why: 'escape', t: S.t }; S.escapeT = S.t }
        else if (S.phase === 'release' && S.t > S.releaseT + 3) S.result = { win: false, why: 'chute', t: S.t }
      }
    },
  }
  return S
}

function matToQuat(m, q) {
  // m は行優先 3x3（列ベクトル = 局所軸）
  const [m11, m12, m13, m21, m22, m23, m31, m32, m33] = m
  const tr = m11 + m22 + m33
  if (tr > 0) { const s = 0.5 / Math.sqrt(tr + 1); q.w = 0.25 / s; q.x = (m32 - m23) * s; q.y = (m13 - m31) * s; q.z = (m21 - m12) * s }
  else if (m11 > m22 && m11 > m33) { const s = 2 * Math.sqrt(1 + m11 - m22 - m33); q.w = (m32 - m23) / s; q.x = 0.25 * s; q.y = (m12 + m21) / s; q.z = (m13 + m31) / s }
  else if (m22 > m33) { const s = 2 * Math.sqrt(1 + m22 - m11 - m33); q.w = (m13 - m31) / s; q.x = (m12 + m21) / s; q.y = 0.25 * s; q.z = (m23 + m32) / s }
  else { const s = 2 * Math.sqrt(1 + m33 - m11 - m22); q.w = (m21 - m12) / s; q.x = (m13 + m31) / s; q.y = (m23 + m32) / s; q.z = 0.25 * s }
}

// 握る→動ける にする準備（爪が閉じ切るまでぬいぐるみは動かない物として回す）
export function settle(S, sec = 1.0) {
  for (const c of S.claws) c.open = false
  const n = Math.round(sec / S.p.dt)
  for (let i = 0; i < n; i++) S.step()
  S.go()
}
