import * as THREE from 'three'
import { create, settle, P, PILE } from './sim.js?v=7'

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
Object.assign(sun.shadow.camera, { left: -3.6, right: 3.6, top: 4.5, bottom: -2.5, near: 1, far: 20 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02
scene.add(sun); scene.add(sun.target); sun.target.position.set(0, 1, 0)
const rim = new THREE.PointLight(0xff7ab8, 12, 8); rim.position.set(0, 2.6, 1.6); scene.add(rim)

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o })
function mesh(geo, mat, x = 0, y = 0, z = 0, parent = scene, shadow = true) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m }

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
const PILEV = [] // 景品の山の見た目（ぬいぐるみが転がり込むと跳ねる）
// ---- 店内（筐体の外）----
const ANIM = [] // 毎フレーム呼ぶ（電球・LED の明滅）
{
  // 奥の壁: 暗い店内に、ほかの機械の灯り・ネオン・ぼけた光
  const far = canvasTex(1024, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#120a26'); gr.addColorStop(0.55, '#24124a'); gr.addColorStop(1, '#3a1a5c'); g.fillStyle = gr; g.fillRect(0, 0, w, h)
    // 天井の照明の列
    for (let i = 0; i < 9; i++) { const x = 60 + i * 115; const rg = g.createRadialGradient(x, 30, 2, x, 30, 60); rg.addColorStop(0, 'rgba(255,240,220,.9)'); rg.addColorStop(1, 'rgba(255,240,220,0)'); g.fillStyle = rg; g.fillRect(x - 60, 0, 120, 90) }
    // 奥に並ぶ機械（灯りの付いた箱）
    const mc = ['#ff5fa2', '#5fd0ff', '#ffd23f', '#9be36a', '#c77dff', '#ff8a3d']
    for (let i = 0; i < 11; i++) {
      const x = i * 96 - 10, y = 250 + (i % 2) * 10, c = mc[i % mc.length]
      g.fillStyle = '#1a0f33'; g.fillRect(x, y, 80, 262)
      g.fillStyle = c; g.globalAlpha = 0.85; g.fillRect(x + 4, y + 4, 72, 26); g.globalAlpha = 0.25; g.fillRect(x + 8, y + 40, 64, 120); g.globalAlpha = 1
      g.strokeStyle = c; g.lineWidth = 3; g.strokeRect(x + 2, y + 2, 76, 170)
      for (let k = 0; k < 5; k++) { g.fillStyle = mc[(i + k) % mc.length]; g.beginPath(); g.arc(x + 16 + k * 12, y + 150 - (k % 2) * 8, 7, 0, 7); g.fill() }
    }
    // ネオンの看板（形だけ。文字は GAME と PRIZE）
    g.lineCap = 'round'; g.lineJoin = 'round'
    const neon = (fn, c) => { g.save(); g.shadowColor = c; g.shadowBlur = 22; g.strokeStyle = c; g.lineWidth = 7; fn(); g.shadowBlur = 8; g.strokeStyle = '#fff'; g.lineWidth = 2.5; fn(); g.restore() }
    neon(() => { g.beginPath(); const x = 200, y = 150; g.moveTo(x, y + 40); g.bezierCurveTo(x - 60, y - 10, x - 20, y - 60, x, y - 22); g.bezierCurveTo(x + 20, y - 60, x + 60, y - 10, x, y + 40); g.stroke() }, '#ff4f9a')
    neon(() => { g.beginPath(); const x = 820, y = 140, R = 46, r = 20; for (let k = 0; k <= 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r : R; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) } g.stroke() }, '#ffd23f')
    g.save(); g.font = '900 76px "Arial Black", sans-serif'; g.textAlign = 'center'; g.shadowColor = '#5fd0ff'; g.shadowBlur = 26; g.strokeStyle = '#5fd0ff'; g.lineWidth = 6; g.strokeText('GAME', 512, 175); g.shadowBlur = 6; g.fillStyle = '#e8fbff'; g.fillText('GAME', 512, 175); g.restore()
    // ぼけた光
    for (let i = 0; i < 60; i++) { const x = Math.random() * w, y = 60 + Math.random() * 300, r = 6 + Math.random() * 18, c = mc[i % mc.length]; const rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, c + 'aa'); rg.addColorStop(1, c + '00'); g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2) }
  })
  const farM = new THREE.MeshBasicMaterial({ map: far, fog: false })
  const fw = new THREE.Mesh(new THREE.PlaneGeometry(34, 17), farM); fw.position.set(0, 2.2, -9); scene.add(fw)
  // 床（店のカーペット）
  const carpet = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#2a1150'; g.fillRect(0, 0, w, h)
    const cs = ['#ff5fa2', '#5fd0ff', '#ffd23f', '#9be36a']
    for (let i = 0; i < 70; i++) { g.fillStyle = cs[i % 4]; g.globalAlpha = 0.55; const x = (i * 37) % w, y = (i * 61) % h; if (i % 3 === 0) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill() } else if (i % 3 === 1) { g.fillRect(x, y, 10, 3) } else { g.beginPath(); g.moveTo(x, y - 7); g.lineTo(x + 6, y + 5); g.lineTo(x - 6, y + 5); g.fill() } }
    g.globalAlpha = 1
  })
  carpet.wrapS = carpet.wrapT = THREE.RepeatWrapping; carpet.repeat.set(10, 5)
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), std(0xffffff, { map: carpet, roughness: 1 })); fl.rotation.x = -Math.PI / 2; fl.position.set(0, -2.3, -2); fl.receiveShadow = true; scene.add(fl)
  // 両隣の機械（色違い）
  for (const [sx, col, col2] of [[-1, 0x5fd0ff, 0x1d6fa0], [1, 0xffd23f, 0xa06a10]]) {
    const gN = new THREE.Group(); gN.position.set(sx * 4.25, 0, -0.35); scene.add(gN)
    const frameM = std(col, { emissive: col, emissiveIntensity: 0.55 })
    mesh(new THREE.BoxGeometry(3.9, 2.25, 2.1), std(col2, { roughness: 0.6 }), 0, -1.15, 0, gN, false)
    mesh(new THREE.BoxGeometry(3.7, 0.05, 1.9), std(0xf2f0ff), 0, 0.02, 0, gN, false)
    mesh(new THREE.BoxGeometry(3.9, 0.5, 2.1), std(0x1a0f33), 0, 4.15, 0, gN, false)
    for (const px of [-1.93, 1.93]) mesh(new THREE.BoxGeometry(0.08, 4.0, 0.08), frameM, px, 2.0, 1.03, gN, false)
    mesh(new THREE.BoxGeometry(3.9, 0.08, 0.08), frameM, 0, 3.9, 1.03, gN, false)
    const bm = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 3.85), std(0xffffff, { map: canvasTex(128, 128, (g) => { const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, sx < 0 ? '#2a6fd0' : '#d07a2a'); gr.addColorStop(1, sx < 0 ? '#8fe0ff' : '#ffe08f'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); g.fillStyle = 'rgba(255,255,255,.18)'; for (let i = 0; i < 6; i++) g.fillRect(0, i * 22, 128, 9) }), roughness: 0.9 })); bm.position.set(0, 1.95, -1.0); gN.add(bm)
    const cs = [0xff5fa2, 0x9be36a, 0xc77dff, 0xffffff, 0xff8a3d]
    for (let i = 0; i < 16; i++) mesh(new THREE.SphereGeometry(0.17, 12, 8), std(cs[i % 5], { roughness: 1 }), -1.6 + (i % 8) * 0.45, 0.17 + Math.floor(i / 8) * 0.22, -0.6 + Math.floor(i / 8) * 0.5, gN, false)
    const lights = []
    for (let i = 0; i < 12; i++) { const m = std(0xfff0a0, { emissive: col, emissiveIntensity: 1 }); mesh(new THREE.SphereGeometry(0.06, 8, 6), m, -1.7 + i * 0.31, 3.9, 1.12, gN, false); lights.push(m) }
    ANIM.push(t => lights.forEach((m, i) => { m.emissiveIntensity = ((Math.floor(t * 3) + i) % 3 === 0) ? 1.6 : 0.25 }))
  }
}

// ---- 筐体 ----
const cab = new THREE.Group(); scene.add(cab)
{
  const X0 = -P.cabX, X1 = P.cabX, Z0 = P.cabZ0, Z1 = P.cabZ1, HX = P.holeX1, HZ = P.holeZ0, ZF = Z1 + 0.02
  const checker = canvasTex(128, 128, (g) => { g.fillStyle = '#ffe9f3'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#ffc6de'; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64) })
  checker.wrapS = checker.wrapT = THREE.RepeatWrapping; checker.repeat.set(5.5, 3.2)
  const floorM = std(0xffffff, { map: checker, roughness: 0.6 })
  mesh(new THREE.BoxGeometry(X1 - HX, 0.2, Z1 - Z0), floorM, (X1 + HX) / 2, -0.1, (Z1 + Z0) / 2, cab)
  mesh(new THREE.BoxGeometry(HX - X0, 0.2, HZ - Z0), floorM, (HX + X0) / 2, -0.1, (HZ + Z0) / 2, cab)
  // 景品口（穴）: 中の壁は縞、底は暗い
  const chuteTex = canvasTex(64, 128, (g) => { g.fillStyle = '#3a1670'; g.fillRect(0, 0, 64, 128); g.fillStyle = '#4c2090'; for (let i = 0; i < 8; i++) g.fillRect(0, i * 16, 64, 8) })
  const chM = std(0xffffff, { map: chuteTex, roughness: 0.9 })
  const hw = HX - X0, hd = Z1 - HZ, hcx = (HX + X0) / 2, hcz = (Z1 + HZ) / 2
  mesh(new THREE.BoxGeometry(hw, 0.1, hd), std(0x1a0830, { roughness: 1 }), hcx, -1.3, hcz, cab, false)
  mesh(new THREE.BoxGeometry(0.04, 1.3, hd), chM, HX + 0.02, -0.65, hcz, cab, false)
  mesh(new THREE.BoxGeometry(0.04, 1.3, hd), chM, X0 - 0.02, -0.65, hcz, cab, false)
  mesh(new THREE.BoxGeometry(hw, 1.3, 0.04), chM, hcx, -0.65, HZ - 0.02, cab, false)
  // 景品口のふち（光る）と透明の囲い
  const rimM = std(0xff3b6b, { emissive: 0xff1f55, emissiveIntensity: 0.9 })
  mesh(new THREE.BoxGeometry(hw, 0.03, 0.03), rimM, hcx, 0.01, HZ, cab, false)
  mesh(new THREE.BoxGeometry(0.03, 0.03, hd), rimM, X0 + 0.02, 0.01, hcz, cab, false)
  const acry = new THREE.MeshStandardMaterial({ color: 0xd8f0ff, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.1, depthWrite: false })
  mesh(new THREE.BoxGeometry(0.03, 0.15, hd), acry, HX + 0.015, 0.075, hcz, cab, false)
  mesh(new THREE.BoxGeometry(0.035, 0.03, hd), std(0xffffff, { emissive: 0xffd23f, emissiveIntensity: 0.6 }), HX + 0.015, 0.155, hcz, cab, false)
  // 奥の壁: 星と水玉と帯
  const back = canvasTex(512, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#6a3cc8'); gr.addColorStop(0.6, '#b06ad6'); gr.addColorStop(1, '#f0a2cf'); g.fillStyle = gr; g.fillRect(0, 0, w, h)
    g.fillStyle = 'rgba(255,255,255,.12)'; for (let y = 0; y < 14; y++) for (let x = 0; x < 14; x++) { g.beginPath(); g.arc(x * 38 + (y % 2) * 19 + 10, y * 38 + 12, 7, 0, 7); g.fill() }
    g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, 360, w, 26); g.fillStyle = 'rgba(255,210,63,.35)'; g.fillRect(0, 392, w, 8)
    const star = (x, y, R, c) => { g.fillStyle = c; g.beginPath(); for (let k = 0; k <= 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? R * 0.45 : R; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) } g.fill() }
    for (const [x, y, R, c] of [[70, 90, 26, '#ffd23f'], [430, 70, 20, '#fff6a8'], [260, 160, 14, '#ffffff'], [120, 270, 16, '#ffe0f0'], [400, 250, 24, '#ffd23f'], [300, 40, 10, '#ffffff']]) star(x, y, R, c)
  })
  mesh(new THREE.BoxGeometry(X1 - X0 + 0.2, 4.0, 0.06), std(0xffffff, { map: back, roughness: 0.9 }), 0, 1.95, Z0 - 0.06, cab, false)
  // 側面のガラスと柱（LED は色が流れる）
  const glassM = new THREE.MeshStandardMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.1, roughness: 0.05, metalness: 0.2, depthWrite: false })
  const ledM = std(0xff5fa2, { emissive: 0xff2f86, emissiveIntensity: 0.8 })
  for (const sx of [X0 - 0.04, X1 + 0.04]) {
    mesh(new THREE.BoxGeometry(0.03, 3.9, Z1 - Z0), glassM, sx, 1.95, (Z1 + Z0) / 2, cab, false)
    mesh(new THREE.BoxGeometry(0.1, 4.0, 0.1), std(0x2a1560, { metalness: 0.4, roughness: 0.4 }), sx, 1.95, ZF + 0.02, cab, false)
    mesh(new THREE.BoxGeometry(0.03, 3.9, 0.03), ledM, sx + (sx < 0 ? 0.05 : -0.05), 1.95, ZF + 0.08, cab, false)
    mesh(new THREE.BoxGeometry(0.1, 4.0, 0.1), std(0x2a1560), sx, 1.95, Z0 - 0.02, cab, false)
  }
  ANIM.push(t => { ledM.emissive.setHSL((0.92 + t * 0.06) % 1, 1, 0.5) })
  // 前のガラスのうっすらした映り込み（筋）
  const streak = canvasTex(256, 256, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.10)'; g.save(); g.translate(w / 2, h / 2); g.rotate(-0.5); g.fillRect(-150, -60, 300, 28); g.fillRect(-150, -18, 300, 10); g.restore() })
  const sm = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshBasicMaterial({ map: streak, transparent: true, depthWrite: false })); sm.position.set(1.15, 2.9, ZF + 0.05); cab.add(sm)
  // 上の看板（電球が流れる）
  mesh(new THREE.BoxGeometry(X1 - X0 + 0.3, 0.55, 1.3), std(0x2a1560), 0, 4.2, (Z1 + Z0) / 2 + 0.1, cab, false)
  const sign = canvasTex(1024, 128, (g, w, h) => { g.fillStyle = '#ff5fa2'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd23f'; g.fillRect(0, 0, w, 10); g.fillRect(0, h - 10, w, 10); g.font = '900 72px "Arial Black", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#2a1560'; g.fillText('P R I Z E   C A T C H E R', w / 2 + 4, h / 2 + 6); g.fillStyle = '#fff'; g.fillText('P R I Z E   C A T C H E R', w / 2, h / 2 + 2) })
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, 0.42), new THREE.MeshBasicMaterial({ map: sign })); sg.position.set(0, 4.2, ZF + 0.1 + 0.03); cab.add(sg)
  const bulbs = []
  for (let i = 0; i < 18; i++) { const m = std(0xfff0a0, { emissive: 0xffd23f, emissiveIntensity: 1.2 }); mesh(new THREE.SphereGeometry(0.055, 8, 6), m, X0 + 0.1 + i * ((X1 - X0 - 0.2) / 17), 3.88, ZF + 0.08, cab, false); bulbs.push(m) }
  ANIM.push(t => bulbs.forEach((m, i) => { m.emissiveIntensity = ((Math.floor(t * 6) - i) % 4 + 4) % 4 === 0 ? 2.2 : 0.35 }))
  // レール
  mesh(new THREE.BoxGeometry(X1 - X0, 0.08, 0.1), std(0x9aa2b8, { metalness: 0.7, roughness: 0.4 }), 0, 3.85, 0, cab, false)
  // 前の胴（床より下）: 景品口の扉・操作盤・コイン口
  const bodyTex = canvasTex(512, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ff7ab8'); gr.addColorStop(1, '#c42a74'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.14)'; for (let i = -10; i < 30; i++) { g.save(); g.translate(i * 34, 0); g.transform(1, 0, -0.6, 1, 0, 0); g.fillRect(0, 0, 14, h); g.restore() } })
  const bodyM2 = std(0xffffff, { map: bodyTex, roughness: 0.55 })
  const by0 = -2.3, byT = -0.02
  // 扉の窓の分だけ抜いた前板（左・右・上・下の4枚）
  const dX0 = HX - 0.86, dX1 = HX - 0.12, dY0 = -1.28, dY1 = -0.5
  const plate = (x0, x1, y0, y1) => mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, 0.12), bodyM2, (x0 + x1) / 2, (y0 + y1) / 2, ZF + 0.06, cab, false)
  plate(X0 - 0.1, dX0, by0, byT); plate(dX1, X1 + 0.1, by0, byT); plate(dX0, dX1, dY1, byT); plate(dX0, dX1, by0, dY0)
  // 扉: 枠・半透明の板・PRIZE の札
  const dfM = std(0xffd23f, { metalness: 0.3, roughness: 0.4 })
  mesh(new THREE.BoxGeometry(dX1 - dX0 + 0.08, 0.06, 0.06), dfM, (dX0 + dX1) / 2, dY1, ZF + 0.13, cab, false)
  mesh(new THREE.BoxGeometry(dX1 - dX0 + 0.08, 0.06, 0.06), dfM, (dX0 + dX1) / 2, dY0, ZF + 0.13, cab, false)
  for (const x of [dX0, dX1]) mesh(new THREE.BoxGeometry(0.06, dY1 - dY0 + 0.06, 0.06), dfM, x, (dY0 + dY1) / 2, ZF + 0.13, cab, false)
  mesh(new THREE.PlaneGeometry(dX1 - dX0, dY1 - dY0), new THREE.MeshStandardMaterial({ color: 0xaad8ff, transparent: true, opacity: 0.16, roughness: 0.05, depthWrite: false }), (dX0 + dX1) / 2, (dY0 + dY1) / 2, ZF + 0.1, cab, false)
  const tag = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#2a1560'; g.fillRect(0, 0, w, h); g.font = '900 40px "Arial Black", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffd23f'; g.fillText('PRIZE', w / 2, h / 2 + 2) })
  const tg2 = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.125), new THREE.MeshBasicMaterial({ map: tag })); tg2.position.set((dX0 + dX1) / 2, dY1 + 0.17, ZF + 0.13); cab.add(tg2)
  // 操作盤（前に出た台・レバー・ボタン）
  mesh(new THREE.BoxGeometry(X1 - HX + 0.1, 0.16, 0.55), std(0x2a1560, { roughness: 0.5 }), (X1 + HX) / 2 + 0.1, -0.42, ZF + 0.32, cab)
  mesh(new THREE.BoxGeometry(X1 - HX + 0.1, 0.04, 0.56), std(0xffd23f, { emissive: 0xffa31a, emissiveIntensity: 0.3 }), (X1 + HX) / 2 + 0.1, -0.33, ZF + 0.32, cab, false)
  mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.28, 8), metalM, 0.15, -0.2, ZF + 0.36, cab)
  mesh(new THREE.SphereGeometry(0.09, 16, 12), std(0xff3b30, { roughness: 0.3 }), 0.15, -0.05, ZF + 0.36, cab)
  const btnM = std(0x5fd0ff, { emissive: 0x2aa0ff, emissiveIntensity: 0.8, roughness: 0.3 })
  mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.07, 20), btnM, 0.75, -0.29, ZF + 0.36, cab)
  ANIM.push(t => { btnM.emissiveIntensity = 0.5 + 0.5 * Math.sin(t * 4) })
  mesh(new THREE.BoxGeometry(0.3, 0.42, 0.06), std(0x1a0f33, { metalness: 0.5, roughness: 0.4 }), 1.45, -0.95, ZF + 0.13, cab, false)
  mesh(new THREE.BoxGeometry(0.03, 0.12, 0.07), std(0xffd23f, { emissive: 0xffa31a, emissiveIntensity: 1 }), 1.45, -0.85, ZF + 0.14, cab, false)
  // 景品の山（物理の PILE と同じ所に、小さなぬいぐるみ）
  const cols = [0xffd23f, 0x5fd0ff, 0xff8a3d, 0x9be36a, 0xc77dff, 0xff5fa2, 0xffffff, 0x8fe3d0]
  const eyeM = std(0x1d1236, { roughness: 0.4 })
  PILE.forEach(([r, x, y, z], i) => {
    const g = new THREE.Group(); g.position.set(x, y, z); PILEV.push({ g, x, y0: y, z, r, vy: 0, hop: false }); g.rotation.set((i % 3 - 1) * 0.25, ((i * 7) % 5 - 2) * 0.3, (i % 4 - 1.5) * 0.18); cab.add(g)
    const m = std(cols[i % cols.length], { roughness: 1, map: furTex })
    const b = mesh(new THREE.SphereGeometry(r, 14, 10), m, 0, 0, 0, g, false); b.scale.set(1, 0.92, 0.95)
    const kind = i % 3
    for (const s of [-1, 1]) {
      if (kind === 0) mesh(new THREE.SphereGeometry(r * 0.32, 8, 6), m, s * r * 0.62, r * 0.72, 0, g, false)           // くま
      else if (kind === 1) { const e = mesh(new THREE.CapsuleGeometry(r * 0.16, r * 0.7, 4, 8), m, s * r * 0.32, r * 1.05, 0, g, false); e.rotation.z = -s * 0.2 } // うさぎ
      mesh(new THREE.SphereGeometry(r * 0.1, 6, 5), eyeM, s * r * 0.34, r * 0.12, r * 0.9, g, false)
    }
    if (kind === 2) mesh(new THREE.ConeGeometry(r * 0.16, r * 0.3, 8), std(0xff8a3d), 0, -r * 0.08, r * 1.0, g, false).rotation.x = Math.PI / 2 // ひよこ
  })
}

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
const G = { state: 'boot', t: 0, flicks: 0, best: store.get('plush_best', null), played: store.get('plush_played', 0), face: 'strain', faceT: 0, camX: P.hubX0, camY: 1.42, lastGrunt: 0, lastMetal: 0, lastLoosenN: 0, endT: 0, first: true, zoom: 1, endPhase: null, shot: null, shotBlob: null, shake: 0, thr: 0, thrDir: 1 }
const DEV = q.get('dev') === '1'

function newGame(live) {
  S = create(live ? {} : { liftDy: 0 })   // タイトルは持ち上げ切った形・遊ぶ時は持ち上げの途中から
  settle(S, 1.0)
  buildClaws(S)
  if (!live) S.phase = 'title'
  else { S.phase = 'carry'; S.t = 0 }
  G.t = 0; G.flicks = 0; G.lastLoosenN = 0; G.endT = 0; G.face = 'strain'; G.camY = 1.42
  G.endPhase = null; G.shot = null; G.shotBlob = null; G.zoom = 1; window.__plushShot = null
  for (const v of PILEV) { v.hop = false; v.vy = 0; v.g.position.y = v.y0 }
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


// ---- 暴れの印（汗と動きの線）。体は物理で動き、これは上乗せの飾り ----
const FX = []
const sweatTex = canvasTex(64, 64, (g) => { g.fillStyle = '#bfe9ff'; g.strokeStyle = '#2a6fd0'; g.lineWidth = 4; g.beginPath(); g.moveTo(32, 6); g.quadraticCurveTo(54, 36, 46, 46); g.arc(32, 44, 14, 0.2, Math.PI - 0.2); g.quadraticCurveTo(10, 36, 32, 6); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(26, 40, 4, 0, 7); g.fill() })
const lineTex = canvasTex(128, 64, (g) => { g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineWidth = 7; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(64, 70 + i * 4, 36 + i * 16, Math.PI * 1.2, Math.PI * 1.8); g.stroke() } })
function spawnFx(k) {
  if (!S) return
  const T = S.parts.torso.position, H = S.parts.head.position
  const n = k > 0.6 ? 3 : 2
  for (let i = 0; i < n; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: sweatTex, transparent: true, depthWrite: false })); sp.scale.setScalar(0.13)
    const a = (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.9)
    sp.position.set(H.x + Math.sin(a) * 0.3, H.y + 0.15, H.z + 0.32); scene.add(sp)
    FX.push({ o: sp, vx: Math.sin(a) * 1.4, vy: 1.2 + Math.random(), life: 0.55, t: 0 })
  }
  for (const s of [-1, 1]) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: lineTex, transparent: true, depthWrite: false, opacity: 0.9 })); sp.scale.set(0.42, 0.21, 1)
    sp.material.rotation = s * 1.2
    sp.position.set(T.x + s * 0.62, T.y + 0.15, T.z + 0.35); scene.add(sp)
    FX.push({ o: sp, vx: s * 0.5, vy: 0, life: 0.28, t: 0 })
  }
  while (FX.length > 24) { const f = FX.shift(); scene.remove(f.o); f.o.material.dispose() }
}
function stepFx(dt) {
  for (let i = FX.length - 1; i >= 0; i--) {
    const f = FX[i]; f.t += dt; f.vy -= 5 * dt * (f.vx ? 1 : 0)
    f.o.position.x += f.vx * dt; f.o.position.y += f.vy * dt
    f.o.material.opacity = Math.max(0, 1 - f.t / f.life)
    if (f.t > f.life) { scene.remove(f.o); f.o.material.dispose(); FX.splice(i, 1) }
  }
  // 胴のつぶれ・のび（はじいた直後に弾む）
  G.thr = Math.max(0, G.thr - dt * 3.2)
  const w = Math.sin(performance.now() / 1000 * 38) * G.thr
  PV.torso.scale.set(1 + 0.09 * w, 1 - 0.08 * w, 1 + 0.05 * w)
  PV.head.scale.set(1 - 0.05 * w, 1 + 0.06 * w, 1)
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
    G.thr = Math.min(1.4, G.thr + 0.55 + 0.6 * f.k); G.thrDir = Math.sign(f.dx) || 1; G.shake = Math.max(G.shake, f.k > 0.6 ? f.k : 0); spawnFx(f.k)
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
  G.res = { win, t, flicks: G.flicks, newBest, edge: r.why === 'edge' }
  Snd.loop('bgm', null)
  if (win) { setFace('win'); Snd.play('swish', { vol: 0.8 }); Snd.play('ooh', { vol: 0.5 }) }
  else { setFace('lose'); Snd.play('thud', { vol: 0.9 }); Snd.play('end', { vol: 0.6 }) }
  G.endPhase = win ? 'land' : 'wait'; G.rollT = 0; G.shot = null
  for (const v of PILEV) v.hop = false
}

// ---- 結果の前の見せ場: 抜けたら景品の山へ転がり込む → 止まった所を撮る → 結果 ----
function endFlow(dt) {
  if (!G.endPhase || G.endPhase === 'done') return
  const T = S.parts.torso, sp = Math.hypot(T.velocity.x, T.velocity.y, T.velocity.z)
  if (G.endPhase === 'wait') { if (G.endT > 1.9) snapAndShow(); return }
  if (G.endPhase === 'land') {
    if ((T.position.y < 0.8 && sp < 1.6) || G.endT > 1.6) {
      // 奥の山へ飛び込む（景品口から離れる向き）。体の全部に同じ速さを足す
      const x = T.position.x, vx = x < 0.5 ? 0.75 : x > 1.4 ? -0.35 : 0.3
      for (const k in S.parts) { const b = S.parts[k]; b.velocity.x += vx; b.velocity.y += 1.1; b.velocity.z -= 1.45; b.wakeUp() }
      T.angularVelocity.x -= 1.2; T.angularVelocity.z += (Math.random() - 0.5) * 2.5
      Snd.play('swish', { vol: 0.7, rate: 0.8 }); Snd.play('grunt', { vol: 0.6 })
      G.endPhase = 'roll'; G.rollT = 0
    }
    return
  }
  if (G.endPhase === 'roll') {
    G.rollT += dt
    if ((G.rollT > 0.9 && sp < 0.25) || G.rollT > 1.8) snapAndShow()
  }
}
function stepPile(dt) {
  const T = S && S.parts.torso.position
  for (const v of PILEV) {
    if (T && G.state === 'res' && !v.hop && Math.hypot(T.x - v.x, T.y - v.y0, T.z - v.z) < v.r + 0.5) { v.hop = true; v.vy = 1.2 + Math.random() * 0.8; if (Math.random() < 0.3) Snd.play('squeak', { vol: 0.35, rate: 0.9 + Math.random() * 0.4 }) }
    if (v.vy || v.g.position.y > v.y0) { v.vy -= 9 * dt; v.g.position.y = Math.max(v.y0, v.g.position.y + v.vy * dt); if (v.g.position.y === v.y0 && v.vy < 0) v.vy = Math.abs(v.vy) > 0.8 ? -v.vy * 0.35 : 0 }
  }
}
// 今の画面からぬいぐるみの周りを正方形に切り出し、題名と結果を添えた 1080x1080 の画像にする
function snapAndShow() {
  G.endPhase = 'done'
  try {
    frame3(); renderer.render(scene, camera)
    const T = S.parts.torso.position, v = new THREE.Vector3(T.x, T.y + 0.22, T.z).project(camera)
    const W = canvas.width, H = canvas.height, side = Math.min(W, H * 0.62)
    const cx = clamp((v.x + 1) / 2 * W, side / 2, W - side / 2), cy = clamp((1 - v.y) / 2 * H, side / 2, H - side / 2)
    const out = document.createElement('canvas'); out.width = out.height = 1080; const g = out.getContext('2d')
    const T_ = L(), r = G.res
    g.fillStyle = '#241347'; g.fillRect(0, 0, 1080, 1080)
    g.drawImage(canvas, cx - side / 2, cy - side / 2, side, side, 40, 40, 1000, 820)
    g.strokeStyle = r.win ? '#ffd23f' : '#ff5fa2'; g.lineWidth = 8; g.strokeRect(40, 40, 1000, 820)
    const font = '"Hiragino Sans","Hiragino Kaku Gothic StdN","Noto Sans JP",system-ui,sans-serif'
    g.textAlign = 'center'; g.fillStyle = '#fff'
    g.font = `900 78px ${font}`; g.fillText(r.win ? (r.edge ? T_.win : `${T_.win} ${r.t}${T_.sec}`) : T_.lose, 540, 955)
    g.font = `700 30px ${font}`; g.fillStyle = '#e8d8ff'; g.fillText(`${T_.title}  ${window.TAG}`, 540, 1028)
    G.shot = out
    out.toBlob(b => { G.shotBlob = b; window.__plushShot = b ? b.size : 0 }, 'image/png')
  } catch (e) { window.__errs && window.__errs.push('snap: ' + e.message) }
  showResult()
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
  $('rSay').textContent = r.win ? (r.edge ? T_.edgeSay : T_.winSay(r.t)) + (r.newBest ? '　' + T_.newBest : '') : T_.loseSay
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
$('bPost').onclick = () => {
  // スマホは撮った画像つきで共有（X を選べる）。PC と画像の無い時は今まで通り文だけ
  const file = G.shotBlob && typeof File === 'function' ? new File([G.shotBlob], 'plush-escape.png', { type: 'image/png' }) : null
  if (file && navigator.canShare && TOUCH && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], text: postText() + '\n' + window.SITE }).catch(() => {}); return }
  window.open('https://x.com/intent/post?text=' + encodeURIComponent(postText()) + '&url=' + encodeURIComponent(window.SITE), '_blank', 'noopener') }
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
  const d = Math.max(1.2 / (tv * asp), 2.6 / tv)
  const hx = S ? S.parts.torso.position.x : 0
  const lose = G.state === 'res' && G.res && !G.res.win
  const won = G.state === 'res' && G.res && G.res.win
  const tx = lose ? (P.holeX1 - P.cabX) / 2 + 0.1 : clamp(hx, won ? -1.6 : -1.2, won ? 1.4 : 1.0)
  G.camX += (tx - G.camX) * (lose ? 0.05 : won ? 0.08 : 0.06)
  // 勝った時はぬいぐるみに寄る（結果のカードの上に見えるよう、少し下を見る）
  G.zoom += ((won ? 0.74 : 1) - G.zoom) * 0.06
  G.camY += ((lose ? -1.05 : won ? S.parts.torso.position.y - 0.25 : 1.42) - G.camY) * (won ? 0.08 : 0.05)
  // 強くはじいた直後だけ小さく揺れる
  const sh = G.shake * G.shake * 0.05; G.shake = Math.max(0, G.shake - 0.06)
  const jx = (Math.random() - 0.5) * sh, jy = (Math.random() - 0.5) * sh
  camera.position.set(G.camX + jx, G.camY + 0.73 * G.zoom + jy + (G.state === 'title' ? 0.1 : 0), d * G.zoom)
  camera.lookAt(G.camX + jx * 0.5, G.camY + jy * 0.5, 0)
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
    if (G.state !== 'play') {} else if (G.faceT > 0) setFace('panic'); else if (S.loosen > 0.3) setFace('calm'); else setFace('strain')
    $('progI').style.width = (clamp(S.t / P.carryT, 0, 1) * 100).toFixed(1) + '%'
  } else if (G.state === 'title') setFace('strain')
  else if (G.state === 'res') { G.endT += dt; endFlow(dt) }
  stepPile(dt)
  syncVisual()
  stepFx(dt)
  { const tt = performance.now() / 1000; for (const f of ANIM) f(tt) }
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
