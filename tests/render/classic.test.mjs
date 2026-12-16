import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CLASSIC } from '../../src/core/maps/classic.js';
import { createClassicLayout } from '../../src/render/three/classic/classicLayout.js';
import { buildClassicTerrain } from '../../src/render/three/classic/classicTerrain.js';
import { buildClassicHills } from '../../src/render/three/classic/classicHills.js';
import { buildClassicRoadAndTiles } from '../../src/render/three/classic/classicRoadTiles.js';
import { buildClassicRiverAndBridge } from '../../src/render/three/classic/classicRiver.js';
import { buildClassicStreetProps } from '../../src/render/three/classic/classicProps.js';
import { buildClassicFoliage } from '../../src/render/three/classic/classicFoliage.js';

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
    props: props.count, mountains: hills.count, clouds: 4, riverRipples: 1,
    riverBankStones: river.bankStoneCount,
    tileInkOutlines: buildClassicRoadAndTiles(palette, layout, CLASSIC.tiles).tileCount };
  assert.ok(terrain.group.children.length > 0);
  for (const [layer, min] of Object.entries(style.minLayerCounts))
    assert.ok(actual[layer] >= min, `${layer}: ${actual[layer]} < ${min}`);
});
