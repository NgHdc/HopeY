import { TILE_POSITIONS, LOT_POSITIONS } from './layout.js';
import { BOARD_MIN_X, BOARD_MAX_X, BOARD_MIN_Z, BOARD_MAX_Z } from './scenicLayout.js';

export const CAMERA_PITCH = Math.PI * 44 / 180;
export const CAMERA_YAWS = [0.14, 0.64, 1.14, 1.64].map(n => n * Math.PI);

// Orthographic bounds in camera coordinates; independent of Three and WebGL.
export function boardFrame(index, width, height, yaw = CAMERA_YAWS[0], pitch = CAMERA_PITCH) {
  const aspect = Math.max(0.1, width / height);
  const focused = Number.isInteger(index) && index >= 0 && index < 40;
  // A portrait canvas is the board overview; focusing one tile must not crop the other sides.
  if (focused && aspect < 0.75) return boardFrame(null, width, height, yaw, pitch);
  let points;
  if (focused) {
    const side = Math.floor(index / 10);
    const first = side * 10;
    const radius = aspect < 0.75 ? 2 : 5;
    const from = Math.max(first, index - radius);
    const to = Math.min(first + 10, index + radius);
    points = [];
    for (let i = from; i <= to; i++) {
      const p = TILE_POSITIONS[i % 40], lot = LOT_POSITIONS[i % 40];
      for (const q of [p, lot]) for (const y of [-0.3, 2.5])
        points.push({ x: q.x, y, z: q.z });
    }
    // Give the visible edge a little terrain and prop context.
    const minX = Math.min(...points.map(p => p.x)) - 0.65;
    const maxX = Math.max(...points.map(p => p.x)) + 0.65;
    const minZ = Math.min(...points.map(p => p.z)) - 0.65;
    const maxZ = Math.max(...points.map(p => p.z)) + 0.65;
    points = [];
    for (const x of [minX, maxX]) for (const z of [minZ, maxZ])
      for (const y of [-0.3, 2.5]) points.push({ x, y, z });
  } else {
    points = [];
    for (const x of [BOARD_MIN_X, BOARD_MAX_X]) for (const z of [BOARD_MIN_Z, BOARD_MAX_Z])
      for (const y of [-0.6, 2.6]) points.push({ x, y, z });
  }
  const target = {
    x: (Math.min(...points.map(p => p.x)) + Math.max(...points.map(p => p.x))) / 2,
    y: focused ? 1.1 : 0.55,
    z: (Math.min(...points.map(p => p.z)) + Math.max(...points.map(p => p.z))) / 2,
  };
  if (focused) {
    const tile = TILE_POSITIONS[index];
    const side = Math.floor(index / 10);
    target.x = tile.x + (side === 1 ? 1.9 : side === 3 ? -1.9 : 0);
    target.z = tile.z + (side === 0 ? -1.9 : side === 2 ? 1.9 : 0);
    target.y = 0.25;
  }
  let extentR = 0, extentU = 0;
  for (const p of points) {
    const dx = p.x - target.x, dy = p.y - target.y, dz = p.z - target.z;
    extentR = Math.max(extentR, Math.abs(Math.cos(yaw) * dx - Math.sin(yaw) * dz));
    extentU = Math.max(extentU, Math.abs(-Math.sin(yaw) * Math.sin(pitch) * dx
      + Math.cos(pitch) * dy - Math.cos(yaw) * Math.sin(pitch) * dz));
  }
  // The lab camera uses a 10.6-unit vertical span at desktop size.
  const focusSpan = aspect < 0.75 ? Math.max(10.6, 5.0 / aspect) : 10.6;
  return { target, frustum: focused ? focusSpan : 2 * Math.max(extentU, extentR / aspect) * 1.12, focused };
}
