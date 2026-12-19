// K7/K9 · E2E sa bàn 3D trong game thật: ?gfx=3d có canvas và vẽ; ?gfx=simple không tải three.js;
// 2 bot chơi N lượt ở mỗi chế độ, 0 lỗi console. Chạy: node tests/e2e/gfx3d.mjs (BASE_URL, BROWSER, SHOTS, ACTIONS).
import { spawn } from 'node:child_process';
import { writeFileSync, mkdtempSync, existsSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:5173/src/';
const SHOTS = process.env.SHOTS || '';
const ACTIONS = +(process.env.ACTIONS || 80);
const BROWSER = process.env.BROWSER || [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium',
].find(existsSync);
if (!BROWSER) { console.error('Không tìm thấy Chrome/Edge. Đặt biến BROWSER.'); process.exit(2); }
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

const sleep = ms => new Promise(r => setTimeout(r, ms));
const port = 9300 + Math.floor(Math.random() * 500);
// WebGL trong headless: SwiftShader (không cần GPU thật)
const br = spawn(BROWSER, ['--headless=new', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'pg3d-'))}`, 'about:blank'], { stdio: 'ignore' });

let ver;
for (let i = 0; i < 150 && !ver; i++) { try { ver = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { await sleep(200); } }
const ws = new WebSocket(ver.webSocketDebuggerUrl);
await new Promise(r => (ws.onopen = r));
ws.onclose = () => { console.log('✗ trình duyệt đóng kết nối'); process.exit(1); };
br.on('exit', c => console.log('trình duyệt thoát, mã', c));
let id = 0; const pending = new Map(); const errors = new Map();
ws.onmessage = e => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; }
  const list = m.sessionId && errors.get(m.sessionId);
  if (!list) return;
  if (m.method === 'Runtime.exceptionThrown') list.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') list.push(m.params.args.map(a => a.value ?? a.description).join(' '));
};
const send = (method, params = {}, sessionId) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });

async function openPage(url, width = 1440, height = 900) {
  const { result: { browserContextId } } = await send('Target.createBrowserContext');
  const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
  const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
  const errs = []; errors.set(sessionId, errs);
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 }, sessionId);
  await send('Runtime.enable', {}, sessionId);
  await send('Page.enable', {}, sessionId);
  await send('Page.navigate', { url }, sessionId);
  const ev = async expr => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }, sessionId);
    if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || JSON.stringify(r.result.exceptionDetails));
    return r.result.result.value;
  };
  const shot = async name => { if (!SHOTS) return; const r = await send('Page.captureScreenshot', { format: 'png' }, sessionId); writeFileSync(join(SHOTS, name), Buffer.from(r.result.data, 'base64')); };
  for (let i = 0; i < 125; i++) { try { if (await ev('!!window.__phogiay')) break; } catch { /* đang tải */ } await sleep(200); }
  const close = () => send('Target.closeTarget', { targetId });
  return { ev, shot, errs, close };
}
async function until(f, ms = 25000) { const t = Date.now(); while (Date.now() - t < ms) { try { if (await f()) return true; } catch { /* thử lại */ } await sleep(300); } return false; }
let failed = 0;
const check = (ok, msg) => { console.log(`${ok ? '✓' : '✗'} ${msg}`); if (!ok) failed++; };

// 2 bot chơi tối đa n hành động; trả số hành động đã làm và ván đã xong chưa.
const botPlay = n => `(async () => {
  const { botSeats, botAct, botRng } = await import('../src/core/bots.js');
  const r = botRng(7), app = __phogiay.app, wait = () => new Promise(res => setTimeout(res, 60));
  let k = 0, t0 = performance.now(), fr = 0; const f = () => { fr++; requestAnimationFrame(f); }; requestAnimationFrame(f);
  for (; k < ${n} && app.truth.winner == null && performance.now() - t0 < 60000; k++) {
    for (let t = 0; t < 400 && app.animating; t++) await wait();
    const seat = botSeats(app.truth)[0];
    const a = seat == null ? null : botAct(app.truth, seat, 'balanced', r);
    if (!a) break;
    __phogiay.act(a); await wait();
  }
  for (let t = 0; t < 400 && app.animating; t++) await wait();
  const sec = (performance.now() - t0) / 1000;
  return { k, done: app.truth.winner != null, fps: Math.round(fr / sec), sec: Math.round(sec), phase: app.truth.phase, animating: app.animating };
})()`;

try {
  // K15: map × chế độ × khung hình. Map chọn qua localStorage như người chơi thật.
  for (const [mode, w, h, map] of [['3d', 1440, 900, 'vietnam'], ['3d', 390, 844, 'vietnam'], ['simple', 1440, 900, 'vietnam'],
    ['3d', 1440, 900, 'classic'], ['3d', 390, 844, 'classic']]) {
    const tag = `${map}-${mode}-${w}`;
    const P = await openPage(`${BASE}?dev`, w, h);
    await P.ev(`localStorage.setItem('phogiay-map', JSON.stringify('${map}')); sessionStorage.clear(); location.href = '${BASE}?local=2&dev&gfx=${mode}'; true`); await sleep(1500);
    check(await until(() => P.ev(`__phogiay.app.screen === 'game'`), 8000), `${tag}: vào bàn cờ`);
    check(await until(() => P.ev(`document.querySelector('.game.go')?.dataset.map === '${map}'`), 8000), `${tag}: đúng map`);
    if (mode === '3d') {
      check(await until(() => P.ev(`!!document.querySelector('.go-stage #board3d')`), 20000), `${tag}: canvas sa bàn nằm trong .go-stage`);
      check(await until(() => P.ev(`(window.__styleReport?.().drawCalls || 0) > 0`), 20000), `${tag}: sa bàn đang vẽ (drawCalls > 0)`);
      check(await P.ev(`getComputedStyle(document.querySelector('.pieces-layer')).display === 'none'`), `${tag}: ẩn lớp quân CSS`);
    } else {
      check(await P.ev(`!document.querySelector('#board3d')`), `${tag}: không có canvas 3D`);
      check(await P.ev(`!performance.getEntriesByType('resource').some(e => /three/.test(e.name))`), `${tag}: không tải three.js`);
    }
    const res = await P.ev(botPlay(ACTIONS));
    // headless vẽ WebGL bằng CPU (SwiftShader, 2–4 hình/s): 3D chỉ đòi bot đi được vài bước
    check(res.k >= (mode === '3d' ? 3 : Math.min(10, ACTIONS)), `${tag}: 2 bot chơi ${res.k} hành động trong ${res.sec}s, ${res.fps} hình/s${res.done ? ', ván xong' : ''} (phase ${res.phase}, animating ${res.animating})`);
    if (mode === '3d') check(await P.ev(`!!document.querySelector('.go-stage #board3d')`), `${tag}: canvas còn sau nhiều lần vẽ lại`);
    await P.shot(`gfx-${tag}.png`);
    check(P.errs.length === 0, `${tag}: 0 lỗi console${P.errs.length ? ' — ' + P.errs.slice(0, 3).join(' | ').slice(0, 400) : ''}`);
    await P.close();
  }

  // ván không lên được sa bàn (supports3d) hoặc chưa bật 3D: phải dùng bản Đơn giản, không tải three.js
  for (const [name, q, store] of [
    ['mặc định (chưa chọn)', 'local=2&dev'], ['Xóm lạ', 'local=2&dev&xomla&gfx=3d'], ['5 người', 'local=5&dev&gfx=3d'],
    ['Phố Giấy 5 người', 'local=5&dev&gfx=3d', 'classic'], ['Phố Giấy Xóm lạ', 'local=2&dev&xomla&gfx=3d', 'classic'],
  ]) {
    const P = await openPage(BASE + '?' + (store ? 'dev' : q));
    if (store) { await P.ev(`localStorage.setItem('phogiay-map', JSON.stringify('${store}')); sessionStorage.clear(); location.href = '${BASE}?${q}'; true`); await sleep(1500); }
    check(await until(() => P.ev(`__phogiay.app.screen === 'game' && !!document.querySelector('.go-stage')`), 8000), `${name}: vào bàn cờ`);
    await sleep(1500);
    if (store && !/xomla/.test(q)) check(await P.ev(`document.querySelector('.game.go').dataset.map === '${store}'`), `${name}: đúng map`);
    check(await P.ev(`!document.querySelector('#board3d') && !document.body.classList.contains('gfx-3d') && !performance.getEntriesByType('resource').some(e => /three/.test(e.name))`), `${name}: bản Đơn giản, không tải three.js`);
    check(P.errs.length === 0, `${name}: 0 lỗi console ${P.errs.slice(0, 2).join(' | ').slice(0, 300)}`);
    await P.close();
  }
  // đổi đồ họa giữa lúc quân đang đi: ván không được đứng
  {
    const P = await openPage(BASE + '?local=2&dev&gfx=3d', 900, 700);
    await until(() => P.ev(`!!document.querySelector('.go-stage #board3d') && !__phogiay.app.animating`), 20000);
    await P.ev(`document.getElementById('dv1').value='5'; document.getElementById('dv2').value='6'; document.querySelector('[data-act=dev-roll]').click(); true`);
    check(await until(() => P.ev(`__phogiay.app.animating && !!__phogiay.app.pos`), 15000), 'đổi giữa chừng: quân đang đi');
    await P.ev(`document.querySelector('.go-drawer [data-act=gfx]').click(); true`);
    check(await until(() => P.ev(`!__phogiay.app.animating && __phogiay.app.S.players[0].pos === 11 && !document.querySelector('#board3d')`), 8000), 'đổi giữa chừng: ván đi tiếp ở bản Đơn giản');
    check(P.errs.length === 0, `đổi giữa chừng: 0 lỗi console ${P.errs.slice(0, 2).join(' | ').slice(0, 300)}`);
    await P.close();
  }
} catch (e) { console.log('✗ lỗi:', e.message); failed++; }
ws.close(); br.kill();
console.log(failed ? `\n${failed} kiểm tra thất bại` : '\nTất cả kiểm tra đều qua');
process.exit(failed ? 1 : 0);
