import * as THREE from '../../../../vendor/three/three.module.js';
import { countTileOverlaps } from '../footprints.js';

const matrix = new THREE.Matrix4();
const world = new THREE.Matrix4();

function eachInstance(mesh, visit) {
  if (!mesh?.isInstancedMesh) return;
  mesh.updateWorldMatrix(true, false);
  mesh.geometry.computeBoundingBox();
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, matrix);
    world.multiplyMatrices(mesh.matrixWorld, matrix);
    visit(mesh.geometry.boundingBox.clone().applyMatrix4(world), i);
  }
}

export function countClassicFloating(foliage, layout, props, hills) {
  const details = [];
  for (const name of ['classic-tree-trunks', 'classic-rocks', 'classic-bushes']) {
    eachInstance(foliage?.group.getObjectByName(name), (box, index) => {
      const x = (box.min.x + box.max.x) / 2;
      const z = (box.min.z + box.max.z) / 2;
      const gap = box.min.y - layout.terrainHeight(x, z);
      if (Math.abs(gap) > 0.025) details.push({ name, index, gap: +gap.toFixed(3) });
    });
  }
  for (const [name, layer, spots] of [
    ['classic-lamp', props, (props?.lampSpecs || []).map(p => [p.x, p.z])],
    ['classic-bench', props, (props?.benches || []).map(p => [p[0], p[1]])],
    ['classic-hill', hills, (hills?.specs || []).map(p => [p.x, p.z])],
  ]) {
    if (!layer) continue;
    layer.group.updateWorldMatrix(true, false);
    const lift = layer.group.getWorldPosition(new THREE.Vector3()).y;
    if (Math.abs(lift) > 0.025)
      spots.forEach((_, index) => details.push({ name, index, gap: +lift.toFixed(3) }));
  }
  return { count: details.length, details };
}

export function classicSceneMetrics({ layout, camera, terrain, river, foliage, hills, props, roadTiles, sky }) {
  camera.updateMatrixWorld(true);
  const frustum = new THREE.Frustum().setFromProjectionMatrix(
    new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  const instanceCount = mesh => {
    let count = 0;
    eachInstance(mesh, box => { if (frustum.intersectsBox(box)) count++; });
    return count;
  };
  const visible = root => {
    if (!root?.visible) return false;
    let hit = false;
    root.updateWorldMatrix(true, true);
    root.traverse(o => { if (!hit && o.isMesh && o.visible && frustum.intersectsObject(o)) hit = true; });
    return hit;
  };
  let terrainOutside = 0;
  for (const root of [terrain?.group, river?.group]) root?.traverse(o => {
    if (!o.isMesh || o.name === 'classic-board-page-shadow') return;
    o.geometry.computeBoundingBox();
    const box = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
    if (box.min.x < layout.BOARD_MIN_X - 0.001 || box.max.x > layout.BOARD_MAX_X + 0.001 ||
      box.min.z < layout.BOARD_MIN_Z - 0.001 || box.max.z > layout.BOARD_MAX_Z + 0.001) terrainOutside++;
  });
  const footprints = [];
  for (const name of ['classic-tree-trunks', 'classic-rocks', 'classic-bushes'])
    eachInstance(foliage?.group.getObjectByName(name), box => footprints.push([
      (box.min.x + box.max.x) / 2, (box.min.z + box.max.z) / 2,
      Math.max(box.max.x - box.min.x, box.max.z - box.min.z) / 2]));
  for (const lamp of props?.lampSpecs || []) footprints.push([lamp.x, lamp.z, 0.05]);
  for (const [x, z] of props?.benches || []) footprints.push([x, z, 0.20]);
  for (const hill of hills?.specs || []) footprints.push([hill.x, hill.z, Math.max(hill.rx, hill.rz)]);
  const bankStones = river?.group.getObjectByName('classic-river-bank-stones');
  const ripples = river?.group.getObjectByName('classic-river-surface');
  const counts = {
    trees: instanceCount(foliage?.group.getObjectByName('classic-tree-trunks')),
    rocks: instanceCount(foliage?.group.getObjectByName('classic-rocks')),
    bushes: instanceCount(foliage?.group.getObjectByName('classic-bushes')),
    props: [...(props?.lampSpecs || []).map(p => [p.x, p.z]), ...(props?.benches || [])]
      .filter(([x, z]) => frustum.containsPoint(new THREE.Vector3(x, layout.terrainHeight(x, z), z))).length,
    mountains: (hills?.specs || []).filter(p => frustum.containsPoint(new THREE.Vector3(p.x, layout.terrainHeight(p.x, p.z), p.z))).length,
    clouds: sky?.mesh.visible ? sky.cloudCount : 0,
    riverRipples: visible(ripples) ? river.rippleCount : 0,
    riverBankStones: instanceCount(bankStones),
    tileInkOutlines: layout.TILE_POSITIONS.filter(p => frustum.containsPoint(new THREE.Vector3(p.x, p.y, p.z))).length,
  };
  const floating = countClassicFloating(foliage, layout, props, hills);
  return { floatingObjects: floating.count,
    floatingDetails: floating.details,
    tileOverlaps: countTileOverlaps(footprints), terrainOutside,
    powerLineConflicts: null, layerCountsInView: counts };
}
