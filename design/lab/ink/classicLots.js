// Builder thuần cho 40 lô đất + rào gỗ thấp Phố Giấy (không DOM, không globals).
import * as THREE from '../../../vendor/three/three.module.js';
import { createCelMaterial } from '../../../src/render/three/ink.js';

export function buildClassicLotPads(palette, layout, tiles, ownedSet = new Set([1, 3, 6, 9, 13, 16, 23, 29, 32, 39])) {
  const P = palette.inkStyle;
  const celOpts = {
    litTint: new THREE.Color(P.light),
    shadowTint: new THREE.Color(P.shadow),
    deepTint: new THREE.Color(P.deepShadow),
  };
  const cel = (opts = {}) => createCelMaterial({ ...celOpts, ...opts });

  const group = new THREE.Group();
  group.name = 'classic-lots';

  const { LOT_POSITIONS, LOT_SIZE, TILE_COUNT } = layout;
  const padH = 0.055;
  const unitBox = new THREE.BoxGeometry(1, 1, 1);

  const padMat = cel({ color: '#EAE5D8', threshold: 0.10 });
  const rimMat = cel({ color: P.terrain.lotBorder, threshold: 0.14 });
  const woodMat = cel({ color: P.architecture.wood, threshold: 0.14 });
  const stripMat = cel({ color: '#EAE3D4', threshold: 0.10 });

  const cGrass = new THREE.Color(P.terrain.lotGrass);
  const cGrassWarm = new THREE.Color(P.terrain.grassLight);
  const cCourtyard = new THREE.Color(P.terrain.sand);
  const cOwned = new THREE.Color(P.terrain.lotOwned);

  const padInst = new THREE.InstancedMesh(unitBox, padMat, TILE_COUNT);
  padInst.receiveShadow = true;
  padInst.castShadow = false;
  const rimInst = new THREE.InstancedMesh(unitBox, rimMat, TILE_COUNT);
  rimInst.castShadow = false;
  const stripInst = new THREE.InstancedMesh(unitBox, stripMat, TILE_COUNT);
  stripInst.castShadow = false;

  const buildableIndices = [];
  for (let i = 0; i < TILE_COUNT; i++) {
    if (tiles[i]?.type === 'prop') buildableIndices.push(i);
  }
  const fenceInst = new THREE.InstancedMesh(unitBox, woodMat, buildableIndices.length * 7);
  fenceInst.castShadow = false;

  const dummy = new THREE.Object3D();
  const local = new THREE.Object3D();
  const parent = new THREE.Object3D();

  let fIdx = 0;
  for (let i = 0; i < TILE_COUNT; i++) {
    const p = LOT_POSITIONS[i];
    const yaw = layout.lotYaw(p.side);
    const w = LOT_SIZE.w;
    const d = LOT_SIZE.d;
    const tile = tiles[i] || { type: 'card' };

    dummy.position.set(p.x, padH * 0.5, p.z);
    dummy.rotation.set(0, yaw, 0);
    dummy.scale.set(w, padH, d);
    dummy.updateMatrix();
    padInst.setMatrixAt(i, dummy.matrix);
    // Đổi sắc nhẹ giữa lô có chủ, lô cỏ ấm, và sân giấy ngà cho ô đặc biệt để không bị dải xanh lặp đều
    const padCol = ownedSet.has(i)
      ? cOwned
      : (tile.type !== 'prop' ? cCourtyard : (i % 2 === 0 ? cGrassWarm : cGrass));
    padInst.setColorAt(i, padCol);

    dummy.position.set(p.x, 0.014, p.z);
    dummy.rotation.set(0, yaw, 0);
    dummy.scale.set(w + 0.05, 0.028, d + 0.05);
    dummy.updateMatrix();
    rimInst.setMatrixAt(i, dummy.matrix);

    parent.position.set(p.x, 0, p.z);
    parent.rotation.set(0, yaw, 0);
    parent.updateMatrix();

    local.position.set(0, padH + 0.007, -d * 0.5 + 0.055);
    local.rotation.set(0, 0, 0);
    local.scale.set(w - 0.06, 0.014, 0.062);
    local.updateMatrix();
    stripInst.setMatrixAt(i, new THREE.Matrix4().multiplyMatrices(parent.matrix, local.matrix));
    stripInst.setColorAt(i, new THREE.Color(layout.tileColor(palette, tile)));

    if (tile.type === 'prop') {
      const placeFence = (lx, ly, lz, sx, sy, sz) => {
        local.position.set(lx, ly, lz);
        local.rotation.set(0, 0, 0);
        local.scale.set(sx, sy, sz);
        local.updateMatrix();
        fenceInst.setMatrixAt(fIdx++, new THREE.Matrix4().multiplyMatrices(parent.matrix, local.matrix));
      };
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          placeFence(sx * (w * 0.5 - 0.045), padH + 0.055, sz * (d * 0.5 - 0.045), 0.036, 0.11, 0.036);
        }
      }
      placeFence(0, padH + 0.070, d * 0.5 - 0.045, w - 0.08, 0.024, 0.024);
      for (const sx of [-1, 1]) {
        placeFence(sx * (w * 0.5 - 0.045), padH + 0.070, 0, 0.024, 0.024, d - 0.08);
      }
    }
  }

  padInst.instanceMatrix.needsUpdate = true;
  if (padInst.instanceColor) padInst.instanceColor.needsUpdate = true;
  rimInst.instanceMatrix.needsUpdate = true;
  stripInst.instanceMatrix.needsUpdate = true;
  if (stripInst.instanceColor) stripInst.instanceColor.needsUpdate = true;
  fenceInst.instanceMatrix.needsUpdate = true;

  group.add(padInst, rimInst, stripInst, fenceInst);
  return {
    group,
    padH,
    reportColors: [P.terrain.lotGrass, P.terrain.lotOwned, P.terrain.lotBorder, P.architecture.wood],
  };
}
