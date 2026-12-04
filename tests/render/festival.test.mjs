import test from 'node:test';
import assert from 'node:assert/strict';
import { festivalHtml } from '../../design/lab/festival.js';

test('hội làng không lộ lựa chọn kín trước khi lật', () => {
  const secret = { kind: 'auction', seats: [0, 1], picked: [1], picks: { 1: 278 }, deadline: 31000, data: { i: 5 } };
  const html = festivalHtml(secret, 0, { now: 1000, players: [{ name: 'Lan' }, { name: 'Minh' }], bounds: { min: 100, max: 300, step: 10 } });
  assert.match(html, /30s/);
  assert.match(html, /Minh <b>✓ Đã chọn/);
  assert.doesNotMatch(html, /278/);
});

test('kết quả bầu cua chỉ hiện sau khi lật', () => {
  const secret = { kind: 'baucua', seats: [0], picked: [0], picks: { 0: { face: 'cua', bet: 20 } }, deadline: 31000 };
  assert.doesNotMatch(festivalHtml(secret, 0, { now: 1000 }), /fest-dice/);
  assert.match(festivalHtml({ ...secret, done: true, result: { dice: [1, 3, 1], net: { 0: 20 } } }, 0), /fest-dice/);
});
