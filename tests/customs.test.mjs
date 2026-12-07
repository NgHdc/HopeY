// Lệ làng (Xóm lạ bước 2, docs/XOM_LA.md phần C, docs/NEXT_RELEASE.md mục 3).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, applyAction, prestige, viewFor, rentFor } from '../src/core/rules.js';
import { CUSTOMS, CUSTOM_EVENTS, CUSTOM_CONDS, CLAIM_FINE, customOf, initialOf } from '../src/core/customs.js';
import { mapOf } from '../src/core/maps/index.js';
import { migrate } from '../src/core/version.js';

const xl = (seed = 1, opts = {}) => createGame(['A', 'B', 'C'], { seed, map: 'vietnam', xomla: true, dev: true, ...opts });
const act = (S, a, seat = S.turn) => { const r = applyAction(S, seat, a); assert.ok(r.ok, `bị từ chối: ${JSON.stringify(a)} ở phase ${S.phase}`); return r; };
/** Ván chỉ có đúng các lệ cho trước. */
function withCustoms(S, list) {
  S.xl.customs = list.map(([id, cond]) => ({ id, cond, owner: null, known: false }));
  S.xl.notes = Object.fromEntries(list.map(([id]) => [id, []]));
  return S;
}
const fired = (r, id) => r.events.some(e => e.type === 'custom' && e.id === id);
const propPos = S => mapOf(S).tiles.findIndex((t, i) => t.type === 'prop' && S.owner[i] == null);

test('mỗi ván rút 3 lệ khác nhau: ≥ 2 lệ gắn lựa chọn, có cả lệ tốt lẫn xấu, điều kiện thuộc biến thể của mẫu', () => {
  const seen = new Set();
  for (let seed = 1; seed <= 60; seed++) {
    const c = xl(seed).xl.customs;
    assert.equal(c.length, 3);
    assert.equal(new Set(c.map(x => x.id)).size, 3);
    const T = c.map(x => customOf(x.id));
    assert.ok(T.filter(t => t.choice).length >= 2);
    assert.ok(T.some(t => t.good) && T.some(t => !t.good));
    c.forEach(x => { assert.ok(customOf(x.id).conds.includes(x.cond)); seen.add(x.id + ':' + x.cond); });
  }
  assert.ok(seen.size >= 8, 'nhiều tổ hợp lệ khác nhau giữa các ván');
});

test('dữ liệu: mọi sự kiện/điều kiện của mẫu nằm trong danh sách trình làng; cổ điển và customs:false không có lệ', () => {
  for (const C of CUSTOMS) { assert.ok(CUSTOM_EVENTS.includes(C.ev)); C.conds.forEach(c => assert.ok(CUSTOM_CONDS.includes(c))); }
  assert.equal(createGame(['A', 'B'], { seed: 1 }).xl, undefined);
  assert.deepEqual(xl(1, { customs: false }).xl.customs, []);
  assert.equal(initialOf('Đà Lạt'), 'D');
  assert.equal(initialOf('Ải Nam Quan'), 'A');
});

test('Sĩ diện: mua xong còn tròn trăm thì nộp quỹ 50, lệch thì không; sổ tay ghi bối cảnh', () => {
  for (const [extra, hit] of [[1000, true], [1050, false]]) {
    const S = withCustoms(xl(2), [['si_dien', 'round100']]);
    const i = propPos(S), price = mapOf(S).tiles[i].price;
    Object.assign(S.players[0], { pos: i, money: price + extra }); S.phase = 'buy';
    const r = act(S, { type: 'buy' });
    assert.equal(fired(r, 'si_dien'), hit);
    assert.equal(r.state.xl.fund, hit ? 50 : 0);
    assert.equal(r.state.players[0].money, extra - (hit ? 50 : 0));
    assert.equal(r.state.xl.notes.si_dien.length, hit ? 1 : 0);
    if (hit) assert.deepEqual({ ...r.state.xl.notes.si_dien[0], dice: 0, with: 0 }, { r: 1, seat: 0, i, dice: 0, before: 1000, after: 950, with: 0 });
  }
});

test('Đất lành chim đậu: tài sản dưới trung bình bàn mà phải trả tiền thuê thì mỗi người biếu 20', () => {
  const S = withCustoms(xl(3), [['dat_lanh_chim_dau', 'belowAvg']]);
  S.xl.choose = false;
  const i = mapOf(S).tiles.findIndex((t, j) => j >= 4 && t.type === 'prop');
  S.owner[i] = 1; S.xl.seen[i] = true;
  const rent = rentFor(S, i);
  Object.assign(S.players[0], { pos: i - 3, money: 300 });
  const r = act(S, { type: 'roll', dice: [1, 2] });
  assert.ok(fired(r, 'dat_lanh_chim_dau'));
  assert.equal(r.state.players[0].money, 300 - rent + 40);
  assert.equal(r.state.players[1].money, 1500 + rent - 20);
  assert.equal(r.state.players[2].money, 1480);
});

test('Trâu chậm: tổng xúc xắc ≤ 4 thì được đổ thêm, kể cả khi không ra đôi', () => {
  let n = 0;
  for (let seed = 1; seed <= 40 && n < 3; seed++) {
    const S = withCustoms(xl(seed), [['trau_cham', 'low4']]);
    const t = mapOf(S).tiles[3];
    if (t.type !== 'prop') continue;
    let r = act(S, { type: 'roll', dice: [1, 2] });
    r = act(r.state, { type: 'move', n: 3 });
    assert.ok(fired(r, 'trau_cham'));
    if (r.state.phase === 'buy') r = act(r.state, { type: 'skip' });
    assert.equal(r.state.phase, 'roll'); assert.equal(r.state.turn, 0);
    r = act(r.state, { type: 'roll', dice: [3, 5] });
    r = act(r.state, { type: 'move', n: 8 });
    if (r.state.phase === 'buy') r = act(r.state, { type: 'skip' });
    if (r.state.phase !== 'secret') assert.equal(r.state.phase, 'end', 'tổng 8 thì không được đổ thêm');
    n++;
  }
  assert.ok(n > 0);
});

test('viewFor: lệ chưa lộ chỉ gửi tên, lệ đã trình làng gửi đủ; không đổi S', () => {
  const S = withCustoms(xl(4), [['si_dien', 'round50'], ['phep_vua', 'richest']]);
  S.xl.customs[1].known = true; S.xl.customs[1].owner = 2;
  const V = viewFor(S, 1);
  assert.deepEqual(V.xl.customs[0], { id: 'si_dien', owner: null, known: false });
  assert.deepEqual(V.xl.customs[1], { id: 'phep_vua', cond: 'richest', owner: 2, known: true });
  assert.equal(S.xl.customs[0].cond, 'round50');
  assert.ok(!JSON.stringify(V.xl).includes('round50'));
});

test('trình làng sai: nộp tiền phạt vào quỹ, sự kiện không lộ đã đoán gì, mỗi lượt một lần', () => {
  const S = withCustoms(xl(5), [['si_dien', 'round100']]);
  const r = act(S, { type: 'claim', id: 'si_dien', ev: 'buy', cond: 'round50' });
  assert.equal(r.state.xl.fund, CLAIM_FINE);
  assert.equal(r.state.players[0].money, 1500 - CLAIM_FINE);
  const ev = r.events.find(e => e.type === 'claim');
  assert.deepEqual(ev, { type: 'claim', seat: 0, ok: false });
  assert.ok(!r.state.log.slice(0, 3).join(' ').includes('round50'));
  assert.equal(applyAction(r.state, 0, { type: 'claim', id: 'si_dien', ev: 'buy', cond: 'round100' }).ok, false, 'lần 2 trong lượt bị từ chối');
  assert.equal(applyAction(r.state, 1, { type: 'claim', id: 'si_dien', ev: 'buy', cond: 'round100' }).ok, false, 'không phải lượt mình');
});

test('trình làng đúng: ẵm nửa quỹ, +2 uy tín, lệ vào hương ước, tiền phạt về sau vào túi chủ lệ', () => {
  const S = withCustoms(xl(6), [['si_dien', 'round100']]);
  S.xl.fund = 120;
  const before = prestige(S, 0).total;
  let r = act(S, { type: 'claim', id: 'si_dien', ev: 'buy', cond: 'round100' });
  const s = r.state;
  assert.equal(s.xl.fund, 60, 'nửa quỹ ở lại cho lần trình làng sau');
  assert.equal(s.players[0].money, 1560);
  assert.deepEqual(s.xl.customs[0], { id: 'si_dien', cond: 'round100', owner: 0, known: true });
  assert.equal(prestige(s, 0).rules, 2);
  assert.ok(prestige(s, 0).total >= before + 2);
  assert.equal(applyAction(s, 0, { type: 'claim', id: 'si_dien', ev: 'buy', cond: 'round100' }).ok, false, 'lệ đã lộ không trình làng lại');
  // người khác dính lệ: 50 vào túi chủ lệ (ghế 0), quỹ không đổi
  s.turn = 1; s.phase = 'buy';
  const i = propPos(s), price = mapOf(s).tiles[i].price;
  Object.assign(s.players[1], { pos: i, money: price + 700 });
  r = act(s, { type: 'buy' }, 1);
  assert.equal(r.state.players[0].money, 1610);
  assert.equal(r.state.xl.fund, 60);
});

test('trình làng: từ chối id/sự kiện/điều kiện lạ, giữa lựa chọn, hoặc khi không đủ tiền phạt', () => {
  const S = withCustoms(xl(7), [['si_dien', 'round100']]);
  for (const a of [{ id: 'xx', ev: 'buy', cond: 'round100' }, { id: 'si_dien', ev: 'fly', cond: 'round100' }, { id: 'si_dien', ev: 'buy', cond: 'rich' }])
    assert.equal(applyAction(S, 0, { type: 'claim', ...a }).ok, false);
  const B = structuredClone(S); B.phase = 'buy';
  assert.equal(applyAction(B, 0, { type: 'claim', id: 'si_dien', ev: 'buy', cond: 'round50' }).ok, false);
  const P = structuredClone(S); P.players[0].money = 40;
  assert.equal(applyAction(P, 0, { type: 'claim', id: 'si_dien', ev: 'buy', cond: 'round50' }).ok, false);
});

test('hết lượt thì người sau được trình làng', () => {
  const S = withCustoms(xl(8), [['si_dien', 'round100']]);
  let r = act(S, { type: 'claim', id: 'si_dien', ev: 'buy', cond: 'round50' });
  r.state.phase = 'end';
  r = act(r.state, { type: 'end' });
  assert.equal(r.state.xl.claimed, false);
});

test('migrate: ván Xóm lạ bản 0.9 (schema 4) mở được, không có lệ', () => {
  const S = xl(9);
  delete S.xl.customs; delete S.xl.fund; delete S.xl.notes; delete S.xl.claims;
  S.schemaVersion = 4;
  const M = migrate(S);
  assert.equal(M.schemaVersion, 5);
  assert.deepEqual(M.xl.customs, []);
  assert.equal(M.xl.fund, 0);
  assert.equal(applyAction(M, 0, { type: 'roll', dice: [1, 2] }).ok, true);
});
