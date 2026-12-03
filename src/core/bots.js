// Bot Xóm lạ (X4): 4 kiểu người chơi, dùng cho giả lập cân bằng và sau này cho ghế máy trong game.
// Hàm thuần: botAct(S, seat, style, r) → thao tác cho ghế `seat`, hoặc null nếu ghế đó chưa phải làm gì.
// `r` là hàm số ngẫu nhiên [0, 1) của bên gọi (bot không dùng rng của ván để không làm lệch xúc xắc).
import { BAIL, buyable } from './board.js';
import { mapOf } from './maps/index.js';
import { createGame, applyAction, canManage, choiceTiles, betRange, festBounds, BC_FACES, prestige } from './rules.js';

export const BOT_STYLES = {
  landlord: 'Địa chủ', // mua hết, xây nhiều, trả giá cao
  gambler: 'Liều ăn nhiều', // cược lớn, chọn đi một con, đặt bầu cua tối đa
  detective: 'Thám tử', // ưu tiên mở ô sương, giữ tiền
  random: 'Ngẫu nhiên',
};

const pickOf = (a, r) => a[Math.floor(r() * a.length)];
const round10 = n => Math.floor(n / 10) * 10;
const clamp = (v, b) => Math.min(b.max, Math.max(b.min, Math.round(v / b.step) * b.step));

/** Ghế phải thao tác lúc này: hội làng thì mọi ghế chưa chọn, còn lại là người tới lượt. */
export function botSeats(S) {
  if (S.winner != null) return [];
  if (S.phase === 'secret') return S.fest.seats.filter(k => !S.fest.picked.includes(k));
  return [S.turn];
}

export function botAct(S, seat, style, r) {
  if (!botSeats(S).includes(seat)) return null;
  if (S.phase === 'secret') return { type: 'pick', value: festPick(S, seat, style, r) };
  const p = S.players[seat], T = mapOf(S).tiles;
  const mine = Object.keys(S.owner).map(Number).filter(i => S.owner[i] === seat);
  const tryEach = (type, list) => { const i = list.find(j => canManage(S, type, j)); return i == null ? null : { type, i }; };
  switch (S.phase) {
    case 'roll':
      if (p.jail && p.money >= BAIL && (style === 'landlord' ? p.money > 400 : r() < 0.3)) return { type: 'bail' };
      return { type: 'roll' };
    case 'move': return { type: 'move', n: chooseMove(S, seat, style, r) };
    case 'buy': {
      const t = T[p.pos], left = p.money - t.price;
      const want = { landlord: left >= 0, detective: left >= 250 && r() < 0.7, gambler: r() < 0.6, random: r() < 0.75 }[style];
      return { type: want ? 'buy' : 'skip' };
    }
    case 'downgrade': case 'fly': return { type: S.phase, i: pickOf(choiceTiles(S), r) };
    case 'gamble': {
      const b = betRange(S, seat);
      const bet = style === 'gambler' ? b.max : style === 'random' ? b.min + Math.floor(r() * ((b.max - b.min) / b.step + 1)) * b.step : b.min;
      return { type: 'gamble', bet, pick: r() < 0.5 ? 'even' : 'odd' };
    }
  }
  if (p.money < 0) return tryEach('sell', mine) || tryEach('mort', mine) || { type: 'bankrupt' };
  const buildP = { landlord: 0.85, detective: 0.3, gambler: 0.4, random: 0.4 }[style];
  const reserve = { landlord: 100, detective: 400, gambler: 0, random: 0 }[style];
  if (r() < buildP) {
    const b = mine.sort(() => r() - 0.5).find(i => canManage(S, 'build', i) && p.money - mapOf(S).districts[T[i].d].house >= reserve);
    if (b != null) return { type: 'build', i: b };
  }
  // cải tạo: Địa chủ thích nhà đẹp, người khác thỉnh thoảng
  if (r() < { landlord: 0.6, detective: 0.15, gambler: 0.25, random: 0.2 }[style]) {
    const c = mine.find(i => canManage(S, 'renovate', i) && p.money - mapOf(S).districts[T[i].d].house >= reserve);
    if (c != null) return { type: 'renovate', i: c };
  }
  if (r() < 0.1) { const u = tryEach('unmort', mine); if (u) return u; }
  return { type: 'end' };
}

/** Chọn bước đi (tổng / một con). Thám tử: vào sương. Địa chủ: tới đất chưa chủ. Liều: tới hội làng, rồi sương. */
function chooseMove(S, seat, style, r) {
  const opts = S.choice.opts, T = mapOf(S).tiles, from = S.players[seat].pos;
  const at = n => (from + n) % 40, fog = n => S.xl && !S.xl.seen[at(n)];
  const free = n => !fog(n) && buyable(T[at(n)]) && S.owner[at(n)] == null;
  const fest = n => !fog(n) && T[at(n)].type === 'fest';
  const rentAt = n => { const i = at(n), o = S.owner[i]; return !fog(n) && o != null && o !== seat ? 1 : 0; };
  const score = {
    detective: n => (fog(n) ? 10 : 0) - rentAt(n) * 3 + r(),
    landlord: n => (free(n) ? 10 : fog(n) ? 5 : 0) - rentAt(n) * 3 + r(),
    gambler: n => (fest(n) ? 10 : fog(n) ? 6 : 0) + r() * 3,
    random: () => r(),
  }[style];
  return opts.reduce((a, b) => (score(b) > score(a) ? b : a));
}

function festPick(S, k, style, r) {
  const f = S.fest, b = festBounds(S, k), p = S.players[k];
  if (f.kind === 'auction') {
    const t = mapOf(S).tiles[f.data.i];
    const cap = { landlord: Math.min(t.price * 1.2, p.money - 150), detective: Math.min(t.price * 0.8, p.money - 400), gambler: (0.5 + r()) * t.price, random: r() * t.price * 1.5 }[style];
    return cap < b.min || (style === 'random' && r() < 0.3) ? 0 : clamp(round10(cap), b);
  }
  if (f.kind === 'baucua') {
    const bet = style === 'gambler' ? b.max : style === 'random' ? b.min + Math.floor(r() * ((b.max - b.min) / b.step + 1)) * b.step : b.min;
    return { face: pickOf(BC_FACES, r), bet };
  }
  // đoán giá chợ: suy luận bậc k (k-level) như người thật — bậc 0 đoán quanh 50, mỗi bậc nhân 2/3.
  // Mọi kiểu bot (trừ Ngẫu nhiên) cùng một mức khôn, để giả lập so CHIẾN LƯỢC chứ không so trí khôn.
  const lv = Math.floor(r() * 4);
  const g = style === 'random' ? r() * 100 : 50 * (2 / 3) ** lv + (r() - 0.5) * 8;
  return Math.max(0, Math.min(100, Math.round(g)));
}

/** Số ngẫu nhiên có seed cho bot (LCG), tách khỏi rng của ván. */
export function botRng(seed) { return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; }; }

/** Cho bot chơi trọn một ván Xóm lạ. styles[ghế] = kiểu bot. Trả về trạng thái cuối + số liệu. */
export function playBotGame(seed, styles, map) {
  const r = botRng(seed * 7 + 3);
  let S = createGame(styles.map((s, k) => `${s}${k}`), { seed, map, xomla: true });
  let turns = 0, fests = 0;
  for (let n = 0; n < 20000 && S.winner == null; n++) {
    const seat = botSeats(S)[0];
    const a = botAct(S, seat, styles[seat], r);
    const res = applyAction(S, seat, a);
    if (!res.ok) throw new Error(`ván ${seed}: ${styles[seat]} làm sai ${JSON.stringify(a)} ở phase ${S.phase}`);
    if (a.type === 'roll') turns++;
    fests += res.events.filter(e => e.type === 'fest-reveal').length;
    S = res.state;
  }
  return { S, turns, fests, opened: S.xl.seen.filter(Boolean).length };
}

/** Danh hiệu cuối ván theo cách chơi (khớp `titles` trong content/xomla.json). */
export function titleOf(S, k) {
  if (!S.xl) return null;
  const pr = prestige(S, k);
  const parts = { landlord: pr.worth, detective: pr.explore * 3, gambler: pr.games * 3 };
  return Object.entries(parts).reduce((a, b) => (b[1] > a[1] ? b : a))[0];
}

/**
 * Danh hiệu cuối ván cho cả bàn (K3/A13): mỗi danh hiệu trao cho người dẫn đầu chỉ số đó so với cả bàn,
 * cố gắng không trùng (tham lam theo tỉ lệ so với người cao nhất). Hơn 4 người thì người còn lại dùng titleOf.
 * Địa chủ: tài sản · Thám tử: ô khai hoang · Liều ăn nhiều: thắng hội làng · Kẻ gài bẫy: tiền thuê thu được.
 */
export function xlTitles(S) {
  if (!S.xl) return null;
  const n = S.players.length, pr = S.players.map((_, k) => prestige(S, k));
  const metric = { landlord: k => pr[k].worth, detective: k => pr[k].explore, gambler: k => pr[k].games, trapper: k => (S.stats && S.stats.rent[k]) || 0 };
  const score = {};
  for (const [id, f] of Object.entries(metric)) { const top = Math.max(...S.players.map((_, k) => f(k))); score[id] = S.players.map((_, k) => (top > 0 ? f(k) / top : 0)); }
  const out = Array(n).fill(null), used = new Set();
  for (let r = 0; r < Math.min(n, 4); r++) {
    let best = null;
    for (const id of Object.keys(metric)) if (!used.has(id)) for (let k = 0; k < n; k++) if (out[k] == null && (!best || score[id][k] > best.v)) best = { id, k, v: score[id][k] };
    out[best.k] = best.id; used.add(best.id);
  }
  return out.map((t, k) => t || titleOf(S, k));
}
