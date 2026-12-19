// Bố cục thuần cho sa bàn 40 ô Phố Giấy (không DOM, không biến toàn cục).
// Kế thừa tọa độ chuẩn từ src/render/three/layout.js để đồng bộ hoàn toàn với renderer chính thức.
import {
  TILE_COUNT,
  BOARD_HALF,
  TILE_SIZE,
  LOT_SIZE,
  TILE_POSITIONS,
  LOT_POSITIONS,
} from '../../../src/render/three/layout.js';

export const CLASSIC_BOUNDS = Object.freeze({
  BOARD_MIN_X: -7.8,
  BOARD_MAX_X: 7.8,
  BOARD_MIN_Z: -7.8,
  BOARD_MAX_Z: 7.8,
  ROAD_HALF: BOARD_HALF,
  ROAD_WIDTH: 1.24,
  WATER_Y: -0.18,
  BRIDGE_X: -0.45,
  BRIDGE_Z: BOARD_HALF,
  POND_X: -1.15,
  POND_Z: -1.75,
  POND_RX: 1.48,
  POND_RZ: 1.18,
});

export function createClassicLayout(base = null) {
  const tilePositions = base?.TILE_POSITIONS || TILE_POSITIONS;
  const lotPositions = base?.LOT_POSITIONS || LOT_POSITIONS;
  const tileCount = base?.TILE_COUNT || TILE_COUNT;
  const tileSize = base?.TILE_SIZE || TILE_SIZE;
  const lotSize = base?.LOT_SIZE || LOT_SIZE;

  const {
    BOARD_MIN_X, BOARD_MAX_X, BOARD_MIN_Z, BOARD_MAX_Z,
    ROAD_HALF, ROAD_WIDTH, WATER_Y, BRIDGE_X, BRIDGE_Z,
    POND_X, POND_Z, POND_RX, POND_RZ,
  } = CLASSIC_BOUNDS;

  // Dòng sông uốn chữ S mềm từ vũng Hồ Sen cong tự nhiên qua gầm cầu Nam (BRIDGE_X, +5.5) ra mép Nam (+7.8).
  function riverCenterX(z) {
    const zTop = POND_Z + POND_RZ * 0.68;
    const zBridge = BRIDGE_Z - 0.45;
    if (z >= zBridge) return BRIDGE_X;
    const t = Math.max(0, Math.min(1, (zBridge - z) / (zBridge - zTop)));
    const smooth = t * t * (3 - 2 * t);
    const sway = Math.sin(t * Math.PI * 1.15) * 0.36;
    return BRIDGE_X + (POND_X + 0.22 - BRIDGE_X) * smooth + sway;
  }

  function riverHalfWidth(z) {
    const roadPinch = Math.exp(-((z - BRIDGE_Z) ** 2) / 2.2);
    const midSwell = Math.exp(-((z - 1.0) ** 2) / 5.5);
    const mouthFlare = Math.exp(-((z - (POND_Z + POND_RZ * 0.7)) ** 2) / 1.4) * 0.24;
    return 0.44 + midSwell * 0.14 + mouthFlare - roadPinch * 0.09;
  }

  function pondNormDist(x, z) {
    const dx = (x - POND_X) / POND_RX;
    const dz = (z - POND_Z) / POND_RZ;
    const ang = Math.atan2(dz, dx);
    // Dáng hồ uốn cong hữu cơ (không tròn đều như lỗ khoá)
    const lobe = 1.0 + 0.16 * Math.sin(2.0 * ang + 0.7) + 0.09 * Math.cos(3.0 * ang - 0.4);
    return Math.hypot(dx, dz) / lobe;
  }

  // Khoảng cách có dấu tương đối tới mặt nước (âm bên trong lòng sông/hồ, dương trên bờ).
  function waterMargin(x, z) {
    let dChannel = Infinity;
    if (z >= POND_Z - 0.1) {
      const rx = riverCenterX(z);
      const rw = riverHalfWidth(z);
      dChannel = Math.abs(x - rx) - rw;
    } else {
      const rx = riverCenterX(POND_Z);
      const rw = riverHalfWidth(POND_Z);
      dChannel = Math.hypot(Math.max(0, Math.abs(x - rx) - rw), POND_Z - z);
    }
    const dPond = (pondNormDist(x, z) - 1.0) * Math.min(POND_RX, POND_RZ);
    return Math.min(dChannel, dPond);
  }

  function terrainHeight(x, z) {
    const wm = waterMargin(x, z);
    const bankSlope = 0.46;
    let carve = 0;
    if (wm < bankSlope) {
      const t = Math.max(0, Math.min(1, (wm + 0.16) / (bankSlope + 0.16)));
      const smooth = t * t * (3 - 2 * t);
      carve = -(1 - smooth) * 0.50;
    }
    // Mặt đất giấy ngà phẳng nhẹ ở vùng đường và lô, gợn êm bên trong khu công viên/đồi nắng
    const insideX = Math.max(0, 1 - Math.abs(x) / 4.5);
    const insideZ = Math.max(0, 1 - Math.abs(z) / 4.5);
    const innerMask = Math.min(1, insideX * insideZ * 2.2);
    const waterMask = Math.max(0, Math.min(1, (wm - 0.15) / 0.8));
    const gentle = (
      0.11 * Math.exp(-(((x - 2.1) ** 2) / 3.4 + ((z + 2.1) ** 2) / 3.4))
      + 0.08 * Math.exp(-(((x + 2.6) ** 2) / 3.2 + ((z - 1.8) ** 2) / 3.2))
    ) * innerMask * waterMask;
    return gentle + carve;
  }

  function lotYaw(side) {
    if (side === 0) return 0;
    if (side === 1) return -Math.PI / 2;
    if (side === 2) return Math.PI;
    return Math.PI / 2;
  }

  function tileColor(palette, tile) {
    if (!tile) return palette.accent;
    if (tile.type === 'prop') return palette.districts[String(tile.d)] || palette.accent;
    if (tile.type === 'corner') return tile.key === 'jail' ? palette.special.jail : palette.special.corner;
    return palette.special[tile.type] || palette.accent;
  }

  function isOnRoadOrLot(x, z, pad = 0.35) {
    const ax = Math.abs(x), az = Math.abs(z);
    if (ax >= ROAD_HALF - ROAD_WIDTH * 0.5 - pad && ax <= BOARD_MAX_X) {
      if (az <= BOARD_MAX_Z) return true;
    }
    if (az >= ROAD_HALF - ROAD_WIDTH * 0.5 - pad && az <= BOARD_MAX_Z) {
      if (ax <= BOARD_MAX_X) return true;
    }
    return false;
  }

  return Object.freeze({
    TILE_COUNT: tileCount,
    BOARD_HALF: ROAD_HALF,
    TILE_SIZE: tileSize,
    LOT_SIZE: lotSize,
    TILE_POSITIONS: tilePositions,
    LOT_POSITIONS: lotPositions,
    BOARD_MIN_X,
    BOARD_MAX_X,
    BOARD_MIN_Z,
    BOARD_MAX_Z,
    ROAD_HALF,
    ROAD_WIDTH,
    WATER_Y,
    BRIDGE_X,
    BRIDGE_Z,
    POND_X,
    POND_Z,
    POND_RX,
    POND_RZ,
    riverCenterX,
    riverHalfWidth,
    pondNormDist,
    waterMargin,
    terrainHeight,
    lotYaw,
    tileColor,
    isOnRoadOrLot,
  });
}
