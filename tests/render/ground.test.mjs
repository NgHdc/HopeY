import test from 'node:test';
import assert from 'node:assert/strict';
import { drawGround, groundKind } from '../../src/render/ground.js';

test('ánh xạ đất theo loại ô và che ô chưa mở', () => {
  assert.equal(groundKind({ type: 'prop', d: 2 }), 'district');
  assert.equal(groundKind({ type: 'station' }), 'stone');
  assert.equal(groundKind({ type: 'util' }), 'concrete');
  assert.equal(groundKind({ type: 'tax' }), 'brick');
  assert.equal(groundKind({ type: 'card' }), 'square');
  assert.equal(groundKind({ type: 'corner' }), 'plaza');
  assert.equal(groundKind({ type: 'prop', d: 2 }, true), 'fog');
});

test('canvas trả 40 kiểu đất và ô sương không vẽ màu quận', () => {
  const colors = new Set();
  const ctx = { fillStyle: '', strokeStyle: '', lineWidth: 1, fillRect() { colors.add(this.fillStyle); }, clearRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, stroke() {}, setLineDash() {} };
  const tiles = Array.from({ length: 40 }, (_, i) => ({ type: i === 1 ? 'prop' : 'corner', d: 2 }));
  const seen = Array(40).fill(true); seen[1] = false;
  const kinds = drawGround(ctx, { tiles, seen, w: 440, h: 440 });
  assert.equal(kinds.length, 40);
  assert.equal(kinds[1], 'fog');
  assert.ok(colors.has('#a6aa9b'));
  assert.ok(!colors.has('#91ad79'));
});
