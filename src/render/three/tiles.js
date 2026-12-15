import * as THREE from '../../../vendor/three/three.module.js';
import { TILE_COUNT, TILE_POSITIONS, TILE_SIZE } from './layout.js';
import { createCelMaterial, inkTileColor, PALETTE_INK } from './ink.js';
import { makeInkTileTexture } from './terrainInk.js';

export function buildTiles(mapTiles = []) {
  let activeTiles = mapTiles;
  let narrowLabels = false;
  const group = new THREE.Group();
  // A square ring, leaving the middle open for terrain, river and landmarks.
  const ring = new THREE.Group();
  for (const [x, z, w, d] of [[0, 5.5, 12, 1.25], [0, -5.5, 12, 1.25], [-5.5, 0, 1.25, 12], [5.5, 0, 1.25, 12]]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, d), createCelMaterial({ color: PALETTE_INK.terrain.road }));
    strip.position.set(x, 0.035, z); strip.receiveShadow = true; ring.add(strip);
  }
  group.add(ring);
  const geom = new THREE.BoxGeometry(TILE_SIZE, 0.13, TILE_SIZE);
  const mat = createCelMaterial({ color: '#FFFFFF' });
  const tiles = new THREE.InstancedMesh(geom, mat, TILE_COUNT);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < TILE_COUNT; i++) {
    const p = TILE_POSITIONS[i];
    dummy.position.set(p.x, p.y, p.z); dummy.updateMatrix(); tiles.setMatrixAt(i, dummy.matrix);
    tiles.setColorAt(i, new THREE.Color(inkTileColor(activeTiles[i] || { type: 'card' })));
  }
  tiles.instanceMatrix.needsUpdate = true;
  tiles.receiveShadow = true; tiles.name = 'tile-stones'; group.add(tiles);
  const ownerRing = new THREE.InstancedMesh(new THREE.BoxGeometry(0.69, 0.025, 0.69), createCelMaterial({ color: '#FFFFFF' }), TILE_COUNT);
  for (let i = 0; i < TILE_COUNT; i++) {
    const p = TILE_POSITIONS[i]; dummy.position.set(p.x, p.y + 0.08, p.z); dummy.updateMatrix(); ownerRing.setMatrixAt(i, dummy.matrix);
    ownerRing.setColorAt(i, new THREE.Color(PALETTE_INK.terrain.stone));
  }
  ownerRing.instanceMatrix.needsUpdate = true; ownerRing.name = 'tile-owner'; group.add(ownerRing);
  // The lab paints each slab with makeInkTileTexture. Pack its forty unchanged
  // decals into one atlas so the full ring costs one draw call.
  let paintTile = () => {};
  const ownerColors = Array(TILE_COUNT).fill(null);
  if (globalThis.document) {
  const atlasCanvas = document.createElement('canvas');
  atlasCanvas.width = 1024; atlasCanvas.height = 640;
  const atlasCtx = atlasCanvas.getContext('2d');
  paintTile = function(i) {
    const tile = activeTiles[i]?.type === 'fog' ? activeTiles[i] : { ...activeTiles[i], index: i };
    const decal = makeInkTileTexture(tile, ownerColors[i], narrowLabels);
    atlasCtx.drawImage(decal.image, (i % 8) * 128, Math.floor(i / 8) * 128);
    decal.dispose();
    atlas.needsUpdate = true;
  };
  const atlas = new THREE.CanvasTexture(atlasCanvas);
  atlas.colorSpace = THREE.SRGBColorSpace;
  atlas.anisotropy = 4;
  for (let i = 0; i < TILE_COUNT; i++) paintTile(i);
  const positions = [], uvs = [], indices = [];
  for (let i = 0; i < TILE_COUNT; i++) {
    const p = TILE_POSITIONS[i], half = TILE_SIZE / 2 - 0.035;
    const y = p.y + 0.12;
    const u0 = (i % 8) / 8, u1 = u0 + 1 / 8;
    const v1 = 1 - Math.floor(i / 8) / 5, v0 = v1 - 1 / 5;
    const n = positions.length / 3;
    positions.push(p.x - half,y,p.z - half, p.x + half,y,p.z - half,
      p.x + half,y,p.z + half, p.x - half,y,p.z + half);
    uvs.push(u0,v1,u1,v1,u1,v0,u0,v0);
    indices.push(n,n+2,n+1,n,n+3,n+2);
  }
  const decalGeometry = new THREE.BufferGeometry();
  decalGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  decalGeometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  decalGeometry.setIndex(indices);
  const decals = new THREE.Mesh(decalGeometry, new THREE.MeshBasicMaterial({ map: atlas, side: THREE.DoubleSide }));
  decals.name = 'tile-ink-decals'; group.add(decals);
  }
  // Nét mực chạy quanh mép trên từng phiến, cao hơn tấm chủ để không bị che.
  const edge = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial({ color: PALETTE_INK.ink }), TILE_COUNT * 4);
  for (let i = 0; i < TILE_COUNT; i++) {
    const p = TILE_POSITIONS[i];
    const inset = TILE_SIZE * 0.5 - 0.025;
    for (let side = 0; side < 4; side++) {
      const alongX = side < 2;
      dummy.position.set(p.x + (alongX ? 0 : (side === 2 ? -inset : inset)),
        p.y + 0.13, p.z + (alongX ? (side === 0 ? -inset : inset) : 0));
      dummy.scale.set(alongX ? TILE_SIZE - 0.035 : 0.055, 0.012,
        alongX ? 0.055 : TILE_SIZE - 0.035);
      dummy.updateMatrix(); edge.setMatrixAt(i * 4 + side, dummy.matrix);
    }
  }
  edge.instanceMatrix.needsUpdate = true;
  edge.name = 'tile-ink-outline';
  group.add(edge);
  // Two concentric flat strokes and a corner diamond keep selection legible without relying on hue.
  function squareRing(outer, inner) {
    const shape = new THREE.Shape();
    shape.moveTo(-outer, -outer); shape.lineTo(outer, -outer);
    shape.lineTo(outer, outer); shape.lineTo(-outer, outer); shape.closePath();
    const hole = new THREE.Path();
    hole.moveTo(-inner, -inner); hole.lineTo(-inner, inner);
    hole.lineTo(inner, inner); hole.lineTo(inner, -inner); hole.closePath();
    shape.holes.push(hole);
    const geometry = new THREE.ShapeGeometry(shape);
    geometry.rotateX(-Math.PI / 2);
    return geometry;
  }
  const pickLayers = [
    ['pick-ring-ink', squareRing(0.49, 0.43), PALETTE_INK.ink, 0, 0.285],
    ['pick-ring-paper', squareRing(0.47, 0.445), PALETTE_INK.accent2, 0, 0.291],
    ['pick-marker-ink', new THREE.ConeGeometry(0.13, 0.22, 4), PALETTE_INK.ink, -0.43, 0.46],
    ['pick-marker-paper', new THREE.ConeGeometry(0.09, 0.17, 4), PALETTE_INK.accent2, -0.43, 0.49],
  ].map(([name, geometry, color, offset, y]) => {
    const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshBasicMaterial({ color }), TILE_COUNT);
    mesh.name = name; mesh.count = 0; mesh.userData.pickOffset = offset; mesh.userData.pickY = y;
    if (name.includes('marker')) geometry.rotateY(Math.PI / 4);
    group.add(mesh);
    return mesh;
  });
  function setPickable(indices) {
    if (indices !== null && !Array.isArray(indices)) throw new TypeError('setPickable expects indices or null');
    const unique = indices === null ? [] : [...new Set(indices)];
    if (unique.some(i => !Number.isInteger(i) || i < 0 || i >= TILE_COUNT))
      throw new RangeError('setPickable tile index out of range');
    for (const mesh of pickLayers) {
      mesh.count = unique.length;
      unique.forEach((i, n) => {
        const p = TILE_POSITIONS[i];
        dummy.position.set(p.x + mesh.userData.pickOffset, p.y + mesh.userData.pickY, p.z - 0.43 * Number(mesh.name.includes('marker')));
        dummy.scale.set(1, 1, 1); dummy.rotation.set(0, 0, 0); dummy.updateMatrix();
        mesh.setMatrixAt(n, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.boundingSphere = null; // count changes after the first render; refresh frustum culling.
    }
  }
  return { group, pickTargets: [tiles], setMapTiles(nextTiles) {
    activeTiles = nextTiles;
    for (let i = 0; i < TILE_COUNT; i++) {
      tiles.setColorAt(i, new THREE.Color(inkTileColor(activeTiles[i] || { type: 'card' })));
      paintTile(i);
    }
    tiles.instanceColor.needsUpdate = true;
  }, setNarrowLabels(value) {
    if (narrowLabels === Boolean(value)) return;
    narrowLabels = Boolean(value);
    for (let i = 0; i < TILE_COUNT; i++) paintTile(i);
  }, setOwner(i, color) {
    if (i >= 0 && i < TILE_COUNT) {
      ownerRing.setColorAt(i, new THREE.Color(color || PALETTE_INK.terrain.stone)); ownerRing.instanceColor.needsUpdate = true;
      if (ownerColors[i] !== color) { ownerColors[i] = color; paintTile(i); }
    }
  }, setPickable, setHighlight(i) {
    for (let n = 0; n < TILE_COUNT; n++) tiles.setColorAt(n, new THREE.Color(n === i ? PALETTE_INK.accent2 : inkTileColor(activeTiles[n] || { type: 'card' })));
    tiles.instanceColor.needsUpdate = true;
  } };
}
