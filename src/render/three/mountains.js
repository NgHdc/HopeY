// Dãy núi phía tây: các mặt tam giác tô hai tông, gộp trong một mesh.
import * as THREE from '../../../vendor/three/three.module.js';
import { createCelMaterial } from './ink.js';
import { terrainHeight } from './scenicLayout.js';

export function buildInkMountains() {
  const positions = [], colors = [];
  const lit = new THREE.Color('#789985');
  const shade = new THREE.Color('#527C72');
  const near = new THREE.Color('#91AB91');
  // A continuous west and back range inside the sixteen-unit terrain, behind the ring.
  const peaks = [
    [-6.98, 3.7, 0.18], [-6.98, 2.7, 1.30], [-6.98, 1.6, 1.82],
    [-6.98, 0.4, 1.22], [-6.98, -0.8, 2.08], [-6.98, -2.0, 1.68],
    [-6.98, -3.3, 2.26], [-6.98, -4.5, 1.70], [-6.98, -5.8, 2.04],
    [-7.70, -7.67, 1.28], [-6.5, -7.70, 1.72], [-5.2, -7.70, 2.20],
    [-3.8, -7.70, 1.64], [-2.4, -7.70, 2.07], [-1.0, -7.70, 1.44],
    [0.4, -7.70, 1.08], [1.8, -7.70, 0.16],
  ];
  const segmentBounds = [];
  const groundAnchors = [];
  function face(points, color) {
    for (const p of points) { positions.push(...p); colors.push(color.r, color.g, color.b); }
  }
  for (let i = 0; i < peaks.length - 1; i++) {
    const [x0, z0, h0] = peaks[i], [x1, z1, h1] = peaks[i + 1];
    const midX = x0 * 0.46 + x1 * 0.54 + (i < 9 ? 0.78 + Math.sin(i * 1.7) * 0.12 : 0);
    const midZ = z0 * 0.46 + z1 * 0.54 + (i >= 9 ? 0.78 + Math.cos(i * 1.5) * 0.12 : 0);
    const midH = Math.max(h0, h1) * 0.55 + 0.16;
    const y0 = terrainHeight(x0, z0), y1 = terrainHeight(x1, z1), ym = terrainHeight(midX, midZ);
    const a = [x0, y0, z0], b = [x1, y1, z1];
    const c = [x0, y0 + h0, z0], d = [x1, y1 + h1, z1], m = [midX, ym + midH, midZ];
    groundAnchors.push({ x: x0, z: z0, bottom: y0 });
    segmentBounds.push(new THREE.Box3().setFromPoints([new THREE.Vector3(...a), new THREE.Vector3(...b),
      new THREE.Vector3(...c), new THREE.Vector3(...d), new THREE.Vector3(...m)]));
    face([a, c, m], i % 3 === 0 ? shade : lit);
    face([a, m, b], near);
    face([m, c, d], i % 2 === 0 ? lit : shade);
    face([m, d, b], lit);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, createCelMaterial({ vertexColors: true, side: THREE.DoubleSide, threshold: 0.24 }));
  mesh.name = 'ink-mountains';
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData.layerCounts = { mountains: peaks.length - 1 };
  mesh.userData.segmentBounds = segmentBounds;
  mesh.userData.groundAnchors = groundAnchors;
  return mesh;
}
