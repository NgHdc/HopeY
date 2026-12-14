// Bảng màu A1 (Dải đất) và texture toon 3 bậc cho sa bàn three.js (A20).
import * as THREE from '../vendor/three/three.module.js';

export const PALETTE_VN = {
  ink: '#1B263B',
  bg: '#FFF6DC',
  sky: '#CBE8F6',
  accent: '#C93420',
  accent2: '#F5B71A',
  terrain: {
    grassLight: '#7CC058',
    grassMid: '#5CA044',
    grassDark: '#3E7A38',
    hill: '#4D8E42',
    mountain: '#5A756A',
    sand: '#ECD49A',
    bank: '#C8A86C',
    riverBed: '#235E7A',
    water: '#3394BA',
    waterDeep: '#247299',
    waterFoam: '#D8F4FA',
    road: '#DBC59A',
    roadEdge: '#A88A5B',
    stone: '#F2EBD9',
    stoneRim: '#BFB39B',
    lotBase: '#EFE3C2',
    lotOwned: '#FFE8B0',
    lotBorder: '#8D724A',
    bridgeWood: '#9A6338',
    bridgeStone: '#D5CBB8',
    trunk: '#6E472B',
    leaf1: '#3E8A42',
    leaf2: '#5BB04B',
    rock: '#848C94',
  },
  districts: {
    1: '#945228',
    2: '#1D73B2',
    3: '#B84C10',
    4: '#7F38AD',
    5: '#C72E3E',
    6: '#F0B016',
    7: '#157B52',
    8: '#22509E',
  },
  special: {
    home: '#C93420',
    jail: '#504664',
    card: '#B05206',
    tax: '#B83B64',
    station: '#344678',
    util: '#177D8C',
  },
};

/** Tạo gradientMap 3 bậc sắc độ (NearestFilter) cho MeshToonMaterial. */
export function createToonGradient() {
  // 3 bậc rõ: bóng (155), giữa (215), sáng (255) — giữ màu A1 tươi, không bị xỉn
  const data = new Uint8Array([
    155, 155, 155, 255,
    218, 218, 218, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

export function makeToonMaterial(color, gradientMap, extra = {}) {
  return new THREE.MeshToonMaterial({
    color,
    gradientMap,
    ...extra,
  });
}

export function tileColor(tile) {
  if (tile.type === 'prop') return PALETTE_VN.districts[tile.d] || PALETTE_VN.accent;
  if (tile.type === 'corner') return tile.key === 'jail' ? PALETTE_VN.special.jail : PALETTE_VN.special.home;
  return PALETTE_VN.special[tile.type] || PALETTE_VN.accent;
}
