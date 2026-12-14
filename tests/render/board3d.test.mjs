import test from 'node:test';
import assert from 'node:assert/strict';
import { createBoard3D, detectWebGL } from '../../src/render/board3d.js';
import { TILE_POSITIONS, LOT_POSITIONS, tilePosition } from '../../src/render/three/layout.js';
import { tileScreen, pickTile } from '../../src/render/three/projection.js';
import { PLAYER_COLORS, seatColor } from '../../src/render/three/seatColors.js';
import { buildTiles } from '../../src/render/three/tiles.js';
import { boardFrame, CAMERA_YAWS } from '../../src/render/three/framing.js';

const projection = { width: 900, height: 650, yaw: Math.PI * 0.14, pitch: Math.PI * 44 / 180, zoom: 1, frustum: 17 };

test('portrait focus fits five complete tiles inside the HUD-free area at every yaw', () => {
  for (const index of [5, 15, 25, 35]) for (const yaw of CAMERA_YAWS) {
    const frame = boardFrame(index, 390, 844, yaw);
    for (let i = index - 2; i <= index + 2; i++) {
      const p = tileScreen(i, { width: 390, height: 844, yaw, ...frame });
      const margin = 0.5 * 844 / frame.frustum;
      assert.ok(p.x - margin >= 0 && p.x + margin <= 390, `tile ${i} x yaw ${yaw}`);
      assert.ok(p.y - margin >= 90 && p.y + margin <= 644, `tile ${i} y yaw ${yaw}`);
    }
  }
});

test('setPickable adds ink ring and shape marker, then clears them', () => {
  const tiles = buildTiles();
  const names = ['pick-ring-ink', 'pick-ring-paper', 'pick-marker-ink', 'pick-marker-paper'];
  for (const name of names) tiles.group.getObjectByName(name).boundingSphere = { radius: 0 };
  tiles.setPickable([2, 4, 4]);
  for (const name of names) {
    assert.equal(tiles.group.getObjectByName(name).count, 2, name);
    assert.equal(tiles.group.getObjectByName(name).boundingSphere, null, `${name} frustum bounds`);
  }
  tiles.setPickable(null);
  for (const name of names) assert.equal(tiles.group.getObjectByName(name).count, 0, name);
});

test('focus đóng khung một cạnh và thu về toàn bàn không cần WebGL', () => {
  const whole = boardFrame(null, 720, 900);
  const edge = boardFrame(5, 720, 900);
  const mobile = boardFrame(5, 390, 844);
  assert.ok(edge.frustum < whole.frustum);
  assert.ok(mobile.frustum < whole.frustum);
  for (let i = 3; i <= 7; i++) {
    const p = tileScreen(i, { width: 720, height: 900, ...edge });
    assert.ok(p.x >= 0 && p.x <= 720 && p.y >= 0 && p.y <= 900, `ô ${i}`);
  }
  assert.deepEqual(boardFrame(null, 720, 900), whole);
});

test('màu ghế đọc từ view và có một bảng dự phòng', () => {
  assert.deepEqual(PLAYER_COLORS, ['#C93A2B', '#22509E', '#EAB22C', '#44A182']);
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
    const distance = Math.hypot(p.x - lot.x, p.z - lot.z);
    if ([5, 6, 22].includes(i)) assert.ok(distance > 1.14, `lô ${i} tránh mép sông`);
    else assert.equal(distance.toFixed(2), '1.14');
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
  for (const method of ['update', 'tileScreen', 'pick', 'moveToken', 'emote', 'focus', 'setQuality', 'fx', 'dispose']) {
    assert.equal(typeof board[method], 'function', method);
  }
  assert.equal(board.tiles.length, 40);
  assert.equal(board.pick(...Object.values(board.tileScreen(0))), 0);
  board.update({ owner: Array(40).fill(null), houses: Array(40).fill(0), players: [{ pos: 0, color: '#C93A2B' }] });
  board.setQuality('low'); board.focus(6); board.focus(null);
  assert.equal(typeof board.setPickable, 'function');
  board.setPickable([3, 5, 5]);
  board.setPickable(null);
  assert.throws(() => board.setPickable([40]), RangeError);
  assert.equal(typeof board.getStyleReport().drawCalls, 'number');
  board.dispose(); board.dispose();
  assert.equal(detectWebGL(), false);
});
