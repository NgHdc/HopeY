// Điều phối: 3 chế độ chơi
//   local: ván thử trên một máy, bạn điều khiển mọi người chơi (có công cụ dev)
//   host : chủ phòng online, giữ trạng thái thật và chạy luật
//   guest: khách online, gửi thao tác và vẽ trạng thái nhận được
import { APP_VERSION, PROTOCOL_VERSION, migrate } from './core/version.js';
import { createGame, applyAction, setOnline, viewFor, HOST_SEAT, FEST_TIMEOUT, CHOICE_PHASES } from './core/rules.js';
import { groupOf } from './core/board.js';
import { MAPS, DEFAULT_MAP, mapOf } from './core/maps/index.js';
import * as V from './ui/view.js';
import { createPieces, fpsMeter, toBase, goSide } from './ui/pieces.js';
import { createFx } from './ui/fx.js';
import { loadAvatars, spriteHtml, setAnim } from './render/sprite.js';
import { loadObjects, objectHtml, fogHtml } from './render/objects.js';
import { mountJuice } from './render/juice.js';
import { updateFund } from './render/customs.js';
import { openHost, joinHost, makeRoomCode, peerAvailable } from './net/peer.js';
import { createVoice } from './net/voice.js';
import { GFX_KEY, resolveGfx, gfxToggleLabel, supports3d } from './ui/gfx.js';
import { createBoardHost, hasWebGL, focusFor3d, rosterFor3d } from './ui/board3dHost.js';

const $ = s => document.querySelector(s);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const STEP_MS = 120;
const XL_KEY = 'phogiay-xomla';
const SESSION_KEY = 'phogiay-session-v2', LOCAL_KEY = 'phogiay-local', NAME_KEY = 'phogiay-name', MAP_KEY = 'phogiay-map';
const DEFAULT_NAMES = ['Lan', 'Minh', 'Hoa', 'Tuấn', 'Mai', 'Nam'];
const params = new URLSearchParams(location.search);
const isLocalhost = ['localhost', '127.0.0.1', ''].includes(location.hostname);
// Nhân vật pixel theo map: nạp avatars.json một lần mỗi map, rồi vẽ lại.
const cast = new Map(); // mapId → list (đã nạp) | 'loading'
const sprite = () => ({ list: V.avatars(), html: (list, k) => spriteHtml(list, k, { label: false }), setAnim });
const pieces = createPieces({ pieceSvg: V.pieceSvg, sprite });
let objectsReady = false, objectsLoading = false;
// L1: bố cục thử. `?layout=go` bật, `?layout=classic` tắt; nhớ lựa chọn trên máy này.
const LAYOUT_KEY = 'phogiay-layout';
const layoutParam = new URLSearchParams(location.search).get('layout');
if (layoutParam === 'go' || layoutParam === 'classic') try { localStorage.setItem(LAYOUT_KEY, JSON.stringify(layoutParam)); } catch { /* bỏ qua */ }
fetch('../content/xomla.json').then(r => r.json()).then(j => { V.setFestContent(j); if (app.screen === 'game') render(); }).catch(() => { /* lời mặc định */ });
const fx = createFx({ tileRect: i => (on3d() ? host3d.tileRect(i) : null) }); // hiệu ứng phản hồi pixel: xúc xắc lăn, tiền nảy số, con dấu, lật thẻ, nền động, âm thanh
if (params.has('fps')) fpsMeter();

const app = {
  mode: null,            // 'local' | 'host' | 'guest'
  fogClear: new Set(), fogGrow: new Set(), // K3: ô đang tan sương / khối đang mọc
  screen: 'home',        // 'home' | 'lobby' | 'game' | 'error'
  error: null,
  truth: null,           // trạng thái thật (local/host tự giữ; guest: bản mới nhất nhận được)
  S: null,               // trạng thái đang hiển thị (đi sau truth khi đang chạy hiệu ứng)
  me: -1, room: '', status: '', statusOk: false, started: false, seats: [], net: null, token: '', name: '',
  viewOverride: null, lastView: '', pos: null, animating: false, queue: Promise.resolve(),
  tab: 'land', review: false, modal: null, homeDraft: null, homeCount: 3,
  mapId: DEFAULT_MAP,    // map chọn ở trang đầu (ván thử) hoặc ở sảnh (chủ phòng)
  bet: 0,                // mức cược đang kéo ở thẻ Con bạc
  claim: null,           // K4: cửa sổ trình làng đang mở { step, pick: { id, ev, cond } }
  customFx: [],          // K4: lệ vừa ứng nghiệm / kết quả trình làng đang hiện
  fundShown: null,       // K4: số quỹ đình đang hiện (để đếm lên khi đổi)
};

// ---------- lưu trữ ----------
const store = {
  get: (k, s = localStorage) => { try { return JSON.parse(s.getItem(k)); } catch { return null; } },
  set: (k, v, s = localStorage) => { try { s.setItem(k, JSON.stringify(v)); } catch { /* đầy bộ nhớ */ } },
  del: (k, s = localStorage) => { try { s.removeItem(k); } catch { /* bỏ qua */ } },
};
Object.assign(app, { layout: store.get(LAYOUT_KEY) === 'classic' ? 'classic' : 'go', drawer: false, popup: false });
// K7/K9: đồ họa "3d" (sa bàn three.js, nạp lười) hay "simple" (bàn CSS). `?gfx=3d|simple` > đã lưu > 3D.
const WEBGL = hasWebGL();
app.gfx = resolveGfx({ param: params.get('gfx'), stored: store.get(GFX_KEY), webgl: WEBGL });
const host3d = createBoardHost({ onSlow: slowToast });
const can3d = () => WEBGL && app.layout === 'go' && !!app.S && supports3d(app.S, mapOf(app.S).id);
const use3d = () => app.gfx === '3d' && app.screen === 'game' && can3d() && (app.S.winner == null || app.review);
const on3d = () => use3d() && host3d.ready;
/** Sau mỗi render() ở màn chơi: nạp sa bàn (lần đầu), gắn canvas, đẩy trạng thái, đặt camera. */
function sync3d() {
  document.body.classList.toggle('gfx-3d', use3d());
  if (!use3d()) { $('.gfx-toast')?.remove(); if (host3d.ready) host3d.dispose(); return; }
  const id = mapOf(app.S).id, list = cast.get(id);
  if (!Array.isArray(list)) return; // avatars.json đang tải: useMap() vẽ lại khi xong
  const key = `${id}:${app.S.players.map(p => p.piece).join()}`;
  if (!host3d.isFor(key)) {
    host3d.ensure(id, rosterFor3d(app.S, list), key).then(() => sync3d()).catch(err => { console.error(err); app.gfx = 'simple'; render(); });
    return;
  }
  const S = app.S, pos = app.pos || S.players.map(p => p.pos);
  const viewTile = app.viewOverride && app.viewOverride.kind === 'tile' ? app.viewOverride.i : null;
  host3d.sync(S, app.pos, focusFor3d({ narrow: innerWidth < 700, turnTile: pos[S.turn], viewTile, zoom: app.focus ?? null }));
}
/** Máy chậm: báo một lần, không dùng confirm(). */
function slowToast() {
  if (document.querySelector('.gfx-toast')) return;
  const t = document.createElement('div');
  t.className = 'gfx-toast'; t.setAttribute('role', 'status');
  t.innerHTML = '<span>Máy chạy chậm. Chuyển sang đồ họa Đơn giản?</span><button class="btn xs" data-act="gfx">Chuyển</button><button class="btn xs ghost" data-act="gfx-toast-close">Thôi</button>';
  document.body.append(t);
  setTimeout(() => t.remove(), 8000); // không che bàn mãi; nút đổi vẫn nằm trong ngăn kéo
}
const roomKey = code => 'phogiay-room-' + code;
{ const m = store.get(MAP_KEY); if (MAPS[m]) app.mapId = m; }
function persist() {
  if (app.mode === 'local') store.set(LOCAL_KEY, { S: app.truth });
  if (app.mode === 'host') store.set(roomKey(app.room), { S: app.truth, at: Date.now(), seats: app.seats.map(x => ({ name: x.name, token: x.token, piece: x.piece })) });
}
/** P10: phòng mình làm chủ gần nhất còn đang chơi (trong 2 ngày). Dọn phòng cũ hơn. */
function lastHostRoom() {
  const rooms = [];
  try {
    for (let k = 0; k < localStorage.length; k++) {
      const key = localStorage.key(k);
      if (!key || !key.startsWith('phogiay-room-')) continue;
      const v = store.get(key);
      if (!v || !v.S || v.S.winner != null || !(Date.now() - (v.at || 0) < 2 * 864e5)) { rooms.push({ key, old: true }); continue; }
      rooms.push({ key, code: key.slice('phogiay-room-'.length), round: v.S.round || 1, at: v.at, name: v.seats && v.seats[0] && v.seats[0].name });
    }
  } catch { return null; }
  rooms.filter(r => r.old).forEach(r => store.del(r.key));
  return rooms.filter(r => !r.old).sort((a, b) => b.at - a.at)[0] || null;
}
const guestKey = code => 'phogiay-guest-' + code;
function setUrl(code) { try { history.replaceState(null, '', code ? '?room=' + code : location.pathname + (params.has('dev') ? '?dev' : '')); } catch { /* file:// */ } }
const roomUrl = code => location.href.split(/[?#]/)[0] + '?room=' + code;

// ---------- vẽ ----------
function ctx() {
  const S = app.S;
  const sv = JSON.stringify(S.view);
  // L1: thẻ vừa rút thì tự bật lên; đổi sang ô khác thì đóng
  if (sv !== app.lastView) { app.lastView = sv; app.viewOverride = null; app.popup = !!(S.view && S.view.kind === 'card'); }
  // Hội làng: mọi người chọn kín. Một máy thì lần lượt từng người chưa chọn.
  const fest = S.phase === 'secret' && S.fest && !S.fest.done ? S.fest : null;
  const me = app.mode === 'local' ? (fest ? festPicker(S) : S.turn) : app.me;
  if (!fest) app.handoff = null;
  const lost = app.mode === 'guest' && app.started && !app.statusOk;
  // X5: một máy + lựa chọn kín → che màn tới khi người kế tiếp bấm "Tôi là …"
  const curtain = app.mode === 'local' && fest && fest.seats.length > 1 && me != null && app.handoff !== me ? me : null;
  return {
    curtain, festReveal: !!app.festReveal && !!(S.fest && S.fest.done),
    me, mine: S.winner == null && (fest ? fest.seats.includes(me) && !fest.picked.includes(me) : me === S.turn), mode: app.mode, room: app.room, status: app.status,
    dev: app.mode === 'local', version: APP_VERSION, viewOverride: app.viewOverride, pos: app.pos, busy: app.animating,
    tab: app.tab, layer: true, banner: lost ? 'Mất kết nối với chủ phòng.' : '', bet: app.bet, watchers: watcherNames().length,
    social: app.mode === 'local' ? null : { chat: app.chat || [], open: app.chatOpen, mic: app.voice && app.me >= 0 ? { on: app.voice.on, msg: app.micMsg || '' } : null },
    sound: fx.sound, net: netBadge(),
    layout: app.layout, drawer: app.drawer, gfxLabel: gfxToggleLabel(app.gfx, can3d()), gfx3d: use3d(), popup: app.popup || (S.phase === 'buy' && me === S.turn),
    claim: app.claim, customFx: app.customFx, fundShown: app.fundShown, marks: loadMarks(),
  };
}
// ---------- K4: lệ làng ----------
/** Giả thuyết ✓/✗/? trong Sổ tay: chỉ lưu trên máy này, theo phòng (online) hoặc ván thử. */
const marksKey = () => `phogiay.marks.${app.room || 'local'}`;
function loadMarks() { return (app.S && app.S.xl && store.get(marksKey())) || {}; }
const MARK_NEXT = { '?': '✓', '✓': '✗', '✗': '?' };
function cycleMark(id, cond) {
  const m = loadMarks();
  (m[id] ||= {})[cond] = MARK_NEXT[(m[id] || {})[cond] || '?'];
  store.set(marksKey(), m);
}
/** Lệ ứng nghiệm và kết quả trình làng: hiện ~3 giây rồi tự tắt. `line` chọn câu bình giống nhau trên mọi máy. */
function flashCustoms(next, events) {
  const list = events.filter(e => e.type === 'custom' || e.type === 'claim').map(e => ({ ...e, line: next.log.length }));
  if (!list.length) return;
  app.customFx = list;
  const claim = list.find(e => e.type === 'claim');
  if (claim) { fx.play(claim.ok ? 'grand' : 'lose'); if (claim.ok) fx.shake(); } else fx.play('stamp');
  clearTimeout(app.customTimer);
  app.customTimer = setTimeout(() => { app.customFx = []; if (app.screen === 'game') render(); }, 3200);
}
let unJuice = () => {};
/** Sau mỗi lần vẽ: gắn lại juice (U16) và cho số quỹ đình đếm lên. */
function afterGameRender() {
  unJuice(); unJuice = () => {};
  const root = document.querySelector('.game.go');
  if (root) unJuice = mountJuice(root);
  const S = app.S, box = document.querySelector('.go-fund');
  if (S && S.xl && box && app.fundShown !== S.xl.fund) { updateFund(box, S.xl.fund); app.fundShown = S.xl.fund; }
}

/** K2: nhãn mạng trên thanh trên cùng (chỉ ván online). */
function netBadge() {
  if (app.mode === 'host') {
    const n = app.seats.filter((x, k) => k > 0 && x.online !== false).length, lost = app.seats.some((x, k) => k > 0 && x.online === false);
    return { ok: !lost, text: lost ? `${n} khách đang nối · có người rớt mạng` : `chủ phòng · ${n} khách đang nối` };
  }
  if (app.mode === 'guest') return app.statusOk ? { ok: true, text: 'đã nối chủ phòng' } : { ok: false, text: 'đang nối lại…' };
  return null;
}
/** Map đang hiện trên màn hình: ván đang chơi, map ở sảnh, hoặc map chọn ở trang đầu. */
function viewMapId() {
  if (app.screen === 'game' && app.S) return mapOf(app.S).id;
  if (app.screen === 'lobby') return app.mode === 'host' ? app.mapId : app.lobbyMap || DEFAULT_MAP;
  return app.mapId;
}
function useMap(id) {
  document.body.dataset.map = id;
  const got = cast.get(id);
  if (Array.isArray(got)) { V.setAvatars(got); return; }
  V.setAvatars([]);
  if (got === 'loading') return;
  cast.set(id, 'loading');
  loadAvatars(id).then(list => { cast.set(id, list); if (viewMapId() === id) render(); });
}
function render() {
  const root = $('#root');
  useMap(viewMapId());
  // giữ chữ đang gõ ở trang đầu khi vẽ lại
  if ($('#nm')) app.homeDraft = { name: $('#nm').value, code: $('#code') ? $('#code').value : '' };
  const cm = $('#chat-msg'), keep = cm && { v: cm.value, f: document.activeElement === cm, s: cm.selectionStart };
  if (app.screen === 'game' && app.S) {
    const c = ctx();
    root.innerHTML = app.S.winner != null && !app.review ? V.endHtml(app.S, c) : V.gameHtml(app.S, c);
  } else if (app.screen === 'error') root.innerHTML = V.errorHtml(app.error);
  else if (app.screen === 'lobby') renderLobby(root);
  else renderHome(root);
  syncPieces();
  $('#modal').innerHTML = app.modal ? V.modalHtml(app.modal) : '';
  const cm2 = $('#chat-msg');
  if (cm2 && keep) { cm2.value = keep.v; if (keep.f) { cm2.focus(); try { cm2.setSelectionRange(keep.s, keep.s); } catch { /* bỏ qua */ } } }
  const log = $('#chat-log'); if (log) log.scrollTop = log.scrollHeight;
  document.body.dataset.layout = app.screen === 'game' ? app.layout : '';
  if (app.screen === 'game') { camera(); afterGameRender(); } else { unJuice(); unJuice = () => {}; }
  fx.after(app.screen === 'game' ? app.S : null);
  sync3d();
  festClock();
  paintSpeaking();
}
/**
 * L1: khung nhìn. Màn rộng: thấy cả bàn. Điện thoại: phóng to và đặt ô của người đang tới lượt
 * (hoặc ô đang xem) vào giữa. Đổi khung xong thì đặt lại quân (lớp quân đọc vị trí ô trên màn hình).
 */
function camera() {
  const cam = $('.go .cam');
  if (!cam || !app.S) return;
  applyZoom(false);
  if (!objectsReady && !objectsLoading) {
    objectsLoading = true;
    loadObjects(mapOf(app.S).id).then(() => { objectsReady = true; camera(); }).catch(console.error);
  }
  cam.style.transform = '';
  const narrow = innerWidth < 700;
  if (narrow) {
    const v = app.viewOverride && app.viewOverride.kind === 'tile' ? app.viewOverride.i : (app.pos || app.S.players.map(p => p.pos))[app.S.turn];
    const t = $(`.board [data-tile="${v}"]`), st = $('.go-stage');
    if (t && st) {
      const a = t.getBoundingClientRect(), b = st.getBoundingClientRect(), s = 1.25;
      const dx = a.left + a.width / 2 - (b.left + b.width / 2);
      const focusY = app.popup || app.S.phase === 'buy' || app.S.phase === 'secret' ? 0.22 : 0.62;
      const dy = a.top + a.height / 2 - (b.top + b.height * focusY);
      cam.style.transform = `translate(${-dx}px, ${-dy}px) scale(${s})`;
    }
  }
  // Khối 3D: đặt trong lớp quân (painter's order), đáy ở 40% chiều sâu ô — nửa sau ô, chừa mép trước cho quân đứng
  if ($('.go-stage') && objectsReady) {
    pieces.setObjects(mapOf(app.S).tiles.map((_, i) => {
      const tile = $(`.go .board [data-tile="${i}"]`);
      if (!tile) return '';
      const box = toBase(tile.getBoundingClientRect());
      // sa bàn: nhà cao khoảng gấp đôi người (pieces.js pieceSize)
      const scale = Math.min(1.6, Math.max(.7, box.w / 50));
      // K3/U13: ô còn sương (Xóm lạ) chỉ có mây pixel, không vẽ khối kẻo lộ loại ô. Vừa mở thì mây tan rồi khối mọc.
      const clearing = app.fogClear.has(i);
      if (app.S.xl && (!app.S.xl.seen[i] || clearing)) {
        const fs = Math.max(1, Math.round(box.w / 26));
        const fog = fogHtml(i, { scale: fs, mapId: mapOf(app.S).id, clearing });
        return fog ? `<span class="tile-obj" data-tile="${i}" style="left:${box.x + box.w / 2}px;top:${box.y + box.h * 0.62}px;z-index:${Math.round(box.y + box.h * 0.62)}">${fog}</span>` : '';
      }
      const html = objectHtml({ tile: i, houses: app.S.houses[i] || 0,
        owner: app.S.owner[i] ?? -1, angle: Math.floor(i / 10) * 90,
        scale, mapId: mapOf(app.S).id, renovated: !!(app.S.reno && app.S.reno[i]) });
      // lô đất: hàng trên/dưới ở nửa xa camera; cột trái/phải ở phía ngoài bàn (người đứng phía trong)
      const side = goSide(i);
      const x = box.x + box.w * (side < 0 ? 0.3 : side > 0 ? 0.7 : 0.5), y = box.y + box.h * (side ? 0.66 : 0.46);
      const grow = app.fogGrow.has(i) ? html.replace('class="obj3d"', 'class="obj3d grow"') : html;
      return html ? `<span class="tile-obj" data-tile="${i}" style="left:${x}px;top:${y}px;z-index:${Math.round(y)}">${grow}</span>` : '';
    }).join(''));
  } else pieces.setObjects('');
  syncPieces();
}
/**
 * Camera bám quân (bàn 3D, màn rộng): phóng ZOOM lần quanh ô `app.focus`; null = toàn cảnh sa bàn.
 * .go-stage và lớp quân nhận cùng một phép biến đổi (gốc 0 0) và cùng chuyển tiếp CSS, nên quân/khối
 * (tính ở toạ độ gốc, xem pieces.toBase) luôn khớp ô trong lúc camera trượt.
 */
const ZOOM = 1.35;
function zoomTo(i) { if (app.focus === i) return; app.focus = i; if (on3d()) sync3d(); else applyZoom(true); }
function applyZoom(animate) {
  const st = $('.go-stage'), layer = pieces.layer;
  const off = !st || innerWidth < 700 || app.focus == null || matchMedia('(prefers-reduced-motion: reduce)').matches;
  let s = 1, tx = 0, ty = 0, ax = 0, ay = 0;
  if (st && !off) {
    const t = $(`.go .board [data-tile="${app.focus}"]`), g = st.parentElement.getBoundingClientRect();
    ax = g.left + scrollX + st.offsetLeft; ay = g.top + scrollY + st.offsetTop;
    if (t) {
      const r = toBase(t.getBoundingClientRect()), X = r.x + r.w / 2, Y = r.y + r.h / 2;
      s = ZOOM; tx = st.offsetWidth / 2 - s * (X - ax); ty = st.offsetHeight * 0.5 - s * (Y - ay);
    }
  }
  const one = s === 1, sTf = one ? '' : `translate(${tx}px, ${ty}px) scale(${s})`;
  const lTf = one ? '' : `translate(${ax + tx - s * ax}px, ${ay + ty - s * ay}px) scale(${s})`;
  const fresh = st && !st.dataset.zoom;
  if (st) st.dataset.zoom = '1';
  const els = [st, layer].filter(Boolean);
  if (!animate || fresh) els.forEach(e => { e.style.transition = 'none'; });
  if (st) st.style.transform = sTf;
  layer.style.transform = lTf;
  if (!animate || fresh) { void layer.offsetWidth; els.forEach(e => { e.style.transition = ''; }); }
}

/** Đặt quân đúng ô (lớp quân nằm ngoài #root nên render() không xóa nó). */
function syncPieces() {
  const S = app.screen === 'game' ? app.S : null;
  pieces.sync(S, app.pos, { me: S ? (app.mode === 'local' ? S.turn : app.me) : null });
}
function setStatus(s, ok = false) { app.status = s; app.statusOk = ok; if (app.screen !== 'home') render(); }

/** Hiện trạng thái mới, chạy hiệu ứng đi từng ô theo các sự kiện. */
function show(next, events = []) {
  app.queue = app.queue.then(async () => {
    const prev = app.S;
    const live = prev && app.screen === 'game';
    // xúc xắc lăn trước khi quân đi; thẻ vừa rút thì lật khi hiện
    const dice = live && events.find(e => e.type === 'dice');
    // K3: lật hội làng thì mở cửa sổ kết quả; lần lăn kế tiếp tự đóng
    if (events.some(e => e.type === 'fest-reveal')) app.festReveal = true;
    else if (dice || events.some(e => e.type === 'fest')) app.festReveal = false;
    if (dice) { app.animating = true; await fx.roll(dice.dice); }
    const card = live && events.find(e => e.type === 'card');
    if (card) fx.armCard(`${card.deck}:${card.id}:${next.log.length}`);
    const moving = live && events.some(e => e.type === 'move' || e.type === 'jump');
    if (moving) {
      app.animating = true;
      app.pos = prev.players.map(p => p.pos);
      app.S = next;
      render(); // một lần: khóa nút, hiện số tiền mới; quân vẫn đứng chỗ cũ
      for (const e of events) {
        // quân trượt trên lớp riêng, không vẽ lại trang ở mỗi bước
        if (on3d() && (e.type === 'move' || e.type === 'jump')) {
          const path = e.type === 'move' ? e.path : [e.to];
          if (path.length) { await host3d.walk(e.seat, path); app.pos[e.seat] = path[path.length - 1]; }
        } else if (e.type === 'move' && e.path.length) {
          await pieces.walk(next, app.pos, e.seat, e.path, STEP_MS); app.pos[e.seat] = e.path[e.path.length - 1]; pieces.emote(e.seat, 'jump', 420);
        } else if (e.type === 'jump') { await pieces.jump(next, app.pos, e.seat, e.to); app.pos[e.seat] = e.to; }
        else if (e.type === 'card') { render(); await sleep(700); }
      }
      app.pos = null; app.animating = false;
    }
    if (prev && app.screen === 'game') emotes(next, events);
    if (next.winner != null && (!prev || prev.winner == null)) app.review = false;
    app.S = next; app.animating = false;
    if (live) fogReveal(prev, next);
    render();
    if (live) stamps(prev, next, events);
    if (live) { flashCustoms(next, events); if (app.customFx.length) render(); }
    if (app.claim && (next.phase !== prev?.phase || next.turn !== prev?.turn)) app.claim = null;
    // Camera chỉ lại gần khi cần người chơi nhìn ô (mua đất, hội làng, chọn ô…), không bám theo từng bước (mỏi mắt);
    // xong việc thì lùi về toàn cảnh sa bàn
    // hội làng là cửa sổ cho cả bàn: không lại gần ô
    if (live && next.winner == null && CHOICE_PHASES.includes(next.phase) && next.phase !== 'secret') zoomTo(next.players[next.turn].pos);
    else if (app.focus != null) { app.focus = null; if (on3d()) sync3d(); else applyZoom(true); }
    const k = events.find(e => e.type === 'kingdom');
    if (k && next.players[k.seat]) {
      const D = mapOf(next).districts[2];
      ask({ strip: 'Bí mật của dải đất', stripR: 'Thanh Hóa', kicker: 'Ai giữ đủ ba nơi?', title: `${next.players[k.seat].name} lập nên Vương quốc Thanh Hóa`, text: D.reveal || '' });
    }
  });
  return app.queue;
}

/** K3: ô vừa mở sương → mây tan (360 ms, 3 khung) rồi khối 3D mọc. */
function fogReveal(prev, next) {
  if (!prev.xl || !next.xl) return;
  const opened = next.xl.seen.map((v, i) => (v && !prev.xl.seen[i] ? i : -1)).filter(i => i >= 0);
  if (!opened.length) return;
  for (const i of opened) app.fogClear.add(i);
  setTimeout(() => {
    for (const i of opened) { app.fogClear.delete(i); app.fogGrow.add(i); }
    if (app.screen === 'game' && app.layout === 'go') camera();
    setTimeout(() => { for (const i of opened) app.fogGrow.delete(i); }, 400);
  }, 380);
}

/** Con dấu cho ô vừa mua / sang tên / đủ khu, người vừa phá sản; thu tiền lớn thì nền lóe vàng. */
function stamps(prev, next, events) {
  if (app.screen !== 'game') return;
  const T = mapOf(next).tiles, full = (S, who, d) => groupOf(T, d).every(i => S.owner[i] === who);
  for (const k of Object.keys(next.owner)) {
    const a = prev.owner[k], b = next.owner[k], t = T[k];
    if (b == null || a === b) continue;
    const district = t && t.type === 'prop' && t.d != null && full(next, b, t.d) && !full(prev, b, t.d);
    fx.stamp(`.board [data-tile="${k}"]`, district ? 'district' : a == null ? 'bought' : 'transfer', district ? 'big' : '');
    if (district) fx.shake();
  }
  next.players.forEach((p, k) => {
    if (p.out && prev.players[k] && !prev.players[k].out) { fx.stamp(`.players .pl:nth-child(${k + 1})`, 'bankrupt', 'big'); fx.shake(true); fx.play('lose'); }
  });
  const big = events.find(e => e.type === 'money' && e.to != null && e.amt >= 300);
  if (big) fx.gold(big.to);
  // công trường: nhà mới rơi xuống, cải tạo thì quét sơn + lấp lánh; chủ nhà vui
  for (const e of events) {
    if (e.type === 'build') { fx.build(e.i, e.level); emoteSeat(e.seat, 'happy', 900); }
    if (e.type === 'renovate') { fx.renovate(e.i); emoteSeat(e.seat, 'happy', 1100); }
  }
}

/** Nhận tiền thì vui, mất tiền (thuê, thuế, phạt) hoặc vào Tù thì buồn. */
function emotes(S, events) {
  const mood = new Map();
  for (const e of events) {
    if (e.type === 'money' && e.amt > 0) {
      if (e.to != null) mood.set(e.to, 'happy');
      if (e.from != null) mood.set(e.from, 'sad');
    } else if (e.type === 'jump' && e.to === S.players[e.seat]?.pos && S.players[e.seat]?.jail) mood.set(e.seat, 'sad');
  }
  for (const [seat, anim] of mood) emoteSeat(seat, anim);
}

// ---------- hộp thoại ----------
function ask(m) { app.modal = m; render(); const b = document.querySelector('.modal [data-act=modal-ok], .modal [data-act=modal-cancel]'); if (b) b.focus(); }
function closeModal() { app.modal = null; render(); }

// ---------- thao tác ----------
const festPicker = S => S.fest.seats.find(k => !S.fest.picked.includes(k));
function act(action) {
  if (!app.truth) return;
  if (app.mode === 'local') commit(app.truth.phase === 'secret' ? festPicker(app.truth) : app.truth.turn, action);
  else if (app.mode === 'host') commit(0, action);
  else if (app.mode === 'guest' && app.net) app.net.send({ t: 'act', action });
}
function commit(seat, action) {
  const r = applyAction(app.truth, seat, action);
  if (!r.ok) return false;
  app.truth = r.state;
  festTimer();
  persist();
  broadcastState(r.events);
  show(r.state, r.events);
  return true;
}

/**
 * Hội làng: chủ phòng chờ tối đa FEST_TIMEOUT giây, hết giờ thì ai chưa chọn lấy mặc định.
 * Mọi máy (trừ một máy) hiện đếm ngược, tính từ lúc máy đó thấy trò mở.
 */
function festTimer() {
  const S = app.truth, open = S && S.phase === 'secret';
  if (app.mode === 'host' && open && !app.festTimer) {
    app.festTimer = setTimeout(() => { app.festTimer = null; if (app.truth && app.truth.phase === 'secret') commit(HOST_SEAT, { type: 'fest-default' }); }, FEST_TIMEOUT * 1000);
  } else if (!open && app.festTimer) { clearTimeout(app.festTimer); app.festTimer = null; }
}
function festClock() {
  const S = app.S, open = app.screen === 'game' && S && S.phase === 'secret' && app.mode !== 'local';
  if (!open) { clearInterval(app.festTick); app.festTick = null; app.festSince = null; return; }
  app.festSince ||= Date.now();
  const paint = () => { const el = $('#festleft'); if (el) el.textContent = Math.max(0, Math.ceil(FEST_TIMEOUT - (Date.now() - app.festSince) / 1000)); };
  paint();
  app.festTick ||= setInterval(paint, 500);
}

// ---------- ván thử trên máy ----------
function startLocal(n, dev, map = app.mapId, xomla = false) {
  const first = (store.get(NAME_KEY) || '').trim() || DEFAULT_NAMES[0];
  const names = [first, ...DEFAULT_NAMES.filter(x => x !== first)].slice(0, n);
  Object.assign(app, { mode: 'local', S: null, review: false, tab: 'land', screen: 'game' });
  app.truth = createGame(names, { dev, map, xomla });
  store.set(SESSION_KEY, { mode: 'local' }, sessionStorage);
  persist(); show(app.truth);
}
function resumeLocal() {
  const saved = store.get(LOCAL_KEY), S = saved && migrate(saved.S);
  if (!S) return false;
  Object.assign(app, { mode: 'local', truth: S, S: null, screen: 'game', review: false });
  store.set(SESSION_KEY, { mode: 'local' }, sessionStorage);
  show(S);
  return true;
}

// ---------- chủ phòng ----------
const seatOfPeer = id => app.seats.findIndex(x => x.peerId === id);
const freePiece = () => [0, 1, 2, 3, 4, 5].find(k => !app.seats.some(x => x.piece === k));
const MAX_WATCHERS = 10;
const cleanName = v => String(v || '').trim().slice(0, 14);
const watcherNames = () => (app.mode === 'host' ? [...app.watchers.values()] : app.watchers || []);
// ---------- chat + biểu cảm (P5): không thuộc trạng thái ván, chủ phòng chuyển tiếp cho mọi máy ----------
const CHAT_MAX = 30, EMOTE_IDS = new Set(V.EMOTES.map(e => e[0]));
const cleanText = v => String(v || '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 80);
/** Chặn gửi dồn: tối đa `n` lần trong `ms` cho mỗi khóa. */
function allow(key, n, ms) {
  const now = Date.now(), list = (app.rate.get(key) || []).filter(t => now - t < ms);
  if (list.length >= n) { app.rate.set(key, list); return false; }
  list.push(now); app.rate.set(key, list); return true;
}
function addChat(m) {
  if (!m || typeof m.text !== 'string' || typeof m.name !== 'string') return;
  app.chat.push({ name: m.name.slice(0, 24), text: m.text.slice(0, 80) });
  while (app.chat.length > CHAT_MAX) app.chat.shift();
  const log = $('#chat-log');
  if (log) { log.innerHTML = V.chatLogHtml(app.chat); log.scrollTop = log.scrollHeight; }
  const tg = $('.social-chat-toggle');
  if (tg) tg.textContent = V.chatToggleLabel(app.chat);
}
function showEmote(m) {
  if (!m || !EMOTE_IDS.has(m.id) || !Number.isInteger(m.seat) || app.screen !== 'game') return;
  const name = (V.EMOTES.find(e => e[0] === m.id) || [])[1];
  if (on3d()) return bubble3d(m.seat, V.emoteSrc(m.id), name);
  pieces.bubble(m.seat, V.emoteSrc(m.id), name);
}
/** Biểu cảm chat trên sa bàn: lớp quân CSS bị ẩn nên đặt bong bóng theo ô của người đó. */
function bubble3d(seat, src, label) {
  const p = app.S.players[seat], r = p && !p.out && host3d.tileRect(app.pos?.[seat] ?? p.pos);
  if (!r) return;
  const b = document.createElement('img');
  b.className = 'bubble-3d'; b.src = src; b.alt = label || '';
  b.style.left = `${r.left + r.width / 2}px`; b.style.top = `${r.top}px`;
  document.body.append(b);
  setTimeout(() => b.remove(), 2000);
}
/** Động tác nhân vật ở cả hai bản đồ họa. */
function emoteSeat(seat, anim, ms) { pieces.emote(seat, anim, ms); if (on3d()) host3d.emote(seat, anim); }
/** Chủ phòng: nhận tin chat/biểu cảm của `peerId` (null = chính chủ phòng), kiểm tra rồi gửi cho mọi máy. */
function relaySocial(peerId, d) {
  const seat = peerId == null ? 0 : seatOfPeer(peerId);
  const key = peerId == null ? 'host' : peerId;
  if (d.t === 'chat') {
    const text = cleanText(d.text);
    const name = seat >= 0 ? app.seats[seat].name : app.watchers.has(peerId) ? app.watchers.get(peerId) + ' (xem)' : '';
    if (!text || !name || !allow('c' + key, 5, 8000)) return;
    const m = { t: 'chat', name, text };
    addChat(m); app.net.broadcast(() => m);
  } else if (d.t === 'emote') {
    if (seat < 0 || !app.started || !EMOTE_IDS.has(d.id) || !allow('e' + key, 2, 2000)) return;
    const m = { t: 'emote', seat, id: d.id };
    showEmote(m); app.net.broadcast(() => m);
  }
}
function sendSocial(d) {
  if (app.mode === 'host') relaySocial(null, d);
  else if (app.mode === 'guest' && app.net) app.net.send(d);
}

function startHost(name, code) {
  Object.assign(app, { mode: 'host', room: code, me: 0, name, truth: null, S: null, review: false, watchers: new Map(), chat: [], rate: new Map(), chatOpen: false, xomla: !!store.get(XL_KEY) });
  store.set(SESSION_KEY, { mode: 'host', room: code, name }, sessionStorage);
  setUrl(code);
  const saved = store.get(roomKey(code)), S = saved && migrate(saved.S);
  if (S && saved.seats) {
    app.truth = S; app.started = true; app.screen = 'game';
    app.seats = saved.seats.map((x, i) => ({ ...x, piece: x.piece ?? i, peerId: null, online: i === 0 }));
    S.players.forEach((p, i) => { p.online = i === 0; });
    show(S);
  } else {
    app.started = false; app.screen = 'lobby';
    app.seats = [{ name, token: Math.random().toString(36).slice(2), peerId: null, online: true, piece: 0 }];
    render();
  }
  app.net = openHost(code, { onOpen: () => { setStatus('phòng đã mở', true); pushVoice(); }, onData: onHostData, onClose: onHostClose, onStatus: s => setStatus(s, s === 'phòng đã mở') });
  startVoice();
}
function onHostData(peerId, d) {
  if (!d || typeof d !== 'object') return;
  if (d.t === 'hello') {
    if (d.protocol !== PROTOCOL_VERSION) { app.net.send(peerId, { t: 'error', code: 'version', host: APP_VERSION }); return; }
    const name = String(d.name || '').trim().slice(0, 14) || 'Khách';
    const tok = String(d.token || '');
    let seat = tok ? app.seats.findIndex(x => x.token === tok) : -1;
    if (seat < 0 && !app.started && app.seats.length < 6) {
      app.seats.push({ name, token: tok, peerId, online: true, piece: freePiece() });
      seat = app.seats.length - 1;
    }
    if (seat < 0) {
      // P3: phòng đủ người hoặc ván đã bắt đầu → vào xem
      if (app.watchers.size >= MAX_WATCHERS && !app.watchers.has(peerId)) { app.net.send(peerId, { t: 'error', code: 'full' }); return; }
      app.watchers.set(peerId, name);
    }
    if (seat >= 0) {
      Object.assign(app.seats[seat], { peerId, online: true });
      if (!app.started) app.seats[seat].name = name;
      else { app.truth = setOnline(app.truth, seat, true); persist(); show(app.truth); }
    }
    broadcastLobby();
    if (app.started) broadcastState([]);
    render();
  } else if (d.t === 'piece') {
    const seat = seatOfPeer(peerId);
    if (seat > 0) choosePiece(seat, d.piece);
  } else if (d.t === 'chat' || d.t === 'emote') {
    relaySocial(peerId, d);
  } else if (d.t === 'mic') {
    const seat = seatOfPeer(peerId);
    if (seat > 0) { app.seats[seat].mic = !!d.on; pushVoice(); render(); }
  } else if (d.t === 'name') {
    // P4: đổi tên trong sảnh
    const seat = seatOfPeer(peerId), name = cleanName(d.name);
    if (seat > 0 && !app.started && name) { app.seats[seat].name = name; broadcastLobby(); render(); }
  } else if (d.t === 'act' && d.action && typeof d.action === 'object') {
    const seat = seatOfPeer(peerId), a = d.action;
    const value = Number.isInteger(a.value) ? a.value : a.value && typeof a.value === 'object' ? { face: String(a.value.face), bet: Number.isInteger(a.value.bet) ? a.value.bet : 0 } : undefined;
    if (seat > 0) commit(seat, { type: String(a.type), i: Number.isInteger(a.i) ? a.i : undefined, bet: Number.isInteger(a.bet) ? a.bet : undefined, pick: a.pick === 'even' || a.pick === 'odd' ? a.pick : undefined, n: Number.isInteger(a.n) ? a.n : undefined, value });
  }
}
function choosePiece(seat, piece) {
  if (app.started || !Number.isInteger(piece) || piece < 0 || piece > 5) return;
  if (app.seats.some((x, k) => k !== seat && x.piece === piece)) return;
  app.seats[seat].piece = piece;
  broadcastLobby(); render();
}
function onHostClose(peerId) {
  const seat = seatOfPeer(peerId);
  if (seat < 0) { if (app.watchers.delete(peerId)) { broadcastLobby(); render(); } return; }
  if (!app.started) app.seats.splice(seat, 1);
  else {
    app.seats[seat].online = false;
    app.truth = setOnline(app.truth, seat, false); persist();
    broadcastState([]); show(app.truth);
  }
  broadcastLobby(); render();
}
function broadcastLobby() {
  if (app.mode !== 'host') return;
  const seats = app.seats.map(x => ({ name: x.name, online: x.online, piece: x.piece }));
  const watchers = watcherNames();
  app.net.broadcast(id => ({ t: 'lobby', seats, you: seatOfPeer(id), started: app.started, map: app.mapId, xomla: !!app.xomla, watchers }));
  pushVoice();
}
function broadcastState(events) {
  if (app.mode !== 'host' || !app.net || !app.truth) return;
  // P9: mỗi máy chỉ nhận phần mình được thấy
  app.net.broadcast(id => { const you = seatOfPeer(id); return { t: 'state', S: viewFor(app.truth, you), events, you }; });
  pushVoice();
}
function startOnlineGame() {
  if (app.mode !== 'host' || app.seats.length < 2) return;
  app.truth = createGame(app.seats.map(x => x.name), { pieces: app.seats.map(x => x.piece), map: app.mapId, xomla: !!app.xomla });
  app.truth.players.forEach((p, i) => { p.online = app.seats[i].online; });
  Object.assign(app, { started: true, screen: 'game', S: null, review: false, tab: 'land' });
  persist(); broadcastLobby(); broadcastState([]); show(app.truth);
}

// ---------- khách ----------
function startGuest(name, code) {
  const ses = store.get(SESSION_KEY, sessionStorage);
  const token = (ses && ses.mode === 'guest' && ses.room === code && ses.token) || store.get(guestKey(code)) || Math.random().toString(36).slice(2) + Date.now().toString(36);
  store.set(guestKey(code), token);
  Object.assign(app, { mode: 'guest', room: code, name, token, seats: [], started: false, screen: 'lobby', truth: null, S: null, review: false, chat: [], chatOpen: false });
  store.set(SESSION_KEY, { mode: 'guest', room: code, name, token }, sessionStorage);
  setUrl(code);
  render();
  app.hello = { t: 'hello', name, token }; // giữ tham chiếu: đổi tên trong sảnh thì lần nối lại gửi tên mới
  app.net = joinHost(code, app.hello, { onData: onGuestData, onStatus: s => setStatus(s, s === 'đã vào phòng') });
  startVoice();
}
function onGuestData(d) {
  if (!d || typeof d !== 'object' || app.mode !== 'guest' || !app.net) return; // đã rời phòng: tin đến muộn thì bỏ
  if (d.t === 'lobby') {
    app.seats = d.seats; app.me = d.you; app.started = d.started; app.watchers = Array.isArray(d.watchers) ? d.watchers.map(String) : [];
    if (MAPS[d.map]) app.lobbyMap = d.map;
    app.lobbyXomla = !!d.xomla;
    if (!app.started) { app.screen = 'lobby'; render(); }
  } else if (d.t === 'state') {
    app.truth = d.S; app.me = d.you; app.started = true;
    if (app.screen !== 'game') { app.screen = 'game'; app.S = null; }
    show(d.S, d.events || []);
  } else if (d.t === 'voice') {
    if (app.voice) app.voice.set(d.list);
    app.voiceList = Array.isArray(d.list) ? d.list : [];
  } else if (d.t === 'chat') {
    addChat(d);
  } else if (d.t === 'emote') {
    showEmote(d);
  } else if (d.t === 'kicked') {
    // P4: chủ phòng mời ra. Bỏ mã ghế để lần sau vào lại là người mới.
    dropNet();
    app.net = null;
    store.del(SESSION_KEY, sessionStorage); store.del(guestKey(app.room));
    app.screen = 'error';
    app.error = { kicker: 'Đã rời phòng', title: `Chủ phòng đã mời bạn ra khỏi phòng ${app.room}.`, text: 'Bạn có thể vào lại bằng link phòng nếu chủ phòng đồng ý, hoặc mở phòng mới.', primary: ['home', 'Về trang đầu'] };
    render();
  } else if (d.t === 'error') {
    dropNet();
    app.net = null;
    app.screen = 'error';
    app.error = d.code === 'version'
      ? { kicker: 'Sao không vào được?', title: 'Hai máy đang dùng hai phiên bản khác nhau.', table: [['phòng', 'v' + d.host], ['máy bạn', 'v' + APP_VERSION, true]], text: 'Tải lại trang (Ctrl + F5) để lấy bản mới nhất, hoặc nhờ chủ phòng tải lại.', primary: ['reload', 'Tải lại trang'] }
      : { kicker: 'Hết chỗ', title: 'Phòng đã đủ 6 người.', text: 'Nhờ chủ phòng mở phòng mới, hoặc chờ ván sau.' };
    store.del(SESSION_KEY, sessionStorage);
    render();
  }
}

// ---------- mic (P8) ----------
function startVoice() {
  app.voice = createVoice(app.net, {
    mySeat: () => app.me,
    onSpeaking: () => paintSpeaking(),
    onError: text => { app.micMsg = text; render(); },
  });
  app.micMsg = '';
}
/** Chủ phòng: danh sách người đang ngồi (peer id + ghế + mic) cho mọi máy tự gọi nhau. */
function pushVoice() {
  if (app.mode !== 'host' || !app.net || !app.voice) return;
  const list = app.seats.map((x, k) => ({ id: k === 0 ? app.net.id() : x.online !== false ? x.peerId : null, seat: k, mic: !!x.mic })).filter(x => x.id);
  app.voice.set(list);
  app.net.broadcast(() => ({ t: 'voice', list }));
}
function paintSpeaking() {
  if (!app.voice) return;
  document.querySelectorAll('.players .pl').forEach((el, k) => el.classList.toggle('social-speaking', app.voice.speaking(k)));
}
async function toggleMic() {
  if (!app.voice || app.me < 0) return;
  app.micMsg = '';
  const on = await app.voice.toggle();
  if (app.mode === 'host') { app.seats[0].mic = on; pushVoice(); } else if (app.net) app.net.send({ t: 'mic', on });
  render();
}
function dropNet() {
  if (app.voice) app.voice.destroy();
  app.voice = null;
  if (app.net) app.net.destroy();
}

// ---------- rời / về trang đầu ----------
function goHome() {
  dropNet();
  store.del(SESSION_KEY, sessionStorage);
  Object.assign(app, { mode: null, screen: 'home', truth: null, S: null, net: null, room: '', status: '', started: false, seats: [], me: -1, viewOverride: null, pos: null, animating: false, modal: null, review: false });
  app.queue = Promise.resolve();
  pieces.clear();
  host3d.dispose();
  setUrl('');
  render();
}
function exit() {
  if (app.mode === 'host' && app.started && app.truth && app.truth.winner == null) {
    return ask({ strip: 'Rời phòng', stripR: 'chủ phòng', kicker: 'Đi thật à?', title: 'Bạn là chủ phòng: rời đi thì cả phòng tạm dừng.', text: `Ván vẫn được lưu trên máy này. Mở lại mã ${app.room} là mọi người chơi tiếp được.`, ok: 'Rời phòng', danger: true, cancel: 'Ở lại', onOk: goHome });
  }
  if (app.mode === 'host' || app.mode === 'guest') {
    if (app.truth && app.truth.winner != null) return goHome();
    return ask({ strip: 'Rời phòng', kicker: 'Đi thật à?', title: 'Rời phòng này?', text: app.started ? 'Bạn có thể quay lại bằng đúng link phòng trong tab này.' : '', ok: 'Rời phòng', danger: true, cancel: 'Ở lại', onOk: goHome });
  }
  goHome();
}

// ---------- trang đầu & sảnh ----------
function renderHome(root) {
  const urlCode = (params.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
  const local = store.get(LOCAL_KEY);
  const draft = app.homeDraft || {};
  const hostSave = peerAvailable() ? lastHostRoom() : null;
  root.innerHTML = V.homeHtml({ name: draft.name ?? store.get(NAME_KEY) ?? '', code: draft.code ?? urlCode, online: peerAvailable(), hasLocalSave: !!(local && local.S && local.S.winner == null), devDefault: isLocalhost || params.has('dev'), version: APP_VERSION, mapId: app.mapId, xomla: !!store.get(XL_KEY), hostSave });
  $('#count').querySelectorAll('button').forEach(b => { const on = +b.dataset.n === app.homeCount; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  const getName = () => {
    const v = $('#nm').value.trim().slice(0, 14);
    if (!v) { $('#err').textContent = 'nhập tên trước đã'; $('#nm').focus(); return null; }
    store.set(NAME_KEY, v); return v;
  };
  const on = (id, f) => { const el = $(id); if (el) el.onclick = e => { e.preventDefault(); f(); }; };
  on('#create', () => { const v = getName(); if (v) { app.homeDraft = null; startHost(v, makeRoomCode()); } });
  on('#join', () => {
    const v = getName(); if (!v) return;
    const c = ($('#code').value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (c.length !== 5) { $('#err').textContent = 'mã phòng có 5 ký tự'; $('#code').focus(); return; }
    app.homeDraft = null; startGuest(v, c);
  });
  const code = $('#code'); if (code) code.onkeydown = e => { if (e.key === 'Enter') $('#join').click(); };
  $('#count').onclick = e => {
    const b = e.target.closest('[data-n]'); if (!b) return;
    app.homeCount = +b.dataset.n;
    $('#count').querySelectorAll('button').forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
  };
  on('#local', () => { const v = $('#nm').value.trim(); if (v) store.set(NAME_KEY, v.slice(0, 14)); app.homeDraft = null; store.set(XL_KEY, $('#xlchk').checked); startLocal(app.homeCount, $('#devchk').checked, app.mapId, $('#xlchk').checked); });
  on('#resume-host', () => { app.homeDraft = null; startHost($('#nm').value.trim().slice(0, 14) || hostSave.name || 'Chủ phòng', hostSave.code); });
  on('#resume-local', () => { app.homeDraft = null; if (!resumeLocal()) $('#err').textContent = 'không mở được ván thử đã lưu'; });
}
function renderLobby(root) {
  const url = roomUrl(app.room), isHost = app.mode === 'host';
  const seats = app.seats.map(x => ({ ...x, piece: x.piece ?? 0 }));
  root.innerHTML = V.lobbyHtml({ watchers: watcherNames(), room: app.room, url, seats, me: app.me, isHost, canStart: isHost && app.seats.length >= 2 && app.net && app.net.isOpen(), status: app.status || 'đang kết nối…', statusOk: app.statusOk, mapId: isHost ? app.mapId : app.lobbyMap || DEFAULT_MAP, xomla: isHost ? !!app.xomla : !!app.lobbyXomla });
  if ($('#copy')) $('#copy').onclick = () => {
    $('#roomlink').select();
    (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).catch(() => document.execCommand('copy'));
    $('#copy').textContent = 'Đã chép';
  };
}

// ---------- sự kiện ----------
document.addEventListener('submit', e => {
  if (e.target.id !== 'chat-form') return;
  e.preventDefault();
  const inp = $('#chat-msg'), text = cleanText(inp.value);
  if (text) sendSocial({ t: 'chat', text });
  inp.value = '';
});
document.addEventListener('click', e => {
  // K4: cửa sổ trình làng (3 bước) và ô giả thuyết trong Sổ tay
  const cl = e.target.closest('[data-claim-id],[data-claim-ev],[data-claim-cond],[data-claim-next],[data-claim-back],[data-claim-submit]');
  if (cl && app.claim) {
    e.preventDefault();
    const d = cl.dataset, c = app.claim;
    if (d.claimId) { c.pick = { id: d.claimId }; c.step = 2; }
    else if (d.claimEv) { c.pick.ev = d.claimEv; delete c.pick.cond; c.step = 3; }
    else if (d.claimCond) c.pick.cond = d.claimCond;
    else if (d.claimNext) c.step = +d.claimNext;
    else if (d.claimBack) c.step = +d.claimBack;
    else if ('claimSubmit' in d && c.pick.id && c.pick.ev && c.pick.cond) { const a = { type: 'claim', ...c.pick }; app.claim = null; render(); act(a); return; }
    return render();
  }
  const mk = e.target.closest('[data-mark-custom]');
  if (mk) { e.preventDefault(); cycleMark(mk.dataset.markCustom, mk.dataset.markCond); return render(); }
  if (e.target.closest('.custom-dialog')) return; // bấm trong cửa sổ, không phải nền
  if (on3d() && host3d.isCanvas(e.target)) {
    const i = host3d.pick(e.clientX, e.clientY);
    if (i >= 0) { ctx(); app.viewOverride = { kind: 'tile', i }; app.popup = true; render(); }
    return;
  }
  const tile = e.target.closest('[data-tile]');
  if (tile && app.S && app.screen === 'game') { ctx(); app.viewOverride = { kind: 'tile', i: +tile.dataset.tile }; app.popup = true; render(); return; }
  const b = e.target.closest('[data-act]');
  if (!b) return;
  if (b.classList.contains('modal-bg') && e.target.closest('.modal')) return; // bấm trong hộp thoại, không phải nền
  e.preventDefault();
  const a = b.dataset.act, arg = b.dataset.arg === undefined || b.dataset.arg === '' ? undefined : (isNaN(+b.dataset.arg) ? b.dataset.arg : +b.dataset.arg);
  switch (a) {
    case 'modal-ok': { const f = app.modal && app.modal.onOk; closeModal(); if (f) f(); return; }
    case 'modal-cancel': return closeModal();
    case 'sound': fx.setSound(!fx.sound); return render();
    case 'layout': app.layout = app.layout === 'go' ? 'classic' : 'go'; store.set(LAYOUT_KEY, app.layout); app.drawer = false; return render();
    case 'drawer': app.drawer = !app.drawer; return render();
    case 'gfx': document.querySelector('.gfx-toast')?.remove(); app.gfx = app.gfx === '3d' ? 'simple' : '3d'; store.set(GFX_KEY, app.gfx); app.drawer = false; if (app.gfx !== '3d') host3d.dispose(); return render();
    case 'gfx-toast-close': document.querySelector('.gfx-toast')?.remove(); return;
    case 'go-close': app.popup = false; app.viewOverride = null; return render();
    case 'mic': return toggleMic();
    case 'rules': { const M = app.S && app.screen === 'game' ? mapOf(app.S) : MAPS[app.mapId]; return ask({ strip: 'Luật chơi', stripR: M.name, kicker: 'Chơi thế nào?', title: 'Những điều cần biết', html: V.rulesHtml(M, !!(app.S && app.screen === 'game' && app.S.xl && app.S.xl.customs && app.S.xl.customs.length)) }); }
    case 'map':
      if (!MAPS[arg]) return;
      if (app.mode === null) { app.mapId = arg; store.set(MAP_KEY, arg); return render(); }
      if (app.mode === 'host' && !app.started) { app.mapId = arg; store.set(MAP_KEY, arg); broadcastLobby(); return render(); }
      return;
    case 'xlmode':
      // X5: chủ phòng chọn chế độ trong sảnh, khách thấy qua tin 'lobby'
      if (app.mode !== 'host' || app.started) return;
      app.xomla = arg === 'on'; store.set(XL_KEY, app.xomla); broadcastLobby(); return render();
    case 'handoff': app.handoff = festPicker(app.truth); return render();
    case 'fest-close': app.festReveal = false; return render();
    case 'claim-open': if (app.S && V.claimBlock(app.S, ctx()) === '') { app.claim = { step: 1, pick: {} }; render(); } return;
    case 'claim-close': app.claim = null; return render();
    case 'exit': return exit();
    case 'home': return goHome();
    case 'reload': return location.reload();
    case 'tab': app.tab = arg; return render();
    case 'review': app.review = true; return render();
    case 'review-end': app.review = false; return render();
    case 'start': return startOnlineGame();
    case 'emote': return sendSocial({ t: 'emote', id: String(arg) });
    case 'chat-toggle': app.chatOpen = !app.chatOpen; return render();
    case 'kick': {
      if (app.mode !== 'host' || app.started || !(arg > 0) || !app.seats[arg]) return;
      const x = app.seats[arg];
      return ask({ strip: 'Sảnh chờ', kicker: 'Mời ra khỏi phòng?', title: `Mời ${x.name} ra?`, text: 'Người này sẽ thấy thông báo và về trang đầu. Họ vẫn vào lại được bằng link phòng.', ok: 'Mời ra', danger: true, cancel: 'Thôi', onOk: () => {
        const k = app.seats.indexOf(x);
        if (k <= 0 || app.started) return;
        if (x.peerId) app.net.send(x.peerId, { t: 'kicked' });
        app.seats.splice(k, 1); broadcastLobby(); render();
      } });
    }
    case 'rename': {
      const v = cleanName($('#rename') && $('#rename').value);
      if (!v || app.started) return;
      store.set(NAME_KEY, v);
      if (app.mode === 'host') { app.seats[0].name = v; app.name = v; store.set(SESSION_KEY, { mode: 'host', room: app.room, name: v }, sessionStorage); broadcastLobby(); return render(); }
      if (app.net) { app.name = v; if (app.hello) app.hello.name = v; store.set(SESSION_KEY, { mode: 'guest', room: app.room, name: v, token: app.token }, sessionStorage); app.net.send({ t: 'name', name: v }); }
      return;
    }
    case 'piece':
      if (app.mode === 'host') choosePiece(0, arg);
      else if (app.net) app.net.send({ t: 'piece', piece: arg });
      return;
    case 'new':
      if (app.mode === 'host') return startOnlineGame();
      if (app.mode === 'local') return startLocal(app.truth.players.length, app.truth.opts.dev, app.truth.map, !!app.truth.xl);
      return;
    case 'forfeit': {
      const p = app.truth.players[app.truth.turn];
      return ask({ strip: 'Người chơi rớt mạng', kicker: `Chờ ${p.name} hay đi tiếp?`, title: `Cho ${p.name} rời ván?`, text: 'Đất trả về phố, mọi người chơi tiếp.', ok: `Cho ${p.name} rời ván`, danger: true, cancel: 'Chờ thêm', onOk: () => commit(app.truth.turn, { type: 'forfeit' }) });
    }
    case 'bankrupt':
      return ask({ strip: 'Phá sản', kicker: 'Hết cách rồi?', title: 'Phá sản và rời ván?', text: app.truth && app.truth.xl ? 'Đất của bạn chuyển cho người bạn đang nợ (hoặc trả về phố), nợ được xóa. Bạn vẫn chơi tới hết ván nhưng chỉ nhận nửa lương và không mua đất được.' : 'Đất của bạn chuyển cho người bạn đang nợ (hoặc trả về phố). Bạn vẫn xem tiếp được.', ok: app.truth && app.truth.xl ? 'Đi làm thuê' : 'Phá sản', danger: true, cancel: 'Thử xoay xở tiếp', onOk: () => act({ type: 'bankrupt' }) });
    case 'dev-roll': return act({ type: 'roll', dice: [+$('#dv1').value, +$('#dv2').value] });
    case 'dev-money': return act({ type: 'debug', op: 'money', n: arg });
    case 'dev-goto': return act({ type: 'debug', op: 'goto', i: arg });
    case 'dev-own': return act({ type: 'debug', op: 'own', i: arg });
    case 'dev-own-district': { const T = mapOf(app.truth).tiles; groupOf(T, T[arg].d).forEach(i => act({ type: 'debug', op: 'own', i })); return; }
    case 'dev-card': { const [deck, id] = $('#dvc').value.split(':'); return act({ type: 'debug', op: 'card', deck, id: +id }); }
    case 'fly': case 'downgrade': return act({ type: a, i: arg });
    case 'move': return act({ type: 'move', n: arg });
    case 'gamble': return act({ type: 'gamble', bet: +$('#bet').value, pick: arg });
    case 'pick': {
      const kind = app.S && app.S.fest && app.S.fest.kind, v = +($('#fv') || {}).value || 0;
      return act({ type: 'pick', value: kind === 'baucua' ? { face: arg, bet: v } : kind === 'auction' && arg === 0 ? 0 : v });
    }
    case 'build': case 'sell': case 'mort': case 'unmort': case 'renovate': return act({ type: a, i: arg });
    default: return act({ type: a });
  }
});
document.addEventListener('input', e => {
  if (e.target.dataset && e.target.dataset.out) { const o = $('#' + e.target.dataset.out); if (o) o.textContent = e.target.value; return; }
  if (e.target.id !== 'bet') return;
  app.bet = +e.target.value;
  const v = $('#betv'), w = $('#betw');
  if (v) v.textContent = app.bet + ' ₫g';
  if (w) w.textContent = app.bet * 2;
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && app.modal) return closeModal();
  if (e.key === 'Escape' && app.claim) { app.claim = null; return render(); }
  if (app.modal || app.screen !== 'game' || !app.S || app.animating || /INPUT|SELECT|TEXTAREA|BUTTON/.test(e.target.tagName) && e.code === 'Space' || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || !ctx().mine) return;
  if (e.code === 'Space') { e.preventDefault(); act({ type: 'roll' }); }
  else if (e.key === 'b' || e.key === 'B') act({ type: 'buy' });
  else if (e.key === 's' || e.key === 'S') act({ type: 'skip' });
  else if (e.key === 'e' || e.key === 'E') act({ type: 'end' });
});

// ---------- khởi động ----------
const ses = store.get(SESSION_KEY, sessionStorage);
if (ses && ses.mode === 'host' && peerAvailable()) startHost(ses.name, ses.room);
else if (ses && ses.mode === 'guest' && peerAvailable()) startGuest(ses.name, ses.room);
else if (ses && ses.mode === 'local' && resumeLocal()) { /* đã mở lại ván thử */ }
else if (params.has('local')) startLocal(Math.min(6, Math.max(2, +params.get('local') || 3)), isLocalhost || params.has('dev'), app.mapId, params.has('xomla'));
else render();

addEventListener('resize', () => (app.screen === 'game' && app.layout === 'go' ? camera() : syncPieces()));
if (typeof ResizeObserver === 'function') new ResizeObserver(syncPieces).observe($('#root'));
if (document.fonts) document.fonts.ready.then(syncPieces);

// cho script kiểm thử
window.__phogiay = { app, act, startHost, startGuest, startOnlineGame, startLocal, version: APP_VERSION };
