import * as THREE from '../../../vendor/three/three.module.js';
import { TILE_COUNT, TILE_POSITIONS, LOT_POSITIONS } from './layout.js';
import { PALETTE_INK } from './ink.js';

// Identical silhouettes at every position. Two halves slide away on reveal.
export function buildFog() {
  const group = new THREE.Group();
  group.name = 'xomla-fog';
  const cloud = new THREE.Shape();
  cloud.moveTo(-0.54, -0.42);
  cloud.quadraticCurveTo(-0.72, -0.20, -0.49, -0.06);
  cloud.quadraticCurveTo(-0.62, 0.17, -0.27, 0.24);
  cloud.quadraticCurveTo(-0.07, 0.58, 0.22, 0.32);
  cloud.quadraticCurveTo(0.61, 0.37, 0.53, 0.09);
  cloud.quadraticCurveTo(0.72, -0.16, 0.49, -0.34);
  cloud.lineTo(-0.54, -0.42);
  const geometry = new THREE.ShapeGeometry(cloud);
  geometry.rotateX(-Math.PI / 2);
  const inkGeometry = geometry.clone();
  inkGeometry.scale(1.07, 1, 1.07);
  const fill = new THREE.InstancedMesh(geometry,
    new THREE.MeshBasicMaterial({ color: PALETTE_INK.terrain.stone, side: THREE.DoubleSide }), TILE_COUNT * 6);
  const outline = new THREE.InstancedMesh(inkGeometry,
    new THREE.MeshBasicMaterial({ color: PALETTE_INK.ink, side: THREE.DoubleSide }), TILE_COUNT * 6);
  fill.name = 'xomla-cloud-fill'; outline.name = 'xomla-cloud-ink';
  group.add(outline, fill);
  const hidden = Array(TILE_COUNT).fill(false);
  const revealAt = Array(TILE_COUNT).fill(null);
  const dummy = new THREE.Object3D();
  let now = 0;
  const reduced = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches === true;
  function draw() {
    let n = 0;
    for (let i = 0; i < TILE_COUNT; i++) {
      const elapsed = revealAt[i] == null ? 0 : now - revealAt[i];
      const progress = revealAt[i] == null ? 0 : Math.min(1, elapsed / 0.4);
      if (!hidden[i] && (revealAt[i] == null || progress >= 1)) continue;
      const tile = TILE_POSITIONS[i], lot = LOT_POSITIONS[i];
      const center = { x: (tile.x + lot.x) / 2, z: (tile.z + lot.z) / 2 };
      const angle = Math.atan2(lot.x - tile.x, lot.z - tile.z);
      for (const y of [Math.max(tile.y, lot.y) + 0.38, lot.y + 1.55]) {
        for (const side of progress === 0 ? [0] : [-1, 1]) {
        const shift = side * (0.25 + progress * 0.75);
        dummy.position.set(center.x + shift * Math.cos(angle), y, center.z - shift * Math.sin(angle));
        dummy.rotation.set(0, angle, 0);
        dummy.scale.set(Math.max(0.001, (1 - progress) * (side ? 0.75 : 1.18)), 1,
          (1 - progress) * (2.2 + (i % 3) * 0.08));
        dummy.updateMatrix();
        outline.setMatrixAt(n, dummy.matrix);
        dummy.position.y += 0.005;
        dummy.updateMatrix();
        fill.setMatrixAt(n, dummy.matrix);
        n++;
        }
      }
    }
    fill.count = outline.count = n;
    fill.instanceMatrix.needsUpdate = outline.instanceMatrix.needsUpdate = true;
    fill.boundingSphere = outline.boundingSphere = null;
  }
  return { group, update(indices) {
    const next = new Set(indices);
    for (let i = 0; i < TILE_COUNT; i++) {
      const wasHidden = hidden[i];
      hidden[i] = next.has(i);
      if (hidden[i]) revealAt[i] = null;
      else if (wasHidden) revealAt[i] = reduced() ? null : now;
    }
    draw();
  }, tick(dt) { now += dt; if (revealAt.some(t => t != null && now - t < 0.4)) draw();
    else if (revealAt.some(t => t != null)) { revealAt.fill(null); draw(); }
  }, dispose() { geometry.dispose(); inkGeometry.dispose(); fill.material.dispose(); outline.material.dispose(); } };
}
