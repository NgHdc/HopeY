// K7/K9 · nối sa bàn 3D vào game: hàm thuần trong src/ui/board3dHost.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SEAT_COLORS, seatColorOf, viewFor3d, focusFor3d } from '../src/ui/board3dHost.js';
import { createGame } from '../src/core/rules.js';

test('màu ghế khớp assets/3d/palette-vietnam.json seatColors', () => {
  const pal = JSON.parse(fs.readFileSync(new URL('../assets/3d/palette-vietnam.json', import.meta.url), 'utf8'));
  assert.deepEqual(SEAT_COLORS.map(c => c.toUpperCase()), pal.seatColors.map(c => c.toUpperCase()));
  assert.equal(seatColorOf(5), SEAT_COLORS[1]);
});

test('viewFor3d: chủ đất, nhà, người chơi theo ghế; người phá sản ẩn', () => {
  const S = createGame(['A', 'B', 'C'], { map: 'vietnam' });
  S.owner[1] = 2; S.houses[1] = 3; S.players[1].out = true;
  const v = viewFor3d(S);
  assert.equal(v.owner[1], 2);
  assert.equal(v.houses[1], 3);
  assert.equal(v.players.length, 3);
  assert.equal(v.players[1], null);
  assert.deepEqual(v.players[2], { pos: S.players[2].pos, color: SEAT_COLORS[2] });
});

test('viewFor3d: vị trí đang hiển thị (lúc đi) thắng vị trí trong state', () => {
  const S = createGame(['A', 'B'], { map: 'vietnam' });
  S.players[0].pos = 9;
  assert.equal(viewFor3d(S, [4, 0]).players[0].pos, 4);
  assert.equal(viewFor3d(S, null).players[0].pos, 9);
});

test('focusFor3d: điện thoại bám ô, màn rộng chỉ lại gần khi game cần', () => {
  assert.equal(focusFor3d({ narrow: true, turnTile: 7 }), 7);
  assert.equal(focusFor3d({ narrow: true, turnTile: 7, viewTile: 12 }), 12);
  assert.equal(focusFor3d({ narrow: false, turnTile: 7 }), null);
  assert.equal(focusFor3d({ narrow: false, turnTile: 7, zoom: 3 }), 3);
});

test('main.js chỉ nạp three.js qua import() lười', () => {
  const main = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const host = fs.readFileSync(new URL('../src/ui/board3dHost.js', import.meta.url), 'utf8');
  assert.doesNotMatch(main, /from '\.\/render\/board3d\.js'/);
  assert.doesNotMatch(host, /^import .*board3d\.js/m);
  assert.match(host, /import\('\.\.\/render\/board3d\.js'\)/);
});
