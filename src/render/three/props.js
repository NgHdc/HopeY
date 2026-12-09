// Vật đời thường Việt Nam dọc đường (cột điện có dây, quán nước vỉa hè, xe máy đỗ) + bụi cỏ chùm mép lô (S2 · Mục 6).
// Toàn bộ vật tĩnh gộp bằng mergeGroupToCelMesh + bụi cỏ dùng 1 InstancedMesh -> chỉ tốn ~2 lần vẽ (< 300 calls).
import * as THREE from '../../../vendor/three/three.module.js';
import { EDGE_TILES, ROAD_Z, ROAD_WIDTH, lotPos, terrainHeight } from './scenicLayout.js';
import { PALETTE_INK, createCelMaterial, mergeGroupToCelMesh } from './ink.js';

function makeBox(w, h, d, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshBasicMaterial({ color }),
  );
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  return m;
}

function makeCyl(rt, rb, h, segs, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(
    new THREE.CylinderGeometry(rt, rb, h, segs),
    new THREE.MeshBasicMaterial({ color }),
  );
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  return m;
}

/** Dựng hàng cột điện bê tông + xà sứ + dây võng dọc mép trong đường. */
function addUtilityPoles(root) {
  const poleZ = ROAD_Z - ROAD_WIDTH * 0.5 - 0.18;
  const poleXs = [-4.95, -1.95, 1.85, 4.75];
  const poleH = 1.05;
  const poleCol = '#9FA5A6';
  const armCol = '#6E7478';
  const wireCol = PALETTE_INK.ink;

  const topAnchors = [];
  for (const x of poleXs) {
    const y0 = terrainHeight(x, poleZ);
    // Thân cột bê tông
    root.add(makeCyl(0.026, 0.038, poleH, 6, poleCol, x, y0 + poleH * 0.5, poleZ));
    // Đế chân cột
    root.add(makeBox(0.11, 0.06, 0.11, '#858B8C', x, y0 + 0.03, poleZ));
    // Xà ngang trên đỉnh + 2 sứ cách điện
    const topY = y0 + poleH - 0.08;
    root.add(makeBox(0.04, 0.035, 0.34, armCol, x, topY, poleZ));
    root.add(makeCyl(0.018, 0.022, 0.05, 5, '#E4DED0', x, topY + 0.035, poleZ - 0.12));
    root.add(makeCyl(0.018, 0.022, 0.05, 5, '#E4DED0', x, topY + 0.035, poleZ + 0.12));
    topAnchors.push({ x, y: topY + 0.05, z: poleZ });
  }

  // Nối dây điện võng giữa các cột (tây: 0-1, vượt sông: 1-2 cao hơn, đông: 2-3)
  const pairs = [
    [topAnchors[0], topAnchors[1], 0.14],
    [topAnchors[1], topAnchors[2], 0.22],
    [topAnchors[2], topAnchors[3], 0.14],
  ];
  for (const [a, b, sag] of pairs) {
    for (const dz of [-0.12, 0.12]) {
      const p0 = new THREE.Vector3(a.x, a.y, a.z + dz);
      const p2 = new THREE.Vector3(b.x, b.y, b.z + dz);
      const mid = new THREE.Vector3((a.x + b.x) * 0.5, (a.y + b.y) * 0.5 - sag, (a.z + b.z) * 0.5 + dz);
      const curve = new THREE.QuadraticBezierCurve3(p0, mid, p2);
      const wireGeom = new THREE.TubeGeometry(curve, 12, 0.0085, 4, false);
      root.add(new THREE.Mesh(wireGeom, new THREE.MeshBasicMaterial({ color: wireCol })));
    }
  }
}

/** Quán nước vỉa hè (ô dù, bàn thấp, ấm trà, 2 ghế nhựa con). */
function addTeaStall(root, x, z, umbrellaColor, yaw = 0) {
  const g = new THREE.Group();
  const y0 = terrainHeight(x, z);
  g.position.set(x, y0, z);
  g.rotation.y = yaw;

  // Tấm chiếu / nền đất gọn
  g.add(makeBox(0.54, 0.02, 0.44, '#C8BCA6', 0, 0.01, 0));

  // Bàn gỗ thấp + khay ấm trà
  g.add(makeBox(0.24, 0.03, 0.18, PALETTE_INK.arch.wood, 0, 0.14, 0));
  for (const sx of [-0.09, 0.09]) {
    for (const sz of [-0.06, 0.06]) {
      g.add(makeBox(0.025, 0.13, 0.025, PALETTE_INK.arch.wood, sx, 0.065, sz));
    }
  }
  // Ấm trà gốm + 2 chén
  g.add(makeCyl(0.024, 0.032, 0.045, 6, '#B85A42', -0.03, 0.175, 0));
  g.add(makeCyl(0.012, 0.012, 0.02, 5, '#EFE7D8', 0.04, 0.165, 0.03));
  g.add(makeCyl(0.012, 0.012, 0.02, 5, '#EFE7D8', 0.05, 0.165, -0.03));

  // 2 ghế nhựa con (xanh lam dịu / đỏ gạch trầm)
  const stoolCols = ['#4E7A9C', '#AE5242'];
  for (let i = 0; i < 2; i++) {
    const sx = i === 0 ? -0.20 : 0.20;
    const sz = i === 0 ? 0.05 : -0.04;
    g.add(makeBox(0.10, 0.022, 0.10, stoolCols[i], sx, 0.10, sz));
    g.add(makeBox(0.08, 0.09, 0.08, stoolCols[i], sx, 0.05, sz));
  }

  // Cây dù che nắng lệch góc bàn
  g.add(makeCyl(0.014, 0.016, 0.52, 5, '#7A5E4D', -0.08, 0.27, -0.06));
  const canopy = new THREE.Mesh(
    new THREE.ConeGeometry(0.32, 0.13, 8),
    new THREE.MeshBasicMaterial({ color: umbrellaColor }),
  );
  canopy.position.set(-0.08, 0.54, -0.06);
  g.add(canopy);

  root.add(g);
}

/** Xe máy số đỗ sát lề đường (low-poly gọn nhẹ). */
function addMotorbike(root, x, z, bodyColor, yaw = 0) {
  const g = new THREE.Group();
  const y0 = terrainHeight(x, z);
  g.position.set(x, y0, z);
  g.rotation.y = yaw;
  g.rotation.z = 0.09; // Nghiêng nhẹ trên chân chống

  const wheelCol = '#2C3544';
  const rimCol = '#B6BCC2';
  // 2 bánh xe (trước +X, sau -X)
  for (const wx of [-0.14, 0.14]) {
    g.add(makeCyl(0.075, 0.075, 0.042, 8, wheelCol, wx, 0.075, 0, Math.PI / 2, 0, 0));
    g.add(makeCyl(0.035, 0.035, 0.046, 6, rimCol, wx, 0.075, 0, Math.PI / 2, 0, 0));
  }
  // Khung sườn + yếm trước + chắn bùn
  g.add(makeBox(0.24, 0.08, 0.085, bodyColor, -0.02, 0.14, 0));
  g.add(makeBox(0.09, 0.15, 0.10, '#EFE7D8', 0.11, 0.18, 0, 0, 0, -0.25));
  // Yên xe dài nâu trầm
  g.add(makeBox(0.22, 0.045, 0.09, '#4D3B32', -0.05, 0.20, 0));
  // Cổ lái + ghi đông + đèn pha tròn
  g.add(makeCyl(0.016, 0.018, 0.14, 5, bodyColor, 0.12, 0.24, 0, 0, 0, 0.22));
  g.add(makeBox(0.03, 0.022, 0.18, '#3B4554', 0.11, 0.30, 0));
  g.add(makeBox(0.035, 0.04, 0.045, '#F5CA52', 0.15, 0.28, 0));

  root.add(g);
}

/** Dựng bụi cỏ vẽ chùm (3 lá nhọn chụm gốc) rải quanh mép các lô đất — chỉ 1 InstancedMesh. */
function buildLotGrassTufts() {
  // Tạo hình học 1 cụm cỏ 3 lá chéo nhau
  const tuftGroup = new THREE.Group();
  const bladeSpec = [
    { rx: 0.25, ry: 0.0, rz: 0.28, sx: 0.055, sy: 0.14, sz: 0.02 },
    { rx: -0.18, ry: 2.1, rz: 0.22, sx: 0.050, sy: 0.16, sz: 0.02 },
    { rx: 0.12, ry: 4.2, rz: -0.25, sx: 0.048, sy: 0.12, sz: 0.02 },
  ];
  const coneBase = new THREE.ConeGeometry(1, 1, 3);
  const positions = [];
  const normals = [];
  const tmpPos = new THREE.Vector3();
  const tmpNorm = new THREE.Vector3();
  const normMat = new THREE.Matrix3();

  for (const b of bladeSpec) {
    const m = new THREE.Mesh(coneBase.clone());
    m.scale.set(b.sx, b.sy, b.sz);
    m.rotation.set(b.rx, b.ry, b.rz);
    m.position.set(0, b.sy * 0.45, 0);
    m.updateMatrixWorld(true);
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry;
    const pAttr = g.attributes.position;
    if (!g.attributes.normal) g.computeVertexNormals();
    const nAttr = g.attributes.normal;
    normMat.getNormalMatrix(m.matrixWorld);
    for (let i = 0; i < pAttr.count; i++) {
      tmpPos.fromBufferAttribute(pAttr, i).applyMatrix4(m.matrixWorld);
      tmpNorm.fromBufferAttribute(nAttr, i).applyMatrix3(normMat).normalize();
      positions.push(tmpPos.x, tmpPos.y, tmpPos.z);
      normals.push(tmpNorm.x, tmpNorm.y, tmpNorm.z);
    }
    if (g !== m.geometry) g.dispose();
    m.geometry.dispose();
  }
  coneBase.dispose();
  tuftGroup.clear();

  const tuftGeom = new THREE.BufferGeometry();
  tuftGeom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  tuftGeom.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));

  // Rải chùm cỏ quanh mép trước/sau/góc các lô đất
  const spots = [];
  for (const tile of EDGE_TILES) {
    const p = lotPos(tile.index);
    const baseY = 0.082; // padH plus the tuft's small geometric overhang
    // 2–3 cụm cỏ mỗi lô tại mép rào sau & góc ngoài
    spots.push(
      { x: p.x - p.w * 0.42, y: baseY, z: p.z + p.d * 0.44, s: 0.95 + (tile.index % 3) * 0.14, ry: tile.index * 1.1 },
      { x: p.x + p.w * 0.41, y: baseY, z: p.z + p.d * 0.42, s: 0.85 + (tile.index % 2) * 0.18, ry: tile.index * 2.3 },
    );
    if (tile.index % 2 === 0) {
      spots.push({
        x: p.x - p.w * 0.44,
        y: baseY,
        z: p.z - p.d * 0.36,
        s: 0.82,
        ry: tile.index * 0.7 + 0.5,
      });
    }
  }

  const tuftMat = createCelMaterial({ color: '#FFFFFF', threshold: 0.10, shadowStrength: 0.55 });
  const inst = new THREE.InstancedMesh(tuftGeom, tuftMat, spots.length);
  inst.castShadow = true;
  inst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const cA = new THREE.Color(PALETTE_INK.foliage.olive);
  const cB = new THREE.Color(PALETTE_INK.foliage.sage);
  const cC = new THREE.Color(PALETTE_INK.foliage.highlight);

  spots.forEach((sp, i) => {
    dummy.position.set(sp.x, sp.y, sp.z);
    dummy.rotation.set(0, sp.ry, 0);
    dummy.scale.setScalar(sp.s);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
    inst.setColorAt(i, i % 3 === 0 ? cA : i % 3 === 1 ? cB : cC);
  });
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  inst.name = 'ink-lot-grass-tufts';
  return { inst, tuftGeom, tuftMat };
}

export function buildInkStreetProps() {
  const group = new THREE.Group();
  group.name = 'ink-street-props';

  const staticRoot = new THREE.Group();
  const sidewalkZ = ROAD_Z - ROAD_WIDTH * 0.5 - 0.42;

  // 1. Hàng cột điện có dây võng dọc vỉa hè
  addUtilityPoles(staticRoot);

  // 2. Hai quán nước vỉa hè (bên đông & bên tây sông)
  addTeaStall(staticRoot, 3.25, sidewalkZ - 0.08, '#AE5242', 0.12);
  addTeaStall(staticRoot, -3.55, sidewalkZ - 0.10, '#4E7A9C', -0.15);

  // 3. Hai xe máy đỗ sát lề đường
  addMotorbike(staticRoot, 4.10, sidewalkZ + 0.16, '#566B84', -0.22);
  addMotorbike(staticRoot, -2.55, sidewalkZ + 0.16, '#AE5242', 0.18);

  const mergedProps = mergeGroupToCelMesh(staticRoot, { threshold: 0.14, shadowStrength: 0.64 });
  mergedProps.name = 'ink-street-props-merged';
  group.add(mergedProps);

  // 4. Bụi cỏ vẽ chùm ở mép các lô đất
  const tufts = buildLotGrassTufts();
  group.add(tufts.inst);
  group.userData.layerCounts = { props: 8, grassTufts: tufts.inst.count };
  const sidewalkAnchors = [3.25, -3.55, 4.10, -2.55].map((x, i) => {
    const z = sidewalkZ + (i < 2 ? (i === 0 ? -0.08 : -0.10) : 0.16);
    return { x, z, bottom: terrainHeight(x, z) };
  });
  const poleZ = ROAD_Z - ROAD_WIDTH * 0.5 - 0.18;
  group.userData.groundAnchors = sidewalkAnchors.concat([-4.95, -1.95, 1.85, 4.75].map(x =>
    ({ x, z: poleZ, bottom: terrainHeight(x, poleZ) })));

  return {
    group,
    dispose() {
      mergedProps.geometry.dispose();
      mergedProps.material.dispose();
      tufts.tuftGeom.dispose();
      tufts.tuftMat.dispose();
    },
  };
}
