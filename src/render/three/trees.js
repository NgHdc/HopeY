// Cây chùm vẽ tay (tán gồm 3 chùm lá tròn low-poly có vân lá vẽ cọ) + đá ven sông + bụi cỏ.
// Dùng InstancedMesh: chỉ 6 lần vẽ cho toàn bộ cảnh quan cây/đá/bụi.
import * as THREE from '../../../vendor/three/three.module.js';
import { riverCenterX, riverHalfWidth, terrainHeight } from './scenicLayout.js';
import { PALETTE_INK, createCelMaterial } from './ink.js';

const TREE_SPOTS = [
  // Đồi núi phía tây-bắc
  [-5.6, -3.4, 1.15], [-4.8, -3.9, 1.05], [-3.9, -3.1, 1.22], [-5.2, -2.3, 0.96],
  [-4.1, -2.1, 1.12], [-3.1, -3.6, 0.92], [-5.8, -1.2, 1.02], [-4.6, -1.0, 0.90],
  [-3.2, -1.8, 0.95], [-2.5, -2.9, 1.06],
  // Ven bờ tây gần đường
  [-4.4, 1.3, 0.96], [-3.6, 1.6, 0.86], [-2.5, 1.35, 0.92], [-3.85, 0.45, 1.00],
  // Cánh đồng & gò cỏ phía đông
  [2.6, -3.5, 1.14], [3.6, -3.2, 1.02], [4.7, -3.6, 1.18], [5.4, -2.5, 0.98],
  [3.9, -2.1, 1.06], [2.4, -2.2, 0.90], [4.9, -1.1, 0.94], [3.5, 1.25, 0.96],
  [2.1, 1.45, 0.88], [4.6, 1.4, 1.00],
  // Rìa ngoài cạnh lô đất (không che lô)
  [-6.3, 4.4, 0.92], [6.45, 4.4, 0.94],
  [-5.70, -3.55, 0.83], [-4.30, -3.55, 0.78], [-3.15, -2.25, 0.86],
  [-5.20, -0.20, 0.78], [-4.55, 0.85, 0.72], [-3.10, 0.75, 0.78],
  [2.70, -3.95, 0.76], [3.80, -3.70, 0.82], [5.15, -3.30, 0.78],
  [5.55, -1.50, 0.72], [4.35, -0.65, 0.78], [2.85, 0.85, 0.74],
];

const ROCK_SPOTS = [
  [-2.35, -0.1, 1.0], [-2.05, 0.8, 0.75], [1.65, -1.75, 0.90], [1.85, 0.55, 0.80],
  [-1.55, -2.4, 0.95], [1.35, 1.75, 0.70], [-1.75, 1.85, 0.78], [4.4, -2.8, 1.05],
  [-4.9, -2.9, 1.10], [-3.5, -2.6, 0.85], [5.8, -1.7, 0.80], [-5.9, -2.1, 0.90],
];

const BUSH_SPOTS = [
  [-2.8, 1.9, 0.9], [-1.95, 2.05, 0.75], [1.55, 2.0, 0.85], [2.85, 1.95, 0.92],
  [4.1, 1.95, 0.80], [-4.8, 1.85, 0.88], [-3.4, -0.35, 0.95], [2.9, -0.45, 0.90],
  [5.2, 0.35, 0.85], [-5.4, 0.3, 0.82],
];

/** Tạo texture vân lá vẽ tay (vệt cọ hình bán nguyệt + chấm mực mảnh) cho tán cây chùm. */
function createPaintedFoliageTexture() {
  const size = 128;
  const cv = document.createElement('canvas');
  cv.width = size;
  cv.height = size;
  const ctx = cv.getContext('2d');

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, size, size);

  // Vệt lá sáng/tối dịu để kết hợp instanceColor tạo chiều sâu vẽ cọ
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < 42; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 6 + rand() * 8;
    const a = rand() * Math.PI * 2;
    ctx.fillStyle = i % 3 === 0 ? '#E8F0E2' : '#D5E2D0';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.55, a, 0, Math.PI * 2);
    ctx.fill();
  }

  // Nét mực mảnh gợi chùm lá vẽ tay
  ctx.strokeStyle = 'rgba(27, 38, 59, 0.24)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 24; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 5 + rand() * 5;
    const start = rand() * Math.PI;
    ctx.beginPath();
    ctx.arc(x, y, r, start, start + Math.PI * 0.85);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function buildInkTrees() {
  const group = new THREE.Group();
  group.name = 'ink-trees-scenery';

  const validTrees = TREE_SPOTS.filter(([x, z]) => {
    const dRiver = Math.abs(x - riverCenterX(z));
    return dRiver > riverHalfWidth(z) + 0.58;
  });

  const leafTex = createPaintedFoliageTexture();

  // Thân cây thuôn nhẹ low-poly + 3 chùm tán tròn tạo dáng cây chùm sinh động
  const trunkGeom = new THREE.CylinderGeometry(0.042, 0.072, 0.36, 6);
  const puffGeom = new THREE.IcosahedronGeometry(0.24, 1);
  const bushGeom = new THREE.IcosahedronGeometry(0.14, 1);
  const rockGeom = new THREE.DodecahedronGeometry(0.16, 0);

  const trunkMat = createCelMaterial({ color: PALETTE_INK.foliage.trunk, threshold: 0.14 });
  const canopyMat = createCelMaterial({ color: '#FFFFFF', map: leafTex, threshold: 0.12, shadowStrength: 0.68 });
  const rockMat = createCelMaterial({ color: '#9BA3A8', threshold: 0.18 });

  const n = validTrees.length;
  const trunks = new THREE.InstancedMesh(trunkGeom, trunkMat, n);
  const puffMain = new THREE.InstancedMesh(puffGeom, canopyMat, n);
  const puffSideA = new THREE.InstancedMesh(puffGeom, canopyMat, n);
  const puffTop = new THREE.InstancedMesh(puffGeom, canopyMat, n);

  for (const m of [trunks, puffMain, puffSideA, puffTop]) {
    m.castShadow = true;
    m.receiveShadow = true;
  }

  const dummy = new THREE.Object3D();
  const cSage = new THREE.Color(PALETTE_INK.foliage.sage);
  const cOlive = new THREE.Color(PALETTE_INK.foliage.olive);
  const cDeep = new THREE.Color(PALETTE_INK.foliage.deep);
  const cHi = new THREE.Color(PALETTE_INK.foliage.highlight);

  validTrees.forEach(([x, z, s], idx) => {
    const y = terrainHeight(x, z);
    const ry = ((idx * 1.618) % 1) * Math.PI * 2;
    const tilt = ((idx % 3) - 1) * 0.06;

    // Thân
    dummy.position.set(x, y + 0.16 * s, z);
    dummy.rotation.set(tilt, ry, -tilt * 0.6);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    trunks.setMatrixAt(idx, dummy.matrix);

    // Chùm chính hơi bẹt
    const ox1 = Math.cos(ry) * 0.06 * s;
    const oz1 = Math.sin(ry) * 0.06 * s;
    dummy.position.set(x + ox1, y + 0.40 * s, z + oz1);
    dummy.rotation.set(0.15, ry, 0);
    dummy.scale.set(s * 1.15, s * 0.92, s * 1.08);
    dummy.updateMatrix();
    puffMain.setMatrixAt(idx, dummy.matrix);
    puffMain.setColorAt(idx, idx % 3 === 0 ? cDeep : cSage);

    // Chùm phụ lệch bên
    const ox2 = Math.cos(ry + 2.3) * 0.16 * s;
    const oz2 = Math.sin(ry + 2.3) * 0.16 * s;
    dummy.position.set(x + ox2, y + 0.35 * s, z + oz2);
    dummy.rotation.set(-0.2, ry + 1.1, 0.1);
    dummy.scale.set(s * 0.85, s * 0.78, s * 0.85);
    dummy.updateMatrix();
    puffSideA.setMatrixAt(idx, dummy.matrix);
    puffSideA.setColorAt(idx, idx % 2 === 0 ? cSage : cOlive);

    // Chùm ngọn sáng bắt nắng
    const ox3 = Math.cos(ry - 1.2) * 0.07 * s;
    const oz3 = Math.sin(ry - 1.2) * 0.07 * s;
    dummy.position.set(x + ox3, y + 0.57 * s, z + oz3);
    dummy.rotation.set(0.1, ry + 2.0, -0.1);
    dummy.scale.set(s * 0.76, s * 0.68, s * 0.76);
    dummy.updateMatrix();
    puffTop.setMatrixAt(idx, dummy.matrix);
    puffTop.setColorAt(idx, idx % 3 === 1 ? cHi : cOlive);
  });

  for (const m of [trunks, puffMain, puffSideA, puffTop]) {
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }

  // Đá ven sông
  const bankRocks = [-3.55, -2.95, -2.25, -1.45, -0.85, -0.15, 0.55, 1.15, 1.75]
    .flatMap((z, i) => [-1, 1].map(side => [
      riverCenterX(z) + side * (riverHalfWidth(z) + 0.33 + (i % 3) * 0.07),
      z, 0.72 + (i % 4) * 0.11,
    ]));
  const validRocks = [...ROCK_SPOTS, ...bankRocks]
    .filter(([x, z]) => Math.abs(x - riverCenterX(z)) > riverHalfWidth(z) + 0.25);
  const rocks = new THREE.InstancedMesh(rockGeom, rockMat, validRocks.length);
  rocks.name = 'ink-river-rocks';
  rocks.castShadow = true;
  rocks.receiveShadow = true;
  validRocks.forEach(([x, z, s], idx) => {
    const y = terrainHeight(x, z);
    dummy.position.set(x, y + 0.05 * s, z);
    dummy.rotation.set(idx * 0.4, idx * 1.1, idx * 0.2);
    dummy.scale.set(s * 1.25, s * 0.68, s);
    dummy.updateMatrix();
    rocks.setMatrixAt(idx, dummy.matrix);
  });
  rocks.instanceMatrix.needsUpdate = true;

  // Bụi cỏ ven đường & ven sông
  const validBushes = BUSH_SPOTS.filter(([x, z]) => Math.abs(x - riverCenterX(z)) > riverHalfWidth(z) + 0.3);
  const bushes = new THREE.InstancedMesh(bushGeom, canopyMat, validBushes.length);
  bushes.castShadow = true;
  bushes.receiveShadow = true;
  validBushes.forEach(([x, z, s], idx) => {
    const y = terrainHeight(x, z);
    dummy.position.set(x, y + 0.07 * s, z);
    dummy.rotation.set(0, idx * 0.9, 0);
    dummy.scale.set(s * 1.25, s * 0.72, s * 1.1);
    dummy.updateMatrix();
    bushes.setMatrixAt(idx, dummy.matrix);
    bushes.setColorAt(idx, idx % 2 === 0 ? cOlive : cSage);
  });
  bushes.instanceMatrix.needsUpdate = true;
  if (bushes.instanceColor) bushes.instanceColor.needsUpdate = true;

  group.add(trunks, puffMain, puffSideA, puffTop, rocks, bushes);

  return {
    group,
    dispose() {
      leafTex.dispose();
      trunkGeom.dispose();
      puffGeom.dispose();
      bushGeom.dispose();
      rockGeom.dispose();
    },
  };
}
