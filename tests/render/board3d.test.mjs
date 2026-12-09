import test from 'node:test';
import assert from 'node:assert/strict';
import { createBoard3D, detectWebGL } from '../../src/render/board3d.js';
import { TILE_POSITIONS, LOT_POSITIONS, tilePosition } from '../../src/render/three/layout.js';
import { tileScreen, pickTile } from '../../src/render/three/projection.js';
import { PLAYER_COLORS, seatColor } from '../../src/render/three/seatColors.js';

const projection = { width: 900, height: 650, yaw: Math.PI * 0.14, pitch: Math.PI * 44 / 180, zoom: 1, frustum: 17 };

test('màu ghế đọc từ view và có một bảng dự phòng', () => {
  assert.equal(PLAYER_COLORS.length, 4);
  assert.equal(seatColor([{ color: '#123456' }], 0), '#123456');
  assert.equal(seatColor([], 1), PLAYER_COLORS[1]);
});

test('40 ô tạo bốn cạnh và lô nằm sát mép ngoài', () => {
  assert.equal(TILE_POSITIONS.length, 40);
  assert.equal(LOT_POSITIONS.length, 40);
  assert.equal(new Set(TILE_POSITIONS.map(p => `${p.x},${p.z}`)).size, 40);
  assert.equal(tilePosition(-1), null);
  for (let i = 0; i < 40; i++) {
    const p = TILE_POSITIONS[i], lot = LOT_POSITIONS[i];
    assert.equal(Math.hypot(p.x - lot.x, p.z - lot.z).toFixed(2), '1.14');
    assert.ok(Math.max(Math.abs(lot.x), Math.abs(lot.z)) > Math.max(Math.abs(p.x), Math.abs(p.z)));
  }
});

test('tileScreen và pickTile cùng dùng tọa độ canvas', () => {
  for (let i = 0; i < 40; i++) {
    const p = tileScreen(i, projection);
    assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y));
    assert.equal(pickTile(p.x, p.y, projection), i);
  }
  assert.deepEqual(tileScreen(40, projection), { x: -9999, y: -9999 });
  assert.equal(pickTile(-100, -100, projection), -1);
});

test('hợp đồng createBoard3D với renderer giả, không cần WebGL', () => {
  const mock = {
    shadowMap: {}, info: { render: { calls: 0, triangles: 0 }, reset() {} },
    setClearColor() {}, setPixelRatio() {}, setSize() {}, dispose() {},
  };
  const canvas = { clientWidth: 900, clientHeight: 650,
    getBoundingClientRect: () => ({ width: 900, height: 650 }) };
  const board = createBoard3D(canvas, { rendererFactory: () => mock, headless: true, landmarks: false });
  for (const method of ['update', 'tileScreen', 'pick', 'moveToken', 'focus', 'setQuality', 'fx', 'dispose']) {
    assert.equal(typeof board[method], 'function', method);
  }
  assert.equal(board.tiles.length, 40);
  assert.equal(board.pick(...Object.values(board.tileScreen(0))), 0);
  board.update({ owner: Array(40).fill(null), houses: Array(40).fill(0), players: [{ pos: 0, color: '#C93A2B' }] });
  board.setQuality('low'); board.focus(6); board.focus(null);
  assert.equal(typeof board.getStyleReport().drawCalls, 'number');
  board.dispose(); board.dispose();
  assert.equal(detectWebGL(), false);
});
