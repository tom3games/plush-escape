import './mute-auto.mjs'
import { MUTE_LAUNCH, muteContext } from './mute.mjs'
// ぬいぐるみ脱走（plush-escape）の検査。node verify.mjs
import { chromium, webkit } from 'playwright'
import { spawn } from 'node:child_process'
import { readFileSync, mkdirSync } from 'node:fs'
import { create, settle } from './sim.js'
const ROOT = import.meta.dirname
mkdirSync(ROOT + '/shots', { recursive: true })
const PORT = Number(process.env.VPORT || 5951)
const server = spawn(process.execPath, ['server.mjs'], { cwd: ROOT, env: { ...process.env, PORT: String(PORT) } })
await new Promise(r => setTimeout(r, 500))
const URL0 = `http://localhost:${PORT}/`
let pass = 0, fail = 0; const results = []
async function t(name, fn) { process.stdout.write('.. ' + name + '\n'); try { const r = await fn(); if (r === false) throw new Error('false'); pass++; results.push(`ok   ${name}${r && r !== true ? '  ' + r : ''}`) } catch (e) { fail++; results.push(`FAIL ${name}: ${e.message}`) } }
const expect = (c, m) => { if (!c) throw new Error(m) }
const GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
async function open(browser, opts = {}, q = '') {
  const ctx = await browser.newContext({ locale: 'ja-JP', viewport: { width: 390, height: 844 }, ...opts })
  await muteContext(ctx)
  await ctx.addInitScript(() => { try { localStorage.clear() } catch (e) {} })
  const p = await ctx.newPage(); p.errs = []
  p.on('pageerror', e => p.errs.push('pageerror ' + e.message))
  p.on('console', m => { if (m.type() === 'error') p.errs.push('console ' + m.text()) })
  p.on('requestfailed', r => { if (!/ofuse|tom3games\.com/.test(r.url())) p.errs.push('reqfail ' + r.url()) })
  await p.goto(URL0 + q); await p.waitForFunction(() => window.__plushReady, null, { timeout: 30000 })
  return p
}
const fit = p => p.evaluate(() => {
  const H = innerHeight, W = innerWidth, de = document.documentElement, bad = []
  if (de.scrollHeight > H + 1) bad.push('page:' + de.scrollHeight)
  if (de.scrollWidth > W + 1) bad.push('pageW:' + de.scrollWidth)
  for (const el of document.querySelectorAll('.view:not([hidden]) button,.view:not([hidden]) a,.sheet:not([hidden]) button,#hud,#book,#ttl,#ttl h1')) {
    const r = el.getBoundingClientRect(); if (!r.width) continue
    if (r.bottom > H + 1 || r.top < -1 || r.right > W + 1 || r.left < -1) bad.push((el.id || el.className || el.tagName) + ':' + [r.left, r.top, r.right, r.bottom].map(Math.round))
  }
  return bad
})
const toRes = async (p, win = false) => { await p.evaluate(w => { plush.S.result = { win: w, why: w ? 'escape' : 'chute', t: 7.3 } }, win); await p.waitForFunction(() => plush.G.state === 'res' && !document.getElementById('vRes').hidden, null, { timeout: 8000 }) }
const swipe = (p, sx, sy, dx, dy, ms = 60) => p.evaluate((args) => new Promise(res => { const [sx, sy, dx, dy, ms] = args, c = document.getElementById('gl'); const ev = (t, x, y) => c.dispatchEvent(new PointerEvent(t, { pointerId: 1, clientX: x, clientY: y, bubbles: true, isPrimary: true })); ev('pointerdown', sx, sy); let i = 0; const tick = () => { i++; ev('pointermove', sx + dx * i / 5, sy + dy * i / 5); if (i < 5) setTimeout(tick, ms / 5); else { ev('pointerup', sx + dx, sy + dy); res() } }; setTimeout(tick, ms / 5) }), [sx, sy, dx, dy, ms])
const tpos = p => p.evaluate(() => { const T = plush.S.parts.torso, v = new plush.THREE.Vector3(T.position.x, T.position.y, T.position.z).project(plush.camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight } })

const cb = await chromium.launch({ ...MUTE_LAUNCH, args: [...MUTE_LAUNCH.args, ...GL] })

await t('静的: 後読みの正規表現が無い・OGP・拡大止め・合成音なし', () => {
  const all = ['game.js', 'data.js', 'index.html', 'support.js', 'sfx.js', 'sim.js'].map(f => readFileSync(ROOT + '/' + f, 'utf8')).join('\n')
  expect(!/\(\?<[=!]/.test(all), '後読みあり')
  const html = readFileSync(ROOT + '/index.html', 'utf8')
  for (const k of ['og:image', 'og:title', 'twitter:card', 'maximum-scale=1', 'user-scalable=no', 'canonical', 'ghMove']) expect(html.includes(k), k)
  expect(!/createOscillator/.test(readFileSync(ROOT + '/game.js', 'utf8')), '合成音')
  expect(!new RegExp(Buffer.from('dG1rNG1lbnx0b21va2l8YW5kb3VtaXp1a2k=','base64').toString(),'i').test(all), '個人名')
})

for (const [w, h] of [[360, 640], [390, 844], [430, 932], [375, 667]]) {
  await t(`一画面に収まる ${w}x${h}（タイトル・遊び方・遊ぶ・結果）`, async () => {
    const p = await open(cb, { viewport: { width: w, height: h }, hasTouch: true, isMobile: true })
    const bad = []
    bad.push(...(await fit(p)).map(x => 'title ' + x))
    await p.click('#bHow'); bad.push(...(await fit(p)).map(x => 'how ' + x)); await p.click('#bHowClose')
    await p.click('#bStart'); await p.waitForTimeout(400); bad.push(...(await fit(p)).map(x => 'play ' + x))
    await toRes(p, false); await p.waitForTimeout(400); bad.push(...(await fit(p)).map(x => 'res ' + x))
    await p.screenshot({ path: `${ROOT}/shots/v-res-${w}x${h}.png` })
    expect(!bad.length, bad.join(' | ')); expect(!p.errs.length, p.errs.join(' | '))
    await p.context().close()
  })
}

await t('入力: はじくと体が動く・1回だけ適用・小さい動き/2本目の指/キャンセルは無視', async () => {
  const p = await open(cb, { viewport: { width: 390, height: 844 } })
  await p.click('#bStart'); await p.waitForTimeout(300)
  const pos = await tpos(p)
  const f0 = await p.evaluate(() => plush.G.flicks)
  const v0 = await p.evaluate(() => plush.S.parts.torso.velocity.x)
  await swipe(p, pos.x, pos.y - 20, 140, 0, 60)
  await p.waitForTimeout(120)
  const f1 = await p.evaluate(() => plush.G.flicks)
  expect(f1 === f0 + 1, `はじいた回数 ${f0}→${f1}`)
  const vmax = await p.evaluate(() => plush.S.parts.torso.position.x)
  // 小さい動きは無視
  await swipe(p, pos.x, pos.y, 3, 2, 30); await p.waitForTimeout(100)
  expect(await p.evaluate(() => plush.G.flicks) === f1, '小さい動きが入った')
  // ボタン（音）を押してもはじいた事にならない
  await p.click('#bSnd2'); await p.waitForTimeout(100)
  expect(await p.evaluate(() => plush.G.flicks) === f1, 'ボタンがフリックになった')
  // pointercancel
  await p.evaluate(() => { const c = document.getElementById('gl'); c.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 7, clientX: 100, clientY: 400, bubbles: true })); c.dispatchEvent(new PointerEvent('pointermove', { pointerId: 7, clientX: 300, clientY: 400, bubbles: true })); c.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 7, bubbles: true })); c.dispatchEvent(new PointerEvent('pointerup', { pointerId: 7, clientX: 300, clientY: 400, bubbles: true })) })
  await p.waitForTimeout(100)
  expect(await p.evaluate(() => plush.G.flicks) === f1, 'キャンセルが入った')
  // 2本目の指: 1本目を押している間の別 pointerId は無視
  await p.evaluate(() => { const c = document.getElementById('gl'); const ev = (t, id, x) => c.dispatchEvent(new PointerEvent(t, { pointerId: id, clientX: x, clientY: 400, bubbles: true })); ev('pointerdown', 11, 100); ev('pointerdown', 12, 200); ev('pointermove', 12, 380); ev('pointerup', 12, 380); ev('pointercancel', 11, 100) })
  await p.waitForTimeout(100)
  expect(await p.evaluate(() => plush.G.flicks) === f1, '2本目の指が入った')
  expect(!p.errs.length, p.errs.join(' | '))
  return `x ${vmax.toFixed(2)}`
  await p.context().close()
})

await t('入力: 画素密度（DPR）で力が変わらない', async () => {
  const res = []
  for (const dpr of [1, 3]) {
    const p = await open(cb, { viewport: { width: 390, height: 844 }, deviceScaleFactor: dpr })
    await p.click('#bStart'); await p.waitForTimeout(300)
    const pos = await tpos(p)
    await p.evaluate(() => { window.__k = null; const q = plush.queue; const o = q.push.bind(q); q.push = (f) => { window.__k = f.k; return o(f) } })
    await swipe(p, pos.x, pos.y, 120, 0, 60); await p.waitForTimeout(100)
    res.push(await p.evaluate(() => window.__k)); await p.context().close()
  }
  expect(res[0] != null && res[1] != null && Math.abs(res[0] - res[1]) < 0.35, 'k ' + res.join(','))
  return 'k ' + res.map(x => x.toFixed(2)).join('/')
})

await t('物理: 爪は実接触で支える（掴んだ直後に支え4本・無操作で15秒落ちない）', () => {
  const S = create(); settle(S, 1.0)
  expect(S.claws.every(c => c.touch > 0), '掴めていない ' + S.claws.map(c => c.touch))
  let supportMin = 9
  for (let i = 0; i < 15 * 120 && !S.result; i++) { S.step(); if (S.t > 0.5 && S.phase === 'carry') supportMin = Math.min(supportMin, S.touching) }
  expect(!(S.result && S.result.win), '無操作で抜けた')
  return `支え最小 ${supportMin}/4 ${S.result ? S.result.why : ''}`
})

await t('物理: 力の上限（爪トルクの上限を超える荷重で指が開く）', () => {
  let sd = 7; const S = create({ rng: () => (sd = (sd * 16807) % 2147483647) / 2147483647 }); settle(S, 1.0)
  // 強い力で連続して押す（上限を超えると爪が押し開けられる）
  let open0 = S.claws.map(c => c.angle)
  for (let i = 0; i < 8; i++) { S.flick(-1, 0, 1, S.parts.torso.position.x, S.parts.torso.position.y); for (let k = 0; k < 48; k++) S.step() }  // 0.4秒おき（続けざまだと力が乗らない）
  const moved = S.claws.map((c, i) => Math.abs(open0[i] - c.angle))
  expect(Math.max(...moved) > 0.05, '指が動かない ' + moved.map(x => x.toFixed(2)))
  return '最大 ' + (Math.max(...moved) * 57.3).toFixed(0) + '°'
})


await t('判定: 負けは本当に景品口の中だけ・勝ちは口の外（何もしない8回と連打8回・結果の後2秒も回す）', async () => {
  const { BOTS } = await import('./tools/bots.mjs')
  const mul = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
  const bad = []; let idleWin = 0
  for (const name of ['idle', 'mash']) for (let s = 1; s <= 8; s++) {
    const rng = mul(s), S = create({ rng }); settle(S, 1); const bot = BOTS[name](rng)
    for (let i = 0; i < Math.ceil((S.p.carryT + 6) / S.p.dt) && !S.result; i++) { if (i % 4 === 0) { const f = bot(S); if (f) { const T = S.parts.torso; S.flick(f.dx, f.dy, f.k, T.position.x, T.position.y) } } S.step() }
    const r = S.result; for (let i = 0; i < 240; i++) S.step()
    const inHole = S.parts.torso.position.y < -0.3
    if (!r || (r.win ? inHole : !inHole)) bad.push(name + s + ':' + (r ? r.why : 'none'))
    if (name === 'idle' && r && r.win) idleWin++
  }
  expect(!bad.length, bad.join(' ')); expect(idleWin === 0, '何もしないで勝った ' + idleWin)
  return '16回 食い違いなし'
})

await t('言語・音ボタン', async () => {
  const p = await open(cb, { viewport: { width: 390, height: 844 } })
  const ja = await p.textContent('#tT'); await p.click('#bLang'); const en = await p.textContent('#tT')
  expect(ja !== en && /Plush/.test(en), ja + '/' + en)
  await p.click('#bSnd'); expect(await p.evaluate(() => Snd.muted) === true, 'mute')
  expect(!p.errs.length, p.errs.join(' | '))
  await p.context().close()
})

await t('1プレイ通し: 開始→無操作→取られる→結果→もう一回（WebKit）', async () => {
  const wb = await webkit.launch({})
  const p = await open(wb, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  await p.click('#bStart'); await p.waitForTimeout(500)
  await p.evaluate(() => { plush.S.t = plush.P.carryT - 0.05 })
  await p.waitForFunction(() => plush.G.state === 'res', null, { timeout: 15000 })
  await p.waitForFunction(() => !document.getElementById('vRes').hidden, null, { timeout: 6000 })
  expect((await p.textContent('#endBig')).length > 0, '結果が空')
  await p.click('#bAgain'); await p.waitForTimeout(300)
  expect(await p.evaluate(() => plush.G.state) === 'play', 'もう一回で始まらない')
  expect(!p.errs.length, p.errs.join(' | '))
  await wb.close()
})

await cb.close(); server.kill()
console.log(results.join('\n')); console.log(`\n${pass} ok / ${fail} fail`)
process.exit(fail ? 1 : 0)
