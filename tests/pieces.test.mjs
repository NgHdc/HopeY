// P0: quân trong ô không tràn khỏi dải .pieces (không đè tên ô, giá).
import test from 'node:test';
import assert from 'node:assert/strict';
import { layoutSlots } from '../src/ui/pieces.js';

const inside = (pts, a, base) => pts.every(p => {
  const s = base * p.k;
  return p.x >= a.x - 0.5 && p.x + s <= a.x + a.w + 0.5 && p.y >= a.y - 0.5 && p.y + s <= a.y + Math.max(a.h, 16) + 1.5;
});

// Kích thước dải đo theo components.css: cạnh ngang 34px, cạnh dọc 38px, điện thoại 18px.
const AREAS = {
  'ô ngang 1440px': { x: 100, y: 50, w: 70, h: 34 },
  'ô dọc 1440px': { x: 100, y: 50, w: 110, h: 38 },
  'ô điện thoại': { x: 10, y: 10, w: 26, h: 18 },
};

for (const [name, a] of Object.entries(AREAS)) {
  for (const base of [16, 24, 32]) {
    for (let n = 1; n <= 6; n++) {
      test(`${name}, quân ${base}px, ${n} người: nằm trong dải`, () => {
        const pts = layoutSlots(n, a, base, true);
        assert.equal(pts.length, n);
        assert.ok(inside(pts, a, base), JSON.stringify(pts));
      });
    }
  }
}

test('một người ở ô rộng: giữ cỡ gốc', () => {
  const [p] = layoutSlots(1, { x: 0, y: 0, w: 100, h: 40 }, 32, true);
  assert.equal(p.k, 1);
});

test('nhân vật pixel chỉ co theo bội của 8', () => {
  for (let n = 1; n <= 6; n++) {
    const { k } = layoutSlots(n, { x: 0, y: 0, w: 70, h: 34 }, 32, true)[0];
    assert.equal((32 * k) % 8, 0);
  }
});

test('ô đông: quân không trùng hẳn chỗ nhau', () => {
  const pts = layoutSlots(6, { x: 0, y: 0, w: 70, h: 34 }, 32, true);
  const keys = new Set(pts.map(p => `${p.x},${p.y}`));
  assert.equal(keys.size, 6);
});

test('ô góc: khối quân bám mép dưới', () => {
  const a = { x: 0, y: 0, w: 120, h: 60, bottom: true };
  const pts = layoutSlots(2, a, 32, true);
  assert.equal(Math.max(...pts.map(p => p.y + 32 * p.k)), 60);
});

test('clipTo: dải quân tràn khỏi ô chỉ còn phần trong ô', async () => {
  const { clipTo } = await import('../src/ui/pieces.js');
  assert.deepEqual(clipTo({ x: 30, y: 745, w: 94, h: 38 }, { x: 30, y: 709, w: 94, h: 62 }), { x: 30, y: 745, w: 94, h: 26 });
  assert.equal(clipTo({ x: 0, y: 100, w: 10, h: 10 }, { x: 0, y: 0, w: 10, h: 50 }).h, 0);
});
