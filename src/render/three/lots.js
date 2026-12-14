import * as THREE from '../../../vendor/three/three.module.js';
import { LOT_POSITIONS, LOT_SIZE, TILE_COUNT } from './layout.js';
import { createCelMaterial, PALETTE_INK } from './ink.js';

export function buildLots(mapTiles = []) {
  let activeTiles = mapTiles;
  const group = new THREE.Group();
  const geom = new THREE.BoxGeometry(LOT_SIZE.w, 0.12, LOT_SIZE.d);
  const pads = new THREE.InstancedMesh(geom, createCelMaterial({ color: '#FFFFFF' }), TILE_COUNT);
  const houses = new THREE.InstancedMesh(new THREE.BoxGeometry(0.33, 0.57, 0.34), createCelMaterial({ color: PALETTE_INK.arch.wallCream }), TILE_COUNT * 4);
  houses.count = 0;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < TILE_COUNT; i++) {
    const p = LOT_POSITIONS[i]; dummy.position.set(p.x, p.y, p.z);
    dummy.scale.set(i === 22 ? 0.72 : 1, 1, i === 5 || i === 6 ? 0.82 : 1);
    dummy.updateMatrix(); pads.setMatrixAt(i, dummy.matrix);
    pads.setColorAt(i, new THREE.Color(activeTiles[i]?.type === 'prop' ? PALETTE_INK.terrain.lotGrass : PALETTE_INK.terrain.stoneRim));
  }
  pads.instanceMatrix.needsUpdate = true; pads.receiveShadow = true; pads.name = 'lot-pads'; group.add(pads, houses);
  function update(view) {
    let n = 0;
    for (let i = 0; i < TILE_COUNT; i++) {
      const seat = view?.owner?.[i];
      const color = seat != null ? view?.players?.[seat]?.color : null;
      pads.setColorAt(i, new THREE.Color(color || (activeTiles[i]?.type === 'prop' ? PALETTE_INK.terrain.lotGrass : PALETTE_INK.terrain.stoneRim)));
      const level = Math.max(0, Math.min(4, Number(view?.houses?.[i]) || 0));
      if (activeTiles[i]?.type !== 'prop') continue;
      const p = LOT_POSITIONS[i];
      for (let j = 0; j < level; j++) {
        dummy.position.set(p.x + ((j % 2) - 0.5) * 0.38, 0.39, p.z + (Math.floor(j / 2) - 0.5) * 0.36);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix(); houses.setMatrixAt(n++, dummy.matrix);
      }
    }
    pads.instanceColor.needsUpdate = true; houses.count = n; houses.instanceMatrix.needsUpdate = true;
  }
  return { group, pickTargets: [pads], setMapTiles(nextTiles) { activeTiles = nextTiles; }, update };
}
