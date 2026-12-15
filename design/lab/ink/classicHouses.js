// Builder thuần cho nhà mái ngói 8 quận, 4 góc, 4 nhà ga và đình ven hồ Phố Giấy (không DOM, không globals).
import * as THREE from '../../../vendor/three/three.module.js';
import { mergeGroupToCelMesh } from '../../../src/render/three/ink.js';

function makeBox(w, h, d, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color }));
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  return m;
}

function makeGableRoof(w, h, d, color) {
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, 0);
  shape.lineTo(w / 2, 0);
  shape.lineTo(0, h);
  shape.closePath();
  const geom = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false });
  geom.translate(0, 0, -d / 2);
  geom.computeVertexNormals();
  return new THREE.Mesh(geom, new THREE.MeshBasicMaterial({ color }));
}

function buildHouseLevel1(A, roofColor = A.roofRed, wallColor = A.wallCream) {
  const g = new THREE.Group();
  const glow = new THREE.Group();
  g.add(makeBox(0.58, 0.05, 0.54, A.bridgePier, 0, 0.025, 0.02));
  g.add(makeBox(0.48, 0.30, 0.44, wallColor, 0, 0.20, 0.04));
  const roof = makeGableRoof(0.60, 0.22, 0.52, roofColor);
  roof.position.set(0, 0.35, 0.04); g.add(roof);
  g.add(makeBox(0.05, 0.035, 0.54, A.wallOchre, 0, 0.57, 0.04));
  g.add(makeBox(0.42, 0.03, 0.16, A.roofWarm, 0, 0.25, -0.22, 0.22));
  g.add(makeBox(0.13, 0.20, 0.03, A.wood, 0, 0.15, -0.185));
  glow.add(makeBox(0.10, 0.10, 0.032, A.lampYellow, -0.15, 0.21, -0.188));
  g.add(makeBox(0.10, 0.10, 0.03, A.window, 0.15, 0.21, -0.185));
  return { g, glow };
}

function buildHouseTwin(A) {
  const g = new THREE.Group();
  const glow = new THREE.Group();
  g.add(makeBox(0.74, 0.05, 0.70, A.bridgePier, 0, 0.025, 0.04));
  g.add(makeBox(0.35, 0.32, 0.44, A.wallOchre, -0.17, 0.21, 0.08));
  const r1 = makeGableRoof(0.42, 0.19, 0.50, A.roofWarm);
  r1.position.set(-0.17, 0.37, 0.08); g.add(r1);
  g.add(makeBox(0.10, 0.18, 0.03, A.wood, -0.17, 0.14, -0.145));
  glow.add(makeBox(0.09, 0.09, 0.032, A.lampYellow, -0.25, 0.24, -0.148));
  g.add(makeBox(0.32, 0.28, 0.40, A.wallCream, 0.19, 0.19, -0.02));
  const r2 = makeGableRoof(0.38, 0.17, 0.46, A.roofRed);
  r2.position.set(0.19, 0.33, -0.02); g.add(r2);
  g.add(makeBox(0.10, 0.17, 0.03, A.wood, 0.19, 0.135, -0.225));
  g.add(makeBox(0.08, 0.09, 0.03, A.window, 0.09, 0.21, -0.225));
  return { g, glow };
}

function buildHouseTwoStory(A, offsetX = 0) {
  const g = new THREE.Group();
  const glow = new THREE.Group();
  g.add(makeBox(0.72, 0.05, 0.78, A.bridgePier, offsetX, 0.025, 0.02));
  g.add(makeBox(0.42, 0.32, 0.50, A.wallOchre, offsetX + 0.08, 0.21, 0.06));
  g.add(makeBox(0.42, 0.29, 0.46, A.wallCream, offsetX + 0.08, 0.51, 0.08));
  g.add(makeBox(0.44, 0.04, 0.15, A.bridgePier, offsetX + 0.08, 0.37, -0.19));
  g.add(makeBox(0.44, 0.08, 0.03, A.wood, offsetX + 0.08, 0.43, -0.26));
  const rm = makeGableRoof(0.50, 0.21, 0.54, A.roofRed);
  rm.position.set(offsetX + 0.08, 0.66, 0.08); g.add(rm);
  g.add(makeBox(0.14, 0.20, 0.03, A.wood, offsetX + 0.08, 0.15, -0.195));
  glow.add(makeBox(0.10, 0.11, 0.032, A.lampYellow, offsetX - 0.02, 0.52, -0.158));
  glow.add(makeBox(0.10, 0.11, 0.032, A.lampYellow, offsetX + 0.18, 0.52, -0.158));
  g.add(makeBox(0.25, 0.26, 0.40, A.wallOchre, offsetX - 0.21, 0.18, 0.10));
  const rs = makeGableRoof(0.31, 0.15, 0.46, A.roofWarm);
  rs.position.set(offsetX - 0.21, 0.31, 0.10); g.add(rs);
  return { g, glow };
}

function buildHouseStreet(A) {
  const g = new THREE.Group();
  const glow = new THREE.Group();
  g.add(makeBox(0.76, 0.06, 0.84, A.bridgePier, 0, 0.03, 0));
  g.add(makeBox(0.66, 0.33, 0.68, A.wallOchre, 0, 0.225, 0.03));
  g.add(makeBox(0.70, 0.04, 0.15, A.roofWarm, 0, 0.36, -0.35, 0.22));
  g.add(makeBox(0.18, 0.22, 0.03, A.wood, 0, 0.17, -0.315));
  glow.add(makeBox(0.11, 0.13, 0.032, A.lampYellow, -0.20, 0.20, -0.318));
  glow.add(makeBox(0.11, 0.13, 0.032, A.lampYellow,  0.20, 0.20, -0.318));
  g.add(makeBox(0.58, 0.28, 0.60, A.wallCream, 0, 0.53, 0.04));
  g.add(makeBox(0.62, 0.04, 0.12, A.bridgePier, 0, 0.40, -0.29));
  g.add(makeBox(0.62, 0.08, 0.03, A.wood, 0, 0.46, -0.34));
  for (const wx of [-0.16, 0, 0.16]) g.add(makeBox(0.09, 0.12, 0.03, A.window, wx, 0.55, -0.265));
  g.add(makeBox(0.68, 0.05, 0.68, A.roofRed, 0, 0.69, 0.04));
  g.add(makeBox(0.44, 0.21, 0.46, A.wallSage, 0, 0.82, 0.04));
  const rt = makeGableRoof(0.54, 0.20, 0.54, A.roofRed);
  rt.position.set(0, 0.92, 0.04); g.add(rt);
  g.add(makeBox(0.05, 0.04, 0.56, A.gold, 0, 1.12, 0.04));
  for (const lx of [-0.26, 0.26]) {
    const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.054, 0), new THREE.MeshBasicMaterial({ color: A.lampYellow }));
    lantern.position.set(lx, 0.29, -0.39);
    glow.add(lantern);
  }
  return { g, glow };
}

function buildLighthouseLot(A) {
  const g = new THREE.Group();
  const glow = new THREE.Group();
  g.add(makeBox(0.68, 0.06, 0.68, A.stoneOchre, 0, 0.03, 0));
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.52, 8), new THREE.MeshBasicMaterial({ color: A.wallCream }));
  base.position.set(0, 0.32, 0); g.add(base);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.185, 0.16, 8), new THREE.MeshBasicMaterial({ color: A.roofRed }));
  band.position.set(0, 0.64, 0); g.add(band);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.165, 0.22, 8), new THREE.MeshBasicMaterial({ color: A.wallCream }));
  top.position.set(0, 0.82, 0); g.add(top);
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.19, 0.045, 8), new THREE.MeshBasicMaterial({ color: A.wood }));
  deck.position.set(0, 0.95, 0); g.add(deck);
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.16, 8), new THREE.MeshBasicMaterial({ color: A.lampYellow }));
  lantern.position.set(0, 1.05, 0); glow.add(lantern);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.16, 8), new THREE.MeshBasicMaterial({ color: A.roofRed }));
  roof.position.set(0, 1.21, 0); g.add(roof);
  return { g, glow };
}

function countGroupTris(obj) {
  let tris = 0;
  obj.traverse(n => {
    if (!n.isMesh || !n.geometry) return;
    const g = n.geometry;
    tris += g.index ? g.index.count / 3 : (g.attributes.position?.count || 0) / 3;
  });
  return Math.round(tris);
}

export function buildClassicHouses(palette, layout, tiles, padH) {
  const P = palette.inkStyle;
  const A = P.architecture;
  const seatColors = palette.seatColors;
  const celOpts = {
    litTint: new THREE.Color(P.light),
    shadowTint: new THREE.Color(P.shadow),
    deepTint: new THREE.Color(P.deepShadow),
  };

  const group = new THREE.Group();
  group.name = 'classic-houses';
  const staticRoot = new THREE.Group();
  const glowRoot = new THREE.Group();
  const reportEntries = [];

  function placeOnLot(tileIdx, built, seatIdx = -1, reportId = null, kind = 'house', colors = []) {
    const p = layout.LOT_POSITIONS[tileIdx];
    const yaw = layout.lotYaw(p.side);
    const tris = countGroupTris(built.g);
    built.g.position.set(p.x, padH, p.z);
    built.g.rotation.y = yaw;
    staticRoot.add(built.g);

    if (built.glow && built.glow.children.length) {
      built.glow.position.set(p.x, padH, p.z);
      built.glow.rotation.y = yaw;
      glowRoot.add(built.glow);
    }

    if (seatIdx >= 0) {
      const fg = new THREE.Group();
      fg.position.set(p.x, padH, p.z);
      fg.rotation.y = yaw;
      const fx = layout.LOT_SIZE.w * 0.40;
      const fz = -layout.LOT_SIZE.d * 0.40;
      fg.add(makeBox(0.026, 0.34, 0.026, A.wood, fx, 0.17, fz));
      fg.add(makeBox(0.15, 0.095, 0.02, seatColors[seatIdx % seatColors.length], fx + 0.085, 0.27, fz));
      staticRoot.add(fg);
    }

    if (reportId) {
      reportEntries.push({ id: reportId, kind, tris, colors });
    }
  }

  // 10 căn nhà đại diện khắp 8 quận Phố Giấy (dựa đúng tên/thứ tự CLASSIC.tiles)
  const housePlan = [
    { idx: 1,  kind: 'l1',     seat: 0, id: 'house-ngo-voi',      roof: A.roofRed,  wall: A.wallCream },
    { idx: 3,  kind: 'twin',   seat: 0, id: 'house-ngo-gieng' },
    { idx: 6,  kind: 'two',    seat: 1, id: 'house-ben-do',       ox: -0.06 },
    { idx: 9,  kind: 'street', seat: 1, id: 'house-ben-trang' },
    { idx: 13, kind: 'twin',   seat: 2, id: 'house-cho-hoa' },
    { idx: 16, kind: 'l1',     seat: 2, id: 'house-lo-gom',       roof: A.roofWarm, wall: A.wallOchre },
    { idx: 23, kind: 'street', seat: 3, id: 'house-pho-den-long' },
    { idx: 29, kind: 'two',    seat: 3, id: 'house-doi-nang',     ox: 0 },
    { idx: 32, kind: 'l1',     seat: 0, id: 'house-vuon-sen',     roof: A.roofWarm, wall: A.wallSage },
    { idx: 39, kind: 'light',  seat: 1, id: 'house-hai-dang' },
  ];

  for (const item of housePlan) {
    let built;
    if (item.kind === 'l1') built = buildHouseLevel1(A, item.roof, item.wall);
    else if (item.kind === 'twin') built = buildHouseTwin(A);
    else if (item.kind === 'two') built = buildHouseTwoStory(A, item.ox || 0);
    else if (item.kind === 'street') built = buildHouseStreet(A);
    else built = buildLighthouseLot(A);
    placeOnLot(item.idx, built, item.seat, item.id, 'house', [
      A.bridgePier, A.wallCream, A.wallOchre, A.wallSage, A.roofRed, A.roofWarm, A.wood, A.window, A.lampYellow, A.gold,
    ]);
  }

  // 4 nhà ga (Ô 5 Ga Bắc, Ô 15 Ga Đông, Ô 25 Ga Nam, Ô 35 Ga Tây) — gộp chung vào lưới kiến trúc tĩnh
  let stationTris = 0;
  for (const stIdx of [5, 15, 25, 35]) {
    const p = layout.LOT_POSITIONS[stIdx];
    const yaw = layout.lotYaw(p.side);
    const ox = stIdx === 5 ? 0.16 : 0; // Ga Bắc tách hẳn khỏi cầu Nam
    const g = new THREE.Group();
    g.position.set(p.x, padH, p.z);
    g.rotation.y = yaw;
    for (const rz of [-0.26, -0.12]) g.add(makeBox(0.52, 0.024, 0.032, A.window, ox, 0.014, rz));
    g.add(makeBox(0.42, 0.25, 0.30, A.wallCream, ox, 0.125, 0.14));
    const r = makeGableRoof(0.48, 0.13, 0.36, A.roofWarm);
    r.position.set(ox, 0.25, 0.14); g.add(r);
    stationTris += countGroupTris(g);
    staticRoot.add(g);

    const wGlow = new THREE.Group();
    wGlow.position.set(p.x, padH, p.z);
    wGlow.rotation.y = yaw;
    wGlow.add(makeBox(0.10, 0.09, 0.032, A.lampYellow, ox, 0.14, -0.012));
    glowRoot.add(wGlow);
  }
  reportEntries.push({ id: 'classic-stations', kind: 'prop', tris: stationTris, colors: [A.window, A.wallCream, A.roofWarm, A.lampYellow] });

  // 4 công trình góc (0 Nhà, 10 Trạm Nghỉ, 20 Công Viên, 30 Lạc Đường) — gộp chung vào lưới kiến trúc tĩnh
  let cornerTris = 0;
  // Ô 0 · Nhà: cổng gỗ mái ngói đỏ ấm
  {
    const p = layout.LOT_POSITIONS[0];
    const g = new THREE.Group();
    g.position.set(p.x, padH, p.z);
    for (const sx of [-0.28, 0.28]) g.add(makeBox(0.08, 0.40, 0.08, A.wood, sx, 0.20, -0.14));
    g.add(makeBox(0.68, 0.08, 0.12, A.wood, 0, 0.40, -0.14));
    const r = makeGableRoof(0.82, 0.14, 0.24, A.roofRed);
    r.position.set(0, 0.44, -0.14); g.add(r);
    cornerTris += countGroupTris(g);
    staticRoot.add(g);
  }
  // Ô 10 · Trạm Nghỉ: nhà chòi mái ngói nhỏ có ghế nghỉ
  {
    const p = layout.LOT_POSITIONS[10];
    const g = new THREE.Group();
    g.position.set(p.x, padH, p.z);
    g.rotation.y = layout.lotYaw(p.side);
    g.add(makeBox(0.60, 0.05, 0.56, A.stoneOchre, 0, 0.025, 0));
    for (const [cx, cz] of [[-0.22, -0.18], [0.22, -0.18], [-0.22, 0.18], [0.22, 0.18]]) {
      g.add(makeBox(0.055, 0.34, 0.055, A.wood, cx, 0.21, cz));
    }
    const r = makeGableRoof(0.72, 0.16, 0.62, A.roofWarm);
    r.position.set(0, 0.38, 0); g.add(r);
    g.add(makeBox(0.36, 0.05, 0.12, A.wood, 0, 0.13, 0.02));
    cornerTris += countGroupTris(g);
    staticRoot.add(g);
  }
  // Ô 20 · Công Viên: lầu bát giác nhỏ giữa vườn đá
  {
    const p = layout.LOT_POSITIONS[20];
    const g = new THREE.Group();
    g.position.set(p.x, padH, p.z);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.35, 0.06, 6), new THREE.MeshBasicMaterial({ color: A.stoneLight }));
    base.position.y = 0.03; g.add(base);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
      g.add(makeBox(0.045, 0.34, 0.045, A.wood, Math.cos(a) * 0.22, 0.22, Math.sin(a) * 0.22));
    }
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.40, 0.20, 6), new THREE.MeshBasicMaterial({ color: A.roofRed }));
    cap.position.y = 0.49; g.add(cap);
    cornerTris += countGroupTris(g);
    staticRoot.add(g);
  }
  // Ô 30 · Lạc Đường: trụ biển chỉ đường ngã tư + đèn bão vàng
  {
    const p = layout.LOT_POSITIONS[30];
    const g = new THREE.Group();
    g.position.set(p.x, padH, p.z);
    g.add(makeBox(0.34, 0.06, 0.34, A.stoneMid, 0, 0.03, 0));
    g.add(makeBox(0.06, 0.56, 0.06, A.wood, 0, 0.32, 0));
    g.add(makeBox(0.38, 0.08, 0.035, A.wallCream, 0.10, 0.50, 0, 0, 0.25, 0));
    g.add(makeBox(0.36, 0.08, 0.035, A.wallOchre, -0.09, 0.40, 0, 0, -0.45, 0));
    cornerTris += countGroupTris(g);
    staticRoot.add(g);
  }
  reportEntries.push({ id: 'classic-corners', kind: 'prop', tris: cornerTris, colors: [A.wood, A.roofRed, A.roofWarm, A.stoneLight, A.stoneMid, A.stoneOchre, A.wallCream, A.wallOchre] });

  // Đình ven Hồ Sen (địa danh trung tâm ấm áp trong lòng bàn cờ, cao ~1.25 ô <= 2.5)
  {
    const lx = 1.25;
    const lz = -0.35;
    const ly = layout.terrainHeight(lx, lz);
    const g = new THREE.Group();
    g.position.set(lx, ly, lz);
    g.rotation.y = -0.22;
    g.add(makeBox(1.25, 0.10, 1.05, A.stoneOchreLight, 0, 0.05, 0));
    g.add(makeBox(0.92, 0.44, 0.72, A.wallCream, 0, 0.32, 0));
    g.add(makeBox(0.24, 0.30, 0.04, A.roofRed, 0, 0.25, 0.365));
    for (const sx of [-0.46, 0.46]) {
      for (const sz of [-0.36, 0.36]) {
        g.add(makeBox(0.07, 0.46, 0.07, A.wood, sx, 0.33, sz));
      }
    }
    const rLow = makeGableRoof(1.28, 0.26, 0.96, A.roofRed);
    rLow.position.set(0, 0.54, 0); g.add(rLow);
    g.add(makeBox(0.62, 0.18, 0.46, A.wallOchre, 0, 0.78, 0));
    const rTop = makeGableRoof(0.86, 0.22, 0.64, A.roofWarm);
    rTop.position.set(0, 0.87, 0); g.add(rTop);
    g.add(makeBox(0.06, 0.05, 0.66, A.gold, 0, 1.10, 0));

    const pavilionTris = countGroupTris(g);
    staticRoot.add(g);

    const pGlow = new THREE.Group();
    pGlow.position.set(lx, ly, lz);
    pGlow.rotation.y = -0.22;
    for (const sx of [-0.28, 0.28]) {
      pGlow.add(makeBox(0.12, 0.14, 0.04, A.lampYellow, sx, 0.32, 0.368));
    }
    glowRoot.add(pGlow);
    reportEntries.push({
      id: 'classic-central-pavilion',
      kind: 'landmark',
      tris: pavilionTris,
      colors: [A.stoneOchreLight, A.wallCream, A.wallOchre, A.roofRed, A.roofWarm, A.wood, A.gold, A.lampYellow],
    });
  }

  const staticArchMesh = mergeGroupToCelMesh(staticRoot, celOpts);
  staticArchMesh.name = 'classic-architecture-merged';
  group.add(staticArchMesh);

  const glowMesh = mergeGroupToCelMesh(glowRoot, { ...celOpts, threshold: -1.0, shadowStrength: 0.0 });
  glowMesh.name = 'classic-warm-windows';
  glowMesh.castShadow = false;
  glowMesh.receiveShadow = false;
  group.add(glowMesh);

  return {
    group,
    houseCount: housePlan.length,
    reportEntries,
  };
}
