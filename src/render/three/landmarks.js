import * as THREE from '../../../vendor/three/three.module.js';
import { loadStackPaperAsset } from './stackMesh.js';

// S5 models, placed within the road ring. Keep the original source assets and palette mapping.
const PLACES = [
  ['hy-lang-nom', 4.18, 0.52, 1.52, -0.25],
  ['hy-pho-hien-chua-chuong', 2.38, 0.42, 1.48, 0.18],
  ['th-cau-ham-rong', -0.3, 1.18, 2.18, Math.PI / 2 - 0.14],
  ['th-sam-son-hon-trong-mai', -1.4, 0.36, 1.36, 0.35],
  ['th-thanh-nha-ho', -3.95, -1.45, 1.62, 0.25],
];

export function buildLandmarks() {
  const group = new THREE.Group(); group.name = 'landmarks';
  const items = [];
  const ready = Promise.all(PLACES.map(async ([id, x, z, width, rotation]) => {
    const asset = await loadStackPaperAsset(id, { targetWidth: width, maxTriangles: 1500 });
    const mesh = asset.mesh;
    mesh.userData.sharedAsset = true;
    mesh.position.set(x, 0.07, z); mesh.rotation.y = rotation;
    group.add(mesh);
    items.push({ id, triangles: asset.triangles, colors: asset.colors || [] });
  }));
  return { group, ready, getStats: () => ({ loaded: items.length, items }) };
}
