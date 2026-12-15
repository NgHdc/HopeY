// Builder thuần cho địa hình giấy ngà & đế bìa kraft 40 ô Phố Giấy (không DOM, không globals).
import * as THREE from '../../../vendor/three/three.module.js';
import { createCelMaterial } from '../../../src/render/three/ink.js';

export function buildClassicTerrain(palette, layout) {
  const P = palette.inkStyle;
  const celOpts = {
    litTint: new THREE.Color(P.light),
    shadowTint: new THREE.Color(P.shadow),
    deepTint: new THREE.Color(P.deepShadow),
  };
  const cel = (opts = {}) => createCelMaterial({ ...celOpts, ...opts });

  const group = new THREE.Group();
  group.name = 'classic-terrain';

  const { BOARD_MIN_X, BOARD_MAX_X, BOARD_MIN_Z, BOARD_MAX_Z, ROAD_HALF, WATER_Y } = layout;
  const width = BOARD_MAX_X - BOARD_MIN_X;
  const depth = BOARD_MAX_Z - BOARD_MIN_Z;
  const segX = 36;
  const segZ = 36;

  const geom = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geom.rotateX(-Math.PI / 2);
  geom.translate((BOARD_MIN_X + BOARD_MAX_X) / 2, 0, (BOARD_MIN_Z + BOARD_MAX_Z) / 2);

  const pos = geom.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cPaper = new THREE.Color(P.terrain.sand);
  const cGrassL = new THREE.Color(P.terrain.grassLight);
  const cHill = new THREE.Color(P.terrain.hill);
  const cBank = new THREE.Color(P.terrain.bank);
  const cMud = new THREE.Color(P.terrain.mudBank);
  const cBed = new THREE.Color(P.terrain.riverBed);
  const cEdge = new THREE.Color(P.terrain.grassDark);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h = layout.terrainHeight(x, z);
    pos.setY(i, h);

    const wm = layout.waterMargin(x, z);

    // Nền giấy ngà ấm chủ đạo, pha nhẹ mảng cỏ vàng-xô thơm kiểu sổ ký hoạ chiều muộn
    const patch = (0.5 + 0.5 * Math.sin(x * 0.52 + z * 0.34) * Math.cos(z * 0.46 - x * 0.28)) > 0.48 ? 0.78 : 0.44;
    tmp.copy(cGrassL).lerp(cPaper, patch * 0.70);

    // Vành phố 4 cạnh sáng màu giấy ngà ấm để toàn bộ 40 ô và lô đất thoáng, dễ đọc
    const distToRoad = Math.min(Math.abs(Math.abs(x) - ROAD_HALF), Math.abs(Math.abs(z) - ROAD_HALF));
    const townBelt = Math.max(0, 1 - distToRoad / 2.2);
    if (townBelt > 0) tmp.lerp(cPaper, townBelt * 0.82);

    if (h > 0.06) {
      tmp.lerp(cHill, Math.min(1, (h - 0.06) / 0.22) * 0.45);
    }
    if (wm < 0.55) {
      const bankT = 1 - Math.max(0, Math.min(1, wm / 0.55));
      tmp.lerp(cBank, bankT * 0.72);
    }
    // Chỉ nhuộm bùn/đáy sông ở hẳn dưới mặt nước thật để không bao giờ lộ vệt sẫm ở bờ hay đầu sông
    if (h < WATER_Y - 0.03) {
      const mudT = Math.max(0, Math.min(1, (WATER_Y - 0.03 - h) / 0.14));
      tmp.lerp(cMud, mudT * 0.65);
    }
    if (h < WATER_Y - 0.12) {
      const bedT = Math.max(0, Math.min(1, (WATER_Y - 0.12 - h) / 0.18));
      tmp.lerp(cBed, bedT * 0.85);
    }

    const edge = Math.min(1, Math.max(
      Math.max(0, Math.max(BOARD_MIN_X + 0.45 - x, x - (BOARD_MAX_X - 0.45))) / 0.45,
      Math.max(0, Math.max(BOARD_MIN_Z + 0.45 - z, z - (BOARD_MAX_Z - 0.45))) / 0.45,
    ));
    if (edge > 0 && h > -0.05) tmp.lerp(cEdge, edge * 0.14);

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geom.computeVertexNormals();
  const topMesh = new THREE.Mesh(geom, cel({ vertexColors: true, threshold: 0.08, shadowStrength: 0.50 }));
  topMesh.name = 'classic-terrain-top';
  topMesh.receiveShadow = true;
  group.add(topMesh);

  // Thành đế bìa giấy kraft ấm ôm kín 4 cạnh sa bàn
  const skirtBottom = -0.80;
  const sp = [], sn = [], sc = [];
  const cTop = new THREE.Color(P.terrain.soilTop);
  const cBot = new THREE.Color(P.terrain.soilBot);
  const cWaterCap = new THREE.Color(P.terrain.waterDeep);

  const pushStrip = (pts, nx, nz) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
      const y0 = layout.terrainHeight(x0, z0);
      const y1 = layout.terrainHeight(x1, z1);
      // Nếu mép sông cắt qua thành Nam, tô mặt cắt nước sạch dưới đường nước thay vì mảng bùn tối
      const isWaterCut = (y0 < WATER_Y - 0.02 || y1 < WATER_Y - 0.02);
      const topY0 = isWaterCut ? Math.max(y0, WATER_Y) : y0;
      const topY1 = isWaterCut ? Math.max(y1, WATER_Y) : y1;
      const colTop = isWaterCut ? cWaterCap : cTop;
      for (const [vx, vy, vz, c] of [
        [x0, topY0, z0, colTop], [x0, skirtBottom, z0, cBot], [x1, topY1, z1, colTop],
        [x1, topY1, z1, colTop], [x0, skirtBottom, z0, cBot], [x1, skirtBottom, z1, cBot],
      ]) {
        sp.push(vx, vy, vz);
        sn.push(nx, 0, nz);
        sc.push(c.r, c.g, c.b);
      }
    }
  };

  const south = [], north = [], east = [], west = [];
  for (let i = 0; i <= segX; i++) {
    south.push([BOARD_MIN_X + (width * i) / segX, BOARD_MAX_Z]);
    north.push([BOARD_MAX_X - (width * i) / segX, BOARD_MIN_Z]);
  }
  for (let i = 0; i <= segZ; i++) {
    east.push([BOARD_MAX_X, BOARD_MAX_Z - (depth * i) / segZ]);
    west.push([BOARD_MIN_X, BOARD_MIN_Z + (depth * i) / segZ]);
  }
  pushStrip(south, 0, 1);
  pushStrip(east, 1, 0);
  pushStrip(north, 0, -1);
  pushStrip(west, -1, 0);

  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  sg.setAttribute('normal', new THREE.Float32BufferAttribute(sn, 3));
  sg.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3));
  const skirtMesh = new THREE.Mesh(sg, cel({ vertexColors: true, threshold: 0.14 }));
  skirtMesh.name = 'classic-terrain-skirt';
  group.add(skirtMesh);

  // Viền mực xanh đen chạy quanh mép trên 4 cạnh sa bàn (8 tam giác, 1 draw call)
  const rimW = 0.075;
  const rimY = 0.016;
  const rp = [], rn = [], ri = [];
  const pushRim = (cx, cz, sx, sz) => {
    const n = rp.length / 3;
    const hx = sx * 0.5, hz = sz * 0.5;
    rp.push(cx - hx, rimY, cz - hz, cx + hx, rimY, cz - hz, cx + hx, rimY, cz + hz, cx - hx, rimY, cz + hz);
    rn.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0);
    ri.push(n, n + 2, n + 1, n, n + 3, n + 2);
  };
  pushRim(0, BOARD_MIN_Z + rimW * 0.5, width, rimW);
  const gapL = layout.BRIDGE_X - 0.58;
  const gapR = layout.BRIDGE_X + 0.58;
  pushRim((BOARD_MIN_X + gapL) * 0.5, BOARD_MAX_Z - rimW * 0.5, gapL - BOARD_MIN_X, rimW);
  pushRim((gapR + BOARD_MAX_X) * 0.5, BOARD_MAX_Z - rimW * 0.5, BOARD_MAX_X - gapR, rimW);
  pushRim(BOARD_MIN_X + rimW * 0.5, 0, rimW, depth);
  pushRim(BOARD_MAX_X - rimW * 0.5, 0, rimW, depth);
  const rimGeom = new THREE.BufferGeometry();
  rimGeom.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3));
  rimGeom.setAttribute('normal', new THREE.Float32BufferAttribute(rn, 3));
  rimGeom.setIndex(ri);
  const rimMesh = new THREE.Mesh(rimGeom, cel({ color: P.ink, threshold: -1.0, shadowStrength: 0.0 }));
  rimMesh.name = 'classic-board-ink-rim';
  rimMesh.castShadow = false;
  rimMesh.receiveShadow = false;
  group.add(rimMesh);

  // Bóng đổ phẳng sát cạnh đáy neo đế sa bàn xuống mặt trang sổ ký hoạ (2 tam giác, không tràn mép trên, nằm gọn trong khung đế)
  const shadowGeom = new THREE.PlaneGeometry(width, depth);
  shadowGeom.rotateX(-Math.PI / 2);
  const shadowMesh = new THREE.Mesh(
    shadowGeom,
    cel({ color: '#C9BBA0', threshold: -1.0, shadowStrength: 0.0, depthWrite: false }),
  );
  shadowMesh.name = 'classic-board-page-shadow';
  shadowMesh.position.set(0, skirtBottom - 0.16, 0);
  shadowMesh.renderOrder = -10;
  shadowMesh.castShadow = false;
  shadowMesh.receiveShadow = false;
  group.add(shadowMesh);

  return {
    group,
    skipInkMeshes: [shadowMesh],
    reportColors: [
      P.terrain.sand, P.terrain.grassLight, P.terrain.hill,
      P.terrain.bank, P.terrain.mudBank, P.terrain.soilTop, P.terrain.soilBot,
    ],
  };
}
