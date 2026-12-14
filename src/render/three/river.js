import * as THREE from '../../../vendor/three/three.module.js';
import { createCelMaterial, PALETTE_INK } from './ink.js';

export function riverCenterX(z) { return -0.5 + 0.65 * Math.sin(z * 0.53); }

export function buildRiver() {
  const group = new THREE.Group();
  const verts = [], indices = [];
  for (let i = 0; i <= 48; i++) {
    const z = -4.8 + i * 0.2;
    const x = riverCenterX(z);
    const width = 0.45 + 0.35 * Math.exp(-(z * z) / 16);
    verts.push(x - width, 0.015, z, x + width, 0.015, z);
    if (i < 48) { const a = i * 2; indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3)); geom.setIndex(indices); geom.computeVertexNormals();
  const water = new THREE.Mesh(geom, createCelMaterial({ color: PALETTE_INK.terrain.water, side: THREE.DoubleSide }));
  water.name = 'river'; group.add(water);
  // Two small bridges where the river crosses the road ring.
  for (const z of [-5.5, 5.5]) {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.15, 0.86), createCelMaterial({ color: PALETTE_INK.arch.bridgeDeck }));
    deck.position.set(riverCenterX(z), 0.17, z); deck.castShadow = true; group.add(deck);
  }
  return group;
}
