// Lớp Đường và 11 Ô phiến đá thấp trên đường (màu quận + số ô + biểu tượng nhỏ, KHÔNG có chữ trên 3D).
import * as THREE from '../vendor/three/three.module.js';
import { PALETTE_VN, makeToonMaterial, tileColor } from './palette.js';
import { EDGE_TILES, ROAD_Z, ROAD_WIDTH, TILE_XS, BRIDGE_X, tilePos } from './layout.js';

// Font số pixel 3x5 tối giản để khắc số ô sắc nét, không khử răng cưa.
const DIGITS = {
  '0': ['111', '101', '101', '101', '111'],
  '1': ['010', '110', '010', '010', '111'],
  '2': ['111', '001', '111', '100', '111'],
  '3': ['111', '001', '111', '001', '111'],
  '4': ['101', '101', '111', '001', '001'],
  '5': ['111', '100', '111', '001', '111'],
  '6': ['111', '100', '111', '101', '111'],
  '7': ['111', '001', '010', '010', '010'],
  '8': ['111', '101', '111', '101', '111'],
  '9': ['111', '101', '111', '001', '111'],
};

function drawPixelDigits(ctx, text, cx, cy, scale, color) {
  ctx.fillStyle = color;
  const charW = 3 * scale;
  const gap = 1 * scale;
  const totalW = text.length * charW + (text.length - 1) * gap;
  let ox = Math.round(cx - totalW / 2);
  const oy = Math.round(cy - (5 * scale) / 2);
  for (const ch of text) {
    const bmp = DIGITS[ch];
    if (bmp) {
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 3; c++) {
          if (bmp[r][c] === '1') {
            ctx.fillRect(ox + c * scale, oy + r * scale, scale, scale);
          }
        }
      }
    }
    ox += charW + gap;
  }
}

function drawTileIcon(ctx, tile, cx, cy, color) {
  ctx.fillStyle = color;
  if (tile.type === 'corner' && tile.key === 'home') {
    // Mũi tên hướng đi sang trái (ô 0 → 1)
    ctx.fillRect(cx - 5, cy - 1, 10, 3);
    ctx.fillRect(cx - 6, cy - 3, 2, 7);
    ctx.fillRect(cx - 8, cy - 1, 2, 3);
    ctx.fillRect(cx - 4, cy - 4, 2, 2);
    ctx.fillRect(cx - 4, cy + 3, 2, 2);
  } else if (tile.type === 'corner' && tile.key === 'jail') {
    // Song sắt tối giản
    for (let k = -4; k <= 4; k += 4) ctx.fillRect(cx + k - 1, cy - 4, 2, 9);
    ctx.fillRect(cx - 6, cy - 5, 13, 2);
    ctx.fillRect(cx - 6, cy + 4, 13, 2);
  } else if (tile.type === 'card') {
    // Ngôi sao 4 cánh Vận mệnh
    ctx.fillRect(cx - 1, cy - 5, 3, 11);
    ctx.fillRect(cx - 5, cy - 1, 11, 3);
    ctx.fillRect(cx - 3, cy - 3, 7, 7);
  } else if (tile.type === 'tax') {
    // Đồng xu có dấu chéo thu phí
    ctx.fillRect(cx - 4, cy - 4, 9, 9);
    ctx.fillStyle = PALETTE_VN.terrain.stone;
    ctx.fillRect(cx - 2, cy - 2, 5, 5);
    ctx.fillStyle = color;
    ctx.fillRect(cx - 1, cy - 1, 3, 3);
  } else if (tile.type === 'station') {
    // Đường ray nhỏ
    ctx.fillRect(cx - 6, cy - 3, 13, 2);
    ctx.fillRect(cx - 6, cy + 2, 13, 2);
    for (let k = -4; k <= 4; k += 4) ctx.fillRect(cx + k, cy - 4, 2, 9);
  }
}

/** Tạo texture pixel mặt trên cho từng phiến ô (màu quận + số ô + biểu tượng nhỏ, không chữ). */
function makeTileTopTexture(tile, ownerColor = null) {
  const size = 32;
  const cv = document.createElement('canvas');
  cv.width = size;
  cv.height = size;
  const ctx = cv.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const bandColor = tileColor(tile);
  const ink = PALETTE_VN.ink;

  // Nền phiến đá sáng ấm
  ctx.fillStyle = PALETTE_VN.terrain.stone;
  ctx.fillRect(0, 0, size, size);

  // Viền đá tối 1px + góc bo pixel
  ctx.fillStyle = PALETTE_VN.terrain.stoneRim;
  ctx.fillRect(0, 0, size, 2);
  ctx.fillRect(0, size - 2, size, 2);
  ctx.fillRect(0, 0, 2, size);
  ctx.fillRect(size - 2, 0, 2, size);

  // Đường mực viền ngoài mảnh
  ctx.fillStyle = ink;
  ctx.fillRect(0, 0, size, 1);
  ctx.fillRect(0, size - 1, size, 1);
  ctx.fillRect(0, 0, 1, size);
  ctx.fillRect(size - 1, 0, 1, size);

  // Dải màu quận ở mép giáp lô đất (mép phía nam = dưới ảnh UV)
  if (tile.type === 'prop') {
    ctx.fillStyle = bandColor;
    ctx.fillRect(2, size - 9, size - 4, 7);
    ctx.fillStyle = ink;
    ctx.fillRect(2, size - 10, size - 4, 1);
    // Hoa văn nhỏ phân biệt d1 (gạch) / d2 (sóng chấm) cho người mù màu
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    if (tile.d === 1) {
      for (let x = 4; x < size - 4; x += 6) ctx.fillRect(x, size - 7, 3, 2);
    } else if (tile.d === 2) {
      for (let x = 4; x < size - 4; x += 4) ctx.fillRect(x, size - 7 + ((x / 4) % 2) * 2, 2, 2);
    }
    // Số ô lớn rõ ở giữa phiến
    drawPixelDigits(ctx, String(tile.index), 16, 11, 2, ink);
  } else {
    // Ô đặc biệt / góc: viền dải màu nhỏ trên + dưới, biểu tượng pixel + số ô nhỏ
    ctx.fillStyle = bandColor;
    ctx.fillRect(2, 2, size - 4, 4);
    ctx.fillRect(2, size - 6, size - 4, 4);
    drawTileIcon(ctx, tile, 16, 13, bandColor);
    drawPixelDigits(ctx, String(tile.index), 16, 22, 1, ink);
  }

  // Dấu chủ sở hữu (chấm cờ nhỏ ở góc trên phải nếu đã mua)
  if (ownerColor) {
    ctx.fillStyle = ink;
    ctx.fillRect(size - 9, 3, 6, 6);
    ctx.fillStyle = ownerColor;
    ctx.fillRect(size - 8, 4, 4, 4);
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Dựng đường liền mạch (tách hai đoạn ở hai bờ sông để Mốc 3 đặt cầu nhỏ nối nhịp) và 11 ô phiến đá thấp. */
export function buildRoadAndTiles(gradientMap) {
  const group = new THREE.Group();
  group.name = 'road-and-tiles';

  const roadMat = makeToonMaterial(PALETTE_VN.terrain.road, gradientMap);
  const curbMat = makeToonMaterial(PALETTE_VN.terrain.roadEdge, gradientMap);

  // Đoạn đường đông: từ mép phải ô 0 tới mép bờ đông sông (x ≈ +0.02)
  const eastStart = TILE_XS[0] + 0.85; // 6.50
  const eastEnd = BRIDGE_X + 0.42;     // 0.00
  const eastLen = eastStart - eastEnd;
  const eastCx = (eastStart + eastEnd) / 2;

  // Đoạn đường tây: từ mép bờ tây sông (x ≈ -0.84) tới mép trái ô 10
  const westStart = BRIDGE_X - 0.42;   // -0.84
  const westEnd = TILE_XS[10] - 0.85;  // -6.33
  const westLen = westStart - westEnd;
  const westCx = (westStart + westEnd) / 2;

  const roadThick = 0.055;
  for (const [len, cx, tag] of [[eastLen, eastCx, 'east'], [westLen, westCx, 'west']]) {
    const roadMesh = new THREE.Mesh(new THREE.BoxGeometry(len, roadThick, ROAD_WIDTH), roadMat);
    roadMesh.position.set(cx, roadThick * 0.5, ROAD_Z);
    roadMesh.receiveShadow = true;
    roadMesh.name = `road-${tag}`;
    group.add(roadMesh);

    // Viền đá bó vỉa hai bên đường (thấp, gọn)
    for (const side of [-1, 1]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(len, roadThick + 0.02, 0.075), curbMat);
      curb.position.set(cx, (roadThick + 0.02) * 0.5, ROAD_Z + side * (ROAD_WIDTH * 0.5 + 0.035));
      curb.receiveShadow = true;
      curb.castShadow = true;
      group.add(curb);
    }
  }

  // Nhánh đường rẽ vào cạnh phải (sau ô 0) và cạnh trái (sau ô 10) gợi ý bàn cờ 4 cạnh chạy tiếp
  for (const [xTurn, tag] of [[TILE_XS[0], 'turn-east'], [TILE_XS[10], 'turn-west']]) {
    const stubLen = 2.6;
    const stub = new THREE.Mesh(new THREE.BoxGeometry(ROAD_WIDTH, roadThick, stubLen), roadMat);
    stub.position.set(xTurn, roadThick * 0.5, ROAD_Z - ROAD_WIDTH * 0.5 - stubLen * 0.5);
    stub.receiveShadow = true;
    stub.name = `road-${tag}`;
    group.add(stub);

    for (const side of [-1, 1]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.075, roadThick + 0.02, stubLen), curbMat);
      curb.position.set(xTurn + side * (ROAD_WIDTH * 0.5 + 0.035), (roadThick + 0.02) * 0.5, ROAD_Z - ROAD_WIDTH * 0.5 - stubLen * 0.5);
      curb.receiveShadow = true;
      group.add(curb);
    }
  }

  // 11 Phiến ô thấp (chỉ cao 0.045 trên mặt đường ≈ 1–2 px ở màn hình lọc pixel)
  const tileSideMat = makeToonMaterial(PALETTE_VN.terrain.stoneRim, gradientMap);
  const pickTargets = [];
  const tileRecords = [];

  for (const tile of EDGE_TILES) {
    const p = tilePos(tile.index);
    const tileH = 0.042;
    const topTex = makeTileTopTexture(tile, null);
    const topMat = new THREE.MeshToonMaterial({ map: topTex, gradientMap });

    // BoxGeometry material order: +x, -x, +y (top), -y, +z, -z
    const mats = [tileSideMat, tileSideMat, topMat, tileSideMat, tileSideMat, tileSideMat];
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(p.w, tileH, p.d), mats);
    mesh.position.set(p.x, roadThick + tileH * 0.5, p.z);
    mesh.receiveShadow = true;
    mesh.castShadow = false;
    mesh.userData.tileIndex = tile.index;
    mesh.name = `tile-${tile.index}`;
    group.add(mesh);

    pickTargets.push(mesh);
    tileRecords.push({
      tile,
      mesh,
      topMat,
      topTex,
      ownerColor: null,
      pos: p,
    });
  }

  // Khung sáng khi hover / chọn ô
  const hlGeom = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.02, 0.08, 1.02));
  const hlMat = new THREE.LineBasicMaterial({ color: PALETTE_VN.accent2 });
  const highlight = new THREE.Mesh(
    new THREE.RingGeometry(0.46, 0.55, 4),
    new THREE.MeshBasicMaterial({ color: PALETTE_VN.accent2, side: THREE.DoubleSide }),
  );
  highlight.rotation.x = -Math.PI / 2;
  highlight.rotation.z = Math.PI / 4;
  highlight.position.y = roadThick + 0.052;
  highlight.visible = false;
  highlight.name = 'tile-highlight';
  group.add(highlight);
  hlGeom.dispose();
  hlMat.dispose();

  function setTileOwner(index, ownerColor) {
    const rec = tileRecords[index];
    if (!rec || rec.ownerColor === ownerColor) return;
    rec.ownerColor = ownerColor;
    const nextTex = makeTileTopTexture(rec.tile, ownerColor);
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
    highlight.position.set(p.x, roadThick + 0.052, p.z);
    const s = Math.max(p.w, p.d) / 0.86;
    highlight.scale.set(s, s, 1);
  }

  function dispose() {
    for (const rec of tileRecords) rec.topTex.dispose();
  }

  return { group, pickTargets, tileRecords, setTileOwner, setHighlight, dispose };
}
