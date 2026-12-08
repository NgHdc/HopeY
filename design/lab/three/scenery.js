// Cảnh quan sa bàn: cây xanh voxel, đá ven sông và bờ đồi (InstancedMesh: chỉ 3 draw calls cho toàn bộ cảnh phụ).
import * as THREE from '../vendor/three/three.module.js';
import { PALETTE_VN, makeToonMaterial } from './palette.js';
import { riverCenterX, riverHalfWidth, terrainHeight } from './layout.js';

// Tọa độ đặt cây tránh hoàn toàn mặt đường, lô đất, lòng sông và 2 đầu Cầu Rồng.
const TREE_SPOTS = [
  // Đồi núi phía tây-bắc
  [-5.6, -3.4, 1.15], [-4.8, -3.9, 1.05], [-3.9, -3.1, 1.20], [-5.2, -2.3, 0.95],
  [-4.1, -2.1, 1.10], [-3.1, -3.6, 0.90], [-5.8, -1.2, 1.00], [-4.6, -1.0, 0.88],
  [-3.2, -1.8, 0.92], [-2.5, -2.9, 1.05],
  // Ven bờ tây gần đường
  [-4.4, 1.3, 0.95], [-3.6, 1.6, 0.85], [-2.5, 1.35, 0.90], [-3.85, 0.45, 0.98],
  // Cánh đồng & gò cỏ phía đông
  [2.6, -3.5, 1.12], [3.6, -3.2, 1.00], [4.7, -3.6, 1.18], [5.4, -2.5, 0.96],
  [3.9, -2.1, 1.04], [2.4, -2.2, 0.88], [4.9, -1.1, 0.92], [3.5, 1.25, 0.94],
  [2.1, 1.45, 0.86], [4.6, 1.4, 0.98],
  // Rìa ngoài cạnh lô đất (không che lô)
  [-6.25, 4.4, 0.90], [6.45, 4.4, 0.92],
];

const ROCK_SPOTS = [
  [-2.35, -0.1, 1.0], [-2.05, 0.8, 0.75], [1.65, -1.75, 0.90], [1.85, 0.55, 0.80],
  [-1.55, -2.4, 0.95], [1.35, 1.75, 0.70], [-1.75, 1.85, 0.78], [4.4, -2.8, 1.05],
  [-4.9, -2.9, 1.10], [-3.5, -2.6, 0.85], [5.8, -1.7, 0.80], [-5.9, -2.1, 0.90],
];

export function buildScenery(gradientMap) {
  const group = new THREE.Group();
  group.name = 'scenery-instanced';

  const validTrees = TREE_SPOTS.filter(([x, z]) => {
    const dRiver = Math.abs(x - riverCenterX(z));
    return dRiver > riverHalfWidth(z) + 0.58;
  });

  const trunkGeom = new THREE.BoxGeometry(0.11, 0.28, 0.11);
  const canopyGeom = new THREE.BoxGeometry(0.38, 0.34, 0.38);
  const crownGeom = new THREE.BoxGeometry(0.24, 0.18, 0.24);
  const rockGeom = new THREE.DodecahedronGeometry(0.16, 0);

  const trunkMat = makeToonMaterial(PALETTE_VN.terrain.trunk, gradientMap);
  const canopyMat = makeToonMaterial('#FFFFFF', gradientMap);
  const rockMat = makeToonMaterial(PALETTE_VN.terrain.rock, gradientMap);

  const n = validTrees.length;
  const trunks = new THREE.InstancedMesh(trunkGeom, trunkMat, n);
  const canopies = new THREE.InstancedMesh(canopyGeom, canopyMat, n);
  const crowns = new THREE.InstancedMesh(crownGeom, canopyMat, n);
  trunks.castShadow = true;
  canopies.castShadow = true;
  canopies.receiveShadow = true;
  crowns.castShadow = true;

  const dummy = new THREE.Object3D();
  const cLeaf1 = new THREE.Color(PALETTE_VN.terrain.leaf1);
  const cLeaf2 = new THREE.Color(PALETTE_VN.terrain.leaf2);
  const cLeaf3 = new THREE.Color('#6BBF4E');

  validTrees.forEach(([x, z, s], idx) => {
    const y = terrainHeight(x, z);
    const ry = ((idx * 1.37) % 1) * Math.PI * 2;

    dummy.position.set(x, y + 0.12 * s, z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    trunks.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(x, y + 0.34 * s, z);
    dummy.rotation.set(0, ry + 0.25, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    canopies.setMatrixAt(idx, dummy.matrix);
    canopies.setColorAt(idx, idx % 2 === 0 ? cLeaf1 : cLeaf2);

    dummy.position.set(x, y + 0.54 * s, z);
    dummy.rotation.set(0, ry + 0.65, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    crowns.setMatrixAt(idx, dummy.matrix);
    crowns.setColorAt(idx, idx % 2 === 0 ? cLeaf2 : cLeaf3);
  });

  trunks.instanceMatrix.needsUpdate = true;
  canopies.instanceMatrix.needsUpdate = true;
  crowns.instanceMatrix.needsUpdate = true;
  if (canopies.instanceColor) canopies.instanceColor.needsUpdate = true;
  if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;

  const validRocks = ROCK_SPOTS.filter(([x, z]) => Math.abs(x - riverCenterX(z)) > riverHalfWidth(z) + 0.25);
  const rocks = new THREE.InstancedMesh(rockGeom, rockMat, validRocks.length);
  rocks.castShadow = true;
  rocks.receiveShadow = true;
  validRocks.forEach(([x, z, s], idx) => {
    const y = terrainHeight(x, z);
    dummy.position.set(x, y + 0.06 * s, z);
    dummy.rotation.set(idx * 0.4, idx * 1.1, idx * 0.2);
    dummy.scale.set(s * 1.2, s * 0.72, s);
    dummy.updateMatrix();
    rocks.setMatrixAt(idx, dummy.matrix);
  });
  rocks.instanceMatrix.needsUpdate = true;

  group.add(trunks, canopies, crowns, rocks);
  return { group };
}
