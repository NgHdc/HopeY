// Builder thuần cho đồi nắng giấy ngà trong lòng sa bàn Phố Giấy (không DOM, không globals).
// Dáng đồi có khối nổi 3D rõ ràng (2 tông sáng–bóng phẳng nhẹ + dải đỉnh ấm + 1 nét đồng mức hở thanh mảnh).
import * as THREE from '../../../vendor/three/three.module.js';
import { createCelMaterial, mergeGroupToCelMesh } from '../../../src/render/three/ink.js';

function hillHeightAt(u, v, skewX) {
  const r = Math.min(1, Math.hypot(u, v));
  const bell = 0.5 * (1 + Math.cos(r * Math.PI));
  const h = Math.pow(bell, 1.05);
  const ridge = 1.0 + 0.06 * Math.sin(u * 2.6 + skewX * 3.2);
  return { h, y: h * ridge - 0.04 * r };
}

function makeRollingHillGeom(skewX = 0, baseHex = '#DDD3B8', crestHex = '#E8DDC6') {
  const segA = 16;
  const segR = 6;
  const positions = [];
  const colors = [];
  const indices = [];

  const cBase = new THREE.Color(baseHex);
  const cCrest = new THREE.Color(crestHex);

  positions.push(skewX * 0.42, 1.0, 0);
  colors.push(cCrest.r, cCrest.g, cCrest.b);

  for (let ir = 1; ir <= segR; ir++) {
    const r = ir / segR;
    for (let ia = 0; ia < segA; ia++) {
      const ang = (ia / segA) * Math.PI * 2;
      const u = Math.cos(ang) * r;
      const v = Math.sin(ang) * r;
      const { h, y } = hillHeightAt(u, v, skewX);
      // Dải đỉnh sáng lệch nhẹ về phía nắng chiều (-u, +v) để trông như sườn đồi ký hoạ tự nhiên, không tròn kiểu bánh bao
      const sunCrest = h + (-u * 0.14 + v * 0.10) * (1.0 - r * 0.5);
      const col = sunCrest >= 0.62 ? cCrest : cBase;
      positions.push(u + skewX * h * 0.42, y, v);
      colors.push(col.r, col.g, col.b);
    }
  }

  for (let ia = 0; ia < segA; ia++) {
    const next = (ia + 1) % segA;
    indices.push(0, 1 + next, 1 + ia);
  }
  for (let ir = 1; ir < segR; ir++) {
    const ring0 = 1 + (ir - 1) * segA;
    const ring1 = 1 + ir * segA;
    for (let ia = 0; ia < segA; ia++) {
      const next = (ia + 1) % segA;
      indices.push(ring0 + ia, ring0 + next, ring1 + ia);
      indices.push(ring0 + next, ring1 + next, ring1 + ia);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

// Nét đồng mức ký hoạ mực xanh đen quanh sườn đồi (đọc rõ ở cả 1440 và 390)
function makeSketchContourArc(spec, y0, inkHex) {
  const segA = 18;
  const rMid = 0.58;
  const halfBand = 0.016;
  const startAng = -0.35 * Math.PI;
  const endAng = 0.95 * Math.PI;
  const positions = [];
  const indices = [];

  for (let ia = 0; ia <= segA; ia++) {
    const t = ia / segA;
    const ang = startAng + (endAng - startAng) * t;
    // Thu mảnh hai đầu nét bút tự nhiên
    const taper = Math.sin(t * Math.PI);
    const hb = halfBand * (0.25 + 0.75 * taper);
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    for (const dr of [-hb, hb]) {
      const r = rMid + dr;
      const u = ca * r;
      const v = sa * r;
      const { h, y } = hillHeightAt(u, v, spec.skew);
      const lx = (u + spec.skew * h * 0.42) * spec.rx;
      const ly = y * spec.ry + 0.012;
      const lz = v * spec.rz;
      positions.push(spec.x + lx, y0 + ly, spec.z + lz);
    }
  }
  for (let ia = 0; ia < segA; ia++) {
    const a = ia * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, c, b, b, c, d);
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return new THREE.Mesh(geom, new THREE.MeshBasicMaterial({ color: inkHex }));
}

export function buildClassicHills(palette, layout) {
  const P = palette.inkStyle;
  const celOpts = {
    litTint: new THREE.Color(P.light),
    shadowTint: new THREE.Color(P.shadow),
    deepTint: new THREE.Color(P.deepShadow),
  };
  const cel = (opts = {}) => createCelMaterial({ ...celOpts, ...opts });

  const group = new THREE.Group();
  group.name = 'classic-hills';

  // Bóng 2 tông rõ khối hơn (vẫn dịu giấy ngà) và dáng đồi thuôn xoay chéo thay vì bánh bao tròn
  const hillMatA = cel({ vertexColors: true, threshold: 0.18, shadowStrength: 0.26 });
  const hillMatB = cel({ vertexColors: true, threshold: 0.20, shadowStrength: 0.28 });

  // 2 cụm đồi thuôn dài xoay chéo tự nhiên: thân đồi ấm dịu + dải đỉnh sáng ấm nhẹ (không trắng bệch) + 1 viền mực mảnh gọn (bỏ vòng kép)
  const crestWarm = '#E5DAC0';
  const specs = [
    { x:  2.35, z: -2.55, rx: 1.72, ry: 1.08, rz: 0.86, rotY: -0.38, skew:  0.22, base: P.terrain.mountain, crest: crestWarm },
    { x:  3.05, z: -1.55, rx: 1.22, ry: 0.72, rz: 0.70, rotY:  0.42, skew: -0.18, base: P.terrain.hill,     crest: crestWarm },
    { x: -3.15, z:  1.75, rx: 1.38, ry: 0.80, rz: 0.72, rotY:  0.52, skew: -0.20, base: P.terrain.mountain, crest: crestWarm },
    { x: -2.35, z:  2.60, rx: 1.02, ry: 0.56, rz: 0.58, rotY: -0.28, skew:  0.16, base: P.terrain.hill,     crest: crestWarm },
  ];

  const hillBodyRoot = new THREE.Group();
  const hullRoot = new THREE.Group();
  for (const s of specs) {
    const y0 = layout.terrainHeight(s.x, s.z) - 0.04;
    const baseGeom = makeRollingHillGeom(s.skew, s.base, s.crest);
    const mesh = new THREE.Mesh(baseGeom, new THREE.MeshBasicMaterial({ color: '#FFFFFF' }));
    mesh.position.set(s.x, y0, s.z);
    mesh.rotation.y = s.rotY || 0;
    mesh.scale.set(s.rx, s.ry, s.rz);
    hillBodyRoot.add(mesh);

    // Vỏ ngược (inverted hull) mực xanh đen mảnh gọn cho từng ngọn đồi (chỉ 1 nét viền duy nhất, không viền kép)
    const hullGeom = baseGeom.clone();
    const hPos = hullGeom.attributes.position;
    const hNorm = hullGeom.attributes.normal;
    for (let i = 0; i < hPos.count; i++) {
      hPos.setXYZ(
        i,
        hPos.getX(i) + hNorm.getX(i) * 0.017,
        hPos.getY(i) + hNorm.getY(i) * 0.021,
        hPos.getZ(i) + hNorm.getZ(i) * 0.017,
      );
    }
    const hullMesh = new THREE.Mesh(hullGeom, new THREE.MeshBasicMaterial({ color: P.ink }));
    hullMesh.position.set(s.x, y0, s.z);
    hullMesh.rotation.y = s.rotY || 0;
    hullMesh.scale.set(s.rx, s.ry, s.rz);
    hullRoot.add(hullMesh);
  }
  const hillBodyMesh = mergeGroupToCelMesh(hillBodyRoot, {
    ...celOpts,
    threshold: 0.18,
    shadowStrength: 0.30,
  });
  hillBodyMesh.name = 'classic-hill-bodies';
  hillBodyMesh.castShadow = true;
  hillBodyMesh.receiveShadow = true;
  group.add(hillBodyMesh);

  const hillHullMesh = mergeGroupToCelMesh(hullRoot, {
    ...celOpts,
    threshold: -1.0,
    shadowStrength: 0.0,
    side: THREE.BackSide,
  });
  hillHullMesh.name = 'classic-hill-ink-hull';
  hillHullMesh.castShadow = false;
  hillHullMesh.receiveShadow = false;
  group.add(hillHullMesh);

  return {
    group,
    specs,
    count: specs.length,
    reportColors: [P.terrain.hill, P.terrain.mountain, crestWarm, P.ink],
  };
}
