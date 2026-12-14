// Lớp Lô đất (nằm sát mép ngoài đường) và Nhà cấp 0–4 + Phố dựng voxel từ assets/stacks/out/house-*.png & hotel.png.
// Nguyên tắc (docs/ART_3D.md): nhà chỉ mọc trên lô, cấp 1–4 là thêm nhà trong lô, cấp phố là 1 khối lớn, không vượt khỏi lô.
import * as THREE from '../vendor/three/three.module.js';
import { PALETTE_VN, makeToonMaterial, tileColor } from './palette.js';
import { EDGE_TILES, lotPos } from './layout.js';
import { loadVoxelStrip } from './voxel.js';

const HOUSE_SPECS = [
  { id: 'house-1', url: '../../assets/stacks/out/house-1.png', w: 16, h: 18, count: 12 },
  { id: 'house-2', url: '../../assets/stacks/out/house-2.png', w: 16, h: 18, count: 16 },
  { id: 'house-3', url: '../../assets/stacks/out/house-3.png', w: 16, h: 18, count: 21 },
  { id: 'house-4', url: '../../assets/stacks/out/house-4.png', w: 18, h: 18, count: 26 },
  { id: 'hotel',   url: '../../assets/stacks/out/hotel.png',   w: 22, h: 22, count: 33 },
];

// Bố trí nhà trong 1 lô (w = 0.90, d = 1.16) sao cho mọi công trình luôn lọt gọn trong mép lô.
const LOT_SLOTS = {
  1: [
    { model: 'house-1', x: 0.0, z: 0.02, ry: 0, maxFoot: 0.56, targetH: 0.58 },
  ],
  2: [
    { model: 'house-1', x: -0.20, z: 0.06,  ry: 0, maxFoot: 0.36, targetH: 0.54 },
    { model: 'house-2', x: 0.20,  z: -0.04, ry: 0, maxFoot: 0.36, targetH: 0.62 },
  ],
  3: [
    { model: 'house-1', x: -0.21, z: -0.21, ry: 0, maxFoot: 0.35, targetH: 0.52 },
    { model: 'house-2', x: 0.21,  z: -0.20, ry: 0, maxFoot: 0.35, targetH: 0.60 },
    { model: 'house-3', x: 0.0,   z: 0.22,  ry: 0, maxFoot: 0.38, targetH: 0.72 },
  ],
  4: [
    { model: 'house-1', x: -0.21, z: -0.23, ry: 0, maxFoot: 0.35, targetH: 0.52 },
    { model: 'house-2', x: 0.21,  z: -0.23, ry: 0, maxFoot: 0.35, targetH: 0.60 },
    { model: 'house-3', x: -0.21, z: 0.22,  ry: 0, maxFoot: 0.35, targetH: 0.70 },
    { model: 'house-4', x: 0.21,  z: 0.22,  ry: 0, maxFoot: 0.36, targetH: 0.78 },
  ],
  5: [
    // Cấp phố: 1 khối lớn (~1.18 ô cao, nằm gọn trong lô)
    { model: 'hotel', x: 0.0, z: 0.0, ry: 0, maxFoot: 0.74, targetH: 1.18 },
  ],
};

function createSpecialLotDecor(tile, p, gradientMap) {
  const g = new THREE.Group();
  const baseY = 0.065;

  if (tile.type === 'corner' && tile.key === 'home') {
    // Cổng làng nhỏ sơn đỏ son – mái vàng (<= 0.65 ô)
    const pillarMat = makeToonMaterial('#C93420', gradientMap);
    const roofMat = makeToonMaterial('#F5B71A', gradientMap);
    const colGeom = new THREE.BoxGeometry(0.09, 0.44, 0.09);
    for (const sx of [-0.30, 0.30]) {
      const col = new THREE.Mesh(colGeom, pillarMat);
      col.position.set(sx, baseY + 0.22, -0.18);
      col.castShadow = true;
      col.receiveShadow = true;
      g.add(col);
    }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.09, 0.14), pillarMat);
    beam.position.set(0, baseY + 0.44, -0.18);
    beam.castShadow = true;
    g.add(beam);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.08, 0.22), roofMat);
    roof.position.set(0, baseY + 0.52, -0.18);
    roof.castShadow = true;
    g.add(roof);
  } else if (tile.type === 'station') {
    // Mái nhà ga nhỏ + 2 thanh ray ngắn
    const railMat = makeToonMaterial('#4B5568', gradientMap);
    const roofMat = makeToonMaterial('#344678', gradientMap);
    const wallMat = makeToonMaterial('#F5E6C4', gradientMap);
    for (const rz of [-0.28, -0.10]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.025, 0.035), railMat);
      rail.position.set(0, baseY + 0.015, rz);
      g.add(rail);
    }
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.30, 0.34), wallMat);
    cabin.position.set(0, baseY + 0.15, 0.18);
    cabin.castShadow = true;
    cabin.receiveShadow = true;
    g.add(cabin);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.09, 0.46), roofMat);
    canopy.position.set(0, baseY + 0.34, 0.14);
    canopy.castShadow = true;
    g.add(canopy);
  } else if (tile.type === 'tax') {
    // Bốt thu phí nhỏ + thanh chắn đỏ trắng
    const booth = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.32, 0.28),
      makeToonMaterial('#B83B64', gradientMap),
    );
    booth.position.set(-0.20, baseY + 0.16, 0.04);
    booth.castShadow = true;
    g.add(booth);
    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.06, 0.34),
      makeToonMaterial('#FFF6DC', gradientMap),
    );
    cap.position.set(-0.20, baseY + 0.34, 0.04);
    cap.castShadow = true;
    g.add(cap);
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.04, 0.04),
      makeToonMaterial('#F5B71A', gradientMap),
    );
    bar.position.set(0.14, baseY + 0.19, -0.22);
    bar.rotation.z = 0.25;
    bar.castShadow = true;
    g.add(bar);
  } else if (tile.type === 'card') {
    // Cây đèn lồng Vận mệnh + bồn hoa nhỏ
    const post = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.42, 0.06),
      makeToonMaterial('#6E472B', gradientMap),
    );
    post.position.set(0, baseY + 0.21, 0);
    post.castShadow = true;
    g.add(post);
    const lantern = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.18, 0.16),
      makeToonMaterial('#F5B71A', gradientMap),
    );
    lantern.position.set(0, baseY + 0.46, 0);
    lantern.castShadow = true;
    g.add(lantern);
  } else if (tile.type === 'corner' && tile.key === 'jail') {
    // Khung tường đá nhỏ + song sắt
    const wallMat = makeToonMaterial('#6E7484', gradientMap);
    const barMat = makeToonMaterial('#2A3245', gradientMap);
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.36, 0.10), wallMat);
    backWall.position.set(0, baseY + 0.18, 0.24);
    backWall.castShadow = true;
    g.add(backWall);
    const barGeom = new THREE.BoxGeometry(0.04, 0.36, 0.04);
    for (let k = -2; k <= 2; k++) {
      const bar = new THREE.Mesh(barGeom, barMat);
      bar.position.set(k * 0.15, baseY + 0.18, -0.14);
      bar.castShadow = true;
      g.add(bar);
    }
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.05, 0.06), barMat);
    topBar.position.set(0, baseY + 0.37, -0.14);
    g.add(topBar);
  }
  return g;
}

export function buildLotsLayer(gradientMap) {
  const group = new THREE.Group();
  group.name = 'lots-layer';

  const padMat = makeToonMaterial(PALETTE_VN.terrain.lotBase, gradientMap);
  const borderMat = makeToonMaterial(PALETTE_VN.terrain.lotBorder, gradientMap);
  const stripMatBase = makeToonMaterial('#FFFFFF', gradientMap);
  const postMat = makeToonMaterial('#7C5A38', gradientMap);
  const voxelMat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap });

  const lotRecords = [];
  const pickTargets = [];
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const flagPoleGeom = new THREE.BoxGeometry(0.035, 0.34, 0.035);
  const flagClothGeom = new THREE.BoxGeometry(0.16, 0.10, 0.025);

  const padH = 0.065;
  const dummy = new THREE.Object3D();

  // Gom nền lô, viền lô, dải màu quận và cọc rào vào InstancedMesh (4 draw calls thay cho ~65!)
  const padInst = new THREE.InstancedMesh(unitBox, padMat, EDGE_TILES.length);
  padInst.receiveShadow = true;
  padInst.castShadow = true;
  const rimInst = new THREE.InstancedMesh(unitBox, borderMat, EDGE_TILES.length);
  rimInst.receiveShadow = true;
  const stripInst = new THREE.InstancedMesh(unitBox, stripMatBase, EDGE_TILES.length);
  stripInst.receiveShadow = true;

  const buildableCount = EDGE_TILES.filter(t => t.buildable).length;
  const postInst = new THREE.InstancedMesh(unitBox, postMat, buildableCount * 4);
  postInst.castShadow = true;
  let postIdx = 0;

  EDGE_TILES.forEach((tile, idx) => {
    const p = lotPos(tile.index);
    const lotGroup = new THREE.Group();
    lotGroup.position.set(p.x, 0, p.z);
    lotGroup.name = `lot-${tile.index}`;

    dummy.position.set(p.x, padH * 0.5, p.z);
    dummy.scale.set(p.w, padH, p.d);
    dummy.updateMatrix();
    padInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(p.x, 0.015, p.z);
    dummy.scale.set(p.w + 0.05, 0.03, p.d + 0.05);
    dummy.updateMatrix();
    rimInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(p.x, padH + 0.009, p.z - p.d * 0.5 + 0.06);
    dummy.scale.set(p.w - 0.06, 0.018, 0.08);
    dummy.updateMatrix();
    stripInst.setMatrixAt(idx, dummy.matrix);
    stripInst.setColorAt(idx, new THREE.Color(tileColor(tile)));

    // Hộp pick nhẹ vô hình dùng raycast cho từng lô (không tốn draw call vì visible=false chỉ dùng kiểm raycast khi cần, hoặc pick qua padInst instanceId!)
    if (tile.buildable) {
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          dummy.position.set(
            p.x + sx * (p.w * 0.5 - 0.05),
            padH + 0.07,
            p.z + sz * (p.d * 0.5 - 0.05),
          );
          dummy.scale.set(0.055, 0.14, 0.055);
          dummy.updateMatrix();
          postInst.setMatrixAt(postIdx++, dummy.matrix);
        }
      }
    } else {
      lotGroup.add(createSpecialLotDecor(tile, p, gradientMap));
    }

    // Cờ báo chủ sở hữu cắm ở góc lô
    const flagGroup = new THREE.Group();
    flagGroup.position.set(p.w * 0.5 - 0.09, padH, -p.d * 0.5 + 0.12);
    flagGroup.visible = false;
    const pole = new THREE.Mesh(flagPoleGeom, postMat);
    pole.position.y = 0.17;
    pole.castShadow = true;
    const clothMat = makeToonMaterial('#C93420', gradientMap);
    const cloth = new THREE.Mesh(flagClothGeom, clothMat);
    cloth.position.set(0.085, 0.28, 0);
    cloth.castShadow = true;
    flagGroup.add(pole, cloth);
    lotGroup.add(flagGroup);

    const housesGroup = new THREE.Group();
    housesGroup.position.y = padH;
    lotGroup.add(housesGroup);

    group.add(lotGroup);
    lotRecords.push({
      tile,
      pos: p,
      lotGroup,
      housesGroup,
      flagGroup,
      clothMat,
      level: 0,
      ownerColor: null,
      popAnim: 1,
    });
  });

  padInst.instanceMatrix.needsUpdate = true;
  rimInst.instanceMatrix.needsUpdate = true;
  stripInst.instanceMatrix.needsUpdate = true;
  if (stripInst.instanceColor) stripInst.instanceColor.needsUpdate = true;
  postInst.instanceMatrix.needsUpdate = true;
  padInst.userData.isLotPadInst = true;
  pickTargets.push(padInst);
  group.add(padInst, rimInst, stripInst, postInst);

  // Nạp bất đồng bộ 5 mẫu nhà voxel từ assets/stacks/out/*.png
  const voxelModels = new Map();
  let pendingLevels = null;

  const readyPromise = Promise.all(
    HOUSE_SPECS.map(async spec => {
      const built = await loadVoxelStrip(spec.url, {
        w: spec.w,
        h: spec.h,
        count: spec.count,
        voxelSize: 0.04,
        verticalScale: 0.92,
      });
      voxelModels.set(spec.id, built);
    }),
  ).then(() => {
    if (pendingLevels) {
      applyHouses(pendingLevels);
      pendingLevels = null;
    }
  });

  function rebuildLotHouses(rec, nextLevel) {
    while (rec.housesGroup.children.length > 0) {
      rec.housesGroup.remove(rec.housesGroup.children[0]);
    }
    rec.level = nextLevel;
    if (nextLevel <= 0 || !rec.tile.buildable) return;
    const slots = LOT_SLOTS[Math.min(5, nextLevel)];
    if (!slots) return;

    for (const slot of slots) {
      const model = voxelModels.get(slot.model);
      if (!model) continue;
      const mesh = new THREE.Mesh(model.geometry, voxelMat);
      // Tính tỉ lệ vừa khít: đảm bảo không vượt chiều rộng/sâu lô VÀ đúng thước đo chiều cao
      const scaleH = slot.targetH / Math.max(0.01, model.size.y);
      const maxXZ = Math.max(model.size.x, model.size.z);
      const scaleFoot = slot.maxFoot / Math.max(0.01, maxXZ);
      const s = Math.min(scaleH, scaleFoot);
      mesh.scale.set(s, scaleH * 0.85 + s * 0.15, s);
      mesh.position.set(slot.x, 0, slot.z);
      mesh.rotation.y = slot.ry;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData.tileIndex = rec.tile.index;
      rec.housesGroup.add(mesh);
    }
    rec.popAnim = 0.01;
  }

  function applyHouses(housesArr) {
    if (voxelModels.size < HOUSE_SPECS.length) {
      pendingLevels = [...housesArr];
      return;
    }
    for (let i = 0; i < lotRecords.length; i++) {
      const lv = Math.max(0, Math.min(5, Number(housesArr[i]) || 0));
      if (lotRecords[i].level !== lv) {
        rebuildLotHouses(lotRecords[i], lv);
      }
    }
  }

  function applyOwners(ownerArr, playersArr) {
    for (let i = 0; i < lotRecords.length; i++) {
      const rec = lotRecords[i];
      const seat = ownerArr[i];
      const color = seat != null && playersArr[seat] ? playersArr[seat].color : null;
      if (rec.ownerColor === color) continue;
      rec.ownerColor = color;
      if (color) {
        rec.clothMat.color.set(color);
        rec.flagGroup.visible = true;
      } else {
        rec.flagGroup.visible = false;
      }
    }
  }

  function tick(dt) {
    for (const rec of lotRecords) {
      if (rec.popAnim < 1) {
        rec.popAnim = Math.min(1, rec.popAnim + dt * 5.2);
        // Overshoot nhẹ tạo cảm giác nhà bật mọc lên vui mắt
        const t = rec.popAnim;
        const ease = 1 + Math.sin(t * Math.PI) * 0.18 * (1 - t);
        const sy = Math.min(1.12, t * 1.12) * ease;
        rec.housesGroup.scale.set(0.85 + 0.15 * t, Math.max(0.05, sy), 0.85 + 0.15 * t);
      } else if (rec.housesGroup.scale.y !== 1) {
        rec.housesGroup.scale.set(1, 1, 1);
      }
    }
  }

  function dispose() {
    unitBox.dispose();
    flagPoleGeom.dispose();
    flagClothGeom.dispose();
    voxelMat.dispose();
  }

  return {
    group,
    pickTargets,
    ready: readyPromise,
    applyHouses,
    applyOwners,
    tick,
    dispose,
  };
}
