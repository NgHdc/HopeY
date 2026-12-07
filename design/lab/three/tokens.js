// 3 quân cờ pixel (Cô Hai, Bác Ba, Minh Thư) đứng trên đế 3D + hoạt ảnh nhảy từng ô có squash & stretch.
// Thước đo chung (docs/ART_3D.md mục 2.5): người chơi cao ~0,5–0,55 ô.
import * as THREE from '../vendor/three/three.module.js';
import { PALETTE_VN, makeToonMaterial } from './palette.js';
import { tilePos } from './layout.js';

const DEFAULT_PLAYERS = [
  { id: 'non-la',  name: 'Cô Hai',   color: '#C93420', sheet: '../../assets/avatars/vietnam/non-la.png' },
  { id: 'xich-lo', name: 'Bác Ba',   color: '#F0A814', sheet: '../../assets/avatars/vietnam/xich-lo.png' },
  { id: 'ao-dai',  name: 'Minh Thư', color: '#D43F84', sheet: '../../assets/avatars/vietnam/ao-dai.png' },
];

// Bù vị trí khi nhiều quân cùng đứng trên 1 ô
const CROWD_OFFSETS = [
  [0, 0],
  [-0.20, -0.14],
  [0.20, 0.14],
  [0.0, 0.22],
];

function loadTexture(url) {
  return new Promise(resolve => {
    const loader = new THREE.TextureLoader();
    loader.load(
      url,
      tex => {
        tex.minFilter = THREE.NearestFilter;
        tex.magFilter = THREE.NearestFilter;
        tex.generateMipmaps = false;
        tex.colorSpace = THREE.SRGBColorSpace;
        // Sheet 192×192 gồm 6×6 khung 32×32
        tex.repeat.set(1 / 6, 1 / 6);
        tex.offset.set(0, 5 / 6); // hàng 0 (idle) nằm trên cùng của ảnh (v = 5/6)
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      () => resolve(null),
    );
  });
}

export function buildTokensLayer(gradientMap) {
  const group = new THREE.Group();
  group.name = 'tokens-layer';

  const skipNormalMeshes = [];
  const baseRimMat = makeToonMaterial(PALETTE_VN.ink, gradientMap);
  const baseGeom = new THREE.CylinderGeometry(0.18, 0.21, 0.055, 8);
  const rimGeom = new THREE.CylinderGeometry(0.21, 0.23, 0.028, 8);
  const spriteGeom = new THREE.PlaneGeometry(0.56, 0.56);

  const tokens = DEFAULT_PLAYERS.map((cfg, seat) => {
    const root = new THREE.Group();
    root.name = `token-${seat}-${cfg.id}`;

    // Nhóm chịu squash & stretch riêng khi bật nhảy
    const rig = new THREE.Group();
    root.add(rig);

    const rim = new THREE.Mesh(rimGeom, baseRimMat);
    rim.position.y = 0.014;
    rim.castShadow = true;
    rim.receiveShadow = true;

    const baseMat = makeToonMaterial(cfg.color, gradientMap);
    const base = new THREE.Mesh(baseGeom, baseMat);
    base.position.y = 0.042;
    base.castShadow = true;
    base.receiveShadow = true;
    rig.add(rim, base);

    // Mặt phẳng hiển thị sprite nhân vật 32×32 (đã có viền mực 1px từ A17)
    const spriteMat = new THREE.MeshBasicMaterial({
      color: '#FFFFFF',
      transparent: true,
      alphaTest: 0.45,
      side: THREE.DoubleSide,
    });
    const spriteMesh = new THREE.Mesh(spriteGeom, spriteMat);
    spriteMesh.position.y = 0.33; // tổng chiều cao quân ~0.58 ô (chân chạm đế)
    spriteMesh.castShadow = false;
    rig.add(spriteMesh);
    skipNormalMeshes.push(spriteMesh);

    group.add(root);

    return {
      seat,
      cfg,
      root,
      rig,
      baseMat,
      spriteMat,
      spriteMesh,
      texture: null,
      tile: 0,
      hop: null, // { path, segIndex, elapsed, duration, from, to, onDone }
      animClock: seat * 0.45,
    };
  });

  const ready = Promise.all(
    tokens.map(async tok => {
      const tex = await loadTexture(tok.cfg.sheet);
      if (tex) {
        tok.texture = tex;
        tok.spriteMat.map = tex;
        tok.spriteMat.needsUpdate = true;
      }
    }),
  );

  function tileWorldAnchor(tileIdx, slotIdx = 0, totalOnTile = 1) {
    const p = tilePos(tileIdx);
    const off = totalOnTile <= 1
      ? CROWD_OFFSETS[0]
      : CROWD_OFFSETS[(slotIdx % (CROWD_OFFSETS.length - 1)) + 1];
    return {
      x: p.x + off[0],
      y: p.y + 0.04,
      z: p.z + off[1],
    };
  }

  function layoutIdleTokens() {
    // Gom các quân không đang nhảy theo ô để tránh chồng nhau
    const byTile = new Map();
    for (const tok of tokens) {
      if (tok.hop) continue;
      if (!byTile.has(tok.tile)) byTile.set(tok.tile, []);
      byTile.get(tok.tile).push(tok);
    }
    for (const [tileIdx, list] of byTile.entries()) {
      list.forEach((tok, idx) => {
        const a = tileWorldAnchor(tileIdx, idx, list.length);
        tok.root.position.set(a.x, a.y, a.z);
      });
    }
  }

  function applyPlayers(playersArr) {
    if (!Array.isArray(playersArr)) return;
    playersArr.forEach((p, seat) => {
      const tok = tokens[seat];
      if (!tok || !p) return;
      if (p.color) tok.baseMat.color.set(p.color);
      if (!tok.hop && Number.isInteger(p.pos)) {
        tok.tile = Math.max(0, Math.min(10, p.pos));
      }
    });
    layoutIdleTokens();
  }

  /** Di chuyển quân theo danh sách ô path = [1, 2, ..., 7], mỗi bước nhảy có squash & stretch. */
  function moveToken(seat, path, onDone) {
    const tok = tokens[seat];
    if (!tok || !Array.isArray(path) || path.length === 0) {
      if (typeof onDone === 'function') onDone();
      return;
    }
    const cleanPath = path.map(n => Math.max(0, Math.min(10, Number(n) || 0)));
    const startAnchor = {
      x: tok.root.position.x,
      y: tok.root.position.y,
      z: tok.root.position.z,
    };
    const firstTarget = tileWorldAnchor(cleanPath[0], 0, 1);
    tok.hop = {
      path: cleanPath,
      segIndex: 0,
      elapsed: 0,
      duration: 0.30,
      from: startAnchor,
      to: firstTarget,
      onDone,
    };
  }

  function setFrame(tok, row, col) {
    if (!tok.texture) return;
    // Hàng 0 ở đỉnh ảnh → offset.y = (5 - row) / 6
    tok.texture.offset.set(col / 6, (5 - row) / 6);
  }

  function tick(dt, camera) {
    for (const tok of tokens) {
      tok.animClock += dt;

      // Luôn xoay mặt sprite hướng về camera theo trục Y (billboard đứng thẳng)
      if (camera) {
        const dx = camera.position.x - tok.root.position.x;
        const dz = camera.position.z - tok.root.position.z;
        tok.spriteMesh.rotation.y = Math.atan2(dx, dz);
      }

      if (tok.hop) {
        const h = tok.hop;
        h.elapsed += dt;
        const t = Math.min(1, h.elapsed / h.duration);

        // Chuyển động ngang theo đường cong mượt
        const moveT = t < 0.14 ? 0 : t > 0.88 ? 1 : (t - 0.14) / 0.74;
        const x = h.from.x + (h.to.x - h.from.x) * moveT;
        const z = h.from.z + (h.to.z - h.from.z) * moveT;

        // Nếu nhảy qua nhịp cầu sông (ô 5 ↔ ô 6), tăng biên độ nhảy nhẹ để vượt lan can rõ đẹp
        const prevTile = h.segIndex === 0 ? tok.tile : h.path[h.segIndex - 1];
        const nextTile = h.path[h.segIndex];
        const overRiver = (prevTile === 5 && nextTile === 6) || (prevTile === 6 && nextTile === 5);
        const arcH = overRiver ? 0.78 : 0.56;
        const yArc = Math.sin(moveT * Math.PI) * arcH;
        const baseY = h.from.y + (h.to.y - h.from.y) * moveT;
        tok.root.position.set(x, baseY + yArc, z);

        // Squash & stretch: lấy đà nén → bật giãn → chạm đất nén nảy
        let sx = 1, sy = 1;
        if (t < 0.14) {
          const p = t / 0.14;
          sx = 1 + 0.24 * Math.sin(p * Math.PI);
          sy = 1 - 0.24 * Math.sin(p * Math.PI);
          setFrame(tok, 4, 0); // khung lấy đà (hàng jump = 4)
        } else if (t <= 0.88) {
          const p = (t - 0.14) / 0.74;
          const stretch = Math.sin(p * Math.PI);
          sx = 1 - 0.14 * stretch;
          sy = 1 + 0.22 * stretch;
          setFrame(tok, 4, p < 0.5 ? 1 : 2); // khung bay lên / rơi xuống
        } else {
          const p = (t - 0.88) / 0.12;
          const squash = Math.sin(p * Math.PI);
          sx = 1 + 0.26 * squash;
          sy = 1 - 0.26 * squash;
          setFrame(tok, 4, 3); // khung đáp đất
        }
        tok.rig.scale.set(sx, sy, sx);

        if (t >= 1) {
          tok.tile = nextTile;
          h.segIndex++;
          if (h.segIndex >= h.path.length) {
            const cb = h.onDone;
            tok.hop = null;
            tok.rig.scale.set(1, 1, 1);
            layoutIdleTokens();
            if (typeof cb === 'function') cb();
          } else {
            h.elapsed = 0;
            h.from = { ...h.to };
            h.to = tileWorldAnchor(h.path[h.segIndex], 0, 1);
          }
        }
      } else {
        // Nhịp đứng thở idle 4 khung/giây khớp avatars.json
        const col = Math.floor(tok.animClock * 4) % 4;
        setFrame(tok, 0, col);
        const breath = 1 + Math.sin(tok.animClock * 3.5) * 0.025;
        tok.rig.scale.set(1 / Math.sqrt(breath), breath, 1 / Math.sqrt(breath));
      }
    }
  }

  function dispose() {
    baseGeom.dispose();
    rimGeom.dispose();
    spriteGeom.dispose();
    baseRimMat.dispose();
    for (const tok of tokens) {
      tok.baseMat.dispose();
      tok.spriteMat.dispose();
      if (tok.texture) tok.texture.dispose();
    }
  }

  layoutIdleTokens();

  return {
    group,
    skipNormalMeshes,
    ready,
    applyPlayers,
    moveToken,
    tick,
    dispose,
  };
}
