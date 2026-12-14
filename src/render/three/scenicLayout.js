// Bố cục hình học cho cạnh dưới bàn Dải đất (ô 0–10) + kênh sông + vị trí Cầu Rồng.
// Thước đo chung (docs/ART_3D.md): 1.0 đơn vị = 1 bước ô.

export const ROAD_Z = 3.15;
export const ROAD_WIDTH = 1.12;
export const LOT_Z = 4.62;
export const LOT_SIZE = 0.90;
export const LOT_DEPTH = 1.16;

// Đường tâm sông theo tọa độ Z: uốn lượn từ đồi tây-bắc, qua Cầu Rồng (z ≈ -0.6), cắt đường giữa ô 5 và ô 6.
export function riverCenterX(z) {
  // Tại z = 3.15 (đường): x ≈ -0.45 (nằm gọn giữa ô 5 ở +0.42 và ô 6 ở -1.32)
  // Tại z = -0.60 (Cầu Rồng): x ≈ -0.15
  // Tại z = -4.20 (thượng nguồn): x ≈ -2.35
  return -0.30 + Math.sin((z + 0.5) * 0.42) * 0.65 - Math.max(0, -z - 0.8) * 0.45;
}

export function riverHalfWidth(z) {
  // Ở giữa bàn (gần Cầu Rồng) sông rộng ~1.15 mỗi bên (tổng ~2.30); khi cắt đường thu gọn còn ~0.52 mỗi bên (tổng ~1.04) để cầu nhỏ đúng tỉ lệ
  const centerDist = Math.abs(z + 0.65);
  const widen = Math.exp(-(centerDist * centerDist) / 4.2) * 0.58;
  const narrowRoad = Math.exp(-((z - ROAD_Z) * (z - ROAD_Z)) / 1.4) * 0.14;
  return 0.56 + widen - narrowRoad;
}

// Dữ liệu 11 ô cạnh dưới bản đồ Dải đất (khớp src/core/maps/vietnam.js, không sửa src/)
export const EDGE_TILES = [
  { index: 0, type: 'corner', key: 'home', name: 'Xuất phát', short: 'Xuất phát', note: 'Đi qua nhận 200 ₫g', buildable: false },
  { index: 1, type: 'prop', d: 1, district: 'Hưng Yên', name: 'Làng Nôm', short: 'Làng Nôm', price: 60, buildable: true },
  { index: 2, type: 'card', name: 'Vận mệnh', short: 'Vận mệnh', note: 'Rút 1 thẻ Vận mệnh', buildable: false },
  { index: 3, type: 'prop', d: 1, district: 'Hưng Yên', name: 'Phố Hiến – Chùa Chuông', short: 'Phố Hiến', price: 60, buildable: true },
  { index: 4, type: 'tax', name: 'Trạm thu phí', short: 'Thu phí', price: 150, note: 'Nộp 150 ₫g phí đường bộ', buildable: false },
  { index: 5, type: 'station', name: 'Ga Hà Nội', short: 'Ga Hà Nội', price: 200, buildable: false },
  { index: 6, type: 'prop', d: 2, district: 'Thanh Hóa', name: 'Cầu Hàm Rồng', short: 'Cầu Hàm Rồng', price: 100, buildable: true },
  { index: 7, type: 'card', name: 'Vận mệnh', short: 'Vận mệnh', note: 'Rút 1 thẻ Vận mệnh', buildable: false },
  { index: 8, type: 'prop', d: 2, district: 'Thanh Hóa', name: 'Sầm Sơn – Hòn Trống Mái', short: 'Sầm Sơn', price: 100, buildable: true },
  { index: 9, type: 'prop', d: 2, district: 'Thanh Hóa', name: 'Thành Nhà Hồ', short: 'Thành Nhà Hồ', price: 120, buildable: true },
  { index: 10, type: 'corner', key: 'jail', name: 'Tù', short: 'Tù', note: 'Chỉ ghé thăm', buildable: false },
];

// Tọa độ X của 11 ô (từ phải sang trái: ô 0 bên phải, ô 10 bên trái).
// Giữa ô 5 (+0.45) và ô 6 (-1.25) chừa nhịp cầu nhỏ 1.70 để sông chảy qua tự nhiên mà không chạm lô đất.
export const TILE_XS = [
  5.65,  // 0 Xuất phát (góc rộng hơn)
  4.50,  // 1 Làng Nôm
  3.48,  // 2 Vận mệnh
  2.46,  // 3 Phố Hiến
  1.44,  // 4 Trạm thu phí
  0.42,  // 5 Ga Hà Nội
  -1.26, // 6 Cầu Hàm Rồng (bờ tây sông)
  -2.28, // 7 Vận mệnh
  -3.30, // 8 Sầm Sơn
  -4.32, // 9 Thành Nhà Hồ
  -5.48, // 10 Tù (góc rộng hơn)
];

export const BRIDGE_X = (TILE_XS[5] + TILE_XS[6]) / 2; // -0.42
export const BRIDGE_SPAN = TILE_XS[5] - TILE_XS[6] - 0.84; // ~0.84 nhịp thông thủy

export function tilePos(index) {
  const i = Math.max(0, Math.min(EDGE_TILES.length - 1, index));
  const isCorner = i === 0 || i === 10;
  return {
    x: TILE_XS[i],
    y: 0.06,
    z: ROAD_Z,
    w: isCorner ? 1.12 : 0.86,
    d: isCorner ? 1.06 : 0.88,
  };
}

export function lotPos(index) {
  const i = Math.max(0, Math.min(EDGE_TILES.length - 1, index));
  const isCorner = i === 0 || i === 10;
  return {
    x: TILE_XS[i],
    y: 0.02,
    z: LOT_Z,
    w: isCorner ? 1.12 : LOT_SIZE,
    d: LOT_DEPTH,
  };
}

/** Cao độ địa hình liên tục (heightmap thấp: đồi phía tây-bắc, lòng sông khoét mượt, bình nguyên ven đường). */
export function terrainHeight(x, z) {
  // Lòng sông khoét mềm hình chữ U
  const rx = riverCenterX(z);
  const rw = riverHalfWidth(z);
  const distRiver = Math.abs(x - rx);
  let riverCarve = 0;
  if (distRiver < rw + 0.55) {
    const t = Math.max(0, Math.min(1, (distRiver - rw * 0.55) / (rw * 0.45 + 0.55)));
    const smooth = t * t * (3 - 2 * t);
    riverCarve = -(1 - smooth) * 0.56;
  }

  // Vùng đường và lô đất phẳng để công trình & ô nằm khít (chỉ trừ lòng sông dưới cầu)
  const nearRoadOrLot = Math.abs(z - 3.85) < 1.85;
  if (nearRoadOrLot) {
    // Khẽ nâng bờ hai đầu cầu nhưng giữ phẳng ở chỗ đặt ô và lô
    const bankFade = Math.max(0, Math.min(1, (Math.abs(z - 3.85) - 1.55) / 0.30));
    const micro = Math.sin(x * 0.9) * Math.cos(z * 0.9) * 0.015 * bankFade;
    return riverCarve + micro;
  }

  // Giữ phẳng cho 2 nhánh đường rẽ góc ở đầu ô 0 (đông) và ô 10 (tây) để đồi không lấn mặt đường
  const onWestTurn = x < -4.45 && z > -0.35 && z < 3.5;
  const onEastTurn = x > 4.65 && z > -0.35 && z < 3.5;
  if (onWestTurn || onEastTurn) {
    return riverCarve;
  }

  // Đồi núi thấp phía tây-bắc (x < -1.5, z < -1.2) tạo dáng dải đất Việt Nam (núi tây, biển/đồng bằng đông)
  const nwWeight = Math.max(0, Math.min(1, (-x - 1.4) / 4.2)) * Math.max(0, Math.min(1, (-z - 0.6) / 4.0));
  const hill1 = Math.exp(-(((x + 4.3) ** 2) / 3.8 + ((z + 3.2) ** 2) / 3.2)) * 1.15;
  const hill2 = Math.exp(-(((x + 2.4) ** 2) / 2.6 + ((z + 4.1) ** 2) / 2.5)) * 0.72;
  const eastRolling = Math.exp(-(((x - 3.8) ** 2) / 5.0 + ((z + 2.6) ** 2) / 3.6)) * 0.42;
  const wave = (Math.sin(x * 0.65) * Math.cos(z * 0.55) + 0.5) * 0.08 * (1 - Math.max(0, (z - 1.0) / 2.0));

  // Làm phẳng dần khi tiến gần 2 nhánh đường rẽ góc để chuyển tiếp êm không tạo vách đứng
  const turnFadeW = x < -3.6 && z > -1.4 ? Math.max(0, Math.min(1, (-z - 0.35) / 1.1)) : 1;
  const turnFadeE = x > 3.8 && z > -1.4 ? Math.max(0, Math.min(1, (-z - 0.35) / 1.1)) : 1;

  // Khi tiến sát sông thì hạ đồi về bờ sông mượt mà
  const riverMask = Math.max(0, Math.min(1, (distRiver - rw) / 1.25));
  const hills = (hill1 + hill2 + eastRolling + nwWeight * 0.35 + wave) * riverMask * turnFadeW * turnFadeE;

  // The official forty-tile road encircles this landscape at x/z = ±5.5.
  // Keep the ring level while allowing the channel to pass beneath its bridges.
  if (Math.abs(x) > 4.7 || Math.abs(z) > 4.7) return riverCarve;
  return hills + riverCarve;
}

export const BOARD_MIN_X = -8.0;
export const BOARD_MAX_X = 8.0;
export const BOARD_MIN_Z = -8.0;
export const BOARD_MAX_Z = 8.0;
export const WATER_Y = -0.15;
export const DRAGON_Z = -0.65;
