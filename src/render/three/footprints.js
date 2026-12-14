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
