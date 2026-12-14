import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { buildInkCharacters } from '../../src/render/three/characters.js';
import { loadCelGLB } from '../../src/render/three/glbLoader.js';
import { tilePosition } from '../../src/render/three/layout.js';
import { CAMERA_YAWS, CAMERA_PITCH } from '../../src/render/three/framing.js';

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
    for (let j = 0; j < i; j++) {
      const distance = Math.hypot(roots[i].position.x - roots[j].position.x, roots[i].position.z - roots[j].position.z);
      const minGap = 0.46 * roots[i].scale.x;
      assert.ok(distance >= minGap - 0.015, `seats ${i} and ${j} overlap: ${distance}`);
    }
  }
  for (const yaw of CAMERA_YAWS) {
    characters.setYaw(yaw);
    const projected = roots.map(root => ({
      x: Math.cos(yaw) * root.position.x - Math.sin(yaw) * root.position.z,
      y: -Math.sin(yaw) * Math.sin(CAMERA_PITCH) * root.position.x -
        Math.cos(yaw) * Math.sin(CAMERA_PITCH) * root.position.z,
    }));
    for (let i = 0; i < count; i++) for (let j = 0; j < i; j++) {
      const distance = Math.hypot(projected[i].x - projected[j].x, projected[i].y - projected[j].y);
      assert.ok(distance >= 0.39, `seats ${i} and ${j} overlap in view ${yaw}: ${distance}`);
    }
  }
  characters.applyPlayers(colors.map((color, i) => ({ pos: i === count - 1 ? 1 : 0, color })));
  assert.ok(roots[count - 1].scale.x > roots[0].scale.x);
});
