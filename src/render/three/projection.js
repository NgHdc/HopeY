import { TILE_POSITIONS, TILE_SIZE } from './layout.js';

// Cùng phép chiếu trực giao với camera trong board3d.js; không cần WebGL.
export function tileScreen(index, view) {
  const p = TILE_POSITIONS[index];
  if (!p || !view || view.width <= 0 || view.height <= 0) return { x: -9999, y: -9999 };
  const { width, height, yaw = Math.PI * 0.14, pitch = Math.PI * 44 / 180,
    zoom = 1, target = { x: 0, y: 0, z: 0 }, frustum = 17 } = view;
  const dx = p.x - target.x, dy = p.y - target.y, dz = p.z - target.z;
  const right = Math.cos(yaw) * dx - Math.sin(yaw) * dz;
  const up = -Math.sin(yaw) * Math.sin(pitch) * dx + Math.cos(pitch) * dy
    - Math.cos(yaw) * Math.sin(pitch) * dz;
  const scale = height * zoom / frustum;
  return { x: width / 2 + right * scale, y: height / 2 - up * scale };
}

export function pickTile(x, y, view) {
  if (!Number.isFinite(x) || !Number.isFinite(y) || !view) return -1;
  const scale = view.height * (view.zoom || 1) / (view.frustum || 17);
  let best = -1, distance = (TILE_SIZE * scale * 0.72) ** 2;
  for (let i = 0; i < TILE_POSITIONS.length; i++) {
    const p = tileScreen(i, view);
    const d = (x - p.x) ** 2 + (y - p.y) ** 2;
    if (d < distance) { distance = d; best = i; }
  }
  return best;
}
