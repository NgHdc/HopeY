// Builder thuần cho sông, Hồ Sen trung tâm, đá kè bờ, cầu gỗ-đá và thuyền đò Phố Giấy (không DOM, không globals).
import * as THREE from '../../../../vendor/three/three.module.js';
import { createCelMaterial, mergeGroupToCelMesh } from '../ink.js';

function makeBox(w, h, d, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color }));
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  return m;
}

export function buildClassicRiverAndBridge(palette, layout) {
  const P = palette.inkStyle;
  const A = P.architecture;
  const celOpts = {
    litTint: new THREE.Color(P.light),
    shadowTint: new THREE.Color(P.shadow),
    deepTint: new THREE.Color(P.deepShadow),
  };
  const cel = (opts = {}) => createCelMaterial({ ...celOpts, ...opts });

  const group = new THREE.Group();
  group.name = 'classic-river-and-bridge';

  const {
    BOARD_MAX_Z, ROAD_HALF, ROAD_WIDTH, WATER_Y, BRIDGE_X, BRIDGE_Z,
    POND_X, POND_Z, POND_RX, POND_RZ,
  } = layout;

  // 1. Dải mặt sông từ cửa Nam Hồ Sen (zStart) chảy mượt ra mép Nam (BOARD_MAX_Z) — không đâm ngang vào giữa hồ
  const segZ = 32;
  const segX = 6;
  const positions = [];
  const uvs = [];
  const indices = [];
  const zStart = POND_Z + POND_RZ * 0.74;
  const zEnd = BOARD_MAX_Z;
  for (let iz = 0; iz <= segZ; iz++) {
    const tz = iz / segZ;
    const z = zStart + (zEnd - zStart) * tz;
    const cx = layout.riverCenterX(z);
    const hw = layout.riverHalfWidth(z) + 0.14;
    for (let ix = 0; ix <= segX; ix++) {
      const tx = ix / segX;
      positions.push(cx + (tx * 2 - 1) * hw, WATER_Y, z);
      uvs.push(tx, tz);
    }
  }
  const stride = segX + 1;
  for (let iz = 0; iz < segZ; iz++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iz * stride + ix, b = a + 1, c = a + stride, d = c + 1;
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
      uWater: { value: new THREE.Color(P.terrain.water) },
      uDeep: { value: new THREE.Color(P.terrain.waterDeep) },
      uFoam: { value: new THREE.Color(P.terrain.waterFoam) },
      uInk: { value: new THREE.Color(P.ink) },
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform float uTime; uniform vec3 uWater; uniform vec3 uDeep; uniform vec3 uFoam; uniform vec3 uInk;
      varying vec2 vUv;
      float curvedRipple(vec2 uv, float cx, float cy, float len, float amp, float thick) {
        float dy = uv.y - cy; dy -= floor(dy + 0.5);
        float dx = (uv.x - cx) - sin(dy * 48.0 + cx * 9.0) * amp;
        float along = 1.0 - smoothstep(len * 0.45, len * 0.5, abs(dy));
        float across = 1.0 - smoothstep(thick * 0.4, thick, abs(dx));
        return along * across;
      }
      void main() {
        float edge = min(vUv.x, 1.0 - vUv.x);
        float joinFade = smoothstep(0.0, 0.14, vUv.y);
        vec3 col = mix(uWater, uDeep, step(0.30, edge) * 0.28 * joinFade);
        float bankFoam = (1.0 - smoothstep(0.015, 0.055, edge)) * 0.48 * joinFade;
        float flow = fract(vUv.y - uTime * 0.028);
        float r1 = curvedRipple(vec2(vUv.x, flow), 0.28, 0.16, 0.09, 0.018, 0.010);
        float r2 = curvedRipple(vec2(vUv.x, flow), 0.72, 0.46, 0.08, 0.016, 0.010);
        float r3 = curvedRipple(vec2(vUv.x, flow), 0.40, 0.76, 0.10, 0.017, 0.010);
        float inkLine = clamp(max(r1, max(r2, r3)), 0.0, 1.0) * joinFade;
        float g1 = curvedRipple(vec2(vUv.x, fract(vUv.y - uTime * 0.036)), 0.64, 0.28, 0.08, 0.014, 0.009);
        float g2 = curvedRipple(vec2(vUv.x, fract(vUv.y - uTime * 0.036)), 0.30, 0.64, 0.07, 0.013, 0.009);
        col = mix(col, uFoam, clamp(bankFoam + max(g1, g2) * 0.44 * joinFade, 0.0, 0.62));
        col = mix(col, uInk, inkLine * 0.34);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
  const waterMesh = new THREE.Mesh(waterGeom, waterMat);
  waterMesh.name = 'classic-river-surface';
  group.add(waterMesh);

  // 2. Mặt nước Hồ Sen trung tâm dáng uốn cong hữu cơ (khớp pondNormDist, không tròn cứng kiểu lỗ khoá)
  const pondGeom = new THREE.CircleGeometry(1, 24);
  const pPos = pondGeom.attributes.position;
  for (let i = 1; i < pPos.count; i++) {
    const vx = pPos.getX(i);
    const vy = pPos.getY(i);
    const ang = Math.atan2(-vy, vx);
    const lobe = 1.0 + 0.16 * Math.sin(2.0 * ang + 0.7) + 0.09 * Math.cos(3.0 * ang - 0.4);
    pPos.setXY(i, vx * lobe, vy * lobe);
  }
  pondGeom.rotateX(-Math.PI / 2);
  pondGeom.scale(POND_RX + 0.14, 1, POND_RZ + 0.14);
  pondGeom.computeVertexNormals();
  const pondMat = new THREE.ShaderMaterial({
    uniforms: {
      uWater: { value: new THREE.Color(P.terrain.water) },
      uDeep: { value: new THREE.Color(P.terrain.waterDeep) },
      uFoam: { value: new THREE.Color(P.terrain.waterFoam) },
      uInk: { value: new THREE.Color(P.ink) },
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform vec3 uWater; uniform vec3 uDeep; uniform vec3 uFoam; uniform vec3 uInk;
      varying vec2 vUv;
      void main() {
        float r = length(vUv);
        vec3 col = mix(uDeep, uWater, step(0.55, r));
        // Ẩn bọt bờ ngay cửa nối sông (phía Nam: vUv.y < -0.55, |vUv.x| < 0.42)
        float outletMask = 1.0 - (1.0 - smoothstep(-0.72, -0.48, vUv.y)) * (1.0 - smoothstep(0.28, 0.50, abs(vUv.x)));
        float shoreFoam = smoothstep(0.84, 0.96, r) * 0.42 * outletMask;
        float ring = smoothstep(0.018, 0.0, abs(r - 0.68)) * step(0.1, sin(atan(vUv.y, vUv.x) * 3.0 + 0.8));
        col = mix(col, uFoam, shoreFoam);
        col = mix(col, uInk, ring * 0.24);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
  const pondMesh = new THREE.Mesh(pondGeom, pondMat);
  pondMesh.position.set(POND_X, WATER_Y - 0.001, POND_Z);
  pondMesh.name = 'classic-lotus-pond';
  group.add(pondMesh);

  // Vài lá sen xanh xô thơm nổi phẳng trên Hồ Sen (1 InstancedMesh)
  const padSpecs = [
    [-0.55, -0.35, 0.22], [-0.25, -0.58, 0.18], [-0.72, 0.05, 0.16],
    [ 0.45, -0.45, 0.20], [ 0.68, -0.10, 0.17], [ 0.20,  0.42, 0.19],
  ];
  const padGeom = new THREE.CylinderGeometry(1, 1, 0.012, 7);
  const padInst = new THREE.InstancedMesh(padGeom, cel({ color: P.foliage.olive, threshold: 0.08, shadowStrength: 0.35 }), padSpecs.length);
  padInst.castShadow = false;
  padInst.receiveShadow = false;
  const dummy = new THREE.Object3D();
  padSpecs.forEach(([ox, oz, r], idx) => {
    dummy.position.set(POND_X + ox, WATER_Y + 0.010, POND_Z + oz);
    dummy.rotation.set(0, idx * 1.1, 0);
    dummy.scale.set(r, 1, r * 0.88);
    dummy.updateMatrix();
    padInst.setMatrixAt(idx, dummy.matrix);
  });
  padInst.instanceMatrix.needsUpdate = true;
  group.add(padInst);

  // 3. Đá kè bờ sông và quanh Hồ Sen gom cụm tự nhiên (0 vật nổi)
  const bankSpecs = [];
  let bSeed = 91;
  const bRand = () => ((bSeed = (bSeed * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 28; i++) {
    if (bRand() < 0.20) continue;
    const t = (i + bRand() * 0.8) / 28;
    const z = POND_Z + POND_RZ * 0.65 + (BOARD_MAX_Z - 0.35 - (POND_Z + POND_RZ * 0.65)) * t;
    if (Math.abs(z - ROAD_HALF) < 0.92) continue;
    const cx = layout.riverCenterX(z);
    const hw = layout.riverHalfWidth(z);
    for (const side of [-1, 1]) {
      if (bRand() < 0.22) continue;
      const sx = cx + side * (hw + 0.06 + bRand() * 0.14);
      const sc = 0.06 + bRand() * 0.08;
      bankSpecs.push({ x: sx, z, sc, ry: bRand() * 6.28, dark: bRand() < 0.35 });
    }
  }
  // Đá bo quanh Hồ Sen
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2 + bRand() * 0.22;
    const sx = POND_X + Math.cos(ang) * (POND_RX + 0.08 + bRand() * 0.10);
    const sz = POND_Z + Math.sin(ang) * (POND_RZ + 0.08 + bRand() * 0.10);
    if (sz > POND_Z + POND_RZ * 0.6 && Math.abs(sx - layout.riverCenterX(sz)) < layout.riverHalfWidth(sz) + 0.2) continue;
    bankSpecs.push({ x: sx, z: sz, sc: 0.07 + bRand() * 0.06, ry: bRand() * 6.28, dark: bRand() < 0.4 });
  }

  const stGeom = new THREE.IcosahedronGeometry(1, 0);
  stGeom.computeBoundingBox();
  const stMat = cel({ color: '#EAE5DA', threshold: 0.14, shadowStrength: 0.55 });
  const bankStones = new THREE.InstancedMesh(stGeom, stMat, bankSpecs.length);
  bankStones.name = 'classic-river-bank-stones';
  bankStones.castShadow = false;
  bankStones.receiveShadow = true;
  const cSL = new THREE.Color(A.stoneLight);
  const cSD = new THREE.Color(A.stoneMid);
  bankSpecs.forEach((s, idx) => {
    const y = layout.terrainHeight(s.x, s.z);
    dummy.position.set(s.x, y + 0.05, s.z);
    dummy.rotation.set(idx * 0.3, s.ry, idx * 0.2);
    dummy.scale.set(s.sc * 1.2, s.sc * 0.50, s.sc * 1.1);
    dummy.updateMatrix();
    const bottom = stGeom.boundingBox.clone().applyMatrix4(dummy.matrix).min.y;
    dummy.position.y += y - bottom;
    dummy.updateMatrix();
    bankStones.setMatrixAt(idx, dummy.matrix);
    bankStones.setColorAt(idx, s.dark ? cSD : cSL);
  });
  bankStones.instanceMatrix.needsUpdate = true;
  if (bankStones.instanceColor) bankStones.instanceColor.needsUpdate = true;
  group.add(bankStones);

  // 4. Cầu gỗ-đá nhỏ bắc qua sông giữa Ga Bắc (5) và Bến Đò (6)
  // Chỉ gắn 2 đèn đầu cầu đối chéo với quầng gọn để không bị rối quầng sáng quanh cầu
  const bg = new THREE.Group();
  const span = 1.06;
  const depth = ROAD_WIDTH + 0.06;
  for (const sx of [-1, 1]) bg.add(makeBox(0.24, 0.54, depth + 0.06, A.bridgePier, sx * 0.44, -0.20, 0));
  bg.add(makeBox(0.35, 0.08, depth, A.wood, -0.34, 0.075, 0, 0, 0, 0.12));
  bg.add(makeBox(0.42, 0.085, depth, A.bridgeDeck, 0, 0.10, 0));
  bg.add(makeBox(0.35, 0.08, depth, A.wood, 0.34, 0.075, 0, 0, 0, -0.12));

  const layouts = {
    '-1': [[-0.47, true, 0.165, true], [-0.18, false, 0.170, false], [0.15, false, 0.160, false], [0.46, true, 0.168, false]],
    '1':  [[-0.46, true, 0.168, false], [-0.11, false, 0.162, false], [0.22, false, 0.172, false], [0.47, true, 0.165, true]],
  };
  const bridgeGlowG = new THREE.Group();
  const bridgeHaloG = new THREE.Group();
  const camLook = new THREE.Vector3(3.8, 8.6, 10.8).normalize();
  const haloQuat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), camLook);

  for (const side of [-1, 1]) {
    const rz = side * (depth * 0.5 - 0.03);
    bg.add(makeBox(span * 0.51, 0.046, 0.046, A.wood, -span * 0.24, 0.22, rz, 0, 0, 0.024));
    bg.add(makeBox(span * 0.50, 0.044, 0.046, A.wood, span * 0.25, 0.216, rz, 0, 0, -0.024));
    for (const [bx, isEnd, py, hasLamp] of layouts[String(side)]) {
      bg.add(makeBox(isEnd ? 0.075 : 0.048, isEnd ? 0.22 : 0.185, isEnd ? 0.075 : 0.048, isEnd ? A.bridgePier : A.wood, bx, py, rz));
      if (hasLamp) {
        const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), new THREE.MeshBasicMaterial({ color: A.lampYellow }));
        lamp.position.set(bx, py + 0.155, rz);
        bridgeGlowG.add(lamp);
        const bHalo = new THREE.Mesh(new THREE.CircleGeometry(0.20, 8), new THREE.MeshBasicMaterial({ color: A.lampHalo }));
        bHalo.quaternion.copy(haloQuat);
        bHalo.position.set(bx - camLook.x * 0.08, py + 0.155 - camLook.y * 0.08, rz - camLook.z * 0.08);
        bridgeHaloG.add(bHalo);
      }
    }
  }
  const bridgeMesh = mergeGroupToCelMesh(bg, celOpts);
  bridgeMesh.name = 'classic-road-bridge';
  bridgeMesh.position.set(BRIDGE_X, 0, BRIDGE_Z);
  const bridgeGlowMesh = mergeGroupToCelMesh(bridgeGlowG, { ...celOpts, threshold: -1.0, shadowStrength: 0.0, depthWrite: false });
  bridgeGlowMesh.position.set(BRIDGE_X, 0, BRIDGE_Z);
  bridgeGlowMesh.castShadow = false;
  bridgeGlowMesh.receiveShadow = false;
  bridgeGlowMesh.renderOrder = 4;
  const bridgeHaloMesh = mergeGroupToCelMesh(bridgeHaloG, {
    ...celOpts, threshold: -1.0, shadowStrength: 0.0, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide,
  });
  bridgeHaloMesh.position.set(BRIDGE_X, 0, BRIDGE_Z);
  bridgeHaloMesh.castShadow = false;
  bridgeHaloMesh.receiveShadow = false;
  bridgeHaloMesh.renderOrder = 3;
  group.add(bridgeMesh, bridgeGlowMesh, bridgeHaloMesh);

  // 5. Thuyền đò gỗ nhỏ trôi trên khúc sông giữa bàn
  const boatG = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.05, 0.48, 5), new THREE.MeshBasicMaterial({ color: A.wood }));
  hull.rotation.x = Math.PI / 2; hull.scale.set(1.25, 1, 0.65); hull.position.y = 0.02;
  const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.18, 6, 1, false, 0, Math.PI), new THREE.MeshBasicMaterial({ color: A.wallOchre }));
  canopy.rotation.z = Math.PI / 2; canopy.rotation.y = Math.PI / 2; canopy.position.set(0, 0.055, 0.03);
  boatG.add(hull, canopy);
  const boat = mergeGroupToCelMesh(boatG, celOpts);
  boat.name = 'classic-sampan-boat';
  boat.castShadow = false;
  const boatZ = 1.65;
  boat.position.set(layout.riverCenterX(boatZ) - 0.08, WATER_Y + 0.015, boatZ);
  boat.rotation.y = 0.24;
  group.add(boat);

  return {
    group,
    bridgeMesh,
    bankStoneCount: bankSpecs.length,
    rippleCount: group.children.filter(child => child.name === 'classic-river-surface').length,
    skipInkMeshes: [bridgeGlowMesh, bridgeHaloMesh],
    reportColors: [A.bridgePier, A.bridgeDeck, A.wood, A.lampYellow, A.lampHalo, P.terrain.water, P.terrain.waterDeep, P.foliage.olive],
    tick(dt) {
      waterMat.uniforms.uTime.value += dt;
      const t = waterMat.uniforms.uTime.value;
      boat.position.y = WATER_Y + 0.015 + Math.sin(t * 1.9) * 0.012;
      boat.rotation.z = Math.sin(t * 1.4) * 0.035;
    },
  };
}
