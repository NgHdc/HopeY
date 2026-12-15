import * as THREE from '../../../vendor/three/three.module.js';
import { TILE_COUNT, TILE_POSITIONS, TILE_SIZE } from './layout.js';
import { PALETTE_INK } from './ink.js';

// A single low, inked cloud sits over each hidden tile and contracts on reveal.
export function buildFog() {
  const group = new THREE.Group();
  group.name = 'xomla-fog';
  const cloud = new THREE.Shape();
  const half = TILE_SIZE / 2;
  cloud.moveTo(-half, -half * 0.55);
  cloud.quadraticCurveTo(-half, -half * 0.86, -half * 0.66, -half);
  cloud.quadraticCurveTo(-half * 0.35, -half * 0.87, -half * 0.17, -half);
  cloud.quadraticCurveTo(half * 0.13, -half, half * 0.24, -half * 0.82);
  cloud.quadraticCurveTo(half * 0.71, -half, half * 0.82, -half * 0.62);
  cloud.quadraticCurveTo(half, -half * 0.49, half, -half * 0.22);
  cloud.quadraticCurveTo(half * 0.82, half * 0.05, half, half * 0.22);
  cloud.quadraticCurveTo(half, half * 0.63, half * 0.67, half * 0.69);
  cloud.quadraticCurveTo(half * 0.57, half, half * 0.22, half);
  cloud.quadraticCurveTo(-half * 0.05, half * 0.85, -half * 0.24, half);
  cloud.quadraticCurveTo(-half * 0.68, half, -half * 0.76, half * 0.68);
  cloud.quadraticCurveTo(-half, half * 0.54, -half, half * 0.28);
  cloud.quadraticCurveTo(-half * 0.8, -half * 0.05, -half, -half * 0.24);
  cloud.lineTo(-half, -half * 0.55);
  const geometry = new THREE.ShapeGeometry(cloud);
  geometry.rotateX(-Math.PI / 2);
  const inkGeometry = geometry.clone();
  inkGeometry.scale(1.04, 1, 1.04);
  const fill = new THREE.InstancedMesh(geometry,
    new THREE.MeshBasicMaterial({ color: PALETTE_INK.terrain.stone, side: THREE.DoubleSide }), TILE_COUNT);
  const outline = new THREE.InstancedMesh(inkGeometry,
    new THREE.MeshBasicMaterial({ color: PALETTE_INK.ink, side: THREE.DoubleSide }), TILE_COUNT);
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
      const tile = TILE_POSITIONS[i];
      dummy.position.set(tile.x, tile.y + 0.24, tile.z);
      dummy.rotation.set(0, (i % 4) * Math.PI / 2, 0);
      dummy.scale.setScalar(Math.max(0.001, 1 - progress));
      dummy.updateMatrix();
      outline.setMatrixAt(n, dummy.matrix);
      dummy.position.y += 0.005;
      dummy.updateMatrix();
      fill.setMatrixAt(n, dummy.matrix);
      n++;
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
