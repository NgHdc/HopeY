import * as THREE from '../../vendor/three/three.module.js';
import { MAPS } from '../core/maps/index.js';
import { TILE_COUNT, TILE_POSITIONS, LOT_POSITIONS } from './three/layout.js';
import { tileScreen as projectTile, pickTile } from './three/projection.js';
import { PALETTE_INK, createInkPipeline } from './three/ink.js';
import { buildTerrain } from './three/terrain.js';
import { buildTiles } from './three/tiles.js';
import { buildLots } from './three/lots.js';
import { buildLotManifestLayer } from './three/lotsManifest.js';
import { buildRiver } from './three/river.js';
import { buildLandmarks } from './three/landmarks.js';
import { buildVietnamManifestLayer } from './three/boardVietnamManifest.js';
import { buildInkSky } from './three/sky.js';
import { buildInkMountains } from './three/mountains.js';
import { buildInkTrees } from './three/trees.js';
import { buildInkStreetProps } from './three/props.js';
import { buildInkTerrain, buildInkRiverAndRoadBridge } from './three/terrainInk.js';
import { buildInkDragonBridge } from './three/dragonBridge.js';
import { buildInkCharacters } from './three/characters.js';
import { seatColor } from './three/seatColors.js';
import { buildInkHousesLayer } from './three/houses.js';
import { terrainHeight, BOARD_MIN_X, BOARD_MAX_X, BOARD_MIN_Z, BOARD_MAX_Z } from './three/scenicLayout.js';
import { boardFrame, CAMERA_PITCH, CAMERA_YAWS } from './three/framing.js';
import { countTileOverlaps, countPowerLineConflicts } from './three/footprints.js';
import { sceneTiles, hiddenPositions } from './three/xomla.js';
import { buildFog } from './three/fog.js';
import { createClassicBoard3D } from './three/classic/board.js';

export function detectWebGL() {
  try {
    const canvas = globalThis.document?.createElement('canvas');
    const gl = canvas?.getContext('webgl2') || canvas?.getContext('webgl');
    return Boolean(gl);
  } catch { return false; }
}

const PITCH = CAMERA_PITCH;
const ANGLES = CAMERA_YAWS;

export function createBoard3D(canvas, options = {}) {
  if (!canvas) throw new TypeError('createBoard3D cần canvas');
  const map = MAPS[options.map] || MAPS.vietnam;
  if (map.id === 'classic') return createClassicBoard3D(canvas, options, map);
  const crowdedRoster = Array.isArray(options.roster) && options.roster.length > 4;
  const renderer = options.rendererFactory
    ? options.rendererFactory(canvas)
    : new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = options.shadows !== false && !crowdedRoster;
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
  const manifestLayer = scenicEnabled && map.id === 'vietnam' && options.landmarks !== false
    ? buildVietnamManifestLayer() : null;
  const landmarks = options.landmarks === false || manifestLayer
    ? { group: new THREE.Group(), ready: Promise.resolve(), getStats: () => ({ loaded: 0, items: [] }) }
    : buildLandmarks();
  scene.add(terrain, tiles.group, lots.group, landmarks.group);
  if (manifestLayer) scene.add(manifestLayer.group);
  if (!scenicEnabled) scene.add(river);
  const sky = scenicEnabled ? buildInkSky() : null;
  const mountains = scenicEnabled ? buildInkMountains() : null;
  const trees = scenicEnabled ? buildInkTrees() : null;
  const props = scenicEnabled ? buildInkStreetProps() : null;
  const scenicRiver = scenicEnabled ? buildInkRiverAndRoadBridge() : null;
  const dragon = scenicEnabled ? buildInkDragonBridge() : null;
  if (manifestLayer && dragon) manifestLayer.ready.then(manifest => {
    if (disposed) return;
    const bridge = manifest.landmarks?.find(item => item.id === 'dn-cau-rong');
    if (!bridge?.pos) return;
    dragon.group.position.set(...bridge.pos);
    dragon.group.rotation.y = bridge.rotY || 0;
  }).catch(() => { /* board.ready reports manifest failures. */ });
  const scenicHouses = scenicEnabled ? buildInkHousesLayer() : null;
  const a24Lots = scenicEnabled && map.id === 'vietnam' && options.lotManifest !== false
    ? buildLotManifestLayer(options.lotManifest ?? true, map.tiles) : null;
  let a24Ready = false;
  // The official ring already draws special tiles; retain the low-poly houses without duplicating those props.
  if (scenicHouses) for (const i of [0, 2, 4, 5, 7, 10]) scenicHouses.group.children[i].visible = false;
  const characters = scenicEnabled && options.characters !== false ? buildInkCharacters(options.roster) : null;
  if (scenicEnabled) {
    // Nhà hộp sơ khai chồng lên nhà vẽ mực và tạo khối trắng lạc ở góc bàn.
    lots.group.children[1].visible = false;
    scene.add(sky.mesh, mountains, trees.group, props.group, scenicRiver.group, dragon.group);
  }
  if (scenicHouses) scene.add(scenicHouses.group);
  if (a24Lots) {
    scene.add(a24Lots.group);
    a24Lots.ready.then(loaded => { if (!disposed) { a24Ready = loaded; scenicHouses?.setA24Active(loaded); } });
  }
  if (characters) scene.add(characters.group, characters.rings, characters.badges);
  const tokens = characters?.group.children || [];
  let width = 1, height = 1, frustum = 17, yaw = ANGLES[0], zoom = 1, quality = options.quality === 'low' ? 'low' : 'high';
  characters?.setYaw(yaw);
  let target = { x: 0, y: 0.55, z: 0 }, desired = null, focusIndex = null, disposed = false, raf = 0;
  let lastStats = { fps: 0, calls: 0, triangles: 0 };
  let frameCount = 0, fpsStart = 0;
  const tokenTimers = new Set();
  let fog = null;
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
    renderer.shadowMap.enabled = options.shadows !== false && !crowdedRoster && w / h >= 0.75 && quality === 'high';
    sun.castShadow = renderer.shadowMap.enabled;
    tiles.setNarrowLabels(w / h < 0.75);
    const dpr = quality === 'low' ? 0.75 : Math.min(globalThis.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); ink.resize(w, h);
    desired = boardFrame(focusIndex, width, height, yaw);
    if (force && options.headless) { target = desired.target; frustum = desired.frustum; }
    else if (width === w && height === h && !raf) { target = desired.target; frustum = desired.frustum; }
    cameraBounds();
  }
  function cameraBounds() {
    const aspect = width / height;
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
    const shuffled = Array.isArray(view.layout);
    const activeTiles = sceneTiles(view, map);
    const hidden = hiddenPositions(view);
    const hiddenSet = new Set(hidden);
    const safeView = shuffled ? { ...view,
      owner: Array.from({ length: TILE_COUNT }, (_, i) => hiddenSet.has(i) ? null : view.owner?.[i]),
      houses: Array.from({ length: TILE_COUNT }, (_, i) => hiddenSet.has(i) ? 0 : view.houses?.[i]),
    } : view;
    tiles.setMapTiles(activeTiles);
    lots.setMapTiles(activeTiles);
    lots.update(safeView);
    scenicHouses?.setMapTiles(activeTiles, shuffled);
    scenicHouses?.applyHouses(safeView.houses);
    scenicHouses?.applyOwners(safeView.owner, view.players || []);
    if (a24Lots) {
      a24Lots.group.visible = a24Ready && !shuffled;
      scenicHouses?.setA24Active(a24Ready && !shuffled);
      if (!shuffled) a24Lots.update(safeView);
    }
    // These central models and corner props encode the original board positions.
    if (manifestLayer) manifestLayer.group.visible = !shuffled;
    if (dragon) dragon.group.visible = !shuffled;
    landmarks.group.visible = !shuffled;
    if (!shuffled) manifestLayer?.updateOwners(view);
    if (shuffled && !fog) { fog = buildFog(); scene.add(fog.group); }
    fog?.update(hidden);
    for (let i = 0; i < TILE_COUNT; i++) {
      const seat = safeView.owner?.[i];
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
  function emote(seat, name) { characters?.emote(seat, name); }
  function focus(i) {
    focusIndex = Number.isInteger(i) && i >= 0 && i < TILE_COUNT ? i : null;
    desired = boardFrame(focusIndex, width, height, yaw);
    if (options.headless) { target = desired.target; frustum = desired.frustum; cameraBounds(); updateCamera(); }
  }
  function setPickable(indices) { tiles.setPickable(indices); }
  function setQuality(value) {
    quality = value === 'low' ? 'low' : 'high';
    renderer.shadowMap.enabled = quality === 'high' && options.shadows !== false && !crowdedRoster && width / height >= 0.75;
    sun.castShadow = renderer.shadowMap.enabled;
    ink.setQuality(quality, width, height);
    renderer.setPixelRatio(quality === 'low' ? 0.75 : Math.min(globalThis.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height, false);
  }
  function fx(_name, _i) { /* Effects join in Đợt 2. */ }
  function rotateCamera(step = 1) {
    const index = (ANGLES.findIndex(a => Math.abs(a - yaw) < 0.001) + step + 4) % 4;
    yaw = ANGLES[index]; desired = boardFrame(focusIndex, width, height, yaw);
    characters?.setYaw(yaw);
    if (options.headless) { target = desired.target; frustum = desired.frustum; cameraBounds(); updateCamera(); }
    return index;
  }
  function frame(now) {
    if (disposed) return;
    raf = globalThis.requestAnimationFrame(frame);
    resize();
    const dt = Math.min(0.05, Math.max(0.001, (now - (frame.prev || now)) / 1000));
    frame.prev = now;
    if (desired) {
      const k = 1 - Math.exp(-dt * 6);
      target = { x: target.x + (desired.target.x - target.x) * k,
        y: target.y + (desired.target.y - target.y) * k,
        z: target.z + (desired.target.z - target.z) * k };
      frustum += (desired.frustum - frustum) * k;
      cameraBounds(); updateCamera();
    }
    sky?.tick(dt, yaw);
    scenicRiver?.tick(dt);
    scenicHouses?.tick(dt);
    fog?.tick(dt);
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
    const frame = boardFrame(focusIndex, width, height, yaw);
    const scale = height / frame.frustum;
    let overviewOutside = 0;
    for (const tile of TILE_POSITIONS) for (const dx of [-0.5, 0, 0.5]) for (const dz of [-0.5, 0, 0.5]) {
      const x = tile.x + dx - frame.target.x, y = tile.y - frame.target.y, z = tile.z + dz - frame.target.z;
      const sx = width / 2 + (Math.cos(yaw) * x - Math.sin(yaw) * z) * scale;
      const sy = height / 2 - (-Math.sin(yaw) * Math.sin(PITCH) * x + Math.cos(PITCH) * y
        - Math.cos(yaw) * Math.sin(PITCH) * z) * scale;
      if (sx < 12 || sx > width - 12 || sy < 12 || sy > height - 12) overviewOutside++;
    }
    let terrainOutside = 0;
    for (const root of [terrain, scenicRiver?.group]) root?.traverse(o => {
      if (!o.isMesh) return;
      o.geometry.computeBoundingBox();
      const box = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
      if (box.min.x < BOARD_MIN_X - 0.001 || box.max.x > BOARD_MAX_X + 0.001
        || box.min.z < BOARD_MIN_Z - 0.001 || box.max.z > BOARD_MAX_Z + 0.001)
        terrainOutside++;
    });
    camera.updateMatrixWorld();
    const viewFrustum = new THREE.Frustum().setFromProjectionMatrix(
      new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const instanceMatrix = new THREE.Matrix4();
    const worldMatrix = new THREE.Matrix4();
    function instancesInView(mesh) {
      if (!mesh?.visible) return 0;
      mesh.geometry.computeBoundingBox();
      let count = 0;
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, instanceMatrix);
        worldMatrix.multiplyMatrices(mesh.matrixWorld, instanceMatrix);
        if (viewFrustum.intersectsBox(mesh.geometry.boundingBox.clone().applyMatrix4(worldMatrix))) count++;
      }
      return count;
    }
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
    const bankStones = scenicRiver?.group?.getObjectByName('ink-river-banks');
    const layerCountsInView = {
      trees: instancesInView(trees?.group?.getObjectByName('ink-tree-trunks')),
      rocks: instancesInView(trees?.group?.getObjectByName('ink-river-rocks')),
      bushes: instancesInView(trees?.group?.getObjectByName('ink-bushes')),
      props: visibleInCamera(props?.group?.children[0]) ? props.group.userData.layerCounts.props : 0,
      grassTufts: instancesInView(props?.group?.getObjectByName('ink-lot-grass-tufts')),
      mountains: mountains?.userData.segmentBounds?.filter(box => viewFrustum.intersectsBox(box)).length || 0,
      clouds: visibleInCamera(sky?.mesh) ? 4 : 0,
      riverRipples: visibleInCamera(scenicRiver?.group?.getObjectByName('ink-river-surface')) ? 1 : 0,
      riverBankStones: instancesInView(bankStones),
      tileInkOutlines: tiles.group.children.filter(child => visibleInCamera(child)).length,
    };
    const groundAnchors = [...(mountains?.userData.groundAnchors || []),
      ...(props?.group.userData.groundAnchors || [])];
    let floatingObjects = groundAnchors.filter(p => Math.abs(p.bottom - (p.supportHeight ?? terrainHeight(p.x, p.z))) > 0.02).length;
    const floatingDetails = [];
    for (const [mesh, support] of [
      [trees?.group?.getObjectByName('ink-tree-trunks'), null],
      [trees?.group?.getObjectByName('ink-river-rocks'), null],
      [trees?.group?.getObjectByName('ink-bushes'), null],
      [bankStones, null],
      [props?.group?.getObjectByName('ink-lot-grass-tufts'), 0.06],
    ]) {
      if (!mesh) continue;
      mesh.geometry.computeBoundingBox();
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, instanceMatrix);
        worldMatrix.multiplyMatrices(mesh.matrixWorld, instanceMatrix);
        const box = mesh.geometry.boundingBox.clone().applyMatrix4(worldMatrix);
        const x = (box.min.x + box.max.x) / 2, z = (box.min.z + box.max.z) / 2;
        const gap = box.min.y - (support ?? terrainHeight(x, z));
        if (Math.abs(gap) > 0.02) { floatingObjects++; floatingDetails.push({ name: mesh.name, index: i, gap: +gap.toFixed(3) }); }
      }
    }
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
        // Vertex-colored GLBs use white only as a multiplier; it is not a visible paint color.
        if (o.material?.color && !(o.material.vertexColors && o.material.color.getHex() === 0xffffff))
          colors.add(`#${o.material.color.getHexString().toUpperCase()}`);
      });
      objects.push({ id: tokens[i].name, kind: 'character', tris, colors: [...colors].map(hex => ({ hex, sourceHex: null })) });
    }
    for (const item of landmarks.getStats().items) objects.push({ id: item.id, kind: 'landmark', tris: item.triangles,
      colors: item.colors.map(c => ({ hex: c.hex, sourceHex: c.sourceHex ?? null })) });
    if (manifestLayer) objects.push(...manifestLayer.getReportObjects());
    if (dragon) { let dragonTris = 0; dragon.group.traverse(o => { if (o.isMesh) dragonTris += (o.geometry?.index?.count || o.geometry?.attributes?.position?.count || 0) / 3; });
      objects.push({ id: 'dn-cau-rong', kind: 'landmark', tris: dragonTris, colors: [] }); }
    const footprints = [
      ...(trees?.group.userData.footprints || []),
      ...(props?.group.userData.groundAnchors || []).map(p => [p.x, p.z, 0.06]),
      ...(mountains?.userData.segmentBounds || []).map(box => [
        (box.min.x + box.max.x) / 2, (box.min.z + box.max.z) / 2,
        Math.max(box.max.x - box.min.x, box.max.z - box.min.z) / 2]),
      ...(manifestLayer?.getFootprints?.() || []),
    ];
    const tileOverlaps = countTileOverlaps(footprints);
    const powerLineConflicts = countPowerLineConflicts(
      [...(props?.group.userData.powerLines?.poles || []), ...(manifestLayer?.getPowerLines?.().poles || [])],
      [...(props?.group.userData.powerLines?.wires || []), ...(manifestLayer?.getPowerLines?.().wires || [])],
      [...LOT_POSITIONS.map(p => [p.x, p.z, 0.43]), ...(manifestLayer?.getFootprints?.() || [])],
      manifestLayer?.getWaterways?.() || []);
    return { drawCalls: lastStats.calls || renderer.info.render.calls, boardTiles: TILE_COUNT,
      a24Loaded: a24Ready,
      overviewOutside, terrainOutside, layers, layerCounts,
      layerCountsInView, floatingObjects, floatingDetails, tileOverlaps, powerLineConflicts, shadingSteps, objects };
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    if (globalThis.window?.__styleReport === getStyleReport) delete globalThis.window.__styleReport;
    if (raf) globalThis.cancelAnimationFrame?.(raf);
    for (const timer of tokenTimers) globalThis.clearTimeout(timer);
    sky?.dispose(); trees?.dispose(); props?.dispose(); scenicRiver?.dispose(); dragon?.dispose(); scenicHouses?.dispose(); characters?.dispose(); fog?.dispose(); a24Lots?.dispose();
    scene.traverse(o => {
      if (o.userData?.sharedAsset) return;
      o.geometry?.dispose();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose());
    });
    ink.dispose(); renderer.dispose();
  }
  if (globalThis.window) globalThis.window.__styleReport = getStyleReport;
  return { map: map.id, tiles: map.tiles, ready: Promise.all([landmarks.ready, manifestLayer?.ready, characters?.ready, a24Lots?.ready]), update, tileScreen, pick,
    moveToken, emote, focus, setPickable, setQuality, fx, dispose, rotateCamera,
    setThickness: ink.setThickness, setWobble: ink.setWobble,
    getStats: () => lastStats, getStyleReport };
}
