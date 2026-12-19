// Builder thuần cho vành đường 4 cạnh + 40 ô phiến giấy ngà vẽ mực Phố Giấy (không DOM cứng, không globals).
import * as THREE from '../../../vendor/three/three.module.js';
import { createCelMaterial, mergeGroupToCelMesh } from '../../../src/render/three/ink.js';

function makeBox(w, h, d, color, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color }));
  m.position.set(x, y, z);
  return m;
}

function paintClassicTileFace(ctx, tile, index, size, palette, layout) {
  const P = palette.inkStyle;
  const ink = P.ink;
  const band = layout.tileColor(palette, tile);

  // Nền giấy ngà ấm
  ctx.fillStyle = P.terrain.stone;
  ctx.fillRect(0, 0, size, size);

  // Khung viền trong mảnh
  ctx.strokeStyle = P.terrain.stoneRim;
  ctx.lineWidth = 4;
  ctx.strokeRect(5, 5, size - 10, size - 10);

  // Dải màu quận/ô đặc biệt ở mép trên
  ctx.fillStyle = band;
  ctx.fillRect(9, 9, size - 18, 22);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(9, 31);
  ctx.lineTo(size - 9, 31);
  ctx.stroke();

  // Viền mực xanh đen ngoài đậm rõ
  ctx.strokeStyle = ink;
  ctx.lineWidth = 5.5;
  ctx.strokeRect(4, 4, size - 8, size - 8);

  // Số thứ tự ô 0..39
  ctx.fillStyle = ink;
  ctx.font = '800 22px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText(String(index), 13, size - 11);

  // Biểu tượng ký hoạ mực gọn ở giữa ô
  ctx.save();
  ctx.translate(size * 0.58, size * 0.59);
  ctx.strokeStyle = ink;
  ctx.fillStyle = band;
  ctx.lineWidth = 3.0;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (tile.type === 'corner' && tile.key === 'home') {
    ctx.beginPath();
    ctx.moveTo(-15, 4); ctx.lineTo(0, -13); ctx.lineTo(15, 4);
    ctx.lineTo(11, 4); ctx.lineTo(11, 15); ctx.lineTo(-11, 15); ctx.lineTo(-11, 4);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (tile.type === 'corner' && tile.key === 'jail') {
    ctx.strokeRect(-13, -11, 26, 22);
    for (const x of [-5, 0, 5]) { ctx.beginPath(); ctx.moveTo(x, -11); ctx.lineTo(x, 11); ctx.stroke(); }
  } else if (tile.type === 'corner' && tile.key === 'park') {
    ctx.beginPath(); ctx.arc(0, -4, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 7); ctx.lineTo(0, 16); ctx.stroke();
  } else if (tile.type === 'corner' && tile.key === 'lost') {
    ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(0, 16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-12, -8); ctx.lineTo(10, -8); ctx.lineTo(15, -3); ctx.lineTo(10, 2); ctx.lineTo(-12, 2); ctx.closePath();
    ctx.fill(); ctx.stroke();
  } else if (tile.type === 'station') {
    ctx.beginPath(); ctx.roundRect(-12, -13, 24, 20, 4); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-9, 14); ctx.lineTo(-5, 8); ctx.moveTo(9, 14); ctx.lineTo(5, 8); ctx.stroke();
  } else if (tile.type === 'util') {
    ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-4, -5); ctx.lineTo(2, 0); ctx.lineTo(-2, 0); ctx.lineTo(4, 6); ctx.strokeStyle = P.terrain.stone; ctx.stroke();
  } else if (tile.type === 'card') {
    ctx.font = '900 30px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = ink;
    ctx.fillText(tile.deck === 'q' ? '?' : '✉', 0, 2);
  } else if (tile.type === 'tax') {
    ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = P.terrain.stone;
    ctx.font = '800 16px "Segoe UI", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('₫', 0, 1);
  } else {
    ctx.beginPath();
    ctx.moveTo(-12, 2); ctx.lineTo(0, -10); ctx.lineTo(12, 2);
    ctx.moveTo(-8, 2); ctx.lineTo(-8, 12); ctx.lineTo(8, 12); ctx.lineTo(8, 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function buildClassicRoadAndTiles(palette, layout, tiles, options = {}) {
  const P = palette.inkStyle;
  const celOpts = {
    litTint: new THREE.Color(P.light),
    shadowTint: new THREE.Color(P.shadow),
    deepTint: new THREE.Color(P.deepShadow),
  };
  const cel = (opts = {}) => createCelMaterial({ ...celOpts, ...opts });

  const group = new THREE.Group();
  group.name = 'classic-road-and-tiles';

  const { ROAD_HALF, ROAD_WIDTH, BRIDGE_X, TILE_SIZE, TILE_POSITIONS, TILE_COUNT } = layout;
  const outerSpan = ROAD_HALF * 2 + ROAD_WIDTH;

  // Vành đường đá ngà 4 cạnh, chừa khe gầm cầu Nam tại BRIDGE_X
  const roadG = new THREE.Group();
  const bridgeLeft = BRIDGE_X - 0.50;
  const bridgeRight = BRIDGE_X + 0.50;
  const southMin = -ROAD_HALF - ROAD_WIDTH * 0.5;
  const southMax = ROAD_HALF + ROAD_WIDTH * 0.5;

  for (const [x0, x1] of [[southMin, bridgeLeft], [bridgeRight, southMax]]) {
    const len = x1 - x0;
    const cx = (x0 + x1) * 0.5;
    roadG.add(makeBox(len, 0.055, ROAD_WIDTH, P.terrain.road, cx, 0.028, ROAD_HALF));
    for (const sz of [-1, 1]) {
      roadG.add(makeBox(len, 0.068, 0.065, P.terrain.roadEdge, cx, 0.034, ROAD_HALF + sz * (ROAD_WIDTH * 0.5 + 0.03)));
    }
  }
  // Cạnh Bắc
  roadG.add(makeBox(outerSpan, 0.055, ROAD_WIDTH, P.terrain.road, 0, 0.028, -ROAD_HALF));
  for (const sz of [-1, 1]) {
    roadG.add(makeBox(outerSpan, 0.068, 0.065, P.terrain.roadEdge, 0, 0.034, -ROAD_HALF + sz * (ROAD_WIDTH * 0.5 + 0.03)));
  }
  // Cạnh Tây & Đông
  const sideLen = ROAD_HALF * 2 - ROAD_WIDTH;
  for (const sx of [-1, 1]) {
    roadG.add(makeBox(ROAD_WIDTH, 0.055, sideLen, P.terrain.road, sx * ROAD_HALF, 0.028, 0));
    for (const ex of [-1, 1]) {
      roadG.add(makeBox(0.065, 0.068, sideLen + 0.12, P.terrain.roadEdge, sx * ROAD_HALF + ex * (ROAD_WIDTH * 0.5 + 0.03), 0.034, 0));
    }
  }
  const roadMesh = mergeGroupToCelMesh(roadG, celOpts);
  roadMesh.name = 'classic-road-ring';
  roadMesh.castShadow = false;
  group.add(roadMesh);

  // 40 đế ô phiến đá (1 InstancedMesh duy nhất — 1 draw call)
  const rimMat = cel({ color: P.terrain.stoneRim, threshold: 0.14 });
  const baseInst = new THREE.InstancedMesh(new THREE.BoxGeometry(TILE_SIZE, 0.06, TILE_SIZE), rimMat, TILE_COUNT);
  baseInst.name = 'classic-tile-bases';
  baseInst.receiveShadow = true;
  baseInst.castShadow = false;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < TILE_COUNT; i++) {
    const p = TILE_POSITIONS[i];
    dummy.position.set(p.x, p.y - 0.03, p.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    baseInst.setMatrixAt(i, dummy.matrix);
  }
  baseInst.instanceMatrix.needsUpdate = true;
  group.add(baseInst);

  // Nét mực xanh đen viền quanh 40 phiến ô + viền mép đường 4 cạnh (gộp 1 BufferGeometry phẳng, 1 draw call)
  const outPos = [];
  const outNorm = [];
  const outIdx = [];
  const inset = TILE_SIZE * 0.5 - 0.022;
  const strokeW = 0.052;
  const pushFlatQuad = (cx, y, cz, sx, sz) => {
    const n = outPos.length / 3;
    const hx = sx * 0.5, hz = sz * 0.5;
    outPos.push(
      cx - hx, y, cz - hz,
      cx + hx, y, cz - hz,
      cx + hx, y, cz + hz,
      cx - hx, y, cz + hz,
    );
    outNorm.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0);
    outIdx.push(n, n + 2, n + 1, n, n + 3, n + 2);
  };
  for (let i = 0; i < TILE_COUNT; i++) {
    const p = TILE_POSITIONS[i];
    const y = p.y + 0.008;
    pushFlatQuad(p.x, y, p.z - inset, TILE_SIZE - 0.01, strokeW);
    pushFlatQuad(p.x, y, p.z + inset, TILE_SIZE - 0.01, strokeW);
    pushFlatQuad(p.x - inset, y, p.z, strokeW, TILE_SIZE - 0.01);
    pushFlatQuad(p.x + inset, y, p.z, strokeW, TILE_SIZE - 0.01);
  }
  // Nét mực xanh đen mảnh dọc mép ngoài và mép trong vành đường 4 cạnh
  const roadInkW = 0.055;
  const roadInkY = 0.072;
  const outerEdge = ROAD_HALF + ROAD_WIDTH * 0.5 + 0.05;
  const innerEdge = ROAD_HALF - ROAD_WIDTH * 0.5 - 0.05;
  // Cạnh Nam chừa khe cầu
  for (const [x0, x1] of [[southMin, bridgeLeft], [bridgeRight, southMax]]) {
    const len = x1 - x0;
    const cx = (x0 + x1) * 0.5;
    pushFlatQuad(cx, roadInkY, outerEdge, len, roadInkW);
    pushFlatQuad(cx, roadInkY, innerEdge, len, roadInkW);
  }
  // Cạnh Bắc
  pushFlatQuad(0, roadInkY, -outerEdge, outerSpan + 0.10, roadInkW);
  pushFlatQuad(0, roadInkY, -innerEdge, innerEdge * 2 + 0.06, roadInkW);
  // Cạnh Tây & Đông
  for (const sx of [-1, 1]) {
    pushFlatQuad(sx * outerEdge, roadInkY, 0, roadInkW, outerSpan + 0.10);
    pushFlatQuad(sx * innerEdge, roadInkY, 0, roadInkW, innerEdge * 2 + 0.06);
  }
  const outlineGeom = new THREE.BufferGeometry();
  outlineGeom.setAttribute('position', new THREE.Float32BufferAttribute(outPos, 3));
  outlineGeom.setAttribute('normal', new THREE.Float32BufferAttribute(outNorm, 3));
  outlineGeom.setIndex(outIdx);
  const outlineInst = new THREE.Mesh(
    outlineGeom,
    cel({ color: P.ink, threshold: -1.0, shadowStrength: 0.0 }),
  );
  outlineInst.name = 'tile-ink-outline';
  outlineInst.castShadow = false;
  outlineInst.receiveShadow = false;
  group.add(outlineInst);

  // Gộp 40 mặt vẽ mực ô vào 1 texture atlas 1024x640 (8 cột x 5 hàng) → đúng 1 draw call
  const createCanvas = options.createCanvas || (typeof globalThis.document !== 'undefined'
    ? () => globalThis.document.createElement('canvas')
    : null);
  if (createCanvas) {
    const cell = 128;
    const atlasCanvas = createCanvas();
    atlasCanvas.width = cell * 8;
    atlasCanvas.height = cell * 5;
    const ctx = atlasCanvas.getContext('2d');
    for (let i = 0; i < TILE_COUNT; i++) {
      const col = i % 8;
      const row = Math.floor(i / 8);
      ctx.save();
      ctx.translate(col * cell, row * cell);
      paintClassicTileFace(ctx, tiles[i] || { type: 'card' }, i, cell, palette, layout);
      ctx.restore();
    }
    const atlasTex = new THREE.CanvasTexture(atlasCanvas);
    atlasTex.colorSpace = THREE.SRGBColorSpace;
    atlasTex.anisotropy = 4;
    atlasTex.needsUpdate = true;

    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];
    const half = TILE_SIZE * 0.5 - 0.015;
    for (let i = 0; i < TILE_COUNT; i++) {
      const p = TILE_POSITIONS[i];
      const y = p.y + 0.004;
      const u0 = (i % 8) / 8;
      const u1 = u0 + 1 / 8;
      const v1 = 1 - Math.floor(i / 8) / 5;
      const v0 = v1 - 1 / 5;
      // Xoay UV theo từng cạnh để dải màu quận hướng ra ngoài/dễ đọc theo chiều bàn
      const uvSet = [
        [u0, v1], [u1, v1], [u1, v0], [u0, v0],
      ];
      const rot = p.side === 1 ? 1 : p.side === 2 ? 2 : p.side === 3 ? 3 : 0;
      const n = positions.length / 3;
      positions.push(
        p.x - half, y, p.z - half,
        p.x + half, y, p.z - half,
        p.x + half, y, p.z + half,
        p.x - half, y, p.z + half,
      );
      normals.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0);
      for (let k = 0; k < 4; k++) {
        const pair = uvSet[(k + rot) % 4];
        uvs.push(pair[0], pair[1]);
      }
      indices.push(n, n + 2, n + 1, n, n + 3, n + 2);
    }
    const decalGeom = new THREE.BufferGeometry();
    decalGeom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    decalGeom.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    decalGeom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    decalGeom.setIndex(indices);
    const decalMat = cel({ color: '#EDE7D9', map: atlasTex, threshold: 0.08, shadowStrength: 0.45 });
    const decalsMesh = new THREE.Mesh(decalGeom, decalMat);
    decalsMesh.name = 'classic-tile-decals';
    decalsMesh.receiveShadow = true;
    group.add(decalsMesh);
  }

  const districtHexes = Object.values(palette.districts || {});
  return {
    group,
    pickTargets: [baseInst],
    tileCount: TILE_COUNT,
    reportColors: [
      P.terrain.road, P.terrain.roadEdge, P.terrain.stone, P.terrain.stoneRim,
      P.ink, ...districtHexes,
    ],
  };
}
