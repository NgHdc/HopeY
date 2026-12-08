// Nhân vật 3D tô phẳng nét mực từ assets/avatars/lab/*-rigged.glb (Cô Hai, Bác Ba, Minh Thư).
// S2: nón lá thu gọn (rộng <= 1,3 lần vai) + hơi ngả sau để không che mặt từ góc camera 44°;
//     nhân vật cao ~0,60 ô (hơi cao hơn mái hiên nhà cấp 1); vòng màu người chơi mỏng dưới chân.
import * as THREE from '../vendor/three/three.module.js';
import { tilePos } from '../three/layout.js';
import { PALETTE_INK, createCelMaterial } from './inkShader.js';
import { loadCelGLB } from './glbLoader.js';

export const CHARACTER_ROSTER = [
  { id: 'non-la',      name: 'Cô Hai',       group: 'Dải đất',  color: '#C93A2B', ringPattern: 'dots',    glb: '../../assets/avatars/lab/non-la-rigged.glb' },
  { id: 'xich-lo',     name: 'Bác Ba',       group: 'Dải đất',  color: '#E68A1E', ringPattern: 'stripes', glb: '../../assets/avatars/lab/xich-lo-rigged.glb' },
  { id: 'ao-dai',      name: 'Minh Thư',     group: 'Dải đất',  color: '#DE74B0', ringPattern: 'dots',    glb: '../../assets/avatars/lab/ao-dai-rigged.glb' },
  { id: 'ong-do',      name: 'Ông Đồ',       group: 'Dải đất',  color: '#36B5B0', ringPattern: 'stripes', glb: '../../assets/avatars/lab/ong-do-rigged.glb' },
  { id: 'ngu-dan',     name: 'Anh Năm',      group: 'Dải đất',  color: '#2874C4', ringPattern: 'stripes', glb: '../../assets/avatars/lab/ngu-dan-rigged.glb' },
  { id: 'tha-dieu',    name: 'Bé Tí',        group: 'Dải đất',  color: '#52A842', ringPattern: 'dots',    glb: '../../assets/avatars/lab/tha-dieu-rigged.glb' },
  { id: 'chu-do',      name: 'Ông Lái Đò',   group: 'Phố Giấy', color: '#2C3578', ringPattern: 'plain',   glb: '../../assets/avatars/lab/chu-do-rigged.glb' },
  { id: 'co-hoa',      name: 'Chị Hoa',      group: 'Phố Giấy', color: '#8A4EC2', ringPattern: 'ticks',   glb: '../../assets/avatars/lab/co-hoa-rigged.glb' },
  { id: 'tho-gom',     name: 'Bác Thợ Gốm',  group: 'Phố Giấy', color: '#8C4820', ringPattern: 'plain',   glb: '../../assets/avatars/lab/tho-gom-rigged.glb' },
  { id: 'be-den-long', name: 'Bé Lồng Đèn',  group: 'Phố Giấy', color: '#E2CA28', ringPattern: 'ticks',   glb: '../../assets/avatars/lab/be-den-long-rigged.glb' },
  { id: 'co-vuon',     name: 'Chị Vườn Sen', group: 'Phố Giấy', color: '#145C46', ringPattern: 'plain',   glb: '../../assets/avatars/lab/co-vuon-rigged.glb' },
  { id: 'hai-dang',    name: 'Bác Hải Đăng', group: 'Phố Giấy', color: '#6B1C3A', ringPattern: 'ticks',   glb: '../../assets/avatars/lab/hai-dang-rigged.glb' },
];

const DEFAULT_ROSTER = [
  { id: 'non-la', name: 'Cô Hai', color: '#C93A2B', ringPattern: 'dots', glb: '../../assets/avatars/lab/non-la-rigged.glb', pos: 0 },
  { id: 'xich-lo', name: 'Bác Ba', color: '#E68A1E', ringPattern: 'stripes', glb: '../../assets/avatars/lab/xich-lo-rigged.glb', pos: 3 },
  { id: 'ao-dai', name: 'Minh Thư', color: '#DE74B0', ringPattern: 'dots', glb: '../../assets/avatars/lab/ao-dai-rigged.glb', pos: 6 },
];

const TARGET_HEIGHT = 0.60;
const FRONT_YAW = Math.PI * 0.14; // Khớp hướng nhìn camera mặc định (đông-nam) để đọc rõ mặt

/**
 * Tinh chỉnh lưới nón lá trên non-la-rigged.glb ngay lúc nạp:
 * - Thu bán kính vành nón xuống ~0.55x (từ ~2.4x vai xuống <= 1.3x vai).
 * - Hơi ngả nón ra sau gáy (~18°) và nâng nhẹ 0.025 để mặt, mắt, má hồng lộ rõ ở góc camera 44°.
 */
function refineNonLaHat(glb) {
  // Nếu nón lá trong GLB đã được thu gọn sẵn (A21, bán kính <= 0.45), không thu lần hai.
  let maxHatR = 0;
  for (const mesh of glb.meshes || []) {
    const pos = mesh.geometry?.attributes?.position;
    if (!pos) continue;
    for (let i = 0; i < pos.count; i++) {
      if (pos.getY(i) >= 1.17) {
        maxHatR = Math.max(maxHatR, Math.hypot(pos.getX(i), pos.getZ(i)));
      }
    }
  }
  if (maxHatR <= 0.45) return;

  const pivotY = 1.24;
  const pivotZ = -0.02;
  const tiltRad = -0.44; // Ngả nón ra sau gáy (~25°) để góc camera 44° nhìn rõ mặt, mắt, má hồng
  const cosT = Math.cos(tiltRad);
  const sinT = Math.sin(tiltRad);

  for (const mesh of glb.meshes || []) {
    const pos = mesh.geometry?.attributes?.position;
    const col = mesh.geometry?.attributes?.color;
    if (!pos) continue;

    let changed = false;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);

      // Trong non-la-rigged.glb: nón lá nằm ở y = 1.19..1.47 với 3 sắc vàng rơm (b < 0.56),
      // tách biệt hoàn toàn với da mặt (b = 0.74) và tóc (r = 0.12).
      let isHat = false;
      if (y >= 1.17 && col) {
        const r = col.getX(i);
        const g = col.getY(i);
        const b = col.getZ(i);
        if (r > 0.72 && g > 0.48 && b < 0.56) isHat = true;
      }

      if (isHat) {
        // Thu bán kính ngang 0.46x: r_max từ 0.63 -> 0.29 (đường kính 0.58 <= 1,3 lần vai)
        const sx = x * 0.46;
        const sy = (y - pivotY) * 0.78;
        const sz = z * 0.46;

        // Xoay quanh trục X để vành trước nâng lên, vành sau ngả về gáy
        const ry = sy * cosT - sz * sinT;
        const rz = sy * sinT + sz * cosT;

        pos.setXYZ(i, sx, pivotY + 0.065 + ry, pivotZ - 0.085 + rz);
        changed = true;
      }
    }

    if (changed) {
      pos.needsUpdate = true;
      mesh.geometry.computeVertexNormals();
      mesh.geometry.computeBoundingBox();
    }
  }
}

/** Gộp danh sách BufferGeometry nhỏ (chỉ position + normal) thành 1 geometry duy nhất (1 draw call). */
function mergeSimpleGeometries(geoms) {
  const nonIndexed = geoms.map(g => (g.index ? g.toNonIndexed() : g));
  let totalVerts = 0;
  for (const g of nonIndexed) totalVerts += g.attributes.position.count;
  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  let offset = 0;
  for (const g of nonIndexed) {
    if (!g.attributes.normal) g.computeVertexNormals();
    positions.set(g.attributes.position.array, offset * 3);
    normals.set(g.attributes.normal.array, offset * 3);
    offset += g.attributes.position.count;
    g.dispose();
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  return merged;
}

/** Tạo geometry hoa văn nét mực trên vòng chân (stripes | dots | ticks), mỗi vòng chỉ +1 draw call. */
function buildRingPatternGeometry(pattern) {
  const parts = [];
  if (pattern === 'stripes') {
    // 8 vạch hướng tâm đậm cắt ngang toàn bộ dải màu (đọc rõ ở cỡ bàn cờ)
    const count = 8;
    const rMid = 0.178;
    const rLen = 0.088;
    const width = 0.038;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const g = new THREE.BoxGeometry(rLen, 0.005, width);
      g.rotateY(-a);
      g.translate(Math.cos(a) * rMid, 0.0145, Math.sin(a) * rMid);
      parts.push(g);
    }
  } else if (pattern === 'dots') {
    // 7 chấm mực tròn đậm nổi rõ giữa dải màu
    const count = 7;
    const rMid = 0.176;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + 0.22;
      const g = new THREE.CylinderGeometry(0.028, 0.029, 0.005, 8);
      g.translate(Math.cos(a) * rMid, 0.0145, Math.sin(a) * rMid);
      parts.push(g);
    }
  } else if (pattern === 'ticks') {
    // 10 khía mực đậm vươn ra ngoài vành lên mặt đá sáng (đọc rõ kể cả trên màu trầm)
    const count = 10;
    const rMid = 0.244;
    const rLen = 0.066;
    const width = 0.028;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const g = new THREE.BoxGeometry(rLen, 0.0055, width);
      g.rotateY(-a);
      g.translate(Math.cos(a) * rMid, 0.0125, Math.sin(a) * rMid);
      parts.push(g);
    }
  }
  return parts.length ? mergeSimpleGeometries(parts) : null;
}

/** Tạo vòng màu người chơi mỏng dưới chân (dạng đĩa viền mực mảnh + hoa văn K12, không thành bệ dày). */
export function createThinPlayerRing(colorHex, ringPattern = 'plain') {
  const ringGroup = new THREE.Group();
  const outerMat = createCelMaterial({ color: PALETTE_INK.ink, threshold: 0.08, shadowStrength: 0.30 });
  const colorMat = createCelMaterial({ color: colorHex, threshold: 0.08, shadowStrength: 0.35 });
  const innerMat = createCelMaterial({ color: PALETTE_INK.terrain.stone, threshold: 0.08, shadowStrength: 0.35 });

  // Vòng mảnh sát mặt ô (tổng độ dày chỉ 0.014, dải màu đủ rộng để đọc hoa văn ở cỡ bàn cờ)
  const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.238, 0.244, 0.008, 22), outerMat);
  outer.position.y = 0.004;
  outer.receiveShadow = true;

  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.218, 0.222, 0.012, 22), colorMat);
  band.position.y = 0.006;
  band.receiveShadow = true;

  const center = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.135, 0.014, 20), innerMat);
  center.position.y = 0.007;
  center.receiveShadow = true;

  ringGroup.add(outer, band, center);

  const patGeom = buildRingPatternGeometry(ringPattern);
  let patternMesh = null;
  if (patGeom) {
    patternMesh = new THREE.Mesh(patGeom, outerMat);
    patternMesh.receiveShadow = true;
    ringGroup.add(patternMesh);
  }

  return {
    ringGroup,
    colorMat,
    ringPattern,
    dispose() {
      outer.geometry.dispose();
      band.geometry.dispose();
      center.geometry.dispose();
      if (patternMesh) patternMesh.geometry.dispose();
      outerMat.dispose();
      colorMat.dispose();
      innerMat.dispose();
    },
  };
}

export function buildInkCharacters(roster = DEFAULT_ROSTER) {
  const group = new THREE.Group();
  group.name = 'ink-characters-layer';

  const slots = roster.map((cfg, seat) => {
    const root = new THREE.Group();
    root.name = `player-${seat}-${cfg.id}`;

    const rig = new THREE.Group();
    root.add(rig);

    const ring = createThinPlayerRing(cfg.color, cfg.ringPattern);
    root.add(ring.ringGroup);

    const modelHolder = new THREE.Group();
    modelHolder.position.y = 0.014;
    modelHolder.rotation.y = FRONT_YAW;
    rig.add(modelHolder);
    group.add(root);

    return {
      seat,
      cfg,
      root,
      rig,
      ring,
      modelHolder,
      mixer: null,
      idleAction: null,
      jumpAction: null,
      happyAction: null,
      sadAction: null,
      activeAction: null,
      curTile: Number.isInteger(cfg.pos) ? cfg.pos : 0,
      hop: null,
    };
  });

  // Tính tọa độ neo trên ô, tự xếp lệch gọn nếu nhiều nhân vật đứng cùng một ô
  function tileAnchor(tileIdx, seatIdx = 0) {
    const p = tilePos(tileIdx);
    const peers = slots.filter(s => !s.hop && s.curTile === tileIdx);
    let ox = 0;
    let oz = 0;
    if (peers.length > 1) {
      const order = peers.findIndex(s => s.seat === seatIdx);
      const angle = (order / peers.length) * Math.PI * 2 + Math.PI * 0.25;
      const r = peers.length === 2 ? 0.17 : 0.19;
      ox = Math.cos(angle) * r;
      oz = Math.sin(angle) * r;
    }
    return { x: p.x + ox, y: p.y + 0.04, z: p.z + oz };
  }

  function layoutAllIdleSlots() {
    for (const s of slots) {
      if (s.hop) continue;
      const a = tileAnchor(s.curTile, s.seat);
      s.root.position.set(a.x, a.y, a.z);
      s.modelHolder.rotation.y = FRONT_YAW;
    }
  }
  layoutAllIdleSlots();

  function switchAction(slot, nextAction, fadeSec = 0.12) {
    if (!nextAction || slot.activeAction === nextAction) return;
    nextAction.reset();
    nextAction.play();
    if (slot.activeAction) {
      slot.activeAction.crossFadeTo(nextAction, fadeSec, false);
    }
    slot.activeAction = nextAction;
  }

/** Dịu hóa nhẹ vertex colors của GLB nhân vật để độ bão hòa HSL luôn nằm trong ngưỡng bảng màu mực (<= 0.82). */
function softenCharacterColors(glb, maxSat = 0.82) {
  const tmp = new THREE.Color();
  const hsl = { h: 0, s: 0, l: 0 };
  for (const mesh of glb.meshes || []) {
    const col = mesh.geometry?.attributes?.color;
    if (!col) continue;
    let changed = false;
    for (let i = 0; i < col.count; i++) {
      tmp.setRGB(col.getX(i), col.getY(i), col.getZ(i));
      tmp.getHSL(hsl, THREE.SRGBColorSpace);
      // Chặn các màu sáng gắt (như #FFFBEF, #FFEEDF, #FBDC5A) có HSL S > maxSat về sắc dịu cùng tông
      const capS = hsl.l > 0.88 ? Math.min(maxSat, 0.55) : maxSat;
      if (hsl.s > capS) {
        tmp.setHSL(hsl.h, capS, Math.min(0.94, hsl.l), THREE.SRGBColorSpace);
        col.setXYZ(i, tmp.r, tmp.g, tmp.b);
        changed = true;
      }
    }
    if (changed) col.needsUpdate = true;
  }
}

  const ready = Promise.all(
    slots.map(slot =>
      loadCelGLB(slot.cfg.glb, { threshold: 0.10, shadowStrength: 0.62 }).then(glb => {
        softenCharacterColors(glb, 0.82);
        if (slot.cfg.id === 'non-la') {
          refineNonLaHat(glb);
        }

        // Đo chiều cao thực của mô hình để chuẩn hóa về ~0.60 ô
        const box = new THREE.Box3().setFromObject(glb.scene);
        const size = new THREE.Vector3();
        box.getSize(size);
        const scale = TARGET_HEIGHT / Math.max(0.01, size.y);
        glb.scene.scale.setScalar(scale);
        glb.scene.position.y = -box.min.y * scale;
        slot.modelHolder.add(glb.scene);

        slot.mixer = new THREE.AnimationMixer(glb.scene);
        const idleClip = glb.animations.find(a => /idle/i.test(a.name)) || glb.animations[0];
        const jumpClip = glb.animations.find(a => /jump/i.test(a.name)) || idleClip;
        const happyClip = glb.animations.find(a => /happy|win/i.test(a.name)) || idleClip;
        const sadClip = glb.animations.find(a => /sad/i.test(a.name)) || idleClip;

        if (idleClip) {
          slot.idleAction = slot.mixer.clipAction(idleClip);
          slot.idleAction.setLoop(THREE.LoopRepeat, Infinity);
          // Lệch pha thở giữa các nhân vật cho tự nhiên
          slot.idleAction.time = slot.seat * 0.35;
        }
        if (jumpClip) {
          slot.jumpAction = slot.mixer.clipAction(jumpClip);
          slot.jumpAction.setLoop(THREE.LoopRepeat, Infinity);
          slot.jumpAction.timeScale = 1.45;
        }
        if (happyClip) {
          slot.happyAction = slot.mixer.clipAction(happyClip);
          slot.happyAction.setLoop(THREE.LoopRepeat, Infinity);
        }
        if (sadClip) {
          slot.sadAction = slot.mixer.clipAction(sadClip);
          slot.sadAction.setLoop(THREE.LoopRepeat, Infinity);
        }
        if (slot.idleAction) {
          slot.idleAction.play();
          slot.activeAction = slot.idleAction;
        }
        return glb;
      }),
    ),
  );

  function applyPlayers(playersArr) {
    if (!Array.isArray(playersArr)) return;
    for (let i = 0; i < slots.length; i++) {
      const slot = slots[i];
      const p = playersArr[i];
      if (!p) {
        slot.root.visible = false;
        continue;
      }
      slot.root.visible = true;
      if (p.color) slot.ring.colorMat.color.set(p.color);
      if (!slot.hop && Number.isInteger(p.pos)) {
        slot.curTile = Math.max(0, Math.min(10, p.pos));
      }
    }
    layoutAllIdleSlots();
  }

  function moveToken(seat, path, onDone) {
    const slot = slots[seat];
    if (!slot || !Array.isArray(path) || path.length === 0) {
      if (typeof onDone === 'function') onDone();
      return;
    }
    const cleanPath = path.map(n => Math.max(0, Math.min(10, Number(n) || 0)));
    const startAnchor = { x: slot.root.position.x, y: slot.root.position.y, z: slot.root.position.z };
    const firstTarget = tileAnchor(cleanPath[0], seat);
    slot.hop = {
      path: cleanPath,
      segIndex: 0,
      elapsed: 0,
      duration: 0.34,
      from: startAnchor,
      to: firstTarget,
      onDone,
    };
    if (slot.jumpAction) switchAction(slot, slot.jumpAction, 0.08);
  }

  function tick(dt) {
    for (const slot of slots) {
      if (slot.mixer) slot.mixer.update(dt);
      if (!slot.hop) continue;

      const h = slot.hop;
      h.elapsed += dt;
      const t = Math.min(1, h.elapsed / h.duration);

      const moveT = t < 0.14 ? 0 : t > 0.88 ? 1 : (t - 0.14) / 0.74;
      const x = h.from.x + (h.to.x - h.from.x) * moveT;
      const z = h.from.z + (h.to.z - h.from.z) * moveT;

      const dx = h.to.x - h.from.x;
      const dz = h.to.z - h.from.z;
      if (Math.hypot(dx, dz) > 0.01) {
        slot.modelHolder.rotation.y = Math.atan2(dx, dz);
      }

      const prevTile = h.segIndex === 0 ? slot.curTile : h.path[h.segIndex - 1];
      const nextTile = h.path[h.segIndex];
      const overRiver = (prevTile === 5 && nextTile === 6) || (prevTile === 6 && nextTile === 5);
      const arcH = overRiver ? 0.76 : 0.52;
      const baseY = h.from.y + (h.to.y - h.from.y) * moveT;
      slot.root.position.set(x, baseY + Math.sin(moveT * Math.PI) * arcH, z);

      let sx = 1;
      let sy = 1;
      if (t < 0.14) {
        const p = Math.sin((t / 0.14) * Math.PI);
        sx = 1 + 0.15 * p;
        sy = 1 - 0.15 * p;
      } else if (t <= 0.88) {
        const p = Math.sin(((t - 0.14) / 0.74) * Math.PI);
        sx = 1 - 0.09 * p;
        sy = 1 + 0.13 * p;
      } else {
        const p = Math.sin(((t - 0.88) / 0.12) * Math.PI);
        sx = 1 + 0.16 * p;
        sy = 1 - 0.16 * p;
      }
      slot.rig.scale.set(sx, sy, sx);

      if (t >= 1) {
        slot.curTile = nextTile;
        h.segIndex++;
        if (h.segIndex >= h.path.length) {
          const cb = h.onDone;
          slot.hop = null;
          slot.rig.scale.set(1, 1, 1);
          layoutAllIdleSlots();
          if (slot.idleAction) switchAction(slot, slot.idleAction, 0.14);
          if (typeof cb === 'function') cb();
        } else {
          h.elapsed = 0;
          h.from = { ...h.to };
          h.to = tileAnchor(h.path[h.segIndex], slot.seat);
        }
      }
    }
  }

  function setMood(seat, mood = 'idle') {
    const slot = slots[seat];
    if (!slot) return;
    const map = {
      idle: slot.idleAction,
      jump: slot.jumpAction,
      happy: slot.happyAction,
      sad: slot.sadAction,
    };
    const next = map[mood] || slot.idleAction;
    if (next) switchAction(slot, next, 0.14);
  }

  function dispose() {
    for (const slot of slots) {
      if (slot.mixer) slot.mixer.stopAllAction();
      slot.ring.dispose();
    }
  }

  return {
    group,
    ready,
    applyPlayers,
    moveToken,
    setMood,
    tick,
    dispose,
  };
}
