// Dòng sông liên tục, cầu nhỏ trên đường (giữa ô 5 và 6), thuyền gỗ, và Cầu Rồng voxel từ assets/stacks/out/dn-cau-rong-pixel.png.
import * as THREE from '../vendor/three/three.module.js';
import { PALETTE_VN, makeToonMaterial } from './palette.js';
import { ROAD_Z, ROAD_WIDTH, BRIDGE_X, riverCenterX, riverHalfWidth, terrainHeight } from './layout.js';
import { BOARD_MIN_Z, BOARD_MAX_Z } from './terrain.js';
import { loadVoxelStrip } from './voxel.js';

export const WATER_Y = -0.15;
export const DRAGON_Z = -0.65;

/** Dựng mặt sông, mặt cắt nước ở 2 biên sa bàn, vệt sóng trắng và 2 thuyền nhỏ. */
function buildRiverWater(gradientMap) {
  const group = new THREE.Group();
  group.name = 'river-water';

  // Dải mặt nước bám theo riverCenterX(z) và riverHalfWidth(z)
  const segZ = 56;
  const segX = 10;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iz = 0; iz <= segZ; iz++) {
    const tz = iz / segZ;
    const z = BOARD_MIN_Z + (BOARD_MAX_Z - BOARD_MIN_Z) * tz;
    const cx = riverCenterX(z);
    // Rộng thêm 0.22 mỗi bên để mép nước chìm êm vào bờ cát nghiêng, không hở khe
    const hw = riverHalfWidth(z) + 0.22;
    for (let ix = 0; ix <= segX; ix++) {
      const tx = ix / segX;
      const x = cx + (tx * 2 - 1) * hw;
      positions.push(x, WATER_Y, z);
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

  // Shader mặt nước pixel có bọt bờ và gợn sóng trôi nhẹ theo dòng
  const waterMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uShallow: { value: new THREE.Color(PALETTE_VN.terrain.water) },
      uDeep: { value: new THREE.Color(PALETTE_VN.terrain.waterDeep) },
      uFoam: { value: new THREE.Color(PALETTE_VN.terrain.waterFoam) },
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
      varying vec2 vUv;

      void main() {
        // Khoảng cách vào giữa dòng (0 ở bờ, 1 ở giữa)
        float center = 1.0 - abs(vUv.x * 2.0 - 1.0);
        // Lượng tử hóa nhẹ tạo 2 dải màu nước nông/sâu rõ chất pixel
        vec3 col = mix(uShallow, uDeep, step(0.38, center));

        // Bọt trắng nhấp nhô sát hai bờ
        float edgeWave = sin(vUv.y * 8.0 - uTime * 2.2) * 0.04;
        float bankFoam = step(center + edgeWave, 0.14);

        // Vệt lấp lánh trôi theo dòng chảy
        float ripple = sin(vUv.y * 12.0 - uTime * 2.6 + floor(vUv.x * 8.0) * 1.9);
        float sparkle = step(0.90, ripple) * step(0.24, center);

        col = mix(col, uFoam, max(bankFoam * 0.85, sparkle * 0.65));
        gl_FragColor = vec4(col, 0.94);
      }
    `,
    transparent: true,
    depthWrite: true,
  });

  const waterMesh = new THREE.Mesh(waterGeom, waterMat);
  waterMesh.receiveShadow = true;
  waterMesh.name = 'river-surface';
  group.add(waterMesh);

  // Mặt cắt nước ở 2 mép bắc/nam sa bàn để thấy bề dày dòng nước
  const capMat = makeToonMaterial(PALETTE_VN.terrain.waterDeep, gradientMap);
  for (const [zEdge, dir] of [[BOARD_MAX_Z, 1], [BOARD_MIN_Z, -1]]) {
    const cx = riverCenterX(zEdge);
    const hw = riverHalfWidth(zEdge) + 0.02;
    const capH = 0.42;
    const cap = new THREE.Mesh(new THREE.PlaneGeometry(hw * 2, capH), capMat);
    cap.position.set(cx, WATER_Y - capH * 0.5, zEdge + dir * 0.004);
    if (dir < 0) cap.rotation.y = Math.PI;
    group.add(cap);
  }

  // 2 chiếc thuyền gỗ nhỏ thả trôi nhẹ trên sông phía trong
  const boats = [];
  const hullMat = makeToonMaterial('#7C4B27', gradientMap);
  const roofMat = makeToonMaterial('#EAD196', gradientMap);
  const boatConfigs = [
    { z: 1.15, offsetX: -0.18, ry: 0.25, phase: 0 },
    { z: -2.45, offsetX: 0.14, ry: -0.45, phase: 2.1 },
  ];
  for (const cfg of boatConfigs) {
    const boat = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 0.44), hullMat);
    hull.position.y = 0.02;
    hull.castShadow = true;
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.08, 0.18), roofMat);
    canopy.position.set(0, 0.085, 0.03);
    canopy.castShadow = true;
    boat.add(hull, canopy);
    boat.position.set(riverCenterX(cfg.z) + cfg.offsetX, WATER_Y + 0.01, cfg.z);
    boat.rotation.y = cfg.ry;
    group.add(boat);
    boats.push({ mesh: boat, baseY: WATER_Y + 0.01, phase: cfg.phase });
  }

  return { group, waterMat, boats };
}

/** Dựng cầu nhỏ bắc qua sông ngay trên tuyến đường (giữa ô 5 Ga Hà Nội và ô 6 Cầu Hàm Rồng). */
function buildRoadBridge(gradientMap) {
  const g = new THREE.Group();
  g.name = 'road-small-bridge';
  g.position.set(BRIDGE_X, 0, ROAD_Z);

  const stoneMat = makeToonMaterial(PALETTE_VN.terrain.bridgeStone, gradientMap);
  const woodMat = makeToonMaterial(PALETTE_VN.terrain.bridgeWood, gradientMap);
  const postMat = makeToonMaterial('#6E472B', gradientMap);
  const lampMat = makeToonMaterial('#F5B71A', gradientMap);

  const span = 1.06;
  const depth = ROAD_WIDTH + 0.08;

  // Hai mố cầu đá cắm sâu xuống hai bờ sông (chừa thông thủy rõ rệt ở giữa để thấy nước chảy qua)
  const pierGeom = new THREE.BoxGeometry(0.24, 0.56, depth + 0.06);
  for (const sx of [-1, 1]) {
    const pier = new THREE.Mesh(pierGeom, stoneMat);
    pier.position.set(sx * 0.44, -0.21, 0);
    pier.castShadow = true;
    pier.receiveShadow = true;
    g.add(pier);
  }

  // Mặt cầu cong nhẹ bằng 3 tấm ván đá–gỗ liền mạch với hai đầu đường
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

  g.add(leftSlope, midDeck, rightSlope);

  // Lan can thấp hai bên cầu + 4 trụ đèn đầu cầu
  const railGeom = new THREE.BoxGeometry(span, 0.055, 0.055);
  const bollardGeom = new THREE.BoxGeometry(0.08, 0.22, 0.08);
  const capGeom = new THREE.BoxGeometry(0.06, 0.06, 0.06);

  for (const side of [-1, 1]) {
    const rz = side * (depth * 0.5 - 0.03);
    const rail = new THREE.Mesh(railGeom, postMat);
    rail.position.set(0, 0.22, rz);
    rail.castShadow = true;
    g.add(rail);

    for (const bx of [-0.46, 0, 0.46]) {
      const hOff = bx === 0 ? 0.025 : 0;
      const post = new THREE.Mesh(bollardGeom, stoneMat);
      post.position.set(bx, 0.16 + hOff, rz);
      post.castShadow = true;
      g.add(post);

      if (bx !== 0) {
        const cap = new THREE.Mesh(capGeom, lampMat);
        cap.position.set(bx, 0.29, rz);
        g.add(cap);
      }
    }
  }

  return g;
}

/** Dựng Cầu Rồng voxel từ assets/stacks/out/dn-cau-rong-pixel.png bắc ngang sông phía trong bàn. */
function buildDragonBridge(gradientMap) {
  const group = new THREE.Group();
  group.name = 'dragon-bridge-landmark';

  const cx = riverCenterX(DRAGON_Z);
  group.position.set(cx, 0, DRAGON_Z);

  const stoneMat = makeToonMaterial(PALETTE_VN.terrain.bridgeStone, gradientMap);
  const roadMat = makeToonMaterial('#7C8491', gradientMap);
  const curbMat = makeToonMaterial('#F5B71A', gradientMap);
  const poleMat = makeToonMaterial('#5C3C22', gradientMap);

  // Hai mố bờ đông & tây nâng cầu nối êm vào bờ sông
  const hw = riverHalfWidth(DRAGON_Z);
  for (const sx of [-1, 1]) {
    const bx = sx * (hw + 0.56);
    const by = terrainHeight(cx + bx, DRAGON_Z);
    const abut = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.52, 1.24), stoneMat);
    abut.position.set(bx, Math.max(-0.08, by - 0.16), 0);
    abut.castShadow = true;
    abut.receiveShadow = true;
    group.add(abut);

    // Đường dẫn ngắn hai đầu cầu
    const approach = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.06, 0.92), roadMat);
    approach.position.set(bx + sx * 0.28, Math.max(0.06, by + 0.06), 0);
    approach.receiveShadow = true;
    group.add(approach);

    // Dải vàng nhỏ đánh dấu đường dẫn Cầu Rồng
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.015, 0.08), curbMat);
    stripe.position.set(bx + sx * 0.28, Math.max(0.095, by + 0.095), 0);
    group.add(stripe);
  }

  // Hai trụ cờ & đèn lồng đầu cầu đổi màu khi ô chủ có chủ (docs/ART_3D.md mục 2.3)
  const flagMat = makeToonMaterial('#F5B71A', gradientMap);
  const lanternMat = new THREE.MeshBasicMaterial({ color: '#FFE066' });
  const flagGroup = new THREE.Group();
  for (const sx of [-1, 1]) {
    const px = sx * (hw + 0.52);
    for (const sz of [-0.52, 0.52]) {
      const pole = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.52, 0.045), poleMat);
      pole.position.set(px, 0.34, sz);
      pole.castShadow = true;
      flagGroup.add(pole);

      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.11), lanternMat);
      lamp.position.set(px, 0.62, sz);
      flagGroup.add(lamp);
    }
    const banner = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 0.28), flagMat);
    banner.position.set(px + sx * 0.04, 0.48, 0.52);
    banner.castShadow = true;
    flagGroup.add(banner);
  }
  group.add(flagGroup);

  const voxelMat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap });

  // Nạp lát cắt Cầu Rồng gốc (18×58×25) và dựng lưới voxel 3D
  const ready = loadVoxelStrip('../../assets/stacks/out/dn-cau-rong-pixel.png', {
    w: 18,
    h: 58,
    count: 25,
    voxelSize: 0.064,
    verticalScale: 1.04,
  }).then(built => {
    const bridgeMesh = new THREE.Mesh(built.geometry, voxelMat);
    // Dải lát dài 58 theo trục Z cục bộ → xoay +90° để cầu bắc ngang Đông–Tây qua sông, đầu rồng hướng ra biển Đông (+X)
    bridgeMesh.rotation.y = Math.PI / 2;
    // Đặt chân trụ cầu ngập vào lòng sông một đoạn nhỏ để trụ đứng vững trong nước, tổng chiều cao lộ trên mặt đất ~1.55 ô (< 2.5 ô)
    bridgeMesh.position.set(0, WATER_Y - 0.12, 0);
    bridgeMesh.castShadow = true;
    bridgeMesh.receiveShadow = true;
    bridgeMesh.name = 'cau-rong-voxel';
    group.add(bridgeMesh);
    return built;
  });

  function setOwnerHighlight(colorHex) {
    if (colorHex) {
      flagMat.color.set(colorHex);
      lanternMat.color.set('#FFF08A');
    } else {
      flagMat.color.set('#F5B71A');
      lanternMat.color.set('#E2C886');
    }
  }

  function dispose() {
    voxelMat.dispose();
    lanternMat.dispose();
  }

  return { group, ready, setOwnerHighlight, dispose };
}

export function buildRiverAndBridges(gradientMap) {
  const group = new THREE.Group();
  group.name = 'river-and-bridges';

  const water = buildRiverWater(gradientMap);
  const roadBridge = buildRoadBridge(gradientMap);
  const dragon = buildDragonBridge(gradientMap);

  group.add(water.group, roadBridge, dragon.group);

  let elapsed = 0;
  function tick(dt) {
    elapsed += dt;
    water.waterMat.uniforms.uTime.value = elapsed;
    for (const b of water.boats) {
      b.mesh.position.y = b.baseY + Math.sin(elapsed * 2.2 + b.phase) * 0.015;
      b.mesh.rotation.z = Math.sin(elapsed * 1.6 + b.phase) * 0.04;
    }
  }

  function dispose() {
    water.waterMat.dispose();
    dragon.dispose();
  }

  return {
    group,
    ready: dragon.ready,
    setOwnerHighlight: dragon.setOwnerHighlight,
    tick,
    dispose,
  };
}
