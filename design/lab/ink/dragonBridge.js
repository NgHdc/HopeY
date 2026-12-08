// Cầu Rồng Đà Nẵng low-poly tô phẳng nét mực bắc ngang sông phía trong bàn (DRAGON_Z = -0.65).
// Bỏ hoàn toàn voxel: dựng hình khối low-poly sạch (vòm thân rồng uốn sóng, đầu rồng, vây sống lưng, dây treo, mố cầu).
import * as THREE from '../vendor/three/three.module.js';
import { riverCenterX, riverHalfWidth, terrainHeight } from '../three/layout.js';
import { WATER_Y, DRAGON_Z } from '../three/river.js';
import { PALETTE_INK, createCelMaterial, mergeGroupToCelMesh } from './inkShader.js';

export function buildInkDragonBridge() {
  const group = new THREE.Group();
  group.name = 'ink-dragon-bridge';

  const cx = riverCenterX(DRAGON_Z);
  const hw = riverHalfWidth(DRAGON_Z);
  group.position.set(cx, 0, DRAGON_Z);

  // S5c: hạ độ sáng/độ đậm vàng Cầu Rồng (OKLCH L≈0.71/0.77, C≈0.12, lệch sắc ≤ 4° so với #EAB22C) để dịu mắt
  const DRAGON_GOLD = '#C99A3E';
  const DRAGON_GOLD_LIGHT = '#D8B058';
  const DRAGON_LANTERN = '#D8C37A';

  const stoneMat = createCelMaterial({ color: PALETTE_INK.arch.bridgePier, threshold: 0.14 });
  const deckMat = createCelMaterial({ color: PALETTE_INK.arch.bridgeDeck, threshold: 0.14 });
  const goldMat = createCelMaterial({ color: DRAGON_GOLD, threshold: 0.16 });
  const goldBrightMat = createCelMaterial({ color: DRAGON_GOLD_LIGHT, threshold: 0.14 });
  const redAccentMat = createCelMaterial({ color: PALETTE_INK.accent, threshold: 0.14 });
  const woodMat = createCelMaterial({ color: PALETTE_INK.arch.wood, threshold: 0.16 });
  const flagMat = createCelMaterial({ color: DRAGON_GOLD, threshold: 0.16 });
  const lanternMat = new THREE.MeshBasicMaterial({ color: DRAGON_LANTERN });

  const spanHalf = hw + 0.58;
  const totalLen = spanHalf * 2 + 0.56;
  const deckY = 0.24;
  const deckW = 0.88;

  // Mặt cầu chính + dải phân cách vàng + lan can 2 bên
  const deck = new THREE.Mesh(new THREE.BoxGeometry(totalLen, 0.11, deckW), deckMat);
  deck.position.set(0, deckY, 0);
  deck.castShadow = true;
  deck.receiveShadow = true;
  group.add(deck);

  const centerLine = new THREE.Mesh(new THREE.BoxGeometry(totalLen - 0.1, 0.02, 0.07), goldBrightMat);
  centerLine.position.set(0, deckY + 0.062, 0);
  group.add(centerLine);

  // Lan can 2 bên: tay vịn + trụ gom cụm lệch nhịp nhẹ theo 3 trụ sông (không lặp đều như máy)
  const railGeom = new THREE.BoxGeometry(totalLen, 0.055, 0.042);
  const railPosts = [
    [-1.26, 0.105, 0.068], [-1.04, 0.082, 0.046], [-0.72, 0.108, 0.072],
    [-0.50, 0.080, 0.044], [-0.14, 0.084, 0.046], [0.06, 0.108, 0.072],
    [0.44, 0.082, 0.046], [0.72, 0.106, 0.072], [1.02, 0.080, 0.044], [1.26, 0.105, 0.068],
  ];
  for (const sz of [-1, 1]) {
    const rz = sz * (deckW * 0.5 - 0.025);
    const rail = new THREE.Mesh(railGeom, stoneMat);
    rail.position.set(0, deckY + 0.092, rz);
    rail.castShadow = true;
    group.add(rail);
    const xShift = sz > 0 ? 0.035 : 0;
    for (const [px, ph, pw] of railPosts) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(pw, ph, 0.056), stoneMat);
      const isEnd = Math.abs(px) > 1.2;
      post.position.set(px + (isEnd ? 0 : xShift), deckY + 0.055 + ph * 0.5, rz);
      post.castShadow = true;
      group.add(post);
    }
  }

  // Hai mố bờ đông & tây + 3 trụ cầu cắm xuống lòng sông
  for (const sx of [-1, 1]) {
    const bx = sx * (hw + 0.62);
    const by = terrainHeight(cx + bx, DRAGON_Z);
    const abut = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.54, 1.18), stoneMat);
    abut.position.set(bx, Math.max(-0.06, by - 0.12), 0);
    abut.castShadow = true;
    abut.receiveShadow = true;
    group.add(abut);
  }

  const pierGeom = new THREE.CylinderGeometry(0.14, 0.19, 0.58, 6);
  for (const px of [-0.72, 0, 0.72]) {
    const pier = new THREE.Mesh(pierGeom, stoneMat);
    pier.position.set(px, WATER_Y + 0.12, 0);
    pier.castShadow = true;
    pier.receiveShadow = true;
    group.add(pier);
  }

  // Thân rồng thép vàng uốn lượn 3 nhịp vòm qua sông (từ đuôi Tây -X tới đầu Đông +X)
  const spinePts = [
    new THREE.Vector3(-1.42, deckY + 0.24, 0),
    new THREE.Vector3(-1.12, deckY + 0.58, 0.05),
    new THREE.Vector3(-0.76, deckY + 0.34, 0),
    new THREE.Vector3(-0.36, deckY + 0.88, -0.05),
    new THREE.Vector3( 0.04, deckY + 1.02, 0),
    new THREE.Vector3( 0.44, deckY + 0.44, 0.05),
    new THREE.Vector3( 0.88, deckY + 0.82, 0),
    new THREE.Vector3( 1.24, deckY + 0.96, 0),
    new THREE.Vector3( 1.48, deckY + 0.88, 0),
  ];
  const spineCurve = new THREE.CatmullRomCurve3(spinePts);
  const bodyGeom = new THREE.TubeGeometry(spineCurve, 34, 0.105, 6, false);
  const bodyMesh = new THREE.Mesh(bodyGeom, goldMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  group.add(bodyMesh);

  // Vây sống lưng rồng (những chóp tam giác nhỏ dọc theo đỉnh sóng) + dây treo xuống mặt cầu
  const finGeom = new THREE.ConeGeometry(0.055, 0.16, 4);
  const cableGeom = new THREE.CylinderGeometry(0.012, 0.012, 1, 4);
  for (let i = 1; i <= 15; i++) {
    const t = i / 16;
    const pt = spineCurve.getPoint(t);
    const tan = spineCurve.getTangent(t);

    const fin = new THREE.Mesh(finGeom, goldBrightMat);
    fin.position.set(pt.x, pt.y + 0.11, pt.z);
    fin.rotation.z = -Math.atan2(tan.y, tan.x) * 0.35;
    fin.castShadow = true;
    group.add(fin);

    // Dây treo đứng từ vòm thân rồng xuống mặt cầu
    const cableH = pt.y - (deckY + 0.05);
    if (cableH > 0.18 && i % 2 === 1) {
      const cable = new THREE.Mesh(cableGeom, stoneMat);
      cable.scale.set(1, cableH, 1);
      cable.position.set(pt.x, deckY + 0.05 + cableH * 0.5, pt.z);
      group.add(cable);
    }
  }

  // Đầu rồng low-poly hướng ra biển Đông (+X)
  const head = new THREE.Group();
  head.position.set(1.52, deckY + 0.90, 0);
  head.rotation.z = -0.10;

  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.24), goldMat);
  skull.castShadow = true;
  head.add(skull);

  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.13, 0.18), goldBrightMat);
  snout.position.set(0.24, 0.02, 0);
  snout.castShadow = true;
  head.add(snout);

  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.07, 0.15), goldMat);
  jaw.position.set(0.20, -0.09, 0);
  jaw.rotation.z = -0.18;
  head.add(jaw);

  // Sừng rồng 2 nhánh + bờm đỏ
  const hornGeom = new THREE.ConeGeometry(0.032, 0.26, 4);
  for (const sz of [-0.08, 0.08]) {
    const horn = new THREE.Mesh(hornGeom, goldBrightMat);
    horn.position.set(-0.08, 0.18, sz);
    horn.rotation.z = 0.58;
    horn.rotation.x = sz * 1.4;
    horn.castShadow = true;
    head.add(horn);

    // Mắt rồng nổi bật
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.03), redAccentMat);
    eye.position.set(0.08, 0.05, sz > 0 ? 0.125 : -0.125);
    head.add(eye);
  }
  const crest = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.22, 4), redAccentMat);
  crest.position.set(-0.14, 0.11, 0);
  crest.rotation.z = 0.85;
  head.add(crest);
  group.add(head);

  // Đuôi rồng vút cong hình hoa sen cách điệu ở đầu Tây (-X)
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 5), goldBrightMat);
  tail.position.set(-1.54, deckY + 0.30, 0);
  tail.rotation.z = 1.15;
  tail.castShadow = true;
  group.add(tail);

  // Gộp toàn bộ phần tĩnh của Cầu Rồng thành 1 lưới duy nhất (1 lần vẽ thay vì ~40 lần vẽ)
  group.position.set(0, 0, 0);
  const staticBridge = mergeGroupToCelMesh(group, { threshold: 0.16 });
  staticBridge.name = 'ink-dragon-bridge-merged';
  while (group.children.length > 0) group.remove(group.children[0]);
  group.position.set(cx, 0, DRAGON_Z);
  group.add(staticBridge);

  // Trụ cờ & đèn lồng hai đầu cầu đổi màu theo chủ ô 6
  const poleGeom = new THREE.CylinderGeometry(0.022, 0.025, 0.50, 6);
  const lampGeom = new THREE.OctahedronGeometry(0.065, 0);
  const bannerGeom = new THREE.BoxGeometry(0.03, 0.18, 0.26);
  for (const sx of [-1, 1]) {
    const px = sx * (hw + 0.56);
    for (const sz of [-0.50, 0.50]) {
      const pole = new THREE.Mesh(poleGeom, woodMat);
      pole.position.set(px, 0.34, sz);
      pole.castShadow = true;
      group.add(pole);

      const lamp = new THREE.Mesh(lampGeom, lanternMat);
      lamp.position.set(px, 0.62, sz);
      group.add(lamp);
    }
    const banner = new THREE.Mesh(bannerGeom, flagMat);
    banner.position.set(px + sx * 0.04, 0.48, 0.50);
    banner.castShadow = true;
    group.add(banner);
  }

  function setOwnerHighlight(colorHex) {
    if (colorHex) {
      flagMat.color.set(colorHex);
      lanternMat.color.set('#DEC982');
    } else {
      flagMat.color.set(DRAGON_GOLD);
      lanternMat.color.set('#D2BC74');
    }
  }

  function dispose() {
    lanternMat.dispose();
  }

  return { group, setOwnerHighlight, dispose };
}
