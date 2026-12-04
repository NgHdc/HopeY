import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadObjects, objectHtml, fogHtml } from '../../src/render/objects.js';

const manifest = JSON.parse(await readFile(new URL('../../assets/stacks/manifest.json', import.meta.url)));
await loadObjects('vietnam', { manifest });

test('ô không có khối trả chuỗi rỗng', () => assert.equal(objectHtml({ tile: 0 }), ''));
test('góc quay chọn đúng khung baked', () => {
  assert.match(objectHtml({ tile: 13, angle: 90 }), /data-frame="4"/);
  assert.match(objectHtml({ tile: 13, angle: 180 }), /data-frame="8"/);
});
test('năm nhà là khách sạn', () => assert.match(objectHtml({ tile: 13, houses: 5, owner: 0 }), /data-asset="hotel"/));
test('ga và tiện ích có khối riêng', () => {
  assert.match(objectHtml({ tile: 5 }), /data-asset="station"/);
  assert.match(objectHtml({ tile: 28 }), /data-asset="util-water"/);
});
test('sương không để lộ tên, giá hoặc quận của ô', () => {
  const html = fogHtml({ tile: 13, name: 'Tên bí mật', price: 450, district: 'Quận kín' });
  assert.match(html, /fog-tile-v/);
  assert.doesNotMatch(html, /Tên bí mật|450|Quận kín/);
  assert.match(fogHtml(13, { clearing: true }), /fog-clear/);
  assert.equal(fogHtml(40), '');
});
