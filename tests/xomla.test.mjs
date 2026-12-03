// Chế độ Xóm lạ (docs/XOM_LA.md): bàn xáo + sương mù, chọn cách đi, 12 vòng chấm uy tín, đi làm thuê.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, applyAction, prestige, XL_EXPLORE, XL_ROUNDS } from '../src/core/rules.js';
import { MAPS, mapOf } from '../src/core/maps/index.js';
import { SALARY } from '../src/core/board.js';

const xl = (seed = 1, map = 'vietnam', n = 3) => createGame(['A', 'B', 'C', 'D'].slice(0, n), { seed, map, xomla: true, dev: true });
const act = (S, a, seat = S.turn) => { const r = applyAction(S, seat, a); assert.ok(r.ok, `thao tác bị từ chối: ${JSON.stringify(a)} ở phase ${S.phase}`); return r; };

test('bàn xáo: hoán vị đủ 40 ô, giữ 4 góc, mỗi seed một bàn', () => {
  const layouts = new Set();
  for (let seed = 1; seed <= 30; seed++) {
    const S = xl(seed);
    assert.deepEqual([...S.layout].sort((a, b) => a - b), [...Array(40).keys()]);
    for (const c of [0, 10, 20, 30]) assert.equal(S.layout[c], c);
    layouts.add(S.layout.join());
  }
  assert.ok(layouts.size >= 29, 'seed khác thì bàn khác');
});

test('bàn xáo: đất cùng quận liền nhau (chỉ bị góc chen giữa), không 2 ô thuế liền nhau', () => {
  for (let seed = 1; seed <= 50; seed++) {
    const T = mapOf(xl(seed)).tiles;
    for (let d = 1; d <= 8; d++) {
      const pos = T.map((t, i) => (t.d === d ? i : -1)).filter(i => i >= 0);
      const span = pos[pos.length - 1] - pos[0] + 1;
      assert.ok(span <= pos.length + 1, `seed ${seed}: quận ${d} rải rác (${pos})`);
    }
    T.forEach((t, i) => assert.ok(!(t.type === 'tax' && T[(i + 1) % 40].type === 'tax'), `seed ${seed}: 2 ô thuế liền nhau`));
  }
});

test('sương: đầu ván chỉ lộ 4 góc; đi ngang không mở, dừng chân mới mở và được thưởng', () => {
  let S = xl(3);
  assert.deepEqual(S.xl.seen.map((v, i) => (v ? i : -1)).filter(i => i >= 0), [0, 10, 20, 30]);
  let r = act(S, { type: 'roll', dice: [2, 3] });
  assert.equal(r.state.phase, 'move');
  assert.deepEqual(r.state.choice.opts, [5, 2, 3]);
  const money = r.state.players[0].money;
  r = act(r.state, { type: 'move', n: 5 });
  S = r.state;
  for (const i of [1, 2, 3, 4]) assert.equal(S.xl.seen[i], false, `đi ngang ô ${i} không mở`);
  assert.equal(S.xl.seen[5], true);
  assert.equal(S.xl.explored[0], 1);
  assert.equal(S.players[0].money, money + XL_EXPLORE);
  assert.ok(r.events.some(e => e.type === 'reveal' && e.i === 5 && e.seat === 0));
});

test('chọn cách đi: chỉ được đi một trong các số đã tung', () => {
  const r = act(xl(4), { type: 'roll', dice: [1, 6] });
  assert.equal(applyAction(r.state, 0, { type: 'move', n: 4 }).ok, false);
  assert.equal(applyAction(r.state, 1, { type: 'move', n: 7 }).ok, false, 'không phải lượt');
  assert.equal(act(r.state, { type: 'move', n: 1 }).state.players[0].pos, 1);
});

test('lăn đôi: vẫn chọn được, và được lăn thêm', () => {
  let r = act(xl(5), { type: 'roll', dice: [3, 3] });
  assert.deepEqual(r.state.choice.opts, [6, 3]);
  r = act(r.state, { type: 'move', n: 3 });
  if (r.state.phase === 'buy') r = act(r.state, { type: 'skip' });
  assert.equal(r.state.phase, 'roll');
  assert.equal(r.state.turn, 0);
});

test('thẻ "đến ô X" của map đi tới đúng ô đó trên bàn đã xáo', () => {
  // Phố Giấy: thẻ Cơ hội "đến Hải Đăng" (ô gốc 39)
  let S = xl(6, 'classic');
  const deck = Object.keys(MAPS.classic.decks).find(k => MAPS.classic.decks[k].cards.some(c => c.fx.goto === 39));
  const id = MAPS.classic.decks[deck].cards.findIndex(c => c.fx.goto === 39);
  const r = act(S, { type: 'debug', op: 'card', deck, id });
  const p = r.state.players[0];
  assert.equal(mapOf(r.state).tiles[p.pos], MAPS.classic.tiles[39], 'tới đúng Hải Đăng');
  assert.equal(p.pos, S.layout.indexOf(39));
});

test('hết tiền: không bị loại, đất về chủ nợ, đi làm thuê (nửa lương, không mua đất)', () => {
  let S = xl(7);
  S = structuredClone(S);
  const T = mapOf(S).tiles, i = T.findIndex(t => t.type === 'prop');
  S.owner[i] = 1; S.players[0].money = -100; S.players[0].creditor = 1; S.phase = 'end';
  const r = act(S, { type: 'bankrupt' });
  const p = r.state.players[0];
  assert.equal(p.out, false);
  assert.equal(p.worker, true);
  assert.equal(p.money, 0);
  assert.equal(r.state.turn, 1);
  // người làm thuê dừng ở đất trống: không được mua
  let W = structuredClone(r.state);
  W.turn = 0; W.phase = 'roll'; W.players[0].pos = 0;
  const j = mapOf(W).tiles.findIndex((t, k) => t.type === 'prop' && W.owner[k] == null);
  const r2 = act(W, { type: 'debug', op: 'goto', i: j });
  assert.notEqual(r2.state.phase, 'buy');
  // lương qua Xuất phát còn một nửa
  W = structuredClone(r.state);
  W.turn = 0; W.phase = 'roll'; W.players[0].pos = 38;
  const before = W.players[0].money;
  const r3 = act(act(W, { type: 'roll', dice: [1, 3] }).state, { type: 'move', n: 4 });
  assert.ok(r3.state.players[0].money >= before + SALARY / 2);
  assert.ok(r3.state.players[0].money < before + SALARY + XL_EXPLORE + 1);
});

test(`hết ${XL_ROUNDS} vòng: ván kết thúc, người uy tín cao nhất thắng`, () => {
  let S = structuredClone(xl(8, 'vietnam', 2));
  S.round = XL_ROUNDS; S.turn = 1; S.phase = 'end';
  S.players[0].money = 3000;
  const r = act(S, { type: 'end' });
  assert.equal(r.state.winner, 0);
  assert.equal(r.state.round, XL_ROUNDS);
  assert.equal(r.state.xl.final[0].total, prestige(r.state, 0).total);
  assert.equal(r.state.xl.final[0].worth, 30);
});

test('uy tín: nhà tính 1,2 lần, mỗi 3 ô khai hoang +1', () => {
  const S = structuredClone(xl(9));
  const T = mapOf(S).tiles, i = T.findIndex(t => t.type === 'prop');
  S.players[0].money = 0; S.owner[i] = 0; S.houses[i] = 1; S.xl.explored[0] = 11;
  const house = mapOf(S).districts[T[i].d].house;
  const r = prestige(S, 0);
  assert.equal(r.worth, Math.floor((T[i].price + house * 1.2) / 100));
  assert.equal(r.explore, 3); // 11 ô / 3
  assert.equal(prestige(createGame(['A', 'B'], { seed: 1 }), 0), null, 'chế độ cổ điển không có uy tín');
});

test('chế độ cổ điển không đổi: không có layout, không có phase move', () => {
  const S = createGame(['A', 'B'], { seed: 2, map: 'vietnam', dev: true });
  assert.equal(S.layout, undefined);
  assert.equal(S.xl, undefined);
  assert.equal(mapOf(S), MAPS.vietnam);
  assert.notEqual(act(S, { type: 'roll', dice: [1, 2] }).state.phase, 'move');
});

test('P9: máy khách không thấy mầm xúc xắc, thứ tự thẻ, và ô còn sương', async () => {
  const { viewFor } = await import('../src/core/rules.js');
  const { groupOf } = await import('../src/core/board.js');
  let S = xl(11);
  S = act(act(S, { type: 'roll', dice: [2, 3] }).state, { type: 'move', n: 5 }).state;
  const V = viewFor(S, 1);
  assert.equal(V.rng, 0);
  for (const k of Object.keys(S.decks)) assert.ok(V.decks[k].every(x => x === -1) && V.decks[k].length === S.decks[k].length);
  const T = mapOf(S).tiles, VT = mapOf(V).tiles;
  for (let i = 0; i < 40; i++) {
    if (S.xl.seen[i]) assert.equal(VT[i], T[i], `ô đã mở ${i} giữ nguyên`);
    else {
      assert.equal(VT[i].type, 'fog', `ô ${i} còn sương`);
      assert.equal(VT[i].name, 'Ô chưa ai tới');
      assert.equal(VT[i].price, undefined);
    }
  }
  // quận vẫn đếm đủ ô (để "đủ quận" ở máy khách đúng)
  for (let d = 1; d <= 8; d++) assert.equal(groupOf(VT, d).length, groupOf(T, d).length);
  assert.ok(!JSON.stringify(V).includes(JSON.stringify(S.layout)), 'không lộ layout đầy đủ');
  assert.notEqual(S.rng, 0, 'không đổi S gốc');
  // ván thường: chỉ ẩn rng và bộ thẻ
  const C = createGame(['A', 'B'], { seed: 3, map: 'vietnam' });
  assert.equal(mapOf(viewFor(C, 0)), MAPS.vietnam);
});

// ---------- Hội làng: lựa chọn kín (X3) ----------
import { viewFor, festBounds, HOST_SEAT, FEST_KINDS, BC_FACES, MARKET_PRIZE } from '../src/core/rules.js';

/** Đưa người tới lượt tới ô hội làng `kind` (công cụ dev). */
function toFest(S, kind) {
  const orig = +Object.keys(S.xl.fests).find(i => S.xl.fests[i] === kind);
  return act(S, { type: 'debug', op: 'goto', i: S.layout.indexOf(orig) }).state;
}

test('hội làng: mỗi ván 3 ô, đủ 3 trò, thay ô thẻ của map', () => {
  for (const map of ['vietnam', 'classic']) {
    const S = xl(5, map), T = mapOf(S).tiles;
    assert.deepEqual(Object.values(S.xl.fests).sort(), [...FEST_KINDS].sort());
    for (const i of Object.keys(S.xl.fests)) assert.equal(MAPS[map].tiles[i].type, 'card');
    assert.equal(T.filter(t => t.type === 'fest').length, 3);
  }
});

test('lựa chọn kín: ai cũng chọn được (không cần tới lượt), đủ người mới lật', () => {
  let S = toFest(xl(7), 'market');
  assert.equal(S.phase, 'secret');
  assert.deepEqual(S.fest.seats, [0, 1, 2]);
  S = act(S, { type: 'pick', value: 10 }, 2).state;
  assert.equal(S.phase, 'secret');
  assert.ok(!applyAction(S, 2, { type: 'pick', value: 20 }).ok, 'không chọn lại được');
  assert.ok(!applyAction(S, 1, { type: 'pick', value: 101 }).ok, 'ngoài 0–100');
  assert.ok(!applyAction(S, 0, { type: 'end' }).ok, 'đang hội làng không làm việc khác');
  S = act(S, { type: 'pick', value: 40 }, 0).state;
  const r = act(S, { type: 'pick', value: 70 }, 1);
  S = r.state;
  assert.ok(S.fest.done && S.phase !== 'secret');
  assert.ok(r.events.some(e => e.type === 'fest-reveal'));
  // 2/3 × trung bình(10, 40, 70) = 26,7 → người chọn 40 (gần hơn 10) thắng
  assert.equal(S.fest.result.target, 26.7);
  assert.deepEqual(S.fest.result.winners, [0]);
  assert.equal(S.xl.wins[0], 1);
});

test('lựa chọn kín: viewFor giấu lựa chọn của người khác tới khi lật', () => {
  let S = toFest(xl(8), 'market');
  S = act(S, { type: 'pick', value: 33 }, 1).state;
  const v0 = viewFor(S, 0), v1 = viewFor(S, 1), watch = viewFor(S, -1);
  assert.deepEqual(v0.fest.picks, {});
  assert.deepEqual(v0.fest.picked, [1], 'biết ai đã chọn');
  assert.deepEqual(v1.fest.picks, { 1: 33 }, 'thấy lựa chọn của mình');
  assert.deepEqual(watch.fest.picks, {});
  assert.ok(!JSON.stringify(v0).includes('"picks":{"1"'));
  S = act(S, { type: 'pick', value: 0 }, 0).state;
  S = act(S, { type: 'pick', value: 100 }, 2).state;
  assert.deepEqual(viewFor(S, 0).fest.picks, { 0: 0, 1: 33, 2: 100 }, 'lật rồi thì ai cũng thấy');
});

test('lựa chọn kín: người rời phòng không làm kẹt — chủ phòng hết giờ thì lấy mặc định', () => {
  let S = toFest(xl(9), 'market');
  S = act(S, { type: 'pick', value: 20 }, 0).state;
  assert.ok(!applyAction(S, 1, { type: 'fest-default' }).ok, 'chỉ chủ phòng ra lệnh hết giờ');
  S = act(S, { type: 'fest-default' }, HOST_SEAT).state;
  assert.ok(S.fest.done);
  assert.deepEqual(S.fest.picks, { 0: 20, 1: 50, 2: 50 });
});

test('đấu giá kín: giá cao nhất mua, hòa thì người gần người dừng chân hơn, không ai đặt thì đất về làng', () => {
  let S = toFest(xl(11), 'auction');
  const { i, min } = S.fest.data, T = mapOf(S).tiles;
  assert.ok(S.xl.seen[i] && S.owner[i] == null && ['prop', 'station', 'util'].includes(T[i].type));
  assert.equal(min, Math.max(10, Math.floor(T[i].price / 20) * 10));
  assert.ok(!applyAction(S, 1, { type: 'pick', value: min - 10 }).ok, 'dưới giá sàn');
  assert.ok(!applyAction(S, 1, { type: 'pick', value: min + 5 }).ok, 'bội số 10');
  const m2 = S.players[2].money;
  let t = act(act(act(S, { type: 'pick', value: 0 }, 0).state, { type: 'pick', value: min + 50 }, 1).state, { type: 'pick', value: min + 50 }, 2).state;
  // người dừng chân là ghế 0 → ghế 1 gần hơn ghế 2
  assert.equal(t.owner[i], 1);
  assert.equal(t.players[2].money, m2);
  assert.equal(t.fest.result.price, min + 50);
  t = act(act(act(S, { type: 'pick', value: 0 }, 0).state, { type: 'pick', value: 0 }, 1).state, { type: 'pick', value: 0 }, 2).state;
  assert.equal(t.owner[i], undefined);
});

test('bầu cua: cược trong giới hạn, trả 1:1 mỗi mặt trùng, người thua uy tín được cược lớn hơn', () => {
  let S = toFest(xl(12), 'baucua');
  const b = festBounds(S, 0);
  assert.equal(b.min, 10);
  assert.ok(b.max >= b.min && b.max % 10 === 0 && b.max < S.players[0].money / 2, 'cược tối đa nhỏ so với tiền mặt');
  assert.ok(!applyAction(S, 0, { type: 'pick', value: { face: 'rong', bet: 10 } }).ok);
  assert.ok(!applyAction(S, 0, { type: 'pick', value: { face: 'bau', bet: b.max + 10 } }).ok);
  // chênh uy tín: người thua được cược thêm
  const S2 = structuredClone(S); S2.xl.wins[1] = 5;
  assert.equal(festBounds(S2, 0).max - festBounds(S, 0).max, 50);
  const before = S.players.map(p => p.money);
  for (const k of [0, 1, 2]) S = act(S, { type: 'pick', value: { face: BC_FACES[k], bet: 10 } }, k).state;
  const { dice, net } = S.fest.result;
  for (const k of [0, 1, 2]) {
    const m = dice.filter(d => d === BC_FACES[k]).length;
    assert.equal(net[k], m ? 10 * m : -10);
    assert.equal(S.players[k].money - before[k], net[k]);
  }
});

test('bầu cua: 3 hột phân bố đều (rng có seed)', () => {
  const count = Object.fromEntries(BC_FACES.map(f => [f, 0]));
  for (let seed = 1; seed <= 600; seed++) {
    let S = toFest(xl(seed), 'baucua');
    S = act(S, { type: 'fest-default' }, HOST_SEAT).state;
    for (const d of S.fest.result.dice) count[d]++;
  }
  for (const f of BC_FACES) assert.ok(count[f] > 240 && count[f] < 360, `${f}: ${count[f]}/1800`);
});

test('đoán giá chợ: trùng thì chia thưởng', () => {
  let S = toFest(xl(13), 'market');
  const m = S.players.map(p => p.money);
  for (const [k, v] of [[0, 20], [1, 20], [2, 50]]) S = act(S, { type: 'pick', value: v }, k).state;
  assert.deepEqual(S.fest.result.winners, [0, 1]);
  assert.equal(S.players[0].money - m[0], MARKET_PRIZE / 2);
  assert.equal(S.players[2].money, m[2]);
});

test('danh hiệu cuối ván: mỗi người một danh hiệu khác nhau (≤ 4 người), đúng id trong content', async () => {
  const { playBotGame, xlTitles } = await import('../src/core/bots.js');
  const { readFileSync } = await import('node:fs');
  const ids = JSON.parse(readFileSync(new URL('../content/xomla.json', import.meta.url))).titles.map(t => t.id);
  for (const seed of [3, 7, 11]) {
    const { S } = playBotGame(seed, ['landlord', 'detective', 'gambler'], 'vietnam');
    const t = xlTitles(S);
    assert.equal(t.length, 3);
    assert.equal(new Set(t).size, 3, `seed ${seed}: trùng danh hiệu ${t}`);
    for (const id of t) assert.ok(ids.includes(id), id);
  }
});
