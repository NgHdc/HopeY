import * as THREE from '../../../vendor/three/three.module.js';
import { loadStackPaperAsset } from './stackMesh.js';

// S5 models, placed within the road ring. Keep the original source assets and palette mapping.
const PLACES = [
  ['hy-lang-nom', 3.5, -1.5, 1.35, 0],
  ['hy-pho-hien-chua-chuong', 2.6, 1.3, 1.4, 0.3],
  ['th-cau-ham-rong', -0.5, 1.2, 2.0, Math.PI / 2],
  ['th-sam-son-hon-trong-mai', -3.3, 1.2, 1.4, 0.3],
  ['th-thanh-nha-ho', -3.3, -2.4, 1.6, 0.2],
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
