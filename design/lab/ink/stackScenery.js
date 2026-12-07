// Cảnh vật từ sprite stack cũ (giấy cắt lớp) đặt phía trong sa bàn S3:
// - 5 địa danh của các ô tile 1, 3, 6, 8, 9 trên cạnh bàn (ô 0–10), đặt phía trong gần ô của nó,
//   hợp địa hình (Sầm Sơn mép nước, Thành Nhà Hồ trên đồi, Cầu Hàm Rồng bắc sông, Làng Nôm & Phố Hiến trên đồng bằng),
//   cao ≤ 2.5 ô, không đè đường (ROAD_Z = 3.15) hay lô đất (LOT_Z = 4.62).
// - Cầu Rồng cắt lớp (dn-cau-rong-pixel) đặt cạnh bản low-poly S1 (DRAGON_Z = -0.65) để so sánh trực tiếp.
import * as THREE from '../vendor/three/three.module.js';
import { riverCenterX, riverHalfWidth, terrainHeight } from '../three/layout.js';
import { WATER_Y } from '../three/river.js';
import { loadStackPaperAsset } from './stackMesh.js';

const MAX_HEIGHT_TILES = 2.45; // Khống chế cao ≤ 2.5 ô theo yêu cầu S3

/**
 * Danh sách 5 địa danh ứng với các ô 1, 3, 6, 8, 9 đặt phía trong sa bàn:
 * - Ô 1 (x=4.50): Làng Nôm -> bãi cỏ phía đông, z=0.55
 * - Ô 3 (x=2.46): Phố Hiến – Chùa Chuông -> đồng cỏ phía đông gần sông, z=0.45
 * - Ô 6 (x=-1.26): Cầu Hàm Rồng -> bắc ngang khúc sông phía trước Cầu Rồng, z=1.18
 * - Ô 8 (x=-3.30): Sầm Sơn – Hòn Trống Mái -> mép nước bờ tây sông, z=0.20
 * - Ô 9 (x=-4.32): Thành Nhà Hồ -> trên đỉnh đồi tây-bắc, z=-2.65
 */
const LANDMARK_PLACES = [
  {
    id: 'hy-lang-nom',
    tile: 1,
    x: 4.18,
    z: 0.52,
    targetWidth: 1.52,
    rotY: -0.25,
    sinkY: 0.04,
  },
  {
    id: 'hy-pho-hien-chua-chuong',
    tile: 3,
    x: 2.38,
    z: 0.42,
    targetWidth: 1.48,
    rotY: 0.18,
    sinkY: 0.04,
  },
  {
    id: 'th-cau-ham-rong',
    tile: 6,
    onRiver: true,
    z: 1.18,
    targetWidth: 2.08,
    rotY: Math.PI * 0.5 - 0.14, // Trục dài cầu (h=52 theo Z gốc) xoay ngang sông (+X)
    yOffset: WATER_Y + 0.16,
  },
  {
    id: 'th-sam-son-hon-trong-mai',
    tile: 8,
    nearRiverWest: true,
    z: 0.22,
    westMargin: 0.56,
    targetWidth: 1.44,
    rotY: 0.35,
    sinkY: 0.05,
  },
  {
    id: 'th-thanh-nha-ho',
    tile: 9,
    x: -4.45,
    z: -2.72,
    targetWidth: 1.62,
    rotY: 0.22,
    sinkY: 0.08,
  },
];

// Cầu Rồng cắt lớp đặt bắc ngang sông ở z = -2.18 (ngay phía sau bản low-poly ở z = -0.65 để so sánh trực tiếp)
const DRAGON_STACK_Z = -2.18;

export function buildInkStackScenery() {
  const group = new THREE.Group();
  group.name = 'ink-stack-scenery';

  const landmarksGroup = new THREE.Group();
  landmarksGroup.name = 'ink-stack-landmarks';
  group.add(landmarksGroup);

  const dragonStackGroup = new THREE.Group();
  dragonStackGroup.name = 'ink-stack-dragon-bridge';
  group.add(dragonStackGroup);

  const stats = {
    loaded: 0,
    maxTriangles: 0,
    items: [],
  };

  let mode = 'stack'; // 'stack' | 'lowpoly' | 'compare'

  function applyVisibility() {
    const showStack = mode === 'stack' || mode === 'compare';
    landmarksGroup.visible = showStack;
    dragonStackGroup.visible = showStack;
  }

  const ready = (async () => {
    const landmarkPromises = LANDMARK_PLACES.map(async place => {
      const asset = await loadStackPaperAsset(place.id, {
        maxTriangles: 4000,
        targetWidth: place.targetWidth,
      });

      const mesh = asset.mesh;
      // Bảo đảm chiều cao sau scale ≤ 2.45 ô
      const scaledH = asset.size.y * mesh.scale.y;
      if (scaledH > MAX_HEIGHT_TILES) {
        mesh.scale.multiplyScalar(MAX_HEIGHT_TILES / scaledH);
      }

      let px = place.x;
      let py = 0;
      if (place.onRiver) {
        px = riverCenterX(place.z);
        py = place.yOffset;
      } else if (place.nearRiverWest) {
        px = riverCenterX(place.z) - riverHalfWidth(place.z) - place.westMargin;
        py = Math.max(WATER_Y + 0.04, terrainHeight(px, place.z) - (place.sinkY || 0));
      } else {
        py = terrainHeight(px, place.z) - (place.sinkY || 0);
      }

      mesh.position.set(px, py, place.z);
      mesh.rotation.y = place.rotY || 0;
      landmarksGroup.add(mesh);

      stats.loaded++;
      stats.maxTriangles = Math.max(stats.maxTriangles, asset.triangles);
      stats.items.push({
        id: place.id,
        tile: place.tile,
        triangles: asset.triangles,
        heightTiles: Number((asset.size.y * mesh.scale.y).toFixed(2)),
      });
    });

    // Cầu Rồng giấy cắt lớp (dn-cau-rong-pixel) bắc ngang khúc sông phía bắc Cầu Rồng low-poly
    const dragonPromise = (async () => {
      const cx = riverCenterX(DRAGON_STACK_Z);
      const hw = riverHalfWidth(DRAGON_STACK_Z);
      const spanLen = hw * 2 + 1.15;

      const asset = await loadStackPaperAsset('dn-cau-rong-pixel', {
        maxTriangles: 4000,
        targetWidth: spanLen,
      });
      const mesh = asset.mesh;
      const scaledH = asset.size.y * mesh.scale.y;
      if (scaledH > MAX_HEIGHT_TILES) {
        mesh.scale.multiplyScalar(MAX_HEIGHT_TILES / scaledH);
      }

      // Trong strip dn-cau-rong-pixel, w=18, h=58 (cầu dài theo Z), xoay 90° để bắc ngang sông theo trục X
      const riverSlope = (riverCenterX(DRAGON_STACK_Z + 0.3) - riverCenterX(DRAGON_STACK_Z - 0.3)) / 0.6;
      mesh.position.set(cx, WATER_Y + 0.14, DRAGON_STACK_Z);
      mesh.rotation.y = Math.PI * 0.5 - Math.atan(riverSlope) * 0.55;
      dragonStackGroup.add(mesh);

      stats.loaded++;
      stats.maxTriangles = Math.max(stats.maxTriangles, asset.triangles);
      stats.items.push({
        id: 'dn-cau-rong-pixel',
        tile: 27,
        triangles: asset.triangles,
        heightTiles: Number((asset.size.y * mesh.scale.y).toFixed(2)),
      });
    })();

    await Promise.all([...landmarkPromises, dragonPromise]);
    applyVisibility();
  })();

  function setMode(nextMode) {
    mode = nextMode === 'lowpoly' || nextMode === 'compare' ? nextMode : 'stack';
    applyVisibility();
  }

  function dispose() {
    // Geometry & material được quản lý trong cache của stackMesh.js
  }

  return {
    group,
    ready,
    setMode,
    getMode: () => mode,
    getStats: () => stats,
    dispose,
  };
}
