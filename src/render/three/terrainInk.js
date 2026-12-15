// Địa hình liền khối, đường, 11 ô phiến đá vẽ mực, dòng sông và cầu nhỏ cho style nét mực S1.
// Tái sử dụng hoàn toàn tọa độ bố cục từ A20 (./scenicLayout.js).
import * as THREE from '../../../vendor/three/three.module.js';
import {
  EDGE_TILES,
  ROAD_Z,
  ROAD_WIDTH,
  LOT_Z,
  TILE_XS,
  BRIDGE_X,
  tilePos,
  lotPos,
  riverCenterX,
  riverHalfWidth,
  terrainHeight,
} from './scenicLayout.js';
import { BOARD_MIN_X, BOARD_MAX_X, BOARD_MIN_Z, BOARD_MAX_Z } from './scenicLayout.js';
import { WATER_Y } from './scenicLayout.js';
import { PALETTE_INK, createCelMaterial, inkTileColor } from './ink.js';

function lerpColor(cA, cB, t, out) {
  const k = Math.max(0, Math.min(1, t));
  return out.setRGB(
    cA.r + (cB.r - cA.r) * k,
    cA.g + (cB.g - cA.g) * k,
    cA.b + (cB.b - cA.b) * k,
  );
}

/** Địa hình liền khối theo bảng màu dịu style nét mực + thành đế sa bàn. */
export function buildInkTerrain() {
  const group = new THREE.Group();
  group.name = 'ink-terrain-group';

  const width = BOARD_MAX_X - BOARD_MIN_X;
  const depth = BOARD_MAX_Z - BOARD_MIN_Z;
  const segX = 112;
  const segZ = 84;

  const geom = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geom.rotateX(-Math.PI / 2);
  geom.translate((BOARD_MIN_X + BOARD_MAX_X) / 2, 0, (BOARD_MIN_Z + BOARD_MAX_Z) / 2);

  const pos = geom.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const cGrassLight = new THREE.Color(PALETTE_INK.terrain.grassLight);
  const cGrassMid = new THREE.Color(PALETTE_INK.terrain.grassMid);
  const cGrassDark = new THREE.Color(PALETTE_INK.terrain.grassDark);
  const cHill = new THREE.Color(PALETTE_INK.terrain.hill);
  const cMountain = new THREE.Color(PALETTE_INK.terrain.mountain);
  const cSand = new THREE.Color(PALETTE_INK.terrain.sand);
  const cBank = new THREE.Color(PALETTE_INK.terrain.bank);
  const cMud = new THREE.Color(PALETTE_INK.terrain.mudBank);
  const cBed = new THREE.Color(PALETTE_INK.terrain.riverBed);
  const cRoadMargin = new THREE.Color('#9AAEA0');
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h = terrainHeight(x, z);
    pos.setY(i, h);

    const rx = riverCenterX(z);
    const rw = riverHalfWidth(z);
    const dRiver = Math.abs(x - rx);

    // Mảng cỏ vẽ tay dịu mắt (chia bậc nhẹ cho cảm giác tô phẳng)
    const patchRaw = 0.5 + 0.5 * Math.sin(x * 0.65 + z * 0.42) * Math.cos(z * 0.58 - x * 0.28);
    const patch = patchRaw > 0.52 ? 0.85 : 0.15;
    lerpColor(cGrassMid, cGrassLight, patch, tmp);

    const eastBeach = Math.max(0, Math.min(1, (x - 4.4) / 2.2)) * Math.max(0, Math.min(1, (1.6 - z) / 2.8));
    if (eastBeach > 0) lerpColor(tmp, cSand, eastBeach * 0.42, tmp);

    const nearBelt = Math.max(0, 1 - Math.abs(z - (ROAD_Z + LOT_Z) * 0.5) / 2.0);
    if (nearBelt > 0) lerpColor(tmp, cRoadMargin, nearBelt * 0.35, tmp);

    if (h > 0.16) {
      const ht = Math.min(1, (h - 0.16) / 0.52);
      lerpColor(tmp, cHill, ht * 0.72, tmp);
      if (h > 0.62) {
        const mt = Math.min(1, (h - 0.62) / 0.48);
        lerpColor(tmp, cMountain, mt * 0.62, tmp);
      }
    }

    if (dRiver < rw + 0.68) {
      const sandT = 1 - Math.max(0, Math.min(1, (dRiver - rw * 0.90) / 0.68));
      lerpColor(tmp, cBank, sandT * 0.72, tmp);
    }
    if (dRiver < rw + 0.24) {
      const mudT = 1 - Math.max(0, Math.min(1, (dRiver - rw * 0.68) / (rw * 0.32 + 0.24)));
      lerpColor(tmp, cMud, mudT * 0.85, tmp);
    }
    if (h < -0.18) {
      const bedT = Math.min(1, (-h - 0.18) / 0.30);
      lerpColor(tmp, cBed, bedT, tmp);
    }

    const edgeX = Math.max(0, Math.max(BOARD_MIN_X + 0.55 - x, x - (BOARD_MAX_X - 0.55))) / 0.55;
    const edgeZ = Math.max(0, Math.max(BOARD_MIN_Z + 0.55 - z, z - (BOARD_MAX_Z - 0.55))) / 0.55;
    const edge = Math.min(1, Math.max(edgeX, edgeZ));
    if (edge > 0 && h > -0.1) lerpColor(tmp, cGrassDark, edge * 0.24, tmp);

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geom.computeVertexNormals();

  const terrainMat = createCelMaterial({ vertexColors: true, threshold: 0.08, shadowStrength: 0.62 });
  const terrainMesh = new THREE.Mesh(geom, terrainMat);
  terrainMesh.receiveShadow = true;
  terrainMesh.name = 'ink-terrain-surface';
  group.add(terrainMesh);

  // Thành đế sa bàn
  const skirtBottom = -0.96;
  const skirtPositions = [];
  const skirtNormals = [];
  const skirtColors = [];
  const cSoilTop = new THREE.Color(PALETTE_INK.terrain.soilTop);
  const cSoilBot = new THREE.Color(PALETTE_INK.terrain.soilBot);

  function pushSkirtStrip(points, nx, ny, nz) {
    for (let i = 0; i < points.length - 1; i++) {
      const [x0, z0] = points[i];
      const [x1, z1] = points[i + 1];
      const y0 = terrainHeight(x0, z0);
      const y1 = terrainHeight(x1, z1);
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
  const skirtMat = createCelMaterial({ vertexColors: true, threshold: 0.12 });
  const skirtMesh = new THREE.Mesh(skirtGeom, skirtMat);
  skirtMesh.name = 'ink-terrain-skirt';
  group.add(skirtMesh);

  return group;
}

/** Vẽ decal nét mực sắc nét trên phiến đá ô (128×128, không còn pixel thô). */
export function makeInkTileTexture(tile, ownerColor = null, narrow = false) {
  const size = 128;
  const cv = document.createElement('canvas');
  cv.width = size;
  cv.height = size;
  const ctx = cv.getContext('2d');

  const ink = PALETTE_INK.ink;
  const band = inkTileColor(tile);

  // Nền phiến đá ngà ấm
  ctx.fillStyle = PALETTE_INK.terrain.stone;
  ctx.fillRect(0, 0, size, size);

  // Viền đá tối nhẹ bên trong + nét mực vẽ tay ngoài
  ctx.strokeStyle = PALETTE_INK.terrain.stoneRim;
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, size - 10, size - 10);

  ctx.strokeStyle = ink;
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.strokeRect(3, 3, size - 6, size - 6);

  if (tile.type === 'fog') {
    // Keep the same blank decal for every hidden identity and position.
  } else if (tile.type === 'fest') {
    ctx.fillStyle = PALETTE_INK.accent2;
    ctx.fillRect(11, 29, 106, 43);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.strokeRect(11, 29, 106, 43);
    ctx.fillStyle = ink;
    ctx.font = '700 22px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('HỘI LÀNG', 64, 50, 98);
  } else if (tile.type === 'prop') {
    // Dải màu quận ở mép giáp lô đất
    ctx.fillStyle = band;
    ctx.fillRect(7, size - 34, size - 14, 27);
    ctx.beginPath();
    ctx.moveTo(7, size - 34);
    ctx.lineTo(size - 7, size - 34);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Hoa văn phân biệt quận cho người mù màu
    ctx.fillStyle = 'rgba(255,255,255,0.34)';
    if (tile.d === 1) {
      for (let x = 14; x < size - 14; x += 18) ctx.fillRect(x, size - 25, 10, 8);
    } else if (tile.d === 2) {
      for (let x = 16; x < size - 14; x += 16) {
        ctx.beginPath();
        ctx.arc(x, size - 20, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Số ô nét đậm sạch
    ctx.fillStyle = ink;
    ctx.font = `800 ${narrow ? 53 : 44}px "Segoe UI", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(tile.index), size / 2, narrow ? 34 : 48);
    if (narrow && tile.short) {
      ctx.font = '700 27px "Segoe UI", system-ui, sans-serif';
      const words = String(tile.short).split(/\s+/);
      const lines = [''];
      for (const word of words) {
        const next = [lines.at(-1), word].filter(Boolean).join(' ');
        if (ctx.measureText(next).width > 108 && lines.at(-1) && lines.length < 2) lines.push(word);
        else lines[lines.length - 1] = next;
      }
      lines.slice(0, 2).forEach((line, n) => {
        const y = lines.length === 1 ? 82 : 78 + n * 20;
        if (n === 1) { ctx.strokeStyle = PALETTE_INK.terrain.stone; ctx.lineWidth = 4; ctx.strokeText(line, size / 2, y, 112); }
        ctx.fillText(line, size / 2, y, 112);
      });
    }
  } else {
    // Ô đặc biệt: viền màu nhỏ trên/dưới + biểu tượng vẽ mực gọn
    ctx.fillStyle = band;
    ctx.fillRect(7, 7, size - 14, 12);
    ctx.fillRect(7, size - 19, size - 14, 12);

    ctx.strokeStyle = ink;
    ctx.fillStyle = band;
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const cx = size / 2;
    const cy = 54;
    if (tile.type === 'corner' && tile.key === 'home') {
      // Mũi tên Xuất phát vẽ mực
      ctx.beginPath();
      ctx.moveTo(cx + 26, cy);
      ctx.lineTo(cx - 22, cy);
      ctx.moveTo(cx - 8, cy - 16);
      ctx.lineTo(cx - 24, cy);
      ctx.lineTo(cx - 8, cy + 16);
      ctx.strokeStyle = band;
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (tile.type === 'corner' && tile.key === 'jail') {
      // Song sắt
      ctx.strokeStyle = ink;
      ctx.strokeRect(cx - 22, cy - 18, 44, 36);
      for (let k = -10; k <= 10; k += 10) {
        ctx.beginPath();
        ctx.moveTo(cx + k, cy - 18);
        ctx.lineTo(cx + k, cy + 18);
        ctx.stroke();
      }
    } else if (tile.type === 'card') {
      // Ngôi sao 4 cánh Vận mệnh
      ctx.beginPath();
      ctx.moveTo(cx, cy - 22);
      ctx.quadraticCurveTo(cx + 4, cy - 4, cx + 22, cy);
      ctx.quadraticCurveTo(cx + 4, cy + 4, cx, cy + 22);
      ctx.quadraticCurveTo(cx - 4, cy + 4, cx - 22, cy);
      ctx.quadraticCurveTo(cx - 4, cy - 4, cx, cy - 22);
      ctx.fill();
      ctx.stroke();
    } else if (tile.type === 'tax') {
      // Đồng xu cổ lỗ vuông
      ctx.beginPath();
      ctx.arc(cx, cy, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = PALETTE_INK.terrain.stone;
      ctx.fillRect(cx - 7, cy - 7, 14, 14);
      ctx.strokeRect(cx - 7, cy - 7, 14, 14);
    } else if (tile.type === 'station') {
      // Đường ray
      ctx.strokeStyle = ink;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx - 24, cy - 10); ctx.lineTo(cx + 24, cy - 10);
      ctx.moveTo(cx - 24, cy + 10); ctx.lineTo(cx + 24, cy + 10);
      for (let k = -18; k <= 18; k += 12) {
        ctx.moveTo(cx + k, cy - 15); ctx.lineTo(cx + k, cy + 15);
      }
      ctx.stroke();
    }

    ctx.fillStyle = ink;
    ctx.font = `800 ${narrow ? 38 : 22}px "Segoe UI", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(tile.index), size / 2, 92);
    if (narrow && tile.short) {
      ctx.fillStyle = PALETTE_INK.terrain.stone;
      ctx.font = '700 17px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(String(tile.short), size / 2, 114, 112);
    }
  }

  // Dấu chủ sở hữu góc trên phải
  if (ownerColor) {
    ctx.beginPath();
    ctx.arc(size - 20, 20, 10, 0, Math.PI * 2);
    ctx.fillStyle = ownerColor;
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Đường liền mạch + 11 phiến đá ô vẽ mực (dùng InstancedMesh tiết kiệm lần vẽ). */
export function buildInkRoadAndTiles() {
  const group = new THREE.Group();
  group.name = 'ink-road-tiles';

  const roadMat = createCelMaterial({ color: PALETTE_INK.terrain.road, threshold: 0.1 });
  const curbMat = createCelMaterial({ color: PALETTE_INK.terrain.roadEdge, threshold: 0.14 });
  const tileSideMat = createCelMaterial({ color: PALETTE_INK.terrain.stoneRim, threshold: 0.14 });

  const eastStart = TILE_XS[0] + 0.85;
  const eastEnd = BRIDGE_X + 0.42;
  const westStart = BRIDGE_X - 0.42;
  const westEnd = TILE_XS[10] - 0.85;
  const roadThick = 0.055;

  const roadSpecs = [];
  const curbSpecs = [];
  for (const [len, cx] of [[eastStart - eastEnd, (eastStart + eastEnd) / 2], [westStart - westEnd, (westStart + westEnd) / 2]]) {
    roadSpecs.push({ sx: len, sy: roadThick, sz: ROAD_WIDTH, x: cx, y: roadThick * 0.5, z: ROAD_Z });
    for (const side of [-1, 1]) {
      curbSpecs.push({
        sx: len, sy: roadThick + 0.02, sz: 0.075,
        x: cx, y: (roadThick + 0.02) * 0.5, z: ROAD_Z + side * (ROAD_WIDTH * 0.5 + 0.035),
      });
    }
  }
  for (const xTurn of [TILE_XS[0], TILE_XS[10]]) {
    const stubLen = 2.45;
    roadSpecs.push({ sx: ROAD_WIDTH, sy: roadThick, sz: stubLen, x: xTurn, y: roadThick * 0.5, z: ROAD_Z - ROAD_WIDTH * 0.5 - stubLen * 0.5 });
    for (const side of [-1, 1]) {
      curbSpecs.push({
        sx: 0.075, sy: roadThick + 0.02, sz: stubLen,
        x: xTurn + side * (ROAD_WIDTH * 0.5 + 0.035), y: (roadThick + 0.02) * 0.5, z: ROAD_Z - ROAD_WIDTH * 0.5 - stubLen * 0.5,
      });
    }
  }

  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const dummy = new THREE.Object3D();

  const roadInst = new THREE.InstancedMesh(unitBox, roadMat, roadSpecs.length);
  roadInst.receiveShadow = true;
  roadSpecs.forEach((s, i) => {
    dummy.position.set(s.x, s.y, s.z);
    dummy.scale.set(s.sx, s.sy, s.sz);
    dummy.updateMatrix();
    roadInst.setMatrixAt(i, dummy.matrix);
  });
  roadInst.instanceMatrix.needsUpdate = true;
  group.add(roadInst);

  const curbInst = new THREE.InstancedMesh(unitBox, curbMat, curbSpecs.length);
  curbInst.receiveShadow = true;
  curbInst.castShadow = true;
  curbSpecs.forEach((s, i) => {
    dummy.position.set(s.x, s.y, s.z);
    dummy.scale.set(s.sx, s.sy, s.sz);
    dummy.updateMatrix();
    curbInst.setMatrixAt(i, dummy.matrix);
  });
  curbInst.instanceMatrix.needsUpdate = true;
  group.add(curbInst);

  const tileH = 0.042;
  const tileBaseInst = new THREE.InstancedMesh(unitBox, tileSideMat, EDGE_TILES.length);
  tileBaseInst.receiveShadow = true;
  const topPlaneGeom = new THREE.PlaneGeometry(1, 1);
  topPlaneGeom.rotateX(-Math.PI / 2);

  const pickTargets = [];
  const tileRecords = [];

  EDGE_TILES.forEach((tile, idx) => {
    const p = tilePos(tile.index);
    dummy.position.set(p.x, roadThick + tileH * 0.5, p.z);
    dummy.scale.set(p.w, tileH, p.d);
    dummy.updateMatrix();
    tileBaseInst.setMatrixAt(idx, dummy.matrix);

    const topTex = makeInkTileTexture(tile, null);
    const topMat = createCelMaterial({ map: topTex, threshold: 0.08, shadowStrength: 0.55 });
    const mesh = new THREE.Mesh(topPlaneGeom, topMat);
    mesh.scale.set(p.w, 1, p.d);
    mesh.position.set(p.x, roadThick + tileH + 0.002, p.z);
    mesh.receiveShadow = true;
    mesh.userData.tileIndex = tile.index;
    mesh.name = `ink-tile-${tile.index}`;
    group.add(mesh);

    pickTargets.push(mesh);
    tileRecords.push({ tile, mesh, topMat, topTex, ownerColor: null, pos: p });
  });
  tileBaseInst.instanceMatrix.needsUpdate = true;
  group.add(tileBaseInst);

  // Vòng chọn ô vẽ mực
  const highlight = new THREE.Mesh(
    new THREE.RingGeometry(0.47, 0.55, 4),
    new THREE.MeshBasicMaterial({ color: PALETTE_INK.accent2, side: THREE.DoubleSide }),
  );
  highlight.rotation.x = -Math.PI / 2;
  highlight.rotation.z = Math.PI / 4;
  highlight.position.y = roadThick + 0.054;
  highlight.visible = false;
  group.add(highlight);

  function setTileOwner(index, ownerColor) {
    const rec = tileRecords[index];
    if (!rec || rec.ownerColor === ownerColor) return;
    rec.ownerColor = ownerColor;
    const nextTex = makeInkTileTexture(rec.tile, ownerColor);
    rec.topMat.map = nextTex;
    rec.topMat.needsUpdate = true;
    rec.topTex.dispose();
    rec.topTex = nextTex;
  }

  function setHighlight(index) {
    if (index < 0 || index >= tileRecords.length) {
      highlight.visible = false;
      return;
    }
    const p = tileRecords[index].pos;
    highlight.visible = true;
    highlight.position.set(p.x, roadThick + 0.054, p.z);
    const s = Math.max(p.w, p.d) / 0.86;
    highlight.scale.set(s, s, 1);
  }

  function dispose() {
    unitBox.dispose();
    topPlaneGeom.dispose();
    for (const rec of tileRecords) rec.topTex.dispose();
  }

  return { group, pickTargets, setTileOwner, setHighlight, dispose };
}

/** Dòng sông tô phẳng 2 bậc nước + bọt vẽ cọ và cầu nhỏ trên tuyến đường. */
export function buildInkRiverAndRoadBridge() {
  const group = new THREE.Group();
  group.name = 'ink-river-layer';

  const segZ = 56;
  const segX = 10;
  const waterMinZ = BOARD_MIN_Z + 0.16;
  const waterMaxZ = BOARD_MAX_Z - 0.16;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iz = 0; iz <= segZ; iz++) {
    const tz = iz / segZ;
    const z = waterMinZ + (waterMaxZ - waterMinZ) * tz;
    const cx = riverCenterX(z);
    const hw = riverHalfWidth(z) + 0.22;
    for (let ix = 0; ix <= segX; ix++) {
      const tx = ix / segX;
      positions.push(cx + (tx * 2 - 1) * hw, WATER_Y, z);
      uvs.push(tx, tz * 6.0);
    }
  }
  for (let iz = 0; iz < segZ; iz++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iz * (segX + 1) + ix;
      const b = a + 1;
      const c = a + (segX + 1);
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const waterGeom = new THREE.BufferGeometry();
  waterGeom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  waterGeom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  waterGeom.setIndex(indices);
  waterGeom.computeVertexNormals();

  const waterMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uShallow: { value: new THREE.Color(PALETTE_INK.terrain.water) },
      uDeep: { value: new THREE.Color(PALETTE_INK.terrain.waterDeep) },
      uFoam: { value: new THREE.Color(PALETTE_INK.terrain.waterFoam) },
      uInk: { value: new THREE.Color(PALETTE_INK.ink) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uShallow;
      uniform vec3 uDeep;
      uniform vec3 uFoam;
      uniform vec3 uInk;
      varying vec2 vUv;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.5);
        return fract(p.x * p.y);
      }

      // Gợn nước dạng nét cong ngắn vẽ mực (hoàn toàn không còn ô vuông trắng)
      float curvedInkRipple(vec2 uv, vec2 scale, float speed, float seed) {
        vec2 p = vec2(uv.x * scale.x, uv.y * scale.y - uTime * speed);
        vec2 cell = floor(p);
        vec2 f = fract(p);
        float rnd = hash21(cell + seed);
        if (rnd < 0.42) return 0.0;

        float ox = 0.22 + 0.56 * fract(rnd * 7.31);
        float oy = 0.28 + 0.44 * fract(rnd * 13.7);
        float halfLen = 0.16 + 0.14 * fract(rnd * 5.17);
        float dx = (f.x - ox) / halfLen;
        if (abs(dx) > 1.0) return 0.0;

        // Nét cong mảnh hình cánh cung nhẹ
        float curveY = oy + (1.0 - dx * dx) * 0.095 * (rnd > 0.7 ? 1.0 : -1.0);
        float distY = abs(f.y - curveY);
        float taper = 1.0 - dx * dx;
        float thick = 0.032 * taper;
        return 1.0 - smoothstep(thick * 0.55, thick, distY);
      }

      // Vệt sáng dài mảnh uốn lượn trôi chậm dọc dòng chảy
      float flowHighlight(vec2 uv, float laneX, float phase, float speed) {
        float waveX = laneX + sin(uv.y * 3.8 - uTime * speed + phase) * 0.028;
        float distX = abs(uv.x - waveX);
        float seg = sin(uv.y * 3.2 - uTime * (speed * 1.15) + phase * 2.1);
        float segMask = smoothstep(0.35, 0.55, seg);
        return (1.0 - smoothstep(0.008, 0.015, distX)) * segMask;
      }

      void main() {
        float center = 1.0 - abs(vUv.x * 2.0 - 1.0);

        // 2 bậc nước phẳng dịu kiểu minh họa
        float deepWave = sin(vUv.y * 4.2 - uTime * 0.45) * 0.032;
        vec3 col = mix(uShallow, uDeep, smoothstep(0.34, 0.36, center + deepWave));

        // Viền bọt mảnh sát bờ uốn theo dòng chảy
        float bankWave = sin(vUv.y * 6.5 - uTime * 0.65) * 0.024 + sin(vUv.y * 13.0 + uTime * 0.35) * 0.010;
        float bankFoam = (1.0 - smoothstep(0.055, 0.072, center + bankWave)) * smoothstep(0.01, 0.03, center);
        float bankInk = (1.0 - smoothstep(0.072, 0.092, center + bankWave)) * smoothstep(0.055, 0.072, center + bankWave);

        // Gợn nét cong ngắn vẽ mực trôi chậm
        float inkArc1 = curvedInkRipple(vUv, vec2(4.2, 5.2), 0.24, 1.7);
        float inkArc2 = curvedInkRipple(vUv, vec2(5.5, 6.4), 0.18, 8.3);
        float inkRipple = clamp(inkArc1 + inkArc2, 0.0, 1.0) * smoothstep(0.16, 0.26, center);

        // Vệt sáng dài mảnh trôi chậm giữa dòng
        float hi1 = flowHighlight(vUv, 0.36, 0.6, 0.32);
        float hi2 = flowHighlight(vUv, 0.62, 2.9, 0.26);
        float hi3 = flowHighlight(vUv, 0.49, 4.7, 0.36);
        float hiMask = clamp(hi1 + hi2 + hi3, 0.0, 1.0) * smoothstep(0.20, 0.30, center);

        col = mix(col, uFoam, max(bankFoam * 0.72, hiMask * 0.58));
        col = mix(col, uInk, max(inkRipple * 0.34, bankInk * 0.28));
        gl_FragColor = vec4(col, 0.96);
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: true,
  });

  const waterMesh = new THREE.Mesh(waterGeom, waterMat);
  waterMesh.name = 'ink-river-surface';
  group.add(waterMesh);

  // Viền đá cuội & bờ kè dọc 2 bên mép sông (1 InstancedMesh duy nhất -> chỉ +1 draw call)
  const bankStoneSpecs = [];
  for (let i = 0; i < 48; i++) {
    const t = (i + 0.5) / 48;
    const z = BOARD_MIN_Z + 0.25 + (BOARD_MAX_Z - BOARD_MIN_Z - 0.50) * t;
    // Tránh chồng lên cầu đường bộ và mố Cầu Rồng
    if (Math.abs(z - ROAD_Z) < 0.72 || Math.abs(z + 0.65) < 0.72) continue;
    const cx = riverCenterX(z);
    const hw = riverHalfWidth(z);
    for (const side of [-1, 1]) {
      const jitter = Math.sin(i * 4.7 + side * 2.1) * 0.06;
      const sx = cx + side * (hw + 0.05 + jitter);
      const sy = Math.max(WATER_Y + 0.015, terrainHeight(sx, z) + 0.02);
      const sc = 0.09 + (Math.abs(Math.sin(i * 2.3 + side)) * 0.075);
      bankStoneSpecs.push({ x: sx, y: sy, z, sc, ry: i * 1.3 + side, isDark: (i + (side > 0 ? 1 : 0)) % 3 === 0 });
    }
  }
  const bankStoneGeom = new THREE.DodecahedronGeometry(1, 0);
  bankStoneGeom.computeBoundingBox();
  const bankStoneMat = createCelMaterial({ color: '#FFFFFF', threshold: 0.14, shadowStrength: 0.62 });
  const bankStones = new THREE.InstancedMesh(bankStoneGeom, bankStoneMat, bankStoneSpecs.length);
  bankStones.castShadow = true;
  bankStones.receiveShadow = true;
  const dummyStone = new THREE.Object3D();
  const cStoneLight = new THREE.Color('#ABA498');
  const cStoneDark = new THREE.Color('#867E74');
  bankStoneSpecs.forEach((s, idx) => {
    dummyStone.position.set(s.x, s.y, s.z);
    dummyStone.rotation.set(idx * 0.35, s.ry, idx * 0.22);
    dummyStone.scale.set(s.sc * 1.25, s.sc * 0.55, s.sc * 1.15);
    dummyStone.updateMatrix();
    const bottom = bankStoneGeom.boundingBox.clone().applyMatrix4(dummyStone.matrix).min.y;
    dummyStone.position.y += terrainHeight(s.x, s.z) - bottom;
    dummyStone.updateMatrix();
    bankStones.setMatrixAt(idx, dummyStone.matrix);
    bankStones.setColorAt(idx, s.isDark ? cStoneDark : cStoneLight);
  });
  bankStones.instanceMatrix.needsUpdate = true;
  if (bankStones.instanceColor) bankStones.instanceColor.needsUpdate = true;
  bankStones.name = 'ink-river-banks';
  group.add(bankStones);

  // Mặt cắt nước 2 biên bắc/nam
  const capMat = createCelMaterial({ color: PALETTE_INK.terrain.waterDeep });
  for (const [zEdge, dir] of [[waterMaxZ, 1], [waterMinZ, -1]]) {
    const cx = riverCenterX(zEdge);
    const hw = riverHalfWidth(zEdge) + 0.02;
    const capH = 0.42;
    const cap = new THREE.Mesh(new THREE.PlaneGeometry(hw * 2, capH), capMat);
    cap.position.set(cx, WATER_Y - capH * 0.5, zEdge);
    if (dir < 0) cap.rotation.y = Math.PI;
    group.add(cap);
  }

  // Cầu nhỏ trên đường giữa ô 5 và ô 6 (tô phẳng cel-shaded)
  const bridge = new THREE.Group();
  bridge.position.set(BRIDGE_X, 0, ROAD_Z);
  const stoneMat = createCelMaterial({ color: PALETTE_INK.arch.bridgePier });
  const woodMat = createCelMaterial({ color: PALETTE_INK.arch.wood });
  const lampMat = createCelMaterial({ color: PALETTE_INK.arch.goldLight });

  const span = 1.06;
  const depth = ROAD_WIDTH + 0.08;
  const pierGeom = new THREE.BoxGeometry(0.24, 0.56, depth + 0.06);
  for (const sx of [-1, 1]) {
    const pier = new THREE.Mesh(pierGeom, stoneMat);
    pier.position.set(sx * 0.44, -0.21, 0);
    pier.castShadow = true;
    pier.receiveShadow = true;
    bridge.add(pier);
  }
  const leftSlope = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, depth), woodMat);
  leftSlope.position.set(-0.34, 0.075, 0);
  leftSlope.rotation.z = 0.13;
  leftSlope.castShadow = true;
  leftSlope.receiveShadow = true;
  const midDeck = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.085, depth), woodMat);
  midDeck.position.set(0, 0.10, 0);
  midDeck.castShadow = true;
  midDeck.receiveShadow = true;
  const rightSlope = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, depth), woodMat);
  rightSlope.position.set(0.34, 0.075, 0);
  rightSlope.rotation.z = -0.13;
  rightSlope.castShadow = true;
  rightSlope.receiveShadow = true;
  bridge.add(leftSlope, midDeck, rightSlope);

  // Lan can cầu nhỏ: trụ đầu cầu đá to + cọc giữa gom lệch nhịp & cao thấp nhẹ (không lặp đều)
  const railSegL = new THREE.BoxGeometry(span * 0.52, 0.052, 0.052);
  const railSegR = new THREE.BoxGeometry(span * 0.50, 0.050, 0.052);
  const endPostGeom = new THREE.CylinderGeometry(0.042, 0.048, 0.235, 6);
  const midPostGeom = new THREE.CylinderGeometry(0.032, 0.036, 0.195, 6);
  const capGeom = new THREE.SphereGeometry(0.045, 6, 5);
  const postLayouts = {
    '-1': [[-0.47, true, 0.165], [-0.19, false, 0.172], [0.14, false, 0.162], [0.46, true, 0.168]],
    '1': [[-0.46, true, 0.168], [-0.11, false, 0.164], [0.22, false, 0.174], [0.47, true, 0.165]],
  };
  for (const side of [-1, 1]) {
    const rz = side * (depth * 0.5 - 0.03);
    const rL = new THREE.Mesh(railSegL, woodMat);
    rL.position.set(-span * 0.24, 0.224, rz);
    rL.rotation.z = 0.025;
    rL.castShadow = true;
    const rR = new THREE.Mesh(railSegR, woodMat);
    rR.position.set(span * 0.25, 0.220, rz);
    rR.rotation.z = -0.025;
    rR.castShadow = true;
    bridge.add(rL, rR);
    for (const [bx, isEnd, py] of postLayouts[String(side)]) {
      const post = new THREE.Mesh(isEnd ? endPostGeom : midPostGeom, isEnd ? stoneMat : woodMat);
      post.position.set(bx, py, rz);
      post.castShadow = true;
      bridge.add(post);
      if (isEnd) {
        const cap = new THREE.Mesh(capGeom, lampMat);
        cap.position.set(bx, py + 0.128, rz);
        bridge.add(cap);
      }
    }
  }
  group.add(bridge);

  // 2 thuyền gỗ low-poly thả trôi
  const boats = [];
  const hullMat = createCelMaterial({ color: '#875B3B' });
  const roofMat = createCelMaterial({ color: '#E8D5A8' });
  for (const cfg of [{ z: 1.15, ox: -0.18, ry: 0.25, ph: 0 }, { z: -2.45, ox: 0.14, ry: -0.45, ph: 2.1 }]) {
    const boat = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.05, 0.46, 5), hullMat);
    hull.rotation.x = Math.PI / 2;
    hull.scale.set(1.25, 1, 0.65);
    hull.position.y = 0.02;
    hull.castShadow = true;
    const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.18, 6, 1, false, 0, Math.PI), roofMat);
    canopy.rotation.z = Math.PI / 2;
    canopy.rotation.y = Math.PI / 2;
    canopy.position.set(0, 0.055, 0.03);
    canopy.castShadow = true;
    boat.add(hull, canopy);
    boat.position.set(riverCenterX(cfg.z) + cfg.ox, WATER_Y + 0.01, cfg.z);
    boat.rotation.y = cfg.ry;
    group.add(boat);
    boats.push({ mesh: boat, baseY: WATER_Y + 0.01, phase: cfg.ph });
  }

  let elapsed = 0;
  function tick(dt) {
    elapsed += dt;
    waterMat.uniforms.uTime.value = elapsed;
    for (const b of boats) {
      b.mesh.position.y = b.baseY + Math.sin(elapsed * 2.1 + b.phase) * 0.015;
      b.mesh.rotation.z = Math.sin(elapsed * 1.5 + b.phase) * 0.04;
    }
  }

  function dispose() {
    waterMat.dispose();
  }

  return { group, tick, dispose };
}

/** Khung nền lô đất bãi cỏ + rào tre thấp (không còn tấm be phẳng). */
export function buildInkLotPads() {
  const group = new THREE.Group();
  group.name = 'ink-lot-pads';

  const grassMat = createCelMaterial({ color: PALETTE_INK.terrain.lotGrass, threshold: 0.10 });
  const rimMat = createCelMaterial({ color: PALETTE_INK.terrain.lotBorder, threshold: 0.14 });
  const stripMat = createCelMaterial({ color: '#FFFFFF', threshold: 0.10 });
  const bambooMat = createCelMaterial({ color: '#9C8254', threshold: 0.14 });

  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const dummy = new THREE.Object3D();
  const padH = 0.06;

  const padInst = new THREE.InstancedMesh(unitBox, grassMat, EDGE_TILES.length);
  padInst.receiveShadow = true;
  padInst.castShadow = true;

  const rimInst = new THREE.InstancedMesh(unitBox, rimMat, EDGE_TILES.length);
  rimInst.receiveShadow = true;

  const stripInst = new THREE.InstancedMesh(unitBox, stripMat, EDGE_TILES.length);
  stripInst.receiveShadow = true;

  const buildableCount = EDGE_TILES.filter(t => t.buildable).length;
  // Rào tre thấp (4 cọc + 3 thanh rào sau/trái/phải mỗi lô xây được)
  const fenceInst = new THREE.InstancedMesh(unitBox, bambooMat, buildableCount * 7);
  fenceInst.castShadow = true;
  let fIdx = 0;

  EDGE_TILES.forEach((tile, idx) => {
    const p = lotPos(tile.index);
    dummy.position.set(p.x, padH * 0.5, p.z);
    dummy.scale.set(p.w, padH, p.d);
    dummy.updateMatrix();
    padInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(p.x, 0.015, p.z);
    dummy.scale.set(p.w + 0.05, 0.03, p.d + 0.05);
    dummy.updateMatrix();
    rimInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(p.x, padH + 0.008, p.z - p.d * 0.5 + 0.06);
    dummy.scale.set(p.w - 0.06, 0.016, 0.075);
    dummy.updateMatrix();
    stripInst.setMatrixAt(idx, dummy.matrix);
    stripInst.setColorAt(idx, new THREE.Color(inkTileColor(tile)));

    if (tile.buildable) {
      // 4 cọc tre góc lô
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          dummy.position.set(p.x + sx * (p.w * 0.5 - 0.045), padH + 0.065, p.z + sz * (p.d * 0.5 - 0.045));
          dummy.scale.set(0.045, 0.13, 0.045);
          dummy.updateMatrix();
          fenceInst.setMatrixAt(fIdx++, dummy.matrix);
        }
      }
      // 3 thanh rào ngang (sau, trái, phải — chừa mặt trước hướng ra đường)
      dummy.position.set(p.x, padH + 0.08, p.z + p.d * 0.5 - 0.045);
      dummy.scale.set(p.w - 0.08, 0.03, 0.03);
      dummy.updateMatrix();
      fenceInst.setMatrixAt(fIdx++, dummy.matrix);

      for (const sx of [-1, 1]) {
        dummy.position.set(p.x + sx * (p.w * 0.5 - 0.045), padH + 0.08, p.z);
        dummy.scale.set(0.03, 0.03, p.d - 0.08);
        dummy.updateMatrix();
        fenceInst.setMatrixAt(fIdx++, dummy.matrix);
      }
    }
  });

  padInst.instanceMatrix.needsUpdate = true;
  rimInst.instanceMatrix.needsUpdate = true;
  stripInst.instanceMatrix.needsUpdate = true;
  if (stripInst.instanceColor) stripInst.instanceColor.needsUpdate = true;
  fenceInst.instanceMatrix.needsUpdate = true;
  padInst.userData.isLotPadInst = true;

  group.add(padInst, rimInst, stripInst, fenceInst);

  return {
    group,
    pickTargets: [padInst],
    padH,
    dispose() {
      unitBox.dispose();
    },
  };
}
