import test from 'node:test';
import assert from 'node:assert/strict';
import { createBoard3D, detectWebGL } from '../../src/render/board3d.js';
import { TILE_POSITIONS, LOT_POSITIONS, TILE_SIZE, tilePosition } from '../../src/render/three/layout.js';
import { tileScreen, pickTile } from '../../src/render/three/projection.js';
import { PLAYER_COLORS, seatColor } from '../../src/render/three/seatColors.js';
import { buildTiles } from '../../src/render/three/tiles.js';
import { boardFrame, CAMERA_YAWS } from '../../src/render/three/framing.js';
import { sceneTiles, hiddenPositions, HIDDEN_TILE } from '../../src/render/three/xomla.js';
import { MAPS } from '../../src/core/maps/index.js';
import { buildFog } from '../../src/render/three/fog.js';
import { buildInkHousesLayer } from '../../src/render/three/houses.js';
import { buildInkRiverAndRoadBridge, buildInkTerrain } from '../../src/render/three/terrainInk.js';
import { BOARD_MIN_X, BOARD_MAX_X, BOARD_MIN_Z, BOARD_MAX_Z } from '../../src/render/three/scenicLayout.js';

const projection = { width: 900, height: 650, yaw: Math.PI * 0.14, pitch: Math.PI * 44 / 180, zoom: 1, frustum: 17 };

test('hidden scene data is identical regardless of original tile and negative district', () => {
  const layoutA = Array.from({ length: 40 }, (_, i) => i);
  const layoutB = [...layoutA];
  layoutA[1] = -2;
  layoutB[1] = -8;
  assert.equal(sceneTiles({ layout: layoutA, seen: Array(40).fill(false) }, MAPS.vietnam)[1], HIDDEN_TILE);
  assert.deepEqual(sceneTiles({ layout: layoutA, seen: Array(40).fill(false) }, MAPS.vietnam)[1],
    sceneTiles({ layout: layoutB, seen: Array(40).fill(false) }, MAPS.vietnam)[1]);
  assert.deepEqual(hiddenPositions({ layout: layoutA, seen: Array(40).fill(false) }),
    hiddenPositions({ layout: layoutB, seen: Array(40).fill(false) }));
  assert.deepEqual(HIDDEN_TILE, { type: 'fog' });
});

test('layout changes, festival replacement and reveal follow position', () => {
  const layout = Array.from({ length: 40 }, (_, i) => i);
  [layout[1], layout[3]] = [layout[3], layout[1]];
  const seen = Array(40).fill(true);
  let tiles = sceneTiles({ layout, seen }, MAPS.vietnam);
  assert.equal(tiles[1], MAPS.vietnam.tiles[3]);
  assert.equal(tiles[3], MAPS.vietnam.tiles[1]);
  seen[1] = false;
  tiles = sceneTiles({ layout, seen }, MAPS.vietnam);
  assert.equal(tiles[1], HIDDEN_TILE);
  seen[1] = true;
  tiles = sceneTiles({ layout, seen, fests: { 3: 'market' } }, MAPS.vietnam);
  assert.equal(tiles[1].type, 'fest');
  assert.equal(tiles[1].kind, 'market');
  assert.equal(sceneTiles({}, MAPS.vietnam), MAPS.vietnam.tiles);
});

test('fog parts for about 400 ms and respects reduced motion', () => {
  const fog = buildFog();
  const fill = fog.group.getObjectByName('xomla-cloud-fill');
  fog.update([1, 2]);
  assert.equal(fill.count, 2);
  fog.update([2]);
  fog.tick(0.2);
  assert.equal(fill.count, 2);
  assert.ok(fill.instanceMatrix.array[0] < 1, 'revealed cloud contracts');
  fog.tick(0.21);
  assert.equal(fill.count, 1);
  fog.dispose();
  const previous = globalThis.matchMedia;
  try {
    globalThis.matchMedia = () => ({ matches: true });
    const still = buildFog();
    const stillFill = still.group.getObjectByName('xomla-cloud-fill');
    still.update([1]);
    still.update([]);
    assert.equal(stillFill.count, 0);
    still.dispose();
  } finally { globalThis.matchMedia = previous; }
});

test('each hidden tile has one bounded cloud and total fog area stays within hidden tiles', () => {
  const fog = buildFog();
  const fill = fog.group.getObjectByName('xomla-cloud-fill');
  const outline = fog.group.getObjectByName('xomla-cloud-ink');
  const positions = fill.geometry.getAttribute('position');
  const index = fill.geometry.getIndex();
  const corners = Array.from({ length: positions.count }, (_, i) =>
    [positions.getX(i), positions.getY(i), positions.getZ(i)]);
  for (const count of [10, 20, 36]) {
    const hidden = Array.from({ length: count }, (_, i) => i);
    fog.update(hidden);
    assert.equal(fill.count, count, `one fill cloud per hidden tile (${count})`);
    assert.equal(outline.count, count, `one ink cloud per hidden tile (${count})`);
    let totalArea = 0;
    for (let n = 0; n < count; n++) {
      const matrix = fill.instanceMatrix.array.slice(n * 16, n * 16 + 16);
      const point = ([x, y, z]) => [matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12],
        matrix[2] * x + matrix[6] * y + matrix[10] * z + matrix[14]];
      const vertices = corners.map(point);
      const xs = vertices.map(p => p[0]), zs = vertices.map(p => p[1]);
      const tile = TILE_POSITIONS[hidden[n]];
      const half = TILE_SIZE / 2;
      const margin = TILE_SIZE * 0.05;
      assert.ok(Math.min(...xs) >= tile.x - half - margin && Math.max(...xs) <= tile.x + half + margin &&
        Math.min(...zs) >= tile.z - half - margin && Math.max(...zs) <= tile.z + half + margin,
      `cloud ${n} stays within its tile +5%`);
      assert.ok(Math.min(...xs) <= tile.x - half * 0.95 && Math.max(...xs) >= tile.x + half * 0.95 &&
        Math.min(...zs) <= tile.z - half * 0.95 && Math.max(...zs) >= tile.z + half * 0.95,
      `cloud ${n} covers its tile`);
      for (let j = 0; j < index.count; j += 3) {
        const [a, b, c] = [0, 1, 2].map(k => vertices[index.getX(j + k)]);
        totalArea += Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2;
      }
    }
    assert.ok(totalArea <= count * TILE_SIZE ** 2 + 1e-6, `fog area <= ${count} hidden tile areas`);
  }
  fog.dispose();
});

test('special lot props follow the seen shuffled tile and clear under fog', () => {
  const houses = buildInkHousesLayer();
  const tiles = MAPS.vietnam.tiles.slice();
  const position = 1;
  const special = houses.group.getObjectByName(`ink-shuffled-special-${position}`);
  tiles[position] = { type: 'station' };
  houses.setMapTiles(tiles, true);
  assert.equal(special.children.length, 1);
  tiles[position] = HIDDEN_TILE;
  houses.setMapTiles(tiles, true);
  assert.equal(special.children.length, 0);
  houses.dispose();
});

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

test('overview keeps all 40 tile centres and corners inside both viewports', () => {
  for (const [width, height, focus] of [[390, 844, 15], [1440, 900, null]]) {
    for (const yaw of CAMERA_YAWS) {
      const frame = boardFrame(focus, width, height, yaw);
      const scale = height / frame.frustum;
      for (let i = 0; i < TILE_POSITIONS.length; i++) {
        const tile = TILE_POSITIONS[i];
        for (const dx of [-0.5, 0, 0.5]) for (const dz of [-0.5, 0, 0.5]) {
          const x = tile.x + dx - frame.target.x;
          const y = tile.y - frame.target.y;
          const z = tile.z + dz - frame.target.z;
          const sx = width / 2 + (Math.cos(yaw) * x - Math.sin(yaw) * z) * scale;
          const sy = height / 2 - (-Math.sin(yaw) * Math.sin(Math.PI * 44 / 180) * x
            + Math.cos(Math.PI * 44 / 180) * y - Math.cos(yaw) * Math.sin(Math.PI * 44 / 180) * z) * scale;
          assert.ok(sx >= 12 && sx <= width - 12 && sy >= 12 && sy <= height - 12,
            `${width}x${height}, yaw ${yaw}, tile ${i}, corner ${dx}/${dz}: ${sx}, ${sy}`);
        }
      }
    }
  }
});

test('terrain and water stay within board bounds; water ends before the rim', () => {
  const terrain = buildInkTerrain();
  const river = buildInkRiverAndRoadBridge();
  for (const root of [terrain, river.group]) {
    root.updateMatrixWorld(true);
    root.traverse(mesh => {
      if (!mesh.isMesh) return;
      mesh.geometry.computeBoundingBox();
      const box = mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld);
      assert.ok(box.min.x >= BOARD_MIN_X - 0.001 && box.max.x <= BOARD_MAX_X + 0.001
        && box.min.z >= BOARD_MIN_Z - 0.001 && box.max.z <= BOARD_MAX_Z + 0.001,
      `${root.name}/${mesh.name} exceeds board bounds`);
      if (mesh.name === 'ink-river-surface')
        assert.ok(box.min.z >= BOARD_MIN_Z + 0.12 && box.max.z <= BOARD_MAX_Z - 0.12);
    });
  }
  river.dispose();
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
  assert.deepEqual(mobile, boardFrame(null, 390, 844));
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
