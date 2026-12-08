// K9 · Chọn đồ họa (docs/NEXT_RELEASE.md Đợt 1).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveGfx, gfxToggleLabel, createFpsGuard } from '../src/ui/gfx.js';

test('resolveGfx: không WebGL thì luôn Đơn giản', () => {
  assert.equal(resolveGfx({ param: '3d', stored: '3d', webgl: false }), 'simple');
});

test('resolveGfx: URL > đã lưu > mặc định 3D; giá trị lạ bị bỏ', () => {
  assert.equal(resolveGfx({}), '3d');
  assert.equal(resolveGfx({ stored: 'simple' }), 'simple');
  assert.equal(resolveGfx({ param: '3d', stored: 'simple' }), '3d');
  assert.equal(resolveGfx({ param: 'xyz', stored: 'simple' }), 'simple');
  assert.equal(resolveGfx({ stored: 42 }), '3d');
});

test('gfxToggleLabel: nút nói chế độ sẽ chuyển sang, ẩn khi không có WebGL', () => {
  assert.equal(gfxToggleLabel('3d'), 'Đồ họa: Đơn giản');
  assert.equal(gfxToggleLabel('simple'), 'Đồ họa: 3D');
  assert.equal(gfxToggleLabel('3d', false), null);
});

const run = (guard, fps, secs, t0 = 0) => {
  let t = t0, fired = 0;
  const step = 1000 / fps;
  for (; t <= t0 + secs * 1000; t += step) if (guard.tick(t)) fired++;
  return { fired, t };
};

test('createFpsGuard: 20 hình/giây suốt 6 giây thì báo đúng một lần', () => {
  const g = createFpsGuard();
  assert.equal(run(g, 20, 4.5).fired, 0);
  const g2 = createFpsGuard();
  assert.equal(run(g2, 20, 12).fired, 1);
});

test('createFpsGuard: 60 hình/giây không báo; một giây nhanh xen giữa thì đếm lại', () => {
  assert.equal(run(createFpsGuard(), 60, 20).fired, 0);
  const g = createFpsGuard();
  let r = run(g, 20, 3.5);
  r = run(g, 60, 1.5, r.t);
  assert.equal(run(g, 20, 3.5, r.t).fired, 0);
});

test('createFpsGuard: tab ẩn (khoảng trống > 1 s) thì đếm lại từ đầu', () => {
  const g = createFpsGuard();
  const r = run(g, 20, 3.5);
  assert.equal(run(g, 20, 3.5, r.t + 5000).fired, 0);
  g.reset();
  assert.equal(run(g, 20, 7).fired, 1);
});
