// Luật chơi thuần: không DOM, không mạng, không Math.random.
// applyAction(state, seat, action) → { ok, state, events }. Trạng thái cũ không bị sửa.
// Mọi số ngẫu nhiên lấy từ state.rng (có seed) → cùng seed + cùng thao tác = cùng ván.
// Bàn cờ, bộ thẻ, luật riêng lấy từ map của ván (S.map → ./maps/).
import { START_MONEY, SALARY, JAIL, GO_JAIL, BAIL, CUR, buyable, groupOf, unmortCost } from './board.js';
import { MAPS, mapOf } from './maps/index.js';
import { SCHEMA_VERSION } from './version.js';
import { CUSTOM_EVENTS, CUSTOM_CONDS, CLAIM_FINE, CLAIM_PRESTIGE, CLAIM_POT, NOTES_MAX, customOf, pickCustoms, condHolds } from './customs.js';

const LOG_MAX = 80;
/** Cải tạo nhà: trả bằng giá một nhà, tiền thuê ô đó ×RENO_MULT; mỗi ô một lần, mất khi ô hết nhà. */
export const RENO_MULT = 1.5;
const MAX_DISCOUNT = 2, BET_MIN = 50, BET_MAX = 500;
/** Phase chờ người chơi chọn giữa lượt. */
export const CHOICE_PHASES = ['buy', 'downgrade', 'fly', 'gamble', 'move', 'secret'];
/** Phase được trình làng (đầu lượt hoặc cuối lượt, không chen giữa lựa chọn). */
export const CLAIM_PHASES = ['roll', 'end'];
// Chế độ Xóm lạ (docs/XOM_LA.md): bàn xáo + sương mù, chọn cách đi, 12 vòng chấm uy tín.
export const XL_ROUNDS = 12, XL_EXPLORE = 10;
/**
 * Các con số cân bằng của Xóm lạ, gom một chỗ để công cụ cân bằng (tools/balance.mjs) quét thử.
 * Trong game không ai đổi chúng; chỉ giả lập mới gán giá trị khác.
 */
export const XL_TUNE = { houseMult: 1.2, exploreEvery: 3, marketPrize: 100, bcPrestige: 1, bcCapPct: 10, betMax: BET_MAX, claimPrestige: CLAIM_PRESTIGE, claimPot: CLAIM_POT, claimFine: CLAIM_FINE };
const CORNERS = [0, 10, 20, 30];
// Hội làng (X3): 3 trò, mỗi trò một ô (thay 3 ô thẻ của map). Chủ phòng chờ tối đa FEST_TIMEOUT giây.
export const FEST_KINDS = ['auction', 'baucua', 'market'];
export const FEST_TIMEOUT = 30, BC_MIN = 10, BC_FACES = ['bau', 'cua', 'tom', 'ca', 'ga', 'nai'], MARKET_ITEMS = 12;
export const MARKET_PRIZE = 100; // giá trị gốc của XL_TUNE.marketPrize (test dùng)
/** Ghế hệ thống: chỉ chủ phòng (hoặc máy chơi local) gửi được thao tác với ghế này, vd. hết giờ hội làng. */
export const HOST_SEAT = -1;

// ---------- số ngẫu nhiên (mulberry32) ----------
function rand(S) {
  S.rng = (S.rng + 0x6d2b79f5) >>> 0;
  let t = S.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const d6 = S => 1 + Math.floor(rand(S) * 6);
function shuffle(S, a) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand(S) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

const tilesOf = S => mapOf(S).tiles;
const groupIn = (S, d) => groupOf(tilesOf(S), d);
const houseCost = (S, i) => mapOf(S).districts[tilesOf(S)[i].d].house;

// ---------- tạo ván ----------
export function createGame(names, opts = {}) {
  const map = MAPS[opts.map] ? opts.map : 'classic';
  const S = {
    schemaVersion: SCHEMA_VERSION,
    map,
    rng: (opts.seed ?? Math.floor(Math.random() * 2 ** 32)) >>> 0,
    opts: { dev: !!opts.dev },
    players: names.map((name, i) => ({ name, money: START_MONEY, pos: 0, jail: 0, cards: 0, discount: 0, out: false, piece: (opts.pieces && opts.pieces[i] != null) ? opts.pieces[i] : i, creditor: null, online: true })),
    owner: {}, houses: {}, mort: {}, reno: {},
    turn: 0, phase: 'roll', doubles: 0, dice: [1, 1], round: 1,
    log: [], decks: {}, choice: null, gamble: null, secret: {},
    view: { kind: 'tile', i: 0 }, winner: null,
    msg: `Quân cờ đặt ở ${mapOf({ map }).terms.start}. Người đầu tiên lăn xúc xắc.`,
    stats: newStats(names.length),
  };
  if (opts.xomla) {
    S.layout = makeLayout(S, mapOf(S).tiles);
    S.xl = { rounds: XL_ROUNDS, choose: true, seen: Array.from({ length: 40 }, (_, i) => CORNERS.includes(i)), explored: Array(names.length).fill(0), wins: Array(names.length).fill(0), fests: makeFests(S, mapOf(S).base.tiles) };
  }
  for (const [k, d] of Object.entries(mapOf(S).decks)) S.decks[k] = shuffle(S, [...d.cards.keys()]);
  if (S.xl) {
    // Lệ làng (bước 2): 3 lệ ẩn, quỹ đình, sổ tay bối cảnh. opts.customs === false thì tắt (test, giả lập cũ).
    const customs = opts.customs === false ? [] : pickCustoms(a => shuffle(S, a), () => rand(S));
    Object.assign(S.xl, { customs, fund: 0, notes: Object.fromEntries(customs.map(c => [c.id, []])), claims: Array(names.length).fill(0), claimed: false, again: false });
  }
  addLog(S, `Ván mới trên bàn ${mapOf(S).name}${S.xl ? ' (Xóm lạ: bàn phủ sương, ' + XL_ROUNDS + ' vòng)' : ''}, ${names.length} người, mỗi người ${START_MONEY} ${CUR}.`);
  return S;
}

/**
 * Xáo 36 ô (giữ 4 góc). Đất cùng quận đứng liền nhau thành một khối; không 2 ô thuế liền nhau.
 * Trả về layout: layout[vị trí] = chỉ số ô gốc.
 */
function makeLayout(S, tiles) {
  const blocks = [], byD = {};
  tiles.forEach((t, i) => {
    if (CORNERS.includes(i)) return;
    if (t.type === 'prop') (byD[t.d] ||= []).push(i); else blocks.push([i]);
  });
  for (const d of Object.keys(byD)) blocks.push(shuffle(S, byD[d]));
  let layout = null;
  for (let tries = 0; tries < 50; tries++) {
    const order = shuffle(S, blocks.slice()).flat();
    let k = 0;
    layout = Array.from({ length: 40 }, (_, pos) => (CORNERS.includes(pos) ? pos : order[k++]));
    const tax = pos => tiles[layout[pos]].type === 'tax';
    if (!layout.some((_, pos) => tax(pos) && tax((pos + 1) % 40))) break;
  }
  return layout;
}
/** Ô hội làng: lấy 3 ô thẻ xen kẽ của map gốc (ô thứ 2, 4, 6), gán 3 trò theo thứ tự xáo. Trả về { chỉ số ô gốc: trò }. */
function makeFests(S, tiles) {
  const cards = tiles.map((t, i) => (t.type === 'card' ? i : -1)).filter(i => i >= 0).filter((_, k) => k % 2 === 1);
  const kinds = shuffle(S, FEST_KINDS.slice());
  return Object.fromEntries(cards.slice(0, kinds.length).map((i, k) => [i, kinds[k]]));
}
/** Vị trí hiện tại của ô gốc `orig` (thẻ "đến ô X" của map). */
const posOf = (S, orig) => (S.layout ? S.layout.indexOf(orig) : orig);

/** Uy tín của người k (chỉ chế độ Xóm lạ): tài sản/100 (nhà ×1,2) + mỗi XL_TUNE.exploreEvery (3) ô khai hoang + lệ + trò hội làng. */
export function prestige(S, k) {
  if (!S.xl) return null;
  const p = S.players[k], T = tilesOf(S);
  let worth = p.out ? 0 : Math.max(0, p.money);
  for (const i in S.owner) {
    if (S.owner[i] !== k) continue;
    const t = T[i];
    worth += S.mort[i] ? t.price / 2 : t.price;
    if (t.type === 'prop') worth += ((S.houses[i] || 0) + (S.reno && S.reno[i] ? 1 : 0)) * houseCost(S, i) * XL_TUNE.houseMult;
  }
  const r = {
    worth: Math.floor(worth / 100),
    explore: Math.floor((S.xl.explored[k] || 0) / XL_TUNE.exploreEvery),
    rules: XL_TUNE.claimPrestige * ((S.xl.claims && S.xl.claims[k]) || 0),
    games: (S.xl.wins && S.xl.wins[k]) || 0,
  };
  r.total = r.worth + r.explore + r.rules + r.games;
  return r;
}

/**
 * Phần trạng thái ghế `seat` được thấy (P9). Chủ phòng gửi bản này cho từng máy khách thay vì cả `S`:
 * - không gửi mầm xúc xắc (`rng`) và thứ tự bộ thẻ (`decks`), để không ai đoán trước được;
 * - Xóm lạ: ô còn sương chỉ còn số quận (xem maps/index.js), không lộ tên, giá, loại ô.
 * Không đổi `S`. Máy khách không chạy luật nên không cần những phần bị bỏ.
 */
export function viewFor(S, seat) {
  const V = { ...S, rng: 0, decks: {} };
  for (const k of Object.keys(S.decks || {})) V.decks[k] = S.decks[k].map(() => -1);
  if (S.layout && S.xl) {
    const T = baseTiles(S);
    V.layout = S.layout.map((o, i) => (S.xl.seen[i] ? o : -1 - (T[o].type === 'prop' ? T[o].d : 0)));
  }
  // Hội làng: trước khi lật, mỗi máy chỉ thấy lựa chọn của chính mình (ai đã chọn thì có trong `picked`)
  // Lệ làng: lệ chưa ai trình làng đúng chỉ gửi tên (id), không gửi điều kiện
  if (S.xl && S.xl.customs) V.xl = { ...S.xl, customs: S.xl.customs.map(c => (c.known ? c : { id: c.id, owner: null, known: false })) };
  if (S.fest && !S.fest.done) V.fest = { ...S.fest, picks: seat in S.fest.picks ? { [seat]: S.fest.picks[seat] } : {} };
  return V;
}
const baseTiles = S => (mapOf(S).base || mapOf(S)).tiles;

export function newStats(n) {
  return { rent: Array(n).fill(0), lands: {}, jails: Array(n).fill(0), worth: [Array(n).fill(START_MONEY)], outRound: Array(n).fill(null) };
}

// ---------- tiện ích đọc trạng thái (UI dùng chung) ----------
/** Tài sản: tiền + giá đất (thế chấp tính nửa) + giá nhà đã xây. */
export function netWorth(S, k) {
  const p = S.players[k], T = tilesOf(S);
  if (p.out) return 0;
  let w = p.money;
  for (const i in S.owner) {
    if (S.owner[i] !== k) continue;
    const t = T[i];
    w += S.mort[i] ? t.price / 2 : t.price;
    if (t.type === 'prop') w += ((S.houses[i] || 0) + (S.reno && S.reno[i] ? 1 : 0)) * houseCost(S, i);
  }
  return w;
}
const WORTH_MAX = 64;
/** Ghi tài sản mỗi vòng cho biểu đồ cuối ván. Quá WORTH_MAX điểm thì bỏ bớt một nửa, giữ điểm đầu và cuối. */
function snapshotWorth(S) {
  const w = S.stats.worth;
  w.push(S.players.map((_, k) => netWorth(S, k)));
  if (w.length > WORTH_MAX) S.stats.worth = w.filter((_, i) => i % 2 === 0 || i === w.length - 1);
}
export const ownedOfType = (S, o, type) => tilesOf(S).filter((t, i) => t.type === type && S.owner[i] === o).length;
export const ownsGroup = (S, o, d) => o != null && groupIn(S, d).every(i => S.owner[i] === o);
export function rentFor(S, i) {
  const t = tilesOf(S)[i], o = S.owner[i];
  if (t.type === 'station') return 25 * 2 ** (ownedOfType(S, o, 'station') - 1);
  if (t.type === 'util') return (S.dice[0] + S.dice[1]) * (ownedOfType(S, o, 'util') === 2 ? 10 : 4);
  const h = S.houses[i] || 0;
  if (h) return S.reno && S.reno[i] ? Math.round(t.rent[h] * RENO_MULT / 10) * 10 : t.rent[h];
  return ownsGroup(S, o, t.d) ? t.rent[0] * 2 : t.rent[0];
}
/** Ô i có đang là ô nhiều nhà nhất quận không (luật bán/hạ đều). */
const topOfGroup = (S, i) => { const h = S.houses[i] || 0; return h > 0 && groupIn(S, tilesOf(S)[i].d).every(j => (S.houses[j] || 0) <= h); };
/** Người đang tới lượt có được làm thao tác quản lý `type` trên ô i không. */
export function canManage(S, type, i) {
  const t = tilesOf(S)[i], me = S.turn, p = S.players[me];
  if (S.winner != null || S.owner[i] !== me) return false;
  const h = S.houses[i] || 0;
  if (type === 'mort') return !S.mort[i] && (t.type !== 'prop' || groupIn(S, t.d).every(j => !S.houses[j]));
  if (type === 'unmort') return !!S.mort[i] && p.money >= unmortCost(t);
  if (t.type !== 'prop') return false;
  const g = groupIn(S, t.d), hs = g.map(j => S.houses[j] || 0);
  if (type === 'build') return ownsGroup(S, me, t.d) && g.every(j => !S.mort[j]) && h < 5 && h <= Math.min(...hs) && p.money >= houseCost(S, i);
  if (type === 'sell') return topOfGroup(S, i);
  if (type === 'renovate') return h > 0 && !S.mort[i] && !(S.reno && S.reno[i]) && p.money >= houseCost(S, i);
  return false;
}
/** Các ô người đang tới lượt được chọn ở phase hiện tại (Hạ cấp, Máy bay). */
export function choiceTiles(S) {
  const me = S.turn, p = S.players[me];
  if (S.phase === 'downgrade') return Object.keys(S.houses).map(Number).filter(i => S.owner[i] != null && S.owner[i] !== me && topOfGroup(S, i)).sort((a, b) => a - b);
  if (S.phase === 'fly') return tilesOf(S).map((_, i) => i).filter(i => i !== GO_JAIL && i !== p.pos);
  return [];
}
/** Mức cược được phép cho thẻ Con bạc, hoặc null nếu không đủ tiền. */
export function betRange(S, k = S.turn) {
  const m = S.players[k].money;
  if (m < BET_MIN) return null;
  return { min: BET_MIN, max: Math.max(BET_MIN, Math.min(S.xl ? XL_TUNE.betMax : BET_MAX, Math.floor(m / 20) * 10)), step: 10 };
}
/** Ô thua cược sẽ bay tới: ô đối thủ có tiền thuê cao nhất; chưa ai có đất thì ô trống đắt nhất. */
export function gambleTarget(S, k = S.turn) {
  const T = tilesOf(S);
  let best = null, bestV = -1;
  for (const i of Object.keys(S.owner).map(Number)) {
    if (S.owner[i] === k || S.mort[i]) continue;
    const r = rentFor(S, i);
    if (r > bestV || (r === bestV && i > best)) { best = i; bestV = r; }
  }
  if (best != null) return best;
  T.forEach((t, i) => { if (buyable(t) && S.owner[i] == null && t.price >= bestV) { best = i; bestV = t.price; } });
  return best;
}

// ---------- ghi nhật ký (dùng được từ ngoài, ví dụ lớp mạng) ----------
export function addLog(S, s) { S.log.unshift(s); if (S.log.length > LOG_MAX) S.log.length = LOG_MAX; }
function say(G, s) { G.S.msg = s; addLog(G.S, s); }

/** Đổi trạng thái kết nối của một ghế (lớp mạng gọi). Trả về trạng thái mới. */
export function setOnline(prev, seat, online) {
  const S = structuredClone(prev), p = S.players[seat];
  if (!p || p.online === online) return prev;
  p.online = online;
  addLog(S, online ? `${p.name} đã vào lại phòng.` : `${p.name} mất kết nối.`);
  return S;
}

// ---------- thao tác ----------
export function applyAction(prev, seat, action) {
  if (!prev || !action || typeof action.type !== 'string') return { ok: false, state: prev, events: [] };
  const S = structuredClone(prev), G = { S, ev: [] };
  const ok = step(G, seat, action) !== false;
  if (ok && S.winner == null) hook(G, 'afterStep');
  return ok ? { ok, state: S, events: G.ev } : { ok, state: prev, events: [] };
}

/** Gọi luật riêng của map (nếu có). Map chỉ được dùng các hàm trong api. */
function hook(G, name, ...args) {
  const f = mapOf(G.S).hooks[name];
  if (!f) return;
  const api = { group: d => groupIn(G.S, d), log: s => addLog(G.S, s), say: s => say(G, s), pay: (p, to, amt, why) => pay(G, p, to, amt, why) };
  f(G, ...args, api);
}

function step(G, seat, a) {
  const S = G.S;
  if (S.winner != null) return false;
  if (S.phase === 'secret') return festStep(G, seat, a);
  if (seat !== S.turn) return false;
  const p = S.players[S.turn], T = tilesOf(S);
  const tileArg = Number.isInteger(a.i) && a.i >= 0 && a.i < T.length;
  switch (a.type) {
    case 'roll': return roll(G, a);
    case 'move':
      if (S.phase !== 'move' || !S.choice || !S.choice.opts.includes(a.n)) return false;
      resume(S);
      addLog(S, `${p.name} chọn đi ${a.n} ô.`);
      moveBy(G, p, a.n);
      return done(G);
    case 'buy': {
      if (S.phase !== 'buy') return false;
      const t = T[p.pos];
      p.money -= t.price; S.owner[p.pos] = S.turn;
      say(G, `${p.name} mua ${t.name} với giá ${t.price} ${CUR}.`);
      fireCustoms(G, 'buy', S.turn);
      return afterLand(G);
    }
    case 'skip':
      if (S.phase !== 'buy') return false;
      say(G, `${p.name} để ${T[p.pos].name} cho người sau.`);
      return afterLand(G);
    case 'downgrade': {
      if (S.phase !== 'downgrade' || !tileArg || !choiceTiles(S).includes(a.i)) return false;
      resume(S);
      const h = --S.houses[a.i];
      if (!h) delete S.houses[a.i];
      say(G, `${p.name} hạ cấp ${T[a.i].name} của ${S.players[S.owner[a.i]].name}: còn ${h ? h + ' nhà' : 'đất trống'}.`);
      return done(G);
    }
    case 'fly': {
      if (S.phase !== 'fly' || !tileArg || !choiceTiles(S).includes(a.i)) return false;
      resume(S);
      say(G, `${p.name} bay tới ${T[a.i].name}.`);
      jump(G, p, a.i, true);
      return done(G);
    }
    case 'gamble': return gamble(G, a);
    case 'bail':
      if (S.phase !== 'roll' || !p.jail || p.money < BAIL) return false;
      pay(G, p, null, BAIL, 'rời ' + mapOf(S).terms.jail); p.jail = 0; fireCustoms(G, 'bail', S.turn); return true;
    case 'ticket':
      if (S.phase !== 'roll' || !p.jail || !p.cards) return false;
      p.cards--; p.jail = 0; say(G, `${p.name} dùng vé, rời ${mapOf(S).terms.jail}.`); fireCustoms(G, 'bail', S.turn); return true;
    case 'end':
      if (S.phase !== 'end' || p.money < 0) return false;
      nextPlayer(G); return true;
    case 'bankrupt':
      if (p.money >= 0) return false;
      return bankrupt(G, false);
    case 'forfeit': // chủ phòng cho người mất kết nối rời ván
      if (p.online !== false) return false;
      return bankrupt(G, true);
    case 'build': case 'sell': case 'mort': case 'unmort': case 'renovate':
      if (!tileArg || !canManage(S, a.type, a.i)) return false;
      manage(G, a.type, a.i); return true;
    case 'claim': return claim(G, a);
    case 'debug': return debug(G, a);
    default: return false;
  }
}

// Phase 'act' = đang xử lý; xong mà không có lựa chọn mới thì sang afterLand.
function resume(S) { S.phase = 'act'; S.choice = null; }
function done(G) { if (G.S.phase === 'act') afterLand(G); return true; }

function roll(G, a) {
  const S = G.S, p = S.players[S.turn], jailName = mapOf(S).terms.jail;
  if (S.phase !== 'roll') return false;
  const forced = S.opts.dev && Array.isArray(a.dice) && a.dice.every(n => Number.isInteger(n) && n >= 1 && n <= 6) && a.dice.length === 2;
  const d1 = forced ? a.dice[0] : d6(S), d2 = forced ? a.dice[1] : d6(S), dbl = d1 === d2;
  S.dice = [d1, d2];
  S.phase = 'act'; S.gamble = null;
  G.ev.push({ type: 'dice', dice: [d1, d2] });
  addLog(S, `${p.name} lăn ${d1} + ${d2}${dbl ? ' (đôi)' : ''}.`);
  if (p.jail > 0) {
    if (dbl) { p.jail = 0; say(G, `${p.name} lăn đôi, rời ${jailName}.`); moveBy(G, p, d1 + d2); }
    else if (++p.jail > 3) { p.jail = 0; pay(G, p, null, BAIL, 'ngồi đủ 3 lượt, phải trả để đi'); moveBy(G, p, d1 + d2); }
    else say(G, `${p.name} vẫn ngồi ở ${jailName} (lần thử ${p.jail - 1}/3).`);
    if (S.phase === 'act') S.phase = 'end';
    return true;
  }
  if (dbl && ++S.doubles === 3) { addLog(S, 'Ba lần đôi liền.'); sendJail(G, p); S.phase = 'end'; return true; }
  if (S.xl && S.xl.choose) {
    // Xóm lạ: đi theo tổng hoặc theo một con xúc xắc
    S.phase = 'move';
    S.choice = { kind: 'move', opts: [...new Set([d1 + d2, d1, d2])] };
    S.msg = `${p.name} chọn đi ${S.choice.opts.join(' hay ')} ô.`;
    return true;
  }
  moveBy(G, p, d1 + d2);
  return done(G);
}

function afterLand(G) {
  const S = G.S, p = S.players[S.turn];
  const extra = !!(S.xl && S.xl.again);
  if (extra) S.xl.again = false;
  const again = (extra || (S.dice[0] === S.dice[1] && S.doubles > 0)) && p.jail === 0 && !p.out;
  S.phase = again ? 'roll' : 'end';
  if (again) S.msg = extra ? `${p.name} được lệ làng cho đổ thêm một lần.` : `${p.name} lăn đôi, được lăn thêm lần nữa.`;
  return true;
}

function nextPlayer(G) {
  const S = G.S;
  let n = S.turn;
  do {
    n = (n + 1) % S.players.length;
    if (n === 0) {
      S.round++; snapshotWorth(S);
      if (S.xl && S.round > S.xl.rounds) { finishByPrestige(G); return; }
    }
  } while (S.players[n].out);
  S.turn = n; S.phase = 'roll'; S.doubles = 0; S.choice = null; S.gamble = null; S.fest = null;
  if (S.xl) { S.xl.claimed = false; S.xl.again = false; }
  const p = S.players[n];
  S.view = { kind: 'tile', i: p.pos };
  S.msg = p.jail ? `${p.name} đang ở ${mapOf(S).terms.jail}: lăn đôi, trả ${BAIL} ${CUR} hoặc dùng vé.` : `Đến lượt ${p.name}.`;
  if (p.money < 0) S.msg += ` Còn nợ ${-p.money} ${CUR}.`;
}

/** Hết vòng cuối: ai uy tín cao nhất thắng (hòa thì tài sản, rồi ghế nhỏ hơn). */
function finishByPrestige(G) {
  const S = G.S;
  S.round = S.xl.rounds;
  const sc = S.players.map((_, k) => prestige(S, k));
  S.xl.final = sc;
  let w = 0;
  sc.forEach((r, k) => { if (r.total > sc[w].total || (r.total === sc[w].total && netWorth(S, k) > netWorth(S, w))) w = k; });
  S.winner = w; S.phase = 'end';
  say(G, `Hết ${S.xl.rounds} vòng. ${S.players[w].name} có uy tín cao nhất xóm: ${sc[w].total} điểm.`);
}

// ---------- tiền ----------
const idx = (S, p) => S.players.indexOf(p);
function gain(G, p, amt) { p.money += amt; G.ev.push({ type: 'money', from: null, to: idx(G.S, p), amt }); say(G, `${p.name} nhận ${amt} ${CUR}.`); }
function pay(G, p, toIdx, amt, why) {
  const S = G.S;
  p.money -= amt;
  if (toIdx != null) S.players[toIdx].money += amt;
  G.ev.push({ type: 'money', from: idx(S, p), to: toIdx, amt });
  say(G, `${p.name} trả ${amt} ${CUR}${toIdx != null ? ' cho ' + S.players[toIdx].name : ''}${why ? ' — ' + why : ''}.`);
  if (p.money < 0) { p.creditor = toIdx; addLog(S, `${p.name} đang nợ ${-p.money} ${CUR}: bán nhà hoặc thế chấp đất.`); }
}
function repairs(G, p, perHouse, perStreet) {
  const S = G.S, me = idx(S, p);
  let total = 0;
  for (const i in S.owner) if (S.owner[i] === me) { const h = S.houses[i] || 0; total += h === 5 ? perStreet : h * perHouse; }
  if (total) pay(G, p, null, total, 'sửa nhà'); else say(G, `${p.name} chưa có nhà nào, không phải trả.`);
}
/** Tổng giá trị công trình của người k: số nhà × giá nhà quận (khách sạn = 5 nhà). */
export function buildingValue(S, k) {
  let v = 0;
  for (const i in S.houses) if (S.owner[i] === k) v += S.houses[i] * houseCost(S, i);
  return v;
}

// ---------- di chuyển ----------
function passStart(G, p) {
  const S = G.S;
  const salary = p.worker ? SALARY / 2 : SALARY;
  p.money += salary;
  addLog(S, `${p.name} đi qua ${mapOf(S).terms.start}, nhận ${salary} ${CUR}${p.worker ? ' (lương làm thuê)' : ''}.`);
  hook(G, 'onPassStart', p);
  fireCustoms(G, 'start', idx(S, p));
}
function moveBy(G, p, steps) {
  const S = G.S, dir = Math.sign(steps), path = [];
  for (let s = 0; s < Math.abs(steps); s++) {
    p.pos = (p.pos + dir + 40) % 40;
    path.push(p.pos);
    if (p.pos === 0 && dir > 0) passStart(G, p);
  }
  G.ev.push({ type: 'move', seat: idx(S, p), path });
  land(G, p);
}
/** Dịch chuyển thẳng tới ô (máy bay, thua cược). salary: đi theo chiều bàn cờ, qua Xuất phát thì nhận lương. */
function jump(G, p, target, salary) {
  const S = G.S;
  if (salary && target < p.pos) passStart(G, p);
  p.pos = target;
  G.ev.push({ type: 'jump', seat: idx(S, p), to: target });
  land(G, p);
}
const moveTo = (G, p, target) => moveBy(G, p, (target - p.pos + 40) % 40);
function nearest(S, from, type) { const T = tilesOf(S); for (let s = 1; s <= 40; s++) { const i = (from + s) % 40; if (T[i].type === type) return i; } return from; }
function sendJail(G, p) {
  const S = G.S;
  p.pos = JAIL; p.jail = 1; S.doubles = 0; S.view = { kind: 'tile', i: JAIL };
  S.stats.jails[idx(S, p)]++;
  G.ev.push({ type: 'jump', seat: idx(S, p), to: JAIL });
  say(G, `${p.name} vào ${mapOf(S).terms.jail}.`);
}

function land(G, p) {
  const S = G.S, i = p.pos, t = tilesOf(S)[i];
  S.view = { kind: 'tile', i };
  S.stats.lands[i] = (S.stats.lands[i] || 0) + 1;
  if (S.xl && !S.xl.seen[i]) {
    // Xóm lạ: sương tan ở ô có người dừng chân; người mở ô được thưởng khai hoang
    const k = idx(S, p);
    S.xl.seen[i] = true; S.xl.explored[k]++;
    p.money += XL_EXPLORE;
    G.ev.push({ type: 'reveal', i, seat: k });
    addLog(S, `${p.name} khai hoang: sương tan, hiện ra ${t.name} (+${XL_EXPLORE} ${CUR}).`);
  }
  fireCustoms(G, 'land', idx(S, p));
  if (buyable(t)) {
    const o = S.owner[i];
    if (o == null) {
      if (p.worker) say(G, `${p.name} đang đi làm thuê, chưa mua được ${t.name}.`);
      else if (p.money >= t.price) { S.phase = 'buy'; S.msg = `${t.name} chưa có ai ở. ${p.name} có muốn mua với giá ${t.price} ${CUR}?`; }
      else say(G, `${p.name} chưa đủ tiền mua ${t.name}.`);
    } else if (o === idx(S, p)) say(G, `${p.name} về thăm ${t.name} của mình.`);
    else if (S.mort[i]) say(G, `${t.name} đang thế chấp, không thu tiền thuê.`);
    else {
      let rent = rentFor(S, i);
      if (p.discount > 0 && rent > 0) {
        p.discount--;
        const half = Math.min(rent, Math.ceil(rent / 20) * 10);
        addLog(S, `${p.name} dùng vé giảm 50%: ${rent} → ${half} ${CUR}.`);
        rent = half;
      }
      S.stats.rent[o] += rent; pay(G, p, o, rent, `thuê ${t.name}`);
      fireCustoms(G, 'rent', idx(S, p));
    }
  } else if (t.type === 'tax') pay(G, p, null, t.amount, t.name);
  else if (t.type === 'fest') startFest(G, t.kind);
  else if (t.type === 'card') draw(G, p, t.deck);
  else if (t.key === 'lost') sendJail(G, p);
  else if (t.visit) say(G, `${p.name} ${t.visit}.`);
}

function draw(G, p, deck) {
  const S = G.S, D = mapOf(S).decks[deck];
  if (!S.decks[deck] || !S.decks[deck].length) S.decks[deck] = shuffle(S, [...D.cards.keys()]);
  const id = S.decks[deck].shift();
  if (!S.decks[deck].length) S.decks[deck] = shuffle(S, [...D.cards.keys()]); // hết bộ thì xáo lại
  const c = D.cards[id], fx = c.fx;
  S.view = { kind: 'card', deck, id };
  S.msg = `${c.k} ${c.t}`;
  G.ev.push({ type: 'card', deck, id });
  addLog(S, `${p.name} rút thẻ ${D.name}: ${c.t}`);
  fireCustoms(G, 'card', idx(S, p));
  const me = idx(S, p), T = tilesOf(S);
  if (fx.gain) gain(G, p, fx.gain);
  else if (fx.pay) pay(G, p, null, fx.pay, fx.why);
  else if (fx.goto != null) moveTo(G, p, posOf(S, fx.goto));
  else if (fx.nearest) moveTo(G, p, nearest(S, p.pos, fx.nearest));
  else if (fx.back) moveBy(G, p, -fx.back);
  else if (fx.repairs) repairs(G, p, ...fx.repairs);
  else if (fx.jail) sendJail(G, p);
  else if (fx.ticket) p.cards++;
  else if (fx.collectEach) S.players.forEach(o => { if (o !== p && !o.out) pay(G, o, me, fx.collectEach, fx.why); });
  else if (fx.payEach) S.players.forEach((o, k) => { if (o !== p && !o.out) pay(G, p, k, fx.payEach, fx.why); });
  else if (fx.sellRandom) {
    const list = Object.keys(S.houses).map(Number).filter(i => S.owner[i] === me && topOfGroup(S, i)).sort((a, b) => a - b);
    if (!list.length) say(G, `${p.name} chưa có công trình nào, không mất gì.`);
    else {
      const i = list[Math.floor(rand(S) * list.length)], c2 = houseCost(S, i) / 2;
      if (!--S.houses[i]) { delete S.houses[i]; if (S.reno) delete S.reno[i]; }
      p.money += c2;
      say(G, `${p.name} phải bán bớt một công trình ở ${T[i].name}, nhận ${c2} ${CUR}.`);
    }
  } else if (fx.downgrade) {
    S.phase = 'downgrade';
    const opts = choiceTiles(S);
    if (!opts.length) { S.phase = 'act'; say(G, 'Chưa đối thủ nào có nhà, thẻ không có tác dụng.'); }
    else { S.choice = { kind: 'downgrade', tiles: opts }; S.msg = `${p.name} chọn một công trình của đối thủ để hạ 1 bậc.`; }
  } else if (fx.discount) {
    if (p.discount >= MAX_DISCOUNT) say(G, `${p.name} đã giữ đủ ${MAX_DISCOUNT} vé giảm giá, bỏ thẻ này.`);
    else { p.discount++; say(G, `${p.name} giữ vé giảm 50% (đang có ${p.discount}).`); }
  } else if (fx.fly) {
    S.phase = 'fly'; S.choice = { kind: 'fly' };
    S.msg = `${p.name} chọn một ô để bay tới (trừ ô ${T[GO_JAIL].name}).`;
  } else if (fx.gamble) {
    const r = betRange(S, me);
    if (!r) say(G, `${p.name} không đủ ${BET_MIN} ${CUR} để ngồi vào ván, thẻ không có tác dụng.`);
    else { S.phase = 'gamble'; S.choice = { kind: 'gamble', ...r, target: gambleTarget(S, me) }; S.msg = `${p.name} đặt cược từ ${r.min} đến ${r.max} ${CUR}, đoán tổng hai xúc xắc chẵn hay lẻ.`; }
  } else if (fx.wealthTax) {
    const v = buildingValue(S, me), amt = Math.ceil((v * fx.wealthTax) / 10) * 10;
    if (amt) pay(G, p, null, amt, 'thuế công trình'); else say(G, `${p.name} chưa xây gì, không phải nộp thuế.`);
  }
  // thẻ không làm di chuyển: vẫn cho xem thẻ
  if (S.view.kind === 'tile' && T[S.view.i].type === 'card') S.view = { kind: 'card', deck, id };
}

function gamble(G, a) {
  const S = G.S, me = S.turn, p = S.players[me], r = betRange(S, me);
  if (S.phase !== 'gamble' || !r) return false;
  const bet = a.bet, pick = a.pick;
  if (!Number.isInteger(bet) || bet % r.step || bet < r.min || bet > r.max || (pick !== 'even' && pick !== 'odd')) return false;
  resume(S);
  const dice = [d6(S), d6(S)], sum = dice[0] + dice[1], win = (sum % 2 === 0) === (pick === 'even');
  S.gamble = { dice, bet, pick, win, seat: me };
  G.ev.push({ type: 'dice', dice, gamble: true });
  addLog(S, `${p.name} cược ${bet} ${CUR} vào ${pick === 'even' ? 'chẵn' : 'lẻ'}; xúc xắc ra ${dice[0]} + ${dice[1]} = ${sum}.`);
  if (win) gain(G, p, bet * 2);
  else {
    pay(G, p, null, bet, 'thua cược');
    const tgt = gambleTarget(S, me);
    if (tgt != null) { say(G, `${p.name} thua cược, bị đưa tới ${tilesOf(S)[tgt].name}.`); jump(G, p, tgt, false); }
  }
  return done(G);
}

// ---------- hội làng: lựa chọn kín (X3) ----------
// S.phase = 'secret', S.fest = { kind, seats, picks: {ghế: giá trị}, picked: [ghế], data, done, result }.
// Mọi ghế trong `seats` gửi { type: 'pick', value } (không cần tới lượt). Đủ người thì lật. Chủ phòng hết giờ
// gửi { type: 'fest-default' } với HOST_SEAT: ai chưa chọn nhận lựa chọn mặc định. viewFor giấu `picks` của người khác.
const FEST = {
  auction: {
    // Đấu giá kín một mảnh đất chưa chủ: ưu tiên đất còn sương (mở ra luôn), không thì đất đã mở.
    setup(G) {
      const S = G.S, T = tilesOf(S);
      const free = T.map((t, i) => (buyable(t) && S.owner[i] == null ? i : -1)).filter(i => i >= 0);
      if (!free.length) return null;
      const fog = free.filter(i => !S.xl.seen[i]), pool = fog.length ? fog : free;
      const i = pool[Math.floor(rand(S) * pool.length)];
      if (!S.xl.seen[i]) { S.xl.seen[i] = true; G.ev.push({ type: 'reveal', i, seat: null }); }
      S.view = { kind: 'tile', i };
      return { i, min: Math.max(10, Math.floor(T[i].price / 20) * 10) };
    },
    seats: (S, k) => !S.players[k].worker && S.players[k].money >= S.fest.data.min,
    bounds: (S, k) => ({ min: S.fest.data.min, max: Math.floor(Math.max(0, S.players[k].money) / 10) * 10, step: 10 }),
    valid: (S, k, v) => v === 0 || (Number.isInteger(v) && v % 10 === 0 && v >= S.fest.data.min && v <= S.players[k].money),
    def: () => 0,
    resolve(G) {
      const S = G.S, f = S.fest, t = tilesOf(S)[f.data.i];
      // giá cao nhất thắng; hòa thì người ngồi gần người dừng chân hơn (tính từ người dừng chân, theo chiều lượt)
      const order = f.seats.slice().sort((a, b) => ((a - S.turn + 99) % S.players.length) - ((b - S.turn + 99) % S.players.length));
      let w = null;
      for (const k of order) if (f.picks[k] > 0 && (w == null || f.picks[k] > f.picks[w])) w = k;
      if (w == null) { say(G, `Không ai bỏ phong bì cho ${t.name}, đất vẫn về làng.`); return { winner: null }; }
      const p = S.players[w];
      pay(G, p, null, f.picks[w], `đấu giá ${t.name}`);
      S.owner[f.data.i] = w; S.xl.wins[w]++;
      say(G, `Mở phong bì: ${p.name} trả ${f.picks[w]} ${CUR}, được ${t.name}.`);
      return { winner: w, price: f.picks[w] };
    },
  },
  baucua: {
    setup: () => ({}),
    seats: (S, k) => S.players[k].money >= BC_MIN,
    // cược tối đa: 10% tiền mặt (ít nhất BC_MIN), cộng 10 cho mỗi điểm uy tín người dẫn đầu hơn mình (người đang thua được cược lớn hơn)
    bounds(S, k) {
      const pr = S.players.map((_, j) => prestige(S, j).total), lead = Math.max(...pr);
      const cap = Math.max(BC_MIN, Math.floor(S.players[k].money * XL_TUNE.bcCapPct / 1000) * 10) + 10 * (lead - pr[k]);
      return { min: BC_MIN, max: Math.min(Math.floor(S.players[k].money / 10) * 10, cap), step: 10 };
    },
    valid(S, k, v) {
      const b = FEST.baucua.bounds(S, k);
      return !!v && BC_FACES.includes(v.face) && Number.isInteger(v.bet) && v.bet % b.step === 0 && v.bet >= b.min && v.bet <= b.max;
    },
    def: () => ({ face: BC_FACES[0], bet: BC_MIN }),
    resolve(G) {
      const S = G.S, f = S.fest;
      const dice = [0, 1, 2].map(() => BC_FACES[Math.floor(rand(S) * 6)]);
      G.ev.push({ type: 'baucua', dice });
      addLog(S, `Mở bát bầu cua: ${dice.join(' · ')}.`);
      const net = {};
      for (const k of f.seats) {
        const { face, bet } = f.picks[k], m = dice.filter(d => d === face).length, p = S.players[k];
        if (m) { net[k] = bet * m; gain(G, p, bet * m); } else { net[k] = -bet; pay(G, p, null, bet, 'thua bầu cua'); }
      }
      const best = Math.max(...Object.values(net));
      const winners = best > 0 ? f.seats.filter(k => net[k] === best) : [];
      for (const k of winners) S.xl.wins[k] += XL_TUNE.bcPrestige;
      S.msg = winners.length ? `Bầu cua: ${winners.map(k => S.players[k].name).join(', ')} ăn đậm nhất (+${best} ${CUR}).` : 'Bầu cua: nhà cái ăn hết.';
      return { dice, net, winners };
    },
  },
  market: {
    // Đoán giá chợ: mỗi người ghi kín một số 0–100, ai gần 2/3 trung bình cả bàn nhất thì thắng.
    setup: G => ({ item: Math.floor(rand(G.S) * MARKET_ITEMS) }),
    seats: () => true,
    bounds: () => ({ min: 0, max: 100, step: 1 }),
    valid: (S, k, v) => Number.isInteger(v) && v >= 0 && v <= 100,
    def: () => 50,
    resolve(G) {
      const S = G.S, f = S.fest, vals = f.seats.map(k => f.picks[k]);
      const target = Math.round((2 / 3) * vals.reduce((a, b) => a + b, 0) / vals.length * 10) / 10;
      const dist = k => Math.abs(f.picks[k] - target), best = Math.min(...f.seats.map(dist));
      const winners = f.seats.filter(k => dist(k) === best);
      const share = Math.floor(XL_TUNE.marketPrize / winners.length / 10) * 10;
      addLog(S, `Đoán giá chợ: ${f.seats.map(k => `${S.players[k].name} ${f.picks[k]}`).join(', ')}; 2/3 trung bình = ${target}.`);
      for (const k of winners) { S.xl.wins[k]++; gain(G, S.players[k], share); }
      S.msg = `Đoán giá chợ: ${winners.map(k => S.players[k].name).join(', ')} đoán gần ${target} nhất.`;
      return { target, winners, share };
    },
  },
};

/** Giới hạn lựa chọn của ghế k trong trò đang mở (UI và bot dùng). */
export function festBounds(S, k) {
  return S.fest && !S.fest.done && FEST[S.fest.kind].bounds ? FEST[S.fest.kind].bounds(S, k) : null;
}
/** Lựa chọn mặc định (hết giờ) của ghế k. */
export function festDefault(S, k) { return S.fest ? FEST[S.fest.kind].def(S, k) : null; }

function startFest(G, kind) {
  const S = G.S, F = FEST[kind], p = S.players[S.turn];
  if (!F || !S.xl) return;
  S.xl.wins ||= S.players.map(() => 0);
  const data = F.setup(G);
  if (!data) { say(G, `${p.name} tới hội làng, nhưng chẳng còn mảnh đất nào để đấu giá.`); return; }
  S.fest = { kind, seats: [], picks: {}, picked: [], data, done: false, result: null };
  S.fest.seats = S.players.map((_, k) => k).filter(k => !S.players[k].out && F.seats(S, k));
  if (S.fest.seats.length < (kind === 'baucua' ? 1 : 2)) { S.fest = null; say(G, `${p.name} tới hội làng, nhưng không đủ người chơi.`); return; }
  S.phase = 'secret';
  G.ev.push({ type: 'fest', kind });
  fireCustoms(G, 'fest', S.turn);
  say(G, `${p.name} mở hội làng: cả xóm chơi ${({ auction: 'đấu giá kín', baucua: 'bầu cua', market: 'đoán giá chợ' })[kind]}.`);
}

function festStep(G, seat, a) {
  const S = G.S, f = S.fest, F = f && FEST[f.kind];
  if (!F || f.done) return false;
  if (a.type === 'pick') {
    if (!f.seats.includes(seat) || f.picked.includes(seat) || !F.valid(S, seat, a.value)) return false;
    f.picks[seat] = a.value; f.picked.push(seat);
    addLog(S, `${S.players[seat].name} đã chọn xong.`);
  } else if (a.type === 'fest-default') {
    if (seat !== HOST_SEAT) return false;
    for (const k of f.seats) if (!f.picked.includes(k)) { f.picks[k] = F.def(S, k); f.picked.push(k); addLog(S, `${S.players[k].name} hết giờ, lấy lựa chọn mặc định.`); }
  } else return false;
  if (f.picked.length < f.seats.length) return true;
  // đủ người: lật
  resume(S);
  f.result = F.resolve(G); f.done = true;
  G.ev.push({ type: 'fest-reveal', kind: f.kind });
  return done(G);
}

// ---------- lệ làng ----------
/** Kiểm các lệ của ván gắn với sự kiện `ev` cho ghế k; lệ nào đủ điều kiện thì ứng nghiệm. */
function fireCustoms(G, ev, k) {
  const S = G.S;
  if (!S.xl || !S.xl.customs || !S.xl.customs.length || S.winner != null) return;
  const p = S.players[k];
  if (!p || p.out) return;
  let worth = null;
  for (const c of S.xl.customs) {
    const C = customOf(c.id);
    if (!C || C.ev !== ev) continue;
    worth ||= S.players.map((_, j) => netWorth(S, j));
    if (condHolds(S, c.cond, { k, worth, tiles: tilesOf(S) })) applyCustom(G, c, C, k);
  }
}
function applyCustom(G, c, C, k) {
  const S = G.S, p = S.players[k], fx = C.fx, before = p.money;
  const others = S.players.map((_, j) => j).filter(j => j !== k && !S.players[j].out);
  const near = others.filter(j => S.players[j].pos === p.pos);
  addLog(S, `${C.name} ứng nghiệm: ${p.name} dính lệ.`);
  G.ev.push({ type: 'custom', id: c.id, seat: k, fx });
  const fine = fx.fund || (fx.fundPct ? Math.floor(Math.max(0, p.money) * fx.fundPct / 1000) * 10 : 0);
  if (fine > 0) {
    // lệ đã có chủ (người trình làng đúng): tiền phạt vào túi chủ lệ thay vì vào quỹ
    if (c.owner != null && c.owner !== k && !S.players[c.owner].out) pay(G, p, c.owner, fine, C.name);
    else { pay(G, p, null, fine, C.name + ', nộp quỹ đình'); S.xl.fund += fine; }
  }
  if (fx.each > 0) for (const j of others) { const q = S.players[j], amt = Math.min(fx.each, Math.max(0, q.money)); if (amt) pay(G, q, k, amt, C.name); }
  if (fx.each < 0) for (const j of others) pay(G, p, j, -fx.each, C.name);
  if (fx.shared) { gain(G, p, fx.shared); for (const j of near) gain(G, S.players[j], fx.shared); }
  if (fx.again) S.xl.again = true;
  const notes = (S.xl.notes[c.id] ||= []);
  notes.push({ r: S.round, seat: k, i: p.pos, dice: S.dice.slice(), before, after: p.money, with: near });
  if (notes.length > NOTES_MAX) notes.shift();
}

/** Trình làng (XOM_LA C3): đoán sự kiện + điều kiện của một lệ chưa lộ. Mỗi lượt một lần; sai thì nộp quỹ, không công bố đã đoán gì. */
function claim(G, a) {
  const S = G.S, k = S.turn, p = S.players[k];
  if (!S.xl || !S.xl.customs || S.xl.claimed || !CLAIM_PHASES.includes(S.phase) || p.money < XL_TUNE.claimFine) return false;
  const c = S.xl.customs.find(x => x.id === a.id && !x.known);
  if (!c || !CUSTOM_EVENTS.includes(a.ev) || !CUSTOM_CONDS.includes(a.cond)) return false;
  S.xl.claimed = true;
  const C = customOf(c.id);
  if (C.ev === a.ev && c.cond === a.cond) {
    const pot = Math.floor(S.xl.fund * XL_TUNE.claimPot / 10) * 10;
    c.known = true; c.owner = k; S.xl.claims[k]++; S.xl.fund -= pot;
    if (pot) { p.money += pot; G.ev.push({ type: 'money', from: null, to: k, amt: pot }); }
    G.ev.push({ type: 'claim', seat: k, ok: true, id: c.id, pot });
    say(G, `${p.name} trình làng đúng ${C.name}${pot ? `, ẵm quỹ đình ${pot} ${CUR}` : ''}. Lệ được ghi vào hương ước.`);
  } else {
    pay(G, p, null, XL_TUNE.claimFine, 'trình làng sai, nộp quỹ đình');
    S.xl.fund += XL_TUNE.claimFine;
    G.ev.push({ type: 'claim', seat: k, ok: false });
    say(G, `${p.name} trình làng nhưng sai. Quỹ đình lên ${S.xl.fund} ${CUR}.`);
  }
  return true;
}

// ---------- quản lý đất ----------
function manage(G, type, i) {
  const S = G.S, p = S.players[S.turn], t = tilesOf(S)[i];
  if (type === 'build') { const c = houseCost(S, i); p.money -= c; S.houses[i] = (S.houses[i] || 0) + 1; G.ev.push({ type: 'build', i, seat: S.turn, level: S.houses[i] }); say(G, `${p.name} xây ${S.houses[i] === 5 ? 'phố' : 'nhà'} ở ${t.name} (${c} ${CUR}).`); fireCustoms(G, 'build', S.turn); }
  if (type === 'sell') { const c = houseCost(S, i) / 2; p.money += c; if (!--S.houses[i]) { delete S.houses[i]; if (S.reno) delete S.reno[i]; } say(G, `${p.name} bán bớt nhà ở ${t.name}, nhận ${c} ${CUR}.`); }
  if (type === 'renovate') { const c = houseCost(S, i); p.money -= c; (S.reno ||= {})[i] = true; G.ev.push({ type: 'renovate', i, seat: S.turn }); say(G, `${p.name} cải tạo ${t.name} (${c} ${CUR}): tiền thuê ×${RENO_MULT}.`); }
  if (type === 'mort') { const c = t.price / 2; p.money += c; S.mort[i] = true; say(G, `${p.name} thế chấp ${t.name}, nhận ${c} ${CUR}.`); }
  if (type === 'unmort') { const c = unmortCost(t); p.money -= c; delete S.mort[i]; say(G, `${p.name} chuộc lại ${t.name} (${c} ${CUR}).`); }
  if (p.money >= 0) p.creditor = null;
}

function bankrupt(G, forced) {
  const S = G.S, p = S.players[S.turn];
  const to = forced ? null : p.creditor;
  if (S.xl && !forced) {
    // Xóm lạ: không ai bị loại. Đất về chủ nợ (hoặc về phố), xóa nợ, đi làm thuê tới hết ván.
    for (const i of Object.keys(S.owner)) {
      if (S.owner[i] !== S.turn) continue;
      delete S.houses[i]; if (S.reno) delete S.reno[i];
      if (to != null && !S.players[to].out) S.owner[i] = to; else { delete S.owner[i]; delete S.mort[i]; }
    }
    p.money = 0; p.creditor = null; p.worker = true;
    say(G, `${p.name} trắng tay${to != null ? ', đất chuyển cho ' + S.players[to].name : ''}, đi làm thuê tới hết ván.`);
    nextPlayer(G);
    return true;
  }
  for (const i of Object.keys(S.owner)) {
    if (S.owner[i] !== S.turn) continue;
    delete S.houses[i]; if (S.reno) delete S.reno[i];
    if (to != null && !S.players[to].out) S.owner[i] = to;
    else { delete S.owner[i]; delete S.mort[i]; }
  }
  p.out = true; p.money = 0;
  S.stats.outRound[S.turn] = S.round;
  say(G, `${p.name} ${forced ? 'rời ván' : 'phá sản'}${to != null ? ', đất chuyển cho ' + S.players[to].name : ', đất trả về phố'}.`);
  const alive = S.players.filter(x => !x.out);
  if (alive.length === 1) { S.winner = idx(S, alive[0]); S.msg = `${alive[0].name} giữ được phố.`; snapshotWorth(S); return true; }
  nextPlayer(G);
  return true;
}

// ---------- công cụ dev (chỉ khi opts.dev) ----------
function debug(G, a) {
  const S = G.S, p = S.players[S.turn], T = tilesOf(S);
  if (!S.opts.dev) return false;
  if (a.op === 'money' && Number.isInteger(a.n)) { p.money += a.n; addLog(S, `[dev] ${p.name} ${a.n >= 0 ? '+' : ''}${a.n} ${CUR}.`); if (p.money >= 0) p.creditor = null; return true; }
  if (a.op === 'goto' && Number.isInteger(a.i) && a.i >= 0 && a.i < 40 && S.phase === 'roll') {
    addLog(S, `[dev] ${p.name} nhảy tới ${T[a.i].name}.`);
    p.jail = 0; S.phase = 'act'; moveTo(G, p, a.i);
    if (S.phase === 'act') S.phase = 'end';
    return true;
  }
  if (a.op === 'own' && Number.isInteger(a.i) && buyable(T[a.i] || {}) && S.owner[a.i] == null) {
    S.owner[a.i] = S.turn; addLog(S, `[dev] ${p.name} nhận ${T[a.i].name}.`); return true;
  }
  if (a.op === 'card' && typeof a.deck === 'string' && mapOf(S).decks[a.deck] && Number.isInteger(a.id) && S.phase === 'roll') {
    // rút đúng lá id ngay tại chỗ (để thử thẻ)
    const pile = S.decks[a.deck], k = pile.indexOf(a.id);
    if (a.id < 0 || a.id >= mapOf(S).decks[a.deck].cards.length) return false;
    if (k >= 0) pile.splice(k, 1);
    pile.unshift(a.id); // lá đã rút rồi thì chen lên đầu, rút xong bộ vẫn như cũ
    S.phase = 'act'; draw(G, p, a.deck);
    if (S.phase === 'act') S.phase = 'end';
    return true;
  }
  return false;
}
