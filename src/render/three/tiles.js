import * as THREE from '../../../vendor/three/three.module.js';
import { TILE_COUNT, TILE_POSITIONS, TILE_SIZE } from './layout.js';
import { createCelMaterial, inkTileColor, PALETTE_INK } from './ink.js';

export function buildTiles(mapTiles = []) {
  let activeTiles = mapTiles;
  const group = new THREE.Group();
  // A square ring, leaving the middle open for terrain, river and landmarks.
  const ring = new THREE.Group();
  for (const [x, z, w, d] of [[0, 5.5, 12, 1.25], [0, -5.5, 12, 1.25], [-5.5, 0, 1.25, 12], [5.5, 0, 1.25, 12]]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, d), createCelMaterial({ color: PALETTE_INK.terrain.road }));
    strip.position.set(x, 0.035, z); strip.receiveShadow = true; ring.add(strip);
  }
  group.add(ring);
  const geom = new THREE.BoxGeometry(TILE_SIZE, 0.13, TILE_SIZE);
  const mat = createCelMaterial({ color: '#FFFFFF' });
  const tiles = new THREE.InstancedMesh(geom, mat, TILE_COUNT);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < TILE_COUNT; i++) {
    const p = TILE_POSITIONS[i];
    dummy.position.set(p.x, p.y, p.z); dummy.updateMatrix(); tiles.setMatrixAt(i, dummy.matrix);
    tiles.setColorAt(i, new THREE.Color(inkTileColor(activeTiles[i] || { type: 'card' })));
  }
  tiles.instanceMatrix.needsUpdate = true;
  tiles.receiveShadow = true; tiles.name = 'tile-stones'; group.add(tiles);
  const ownerRing = new THREE.InstancedMesh(new THREE.BoxGeometry(0.69, 0.025, 0.69), createCelMaterial({ color: '#FFFFFF' }), TILE_COUNT);
  for (let i = 0; i < TILE_COUNT; i++) {
    const p = TILE_POSITIONS[i]; dummy.position.set(p.x, p.y + 0.08, p.z); dummy.updateMatrix(); ownerRing.setMatrixAt(i, dummy.matrix);
    ownerRing.setColorAt(i, new THREE.Color(PALETTE_INK.terrain.stone));
  }
  ownerRing.instanceMatrix.needsUpdate = true; ownerRing.name = 'tile-owner'; group.add(ownerRing);
  // Nét mực chạy quanh mép trên từng phiến, cao hơn tấm chủ để không bị che.
  const edge = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial({ color: PALETTE_INK.ink }), TILE_COUNT * 4);
  for (let i = 0; i < TILE_COUNT; i++) {
    const p = TILE_POSITIONS[i];
    const inset = TILE_SIZE * 0.5 - 0.025;
    for (let side = 0; side < 4; side++) {
      const alongX = side < 2;
      dummy.position.set(p.x + (alongX ? 0 : (side === 2 ? -inset : inset)),
        p.y + 0.105, p.z + (alongX ? (side === 0 ? -inset : inset) : 0));
      dummy.scale.set(alongX ? TILE_SIZE - 0.035 : 0.032, 0.012,
        alongX ? 0.032 : TILE_SIZE - 0.035);
      dummy.updateMatrix(); edge.setMatrixAt(i * 4 + side, dummy.matrix);
    }
  }
  edge.instanceMatrix.needsUpdate = true;
  edge.name = 'tile-ink-outline';
  group.add(edge);
  return { group, pickTargets: [tiles], setMapTiles(nextTiles) {
    activeTiles = nextTiles;
    for (let i = 0; i < TILE_COUNT; i++) tiles.setColorAt(i, new THREE.Color(inkTileColor(activeTiles[i] || { type: 'card' })));
    tiles.instanceColor.needsUpdate = true;
  }, setOwner(i, color) {
    if (i >= 0 && i < TILE_COUNT) { ownerRing.setColorAt(i, new THREE.Color(color || PALETTE_INK.terrain.stone)); ownerRing.instanceColor.needsUpdate = true; }
  }, setHighlight(i) {
    for (let n = 0; n < TILE_COUNT; n++) tiles.setColorAt(n, new THREE.Color(n === i ? PALETTE_INK.accent2 : inkTileColor(activeTiles[n] || { type: 'card' })));
    tiles.instanceColor.needsUpdate = true;
  } };
}
