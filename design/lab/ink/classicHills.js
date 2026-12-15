// Builder thuần cho đồi nắng giấy ngà trong lòng sa bàn Phố Giấy (không DOM, không globals).
// Mọi khối đồi nằm gọn trong BOARD_MIN..BOARD_MAX để terrainOutside === 0 và không đè đường/lô.
import * as THREE from '../../../vendor/three/three.module.js';
import { createCelMaterial, mergeGroupToCelMesh } from '../../../src/render/three/ink.js';

function hillHeightAt(u, v, skewX) {
  const r = Math.min(1, Math.hypot(u, v));
  const bell = 0.5 * (1 + Math.cos(r * Math.PI));
  const h = Math.pow(bell, 0.92);
  const ridge = 1.0 + 0.05 * Math.sin(u * 2.4 + skewX * 3.2);
  return { h, y: h * ridge - 0.05 * r };
}

function makeHillContourRibbon(spec, y0, inkHex) {
  const segA = 32;
  const rMid = 0.48;
  const halfBand = 0.026;
  const positions = [];
  const indices = [];

  for (let ia = 0; ia <= segA; ia++) {
    const ang = (ia / segA) * Math.PI * 2;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    for (const dr of [-halfBand, halfBand]) {
      const r = rMid + dr;
      const u = ca * r;
      const v = sa * r;
      const { h, y } = hillHeightAt(u, v, spec.skew);
      const lx = (u + spec.skew * h * 0.36) * spec.rx;
      const ly = y * spec.ry + 0.014;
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

function makeRollingHillGeom(skewX = 0, baseHex = '#DDD3B8', crestHex = '#ECE2C8') {
  const segA = 28;
  const segR = 10;
  const positions = [];
  const colors = [];
  const indices = [];

  const cBase = new THREE.Color(baseHex);
  const cCrest = new THREE.Color(crestHex);

  // Tâm đỉnh đồi (thuộc dải đỉnh sáng phẳng)
  positions.push(skewX * 0.36, 1.0, 0);
  colors.push(cCrest.r, cCrest.g, cCrest.b);

  for (let ir = 1; ir <= segR; ir++) {
    const r = ir / segR;
    const bell = 0.5 * (1 + Math.cos(r * Math.PI));
    const h = Math.pow(bell, 0.92);
    // Phân bậc cứng 2 mảng phẳng: đỉnh sáng giấy ngà ấm khi h >= 0.56, thân đồi phía dưới
    const col = h >= 0.56 ? cCrest : cBase;
    for (let ia = 0; ia < segA; ia++) {
      const ang = (ia / segA) * Math.PI * 2;
      const u = Math.cos(ang) * r;
      const v = Math.sin(ang) * r;
      const ridge = 1.0 + 0.05 * Math.sin(u * 2.4 + skewX * 3.2);
      const y = h * ridge - 0.05 * r;
      positions.push(u + skewX * h * 0.36, y, v);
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

  // Đồi nắng nằm gọn trong vùng nội khu Đông-Bắc & Tây-Nam (xa đường & sông)
  const hillMatA = cel({ vertexColors: true, threshold: -0.32, shadowStrength: 0.12 });
  const hillMatB = cel({ vertexColors: true, threshold: -0.28, shadowStrength: 0.14 });

  const specs = [
    { x:  2.35, z: -2.45, rx: 1.45, ry: 0.72, rz: 1.15, skew:  0.14, base: P.terrain.mountain, crest: P.terrain.sand, m: hillMatB },
    { x:  3.15, z: -1.35, rx: 1.05, ry: 0.48, rz: 0.92, skew: -0.12, base: P.terrain.hill,     crest: P.terrain.sand, m: hillMatA },
    { x: -3.15, z:  1.85, rx: 1.12, ry: 0.46, rz: 0.96, skew: -0.14, base: P.terrain.hill,     crest: P.terrain.sand, m: hillMatA },
    { x: -2.45, z:  2.85, rx: 0.88, ry: 0.34, rz: 0.78, skew:  0.12, base: P.terrain.mountain, crest: P.terrain.sand, m: hillMatB },
  ];

  const contourRoot = new THREE.Group();
  for (const s of specs) {
    const y0 = layout.terrainHeight(s.x, s.z) - 0.03;
    const mesh = new THREE.Mesh(makeRollingHillGeom(s.skew, s.base, s.crest), s.m);
    mesh.position.set(s.x, y0, s.z);
    mesh.scale.set(s.rx, s.ry, s.rz);
    mesh.receiveShadow = false;
    mesh.castShadow = false;
    group.add(mesh);

    // Một nét đồng mức mực xanh đen mảnh ôm vai đồi (ranh giới dải đỉnh sáng phẳng) để đồi đọc như nét ký hoạ thay vì mảng bẹt
    contourRoot.add(makeHillContourRibbon(s, y0, P.ink));
  }
  const contourMesh = mergeGroupToCelMesh(contourRoot, {
    ...celOpts,
    threshold: -1.0,
    shadowStrength: 0.0,
    side: THREE.DoubleSide,
  });
  contourMesh.name = 'classic-hill-contours';
  contourMesh.castShadow = false;
  contourMesh.receiveShadow = false;
  group.add(contourMesh);

  return {
    group,
    specs,
    count: specs.length,
    reportColors: [P.terrain.hill, P.terrain.mountain, P.terrain.sand, P.ink],
  };
}
