// Builder thuần cho đèn đường vàng chiều muộn & băng ghế gỗ ven sông 40 ô Phố Giấy (không DOM, không globals).
import * as THREE from '../../../vendor/three/three.module.js';
import { mergeGroupToCelMesh } from '../../../src/render/three/ink.js';

function makeBox(w, h, d, color, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color }));
  m.position.set(x, y, z);
  return m;
}

export function buildClassicStreetProps(palette, layout) {
  const P = palette.inkStyle;
  const A = P.architecture;
  const celOpts = {
    litTint: new THREE.Color(P.light),
    shadowTint: new THREE.Color(P.shadow),
    deepTint: new THREE.Color(P.deepShadow),
  };

  const group = new THREE.Group();
  group.name = 'classic-street-props';

  const postRoot = new THREE.Group();
  const bulbRoot = new THREE.Group();
  const haloOuterRoot = new THREE.Group();
  const haloInnerRoot = new THREE.Group();
  const poolOuterRoot = new THREE.Group();
  const poolInnerRoot = new THREE.Group();

  const LAMP_HEAD_R = 0.145;
  const LAMP_HALO_OUT_R = 0.38;
  const LAMP_HALO_IN_R = 0.23;
  const LAMP_POOL_OUT_R = 0.58;
  const LAMP_POOL_IN_R = 0.32;

  const { ROAD_HALF, ROAD_WIDTH } = layout;
  const innerEdge = ROAD_HALF - ROAD_WIDTH * 0.5 - 0.18;
  const camDir = new THREE.Vector3(3.8, 8.6, 10.8).normalize();
  const haloQuat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), camDir);

  // 9 cột đèn rải thoáng quanh 4 cạnh với nhịp lệch tự nhiên, giữ khoảng cách xa cầu Nam (>= 2.1 ô) để quầng không dồn cục
  const lampSpecs = [
    // Cạnh Nam (tách thoáng khỏi cầu tại x = -0.45)
    { x:  4.25, z:  innerEdge, dx:  0, dz:  0.22, h: 0.82 },
    { x:  1.75, z:  innerEdge, dx:  0, dz:  0.22, h: 0.85 },
    { x: -3.25, z:  innerEdge, dx:  0, dz:  0.22, h: 0.80 },
    // Cạnh Tây
    { x: -innerEdge, z:  2.35, dx: -0.22, dz: 0, h: 0.84 },
    { x: -innerEdge, z: -2.65, dx: -0.22, dz: 0, h: 0.80 },
    // Cạnh Bắc
    { x: -2.45, z: -innerEdge, dx:  0, dz: -0.22, h: 0.83 },
    { x:  2.85, z: -innerEdge, dx:  0, dz: -0.22, h: 0.86 },
    // Cạnh Đông
    { x:  innerEdge, z: -1.85, dx:  0.22, dz: 0, h: 0.81 },
    { x:  innerEdge, z:  2.75, dx:  0.22, dz: 0, h: 0.85 },
  ];

  for (const sp of lampSpecs) {
    const y0 = layout.terrainHeight(sp.x, sp.z);
    const headX = sp.x + sp.dx;
    const headZ = sp.z + sp.dz;
    const headY = y0 + sp.h - 0.06;

    // Cột đèn mảnh + chóp nón thanh mảnh gọn (khắc phục chụp đèn cục ở A23a3)
    postRoot.add(makeBox(0.085, 0.065, 0.085, P.deepShadow, sp.x, y0 + 0.032, sp.z));
    postRoot.add(makeBox(0.044, sp.h + 0.04, 0.044, P.deepShadow, sp.x, y0 + (sp.h + 0.04) * 0.5 + 0.03, sp.z));
    const armLen = Math.hypot(sp.dx, sp.dz) + 0.04;
    if (Math.abs(sp.dx) > Math.abs(sp.dz)) {
      postRoot.add(makeBox(armLen, 0.034, 0.034, P.deepShadow, sp.x + sp.dx * 0.5, y0 + sp.h + 0.055, sp.z));
    } else {
      postRoot.add(makeBox(0.034, 0.034, armLen, P.deepShadow, sp.x, y0 + sp.h + 0.055, sp.z + sp.dz * 0.5));
    }
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.028, 6), new THREE.MeshBasicMaterial({ color: P.deepShadow }));
    cap.position.set(headX, y0 + sp.h + 0.072, headZ);
    postRoot.add(cap);

    const bulb = new THREE.Mesh(
      new THREE.CylinderGeometry(LAMP_HEAD_R * 0.78, LAMP_HEAD_R * 0.64, 0.20, 6),
      new THREE.MeshBasicMaterial({ color: A.lampYellow }),
    );
    bulb.position.set(headX, headY, headZ);
    bulbRoot.add(bulb);

    // Quầng sáng phẳng 2 bậc, loại khỏi hậu kỳ nét mực
    const hOut = new THREE.Mesh(new THREE.CircleGeometry(LAMP_HALO_OUT_R, 8), new THREE.MeshBasicMaterial({ color: A.lampHalo }));
    hOut.quaternion.copy(haloQuat);
    hOut.position.set(headX - camDir.x * 0.14, headY - camDir.y * 0.14, headZ - camDir.z * 0.14);
    haloOuterRoot.add(hOut);

    const hIn = new THREE.Mesh(new THREE.CircleGeometry(LAMP_HALO_IN_R, 8), new THREE.MeshBasicMaterial({ color: A.lampYellow }));
    hIn.quaternion.copy(haloQuat);
    hIn.position.set(headX - camDir.x * 0.10, headY - camDir.y * 0.10, headZ - camDir.z * 0.10);
    haloInnerRoot.add(hIn);

    // Vệt sáng chiều phẳng 2 bậc trên mặt đường đá ngà (CircleGeometry phẳng thay vì Cylinder để giảm 75% tam giác)
    const poolX = sp.x + sp.dx * 1.45;
    const poolZ = sp.z + sp.dz * 1.45;
    const poolOuter = new THREE.Mesh(new THREE.CircleGeometry(LAMP_POOL_OUT_R, 10), new THREE.MeshBasicMaterial({ color: A.lampHalo }));
    poolOuter.rotation.x = -Math.PI / 2;
    poolOuter.position.set(poolX, Math.max(y0 + 0.016, 0.062), poolZ);
    poolOuterRoot.add(poolOuter);
    const poolInner = new THREE.Mesh(new THREE.CircleGeometry(LAMP_POOL_IN_R, 8), new THREE.MeshBasicMaterial({ color: A.lampYellow }));
    poolInner.rotation.x = -Math.PI / 2;
    poolInner.position.set(poolX, Math.max(y0 + 0.019, 0.065), poolZ);
    poolInnerRoot.add(poolInner);
  }

  // 4 băng ghế gỗ ven sông và quanh công viên Hồ Sen
  const benches = [
    [ 1.05,  2.35, -0.35],
    [-1.95,  2.15,  0.42],
    [ 0.65, -1.65, -0.95],
    [-2.85, -1.25,  0.85],
  ];
  for (const [bx, bz, ry] of benches) {
    const y0 = layout.terrainHeight(bx, bz);
    const g = new THREE.Group();
    g.position.set(bx, y0, bz);
    g.rotation.y = ry;
    g.add(makeBox(0.38, 0.03, 0.12, A.wood, 0, 0.12, 0));
    g.add(makeBox(0.38, 0.10, 0.025, A.wood, 0, 0.20, -0.055));
    for (const lx of [-0.14, 0.14]) g.add(makeBox(0.03, 0.12, 0.10, P.deepShadow, lx, 0.06, 0));
    postRoot.add(g);
  }

  const postsMesh = mergeGroupToCelMesh(postRoot, celOpts);
  postsMesh.name = 'classic-lamp-posts';
  postsMesh.castShadow = false;
  const bulbMesh = mergeGroupToCelMesh(bulbRoot, { ...celOpts, threshold: -1.0, shadowStrength: 0.0, depthWrite: false });
  bulbMesh.castShadow = false;
  bulbMesh.receiveShadow = false;
  bulbMesh.renderOrder = 4;

  const makeGlowLayer = (root, opacity) => {
    const m = mergeGroupToCelMesh(root, {
      ...celOpts,
      threshold: -1.0,
      shadowStrength: 0.0,
      transparent: true,
      opacity,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    m.castShadow = false;
    m.receiveShadow = false;
    m.renderOrder = 3;
    return m;
  };
  const haloOuterMesh = makeGlowLayer(haloOuterRoot, 0.45);
  const haloInnerMesh = makeGlowLayer(haloInnerRoot, 0.68);
  const poolOuterMesh = makeGlowLayer(poolOuterRoot, 0.35);
  const poolInnerMesh = makeGlowLayer(poolInnerRoot, 0.50);
  const skipInkMeshes = [bulbMesh, haloOuterMesh, haloInnerMesh, poolOuterMesh, poolInnerMesh];

  group.add(postsMesh, bulbMesh, haloOuterMesh, haloInnerMesh, poolOuterMesh, poolInnerMesh);
  return {
    group,
    count: lampSpecs.length + benches.length,
    lampSpecs,
    skipInkMeshes,
    reportColors: [P.deepShadow, P.ink, A.lampYellow, A.lampHalo, A.wood],
  };
}
