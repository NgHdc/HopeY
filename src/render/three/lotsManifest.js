import * as THREE from '../../../vendor/three/three.module.js';
import { LOT_POSITIONS } from './layout.js';
import { loadCelGLB } from './glbLoader.js';
import { lotState, validLotManifest } from './lotStates.js';
import { seatColor } from './seatColors.js';

const DEFAULT_URL = new URL('../../../assets/3d/lots-vietnam.json', import.meta.url).href;

/** Optional A24 layer. A missing manifest or GLB resolves to false and leaves legacy lots visible. */
export function buildLotManifestLayer(manifestOption, mapTiles) {
  const group = new THREE.Group();
  group.name = 'a24-lots-layer';
  group.visible = false;
  const records = [];
  let models = null;
  let paletteTexture = null;
  let lastView = null;
  let disposed = false;
  const url = manifestOption === true ? DEFAULT_URL : String(manifestOption);
  const ready = fetch(url).then(async response => {
    if (!response.ok) return false;
    const manifest = await response.json();
    if (!validLotManifest(manifest)) return false;
    const base = new URL('../../../', import.meta.url);
    if (manifest.paletteTexture) {
      paletteTexture = await new THREE.TextureLoader().loadAsync(new URL(manifest.paletteTexture, base).href);
      paletteTexture.colorSpace = THREE.SRGBColorSpace;
      paletteTexture.flipY = false;
      paletteTexture.magFilter = THREE.NearestFilter;
      paletteTexture.minFilter = THREE.NearestFilter;
    }
    const loaded = await Promise.all(manifest.states.map(async state => {
      const assetUrl = new URL(state.file, base).href;
      const model = await loadCelGLB(assetUrl, { threshold: 0.12, shadowStrength: 0.55 });
      if (paletteTexture) for (const mesh of model.meshes) {
        mesh.material.map = paletteTexture;
        mesh.material.needsUpdate = true;
      }
      return [state.id, model];
    }));
    if (disposed) return false;
    models = new Map(loaded);
    for (let i = 0; i < LOT_POSITIONS.length; i++) {
      if (mapTiles[i]?.type !== 'prop') continue;
      const anchor = new THREE.Group();
      const p = LOT_POSITIONS[i];
      anchor.position.set(p.x, p.y, p.z);
      anchor.name = `a24-lot-${i}`;
      group.add(anchor);
      records.push({ index: i, anchor, state: null, ownerColor: null });
    }
    group.visible = true;
    if (lastView) update(lastView);
    return true;
  }).catch(() => false);

  function update(view) {
    lastView = view;
    if (!models || !view) return;
    for (const record of records) {
      const state = lotState(view, record.index);
      const seat = view.owner?.[record.index];
      const color = seat == null ? null : seatColor(view.players, seat);
      if (state === record.state && color === record.ownerColor) continue;
      record.anchor.traverse(node => { if (node.isMesh) node.material?.dispose(); });
      record.anchor.clear();
      const model = models.get(state)?.scene.clone(true);
      if (!model) continue;
      model.traverse(node => {
        if (!node.isMesh) return;
        node.material = node.material.clone();
        // A24 marks the cloth mesh explicitly; all other vertex colors stay untouched.
        if (color && (node.name === 'flag_cloth' || node.parent?.name === 'flag_cloth')) {
          node.material.vertexColors = false;
          node.material.map = null;
          node.material.color.set(color);
          node.material.needsUpdate = true;
        }
      });
      record.anchor.add(model);
      record.anchor.userData.lotState = state;
      record.state = state;
      record.ownerColor = color;
    }
  }

  function dispose() {
    disposed = true;
    for (const model of models?.values() || []) model.scene.traverse(node => {
      node.geometry?.dispose();
      node.material?.dispose();
    });
    group.traverse(node => node.material?.dispose());
    paletteTexture?.dispose();
  }

  return { group, ready, update, dispose };
}
