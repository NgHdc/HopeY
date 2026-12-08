// Cảnh vật địa danh từ sprite stack đã gộp lát (S4 · không sọc ngang) đặt phía trong sa bàn:
// - 5 địa danh của các ô tile 1, 3, 6, 8, 9 trên cạnh bàn (ô 0–10), đặt phía trong gần ô của nó,
//   hợp địa hình (Sầm Sơn mép nước, Thành Nhà Hồ trên đồi, Cầu Hàm Rồng bắc sông, Làng Nôm & Phố Hiến trên đồng bằng),
//   cao ≤ 2.5 ô, mỗi địa danh ≤ 1 500 tam giác, không đè đường (ROAD_Z = 3.15) hay lô đất (LOT_Z = 4.62).
// - Cầu Rồng và nhà trên lô chỉ dùng bản low-poly (dragonBridge.js, houses.js).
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
    targetWidth: 2.18,
    rotY: Math.PI * 0.5 - 0.14, // Trục dài cầu xoay ngang sông (+X)
    yOffset: WATER_Y - 0.04,
    legacyYOffset: WATER_Y + 0.16,
  },
  {
    id: 'th-sam-son-hon-trong-mai',
    tile: 8,
    nearRiverWest: true,
    z: 0.36,
    westMargin: 0.44,
    legacyWestMargin: 0.72,
    targetWidth: 1.36,
    rotY: 0.35,
    sinkY: 0.07,
  },
  {
    id: 'th-thanh-nha-ho',
    tile: 9,
    x: -3.95,
    z: -1.45,
    targetWidth: 1.62,
    rotY: 0.25,
    sinkY: 0.06,
  },
];

export function buildInkStackScenery(options = {}) {
  const legacyS3 = Boolean(options.legacyS3);
  const legacyS4 = Boolean(options.legacyS4);
  const iouThreshold = options.iouThreshold != null ? options.iouThreshold : 0.85;

  const group = new THREE.Group();
  group.name = 'ink-stack-scenery';

  const landmarksGroup = new THREE.Group();
  landmarksGroup.name = 'ink-stack-landmarks';
  group.add(landmarksGroup);

  const stats = {
    loaded: 0,
    maxTriangles: 0,
    items: [],
  };

  const ready = (async () => {
    const landmarkPromises = LANDMARK_PLACES.map(async place => {
      const asset = await loadStackPaperAsset(place.id, {
        legacyS3,
        legacyS4,
        iouThreshold,
        maxTriangles: legacyS3 ? 4000 : 1500,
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
        py = (legacyS3 || legacyS4) && place.legacyYOffset != null ? place.legacyYOffset : place.yOffset;
      } else if (place.nearRiverWest) {
        const margin = (legacyS3 || legacyS4) && place.legacyWestMargin != null ? place.legacyWestMargin : place.westMargin;
        px = riverCenterX(place.z) - riverHalfWidth(place.z) - margin;
        py = Math.max(WATER_Y + 0.01, terrainHeight(px, place.z) - (place.sinkY || 0));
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
        layerGroups: asset.layerGroups,
        rawSlices: asset.rawSlices,
        heightTiles: Number((asset.size.y * mesh.scale.y).toFixed(2)),
        colors: asset.colors || [],
        pos: { x: Number(px.toFixed(2)), y: Number(py.toFixed(2)), z: place.z },
      });
    });

    await Promise.all(landmarkPromises);
  })();

  function dispose() {
    // Geometry & material được quản lý trong cache của stackMesh.js
  }

  return {
    group,
    ready,
    getStats: () => stats,
    dispose,
  };
}
