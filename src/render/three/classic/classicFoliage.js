// Builder thuần cho cây tán thưa, đá và bụi cỏ 40 ô Phố Giấy (không DOM cứng, không globals).
import * as THREE from '../../../../vendor/three/three.module.js';
import { createCelMaterial } from '../ink.js';

function createLeafTexture(createCanvas) {
  if (!createCanvas) return null;
  const cv = createCanvas();
  cv.width = 128;
  cv.height = 128;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#EFECE2';
  ctx.fillRect(0, 0, 128, 128);
  let s = 17;
  const rand = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 36; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#E4E6D6' : '#D5DAC7';
    ctx.beginPath();
    ctx.ellipse(rand() * 128, rand() * 128, 6 + rand() * 7, 4 + rand() * 4, rand() * 6.28, 0, 6.28);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(27,38,59,0.22)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 20; i++) {
    const a = rand() * 3.14;
    ctx.beginPath();
    ctx.arc(rand() * 128, rand() * 128, 5 + rand() * 5, a, a + 2.4);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildClassicFoliage(palette, layout, options = {}) {
  const P = palette.inkStyle;
  const F = P.foliage;
  const celOpts = {
    litTint: new THREE.Color(P.light),
    shadowTint: new THREE.Color(P.shadow),
    deepTint: new THREE.Color(P.deepShadow),
  };
  const cel = (opts = {}) => createCelMaterial({ ...celOpts, ...opts });

  const group = new THREE.Group();
  group.name = 'classic-foliage';

  const isClear = (x, z, waterPad = 0.52) => {
    if (layout.waterMargin(x, z) < waterPad) return false;
    // Tránh đè lên đình ven hồ tại (1.25, -0.35)
    if (Math.hypot(x - 1.25, z + 0.35) < 1.15) return false;
    return true;
  };

  // 22 cây tán thưa phân bổ thoáng trong lòng công viên, ven đồi nắng và 4 góc ngoài
  const treeSpots = [
    [-3.45, -3.55, 0.96], [-2.55, -3.85, 0.88], [-3.80, -2.10, 0.94],
    [-3.65, -0.45, 0.92], [-2.35,  0.55, 0.86], [-3.75,  3.25, 0.94],
    [-1.85,  3.55, 0.84], [ 1.15,  3.45, 0.92], [ 2.45,  3.30, 0.96],
    [ 3.55,  2.55, 0.98], [ 3.45,  1.25, 0.90], [ 2.35,  1.65, 0.86],
    [ 3.65, -0.25, 0.92], [ 3.75, -3.35, 0.96], [ 0.65, -3.65, 0.90],
    [ 1.75, -3.75, 0.88], [-0.45, -3.75, 0.84],
    // 4 cụm góc ngoài nhẹ tay giúp khung bàn cân đối
    [-7.25,  7.20, 0.82], [ 7.25,  7.20, 0.84],
    [-7.25, -7.20, 0.84], [ 7.25, -7.20, 0.82],
  ].filter(([x, z]) => isClear(x, z, 0.45));

  const rockSpots = [
    [-2.55,  1.15, 0.82], [-1.75,  2.85, 0.74], [ 0.95,  2.85, 0.78],
    [ 2.15,  0.75, 0.84], [ 2.85, -0.55, 0.76], [ 1.55, -2.95, 0.82],
    [-2.95, -2.85, 0.86], [-3.25,  0.55, 0.78], [ 3.15,  3.15, 0.75],
    [-0.15,  1.35, 0.72], [ 0.45, -3.15, 0.78], [-3.55,  2.65, 0.80],
  ].filter(([x, z]) => isClear(x, z, 0.25));

  const bushSpots = [
    [-3.15,  3.75, 0.82], [-1.35,  3.85, 0.76], [ 1.55,  3.85, 0.80],
    [ 3.15,  3.65, 0.84], [ 3.85,  1.85, 0.78], [ 3.85, -0.95, 0.82],
    [ 3.25, -3.65, 0.80], [ 0.95, -3.85, 0.76], [-1.85, -3.65, 0.82],
    [-3.85, -1.35, 0.78], [-3.85,  1.25, 0.80], [ 1.95,  2.45, 0.74],
  ].filter(([x, z]) => isClear(x, z, 0.30));

  const createCanvas = options.createCanvas || (typeof globalThis.document !== 'undefined'
    ? () => globalThis.document.createElement('canvas')
    : null);
  const leafTex = createLeafTexture(createCanvas);

  const trunkG = new THREE.CylinderGeometry(0.038, 0.064, 0.34, 5);
  const puffG = new THREE.IcosahedronGeometry(0.22, 0);
  const rockG = new THREE.IcosahedronGeometry(0.14, 0);
  const bushG = new THREE.IcosahedronGeometry(0.125, 0);
  trunkG.computeBoundingBox();
  rockG.computeBoundingBox();
  bushG.computeBoundingBox();

  const trunkM = cel({ color: F.trunk, threshold: 0.14 });
  const canopyM = cel({ color: '#F0EDE4', map: leafTex || undefined, threshold: 0.12, shadowStrength: 0.56 });
  const rockM = cel({ color: P.architecture.stoneMid, threshold: 0.18 });
  const bushM = cel({ color: F.olive, threshold: 0.14 });

  const n = treeSpots.length;
  const trunks = new THREE.InstancedMesh(trunkG, trunkM, n);
  trunks.name = 'classic-tree-trunks';
  trunks.castShadow = true;
  trunks.receiveShadow = true;
  // Gộp cả 3 chùm tán mỗi cây vào đúng 1 InstancedMesh (n * 3) để giảm 6 draw call
  const canopies = new THREE.InstancedMesh(puffG, canopyM, n * 3);
  canopies.castShadow = true;
  canopies.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const cSage = new THREE.Color(F.sage);
  const cOlive = new THREE.Color(F.olive);
  const cDeep = new THREE.Color(F.deep);
  const cHi = new THREE.Color(F.highlight);

  treeSpots.forEach(([x, z, s], i) => {
    const y = layout.terrainHeight(x, z);
    const ry = ((i * 1.618) % 1) * 6.28;
    dummy.position.set(x, y + 0.17 * s, z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    const b = trunkG.boundingBox.clone().applyMatrix4(dummy.matrix).min.y;
    dummy.position.y += y - b;
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    const baseIdx = i * 3;
    dummy.position.set(x + Math.cos(ry) * 0.05 * s, y + 0.37 * s, z + Math.sin(ry) * 0.05 * s);
    dummy.scale.set(s * 1.10, s * 0.88, s * 1.04);
    dummy.updateMatrix();
    canopies.setMatrixAt(baseIdx, dummy.matrix);
    canopies.setColorAt(baseIdx, i % 3 === 0 ? cDeep : cSage);

    dummy.position.set(x + Math.cos(ry + 2.3) * 0.14 * s, y + 0.33 * s, z + Math.sin(ry + 2.3) * 0.14 * s);
    dummy.scale.set(s * 0.82, s * 0.74, s * 0.82);
    dummy.updateMatrix();
    canopies.setMatrixAt(baseIdx + 1, dummy.matrix);
    canopies.setColorAt(baseIdx + 1, i % 2 === 0 ? cSage : cOlive);

    dummy.position.set(x + Math.cos(ry - 1.2) * 0.06 * s, y + 0.52 * s, z + Math.sin(ry - 1.2) * 0.06 * s);
    dummy.scale.set(s * 0.72, s * 0.64, s * 0.72);
    dummy.updateMatrix();
    canopies.setMatrixAt(baseIdx + 2, dummy.matrix);
    canopies.setColorAt(baseIdx + 2, i % 3 === 1 ? cHi : cOlive);
  });
  trunks.instanceMatrix.needsUpdate = true;
  canopies.instanceMatrix.needsUpdate = true;
  if (canopies.instanceColor) canopies.instanceColor.needsUpdate = true;

  const rocks = new THREE.InstancedMesh(rockG, rockM, rockSpots.length);
  rocks.name = 'classic-rocks';
  rocks.castShadow = false;
  rocks.receiveShadow = true;
  rockSpots.forEach(([x, z, s], i) => {
    const y = layout.terrainHeight(x, z);
    dummy.position.set(x, y + 0.09 * s, z);
    dummy.rotation.set(i * 0.4, i * 1.1, i * 0.2);
    dummy.scale.set(s * 1.18, s * 0.65, s * 1.04);
    dummy.updateMatrix();
    const b = rockG.boundingBox.clone().applyMatrix4(dummy.matrix).min.y;
    dummy.position.y += y - b;
    dummy.updateMatrix();
    rocks.setMatrixAt(i, dummy.matrix);
  });
  rocks.instanceMatrix.needsUpdate = true;

  const bushes = new THREE.InstancedMesh(bushG, bushM, bushSpots.length);
  bushes.name = 'classic-bushes';
  bushes.castShadow = false;
  bushes.receiveShadow = true;
  bushSpots.forEach(([x, z, s], i) => {
    const y = layout.terrainHeight(x, z);
    dummy.position.set(x, y + 0.08 * s, z);
    dummy.rotation.set(0, i * 1.5, 0);
    dummy.scale.set(s * 1.22, s * 0.72, s * 1.12);
    dummy.updateMatrix();
    const b = bushG.boundingBox.clone().applyMatrix4(dummy.matrix).min.y;
    dummy.position.y += y - b;
    dummy.updateMatrix();
    bushes.setMatrixAt(i, dummy.matrix);
  });
  bushes.instanceMatrix.needsUpdate = true;

  group.add(trunks, canopies, rocks, bushes);
  return {
    group,
    treeCount: n,
    rockCount: rockSpots.length,
    bushCount: bushSpots.length,
    reportColors: [F.trunk, F.sage, F.olive, F.deep, F.highlight, P.architecture.stoneMid],
  };
}
