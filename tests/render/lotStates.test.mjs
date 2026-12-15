import test from 'node:test';
import assert from 'node:assert/strict';
import { lotState, validLotManifest } from '../../src/render/three/lotStates.js';
import { buildLotManifestLayer } from '../../src/render/three/lotsManifest.js';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { stat } from 'node:fs/promises';

test('A24 state follows ownership, mortgage and levels 1 through 5', () => {
  const view = { owner: { 1: 5 }, mort: {}, houses: {} };
  assert.equal(lotState(view, 1), 'owned');
  for (let level = 1; level <= 5; level++) {
    view.houses[1] = level;
    assert.equal(lotState(view, 1), level === 5 ? 'hotel' : `house-${level}`);
  }
  view.mort[1] = true;
  assert.equal(lotState(view, 1), 'mortgaged');
  delete view.owner[1];
  assert.equal(lotState(view, 1), 'empty');
});

test('A24 manifest requires every visual state', () => {
  const ids = ['empty', 'owned', 'mortgaged', 'house-1', 'house-2', 'house-3', 'house-4', 'hotel'];
  const manifest = { map: 'vietnam', states: ids.map(id => ({ id, file: `${id}.glb` })) };
  assert.equal(validLotManifest(manifest), true);
  assert.equal(validLotManifest({ ...manifest, states: manifest.states.slice(1) }), false);
});

test('Vietnam board default enables the real A24 manifest and its files exist', async () => {
  const boardSource = await readFile(new URL('../../src/render/board3d.js', import.meta.url), 'utf8');
  assert.match(boardSource, /options\.lotManifest !== false/);
  assert.match(boardSource, /buildLotManifestLayer\(options\.lotManifest \?\? true/);
  const manifest = JSON.parse(await readFile(new URL('../../assets/3d/lots-vietnam.json', import.meta.url), 'utf8'));
  assert.equal(validLotManifest(manifest), true);
  for (const path of [manifest.paletteTexture, ...manifest.states.map(state => state.file)]) {
    assert.ok((await stat(new URL(`../../${path}`, import.meta.url))).size > 0, `${path} missing`);
  }
});

test('missing A24 files leave the legacy lots available', async t => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: false });
  t.after(() => { globalThis.fetch = originalFetch; });
  const layer = buildLotManifestLayer('missing.json', [{ type: 'prop' }]);
  t.after(() => layer.dispose());
  assert.equal(await layer.ready, false);
  layer.update({ owner: { 0: 5 }, players: [] });
  assert.equal(layer.group.visible, false);
});

test('optional A24 layer loads states and follows seat 5 ownership', async t => {
  const originalFetch = globalThis.fetch;
  const ids = ['empty', 'owned', 'mortgaged', 'house-1', 'house-2', 'house-3', 'house-4', 'hotel'];
  const manifest = { map: 'vietnam', states: ids.map(id => ({ id, file: 'assets/avatars/lab/ao-dai-rigged.glb' })) };
  globalThis.fetch = async url => {
    if (String(url).endsWith('test-lots.json')) return { ok: true, json: async () => manifest };
    const bytes = await readFile(fileURLToPath(url));
    return { ok: true, arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) };
  };
  t.after(() => { globalThis.fetch = originalFetch; });
  const layer = buildLotManifestLayer('test-lots.json', [{ type: 'prop' }]);
  t.after(() => layer.dispose());
  assert.equal(await layer.ready, true);
  const view = { owner: { 0: 5 }, mort: {}, houses: {}, players: Array.from({ length: 6 }, (_, seat) => ({ color: seat === 5 ? '#702848' : '#C93A2B' })) };
  layer.update(view);
  assert.equal(layer.group.children[0].userData.lotState, 'owned');
  view.houses[0] = 5;
  layer.update(view);
  assert.equal(layer.group.children[0].userData.lotState, 'hotel');
  view.mort[0] = true;
  layer.update(view);
  assert.equal(layer.group.children[0].userData.lotState, 'mortgaged');
});
