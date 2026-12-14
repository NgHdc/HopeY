// Kiểm thử trên trình duyệt thật (Edge/Chrome headless, qua DevTools Protocol).
//   1. Ván thử trên máy: vào thẳng bàn cờ, công cụ dev, thoát về trang đầu
//   2. Online: 2 browser context riêng (như 2 máy) → tạo phòng → vào phòng → chơi → so trạng thái
// Cần: server dev đang chạy (npm run dev) và có internet (PeerJS).
// Chạy: npm run e2e   ·   biến môi trường: BASE_URL, BROWSER, SHOTS (thư mục lưu ảnh chụp)
import { spawn } from 'node:child_process';
import { writeFileSync, mkdtempSync, existsSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:5173/src/';
const SHOTS = process.env.SHOTS || '';
const BROWSER = process.env.BROWSER || [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].find(existsSync);
if (!BROWSER) { console.error('Không tìm thấy Chrome/Edge. Đặt biến BROWSER.'); process.exit(2); }
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

const sleep = ms => new Promise(r => setTimeout(r, ms));
const port = 9300 + Math.floor(Math.random() * 500);
const br = spawn(BROWSER, ['--headless=new', '--disable-gpu', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required', `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'pg-'))}`, 'about:blank'], { stdio: 'ignore' });

let ver;
for (let i = 0; i < 50 && !ver; i++) { try { ver = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { await sleep(200); } }
const ws = new WebSocket(ver.webSocketDebuggerUrl);
await new Promise(r => (ws.onopen = r));
let id = 0; const pending = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
const send = (method, params = {}, sessionId) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });

async function openPage(url, width = 1440, height = 900) {
  // bài này kiểm lớp quân CSS: chạy bản Đơn giản (sa bàn 3D có tests/e2e/gfx3d.mjs)
  url += (url.includes('?') ? '&' : '?') + 'gfx=simple';
  const { result: { browserContextId } } = await send('Target.createBrowserContext');
  const { result: { targetId } } = await send('Target.createTarget', { url, browserContextId });
  const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 }, sessionId);
  await send('Page.enable', {}, sessionId);
  const ev = async expr => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }, sessionId);
    if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || JSON.stringify(r.result.exceptionDetails));
    return r.result.result.value;
  };
  const shot = async name => { if (!SHOTS) return; const r = await send('Page.captureScreenshot', { format: 'png' }, sessionId); writeFileSync(join(SHOTS, name), Buffer.from(r.result.data, 'base64')); };
  const ready = async () => { for (let i = 0; i < 125; i++) { try { if (await ev('!!window.__phogiay')) return; } catch { /* đang tải */ } await sleep(200); } throw new Error('trang không tải được: ' + url); };
  await ready();
  return { ev, shot };
}
async function until(f, ms = 25000) { const t = Date.now(); while (Date.now() - t < ms) { try { if (await f()) return true; } catch { /* thử lại */ } await sleep(300); } return false; }

const toFest = kind => `(() => { const S = __phogiay.app.truth, o = +Object.keys(S.xl.fests).find(i => S.xl.fests[i] === '${kind}'); __phogiay.act({ type: 'debug', op: 'goto', i: S.layout.indexOf(o) }); return true; })()`;
let failed = 0;
const check = (ok, msg) => { console.log(`${ok ? '✓' : '✗'} ${msg}`); if (!ok) failed++; };

try {
  // ---------- 1. ván thử trên máy ----------
  const L = await openPage(BASE + '?local=3&dev');
  check(await until(() => L.ev(`__phogiay.app.screen === 'game'`), 5000), 'ván thử: vào thẳng bàn cờ không cần phòng');
  check(await L.ev(`!!document.querySelector('.dev')`), 'ván thử: có công cụ dev');
  await L.ev(`document.getElementById('dv1').value='1'; document.getElementById('dv2').value='2'; document.querySelector('[data-act=dev-roll]').click()`);
  await until(() => L.ev(`!__phogiay.app.animating && __phogiay.app.truth.phase === 'buy'`), 5000);
  check(await L.ev(`__phogiay.app.truth.players[0].pos === 3`), 'ván thử: đặt xúc xắc 1+2 → ô 3');
  // lớp quân (src/ui/pieces.js): quân đứng trong đúng ô, và #root không bị vẽ lại ở mỗi bước đi
  const inTile = `(() => { const t = document.querySelector('.board [data-tile="' + __phogiay.app.S.players[0].pos + '"]').getBoundingClientRect(); const e = document.querySelector('.pieces-layer .pc[data-seat="0"]').getBoundingClientRect(); const x = e.left + e.width / 2, y = e.bottom - 3; /* chân quân (bố cục 3D: nhân vật đứng nổi trên ô) */ return x > t.left && x < t.right && y > t.top && y < t.bottom; })()`;
  check(await L.ev(inTile), 'lớp quân: quân nằm trong ô 3');
  await L.ev(`window.__rr = 0; new MutationObserver(l => { window.__rr += l.length; }).observe(document.getElementById('root'), { childList: true })`);
  await L.ev(`document.querySelector('[data-act=skip]').click()`); await sleep(150);
  await L.ev(`document.querySelector('[data-act=end]').click()`);
  await until(() => L.ev(`__phogiay.app.truth.phase === 'roll' && !__phogiay.app.animating`), 5000);
  await L.ev(`window.__rr = 0; document.getElementById('dv1').value='5'; document.getElementById('dv2').value='6'; document.querySelector('[data-act=dev-roll]').click()`);
  await until(() => L.ev(`!__phogiay.app.animating && __phogiay.app.truth.players[1].pos === 11`), 6000);
  check(await L.ev(`window.__rr <= 4`), 'lớp quân: đi 11 ô mà trang chỉ vẽ lại ≤ 2 lần');
  check(await L.ev(inTile.replaceAll('players[0]', 'players[1]').replace('seat="0"', 'seat="1"')), 'lớp quân: quân người 2 tới đúng ô 11');
  await L.ev(`if (__phogiay.app.truth.phase === 'buy') document.querySelector('[data-act=skip]').click()`); await sleep(150);
  await L.ev(`document.querySelector('[data-act=end]').click()`);
  await until(() => L.ev(`__phogiay.app.truth.phase === 'roll' && !__phogiay.app.animating`), 5000);
  await L.ev(`document.getElementById('dv1').value='1'; document.getElementById('dv2').value='2'; document.querySelector('[data-act=dev-roll]').click()`);
  await until(() => L.ev(`!__phogiay.app.animating`), 5000);
  await L.shot('local-game.png');
  // thẻ Vận mệnh qua giao diện (map Việt Nam là mặc định)
  check(await L.ev(`__phogiay.app.truth.map === 'vietnam'`), 'ván thử: mặc định là map Việt Nam');
  const endTurn = async () => {
    await until(() => L.ev('!__phogiay.app.animating'), 5000);
    await L.ev(`if (__phogiay.app.truth.phase === 'buy') document.querySelector('[data-act=skip]').click()`);
    await sleep(150);
    await L.ev(`document.querySelector('[data-act=end]').click()`);
    await until(() => L.ev(`__phogiay.app.truth.phase === 'roll' && !__phogiay.app.animating`), 5000);
  };
  await endTurn();
  await L.ev(`document.getElementById('dvc').value = 'v:6'; document.querySelector('[data-act=dev-card]').click()`);
  check(await until(() => L.ev(`__phogiay.app.truth.phase === 'gamble' && !!document.getElementById('bet')`), 3000), 'Con bạc: hiện thanh cược');
  await L.ev(`const b = document.getElementById('bet'); b.value = '100'; b.dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('[data-act=gamble][data-arg=even]').click()`);
  check(await until(() => L.ev(`!!__phogiay.app.truth.gamble && __phogiay.app.truth.gamble.bet === 100`), 3000), 'Con bạc: cược 100 vào chẵn');
  await until(() => L.ev('!__phogiay.app.animating'), 5000);
  check(await L.ev(`!!document.querySelector('.gamble-res')`), 'Con bạc: hiện kết quả xúc xắc cược');
  await L.shot('vn-gamble.png');
  await endTurn();
  await L.ev(`document.getElementById('dvc').value = 'v:4'; document.querySelector('[data-act=dev-card]').click()`);
  check(await until(() => L.ev(`__phogiay.app.truth.phase === 'fly' && !!document.querySelector('.board.picking')`), 3000), 'Máy bay: bàn cờ sáng ô chọn được');
  await L.ev(`document.querySelector('[data-tile="39"]').click()`);
  await sleep(100);
  await L.ev(`document.querySelector('.dock [data-act=fly]').click()`);
  check(await until(() => L.ev(`__phogiay.app.truth.players[__phogiay.app.truth.turn].pos === 39`), 3000), 'Máy bay: bay tới Hồ Gươm');
  await L.shot('vn-fly.png');
  check(await L.ev(`!!document.querySelector('[data-act=exit]')`), 'ván thử: có nút thoát');
  await L.ev(`document.querySelector('[data-act=exit]').click()`);
  check(await until(() => L.ev(`__phogiay.app.screen === 'home' && !!document.getElementById('resume-local')`), 3000), 'ván thử: thoát về trang đầu, có nút tiếp tục');
  await L.shot('home.png');
  await L.ev(`document.getElementById('resume-local').click()`);
  check(await until(() => L.ev(`__phogiay.app.screen === 'game'`), 3000), 'ván thử: tiếp tục ván đã lưu');
  await L.ev(`document.querySelector('[data-act=tab][data-arg=log]').click()`);
  check(await L.ev(`document.querySelectorAll('.log li').length > 0`), 'ván thử: tab nhật ký');
  // kết thúc ván: hai người lần lượt phá sản → còn một người thắng
  for (let k = 0; k < 2; k++) {
    await until(() => L.ev('!__phogiay.app.animating'), 5000);
    await L.ev(`__phogiay.act({ type: 'debug', op: 'money', n: -5000 }); __phogiay.act({ type: 'bankrupt' })`);
    await sleep(300);
  }
  check(await until(() => L.ev(`!!document.querySelector('.end-hero')`), 5000), 'ván thử: màn hình kết thúc ván');
  await L.shot('end.png');
  // điện thoại
  const M = await openPage(BASE + '?local=4&dev', 390, 844);
  check(await until(() => M.ev(`__phogiay.app.screen === 'game'`), 5000), 'điện thoại: vào bàn cờ');
  await M.shot('mobile-game.png');
  // T1: bố cục 3D + hiệu ứng (điện thoại: khung nhìn đổi theo người tới lượt)
  const camT = `getComputedStyle(document.querySelector('.go-stage .cam')).transform`;
  await M.ev(`document.getElementById('dv1').value='1'; document.getElementById('dv2').value='2'; document.querySelector('[data-act=dev-roll]').click()`);
  await until(() => M.ev(`!__phogiay.app.animating && __phogiay.app.truth.phase === 'buy'`), 5000);
  const cam0 = await M.ev(camT);
  await M.ev(`document.querySelector('[data-act=skip]').click()`); await sleep(150);
  await M.ev(`document.querySelector('[data-act=end]').click()`);
  await until(() => M.ev(`__phogiay.app.truth.turn === 1 && !__phogiay.app.animating`), 5000);
  check(await until(async () => (await M.ev(camT)) !== cam0, 3000), 'T1 điện thoại: khung nhìn đổi khi tới lượt người khác');
  const T = await openPage(BASE + '?local=2&dev');
  check(await T.ev(`!!document.querySelector('.game.go .board-3d')`), 'T1: bố cục 3D là mặc định');
  await T.ev(`document.querySelector('.go-menu').click()`);
  check(await until(() => T.ev(`!!document.querySelector('.go-drawer.open')`), 2000), 'T1: mở ngăn kéo');
  await T.ev(`document.querySelector('.go-menu').click()`);
  check(await until(() => T.ev(`!document.querySelector('.go-drawer.open')`), 2000), 'T1: đóng ngăn kéo');
  await T.ev(`document.getElementById('dv1').value='1'; document.getElementById('dv2').value='2'; document.querySelector('[data-act=dev-roll]').click()`);
  await until(() => T.ev(`!__phogiay.app.animating && __phogiay.app.truth.phase === 'buy'`), 5000);
  await T.ev(`document.querySelector('[data-act=buy]').click()`);
  check(await until(() => T.ev(`!!document.querySelector('.fx-stamp img[src*="stamp-bought"]')`), 3000), 'T1: con dấu "ĐÃ MUA" hiện khi mua đất');
  // xây nhà: nhận đủ quận của ô 3 (công cụ dev) rồi xây → khối 3D có ở ô vừa xây
  await until(() => T.ev('!__phogiay.app.animating'), 3000);
  const d = await T.ev(`document.querySelector('.board [data-tile="3"]').dataset.d`);
  await T.ev(`[...document.querySelectorAll('.board [data-d="${d}"]')].map(e => +e.dataset.tile).forEach(i => __phogiay.act({ type: 'debug', op: 'own', i })); true`);
  await T.ev(`__phogiay.act({ type: 'build', i: 3 }); true`);
  check(await until(() => T.ev(`__phogiay.app.truth.houses[3] === 1 && !!document.querySelector('.fx-build')`), 3000), 'T1: hiệu ứng xây nhà');
  check(await until(() => T.ev(`!!document.querySelector('.tile-obj[data-tile="3"] .obj3d')`), 5000), 'T1: khối 3D có ở ô vừa xây');
  await T.ev(`document.querySelector('[data-act=end]').click()`);
  await until(() => T.ev(`__phogiay.app.truth.phase === 'roll' && !__phogiay.app.animating`), 5000);
  await T.ev(`document.getElementById('dvc').value = 'v:4'; document.querySelector('[data-act=dev-card]').click()`);
  check(await until(() => T.ev(`!!document.querySelector('.go-pop .card')`), 3000), 'T1: rút thẻ thì thẻ bật lên');
  await T.shot('t1-go.png');
  // X5: Xóm lạ một máy, lựa chọn kín → màn che chuyền máy giữa từng người
  const X = await openPage(BASE + '?local=3&dev&xomla');
  check(await until(() => X.ev(`__phogiay.app.screen === 'game' && !!__phogiay.app.truth.xl`), 5000), 'X5 một máy: vào ván Xóm lạ');
  check(await until(() => X.ev(`document.querySelectorAll('.obj-fog').length >= 30`), 8000), 'K3: ô sương có mây pixel trên bàn 3D');
  await X.ev(toFest('market'));
  check(await until(() => X.ev(`__phogiay.app.truth.phase === 'secret' && !!document.querySelector('.curtain')`), 6000), 'X5 một máy: tới hội làng thì che màn');
  check(await X.ev(`!document.querySelector('.dock.fest #fv') && /Đưa máy cho/.test(document.querySelector('.curtain').textContent)`), 'X5 một máy: màn che giấu ô chọn, ghi tên người cầm máy');
  await X.shot('xomla-curtain.png');
  for (let k = 0; k < 3; k++) {
    const who = await X.ev(`__phogiay.app.truth.players[__phogiay.app.truth.fest.seats.find(s => !__phogiay.app.truth.fest.picked.includes(s))].name`);
    check(await until(() => X.ev(`(document.querySelector('.curtain h2')?.textContent || '').includes(${JSON.stringify(who)})`), 3000), `X5 một máy: màn che gọi ${who}`);
    await X.ev(`document.getElementById('handoff').click()`);
    check(await until(() => X.ev(`!document.querySelector('.curtain') && !!document.querySelector('.dock.fest #fv')`), 3000), `X5 một máy: ${who} xác nhận thì thấy ô chọn`);
    await until(() => X.ev(`!__phogiay.app.animating && !document.querySelector('.dock.fest [data-act=pick]').disabled`), 5000);
    await X.ev(`document.getElementById('fv').value = '${20 + k * 20}'; document.querySelector('.dock.fest [data-act=pick]').click()`);
    await sleep(200);
  }
  check(await until(() => X.ev(`__phogiay.app.truth.fest && __phogiay.app.truth.fest.done && !document.querySelector('.curtain')`), 5000), 'X5 một máy: ba người chọn xong thì lật, hết màn che');
  check(await until(() => X.ev(`!!document.querySelector('.go-pop.fest-reveal .fest-axis')`), 3000), 'K3: cửa sổ lật kết quả đoán giá chợ');
  await X.shot('xomla-reveal.png');
  await X.ev(`document.querySelector('[data-act=fest-close]').click()`);
  check(await until(() => X.ev(`!document.querySelector('.fest-reveal')`), 2000), 'K3: đóng cửa sổ kết quả');

  // ---------- 2. online hai máy ----------
  const A = await openPage(BASE), B = await openPage(BASE);
  const online = await A.ev('typeof Peer === "function"');
  if (!online) { check(false, 'online: không tải được PeerJS (cần internet)'); throw new Error('bỏ qua phần online'); }
  const code = 'T' + Math.random().toString(36).slice(2, 6).toUpperCase().replace(/[^A-Z0-9]/g, 'X');
  await A.ev(`__phogiay.startHost('Lan', '${code}')`);
  check(await until(() => A.ev('__phogiay.app.net.isOpen()')), `online: mở phòng ${code}`);
  await B.ev(`__phogiay.startGuest('Minh', '${code}')`);
  check(await until(() => A.ev('__phogiay.app.seats.length === 2')), 'online: khách vào phòng');
  await sleep(400); await B.shot('online-lobby-guest.png');
  await B.ev(`document.querySelector('[data-act=piece][data-arg="3"]').click()`);
  check(await until(() => A.ev('__phogiay.app.seats[1].piece === 3')), 'online: khách chọn quân lục giác');
  // P4: đổi tên trong sảnh, chủ phòng mời một người ra
  await B.ev(`document.getElementById('rename').value = 'Minh Hai'; document.querySelector('[data-act=rename]').click()`);
  check(await until(() => A.ev(`__phogiay.app.seats[1].name === 'Minh Hai'`)), 'P4: khách đổi tên trong sảnh');
  const D = await openPage(BASE);
  await D.ev(`__phogiay.startGuest('Dung', '${code}')`);
  check(await until(() => A.ev('__phogiay.app.seats.length === 3')), 'P4: người thứ ba vào sảnh');
  await A.ev(`document.querySelector('[data-act=kick][data-arg="2"]').click()`);
  await until(() => A.ev(`!!document.querySelector('.modal [data-act=modal-ok]')`), 3000);
  await A.ev(`document.querySelector('.modal [data-act=modal-ok]').click()`);
  check(await until(() => D.ev(`__phogiay.app.screen === 'error'`)) && await A.ev('__phogiay.app.seats.length === 2'), 'P4: chủ phòng mời người thứ ba ra, họ thấy thông báo');
  await A.shot('online-lobby-host.png');
  await A.ev('__phogiay.startOnlineGame()');
  check(await until(() => B.ev(`__phogiay.app.screen === 'game' && __phogiay.app.me === 1`)), 'online: khách nhận bàn cờ');
  check(await B.ev(`__phogiay.app.truth.map === 'vietnam'`), 'online: khách nhận đúng map chủ phòng chọn');
  // P3: vào khi ván đã bắt đầu → làm khán giả
  const C = await openPage(BASE);
  await C.ev(`__phogiay.startGuest('Xem', '${code}')`);
  check(await until(() => C.ev(`__phogiay.app.screen === 'game' && __phogiay.app.me === -1`)), 'P3: người vào muộn thành khán giả, thấy bàn cờ');
  check(await until(() => A.ev('__phogiay.app.watchers.size === 1')), 'P3: chủ phòng đếm được 1 người xem');
  await C.ev(`__phogiay.act({ type: 'roll' })`); await sleep(500);
  check(await A.ev(`__phogiay.app.truth.phase === 'roll' && __phogiay.app.truth.turn === 0`), 'P3: khán giả không thao tác được');
  // P5: chat + biểu cảm
  await B.ev(`document.getElementById('chat-msg').value = 'Chào cả xóm <b>'; document.querySelector('#chat-form button').click()`);
  check(await until(() => A.ev(`[...document.querySelectorAll('#chat-log li')].some(li => li.textContent === 'Minh Hai: Chào cả xóm <b>')`), 8000), 'P5: chủ phòng thấy tin chat của khách (chữ thô, không thành HTML)');
  check(await until(() => C.ev(`document.querySelectorAll('#chat-log li').length === 1`), 8000), 'P5: khán giả cũng thấy tin chat');
  await C.ev(`document.getElementById('chat-msg').value = 'xem thôi'; document.querySelector('#chat-form button').click()`);
  check(await until(() => B.ev(`[...document.querySelectorAll('#chat-log li')].some(li => li.textContent === 'Xem (xem): xem thôi')`), 8000), 'P5: khán giả chat được, tên có ghi (xem)');
  check(await C.ev(`!document.querySelector('[data-act=emote]')`), 'P5: khán giả không có nút biểu cảm');
  await B.ev(`document.querySelector('[data-act=emote][data-arg=heart]').click()`);
  check(await until(() => A.ev(`!!document.querySelector('.pc[data-seat="1"] .social-bubble img[src$="heart.png"]')`), 8000), 'P5: biểu cảm hiện trên đầu quân của khách ở máy chủ phòng');
  await A.shot('online-chat-host.png');
  // K2: nhãn mạng + huy hiệu
  check(await A.ev(`!!document.querySelector('.topbar .social-net') && /chủ phòng/.test(document.querySelector('.players .pl .social-badge')?.textContent || '')`), 'K2: chủ phòng có nhãn mạng và huy hiệu chủ phòng');
  // P8: khách mở mic → chủ phòng nhận tiếng; khán giả không có nút mic
  check(await C.ev(`!document.querySelector('[data-act=mic]')`), 'P8: khán giả không có nút mic');
  await B.ev(`document.querySelector('[data-act=mic]').click()`);
  check(await until(() => A.ev(`__phogiay.app.seats[1].mic === true && document.querySelectorAll('audio.voice').length === 1`), 10000), 'P8: khách mở mic, chủ phòng nhận được tiếng');
  check(await B.ev(`document.querySelector('[data-act=mic]').getAttribute('aria-pressed') === 'true'`), 'P8: nút mic của khách ở trạng thái đang mở');
  await B.ev(`document.querySelector('[data-act=mic]').click()`);
  check(await until(() => A.ev(`__phogiay.app.seats[1].mic === false && document.querySelectorAll('audio.voice').length === 0`), 10000), 'P8: khách tắt mic, chủ phòng thôi nhận tiếng');
  await B.ev(`__phogiay.act({ type: 'roll' })`); await sleep(800);
  check(await A.ev(`__phogiay.app.truth.turn === 0 && __phogiay.app.truth.phase === 'roll'`), 'online: khách lăn trái lượt bị chặn');
  for (let k = 0; k < 24; k++) {
    const st = await A.ev('({ turn: __phogiay.app.truth.turn, phase: __phogiay.app.truth.phase })');
    const W = st.turn === 0 ? A : B, type = { roll: 'roll', buy: 'buy', gamble: 'gamble', fly: 'fly', downgrade: 'downgrade' }[st.phase] || 'end';
    await until(() => W.ev('!__phogiay.app.animating'), 8000);
    // phase lựa chọn của thẻ Vận mệnh: cược tối thiểu, bay tới ô kế bên, hạ ô có nhà đầu tiên
    const extra = { gamble: ", bet: 50, pick: 'even'", fly: ', i: (__phogiay.app.truth.players[__phogiay.app.truth.turn].pos + 1) % 40 === 30 ? 31 : (__phogiay.app.truth.players[__phogiay.app.truth.turn].pos + 1) % 40', downgrade: ', i: +Object.keys(__phogiay.app.truth.houses).find(i => __phogiay.app.truth.owner[i] !== __phogiay.app.truth.turn)' }[type] || '';
    await W.ev(`__phogiay.act({ type: '${type}'${extra} })`);
    await sleep(type === 'roll' ? 600 : 250);
  }
  await until(() => B.ev('!__phogiay.app.animating'), 8000); await sleep(500);
  const pick = 'JSON.stringify({ m: __phogiay.app.truth.players.map(p => p.money), o: __phogiay.app.truth.owner, r: __phogiay.app.truth.round })';
  const sa = await A.ev(pick), sb = await B.ev(pick);
  check(sa === sb, `online: hai máy cùng trạng thái ${sa}`);
  check(await B.ev(`__phogiay.app.truth.rng === 0 && Object.values(__phogiay.app.truth.decks).every(d => d.every(x => x === -1))`), 'P9: khách không nhận mầm xúc xắc và thứ tự thẻ');
  // P10: chủ phòng tải lại trang → mở lại ván, khách tự nối lại
  await A.ev('setTimeout(() => location.reload(), 50), true');
  await sleep(1500);
  check(await until(() => A.ev(`__phogiay.app.screen === 'game' && __phogiay.app.net.isOpen()`), 60000), 'P10: chủ phòng tải lại trang, ván mở lại');
  check(await until(() => A.ev(`__phogiay.app.truth.players[1].online === true`), 60000), 'P10: khách tự nối lại sau khi chủ phòng tải lại');
  await sleep(800);
  const sa2 = await A.ev(pick), sb2 = await B.ev(pick);
  check(sa2 === sa && sb2 === sa, 'P10: sau khi nối lại, hai máy vẫn cùng trạng thái cũ');
  await B.shot('online-game-guest.png');
  await A.shot('online-game-host.png');
  await B.ev(`document.querySelector('[data-act=exit]').click()`);
  check(await until(() => B.ev(`!!document.querySelector('.modal [data-act=modal-ok]')`), 3000), 'online: rời phòng hỏi lại bằng hộp thoại');
  await B.ev(`document.querySelector('.modal [data-act=modal-ok]').click()`);
  check(await until(() => A.ev(`__phogiay.app.truth.players[1].online === false`), 8000), 'online: khách rời phòng → chủ phòng thấy mất kết nối');

  // ---------- 3. Xóm lạ online (X5): chủ phòng chọn chế độ, 2 khách, chơi tới hội làng ----------
  const H = await openPage(BASE), G1 = await openPage(BASE), G2 = await openPage(BASE, 390, 844);
  const code2 = 'X' + Math.random().toString(36).slice(2, 6).toUpperCase().replace(/[^A-Z0-9]/g, 'X');
  await H.ev(`__phogiay.startHost('Lan', '${code2}')`);
  check(await until(() => H.ev('__phogiay.app.net.isOpen()')), `Xóm lạ online: mở phòng ${code2}`);
  await G1.ev(`__phogiay.startGuest('Minh', '${code2}')`);
  await until(() => H.ev('__phogiay.app.seats.length === 2')); // vào lần lượt: Minh ghế 1, Hoa ghế 2
  await G2.ev(`__phogiay.startGuest('Hoa', '${code2}')`);
  check(await until(() => H.ev('__phogiay.app.seats.length === 3')), 'Xóm lạ online: 2 khách vào sảnh');
  await H.ev(`document.querySelector('[data-act=xlmode][data-arg=on]').click()`);
  check(await until(() => G1.ev(`document.getElementById('lobby-mode')?.textContent === 'Xóm lạ'`) && G2.ev(`document.getElementById('lobby-mode')?.textContent === 'Xóm lạ'`)), 'Xóm lạ online: khách thấy chủ phòng chọn Xóm lạ');
  await G1.shot('xomla-lobby-guest.png');
  await H.ev('__phogiay.startOnlineGame()');
  check(await until(() => G1.ev(`__phogiay.app.screen === 'game' && !!__phogiay.app.truth.xl`) && G2.ev(`__phogiay.app.screen === 'game' && !!__phogiay.app.truth.xl`)), 'Xóm lạ online: hai khách nhận bàn Xóm lạ');
  check(await G1.ev(`(() => { const S = __phogiay.app.truth; return S.layout.every((o, i) => S.xl.seen[i] || o < 0); })()`), 'Xóm lạ online: khách không biết thứ tự ô dưới sương');
  // T2 (0.10): khách chỉ nhận tên lệ, không nhận điều kiện lệ chưa lộ
  check(await G1.ev(`(() => { const c = __phogiay.app.truth.xl.customs; return c.length === 3 && c.every(x => x.known || !('cond' in x)); })()`), 'Lệ làng online: khách không nhận điều kiện lệ chưa lộ');
  check(await H.ev(`__phogiay.app.truth.xl.customs.every(x => !!x.cond)`), 'Lệ làng online: chủ phòng giữ điều kiện thật');
  await H.ev(`__phogiay.app.truth.opts.dev = true; true`); // chỉ để test: cho chủ phòng dùng lệnh 'goto'
  await H.ev(toFest('market'));
  check(await until(() => G1.ev(`__phogiay.app.truth.phase === 'secret'`) && G2.ev(`__phogiay.app.truth.phase === 'secret'`)), 'Xóm lạ online: cả bàn vào hội làng');
  await G1.ev(`__phogiay.act({ type: 'pick', value: 30 })`);
  check(await until(() => G2.ev(`__phogiay.app.truth.fest.picked.includes(1)`)), 'Xóm lạ online: khách khác biết Minh đã chọn');
  check(await G2.ev(`Object.keys(__phogiay.app.truth.fest.picks).length === 0`), 'Xóm lạ online: nhưng không thấy Minh chọn số nào');
  check(await G1.ev(`__phogiay.app.truth.fest.picks[1] === 30`), 'Xóm lạ online: Minh thấy lựa chọn của mình');
  await G2.shot('xomla-fest-guest-390.png');
  await G2.ev(`__phogiay.act({ type: 'pick', value: 60 })`);
  await H.ev(`__phogiay.act({ type: 'pick', value: 90 })`);
  check(await until(() => G1.ev(`__phogiay.app.truth.fest.done`) && G2.ev(`__phogiay.app.truth.fest.done`)), 'Xóm lạ online: đủ 3 người thì lật cho cả bàn');
  const fr = 'JSON.stringify(__phogiay.app.truth.fest.result)';
  const r0 = await H.ev(fr), r1 = await G1.ev(fr), r2 = await G2.ev(fr);
  check(r0 === r1 && r1 === r2 && /"winners":\[1\]/.test(r0), `Xóm lạ online: ba máy cùng kết quả, Minh (30) gần 2/3 trung bình nhất ${r0}`);

  // ---------- T2: lệ làng trên một máy, bấm như người thật ----------
  for (const [w, h, tag] of [[1440, 900, '1440'], [390, 844, '390']]) {
    const C = await openPage(BASE + '?local=3&dev&xomla', w, h);
    await until(() => C.ev(`__phogiay.app.screen === 'game'`), 8000);
    // ép lệ biết trước để kiểm đúng/sai; cho quỹ có tiền
    await C.ev(`(() => { const S = __phogiay.app.truth; S.xl.customs = [{ id: 'si_dien', cond: 'under500', owner: null, known: false }, { id: 'phep_vua', cond: 'richest', owner: null, known: false }]; S.xl.notes = { si_dien: [], phep_vua: [] }; S.xl.fund = 200; __phogiay.app.S = S; return true; })()`);
    await C.ev(`(() => { __phogiay.act({ type: 'end' }); return true; })()`).catch(() => {});
    const click = sel => C.ev(`(() => { const b = document.querySelector(${JSON.stringify(sel)}); if (!b || b.disabled) return false; b.click(); return true; })()`);
    check(await until(() => click('[data-act="claim-open"]'), 5000), `Lệ làng ${tag}: bấm Trình làng mở cửa sổ`);
    check(await until(() => C.ev(`!!document.querySelector('.go-claim .custom-dialog')`), 3000), `Lệ làng ${tag}: cửa sổ 3 bước hiện`);
    await click('[data-claim-id="si_dien"]'); await click('[data-claim-ev="buy"]'); await click('[data-claim-cond="round100"]');
    await C.shot(`customs-claim-${tag}.png`);
    await click('[data-claim-submit]');
    check(await until(() => C.ev(`__phogiay.app.truth.xl.fund === 280 && __phogiay.app.truth.xl.claimed`), 5000), `Lệ làng ${tag}: đoán sai, quỹ lên 280`);
    check(await until(() => C.ev(`!!document.querySelector('.custom-stamp.wrong')`), 3000), `Lệ làng ${tag}: hiện dấu SAI`);
    check(await C.ev(`document.querySelector('[data-act="claim-open"]')?.disabled !== false`), `Lệ làng ${tag}: lượt này không trình làng lần nữa`);
    await C.shot(`customs-wrong-${tag}.png`);
    // sang lượt sau, trình làng đúng
    await C.ev(`(() => { const S = __phogiay.app.truth; if (S.phase !== 'end') { S.phase = 'end'; } __phogiay.act({ type: 'end' }); return true; })()`);
    await until(() => click('[data-act="claim-open"]'), 5000);
    await click('[data-claim-id="si_dien"]'); await click('[data-claim-ev="buy"]'); await click('[data-claim-cond="under500"]'); await click('[data-claim-submit]');
    check(await until(() => C.ev(`__phogiay.app.truth.xl.customs[0].known && __phogiay.app.truth.xl.fund === 140`), 5000), `Lệ làng ${tag}: đoán đúng, ẵm nửa quỹ, lệ vào hương ước`);
    await sleep(400); await C.shot(`customs-ok-${tag}.png`);
    await C.ev(`(() => { __phogiay.app.drawer = true; __phogiay.app.tab = 'notes'; return true; })()`); await click('[data-act="tab"][data-arg="notes"]');
    await sleep(300); await C.shot(`customs-notes-${tag}.png`);
    check(await C.ev(`document.documentElement.scrollWidth <= innerWidth + 1`), `Lệ làng ${tag}: không tràn ngang`);
  }
} catch (e) {
  if (e.message !== 'bỏ qua phần online') { console.log('✗ lỗi:', e.message); failed++; }
}
ws.close(); br.kill();
console.log(failed ? `\n${failed} kiểm tra thất bại` : '\nTất cả kiểm tra đều qua');
process.exit(failed ? 1 : 0);
