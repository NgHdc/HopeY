import * as THREE from '../../../vendor/three/three.module.js';
import { createCelMaterial, PALETTE_INK } from './ink.js';

export function terrainHeight(x, z) {
  const west = Math.max(0, Math.min(1, (-x - 1) / 5));
  const north = Math.max(0, Math.min(1, (-z - 1) / 5));
  const edge = Math.max(Math.abs(x), Math.abs(z));
  return edge > 4.8 ? 0 : west * north * (0.3 + 0.35 * Math.sin(x * 0.8) ** 2);
}

export function buildTerrain() {
  const geometry = new THREE.PlaneGeometry(16, 16, 64, 64);
  geometry.rotateX(-Math.PI / 2);
  const pos = geometry.attributes.position;
  const colors = [];
  const grass = new THREE.Color(PALETTE_INK.terrain.grassMid);
  const hill = new THREE.Color(PALETTE_INK.terrain.hill);
  const sand = new THREE.Color(PALETTE_INK.terrain.sand);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), h = terrainHeight(x, z);
    pos.setY(i, h - 0.04);
    const c = grass.clone().lerp(hill, Math.min(1, h * 1.5));
    if (x > 3 && z < 3) c.lerp(sand, Math.min(0.4, (x - 3) * 0.08));
    colors.push(c.r, c.g, c.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, createCelMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  mesh.receiveShadow = true;
  mesh.name = 'terrain-surface';
  return mesh;
}
