import * as THREE from '../../vendor/three/three.module.js';
import { MAPS, mapOf } from '../core/maps/index.js';
import { TILE_COUNT, TILE_POSITIONS } from './three/layout.js';
import { tileScreen as projectTile, pickTile } from './three/projection.js';
import { PALETTE_INK, createInkPipeline } from './three/ink.js';
import { buildTerrain } from './three/terrain.js';
import { buildTiles } from './three/tiles.js';
import { buildLots } from './three/lots.js';
import { buildRiver } from './three/river.js';
import { buildLandmarks } from './three/landmarks.js';
import { buildInkSky } from './three/sky.js';
import { buildInkMountains } from './three/mountains.js';
import { buildInkTrees } from './three/trees.js';
import { buildInkStreetProps } from './three/props.js';
import { buildInkTerrain, buildInkRiverAndRoadBridge } from './three/terrainInk.js';
import { buildInkDragonBridge } from './three/dragonBridge.js';
import { buildInkCharacters } from './three/characters.js';
import { seatColor } from './three/seatColors.js';
import { buildInkHousesLayer } from './three/houses.js';
import { BOARD_MIN_X, BOARD_MAX_X, BOARD_MIN_Z, BOARD_MAX_Z } from './three/scenicLayout.js';

export function detectWebGL() {
  try {
    const canvas = globalThis.document?.createElement('canvas');
    const gl = canvas?.getContext('webgl2') || canvas?.getContext('webgl');
    return Boolean(gl);
  } catch { return false; }
}

const PITCH = Math.PI * 44 / 180;
const ANGLES = [0.14, 0.64, 1.14, 1.64].map(n => n * Math.PI);

export function createBoard3D(canvas, options = {}) {
  if (!canvas) throw new TypeError('createBoard3D cần canvas');
  const map = MAPS[options.map] || MAPS.vietnam;
  const renderer = options.rendererFactory
    ? options.rendererFactory(canvas)
    : new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = options.shadows !== false;
  renderer.shadowMap.type = THREE.BasicShadowMap;
  renderer.info.autoReset = false;
  renderer.setClearColor(PALETTE_INK.sky.mid);
  const ink = createInkPipeline(renderer, {
    strokeWidth: options.strokeWidth ?? 2,
    jitter: options.jitter ?? 1,
    shadowColor: options.shadowColor ?? PALETTE_INK.shadow,
  });
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE_INK.sky.mid);
  const camera = new THREE.OrthographicCamera(-8.5, 8.5, 8.5, -8.5, 0.5, 65);
  const sun = new THREE.DirectionalLight(PALETTE_INK.light, 1.0);
  sun.position.set(-7.8, 14, 8.2);
  sun.castShadow = renderer.shadowMap.enabled;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = sun.shadow.camera.bottom = -9.5;
  sun.shadow.camera.right = sun.shadow.camera.top = 9.5;
  sun.shadow.bias = -0.0007;
  sun.shadow.normalBias = 0.025;
  scene.add(sun);
  const scenicEnabled = Boolean(globalThis.document && options.scenery !== false);
  const terrain = scenicEnabled ? buildInkTerrain() : buildTerrain();
  const tiles = buildTiles(map.tiles);
  const lots = buildLots(map.tiles);
  const river = buildRiver();
  const landmarks = options.landmarks === false ? { group: new THREE.Group(), ready: Promise.resolve(), getStats: () => ({ loaded: 0, items: [] }) } : buildLandmarks();
  scene.add(terrain, tiles.group, lots.group, landmarks.group);
  if (!scenicEnabled) scene.add(river);
  const sky = scenicEnabled ? buildInkSky() : null;
  const mountains = scenicEnabled ? buildInkMountains() : null;
  const trees = scenicEnabled ? buildInkTrees() : null;
  const props = scenicEnabled ? buildInkStreetProps() : null;
  const scenicRiver = scenicEnabled ? buildInkRiverAndRoadBridge() : null;
  const dragon = scenicEnabled ? buildInkDragonBridge() : null;
  const scenicHouses = scenicEnabled ? buildInkHousesLayer() : null;
  // The official ring already draws special tiles; retain the low-poly houses without duplicating those props.
  if (scenicHouses) for (const i of [0, 2, 4, 5, 7, 10]) scenicHouses.group.children[i].visible = false;
  const characters = scenicEnabled && options.characters !== false ? buildInkCharacters() : null;
  if (scenicEnabled) {
    // Nhà hộp sơ khai chồng lên nhà vẽ mực và tạo khối trắng lạc ở góc bàn.
    lots.group.children[1].visible = false;
    scene.add(sky.mesh, mountains, trees.group, props.group, scenicRiver.group, dragon.group);
  }
  if (scenicHouses) scene.add(scenicHouses.group);
  if (characters) scene.add(characters.group);
  const tokens = characters?.group.children.slice(0, 4) || [];
  let width = 1, height = 1, frustum = 17, yaw = ANGLES[0], zoom = 1, quality = options.quality === 'low' ? 'low' : 'high';
  let target = { x: 0, y: 0.55, z: 0 }, disposed = false, raf = 0;
  let lastStats = { fps: 0, calls: 0, triangles: 0 };
  let frameCount = 0, fpsStart = 0;
  const tokenTimers = new Set();
  const viewProjection = () => ({ width, height, yaw, pitch: PITCH, zoom, target, frustum });

  function updateCamera() {
    const distance = 20, cp = Math.cos(PITCH);
    camera.position.set(target.x + Math.sin(yaw) * cp * distance,
      target.y + Math.sin(PITCH) * distance,
      target.z + Math.cos(yaw) * cp * distance);
    camera.lookAt(target.x, target.y, target.z);
    camera.zoom = zoom;
    camera.updateProjectionMatrix();
  }
  function resize(force = false) {
    const rect = canvas.getBoundingClientRect?.() || {};
    const w = Math.max(1, Math.round(rect.width || canvas.clientWidth || 800));
    const h = Math.max(1, Math.round(rect.height || canvas.clientHeight || 600));
    if (!force && w === width && h === height) return;
    width = w; height = h;
    const dpr = quality === 'low' ? 0.75 : Math.min(globalThis.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); ink.resize(w, h);
    const aspect = w / h;
    // Fit the whole 40-tile ring, terrain edge and tallest landmark in both orientations.
    const rightX = Math.cos(yaw), rightZ = -Math.sin(yaw);
    const upX = -Math.sin(yaw) * Math.sin(PITCH), upY = Math.cos(PITCH);
    const upZ = -Math.cos(yaw) * Math.sin(PITCH);
    let minR = Infinity, maxR = -Infinity, minU = Infinity, maxU = -Infinity;
    for (const x of [BOARD_MIN_X, BOARD_MAX_X]) for (const z of [BOARD_MIN_Z, BOARD_MAX_Z]) for (const y of [-0.6, 2.6]) {
      const r = rightX * (x - target.x) + rightZ * (z - target.z);
      const u = upX * (x - target.x) + upY * (y - target.y) + upZ * (z - target.z);
      minR = Math.min(minR, r); maxR = Math.max(maxR, r);
      minU = Math.min(minU, u); maxU = Math.max(maxU, u);
    }
    frustum = Math.max(2 * Math.max(Math.abs(minU), Math.abs(maxU)),
      2 * Math.max(Math.abs(minR), Math.abs(maxR)) / aspect) * 1.12;
    camera.left = -frustum * aspect / 2; camera.right = frustum * aspect / 2;
    camera.top = frustum / 2; camera.bottom = -frustum / 2;
    camera.updateProjectionMatrix();
  }
  resize(); updateCamera(); ink.setQuality(quality, width, height);

  function positionToken(seat, index, hop = 0) {
    const p = TILE_POSITIONS[index];
    if (!p || !tokens[seat]) return;
    tokens[seat].position.set(p.x, p.y + hop + 0.04, p.z);
    tokens[seat].visible = true;
  }
  function update(view) {
    if (!view) return;
    const viewMap = Array.isArray(view.layout) ? mapOf({ ...view, map: view.map || map.id }) : map;
    tiles.setMapTiles(viewMap.tiles);
    lots.setMapTiles(viewMap.tiles);
    lots.update(view);
    scenicHouses?.applyHouses(view.houses);
    scenicHouses?.applyOwners(view.owner, view.players || []);
    for (let i = 0; i < TILE_COUNT; i++) {
      const seat = view.owner?.[i];
      tiles.setOwner(i, seat == null ? null : seatColor(view.players, seat));
    }
    characters?.applyPlayers(view.players || []);
  }
  function tileScreen(i) { return projectTile(i, viewProjection()); }
  function pick(x, y) { return pickTile(x, y, viewProjection()); }
  function moveToken(seat, path, onDone) {
    const steps = Array.isArray(path) ? path.filter(i => Number.isInteger(i) && i >= 0 && i < TILE_COUNT) : [];
    if (!steps.length || !tokens[seat]) { onDone?.(); return; }
    if (characters) { characters.moveToken(seat, steps, onDone); return; }
    let n = 0;
    function next() {
      if (disposed) return;
      if (n >= steps.length) { onDone?.(); return; }
      const index = steps[n++]; positionToken(seat, index, 0.16);
      const timer = globalThis.setTimeout(() => {
        tokenTimers.delete(timer);
        if (disposed) return;
        positionToken(seat, index); next();
      }, 160);
      tokenTimers.add(timer);
    }
    next();
  }
  function focus(i) {
    const p = TILE_POSITIONS[i];
    target = p ? { x: p.x, y: 0, z: p.z } : { x: 0, y: 0.55, z: 0 };
    zoom = p ? 1.65 : 1; resize(true); updateCamera();
  }
  function setQuality(value) {
    quality = value === 'low' ? 'low' : 'high';
    renderer.shadowMap.enabled = quality === 'high'; sun.castShadow = renderer.shadowMap.enabled;
    ink.setQuality(quality, width, height);
    renderer.setPixelRatio(quality === 'low' ? 0.75 : Math.min(globalThis.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height, false);
  }
  function fx(_name, _i) { /* Effects join in Đợt 2. */ }
  function rotateCamera(step = 1) {
    const index = (ANGLES.findIndex(a => Math.abs(a - yaw) < 0.001) + step + 4) % 4;
    yaw = ANGLES[index]; resize(true); updateCamera(); return index;
  }
  function frame(now) {
    if (disposed) return;
    raf = globalThis.requestAnimationFrame(frame);
    resize();
    const dt = Math.min(0.05, Math.max(0.001, (now - (frame.prev || now)) / 1000));
    frame.prev = now;
    sky?.tick(dt, yaw);
    scenicRiver?.tick(dt);
    scenicHouses?.tick(dt);
    characters?.tick(dt);
    renderer.info.reset(); ink.render(scene, camera, sky ? [sky.mesh] : []);
    frameCount++;
    if (now - fpsStart > 500) {
      lastStats = { fps: Math.round(frameCount * 1000 / (now - fpsStart)),
        calls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
      options.onStats?.(lastStats); frameCount = 0; fpsStart = now;
    }
  }
  if (!options.headless && globalThis.requestAnimationFrame) raf = globalThis.requestAnimationFrame(frame);
  function getStyleReport() {
    camera.updateMatrixWorld();
    const viewFrustum = new THREE.Frustum().setFromProjectionMatrix(
      new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    function visibleInCamera(root) {
      if (!root || !root.visible) return false;
      let ancestor = root;
      while (ancestor && ancestor !== scene) { if (!ancestor.visible) return false; ancestor = ancestor.parent; }
      if (ancestor !== scene) return false;
      if (root === sky?.mesh) return true; // screen-space backdrop
      let visible = false;
      root.traverse(o => {
        if (!visible && o.isMesh && o.visible && viewFrustum.intersectsObject(o)) visible = true;
      });
      return visible;
    }
    const layers = [
      ['terrain', terrain], ['sky', sky?.mesh], ['clouds', sky?.mesh],
      ['mountains', mountains], ['trees', trees?.group],
      ['rocks', trees?.group?.getObjectByName('ink-river-rocks')],
      ['props', props?.group], ['river', scenicRiver?.group],
      ['river-ripples', scenicRiver?.group?.getObjectByName('ink-river-surface')],
      ['river-banks', scenicRiver?.group?.getObjectByName('ink-river-banks')],
    ].filter(([, root]) => visibleInCamera(root)).map(([name]) => name);
    const layerCounts = {
      trees: visibleInCamera(trees?.group) ? trees.group.userData.layerCounts?.trees ?? 0 : 0,
      rocks: visibleInCamera(trees?.group) ? trees.group.userData.layerCounts?.rocks ?? 0 : 0,
      bushes: visibleInCamera(trees?.group) ? trees.group.userData.layerCounts?.bushes ?? 0 : 0,
      props: visibleInCamera(props?.group) ? props.group.userData.layerCounts?.props ?? 0 : 0,
      grassTufts: visibleInCamera(props?.group) ? props.group.userData.layerCounts?.grassTufts ?? 0 : 0,
      mountains: visibleInCamera(mountains) ? mountains.userData.layerCounts?.mountains ?? 0 : 0,
      clouds: visibleInCamera(sky?.mesh) ? 4 : 0,
      riverRipples: visibleInCamera(scenicRiver?.group) ? 1 : 0,
      riverBankStones: visibleInCamera(scenicRiver?.group?.getObjectByName('ink-river-banks'))
        ? scenicRiver.group.getObjectByName('ink-river-banks').count : 0,
      tileInkOutlines: visibleInCamera(tiles.group) ? TILE_COUNT : 0,
    };
    const shadingSteps = [];
    const seenMaterials = new Set();
    scene.traverse(o => {
      if (!o.isMesh || !o.visible) return;
      for (const mat of (Array.isArray(o.material) ? o.material : [o.material])) {
        if (!mat || seenMaterials.has(mat)) continue;
        seenMaterials.add(mat);
        shadingSteps.push({ material: mat.type, steps: mat.userData?.shadingSteps ??
          (mat.isMeshBasicMaterial || mat.isShaderMaterial ? 1 : 3) });
      }
    });
    const objects = [];
    for (const [id, kind, root] of [['terrain', 'terrain', terrain], ['tiles', 'terrain', tiles.group],
      ['lots', 'terrain', lots.group], ['river', 'terrain', scenicRiver?.group || river],
      ['trees-scenery', 'prop', trees?.group], ['street-props', 'prop', props?.group]]) {
      if (!root) continue;
      let tris = 0; const colors = new Set();
      const color = new THREE.Color();
      const add = c => colors.add(`#${c.getHexString().toUpperCase()}`);
      root.traverse(o => {
        if (!o.isMesh || !o.geometry) return;
        tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1);
        if (o.isInstancedMesh && o.instanceColor) {
          for (let i = 0; i < o.count; i++) { o.getColorAt(i, color); add(color); }
        } else if (o.geometry.attributes.color) {
          const a = o.geometry.attributes.color;
          for (let i = 0; i < a.count; i += Math.max(1, Math.floor(a.count / 500))) {
            color.setRGB(a.getX(i), a.getY(i), a.getZ(i)); add(color);
          }
        } else if (o.material?.color && !(o.material.map && o.material.color.getHex() === 0xffffff)) add(o.material.color);
      });
      objects.push({ id, kind, tris, colors: [...colors].map(hex => ({ hex, sourceHex: null })) });
    }
    const houseMesh = lots.group.children[1];
    if (houseMesh.count) objects.push({ id: 'houses', kind: 'house', tris: 12 * houseMesh.count,
      colors: [{ hex: PALETTE_INK.arch.wallCream.toUpperCase(), sourceHex: null }] });
    for (let i = 0; i < tokens.length; i++) if (tokens[i].visible) {
      let tris = 0; const colors = new Set();
      tokens[i].traverse(o => { if (!o.isMesh || !o.geometry) return;
        tris += (o.geometry.index?.count || o.geometry.attributes.position.count) / 3;
        if (o.material?.color) colors.add(`#${o.material.color.getHexString().toUpperCase()}`);
      });
      objects.push({ id: tokens[i].name, kind: 'character', tris, colors: [...colors].map(hex => ({ hex, sourceHex: null })) });
    }
    for (const item of landmarks.getStats().items) objects.push({ id: item.id, kind: 'landmark', tris: item.triangles,
      colors: item.colors.map(c => ({ hex: c.hex, sourceHex: c.sourceHex ?? null })) });
    if (dragon) { let dragonTris = 0; dragon.group.traverse(o => { if (o.isMesh) dragonTris += (o.geometry?.index?.count || o.geometry?.attributes?.position?.count || 0) / 3; });
      objects.push({ id: 'dn-cau-rong', kind: 'landmark', tris: dragonTris, colors: [] }); }
    return { drawCalls: lastStats.calls || renderer.info.render.calls, layers, layerCounts, shadingSteps, objects };
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    if (globalThis.window?.__styleReport === getStyleReport) delete globalThis.window.__styleReport;
    if (raf) globalThis.cancelAnimationFrame?.(raf);
    for (const timer of tokenTimers) globalThis.clearTimeout(timer);
    sky?.dispose(); trees?.dispose(); props?.dispose(); scenicRiver?.dispose(); dragon?.dispose(); scenicHouses?.dispose(); characters?.dispose();
    scene.traverse(o => {
      if (o.userData?.sharedAsset) return;
      o.geometry?.dispose();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose());
    });
    ink.dispose(); renderer.dispose();
  }
  if (globalThis.window) globalThis.window.__styleReport = getStyleReport;
  return { map: map.id, tiles: map.tiles, ready: Promise.all([landmarks.ready, characters?.ready]), update, tileScreen, pick,
    moveToken, focus, setQuality, fx, dispose, rotateCamera,
    setThickness: ink.setThickness, setWobble: ink.setWobble,
    getStats: () => lastStats, getStyleReport };
}
