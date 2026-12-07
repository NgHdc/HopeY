// Lệ làng (Xóm lạ bước 2, docs/XOM_LA.md phần C). Chỉ có dữ liệu và hàm thuần; rules.js gọi.
// Một lệ = KHI (sự kiện) × MÀ (điều kiện) × THÌ (hệ quả). Cả bàn thấy tên lệ và lúc nó ứng nghiệm,
// không thấy điều kiện cho tới khi có người trình làng đúng.

/** Sự kiện có thể kích hoạt lệ (cũng là danh sách để trình làng). */
export const CUSTOM_EVENTS = ['buy', 'build', 'rent', 'land', 'start', 'card', 'bail', 'fest'];
/** Điều kiện (danh sách trình làng: nhiều hơn hẳn số điều kiện thật). */
export const CUSTOM_CONDS = ['round100', 'round50', 'oddRound', 'evenRound', 'doubles', 'low3', 'low4', 'high10', 'high11', 'shared', 'alone', 'poorest', 'belowAvg', 'richest', 'lead2', 'initial3', 'own5', 'under500', 'over1500'];
export const CUSTOMS_PER_GAME = 3, CLAIM_FINE = 80, CLAIM_PRESTIGE = 2, CLAIM_POT = 0.5, NOTES_MAX = 24;

/**
 * 8 mẫu lệ. conds: biến thể điều kiện, mỗi ván rút một theo seed.
 * fx: fund = nộp quỹ đình (hoặc chủ lệ); fundPct = % tiền mặt vào quỹ; each > 0: mỗi người khác đưa cho người dính lệ,
 * each < 0: người dính lệ trả mỗi người; shared: người dính lệ và người đứng cùng ô mỗi người nhận; again: được đổ thêm.
 * choice: điều kiện nằm trong tay người chơi (mua lúc nào, xây lúc nào…). good: lệ có lợi cho người dính.
 */
export const CUSTOMS = [
  { id: 'si_dien', name: 'Lệ Sĩ diện', ev: 'buy', conds: ['under500'], fx: { fund: 50 }, good: false, choice: true },
  { id: 'khao_lang', name: 'Lệ Khao làng', ev: 'land', conds: ['over1500'], fx: { each: -20 }, good: false, choice: true },
  { id: 'toi_lua_tat_den', name: 'Lệ Tối lửa tắt đèn', ev: 'land', conds: ['shared'], fx: { shared: 30 }, good: true, choice: false },
  { id: 'dat_lanh_chim_dau', name: 'Lệ Đất lành chim đậu', ev: 'rent', conds: ['belowAvg'], fx: { each: 20 }, good: true, choice: false },
  { id: 'bao_phuong', name: 'Lệ Báo phường', ev: 'rent', conds: ['evenRound'], fx: { fund: 50 }, good: false, choice: false },
  { id: 'trau_cham', name: 'Lệ Trâu chậm', ev: 'land', conds: ['low3', 'high11'], fx: { again: true }, good: true, choice: false },
  { id: 'phep_vua', name: 'Lệ Phép vua', ev: 'buy', conds: ['richest', 'own5'], fx: { fundPct: 10 }, good: false, choice: true },
  { id: 'to_truong', name: 'Lệ Tổ trưởng', ev: 'land', conds: ['initial3'], fx: { each: 10 }, good: true, choice: true },
];
export const customOf = id => CUSTOMS.find(c => c.id === id);

/** Rút lệ cho ván: ≥ 2 lệ gắn với lựa chọn, ≥ 1 tốt, ≥ 1 xấu (XOM_LA C1). shuffle là hàm xáo có seed của rules.js. */
export function pickCustoms(shuffle, rand) {
  for (let tries = 0; tries < 100; tries++) {
    const pick = shuffle(CUSTOMS.slice()).slice(0, CUSTOMS_PER_GAME);
    if (pick.filter(c => c.choice).length < 2 || !pick.some(c => c.good) || pick.every(c => c.good)) continue;
    return pick.map(c => ({ id: c.id, cond: c.conds[Math.floor(rand() * c.conds.length)], owner: null, known: false }));
  }
  return [];
}

/**
 * Điều kiện có đúng không. ctx: { k: ghế dính lệ, i: ô (nếu có), worth: tài sản ròng mỗi ghế, tiles: ô của bàn }.
 * Tiền xét là tiền mặt sau khi việc vừa làm xong (mua xong còn bao nhiêu…).
 */
export function condHolds(S, cond, ctx) {
  const { k, worth } = ctx, p = S.players[k], [d1, d2] = S.dice;
  const alive = S.players.map((q, j) => j).filter(j => j !== k && !S.players[j].out);
  const owned = Object.keys(S.owner).filter(i => S.owner[i] === k).map(Number);
  const houses = j => Object.keys(S.houses).reduce((s, i) => s + (S.owner[i] === j ? S.houses[i] : 0), 0);
  switch (cond) {
    case 'round100': return p.money >= 0 && p.money % 100 === 0;
    case 'round50': return p.money >= 0 && p.money % 100 === 50;
    case 'oddRound': return S.round % 2 === 1;
    case 'evenRound': return S.round % 2 === 0;
    case 'doubles': return d1 === d2;
    case 'low3': return d1 + d2 <= 3;
    case 'low4': return d1 + d2 <= 4;
    case 'high10': return d1 + d2 >= 10;
    case 'high11': return d1 + d2 >= 11;
    case 'shared': return alive.some(j => S.players[j].pos === p.pos);
    case 'alone': return !alive.some(j => S.players[j].pos === p.pos);
    case 'poorest': return alive.length > 0 && alive.every(j => worth[k] < worth[j]);
    case 'belowAvg': return worth[k] * (alive.length + 1) < alive.reduce((t, j) => t + worth[j], worth[k]);
    case 'richest': return alive.length > 0 && alive.every(j => worth[k] > worth[j]);
    case 'lead2': { const h = houses(k); return alive.every(j => h >= houses(j) + 2); }
    case 'initial3': {
      const n = {};
      for (const i of owned) { const c = initialOf(ctx.tiles[i].name); n[c] = (n[c] || 0) + 1; }
      return Object.values(n).some(v => v >= 3);
    }
    case 'own5': return owned.length >= 5;
    case 'under500': return p.money < 500;
    case 'over1500': return p.money > 1500;
    default: return false;
  }
}
/** Chữ cái đầu của tên ô, bỏ dấu (Đà Nẵng → D). */
export const initialOf = name => name.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'D').trim()[0].toUpperCase();
