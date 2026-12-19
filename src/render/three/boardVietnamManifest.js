// Trình nạp manifest sa bàn Việt Nam 40 ô (assets/3d/board-vietnam.json) cho lab preview A22.
// Dùng chung bộ nạp GLB, S4 stackMesh và shader tô phẳng 2 bậc từ src/render/three/.
import * as THREE from '../../../vendor/three/three.module.js';
import { PALETTE_INK, createCelMaterial, mergeGroupToCelMesh } from './ink.js';
import { loadCelGLB } from './glbLoader.js';
import { loadStackPaperAsset } from './stackMesh.js';
import { LOT_POSITIONS, LOT_SIZE } from './layout.js';
import { terrainHeight } from './scenicLayout.js';

let manifestPromise;
function loadManifest(url) {
  if (!manifestPromise) manifestPromise = fetch(url).then(res => {
    if (!res.ok) throw new Error(`Không tải được manifest: ${url} (${res.status})`);
    return res.json();
  }).catch(error => { manifestPromise = null; throw error; });
  return manifestPromise;
}

function resolveAssetUrl(relPath) {
  return new URL(`../../../${relPath}`, import.meta.url).href;
}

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

/** Gộp nhiều BufferGeometry có position/normal/uv (dùng chung texture bảng màu 16×16) thành 1 draw call. */
function mergeTexturedGeometries(items) {
  let totalVerts = 0;
  let totalIdx = 0;
  for (const { geom } of items) {
    totalVerts += geom.attributes.position.count;
    totalIdx += geom.index ? geom.index.count : geom.attributes.position.count;
  }
  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const indices = new Uint32Array(totalIdx);

  let vOff = 0;
  let iOff = 0;
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  const normalMat = new THREE.Matrix3();

  for (const { geom, matrix } of items) {
    normalMat.getNormalMatrix(matrix);
    const pos = geom.attributes.position;
    const nrm = geom.attributes.normal;
    const uv = geom.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(matrix);
      positions[(vOff + i) * 3] = v.x;
      positions[(vOff + i) * 3 + 1] = v.y;
      positions[(vOff + i) * 3 + 2] = v.z;
      if (nrm) {
        n.fromBufferAttribute(nrm, i).applyMatrix3(normalMat).normalize();
      } else {
        n.set(0, 1, 0);
      }
      normals[(vOff + i) * 3] = n.x;
      normals[(vOff + i) * 3 + 1] = n.y;
      normals[(vOff + i) * 3 + 2] = n.z;
      if (uv) {
        uvs[(vOff + i) * 2] = uv.getX(i);
        uvs[(vOff + i) * 2 + 1] = uv.getY(i);
      }
    }
    if (geom.index) {
      const idx = geom.index;
      for (let i = 0; i < idx.count; i++) indices[iOff + i] = idx.getX(i) + vOff;
      iOff += idx.count;
    } else {
      for (let i = 0; i < pos.count; i++) indices[iOff + i] = i + vOff;
      iOff += pos.count;
    }
    vOff += pos.count;
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  merged.setIndex(new THREE.BufferAttribute(indices, 1));
  merged.computeBoundingSphere();
  return merged;
}

/** Dựng mặt nước Biển Đông + nhánh sông Hậu tây nam + mặt Hồ Gươm (gộp 1 draw call). */
function buildWaterAdditions(manifest) {
  const root = new THREE.Group();
  const sea = manifest.terrain?.seaEast;
  if (sea) {
    const w = sea.xMax - sea.xMin;
    const d = sea.zMax - sea.zMin;
    const cz = (sea.zMin + sea.zMax) * 0.5;
    // Bải nước nông ven bờ + vùng biển sâu nằm gọn trong khung sa bàn (không nhô lơ lửng quá mép đất)
    root.add(makeBox(w * 0.52, 0.06, d, sea.waterColor, sea.xMin + w * 0.26, sea.waterY, cz));
    root.add(makeBox(w * 0.50, 0.06, d, sea.deepColor, sea.xMin + w * 0.75, sea.waterY - 0.005, cz));
    // Dải bọt sóng vẽ tay dọc bờ biển đông
    for (let i = 0; i < 11; i++) {
      const z = sea.zMin + 0.8 + i * 1.42;
      const sway = Math.sin(i * 1.35) * 0.06;
      root.add(makeBox(0.08, 0.018, 0.86, sea.foamColor, sea.xMin + 0.14 + sway, sea.waterY + 0.036, z, 0, sway * 0.3, 0));
      if (i % 2 === 0) {
        root.add(makeBox(0.06, 0.018, 0.58, sea.foamColor, sea.xMin + 0.56 - sway, sea.waterY + 0.036, z + 0.35, 0, -sway * 0.25, 0));
      }
    }
  }

  // Mặt nước nhánh sông Hậu (sông thứ 2 chảy qua tây nam & cắt đường cạnh Tây)
  const river2 = manifest.terrain?.rivers?.find(r => r.id === 'song-hau');
  if (river2 && Array.isArray(river2.points)) {
    const pts = river2.points;
    const hw = river2.halfWidth || 0.42;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, z0] = pts[i];
      const [x1, z1] = pts[i + 1];
      const dx = x1 - x0;
      const dz = z1 - z0;
      const len = Math.hypot(dx, dz) + 0.24;
      const mx = (x0 + x1) * 0.5;
      const mz = (z0 + z1) * 0.5;
      const ang = Math.atan2(dx, dz);
      root.add(makeBox(hw * 2.0, 0.05, len, PALETTE_INK.terrain.water, mx, 0.02, mz, 0, ang, 0));
      root.add(makeBox(hw * 0.38, 0.02, len * 0.72, PALETTE_INK.terrain.waterFoam, mx, 0.048, mz, 0, ang, 0));
    }
  }

  // Mặt nước Hồ Gươm dưới Tháp Rùa
  const hoGuom = manifest.landmarks?.find(l => l.lake);
  if (hoGuom) {
    const [lx, , lz] = hoGuom.pos;
    const lakeMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(hoGuom.lake.rx, hoGuom.lake.rx * 1.05, 0.04, 16),
      new THREE.MeshBasicMaterial({ color: '#588D88' }),
    );
    lakeMesh.scale.set(1, 1, hoGuom.lake.rz / hoGuom.lake.rx);
    lakeMesh.position.set(lx, 0.035, lz);
    root.add(lakeMesh);
  }

  const merged = mergeGroupToCelMesh(root, { threshold: 0.12, shadowStrength: 0.45 });
  merged.name = 'a22-water-additions';
  merged.castShadow = false;
  merged.receiveShadow = true;
  return merged;
}

function buildFenceInstances(manifest) {
  const cfg = manifest.roadside?.lotFences;
  if (!cfg?.enabled || !Array.isArray(cfg.tiles)) return null;
  const root = new THREE.Group();
  const hw = LOT_SIZE.w * 0.47, hd = LOT_SIZE.d * 0.47, h = cfg.height || 0.16;
  const rail = cfg.color || PALETTE_INK.arch.wood;
  const post = cfg.postColor || PALETTE_INK.foliage.trunk;
  root.add(makeBox(hw * 2, 0.026, 0.024, rail, 0, h * 0.72, -hd));
  root.add(makeBox(hw * 2, 0.022, 0.022, rail, 0, h * 0.36, -hd));
  for (const sx of [-hw, hw]) {
    root.add(makeBox(0.024, 0.026, hd * 1.75, rail, sx, h * 0.72, -hd * 0.12));
    root.add(makeBox(0.036, h, 0.036, post, sx, h * 0.5, -hd));
    root.add(makeBox(0.036, h, 0.036, post, sx, h * 0.5, hd * 0.72));
  }
  root.add(makeBox(0.034, h, 0.034, post, 0, h * 0.5, -hd));
  const template = mergeGroupToCelMesh(root, { threshold: 0.18, shadowStrength: 0.68 });
  const mesh = new THREE.InstancedMesh(template.geometry, template.material, cfg.tiles.length);
  mesh.name = 'manifest-lot-fences';
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  const dummy = new THREE.Object3D();
  cfg.tiles.forEach((idx, i) => {
    const lp = LOT_POSITIONS[idx];
    dummy.position.set(lp.x, lp.y + 0.06, lp.z);
    dummy.rotation.y = [Math.PI, Math.PI * 0.5, 0, -Math.PI * 0.5][lp.side];
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  return mesh;
}

/** Dựng bờ cát đông, cầu nhỏ sông thứ 2 và đồ ven đường bổ sung. */
function buildStaticAdditions(manifest) {
  const root = new THREE.Group();

  // 1. Dải bãi cát vàng nhạt bờ Đông (chừa khoảng thoáng với dãy lô Đông x <= 7.09)
  const sea = manifest.terrain?.seaEast;
  if (sea) {
    const d = sea.zMax - sea.zMin;
    const cz = (sea.zMin + sea.zMax) * 0.5;
    const sw = sea.shoreWidth || 0.24;
    root.add(makeBox(sw, 0.09, d, sea.sandColor, sea.xMin - sw * 0.45, -0.05, cz));
  }

  // 2. Cầu nhỏ bắc qua nhánh sông thứ 2 (cạnh Tây) + đá bờ sông
  const river2 = manifest.terrain?.rivers?.find(r => r.id === 'song-hau');
  if (river2?.bridge) {
    const [bx, by, bz] = river2.bridge.pos;
    const bg = new THREE.Group();
    bg.position.set(bx, by, bz);
    bg.rotation.y = river2.bridge.rotY || 0;
    const span = river2.bridge.span || 0.96;
    const bw = river2.bridge.width || 0.92;
    // Mặt cầu hơi vồng + 2 mố đá + lan can nhịp không đều
    bg.add(makeBox(span, 0.08, bw, PALETTE_INK.arch.bridgeDeck, 0, 0.06, 0));
    bg.add(makeBox(0.18, 0.18, bw + 0.06, PALETTE_INK.arch.bridgePier, -span * 0.44, -0.02, 0));
    bg.add(makeBox(0.18, 0.18, bw + 0.06, PALETTE_INK.arch.bridgePier, span * 0.44, -0.02, 0));
    for (const rz of [-bw * 0.46, bw * 0.46]) {
      bg.add(makeBox(span, 0.035, 0.04, PALETTE_INK.arch.wood, 0, 0.21, rz));
      for (const px of [-0.40, -0.14, 0.18, 0.42]) {
        bg.add(makeBox(0.045, 0.14, 0.045, PALETTE_INK.arch.stoneOchre, px, 0.14, rz));
      }
    }
    root.add(bg);
    // Vài tảng đá bờ ven nhánh sông thứ 2
    const rockCols = [PALETTE_INK.arch.stoneMid, PALETTE_INK.arch.stoneOchre, PALETTE_INK.terrain.bank];
    for (let i = 0; i < 10; i++) {
      const t = i / 9;
      const rx = -4.6 + t * 3.5;
      const rz = 1.72 + t * 0.72 + (i % 2 === 0 ? 0.54 : -0.54);
      const y0 = Math.max(0.02, terrainHeight(rx, rz));
      root.add(makeBox(0.18, 0.11, 0.15, rockCols[i % rockCols.length], rx, y0 + 0.04, rz, 0, i * 0.6, 0));
    }
  }

  // 4. Cột điện + dây võng dọc cạnh Bắc & Đông
  for (const line of manifest.roadside?.powerPoles || []) {
    const anchors = [];
    for (const [px, pz] of line.points) {
      const y0 = Math.max(0.02, terrainHeight(px, pz));
      root.add(makeCyl(0.025, 0.036, 1.02, 6, '#9FA5A6', px, y0 + 0.51, pz));
      root.add(makeBox(0.10, 0.05, 0.10, '#858B8C', px, y0 + 0.025, pz));
      const isEast = line.side === 'east';
      root.add(makeBox(isEast ? 0.30 : 0.04, 0.032, isEast ? 0.04 : 0.30, '#6E7478', px, y0 + 0.94, pz));
      anchors.push(new THREE.Vector3(px, y0 + 0.96, pz));
    }
    for (let i = 0; i < anchors.length - 1; i++) {
      const a = anchors[i];
      const b = anchors[i + 1];
      const mid = a.clone().lerp(b, 0.5);
      mid.y -= 0.09;
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
      root.add(new THREE.Mesh(
        new THREE.TubeGeometry(curve, 10, 0.007, 4, false),
        new THREE.MeshBasicMaterial({ color: PALETTE_INK.ink }),
      ));
    }
  }

  // 5. Quán nước vỉa hè bổ sung
  for (const stall of manifest.roadside?.teaStalls || []) {
    const [sx, sz] = stall.pos;
    const y0 = Math.max(0.02, terrainHeight(sx, sz));
    const sg = new THREE.Group();
    sg.position.set(sx, y0, sz);
    sg.rotation.y = stall.rotY || 0;
    sg.add(makeBox(0.50, 0.02, 0.42, '#C8BCA6', 0, 0.01, 0));
    sg.add(makeBox(0.22, 0.03, 0.16, PALETTE_INK.arch.wood, 0, 0.13, 0));
    sg.add(makeBox(0.09, 0.09, 0.09, '#4E7A9C', -0.18, 0.05, 0.04));
    sg.add(makeBox(0.09, 0.09, 0.09, '#AE5242', 0.18, 0.05, -0.04));
    sg.add(makeCyl(0.014, 0.016, 0.50, 5, '#7A5E4D', -0.06, 0.25, -0.05));
    const canopy = new THREE.Mesh(
      new THREE.ConeGeometry(0.30, 0.13, 8),
      new THREE.MeshBasicMaterial({ color: stall.umbrellaColor || '#AE5242' }),
    );
    canopy.position.set(-0.06, 0.52, -0.05);
    sg.add(canopy);
    root.add(sg);
  }

  // 6. Xe máy đỗ bổ sung dọc lề đường
  for (const bike of manifest.roadside?.motorbikes || []) {
    const [mx, mz] = bike.pos;
    const y0 = Math.max(0.02, terrainHeight(mx, mz));
    const bg = new THREE.Group();
    bg.position.set(mx, y0, mz);
    bg.rotation.y = bike.rotY || 0;
    bg.rotation.z = 0.09;
    for (const wx of [-0.14, 0.14]) {
      bg.add(makeCyl(0.072, 0.072, 0.04, 7, '#2C3544', wx, 0.072, 0, Math.PI / 2, 0, 0));
    }
    bg.add(makeBox(0.24, 0.08, 0.085, bike.color || '#C93A2B', -0.02, 0.14, 0));
    bg.add(makeBox(0.09, 0.15, 0.095, '#EFE7D8', 0.11, 0.18, 0, 0, 0, -0.25));
    bg.add(makeBox(0.21, 0.045, 0.088, '#4D3B32', -0.05, 0.20, 0));
    bg.add(makeBox(0.03, 0.022, 0.17, '#3B4554', 0.11, 0.29, 0));
    root.add(bg);
  }

  const merged = mergeGroupToCelMesh(root, { threshold: 0.18, shadowStrength: 0.68 });
  merged.name = 'a22-roadside-fences-additions';
  merged.castShadow = true;
  merged.receiveShadow = true;
  return merged;
}

/** Nạp toàn bộ manifest A22 và trả về { group, ready, updateOwners, getReportObjects }. */
export function buildVietnamManifestLayer(manifestUrl = 'assets/3d/board-vietnam.json') {
  const group = new THREE.Group();
  group.name = 'a22-vietnam-manifest';

  const reportObjects = [];
  const footprints = [];
  const waterways = [];
  const powerLines = { poles: [], wires: [] };
  let landmarkFlagMesh = null;
  let landmarkDefs = [];

  const ready = (async () => {
    const manifest = await loadManifest(resolveAssetUrl(manifestUrl));
    waterways.push(...(manifest.terrain?.rivers || []).filter(r => Array.isArray(r.points)));
    for (const line of manifest.roadside?.powerPoles || []) {
      const points = line.points || [];
      powerLines.poles.push(...points.map(([x, z]) => ({ x, z, radius: 0.05 })));
      for (let i = 1; i < points.length; i++) powerLines.wires.push([
        { x: points[i - 1][0], z: points[i - 1][1] },
        { x: points[i][0], z: points[i][1] },
      ]);
    }

    // 1. Nạp bảng màu 16×16 dùng chung cho 4 công trình góc
    const paletteTex = await new Promise((resolve, reject) => {
      const loader = new THREE.TextureLoader();
      loader.load(resolveAssetUrl(manifest.paletteTexture), tex => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.magFilter = THREE.NearestFilter;
        tex.minFilter = THREE.NearestFilter;
        tex.generateMipmaps = false;
        tex.flipY = false;
        tex.needsUpdate = true;
        resolve(tex);
      }, undefined, reject);
    });

    // 2. Nạp 4 công trình góc GLB và gộp thành 1 draw call (chung texture bảng màu 16×16)
    const cornerGeoms = [];
    const dummy = new THREE.Object3D();
    for (const c of manifest.corners || []) {
      const glb = await loadCelGLB(resolveAssetUrl(c.model), { map: paletteTex });
      const [cx, , cz] = c.pos;
      const cy = Math.max(0.05, terrainHeight(cx, cz)) - 0.02;
      dummy.position.set(cx, cy, cz);
      dummy.rotation.set(0, c.rotY || 0, 0);
      dummy.scale.setScalar(c.scale || 1.0);
      dummy.updateMatrix();

      let tris = 0;
      for (const m of glb.meshes) {
        tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
        cornerGeoms.push({ geom: m.geometry, matrix: dummy.matrix.clone() });
      }
      reportObjects.push({
        id: c.id,
        kind: 'house',
        tris: Math.round(tris),
        colors: [
          { hex: PALETTE_INK.arch.roofRed, sourceHex: null },
          { hex: PALETTE_INK.arch.wallCream, sourceHex: null },
          { hex: PALETTE_INK.arch.wood, sourceHex: null },
        ],
      });
    }
    if (cornerGeoms.length) {
      const mergedCorners = mergeTexturedGeometries(cornerGeoms);
      const cornerMat = createCelMaterial({
        color: '#FFFFFF',
        map: paletteTex,
        threshold: 0.16,
        shadowStrength: 0.72,
      });
      const cornerMesh = new THREE.Mesh(mergedCorners, cornerMat);
      cornerMesh.name = 'a22-corners-batched';
      cornerMesh.castShadow = true;
      cornerMesh.receiveShadow = true;
      group.add(cornerMesh);
    }

    // 3. Nạp 4 địa danh S4 ở giữa bàn (Cầu Rồng đã có từ createBoard3D) và gộp chung 1 cel mesh để tiết kiệm draw call
    landmarkDefs = manifest.landmarks || [];
    const stackLandmarks = landmarkDefs.filter(l => l.source === 'stack');
    const lmRoot = new THREE.Group();
    await Promise.all(stackLandmarks.map(async lm => {
      const asset = await loadStackPaperAsset(lm.stackId, {
        targetWidth: lm.targetWidth || 1.7,
        maxTriangles: 5000,
      });
      const mesh = asset.mesh;
      const [lx, ly, lz] = lm.pos;
      mesh.position.set(lx, ly ?? 0.07, lz);
      mesh.rotation.y = lm.rotY || 0;
      lmRoot.add(mesh);
      reportObjects.push({
        id: lm.id,
        kind: 'landmark',
        tris: asset.triangles,
        colors: (asset.colors || []).map(c => ({ hex: c.hex, sourceHex: c.sourceHex ?? null })),
      });
    }));
    if (lmRoot.children.length) {
      const mergedLm = mergeGroupToCelMesh(lmRoot, { threshold: 0.16, shadowStrength: 0.68 });
      mergedLm.name = 'a22-central-landmarks-batched';
      mergedLm.castShadow = true;
      mergedLm.receiveShadow = true;
      group.add(mergedLm);
    }

    // 4. Đèn/cờ báo chủ quận bên cạnh 5 địa danh (1 InstancedMesh = 2 draw calls)
    if (landmarkDefs.length) {
      const flagGeom = new THREE.CylinderGeometry(0.10, 0.13, 0.24, 6);
      const flagMat = createCelMaterial({ color: '#FFFFFF', threshold: 0.14, shadowStrength: 0.5 });
      landmarkFlagMesh = new THREE.InstancedMesh(flagGeom, flagMat, landmarkDefs.length);
      landmarkFlagMesh.name = 'a22-landmark-district-lamps';
      landmarkFlagMesh.castShadow = false;
      landmarkFlagMesh.receiveShadow = false;
      const neutral = new THREE.Color(PALETTE_INK.arch.stoneOchreLight);
      for (let i = 0; i < landmarkDefs.length; i++) {
        const [lx, ly, lz] = landmarkDefs[i].pos;
        dummy.position.set(lx + 0.55, (ly ?? 0.07) + 0.16, lz + 0.45);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        landmarkFlagMesh.setMatrixAt(i, dummy.matrix);
        landmarkFlagMesh.setColorAt(i, neutral);
      }
      landmarkFlagMesh.instanceMatrix.needsUpdate = true;
      landmarkFlagMesh.instanceColor.needsUpdate = true;
      group.add(landmarkFlagMesh);
    }

    // 5. Biển Đông + nhánh sông thứ 2 + Hồ Gươm + cầu nhỏ + rào 22 lô + đồ ven đường
    const waterMesh = buildWaterAdditions(manifest);
    const staticMesh = buildStaticAdditions(manifest);
    group.add(waterMesh, staticMesh);
    const fences = buildFenceInstances(manifest);
    if (fences) group.add(fences);
    for (const item of [...(manifest.roadside?.teaStalls || []), ...(manifest.roadside?.motorbikes || [])])
      footprints.push([item.pos[0], item.pos[1], item.footprintRadius || 0.22]);
    for (const corner of manifest.corners || []) footprints.push([corner.pos[0], corner.pos[2], 0.3]);
    for (const landmark of manifest.landmarks || [])
      footprints.push([landmark.pos[0], landmark.pos[2], landmark.lake ? 0.6 : 0.35]);

    const staticTris = (staticMesh.geometry.index?.count || staticMesh.geometry.attributes.position.count) / 3;
    reportObjects.push({
      id: 'a22-fences-roadside-bridge2',
      kind: 'prop',
      tris: Math.round(staticTris),
      colors: [
        { hex: PALETTE_INK.arch.wood, sourceHex: null },
        { hex: PALETTE_INK.arch.bridgeDeck, sourceHex: null },
        { hex: PALETTE_INK.terrain.sand, sourceHex: null },
      ],
    });
    return manifest;
  })();

  function updateOwners(view) {
    if (!landmarkFlagMesh || !landmarkDefs.length) return;
    const neutral = new THREE.Color(PALETTE_INK.arch.stoneOchreLight);
    const col = new THREE.Color();
    for (let i = 0; i < landmarkDefs.length; i++) {
      const lm = landmarkDefs[i];
      const tiles = lm.tiles || [];
      let ownerSeat = null;
      for (const t of tiles) {
        if (view?.owner?.[t] != null) { ownerSeat = view.owner[t]; break; }
      }
      const hex = ownerSeat != null ? view?.players?.[ownerSeat]?.color : null;
      landmarkFlagMesh.setColorAt(i, hex ? col.set(hex) : neutral);
    }
    landmarkFlagMesh.instanceColor.needsUpdate = true;
  }

  return {
    group,
    ready,
    updateOwners,
    getReportObjects: () => reportObjects,
    getFootprints: () => footprints,
    getWaterways: () => waterways,
    getPowerLines: () => powerLines,
  };
}


