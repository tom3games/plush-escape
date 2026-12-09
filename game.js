import * as THREE from 'three'
import { create, settle, P } from './sim.js?v=4'

const $ = id => document.getElementById(id)
const TXT = window.TXT
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v) } catch (e) { return d } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) {} },
}
const q = new URLSearchParams(location.search)
let lang = q.get('lang') || store.get('plush_lang', null) || ((navigator.language || 'ja').toLowerCase().startsWith('ja') ? 'ja' : 'en')
const L = () => TXT[lang]
let muted = store.get('plush_mute', false)
const TOUCH = matchMedia('(pointer: coarse)').matches
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const lerp = (a, b, t) => a + (b - a) * t

// ---------------- 音 ----------------
Snd.def({
  swish: 'snd/swish.mp3', grunt: ['snd/grunt1.mp3', 'snd/grunt2.mp3', 'snd/grunt3.mp3', 'snd/grunt4.mp3'], squeak: ['snd/squeak1.mp3', 'snd/squeak2.mp3'],
  metal: ['snd/metal1.mp3', 'snd/metal2.mp3', 'snd/metal3.mp3'], clunk: 'snd/clunk.mp3', thud: ['snd/thud1.mp3', 'snd/thud2.mp3'], bonk: ['snd/bonk1.mp3', 'snd/bonk2.mp3'],
  ooh: 'snd/ooh.mp3', end: 'snd/end.mp3', rank: 'snd/rank.mp3', applause: 'snd/applause.mp3', order: 'snd/order.mp3', clatter: 'snd/clatter.mp3', splash: 'snd/splash1.mp3', step: ['snd/step1.mp3', 'snd/step2.mp3'],
})
Snd.muted = muted

// ---------------- 3D の土台 ----------------
const canvas = $('gl')
const mobile = TOUCH || innerWidth < 700
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, powerPreference: 'high-performance' })
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.75 : 2))
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.1
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFSoftShadowMap
const scene = new THREE.Scene()
const camera = new THREE.PerspectiveCamera(36, 0.5, 0.5, 60)

function canvasTex(w, h, draw, srgb = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t }
scene.background = canvasTex(4, 256, (g) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#1c0f3a'); gr.addColorStop(0.5, '#3a1d70'); gr.addColorStop(1, '#5a2a86'); g.fillStyle = gr; g.fillRect(0, 0, 4, 256) })
scene.fog = new THREE.Fog(0x2a1650, 16, 40)
scene.add(new THREE.HemisphereLight(0xfff0f8, 0x6a4a9a, 1.35))
const sun = new THREE.DirectionalLight(0xfff2e0, 2.3)
sun.position.set(-1.5, 6, 5); sun.castShadow = true
sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048)
Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 4, bottom: -2, near: 1, far: 20 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02
scene.add(sun); scene.add(sun.target); sun.target.position.set(0, 1, 0)
const rim = new THREE.PointLight(0xff7ab8, 12, 8); rim.position.set(0, 2.6, 1.6); scene.add(rim)

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o })
function mesh(geo, mat, x = 0, y = 0, z = 0, parent = scene, shadow = true) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m }

// ---- 筐体 ----
const cab = new THREE.Group(); scene.add(cab)
{
  const checker = canvasTex(128, 128, (g) => { g.fillStyle = '#ffe9f3'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#ffc6de'; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64) })
  checker.wrapS = checker.wrapT = THREE.RepeatWrapping; checker.repeat.set(3.5, 3)
  const floorM = std(0xffffff, { map: checker, roughness: 0.6 })
  mesh(new THREE.BoxGeometry(1.65, 0.2, 1.6), floorM, 0.375, -0.1, 0.1, cab)
  mesh(new THREE.BoxGeometry(0.75, 0.2, 0.4), floorM, -0.825, -0.1, -0.5, cab)
  // 景品口（穴）
  const holeM = std(0x120820, { roughness: 1 })
  mesh(new THREE.BoxGeometry(0.75, 0.1, 1.0), holeM, -0.825, -1.2, 0.3, cab, false)
  for (const [w, h, d, x, y, z] of [[0.04, 1.3, 1.0, -1.2, -0.65, 0.3], [0.04, 1.3, 1.0, -0.45, -0.65, 0.3], [0.75, 1.3, 0.04, -0.825, -0.65, 0.82]]) mesh(new THREE.BoxGeometry(w, h, d), std(0x2b1260), x, y, z, cab, false)
  const rimM = std(0xff3b6b, { emissive: 0xff1f55, emissiveIntensity: 0.9 })
  mesh(new THREE.BoxGeometry(0.75, 0.03, 0.03), rimM, -0.825, 0.01, 0.8, cab, false); mesh(new THREE.BoxGeometry(0.03, 0.03, 0.9), rimM, -0.45, 0.01, 0.35, cab, false); mesh(new THREE.BoxGeometry(0.03, 0.03, 0.9), rimM, -1.2, 0.01, 0.35, cab, false)
  mesh(new THREE.BoxGeometry(0.75, 0.03, 0.03), rimM, -0.825, 0.01, -0.3, cab, false)
  // 奥の壁
  const back = canvasTex(256, 256, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#7d4ad0'); gr.addColorStop(1, '#d889c9'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256)
    g.fillStyle = 'rgba(255,255,255,.16)'; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.beginPath(); g.arc(x * 36 + (y % 2) * 18 + 12, y * 36 + 14, 7, 0, 7); g.fill() }
  })
  mesh(new THREE.BoxGeometry(2.5, 3.9, 0.06), std(0xffffff, { map: back, roughness: 0.9 }), 0, 1.9, -0.78, cab, false)
  // 側面のガラスと枠
  const glassM = new THREE.MeshStandardMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.08, roughness: 0.1, metalness: 0.2, depthWrite: false })
  for (const sx of [-1.22, 1.22]) { mesh(new THREE.BoxGeometry(0.03, 3.9, 1.7), glassM, sx, 1.9, 0.06, cab, false); mesh(new THREE.BoxGeometry(0.08, 3.95, 0.08), std(0xff5fa2, { emissive: 0xff2f86, emissiveIntensity: 0.5 }), sx, 1.95, 0.88, cab, false); mesh(new THREE.BoxGeometry(0.08, 3.95, 0.08), std(0xff5fa2), sx, 1.95, -0.74, cab, false) }
  // 上の看板（電球）
  mesh(new THREE.BoxGeometry(2.6, 0.4, 1.0), std(0x2a1560), 0, 4.15, 0.1, cab, false)
  const bulbM = std(0xfff0a0, { emissive: 0xffd23f, emissiveIntensity: 1.2 })
  for (let i = 0; i < 12; i++) mesh(new THREE.SphereGeometry(0.06, 8, 6), bulbM, -1.15 + i * 0.209, 3.93, 0.62, cab, false)
  // レール
  mesh(new THREE.BoxGeometry(2.4, 0.08, 0.1), std(0x9aa2b8, { metalness: 0.7, roughness: 0.4 }), 0, 3.85, 0, cab, false)
  // 山（飾りの景品）
  const cols = [0xffd23f, 0x5fd0ff, 0xff8a3d, 0x9be36a, 0xc77dff, 0xff5fa2]
  for (let i = 0; i < 14; i++) {
    const x = 0.75 + (i % 4) * 0.12 + (i > 8 ? 0.04 : 0), z = -0.7 + Math.floor(i / 4) * 0.1, y = 0.13 + (i % 3) * 0.02 + (i > 9 ? 0.18 : 0)
    mesh(new THREE.SphereGeometry(0.12 + (i % 3) * 0.015, 14, 10), std(cols[i % cols.length], { roughness: 1 }), x, y, z, cab, true)
  }
}

// ---- ぬいぐるみの絵 ----
const furTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1400; i++) { const v = 226 + Math.random() * 29 | 0; g.fillStyle = `rgba(${v},${v - 10},${v - 6},.55)`; g.fillRect(Math.random() * w, Math.random() * h, 1, 2 + Math.random() * 2) } })
furTex.wrapS = furTex.wrapT = THREE.RepeatWrapping
const bodyM = std(0xff9fc6, { roughness: 1, map: furTex })
const bellyM = std(0xfff1dd, { roughness: 1, map: furTex })
const earInM = std(0xff6fa8, { roughness: 1 })
function faceTex(kind) {
  return canvasTex(256, 192, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.lineCap = 'round'; g.lineJoin = 'round'
    const ey = 78, ex = 70
    const dot = (x, y, r, big) => { g.fillStyle = '#1d1236'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - r * .3, y - r * .35, r * (big ? .38 : .3), 0, 7); g.fill() }
    g.fillStyle = 'rgba(255,90,130,.45)'; g.beginPath(); g.ellipse(34, 112, 18, 10, 0, 0, 7); g.ellipse(222, 112, 18, 10, 0, 0, 7); g.fill()
    g.strokeStyle = '#1d1236'; g.fillStyle = '#1d1236'; g.lineWidth = 8
    if (kind === 'calm') { dot(128 - ex, ey, 17, 1); dot(128 + ex, ey, 17, 1); g.beginPath(); g.moveTo(112, 114); g.quadraticCurveTo(128, 128, 144, 114); g.stroke() }
    else if (kind === 'strain') { g.beginPath(); g.moveTo(128 - ex - 18, ey - 12); g.lineTo(128 - ex + 14, ey); g.lineTo(128 - ex - 18, ey + 12); g.moveTo(128 + ex + 18, ey - 12); g.lineTo(128 + ex - 14, ey); g.lineTo(128 + ex + 18, ey + 12); g.stroke(); g.beginPath(); g.moveTo(102, 128); for (let i = 0; i <= 6; i++) g.lineTo(102 + i * 8.7, 128 + (i % 2 ? 7 : -7)); g.stroke() }
    else if (kind === 'panic') { g.fillStyle = '#fff'; g.lineWidth = 6; for (const sx of [-1, 1]) { g.beginPath(); g.arc(128 + sx * ex, ey, 24, 0, 7); g.fill(); g.stroke() } dot(128 - ex + 3, ey + 2, 6, 0); dot(128 + ex + 3, ey + 2, 6, 0); g.fillStyle = '#1d1236'; g.beginPath(); g.ellipse(128, 132, 15, 21, 0, 0, 7); g.fill(); g.fillStyle = '#ff6f8f'; g.beginPath(); g.ellipse(128, 142, 9, 9, 0, 0, 7); g.fill() }
    else if (kind === 'win') { g.beginPath(); g.arc(128 - ex, ey + 8, 18, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); g.beginPath(); g.arc(128 + ex, ey + 8, 18, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); g.fillStyle = '#1d1236'; g.beginPath(); g.moveTo(98, 110); g.quadraticCurveTo(128, 168, 158, 110); g.closePath(); g.fill(); g.fillStyle = '#ff6f8f'; g.beginPath(); g.ellipse(128, 134, 14, 9, 0, 0, 7); g.fill() }
    else if (kind === 'lose') { g.beginPath(); g.moveTo(128 - ex - 18, ey - 6); g.lineTo(128 - ex + 14, ey + 6); g.moveTo(128 - ex - 18, ey + 6); g.lineTo(128 - ex + 14, ey - 6); g.moveTo(128 + ex + 18, ey - 6); g.lineTo(128 + ex - 14, ey + 6); g.moveTo(128 + ex + 18, ey + 6); g.lineTo(128 + ex - 14, ey - 6); g.stroke(); g.beginPath(); g.moveTo(106, 132); g.quadraticCurveTo(128, 112, 150, 132); g.stroke() }
  })
}
const FACES = {}; for (const k of ['calm', 'strain', 'panic', 'win', 'lose']) FACES[k] = faceTex(k)
const faceM = new THREE.MeshStandardMaterial({ map: FACES.strain, transparent: true, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })

const plushRoot = new THREE.Group(); scene.add(plushRoot)
const PV = {} // 部位ごとの見た目の入れ物
{
  const mk = (n) => { const g = new THREE.Group(); plushRoot.add(g); PV[n] = g; return g }
  const t = mk('torso'); const bl = mesh(new THREE.SphereGeometry(1, 28, 20), bodyM, 0, 0.03, 0, t); bl.scale.set(0.375, 0.5, 0.35)
  const bp = mesh(new THREE.SphereGeometry(1, 20, 14), bellyM, 0, -0.04, 0.17, t); bp.scale.set(0.24, 0.3, 0.2)
  const h = mk('head'); mesh(new THREE.SphereGeometry(0.265, 28, 20), bodyM, 0, 0, 0, h)
  for (const s of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(1, 14, 10), bodyM, s * 0.17, 0.25, -0.02, h); e.scale.set(0.1, 0.12, 0.07); const ei = mesh(new THREE.SphereGeometry(1, 12, 8), earInM, s * 0.17, 0.25, 0.03, h, false); ei.scale.set(0.062, 0.08, 0.04) }
  const snout = mesh(new THREE.SphereGeometry(1, 14, 10), bellyM, 0, -0.07, 0.2, h); snout.scale.set(0.11, 0.08, 0.07)
  const fp = new THREE.Mesh(new THREE.SphereGeometry(0.275, 24, 16, Math.PI / 2 - 0.78, 1.56, Math.PI / 2 - 0.5, 1.0), faceM); h.add(fp); PV.facePatch = fp
  for (const n of ['armL', 'armR']) { const g = mk(n); mesh(new THREE.CapsuleGeometry(0.1, 0.2, 6, 12), bodyM, 0, -0.12, 0, g) }
  for (const n of ['legL', 'legR']) { const g = mk(n); mesh(new THREE.CapsuleGeometry(0.12, 0.22, 6, 12), bodyM, 0, -0.14, 0, g); const f = mesh(new THREE.SphereGeometry(1, 12, 8), bellyM, 0, -0.27, 0.04, g); f.scale.set(0.11, 0.07, 0.14) }
}

// ---- 爪とアームの絵 ----
const metalM = std(0xe3e8f5, { metalness: 0.75, roughness: 0.3 })
const padM = std(0xff3b6b, { roughness: 0.6 })
const hubM = std(0x3a2478, { metalness: 0.5, roughness: 0.45 })
const lampM = std(0xffc247, { emissive: 0xffa31a, emissiveIntensity: 0.2 })
const armG = new THREE.Group(); scene.add(armG)
let CV = [] // 爪の見た目（sim ごとに作り直す）
let strutMeshes = []
const hubDisc = mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.28, 20), hubM, 0, 0, 0, armG)
const hubStem = mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.6, 10), metalM, 0, 0.9, 0, armG)
const hubLamp = mesh(new THREE.SphereGeometry(0.1, 14, 10), lampM, 0, 0.18, 0.12, armG, false)
const carriage = mesh(new THREE.BoxGeometry(0.5, 0.2, 0.3), hubM, 0, 3.85, 0, armG)
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _q = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0)
function between(m, a, b, r) { _v.copy(b).sub(a); const len = _v.length(); m.position.copy(a).addScaledVector(_v, 0.5); _q.setFromUnitVectors(_up, _v.normalize()); m.quaternion.copy(_q); m.scale.set(r, len, r) }
function buildClaws(S) {
  for (const c of CV) armG.remove(c.g)
  for (const m of strutMeshes) armG.remove(m)
  CV = []; strutMeshes = []
  S.claws.forEach((c, i) => {
    const g = new THREE.Group(); armG.add(g)
    const pts = c.b.shapeOffsets.map(o => new THREE.Vector3(o.x, o.y, o.z))
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.042, 8, false), metalM); tube.castShadow = true; g.add(tube)
    const pm = padM.clone()
    for (let k = pts.length - 5; k < pts.length; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), pm); s.position.copy(pts[k]); g.add(s) }
    const j = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), hubM); g.add(j)
    CV.push({ g, c, pm })
    const st = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 8), metalM); st.castShadow = true; armG.add(st); strutMeshes.push(st)
  })
}

// ---------------- ゲーム状態 ----------------
let S = null            // 物理（sim.js）
const G = { state: 'boot', t: 0, flicks: 0, best: store.get('plush_best', null), played: store.get('plush_played', 0), face: 'strain', faceT: 0, camX: P.hubX0, camY: 1.42, lastGrunt: 0, lastMetal: 0, lastLoosenN: 0, endT: 0, first: true }
const DEV = q.get('dev') === '1'

function newGame(live) {
  S = create({})
  settle(S, 1.0)
  buildClaws(S)
  if (!live) S.phase = 'title'
  else { S.phase = 'carry'; S.t = 0 }
  G.t = 0; G.flicks = 0; G.lastLoosenN = 0; G.endT = 0; G.face = 'strain'; G.camY = 1.42
}

function syncVisual() {
  const parts = S.parts
  for (const k in parts) { const b = parts[k], m = PV[k]; if (!m) continue; m.position.set(b.position.x, b.position.y, b.position.z); m.quaternion.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w) }
  for (const c of CV) { const b = c.c.b; c.g.position.set(b.position.x, b.position.y, b.position.z); c.g.quaternion.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w) }
  const h = S.hub.position
  hubDisc.position.set(h.x, h.y, h.z); hubStem.position.set(h.x, h.y + 0.9, h.z); hubLamp.position.set(h.x, h.y + 0.18, h.z + 0.14); carriage.position.set(h.x, 3.85, 0)
  lampM.emissiveIntensity = 0.25 + S.loosen * 3.2; 
  for (const c of CV) { c.pm.emissive.setHex(0xffe040); c.pm.emissiveIntensity = (c.c.lc || 0) * 1.6 }
  _v2.set(h.x, h.y, h.z)
  S.claws.forEach((c, i) => { _v.copy(c.b.position); between(strutMeshes[i], _v2, _v.clone(), 0.035) })
}

// ---------------- 入力 ----------------
const trail = $('trail'), tg = trail.getContext('2d')
const ptr = { id: null, pts: [], active: false }
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0)
const queue = [] // 物理の次の更新で1回だけ使う
function worldAt(cx, cy) { const r = canvas.getBoundingClientRect(); ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); const o = new THREE.Vector3(); ray.ray.intersectPlane(plane, o); return o }
function evalFlick(pts) {
  // 末尾 100ms の区間で、CSS 画素を画面の短辺で割った速さを出す（画素密度は力に関係させない）
  const last = pts[pts.length - 1]; let i0 = pts.length - 1
  while (i0 > 0 && last.t - pts[i0 - 1].t <= 100) i0--
  const a = pts[i0], dt = Math.max(last.t - a.t, 16) / 1000
  const Sx = Math.min(innerWidth, innerHeight)
  const dx = last.x - a.x, dy = last.y - a.y, dist = Math.hypot(dx, dy) / Sx
  if (dist < 0.025) return null
  const speed = dist / dt
  const k = clamp(0.28 + speed / 7, 0.28, 1)
  return { dx, dy: -dy, k }
}
function onDown(e) {
  if (e.target !== canvas) return
  if (G.state === 'title' && !$('vHow').hidden) return
  Snd.init()
  if (ptr.id != null) return
  ptr.id = e.pointerId; ptr.pts = [{ x: e.clientX, y: e.clientY, t: e.timeStamp }]; ptr.active = true
  try { canvas.setPointerCapture(e.pointerId) } catch (er) {}
  e.preventDefault()
}
function onMove(e) {
  if (e.pointerId !== ptr.id) return
  ptr.pts.push({ x: e.clientX, y: e.clientY, t: e.timeStamp }); if (ptr.pts.length > 40) ptr.pts.shift()
  e.preventDefault()
}
function onUp(e) {
  if (e.pointerId !== ptr.id) return
  const pts = ptr.pts; ptr.pts.push({ x: e.clientX, y: e.clientY, t: e.timeStamp })
  const first = pts[0]; ptr.id = null; ptr.active = false
  if (G.state !== 'play') return
  const f = evalFlick(pts)
  if (f) { const w = worldAt(first.x, first.y); queue.push({ dx: f.dx, dy: f.dy, k: f.k, wx: w.x, wy: w.y }); trailFade.push({ pts: pts.slice(), t: performance.now(), k: f.k }) }
}
function onCancel(e) { if (e.pointerId === ptr.id) { ptr.id = null; ptr.active = false; ptr.pts = [] } }
canvas.addEventListener('pointerdown', onDown); canvas.addEventListener('pointermove', onMove); canvas.addEventListener('pointerup', onUp); canvas.addEventListener('pointercancel', onCancel)
addEventListener('blur', () => { ptr.id = null; ptr.pts = []; queue.length = 0 })
document.addEventListener('visibilitychange', () => { if (document.hidden) { ptr.id = null; ptr.pts = []; queue.length = 0; G.hiddenAt = performance.now() } })
const trailFade = []
function drawTrail() {
  const w = trail.clientWidth, h = trail.clientHeight; if (trail.width !== w * 2 || trail.height !== h * 2) { trail.width = w * 2; trail.height = h * 2 }
  tg.setTransform(2, 0, 0, 2, 0, 0); tg.clearRect(0, 0, w, h); tg.lineCap = 'round'; tg.lineJoin = 'round'
  const now = performance.now()
  const draw = (pts, a, k) => { if (pts.length < 2) return; tg.strokeStyle = `rgba(255,255,255,${a})`; tg.lineWidth = 3 + 7 * k; tg.beginPath(); tg.moveTo(pts[0].x, pts[0].y); for (const p of pts) tg.lineTo(p.x, p.y); tg.stroke() }
  if (ptr.active && G.state === 'play') draw(ptr.pts.filter(p => now - p.t < 220), 0.55, 0.3)
  for (let i = trailFade.length - 1; i >= 0; i--) { const f = trailFade[i], age = now - f.t; if (age > 260) { trailFade.splice(i, 1); continue } draw(f.pts.filter(p => f.t - p.t < 220), 0.8 * (1 - age / 260), f.k) }
}

// ---------------- ルール・進行 ----------------
const SOUND_FLICK_GAP = 0.22
let flickSndT = 0
function applyQueue() {
  while (queue.length) {
    const f = queue.shift(); if (!S || !S.live || S.result) continue
    S.flick(f.dx, f.dy, f.k, f.wx, f.wy); G.flicks++
    const now = performance.now() / 1000
    if (now - flickSndT > SOUND_FLICK_GAP) { flickSndT = now; Snd.play('swish', { vol: 0.35 + 0.4 * f.k, rate: 0.9 + 0.3 * f.k }); if (f.k > 0.55 && now - G.lastGrunt > 0.6) { G.lastGrunt = now; Snd.play('grunt', { vol: 0.5 + 0.3 * f.k, rate: 0.9 + 0.3 * Math.random() }) } }
    G.face = 'panic'; G.faceT = 0.45
  }
}
function setFace(kind) { if (faceM.map !== FACES[kind]) { faceM.map = FACES[kind]; faceM.needsUpdate = true } }
function startPlay() {
  Snd.init(); queue.length = 0
  newGame(true)
  G.state = 'play'; G.first = G.played < 2
  $('vTitle').hidden = true; $('vRes').hidden = true; $('vPlay').hidden = false
  const gd = $('guide'); gd.textContent = TOUCH ? L().guide : L().guidePC; gd.classList.remove('off'); clearTimeout(G.gt); G.gt = setTimeout(() => gd.classList.add('off'), G.first ? 5500 : 2600)
  Snd.loop('bgm', 'snd/bgm.mp3', 0.28)
  Snd.play('clunk', { vol: 0.8 })
}
function toTitle() {
  G.state = 'title'; newGame(false); S.goTitle()
  $('vTitle').hidden = false; $('vRes').hidden = true; $('vPlay').hidden = true
  Snd.loop('bgm', null)
  applyLang()
}
function finish() {
  const r = S.result; G.state = 'res'; G.endT = 0
  G.played++; store.set('plush_played', G.played)
  const win = r.win, t = +r.t.toFixed(1)
  let newBest = false
  if (win && (G.best == null || t < G.best)) { G.best = t; store.set('plush_best', t); newBest = true }
  G.res = { win, t, flicks: G.flicks, newBest }
  Snd.loop('bgm', null)
  if (win) { setFace('win'); Snd.play('swish', { vol: 0.8 }); Snd.play('ooh', { vol: 0.5 }) }
  else { setFace('lose'); Snd.play('thud', { vol: 0.9 }); Snd.play('end', { vol: 0.6 }) }
  setTimeout(showResult, win ? 1100 : 1900)
}
function showResult() {
  if (G.state !== 'res') return
  const T_ = L(), r = G.res
  $('vPlay').hidden = true; $('vRes').hidden = false
  const eb = $('endBig'); eb.textContent = r.win ? T_.win : T_.lose; eb.className = r.win ? '' : 'lose'
  $('resT').textContent = r.win ? T_.time : T_.lose
  $('resBest').textContent = G.best != null ? `${T_.best} ${G.best}${T_.sec}` : ''
  const rk = r.win ? (r.t <= 8 ? T_.rank[2] : T_.rank[1]) : T_.rank[0]
  $('rank').textContent = rk[0]
  $('rSay').textContent = r.win ? T_.winSay(r.t) + (r.newBest ? '　' + T_.newBest : '') : T_.loseSay
  $('ledger').innerHTML = `<span>${T_.time}</span><b>${r.win ? r.t + T_.sec : '-'}</b><span>${T_.flicks}</span><b>${r.flicks}${T_.times}</b>`
  $('bAgain').textContent = T_.again
  if (r.win) { Snd.play('rank', { vol: 0.7 }); Snd.play('applause', { vol: 0.3 }) }
}
function postText() { const T_ = L(), r = G.res; return (r.win ? T_.shareWin(r.t, r.flicks) : T_.shareLose(r.flicks)) + '\n' + window.TAG }

// ---------------- UI ----------------
function applyLang() {
  const T_ = L(); document.documentElement.lang = lang
  $('tK').textContent = T_.k; $('tT').textContent = T_.title; $('tS').textContent = T_.sub
  $('bStart').textContent = T_.start; $('bHowT').textContent = T_.how; $('bLang').textContent = T_.lang
  $('bestT').textContent = G.best != null ? `${T_.best} ${G.best}${T_.sec}` : ''
  $('howT').textContent = T_.howT; $('howNote').textContent = T_.howNote; $('howCredit').textContent = T_.howCredit; $('bHowClose').textContent = T_.close
  $('howList').innerHTML = [1, 2, 3].map(i => `<li><b>${T_['how' + i]}</b><span>${T_['how' + i + 's']}</span></li>`).join('')
  $('loadT').textContent = T_.ready
  const sv = muted ? 'M4 9v6h4l5 4V5L8 9z M17 9l5 6 M22 9l-5 6' : 'M4 9v6h4l5 4V5L8 9z M16.5 8.5a5 5 0 0 1 0 7 M19 6a8.5 8.5 0 0 1 0 12'
  for (const id of ['bSnd', 'bSnd2']) $(id).innerHTML = `<svg viewBox="0 0 24 24"><path d="${sv}"/></svg>`
  document.title = lang === 'ja' ? '絶対に取られたくないぬいぐるみ｜クレーンゲームの景品になって暴れて脱出' : "The Plush That Won't Be Taken | Crane Game Escape"
}
function toggleSnd() { muted = !muted; store.set('plush_mute', muted); Snd.setMute(muted); Snd.init(); applyLang() }
$('bSnd').onclick = $('bSnd2').onclick = toggleSnd
$('bLang').onclick = () => { lang = lang === 'ja' ? 'en' : 'ja'; store.set('plush_lang', lang); applyLang() }
$('bStart').onclick = () => startPlay()
$('bAgain').onclick = () => startPlay()
$('bHow').onclick = () => { $('vHow').hidden = false }
$('bHowClose').onclick = () => { $('vHow').hidden = true }
$('bPost').onclick = () => { window.open('https://x.com/intent/post?text=' + encodeURIComponent(postText()) + '&url=' + encodeURIComponent(window.SITE), '_blank', 'noopener') }
addEventListener('keydown', e => { if (e.key === 'r' && DEV) { startPlay() } })

// ---------------- 開発用の状態表示 ----------------
let devEl = null
function devText() {
  const T = S.parts.torso, up = T.quaternion.vmult(new T.position.constructor(0, 1, 0))
  return `phase ${S.phase}  t ${S.t.toFixed(2)}  flicks ${G.flicks}\nsupport ${S.touching}/${S.claws.length}  free ${S.free.toFixed(2)}  loosen ${S.loosen.toFixed(2)}\n` +
    S.claws.map((c, i) => `claw${i} ang ${(c.angle * 57.3).toFixed(0)}  contact ${c.touch}`).join('\n') +
    `\ntorso ${T.position.x.toFixed(2)},${T.position.y.toFixed(2)}  up ${up.x.toFixed(2)},${up.y.toFixed(2)}  w ${T.angularVelocity.z.toFixed(1)}\nresult ${S.result ? JSON.stringify(S.result) : '-'}`
}
if (DEV) { devEl = document.createElement('div'); devEl.id = 'dev'; document.body.appendChild(devEl); const b = document.createElement('button'); b.id = 'bReset'; b.textContent = 'reset (R)'; b.onclick = () => startPlay(); document.body.appendChild(b) }

// ---------------- 描画ループ ----------------
function frame3() {
  // カメラ: 横幅2.0mが入る距離。ぬいぐるみを追う（入力の向きの基準は固定の x/y のまま）
  const cw = canvas.clientWidth, ch = canvas.clientHeight
  if (cw && (canvas.width !== Math.round(cw * renderer.getPixelRatio()) || canvas.height !== Math.round(ch * renderer.getPixelRatio()))) { renderer.setSize(cw, ch, false); camera.aspect = cw / ch }
  const asp = camera.aspect, tv = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
  const d = Math.max(1.05 / (tv * asp), 2.55 / tv)
  const hx = S ? S.parts.torso.position.x : 0
  const lose = G.state === 'res' && G.res && !G.res.win
  const tx = lose ? -0.75 : clamp(hx, -0.35, 0.8)
  G.camX += (tx - G.camX) * (lose ? 0.05 : 0.06)
  G.camY += ((lose ? -0.35 : 1.42) - G.camY) * 0.05
  camera.position.set(G.camX * 0.9, G.camY + 0.73 + (G.state === 'title' ? 0.1 : 0), d)
  camera.lookAt(G.camX * 0.9, G.camY, 0)
  camera.updateProjectionMatrix()
}
let last = performance.now(), acc = 0, fpsN = 0, fpsT = 0, fps = 60
function loop(now) {
  requestAnimationFrame(loop)
  if (!S) return
  let dt = Math.min(0.1, (now - last) / 1000); last = now
  if (document.hidden) return
  if (G.state === 'title') {
    // 待機: ときどき小さくはじかれて、手足がゆれる
    G.t += dt; if (S.phase === 'title' && Math.random() < dt * 0.9) S.flick((Math.random() - 0.5) * 2, Math.random() * 0.4 - 0.2, 0.12, S.parts.torso.position.x + (Math.random() - 0.5) * 0.3, S.parts.torso.position.y + 0.1)
  }
  acc += dt
  let n = 0
  while (acc >= P.dt && n < 10) {
    if (G.state === 'play') applyQueue()
    S.step(P.dt); acc -= P.dt; n++
  }
  if (n >= 10) acc = 0
  // 音: 緩みの合図
  if (G.state === 'play') {
    if (S.loosenN > G.lastLoosenN && S.loosen > 0) { G.lastLoosenN = S.loosenN; Snd.play('clunk', { vol: 0.7, rate: 1.1 }); Snd.play('metal', { vol: 0.5 }) }
    if (S.result && G.state === 'play') { finish() }
    // 衝突の音
    const T = S.parts.torso, now2 = performance.now() / 1000
    const sp = Math.hypot(T.velocity.x, T.velocity.y)
    if (sp > 1.2 && S.touching > 0 && now2 - G.lastMetal > 0.22) { G.lastMetal = now2; Snd.play('metal', { vol: clamp(sp / 4, 0.15, 0.6), rate: 0.9 + Math.random() * 0.3 }) }
    // 表情
    G.faceT -= dt
    if (G.faceT > 0) setFace('panic'); else if (S.loosen > 0.3) setFace('calm'); else setFace('strain')
    $('progI').style.width = (clamp(S.t / P.carryT, 0, 1) * 100).toFixed(1) + '%'
  } else if (G.state === 'title') setFace('strain')
  else if (G.state === 'res') { G.endT += dt }
  syncVisual()
  frame3()
  renderer.render(scene, camera)
  drawTrail()
  fpsN++; fpsT += dt; if (fpsT > 1) { fps = fpsN / fpsT; fpsN = 0; fpsT = 0 }
  if (devEl) devEl.textContent = devText() + `\nfps ${fps.toFixed(0)}`
}

// ---------------- 起動 ----------------
window.plush = { get S() { return S }, G, P, THREE, scene, camera, renderer, startPlay, toTitle, queue, flickNow(dx, dy, k, wx, wy) { queue.push({ dx, dy, k, wx, wy }) } }
async function boot() {
  applyLang()
  const bar = document.querySelector('#loadBar i')
  bar.style.width = '40%'
  newGame(false); S.goTitle()
  bar.style.width = '80%'
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false); camera.aspect = canvas.clientWidth / canvas.clientHeight
  syncVisual(); frame3(); renderer.render(scene, camera)
  bar.style.width = '100%'
  G.state = 'title'
  $('vTitle').hidden = false
  setTimeout(() => $('load').classList.add('off'), 200)
  requestAnimationFrame(loop)
  window.__plushReady = true
  if (q.get('autostart') === '1') startPlay()
}
boot().catch(e => { window.__errs.push('boot: ' + e.message) })
