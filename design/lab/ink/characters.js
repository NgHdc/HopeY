// Nhân vật 3D tô phẳng nét mực từ assets/avatars/lab/non-la-rigged.glb (Cô Hai), có hoạt ảnh đứng (Idle) và nhảy (Jump).
// Thước đo (docs/NEXT_RELEASE.md mục 4.2): người chơi cao ~0.60–0.65 ô, có vòng màu người chơi dưới chân.
import * as THREE from '../vendor/three/three.module.js';
import { tilePos } from '../three/layout.js';
import { PALETTE_INK, createCelMaterial } from './inkShader.js';
import { loadCelGLB } from './glbLoader.js';

const CHAR_URL = '../../assets/avatars/lab/non-la-rigged.glb';
const TARGET_HEIGHT = 0.68;

export function buildInkCharacters() {
  const group = new THREE.Group();
  group.name = 'ink-characters-layer';

  const root = new THREE.Group();
  root.name = 'player-0-non-la';

  const rig = new THREE.Group();
  root.add(rig);

  // Vòng màu người chơi dưới chân (màu nhấn đỏ son + viền mực #1B263B)
  const outerRingMat = createCelMaterial({ color: PALETTE_INK.ink, threshold: 0.1, shadowStrength: 0.35 });
  const innerRingMat = createCelMaterial({ color: '#C94432', threshold: 0.1, shadowStrength: 0.4 });
  const outerRing = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.022, 18), outerRingMat);
  outerRing.position.y = 0.011;
  outerRing.receiveShadow = true;
  const innerRing = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.21, 0.032, 18), innerRingMat);
  innerRing.position.y = 0.018;
  innerRing.receiveShadow = true;
  innerRing.castShadow = true;
  root.add(outerRing, innerRing);

  const modelHolder = new THREE.Group();
  modelHolder.position.y = 0.034;
  rig.add(modelHolder);
  group.add(root);

  let mixer = null;
  let idleAction = null;
  let jumpAction = null;
  let activeAction = null;
  let curTile = 0;
  let hop = null; // { path, segIndex, elapsed, duration, from, to, onDone }

  function tileAnchor(tileIdx) {
    const p = tilePos(tileIdx);
    return { x: p.x, y: p.y + 0.04, z: p.z };
  }

  function placeAtTile(tileIdx) {
    curTile = Math.max(0, Math.min(10, tileIdx));
    const a = tileAnchor(curTile);
    root.position.set(a.x, a.y, a.z);
    // Quay mặt nhìn hơi chéo ra phía trước-trái (hướng di chuyển trên cạnh dưới)
    modelHolder.rotation.y = -Math.PI * 0.18;
  }
  placeAtTile(0);

  function switchAction(nextAction, fadeSec = 0.12) {
    if (!nextAction || activeAction === nextAction) return;
    nextAction.reset();
    nextAction.play();
    if (activeAction) {
      activeAction.crossFadeTo(nextAction, fadeSec, false);
    }
    activeAction = nextAction;
  }

  const ready = loadCelGLB(CHAR_URL, { threshold: 0.12, shadowStrength: 0.65 }).then(glb => {
    // Đo chiều cao thực của mô hình để đưa về đúng 0.68 ô
    const box = new THREE.Box3().setFromObject(glb.scene);
    const size = new THREE.Vector3();
    box.getSize(size);
    const scale = TARGET_HEIGHT / Math.max(0.01, size.y);
    glb.scene.scale.setScalar(scale);
    glb.scene.position.y = -box.min.y * scale;
    modelHolder.add(glb.scene);

    mixer = new THREE.AnimationMixer(glb.scene);
    const idleClip = glb.animations.find(a => /idle/i.test(a.name)) || glb.animations[0];
    const jumpClip = glb.animations.find(a => /jump/i.test(a.name)) || idleClip;

    if (idleClip) {
      idleAction = mixer.clipAction(idleClip);
      idleAction.setLoop(THREE.LoopRepeat, Infinity);
    }
    if (jumpClip) {
      jumpAction = mixer.clipAction(jumpClip);
      jumpAction.setLoop(THREE.LoopRepeat, Infinity);
      jumpAction.timeScale = 1.45;
    }
    if (idleAction) {
      idleAction.play();
      activeAction = idleAction;
    }
    return glb;
  });

  function applyPlayers(playersArr) {
    if (!Array.isArray(playersArr) || !playersArr[0]) return;
    const p = playersArr[0];
    if (p.color) innerRingMat.color.set(p.color);
    if (!hop && Number.isInteger(p.pos)) {
      placeAtTile(p.pos);
    }
  }

  function moveToken(seat, path, onDone) {
    if (seat !== 0 || !Array.isArray(path) || path.length === 0) {
      if (typeof onDone === 'function') onDone();
      return;
    }
    const cleanPath = path.map(n => Math.max(0, Math.min(10, Number(n) || 0)));
    const startAnchor = { x: root.position.x, y: root.position.y, z: root.position.z };
    const firstTarget = tileAnchor(cleanPath[0]);
    hop = {
      path: cleanPath,
      segIndex: 0,
      elapsed: 0,
      duration: 0.34,
      from: startAnchor,
      to: firstTarget,
      onDone,
    };
    if (jumpAction) switchAction(jumpAction, 0.08);
  }

  function tick(dt) {
    if (mixer) mixer.update(dt);

    if (hop) {
      const h = hop;
      h.elapsed += dt;
      const t = Math.min(1, h.elapsed / h.duration);

      const moveT = t < 0.14 ? 0 : t > 0.88 ? 1 : (t - 0.14) / 0.74;
      const x = h.from.x + (h.to.x - h.from.x) * moveT;
      const z = h.from.z + (h.to.z - h.from.z) * moveT;

      // Xoay nhân vật theo hướng bước nhảy
      const dx = h.to.x - h.from.x;
      const dz = h.to.z - h.from.z;
      if (Math.hypot(dx, dz) > 0.01) {
        modelHolder.rotation.y = Math.atan2(dx, dz);
      }

      const prevTile = h.segIndex === 0 ? curTile : h.path[h.segIndex - 1];
      const nextTile = h.path[h.segIndex];
      const overRiver = (prevTile === 5 && nextTile === 6) || (prevTile === 6 && nextTile === 5);
      const arcH = overRiver ? 0.80 : 0.56;
      const baseY = h.from.y + (h.to.y - h.from.y) * moveT;
      root.position.set(x, baseY + Math.sin(moveT * Math.PI) * arcH, z);

      // Squash & stretch nhẹ phụ trợ hoạt ảnh xương Jump
      let sx = 1, sy = 1;
      if (t < 0.14) {
        const p = Math.sin((t / 0.14) * Math.PI);
        sx = 1 + 0.16 * p;
        sy = 1 - 0.16 * p;
      } else if (t <= 0.88) {
        const p = Math.sin(((t - 0.14) / 0.74) * Math.PI);
        sx = 1 - 0.10 * p;
        sy = 1 + 0.14 * p;
      } else {
        const p = Math.sin(((t - 0.88) / 0.12) * Math.PI);
        sx = 1 + 0.18 * p;
        sy = 1 - 0.18 * p;
      }
      rig.scale.set(sx, sy, sx);

      if (t >= 1) {
        curTile = nextTile;
        h.segIndex++;
        if (h.segIndex >= h.path.length) {
          const cb = h.onDone;
          hop = null;
          rig.scale.set(1, 1, 1);
          placeAtTile(curTile);
          if (idleAction) switchAction(idleAction, 0.14);
          if (typeof cb === 'function') cb();
        } else {
          h.elapsed = 0;
          h.from = { ...h.to };
          h.to = tileAnchor(h.path[h.segIndex]);
        }
      }
    }
  }

  function dispose() {
    if (mixer) mixer.stopAllAction();
    outerRing.geometry.dispose();
    innerRing.geometry.dispose();
    outerRingMat.dispose();
    innerRingMat.dispose();
  }

  return {
    group,
    ready,
    applyPlayers,
    moveToken,
    tick,
    dispose,
  };
}
