import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../../vendor/three/three.module.js';
import { CLASSIC } from '../../src/core/maps/classic.js';
import { createClassicLayout } from '../../src/render/three/classic/classicLayout.js';
import { buildClassicTerrain } from '../../src/render/three/classic/classicTerrain.js';
import { buildClassicHills } from '../../src/render/three/classic/classicHills.js';
import { buildClassicRoadAndTiles } from '../../src/render/three/classic/classicRoadTiles.js';
import { buildClassicRiverAndBridge } from '../../src/render/three/classic/classicRiver.js';
import { buildClassicStreetProps } from '../../src/render/three/classic/classicProps.js';
import { buildClassicFoliage } from '../../src/render/three/classic/classicFoliage.js';
import { buildClassicSky } from '../../src/render/three/classic/classicSky.js';
import { countClassicFloating, classicSceneMetrics } from '../../src/render/three/classic/classicMetrics.js';
import { evaluateStyle } from '../../tools/art/style_check_core.mjs';

const palette = JSON.parse(readFileSync(new URL('../../assets/3d/palette-classic.json', import.meta.url)));
const style = JSON.parse(readFileSync(new URL('../../assets/3d/style-classic.json', import.meta.url)));

test('classic official builders preserve the 40-tile CLASSIC order', () => {
  const layout = createClassicLayout();
  const expected = ['Nhà', 'Ngõ Vôi', 'Hàng xóm', 'Ngõ Giếng', 'Phí Chợ', 'Ga Bắc', 'Bến Đò',
    'Câu hỏi', 'Bến Lưới', 'Bến Trăng', 'Trạm Nghỉ', 'Chợ Sớm', 'Trạm Điện', 'Chợ Hoa',
    'Chợ Đêm', 'Ga Đông', 'Lò Gốm', 'Hàng xóm', 'Xưởng Mộc', 'Phố Rèn', 'Công Viên',
    'Đình Làng', 'Câu hỏi', 'Phố Đèn Lồng', 'Cửa Ô', 'Ga Nam', 'Đồi Chè', 'Đồi Gió',
    'Giếng Nước', 'Đồi Nắng', 'Lạc Đường', 'Vườn Ươm', 'Vườn Sen', 'Hàng xóm',
    'Vườn Mây', 'Ga Tây', 'Câu hỏi', 'Cảng Cá', 'Phí Cảng', 'Hải Đăng'];
  assert.deepEqual(CLASSIC.tiles.map(t => t.name), expected);
  assert.equal(layout.TILE_POSITIONS.length, 40);
  assert.equal(buildClassicRoadAndTiles(palette, layout, CLASSIC.tiles).tileCount, 40);
  assert.equal(style.maxTriangles, 60000);
  assert.equal(style.maxDrawCalls, 150);
});

test('classic layers meet the A23c density floor', () => {
  const layout = createClassicLayout();
  const terrain = buildClassicTerrain(palette, layout);
  const hills = buildClassicHills(palette, layout);
  const river = buildClassicRiverAndBridge(palette, layout);
  const props = buildClassicStreetProps(palette, layout);
  const foliage = buildClassicFoliage(palette, layout);
  const actual = { trees: foliage.treeCount, rocks: foliage.rockCount, bushes: foliage.bushCount,
    props: props.count, mountains: hills.count, clouds: buildClassicSky(palette).cloudCount, riverRipples: river.rippleCount,
    riverBankStones: river.bankStoneCount,
    tileInkOutlines: buildClassicRoadAndTiles(palette, layout, CLASSIC.tiles).tileCount };
  assert.ok(terrain.group.children.length > 0);
  for (const [layer, min] of Object.entries(style.minLayerCounts))
    assert.ok(actual[layer] >= min, `${layer}: ${actual[layer]} < ${min}`);
});

test('classic floating metric rejects a lifted tree instance', () => {
  const layout = createClassicLayout();
  const foliage = buildClassicFoliage(palette, layout);
  const checked = count => evaluateStyle({ budgets: { drawCalls: 150, trisHouse: 1500, trisLandmark: 5000, trisCharacter: 3000 }, maxHueShift: 25, maxFloatingObjects: 0 }, {},
    [{ url: 'broken-classic', report: { drawCalls: 1, objects: [], floatingObjects: count }, consoleErrors: [] }]);
  assert.equal(countClassicFloating(foliage, layout).count, 0);
  assert.equal(checked(countClassicFloating(foliage, layout).count).pass, true);
  const trunks = foliage.group.getObjectByName('classic-tree-trunks');
  const matrix = new THREE.Matrix4();
  trunks.getMatrixAt(0, matrix);
  matrix.setPosition(new THREE.Vector3().setFromMatrixPosition(matrix).add(new THREE.Vector3(0, 1, 0)));
  trunks.setMatrixAt(0, matrix);
  assert.ok(countClassicFloating(foliage, layout).count > 0);
  assert.equal(checked(countClassicFloating(foliage, layout).count).pass, false);
});

test('classic in-view counts follow camera frustum', () => {
  const layout = createClassicLayout();
  const foliage = buildClassicFoliage(palette, layout);
  const camera = new THREE.OrthographicCamera(-8, 8, 8, -8, 1, 30);
  camera.position.set(0, 15, 0);
  camera.lookAt(0, 0, 0);
  const wide = classicSceneMetrics({ layout, camera, foliage }).layerCountsInView.trees;
  camera.left = -1; camera.right = 1; camera.top = 1; camera.bottom = -1;
  camera.updateProjectionMatrix();
  const narrow = classicSceneMetrics({ layout, camera, foliage }).layerCountsInView.trees;
  assert.equal(wide, foliage.treeCount);
  assert.ok(narrow < wide, `${narrow} must be less than ${wide}`);
});

test('classic floating metric catches a lifted merged prop group', () => {
  const layout = createClassicLayout();
  const props = buildClassicStreetProps(palette, layout);
  assert.equal(countClassicFloating(null, layout, props).count, 0);
  props.group.position.y += 1;
  assert.equal(countClassicFloating(null, layout, props).count, props.count);
});
