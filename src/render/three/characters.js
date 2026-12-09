// Nhân vật 3D tô phẳng nét mực từ assets/avatars/lab/*-rigged.glb (Cô Hai, Bác Ba, Minh Thư).
// S2: nón lá thu gọn (rộng <= 1,3 lần vai) + hơi ngả sau để không che mặt từ góc camera 44°;
//     nhân vật cao ~0,60 ô (hơi cao hơn mái hiên nhà cấp 1); vòng màu người chơi mỏng dưới chân.
import * as THREE from '../../../vendor/three/three.module.js';
import { tilePosition } from './layout.js';
import { PALETTE_INK, createCelMaterial } from './ink.js';
import { loadCelGLB } from './glbLoader.js';
import { seatColor } from './seatColors.js';

const AVATAR_IDS = ['non-la', 'xich-lo', 'ao-dai', 'be-den-long', 'chu-do', 'co-hoa',
  'co-vuon', 'hai-dang', 'ngu-dan', 'ong-do', 'tha-dieu', 'tho-gom'];
const DEFAULT_ROSTER = AVATAR_IDS.slice(0, 4).map((id, seat) => ({ id,
  glb: new URL(`../../../assets/avatars/lab/${id}-rigged.glb`, import.meta.url).href, pos: seat }));

const TARGET_HEIGHT = 0.60;
const FRONT_YAW = Math.PI * 0.14; // Khớp hướng nhìn camera mặc định (đông-nam) để đọc rõ mặt

/**
 * Tinh chỉnh lưới nón lá trên non-la-rigged.glb ngay lúc nạp:
 * - Thu bán kính vành nón xuống ~0.55x (từ ~2.4x vai xuống <= 1.3x vai).
 * - Hơi ngả nón ra sau gáy (~18°) và nâng nhẹ 0.025 để mặt, mắt, má hồng lộ rõ ở góc camera 44°.
 */
function refineNonLaHat(glb) {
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

/** Tạo vòng màu người chơi mỏng dưới chân (dạng đĩa viền mực mảnh, không thành bệ dày). */
function createThinPlayerRing(colorHex) {
  const ringGroup = new THREE.Group();
  const outerMat = createCelMaterial({ color: PALETTE_INK.ink, threshold: 0.08, shadowStrength: 0.30 });
  const colorMat = createCelMaterial({ color: colorHex, threshold: 0.08, shadowStrength: 0.35 });
  const innerMat = createCelMaterial({ color: PALETTE_INK.terrain.stone, threshold: 0.08, shadowStrength: 0.35 });

  // Vòng mảnh sát mặt ô (tổng độ dày chỉ 0.014)
  const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.232, 0.008, 22), outerMat);
  outer.position.y = 0.004;
  outer.receiveShadow = true;

  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.208, 0.012, 22), colorMat);
  band.position.y = 0.006;
  band.receiveShadow = true;

  const center = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.148, 0.014, 20), innerMat);
  center.position.y = 0.007;
  center.receiveShadow = true;

  ringGroup.add(outer, band, center);
  return {
    ringGroup,
    colorMat,
    dispose() {
      outer.geometry.dispose();
      band.geometry.dispose();
      center.geometry.dispose();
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

    const ring = createThinPlayerRing(seatColor(null, seat));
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
      walkAction: null,
      emoteActions: {},
      emoteTime: 0,
      activeAction: null,
      curTile: Number.isInteger(cfg.pos) ? cfg.pos : 0,
      hop: null,
    };
  });

  // Tính tọa độ neo trên ô, tự xếp lệch gọn nếu nhiều nhân vật đứng cùng một ô
  function tileAnchor(tileIdx, seatIdx = 0) {
    const p = tilePosition(tileIdx);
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
        const jumpClip = glb.animations.find(a => /^jump$/i.test(a.name)) || idleClip;
        const walkClip = glb.animations.find(a => /^walk$/i.test(a.name));
        const happyClip = glb.animations.find(a => /happy/i.test(a.name));
        const sadClip = glb.animations.find(a => /^sad$/i.test(a.name));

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
        if (walkClip) slot.walkAction = slot.mixer.clipAction(walkClip);
        for (const [name, clip] of [['happy', happyClip], ['sad', sadClip], ['jump', jumpClip]]) {
          if (!clip) continue;
          const action = slot.mixer.clipAction(clip);
          slot.emoteActions[name] = action;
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
      slot.ring.colorMat.color.set(seatColor(playersArr, i));
      if (!slot.hop && Number.isInteger(p.pos)) {
        slot.curTile = Math.max(0, Math.min(39, p.pos));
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
    const cleanPath = path.map(n => Math.max(0, Math.min(39, Number(n) || 0)));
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
    slot.emoteTime = 0;
    if (slot.walkAction) switchAction(slot, slot.walkAction, 0.08);
    else if (slot.jumpAction) switchAction(slot, slot.jumpAction, 0.08);
  }

  function emote(seat, name) {
    if (!['happy', 'sad', 'jump'].includes(name)) return false;
    const slot = slots[seat];
    const action = slot?.emoteActions[name];
    if (!action || slot.hop) return false;
    action.setLoop(THREE.LoopOnce, 1);
    action.clampWhenFinished = false;
    switchAction(slot, action, 0.08);
    slot.emoteTime = action.getClip().duration;
    return true;
  }

  function tick(dt) {
    for (const slot of slots) {
      if (slot.mixer) slot.mixer.update(dt);
      if (slot.emoteTime > 0 && !slot.hop) {
        slot.emoteTime -= dt;
        if (slot.emoteTime <= 0 && slot.idleAction) switchAction(slot, slot.idleAction, 0.12);
      }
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
    emote,
    tick,
    dispose,
  };
}
