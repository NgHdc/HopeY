// Bốn cạnh, mười bước mỗi cạnh; ô góc là 0, 10, 20, 30.
export const TILE_COUNT = 40;
export const BOARD_HALF = 5.5;
export const TILE_SIZE = 0.82;
export const LOT_SIZE = { w: 0.88, d: 0.9 };

export function tilePosition(index) {
  if (!Number.isInteger(index) || index < 0 || index >= TILE_COUNT) return null;
  const side = Math.floor(index / 10);
  const step = index % 10;
  const t = BOARD_HALF - step * 1.1;
  if (side === 0) return { x: t, y: 0.12, z: BOARD_HALF, side };
  if (side === 1) return { x: -BOARD_HALF, y: 0.12, z: t, side };
  if (side === 2) return { x: -t, y: 0.12, z: -BOARD_HALF, side };
  return { x: BOARD_HALF, y: 0.12, z: -t, side };
}

export function lotPosition(index) {
  const p = tilePosition(index);
  if (!p) return null;
  const offset = 1.14;
  if (p.side === 0) p.z += offset;
  else if (p.side === 1) p.x -= offset;
  else if (p.side === 2) p.z -= offset;
  else p.x += offset;
  // Các lô kề hai nhánh sông lùi dọc bờ để mặt lô không chìm vào nước.
  if (index === 5) p.x += 0.58;
  if (index === 6) p.x -= 0.38;
  if (index === 22) p.x += 0.38;
  p.y = 0.08;
  return p;
}

export const TILE_POSITIONS = Object.freeze(Array.from({ length: TILE_COUNT }, (_, i) => Object.freeze(tilePosition(i))));
export const LOT_POSITIONS = Object.freeze(Array.from({ length: TILE_COUNT }, (_, i) => Object.freeze(lotPosition(i))));
