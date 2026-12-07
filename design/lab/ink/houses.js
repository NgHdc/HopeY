// 3 mẫu nhà low-poly Việt Nam (cấp 1, cấp 3, phố) + cờ chủ sở hữu + công trình ô đặc biệt cho S1.
// Thước đo (docs/NEXT_RELEASE.md mục 4.2): nhà cấp 1 ~0.60 ô, cấp 3 ~0.88 ô, phố ~1.28 ô (≤ 1.3 ô), lọt gọn trong lô 0.90 × 1.16.
import * as THREE from '../vendor/three/three.module.js';
import { EDGE_TILES, lotPos } from '../three/layout.js';
import { PALETTE_INK, createCelMaterial, mergeGroupToCelMesh } from './inkShader.js';
import { loadStackPaperAsset } from './stackMesh.js';

const STACK_HOUSE_SPEC = {
  1: { id: 'house-1', width: 0.62, maxH: 0.62 },
  2: { id: 'house-2', width: 0.66, maxH: 0.74 },
  3: { id: 'house-3', width: 0.70, maxH: 0.90 },
  4: { id: 'house-4', width: 0.74, maxH: 1.06 },
  5: { id: 'hotel',   width: 0.80, maxH: 1.28 },
};

/** Tạo mái dốc 2 chiều (hình lăng trụ tam giác) hướng theo trục X hoặc Z. */
function makeGableRoof(width, height, depth, mat) {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(width / 2, 0);
  shape.lineTo(0, height);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  geom.translate(0, 0, -depth / 2);
  geom.computeVertexNormals();
  const mesh = new THREE.Mesh(geom, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function makeBox(w, h, d, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function createSharedArchMaterials() {
  return {
    roofRed: createCelMaterial({ color: PALETTE_INK.arch.roofRed, threshold: 0.14 }),
    roofWarm: createCelMaterial({ color: PALETTE_INK.arch.roofWarm, threshold: 0.14 }),
    roofBlue: createCelMaterial({ color: PALETTE_INK.arch.roofBlue, threshold: 0.14 }),
    wallCream: createCelMaterial({ color: PALETTE_INK.arch.wallCream, threshold: 0.12 }),
    wallOchre: createCelMaterial({ color: PALETTE_INK.arch.wallOchre, threshold: 0.12 }),
    wallSage: createCelMaterial({ color: PALETTE_INK.arch.wallSage, threshold: 0.12 }),
    wood: createCelMaterial({ color: PALETTE_INK.arch.wood, threshold: 0.16 }),
    window: createCelMaterial({ color: PALETTE_INK.arch.window, threshold: 0.18 }),
    gold: createCelMaterial({ color: PALETTE_INK.arch.gold, threshold: 0.12 }),
    stone: createCelMaterial({ color: PALETTE_INK.arch.bridgePier, threshold: 0.14 }),
    accent: createCelMaterial({ color: PALETTE_INK.accent, threshold: 0.14 }),
    leaf: createCelMaterial({ color: PALETTE_INK.foliage.sage, threshold: 0.14 }),
  };
}

/** Mẫu 1: Nhà cấp 1 — nhà mái ngói 1 tầng ấm cúng (~0.60 ô cao). */
function buildHouseLv1(M) {
  const g = new THREE.Group();
  // Nền gạch
  g.add(makeBox(0.56, 0.05, 0.52, M.stone, 0, 0.025, 0.02));
  // Thân nhà kem ấm
  g.add(makeBox(0.48, 0.30, 0.42, M.wallCream, 0, 0.20, 0.04));
  // Mái ngói đỏ dốc 2 chiều
  const roof = makeGableRoof(0.58, 0.23, 0.50, M.roofRed);
  roof.position.set(0, 0.35, 0.04);
  g.add(roof);
  // Sống nóc vàng đất
  g.add(makeBox(0.05, 0.04, 0.52, M.wallOchre, 0, 0.58, 0.04));
  // Mái hiên trước
  const awning = makeBox(0.42, 0.03, 0.16, M.roofWarm, 0, 0.25, -0.22);
  awning.rotation.x = 0.22;
  g.add(awning);
  // Cửa gỗ + 2 cửa sổ
  g.add(makeBox(0.13, 0.20, 0.03, M.wood, 0, 0.15, -0.175));
  g.add(makeBox(0.10, 0.10, 0.03, M.window, -0.15, 0.21, -0.175));
  g.add(makeBox(0.10, 0.10, 0.03, M.window, 0.15, 0.21, -0.175));
  // Bụi cây nhỏ góc hiên
  const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.075, 1), M.leaf);
  bush.position.set(-0.22, 0.09, -0.20);
  bush.castShadow = true;
  g.add(bush);
  return mergeGroupToCelMesh(g);
}

/** Mẫu 2: Nhà cấp 3 — cụm nhà ống 2 tầng có ban công + nhà kề bên (~0.88 ô cao). */
function buildHouseLv3(M) {
  const g = new THREE.Group();
  // Nền lát sân
  g.add(makeBox(0.76, 0.05, 0.86, M.stone, 0, 0.025, 0.02));

  // Nhà ống chính 2 tầng (bên trái-sau)
  g.add(makeBox(0.42, 0.32, 0.52, M.wallOchre, -0.13, 0.21, 0.06));
  g.add(makeBox(0.42, 0.30, 0.48, M.wallCream, -0.13, 0.52, 0.08));
  // Ban công nhô ra phía đường (-Z)
  g.add(makeBox(0.44, 0.04, 0.16, M.stone, -0.13, 0.38, -0.20));
  g.add(makeBox(0.44, 0.09, 0.03, M.wood, -0.13, 0.44, -0.27));
  // Mái ngói đỏ trên tầng 2
  const roofMain = makeGableRoof(0.50, 0.21, 0.56, M.roofRed);
  roofMain.position.set(-0.13, 0.67, 0.08);
  g.add(roofMain);
  // Cửa & cửa sổ nhà chính
  g.add(makeBox(0.14, 0.22, 0.03, M.wood, -0.13, 0.16, -0.205));
  g.add(makeBox(0.11, 0.13, 0.03, M.window, -0.22, 0.53, -0.165));
  g.add(makeBox(0.11, 0.13, 0.03, M.window, -0.04, 0.53, -0.165));

  // Nhà phụ 1 tầng sát bên phải
  g.add(makeBox(0.28, 0.28, 0.42, M.wallSage, 0.21, 0.19, 0.10));
  const roofSide = makeGableRoof(0.34, 0.16, 0.48, M.roofWarm);
  roofSide.position.set(0.21, 0.33, 0.10);
  g.add(roofSide);
  g.add(makeBox(0.10, 0.18, 0.03, M.wood, 0.21, 0.14, -0.115));

  // Cây nhỏ góc sân
  const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.085, 1), M.leaf);
  bush.position.set(0.25, 0.11, -0.24);
  bush.castShadow = true;
  g.add(bush);
  return mergeGroupToCelMesh(g);
}

/** Mẫu 3: Phố (cấp 5) — tòa nhà phố cổ / khách sạn 3 tầng mái ngói giật cấp (~1.28 ô cao). */
function buildHousePho(M) {
  const g = new THREE.Group();
  // Đế bậc tam cấp
  g.add(makeBox(0.80, 0.06, 0.94, M.stone, 0, 0.03, 0));

  // Tầng 1 (mặt tiền thương mại)
  g.add(makeBox(0.72, 0.34, 0.78, M.wallOchre, 0, 0.23, 0.03));
  // Mái hiên mặt tiền + biển hiệu vàng
  const canopy = makeBox(0.76, 0.045, 0.18, M.accent, 0, 0.37, -0.40);
  canopy.rotation.x = 0.2;
  g.add(canopy);
  g.add(makeBox(0.46, 0.10, 0.04, M.gold, 0, 0.44, -0.37));
  // Cửa lớn mặt tiền + 2 cửa bên
  g.add(makeBox(0.22, 0.24, 0.03, M.wood, 0, 0.18, -0.365));
  g.add(makeBox(0.13, 0.16, 0.03, M.window, -0.23, 0.20, -0.365));
  g.add(makeBox(0.13, 0.16, 0.03, M.window, 0.23, 0.20, -0.365));

  // Tầng 2 (tường kem + ban công rộng)
  g.add(makeBox(0.66, 0.32, 0.70, M.wallCream, 0, 0.56, 0.04));
  g.add(makeBox(0.70, 0.04, 0.14, M.stone, 0, 0.42, -0.34));
  g.add(makeBox(0.70, 0.09, 0.03, M.wood, 0, 0.48, -0.40));
  for (const wx of [-0.20, 0, 0.20]) {
    g.add(makeBox(0.11, 0.14, 0.03, M.window, wx, 0.58, -0.315));
  }

  // Mái ngói giật cấp tầng 2
  const midRoof = makeBox(0.76, 0.06, 0.78, M.roofRed, 0, 0.73, 0.04);
  g.add(midRoof);

  // Tầng 3 thu gọn + mái ngói chóp nhọn
  g.add(makeBox(0.50, 0.26, 0.52, M.wallSage, 0, 0.89, 0.04));
  for (const wx of [-0.12, 0.12]) {
    g.add(makeBox(0.10, 0.12, 0.03, M.window, wx, 0.90, -0.225));
  }
  const topRoof = makeGableRoof(0.60, 0.24, 0.62, M.roofRed);
  topRoof.position.set(0, 1.02, 0.04);
  g.add(topRoof);
  // Nóc chóp vàng
  g.add(makeBox(0.06, 0.05, 0.64, M.gold, 0, 1.26, 0.04));

  // 2 đèn lồng đỏ treo hiên
  for (const lx of [-0.30, 0.30]) {
    const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.05, 0), M.accent);
    lantern.position.set(lx, 0.31, -0.44);
    g.add(lantern);
  }
  return mergeGroupToCelMesh(g);
}

/** Công trình trang trí low-poly trên các ô không xây nhà (cổng Xuất phát, ga, thu phí, đèn lồng, tù). */
function buildSpecialLotProp(tile, M) {
  const g = new THREE.Group();
  if (tile.type === 'corner' && tile.key === 'home') {
    // Cổng làng sơn son mái ngói vàng
    for (const sx of [-0.30, 0.30]) g.add(makeBox(0.09, 0.44, 0.09, M.accent, sx, 0.22, -0.18));
    g.add(makeBox(0.76, 0.09, 0.14, M.accent, 0, 0.44, -0.18));
    const roof = makeGableRoof(0.90, 0.15, 0.26, M.gold);
    roof.position.set(0, 0.48, -0.18);
    g.add(roof);
  } else if (tile.type === 'station') {
    // Nhà ga mái vòm xanh + ray
    for (const rz of [-0.28, -0.12]) g.add(makeBox(0.72, 0.025, 0.035, M.window, 0, 0.015, rz));
    g.add(makeBox(0.56, 0.30, 0.34, M.wallCream, 0, 0.15, 0.16));
    const roof = makeGableRoof(0.66, 0.16, 0.44, M.roofBlue);
    roof.position.set(0, 0.30, 0.16);
    g.add(roof);
  } else if (tile.type === 'tax') {
    g.add(makeBox(0.28, 0.32, 0.28, M.accent, -0.20, 0.16, 0.04));
    const cap = makeGableRoof(0.36, 0.11, 0.36, M.wallCream);
    cap.position.set(-0.20, 0.32, 0.04);
    g.add(cap);
    const bar = makeBox(0.46, 0.04, 0.04, M.gold, 0.14, 0.19, -0.20);
    bar.rotation.z = 0.25;
    g.add(bar);
  } else if (tile.type === 'card') {
    g.add(makeBox(0.06, 0.40, 0.06, M.wood, 0, 0.20, 0));
    const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), M.gold);
    lantern.position.set(0, 0.46, 0);
    lantern.castShadow = true;
    g.add(lantern);
  } else if (tile.type === 'corner' && tile.key === 'jail') {
    g.add(makeBox(0.76, 0.36, 0.10, M.stone, 0, 0.18, 0.24));
    for (let k = -2; k <= 2; k++) g.add(makeBox(0.035, 0.36, 0.035, M.window, k * 0.15, 0.18, -0.14));
    g.add(makeBox(0.76, 0.05, 0.06, M.window, 0, 0.37, -0.14));
  }
  return mergeGroupToCelMesh(g);
}

export function buildInkHousesLayer(padH = 0.06) {
  const group = new THREE.Group();
  group.name = 'ink-houses-layer';

  const M = createSharedArchMaterials();
  const poleGeom = new THREE.CylinderGeometry(0.018, 0.02, 0.36, 6);
  const clothGeom = new THREE.BoxGeometry(0.16, 0.10, 0.022);

  let houseStyle = 'stack'; // 'stack' | 'lowpoly' | 'compare'
  const stackHouseAssets = new Map();

  const ready = Promise.all(
    Object.entries(STACK_HOUSE_SPEC).map(async ([lvKey, spec]) => {
      const asset = await loadStackPaperAsset(spec.id, {
        maxTriangles: 4000,
        targetWidth: spec.width,
      });
      stackHouseAssets.set(Number(lvKey), asset);
    }),
  ).then(() => {
    if (houseStyle !== 'lowpoly') {
      for (const rec of records) {
        if (rec.level > 0) rebuildLot(rec, rec.level);
      }
    }
  });

  function buildLowpolyForLevel(lv) {
    if (lv === 1) return buildHouseLv1(M);
    if (lv === 2) {
      const g = new THREE.Group();
      const a = buildHouseLv1(M);
      a.scale.setScalar(0.76);
      a.position.set(-0.18, 0, 0.04);
      const b = buildHouseLv1(M);
      b.scale.set(0.76, 0.92, 0.76);
      b.position.set(0.19, 0, -0.04);
      g.add(a, b);
      return g;
    }
    if (lv === 3 || lv === 4) return buildHouseLv3(M);
    return buildHousePho(M);
  }

  function buildStackForLevel(lv) {
    const asset = stackHouseAssets.get(lv);
    if (!asset) return buildLowpolyForLevel(lv);
    const spec = STACK_HOUSE_SPEC[lv];
    const mesh = new THREE.Mesh(asset.geometry, asset.material);
    mesh.name = `stack-house-lv${lv}`;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const horizMax = Math.max(asset.size.x, asset.size.z, 0.01);
    let s = spec.width / horizMax;
    if (asset.size.y * s > spec.maxH) {
      s = spec.maxH / asset.size.y;
    }
    mesh.scale.setScalar(s);
    return mesh;
  }

  const records = EDGE_TILES.map(tile => {
    const p = lotPos(tile.index);
    const lotRoot = new THREE.Group();
    lotRoot.position.set(p.x, padH, p.z);
    lotRoot.name = `ink-lot-content-${tile.index}`;

    if (!tile.buildable) {
      lotRoot.add(buildSpecialLotProp(tile, M));
    }

    // Cờ chủ sở hữu cắm góc lô
    const flagGroup = new THREE.Group();
    flagGroup.position.set(p.w * 0.5 - 0.10, 0, -p.d * 0.5 + 0.12);
    flagGroup.visible = false;
    const pole = new THREE.Mesh(poleGeom, M.wood);
    pole.position.y = 0.18;
    pole.castShadow = true;
    const clothMat = createCelMaterial({ color: '#C94432', threshold: 0.12 });
    const cloth = new THREE.Mesh(clothGeom, clothMat);
    cloth.position.set(0.085, 0.29, 0);
    cloth.castShadow = true;
    flagGroup.add(pole, cloth);
    lotRoot.add(flagGroup);

    const housesGroup = new THREE.Group();
    lotRoot.add(housesGroup);
    group.add(lotRoot);

    return {
      tile,
      lotRoot,
      housesGroup,
      flagGroup,
      clothMat,
      level: 0,
      ownerColor: null,
      popAnim: 1,
    };
  });

  function rebuildLot(rec, nextLevel) {
    while (rec.housesGroup.children.length > 0) {
      rec.housesGroup.remove(rec.housesGroup.children[0]);
    }
    rec.level = nextLevel;
    if (nextLevel <= 0 || !rec.tile.buildable) return;

    if (houseStyle === 'stack') {
      rec.housesGroup.add(buildStackForLevel(nextLevel));
    } else if (houseStyle === 'compare') {
      // Đặt nhà giấy cắt lớp (trái) cạnh nhà low-poly (phải) ngay trên cùng lô để so trực tiếp
      const stackObj = buildStackForLevel(nextLevel);
      stackObj.scale.multiplyScalar(0.64);
      stackObj.position.set(-0.21, 0, 0.04);

      const lowObj = buildLowpolyForLevel(nextLevel);
      lowObj.scale.multiplyScalar(0.62);
      lowObj.position.set(0.21, 0, -0.04);

      rec.housesGroup.add(stackObj, lowObj);
    } else {
      rec.housesGroup.add(buildLowpolyForLevel(nextLevel));
    }
    rec.popAnim = 0.01;
  }

  function setStyle(nextStyle) {
    const norm = nextStyle === 'lowpoly' || nextStyle === 'compare' ? nextStyle : 'stack';
    if (houseStyle === norm) return;
    houseStyle = norm;
    for (const rec of records) {
      if (rec.level > 0) rebuildLot(rec, rec.level);
    }
  }

  function applyHouses(housesArr) {
    if (!Array.isArray(housesArr)) return;
    for (let i = 0; i < records.length; i++) {
      const lv = Math.max(0, Math.min(5, Number(housesArr[i]) || 0));
      if (records[i].level !== lv) rebuildLot(records[i], lv);
    }
  }

  function applyOwners(ownerArr, playersArr) {
    if (!Array.isArray(ownerArr) || !Array.isArray(playersArr)) return;
    for (let i = 0; i < records.length; i++) {
      const rec = records[i];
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
    for (const rec of records) {
      if (rec.popAnim < 1) {
        rec.popAnim = Math.min(1, rec.popAnim + dt * 5.2);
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
    poleGeom.dispose();
    clothGeom.dispose();
  }

  return { group, ready, applyHouses, applyOwners, setStyle, tick, dispose };
}
