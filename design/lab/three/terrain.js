// Mặt đất liền một khối (heightmap thấp, chuyển tiếp cỏ–cát–lòng sông mượt, không cắt vuông).
import * as THREE from '../vendor/three/three.module.js';
import { PALETTE_VN } from './palette.js';
import { riverCenterX, riverHalfWidth, terrainHeight, ROAD_Z, LOT_Z } from './layout.js';

export const BOARD_MIN_X = -7.0;
export const BOARD_MAX_X = 7.2;
export const BOARD_MIN_Z = -4.6;
export const BOARD_MAX_Z = 5.95;

function lerpColor(cA, cB, t, out) {
  const k = Math.max(0, Math.min(1, t));
  return out.setRGB(
    cA.r + (cB.r - cA.r) * k,
    cA.g + (cB.g - cA.g) * k,
    cA.b + (cB.b - cA.b) * k,
  );
}

/** Dựng khối địa hình liền mạch kèm viền đế gỗ/đất sa bàn (2 draw calls). */
export function buildTerrain(gradientMap) {
  const group = new THREE.Group();
  group.name = 'terrain-group';

  const width = BOARD_MAX_X - BOARD_MIN_X;
  const depth = BOARD_MAX_Z - BOARD_MIN_Z;
  const segX = 112;
  const segZ = 84;

  const geom = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geom.rotateX(-Math.PI / 2);
  const cx = (BOARD_MIN_X + BOARD_MAX_X) / 2;
  const cz = (BOARD_MIN_Z + BOARD_MAX_Z) / 2;
  geom.translate(cx, 0, cz);

  const pos = geom.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const cGrassLight = new THREE.Color(PALETTE_VN.terrain.grassLight);
  const cGrassMid = new THREE.Color(PALETTE_VN.terrain.grassMid);
  const cGrassDark = new THREE.Color(PALETTE_VN.terrain.grassDark);
  const cHill = new THREE.Color(PALETTE_VN.terrain.hill);
  const cMountain = new THREE.Color(PALETTE_VN.terrain.mountain);
  const cSand = new THREE.Color(PALETTE_VN.terrain.sand);
  const cBank = new THREE.Color(PALETTE_VN.terrain.bank);
  const cBed = new THREE.Color(PALETTE_VN.terrain.riverBed);
  const cRoadMargin = new THREE.Color('#8CB95E');
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h = terrainHeight(x, z);
    pos.setY(i, h);

    const rx = riverCenterX(z);
    const rw = riverHalfWidth(z);
    const dRiver = Math.abs(x - rx);

    // Chuyển tiếp mượt cỏ -> bãi cát ven sông -> bờ đất -> lòng sông
    const patch = 0.5 + 0.5 * Math.sin(x * 0.72 + z * 0.45) * Math.cos(z * 0.68 - x * 0.31);
    lerpColor(cGrassMid, cGrassLight, patch * 0.85, tmp);

    // Vùng đồng bằng ven biển phía đông (x > 4.2, z < 1.8) hơi sáng ấm pha cát
    const eastBeach = Math.max(0, Math.min(1, (x - 4.4) / 2.2)) * Math.max(0, Math.min(1, (1.6 - z) / 2.8));
    if (eastBeach > 0) lerpColor(tmp, cSand, eastBeach * 0.48, tmp);

    // Dải cỏ phẳng gần đường & lô đất sáng dễ đọc
    const nearBelt = Math.max(0, 1 - Math.abs(z - (ROAD_Z + LOT_Z) * 0.5) / 2.1);
    if (nearBelt > 0) lerpColor(tmp, cRoadMargin, nearBelt * 0.35, tmp);

    // Đồi & sườn núi phía tây-bắc
    if (h > 0.14) {
      const ht = Math.min(1, (h - 0.14) / 0.55);
      lerpColor(tmp, cHill, ht * 0.75, tmp);
      if (h > 0.62) {
        const mt = Math.min(1, (h - 0.62) / 0.50);
        lerpColor(tmp, cMountain, mt * 0.65, tmp);
      }
    }

    // Chuyển tiếp bãi cát ven sông (dải mềm ~0.75 đơn vị quanh mép sông)
    if (dRiver < rw + 0.72) {
      const sandT = 1 - Math.max(0, Math.min(1, (dRiver - rw * 0.88) / 0.72));
      lerpColor(tmp, cSand, sandT * 0.82, tmp);
    }
    if (dRiver < rw + 0.12) {
      const bankT = 1 - Math.max(0, Math.min(1, (dRiver - rw * 0.62) / (rw * 0.38 + 0.12)));
      lerpColor(tmp, cBank, bankT * 0.78, tmp);
    }
    if (h < -0.18) {
      const bedT = Math.min(1, (-h - 0.18) / 0.30);
      lerpColor(tmp, cBed, bedT, tmp);
    }

    // Dải rìa tối nhẹ quanh chu vi sa bàn
    const edgeX = Math.max(0, Math.max(BOARD_MIN_X + 0.6 - x, x - (BOARD_MAX_X - 0.6))) / 0.6;
    const edgeZ = Math.max(0, Math.max(BOARD_MIN_Z + 0.6 - z, z - (BOARD_MAX_Z - 0.6))) / 0.6;
    const edge = Math.min(1, Math.max(edgeX, edgeZ));
    if (edge > 0 && h > -0.1) lerpColor(tmp, cGrassDark, edge * 0.28, tmp);

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geom.computeVertexNormals();

  const terrainMat = new THREE.MeshToonMaterial({
    vertexColors: true,
    gradientMap,
  });
  const terrainMesh = new THREE.Mesh(geom, terrainMat);
  terrainMesh.receiveShadow = true;
  terrainMesh.castShadow = false;
  terrainMesh.name = 'terrain-surface';
  group.add(terrainMesh);

  // Thành đế sa bàn (dạng phiến đất cắt gọn dày 0.92 đơn vị dưới mặt đất, tạo cảm giác mô hình sa bàn)
  const skirtBottom = -0.96;
  const skirtPositions = [];
  const skirtNormals = [];
  const skirtColors = [];

  const cSoilTop = new THREE.Color('#8E6A44');
  const cSoilBot = new THREE.Color('#5A3F29');

  function pushSkirtStrip(points, nx, ny, nz) {
    for (let i = 0; i < points.length - 1; i++) {
      const [x0, z0] = points[i];
      const [x1, z1] = points[i + 1];
      const y0 = terrainHeight(x0, z0);
      const y1 = terrainHeight(x1, z1);
      // 2 tam giác tạo hình thang bám khít đường cao độ mặt trên (kể cả chỗ lòng sông khoét xuống)
      const verts = [
        [x0, y0, z0, cSoilTop],
        [x0, skirtBottom, z0, cSoilBot],
        [x1, y1, z1, cSoilTop],
        [x1, y1, z1, cSoilTop],
        [x0, skirtBottom, z0, cSoilBot],
        [x1, skirtBottom, z1, cSoilBot],
      ];
      for (const [vx, vy, vz, col] of verts) {
        skirtPositions.push(vx, vy, vz);
        skirtNormals.push(nx, ny, nz);
        skirtColors.push(col.r, col.g, col.b);
      }
    }
  }

  const southPts = [];
  const northPts = [];
  for (let i = 0; i <= segX; i++) {
    const x = BOARD_MIN_X + (width * i) / segX;
    southPts.push([x, BOARD_MAX_Z]);
    northPts.push([BOARD_MAX_X - (width * i) / segX, BOARD_MIN_Z]);
  }
  const eastPts = [];
  const westPts = [];
  for (let i = 0; i <= segZ; i++) {
    const z = BOARD_MAX_Z - (depth * i) / segZ;
    eastPts.push([BOARD_MAX_X, z]);
    westPts.push([BOARD_MIN_X, BOARD_MIN_Z + (depth * i) / segZ]);
  }

  pushSkirtStrip(southPts, 0, 0, 1);
  pushSkirtStrip(eastPts, 1, 0, 0);
  pushSkirtStrip(northPts, 0, 0, -1);
  pushSkirtStrip(westPts, -1, 0, 0);

  const skirtGeom = new THREE.BufferGeometry();
  skirtGeom.setAttribute('position', new THREE.Float32BufferAttribute(skirtPositions, 3));
  skirtGeom.setAttribute('normal', new THREE.Float32BufferAttribute(skirtNormals, 3));
  skirtGeom.setAttribute('color', new THREE.Float32BufferAttribute(skirtColors, 3));
  const skirtMat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap });
  const skirtMesh = new THREE.Mesh(skirtGeom, skirtMat);
  skirtMesh.name = 'terrain-skirt';
  group.add(skirtMesh);

  return group;
}
