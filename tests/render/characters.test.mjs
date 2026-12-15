import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { buildInkCharacters } from '../../src/render/three/characters.js';
import { loadCelGLB } from '../../src/render/three/glbLoader.js';
import { tilePosition } from '../../src/render/three/layout.js';
import { CAMERA_YAWS } from '../../src/render/three/framing.js';

const avatar = id => ({ id, glb: new URL(`../../assets/avatars/lab/${id}-rigged.glb`, import.meta.url).href });

function serveLocalGlbs(t) {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async url => {
    if (!url.startsWith('file:')) return originalFetch(url);
    const bytes = await readFile(fileURLToPath(url));
    return { ok: true, arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) };
  };
  t.after(() => { globalThis.fetch = originalFetch; });
}

test('custom roster keeps seat order and defaults missing positions to tile 0', async t => {
  serveLocalGlbs(t);
  const characters = buildInkCharacters([avatar('ao-dai'), avatar('non-la')]);
  t.after(() => characters.dispose());
  const models = await characters.ready;
  assert.deepEqual(characters.group.children.map(root => root.name), ['player-0-ao-dai', 'player-1-non-la']);
  assert.equal(models.length, 2);
  const start = tilePosition(0);
  for (const root of characters.group.children) {
    assert.ok(Math.hypot(root.position.x - start.x, root.position.z - start.z) < 0.25);
  }
  const unadjusted = await loadCelGLB(avatar('non-la').glb);
  assert.ok(models[1].meshes.some((mesh, i) => {
    const actual = mesh.geometry.attributes.position.array;
    const original = unadjusted.meshes[i].geometry.attributes.position.array;
    return actual.some((value, j) => value !== original[j]);
  }), 'non-la keeps its hat adjustment when assigned seat 1');
  assert.equal(characters.group.children[0].position.y, characters.group.children[1].position.y);
  assert.notEqual(characters.group.children[0].position.x, characters.group.children[1].position.x);
  characters.applyPlayers([{ pos: 4 }, { pos: 6 }]);
  assert.equal(characters.group.children.length, 2);
  let finished = false;
  characters.moveToken(1, [7], () => { finished = true; });
  characters.tick(0.35);
  assert.equal(finished, true);
});

test('three seats may repeat an avatar without sharing skeletons or scene state', async t => {
  serveLocalGlbs(t);
  const characters = buildInkCharacters([avatar('non-la'), avatar('ao-dai'), avatar('non-la')]);
  t.after(() => characters.dispose());
  const models = await characters.ready;
  assert.deepEqual(characters.group.children.map(root => root.name),
    ['player-0-non-la', 'player-1-ao-dai', 'player-2-non-la']);
  assert.notStrictEqual(models[0].scene, models[2].scene);
  assert.notStrictEqual(models[0].skeletons[0], models[2].skeletons[0]);
  assert.notStrictEqual(models[0].skeletons[0].bones[0], models[2].skeletons[0].bones[0]);
  assert.notStrictEqual(models[0].meshes[0].geometry, models[2].meshes[0].geometry);
  assert.equal(characters.group.children.length, 3);
});

for (const count of [5, 6]) test(`${count} seats retain colors and avoid shared-tile overlap`, async t => {
  serveLocalGlbs(t);
  const roster = Array.from({ length: count }, (_, i) => avatar(['non-la', 'ao-dai', 'xich-lo', 'co-hoa', 'chu-do', 'ngu-dan'][i]));
  const characters = buildInkCharacters(roster);
  t.after(() => characters.dispose());
  await characters.ready;
  const colors = ['#C93A2B', '#22509E', '#EAB22C', '#44A182', '#A87AE8', '#702848'];
  characters.applyPlayers(colors.map(color => ({ pos: 0, color })));
  const roots = characters.group.children;
  assert.equal(roots.length, count);
  for (let i = 0; i < count; i++) {
    const ringColor = new (await import('../../vendor/three/three.module.js')).Color();
    characters.rings.children[1].getColorAt(i, ringColor);
    assert.equal(ringColor.getHexString(), colors[i].slice(1).toLowerCase());
  }
  assert.equal(characters.badges.children.length, 0, 'no count sprite obscures figures');
  for (const yaw of CAMERA_YAWS) characters.setYaw(yaw);
  characters.applyPlayers(colors.map((color, i) => ({ pos: i === count - 1 ? 1 : 0, color })));
  assert.equal(roots[count - 1].scale.x, 1);
  assert.equal(roots[0].scale.x, count === 5 ? 1 : 0.75);
});

for (const count of [2, 3, 4, 5, 6]) test(`${count} figures fit tile 0 without footprint overlap`, t => {
  const roster = Array.from({ length: count }, (_, i) => avatar(['non-la', 'ao-dai', 'xich-lo', 'co-hoa', 'chu-do', 'ngu-dan'][i]));
  const characters = buildInkCharacters(roster);
  t.after(() => characters.dispose());
  characters.applyPlayers(roster.map(() => ({ pos: 0 })));
  const center = tilePosition(0);
  const roots = characters.group.children;
  for (let i = 0; i < count; i++) {
    const a = roots[i];
    // 0.18 is the conservative plan-view body radius; the ring is decorative.
    const radius = 0.18 * a.scale.x;
    assert.ok(Math.abs(a.position.x - center.x) + radius <= 0.41 + 1e-6,
      `seat ${i} leaves tile in x (${count} players)`);
    assert.ok(Math.abs(a.position.z - center.z) + radius <= 0.41 + 1e-6,
      `seat ${i} leaves tile in z (${count} players)`);
    for (let j = 0; j < i; j++) {
      const b = roots[j];
      const distance = Math.hypot(a.position.x - b.position.x, a.position.z - b.position.z);
      assert.ok(distance >= 0.9 * (radius + 0.18 * b.scale.x),
        `seats ${i} and ${j} overlap by >10% (${count} players)`);
    }
  }
});
