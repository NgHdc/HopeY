import test from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { hsl, hueDistance, oklch, oklabDeltaE, resolvePalettePath, evaluateStyle, HUE_GREY_THRESHOLD } from '../../tools/art/style_check_core.mjs';
import { overlapsTileRoad, countTileOverlaps, countPowerLineConflicts } from '../../src/render/three/footprints.js';
import { riverCenterX } from '../../src/render/three/scenicLayout.js';

const style = { maxChroma: .2, maxLightness: .9, maxHueShift: 25, budgets: { drawCalls: 300, trisHouse: 1500, trisLandmark: 5000, trisCharacter: 3000 } };
const page = (colors, overrides = {}) => ({ url: 'lab', report: { drawCalls: 262, objects: [{ id: 'stone', kind: 'landmark', tris: 1400, colors }], ...overrides }, consoleErrors: [] });
const result = (pages, palette = { stone: '#EFEAE0' }, rules = style) => evaluateStyle(rules, palette, pages);
const check = (r, name) => r.checks.find(c => c.name === name);

test('style checker rejects clipped tile projections and terrain outside board bounds', () => {
  const good = page([], { boardTiles: 40, overviewOutside: 0, terrainOutside: 0 });
  assert.equal(check(result([good]), 'overviewOutside').pass, true);
  assert.equal(check(result([good]), 'terrainOutside').pass, true);
  assert.equal(check(result([page([], { boardTiles: 40, overviewOutside: 1, terrainOutside: 1 })]), 'overviewOutside').pass, false);
  assert.equal(check(result([page([], { boardTiles: 40, overviewOutside: 1, terrainOutside: 1 })]), 'terrainOutside').pass, false);
  assert.equal(check(result([page([], { boardTiles: 40 })]), 'overviewOutside').pass, false);
});

test('OKLCH đo trắng và màu kem ít đậm, đỏ rực đậm', () => {
  assert.ok(oklch('#FFFFFF').chroma < 0.00001);
  assert.ok(Math.abs(oklch('#FFFFFF').lightness - 1) < 0.00001);
  assert.equal(hsl('#FFF6DC').saturation, 1);
  assert.ok(oklch('#FFF6DC').chroma < .05);
  assert.ok(oklch('#FF0000').chroma > .2);
});

test('hue vòng tròn và bỏ hue gần xám vẫn giữ nguyên', () => {
  assert.ok(hueDistance('#FF002B', '#FF2B00') < 21);
  assert.ok(HUE_GREY_THRESHOLD > hsl('#787879').saturation);
  assert.equal(result([page([{ hex: '#777879', sourceHex: '#B8AE9A' }])]).pass, true);
  assert.equal(check(result([page([{ hex: '#567A9A', sourceHex: '#B8AE9A' }])]), 'hueShift').pass, false);
});

test('chroma kiểm màu vật và chỉ màu palette xuất hiện trong sourceHex', () => {
  assert.equal(check(result([page([{ hex: '#FF0000' }])]), 'chroma').pass, false);
  assert.equal(check(result([page([])], { bg: '#FF0000' }), 'paletteChroma').pass, true);
  assert.equal(check(result([page([{ hex: '#EFEAE0', sourceHex: '#FF0000' }])], { bg: '#FF0000' }), 'paletteChroma').pass, false);
});

test('accentIds chỉ miễn trần sáng cho đúng id', () => {
  const bright = page([{ hex: '#FFFFFF' }]);
  assert.equal(check(result([bright]), 'lightness').pass, false);
  assert.equal(check(result([bright], {}, { ...style, accentIds: ['stone'] }), 'lightness').pass, true);
  assert.equal(check(result([bright], {}, { ...style, accentIds: ['other'] }), 'lightness').pass, false);
});

test('seatColors rejects close blues and accepts four separated seats', () => {
  const close = ['#C93A2B', '#2874C4', '#2C3578', '#52A842'];
  const separated = ['#C93A2B', '#467FA6', '#D9A434', '#3E7F64'];
  const rules = { ...style, seatColors: close, minSeatAbDist: .10, minAccentDeltaE: .10 };
  const bad = result([page([])], {}, rules);
  assert.equal(check(bad, 'seatAbDist').pass, false);
  assert.equal(bad.pass, false);
  const good = result([page([])], {}, { ...rules, seatColors: separated });
  assert.equal(check(good, 'seatAbDist').pass, true);
  assert.equal(check(good, 'seatDeltaE').pass, true);
  assert.equal(good.pass, true);
  assert.equal(result([page([])], { inkStyle: { seatColors: separated } }, { ...rules, seatColors: 'inkStyle.seatColors' }).pass, true);
  assert.equal(check(result([page([])], {}, { ...rules, seatColors: ['#111111'] }), 'contract').pass, false);
});

test('close character accents only warn', () => {
  const rules = { ...style, minAccentDeltaE: .10, accentIds: ['player-0-a', 'player-1-b'] };
  const palette = { inkStyle: { characterAccents: { a: '#C93A2B', b: '#C33A2B' } } };
  const r = result([page([])], palette, rules);
  assert.equal(r.pass, true);
  assert.ok(r.warnings.some(w => w.startsWith('accentDeltaE:')));
});
test('paletteFile tương đối theo thư mục style, đường dẫn tuyệt đối giữ nguyên', () => {
  const path = resolve('assets/3d/style-vietnam.json');
  assert.equal(resolvePalettePath(path, 'palette-vietnam.json'), resolve('assets/3d/palette-vietnam.json'));
  assert.equal(resolvePalettePath(path, path), path);
});

test('maxSaturation cũ được bỏ qua khi chưa có maxChroma', () => {
  const old = { ...style, maxSaturation: .1, maxChroma: undefined, maxLightness: undefined };
  const r = result([page([{ hex: '#FF0000' }])], {}, old);
  assert.equal(r.pass, true);
  assert.equal(check(r, 'chroma'), undefined);
});

test('kiểm draw calls, tam giác, console và hợp đồng', () => {
  const r = result([{ ...page([] , { drawCalls: 301, objects: [{ id: 'h', kind: 'house', tris: 1501, colors: [] }] }), consoleErrors: ['boom'] }]);
  for (const name of ['drawCalls', 'trisHouse', 'consoleErrors']) assert.equal(check(r, name).pass, false);
  assert.equal(check(result([{ url: 'bad', report: null, consoleErrors: [] }]), 'contract').pass, false);
});

test('requiredLayers bắt lớp thiếu và lớp không hiện trong báo cáo', () => {
  const rules = { ...style, requiredLayers: ['sky', 'clouds', 'trees', 'props', 'river-ripples', 'river-banks'] };
  const good = page([], { layers: rules.requiredLayers });
  assert.equal(check(result([good], {}, rules), 'layers').pass, true);
  assert.equal(check(result([page([], { layers: ['sky', 'clouds'] })], {}, rules), 'layers').pass, false);
  assert.equal(check(result([page([])], {}, rules), 'contract').pass, false);
});

test('maxFloatingObjects rejects a prop above ground', () => {
  const rules = { ...style, maxFloatingObjects: 0 };
  assert.equal(result([page([], { floatingObjects: 0 })], {}, rules).pass, true);
  assert.equal(check(result([page([], { floatingObjects: 1 })], {}, rules), 'floatingObjects').pass, false);
  assert.equal(check(result([page([])], {}, rules), 'floatingObjects').pass, false);
});

test('tileOverlaps catches scenery footprint crossing a tile or road', () => {
  assert.equal(overlapsTileRoad(5.5, 1.2, 0.1), true);
  assert.equal(overlapsTileRoad(4.4, 1.2, 0.1), false);
  assert.equal(countTileOverlaps([[4.4, 1.2, 0.1], [5.5, 1.2, 0.1]]), 1);
  assert.equal(check(result([page([], { layers: ['terrain'], tileOverlaps: 0 })]), 'tileOverlaps').pass, true);
  assert.equal(check(result([page([], { layers: ['terrain'], tileOverlaps: 1 })]), 'tileOverlaps').pass, false);
  assert.equal(check(result([page([], { layers: ['terrain'] })]), 'tileOverlaps').pass, false);
});

test('power lines measure poles in water and plan crossings over road, river and buildings', () => {
  const conflicts = countPowerLineConflicts(
    [{ x: riverCenterX(3.15), z: 3.15 }],
    [[{ x: -6, z: 2.4 }, { x: 1, z: 2.4 }]],
    [[-4, 2.4, 0.3]]);
  assert.ok(conflicts.polesInRiver > 0);
  assert.ok(conflicts.wiresAcrossTiles > 0);
  assert.ok(conflicts.wiresAcrossRiver > 0);
  assert.ok(conflicts.wiresAcrossBuildings > 0);
  const branch = countPowerLineConflicts([{ x: -1.95, z: 2.41 }], [], [],
    [{ points: [[-3.4, 2.05], [-1.3, 2.35]], halfWidth: 0.44 }]);
  assert.equal(branch.polesInRiver, 1);
  assert.equal(check(result([page([], { layers: ['terrain'], powerLineConflicts: conflicts })]), 'powerLineConflicts').pass, false);
  assert.equal(check(result([page([], { layers: ['terrain'] })]), 'powerLineConflicts').pass, false);
  const clear = countPowerLineConflicts([{ x: 3, z: 2.4 }], [], []);
  assert.deepEqual(clear, { polesInRiver: 0, wiresAcrossTiles: 0, wiresAcrossRiver: 0, wiresAcrossBuildings: 0 });
  assert.equal(check(result([page([], { layers: ['terrain'], powerLineConflicts: clear })]), 'powerLineConflicts').pass, true);
  const absent = check(result([page([], { layers: ['terrain'], powerLineConflicts: null })]), 'powerLineConflicts');
  assert.equal(absent.pass, true);
  assert.equal(absent.worst, null);
  assert.equal(absent.notApplicable, 1);
});

test('minLayerCounts bắt cảnh thưa dù lớp vẫn hiện', () => {
  const rules = { ...style, minLayerCounts: { trees: 12, rocks: 8, clouds: 4 } };
  const counts = { trees: 12, rocks: 8, clouds: 4 };
  assert.equal(result([page([], { layerCounts: counts })], {}, rules).pass, true);
  const sparse = result([page([], { layers: ['trees', 'rocks', 'clouds'],
    layerCounts: { ...counts, rocks: 7 } })], {}, rules);
  assert.equal(check(sparse, 'layerCount.rocks').pass, false);
  assert.equal(check(result([page([])], {}, rules), 'contract').pass, false);
});

test('maxShadingSteps chặn vật liệu nhiều hơn hai bậc bóng', () => {
  const rules = { ...style, maxShadingSteps: 2 };
  assert.equal(check(result([page([], { shadingSteps: [{ material: 'MeshToonMaterial', steps: 2 }] })], {}, rules), 'shadingSteps').pass, true);
  assert.equal(check(result([page([], { shadingSteps: [{ material: 'MeshStandardMaterial', steps: 3 }] })], {}, rules), 'shadingSteps').pass, false);
  assert.equal(check(result([page([])], {}, rules), 'contract').pass, false);
});
