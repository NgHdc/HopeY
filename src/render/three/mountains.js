// Dãy núi phía tây: các mặt tam giác tô hai tông, gộp trong một mesh.
import * as THREE from '../../../vendor/three/three.module.js';
import { createCelMaterial } from './ink.js';

export function buildInkMountains() {
  const positions = [], colors = [];
  const lit = new THREE.Color('#8A9D98');
  const shade = new THREE.Color('#718886');
  const near = new THREE.Color('#809789');
  const peaks = [
    [-7.55, -7.24, 0.12], [-6.87, -7.20, 0.63], [-6.42, -7.42, 0.49],
    [-5.61, -7.31, 1.23], [-5.11, -7.48, 0.74], [-4.16, -7.26, 0.94],
    [-3.20, -7.28, 0.16],
  ];
  function face(points, color) {
    for (const p of points) { positions.push(...p); colors.push(color.r, color.g, color.b); }
  }
  for (let i = 0; i < peaks.length - 1; i++) {
    const [x0, z0, h0] = peaks[i], [x1, z1, h1] = peaks[i + 1];
    const midX = x0 * 0.46 + x1 * 0.54;
    const midZ = Math.min(z0, z1) - 0.38;
    const midH = Math.max(h0, h1) * 0.55 + 0.16;
    const a = [x0, 0.02, z0], b = [x1, 0.02, z1];
    const c = [x0, h0, z0], d = [x1, h1, z1], m = [midX, midH, midZ];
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
  return mesh;
}
