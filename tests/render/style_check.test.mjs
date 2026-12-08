import test from 'node:test';
import assert from 'node:assert/strict';
import { hsl, hueDistance, evaluateStyle, HUE_GREY_THRESHOLD } from '../../tools/art/style_check_core.mjs';

const style = { maxSaturation: .9, maxHueShift: 25, budgets: { drawCalls: 300, trisHouse: 1500, trisLandmark: 5000, trisCharacter: 3000 } };
const page = (colors, overrides = {}) => ({ url: 'lab', report: { drawCalls: 262, objects: [{ id: 'stone', kind: 'landmark', tris: 1400, colors }], ...overrides }, consoleErrors: [] });
const result = (pages, palette = { stone: '#EFEAE0' }) => evaluateStyle(style, palette, pages);

test('HSL saturation và khoảng hue vòng tròn', () => {
  assert.equal(hsl('#777777').saturation, 0);
  assert.equal(hsl('#f00').saturation, 1);
  assert.ok(hueDistance('#FF002B', '#FF2B00') < 21);
  assert.ok(HUE_GREY_THRESHOLD > hsl('#787879').saturation);
});

test('S4: đá màu be bị ánh xạ thành xanh phải trượt hue', () => {
  const r = result([page([{ hex: '#567A9A', sourceHex: '#B8AE9A' }])]);
  assert.equal(r.pass, false);
  assert.equal(r.checks.find(c => c.name === 'hueShift').pass, false);
});

test('bỏ hue gần xám, vẫn kiểm saturation và palette', () => {
  assert.equal(result([page([{ hex: '#777879', sourceHex: '#B8AE9A' }])]).pass, true);
  assert.equal(result([page([])], { bad: '#FF0000' }).checks.find(c => c.name === 'paletteSaturation').pass, false);
  assert.equal(result([page([{ hex: '#FF0000', sourceHex: null }])]).checks.find(c => c.name === 'saturation').pass, false);
});

test('kiểm draw calls, tam giác, console và hợp đồng', () => {
  const r = result([{ ...page([] , { drawCalls: 301, objects: [{ id: 'h', kind: 'house', tris: 1501, colors: [] }] }), consoleErrors: ['boom'] }]);
  for (const name of ['drawCalls', 'trisHouse', 'consoleErrors']) assert.equal(r.checks.find(c => c.name === name).pass, false);
  assert.equal(result([{ url: 'bad', report: null, consoleErrors: [] }]).checks.find(c => c.name === 'contract').pass, false);
});
