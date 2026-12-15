// Vành ô và đường xe chạy chiếm cùng một dải; cảnh vật phải đứng ngoài dải này.
export function overlapsTileRoad(x, z, radius = 0) {
  const ax = Math.abs(x), az = Math.abs(z);
  const bandMin = 4.94, bandMax = 6.06;
  const crosses = v => v + radius > bandMin && v - radius < bandMax;
  return (crosses(ax) && az - radius < bandMax) || (crosses(az) && ax - radius < bandMax);
}

export function countTileOverlaps(footprints) {
  return footprints.filter(([x, z, radius]) => overlapsTileRoad(x, z, radius)).length;
}
import { riverCenterX, riverHalfWidth } from './scenicLayout.js';


// Check the plan view of every wire, including its sag, against the road, water and buildings.
export function countPowerLineConflicts(poles = [], wires = [], buildings = [], waterways = []) {
  const conflicts = { polesInRiver: 0, wiresAcrossTiles: 0, wiresAcrossRiver: 0, wiresAcrossBuildings: 0 };
  const inRiver = (x, z, radius = 0) => Math.abs(x - riverCenterX(z)) < riverHalfWidth(z) + radius ||
    waterways.some(({ points, halfWidth }) => points.slice(1).some(([bx, bz], i) => {
      const [ax, az] = points[i], dx = bx - ax, dz = bz - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
      return Math.hypot(x - ax - t * dx, z - az - t * dz) < halfWidth + radius;
    }));
  for (const p of poles) if (inRiver(p.x, p.z, p.radius || 0.05)) conflicts.polesInRiver++;
  for (const [a, b] of wires) {
    const length = Math.hypot(b.x - a.x, b.z - a.z);
    const steps = Math.max(1, Math.ceil(length / 0.04));
    let tile = false, river = false, building = false;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t;
      tile ||= overlapsTileRoad(x, z, 0.02);
      river ||= inRiver(x, z, 0.02);
      building ||= buildings.some(([bx, bz, radius]) => Math.hypot(x - bx, z - bz) < radius + 0.02);
    }
    conflicts.wiresAcrossTiles += Number(tile);
    conflicts.wiresAcrossRiver += Number(river);
    conflicts.wiresAcrossBuildings += Number(building);
  }
  return conflicts;
}
