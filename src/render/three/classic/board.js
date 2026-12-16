import * as THREE from '../../../../vendor/three/three.module.js';
import { createInkPipeline, setInkShadowColor } from '../ink.js';
import { boardFrame, CAMERA_PITCH, CAMERA_YAWS } from '../framing.js';
import { tileScreen as projectTile, pickTile } from '../projection.js';
import { sceneTiles, hiddenPositions } from '../xomla.js';
import { buildFog } from '../fog.js';
import { seatColor } from '../seatColors.js';
import { createClassicLayout } from './classicLayout.js';
import { buildClassicSky } from './classicSky.js';
import { buildClassicTerrain } from './classicTerrain.js';
import { buildClassicHills } from './classicHills.js';
import { buildClassicRoadAndTiles } from './classicRoadTiles.js';
import { buildClassicLotPads } from './classicLots.js';
import { buildClassicHouses } from './classicHouses.js';
import { buildClassicRiverAndBridge } from './classicRiver.js';
import { buildClassicStreetProps } from './classicProps.js';
import { buildClassicFoliage } from './classicFoliage.js';
import { buildClassicCharacters } from './classicCharacters.js';
import { classicSceneMetrics } from './classicMetrics.js';

const PALETTE_URL = new URL('../../../../assets/3d/palette-classic.json', import.meta.url);
const STYLE_URL = new URL('../../../../assets/3d/style-classic.json', import.meta.url);
const avatarUrl = id => new URL(`../../../../assets/avatars/lab/${id}-rigged.glb`, import.meta.url).href;

function triangleCount(root) {
  let count = 0;
  root?.traverse(o => {
    if (!o.isMesh || !o.geometry) return;
    count += (o.geometry.index?.count || o.geometry.attributes.position?.count || 0) / 3 * (o.isInstancedMesh ? o.count : 1);
  });
  return Math.round(count);
}

export function createClassicBoard3D(canvas, options, map) {
  const renderer = options.rendererFactory ? options.rendererFactory(canvas)
    : new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  // A23c's 60k triangle limit is measured after shadow and ink passes; extra rigs need the shadow pass disabled.
  const crowdedRoster = Array.isArray(options.roster) && options.roster.length > 2;
  renderer.shadowMap.enabled = options.shadows !== false && !crowdedRoster;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.info.autoReset = false;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-10, 10, 10, -10, 6, 42);
  const layout = createClassicLayout();
  let width = 1, height = 1, yawIndex = 0, focusIndex = null, quality = options.quality === 'low' ? 'low' : 'high';
  let disposed = false, raf = 0, fog = null, currentView = null, pickable = null;
  let palette, style, ink, sky, terrain, hills, roadTiles, lots, houses, river, props, foliage, chars, sun;
  let ownerMarks, houseMarks, pickMarks, lastTileSignature = '';
  let lastStats = { fps: 0, calls: 0, triangles: 0 }, frames = 0, fpsSince = 0;
  let camState = { width, height, yaw: CAMERA_YAWS[0], pitch: CAMERA_PITCH, zoom: 1,
    target: { x: 0, y: 0.45, z: 0.15 }, frustum: 20 };
  const reports = [];
  const timers = new Set();
  const addReport = (id, kind, root, colors, tris = null) => reports.push({ id, kind,
    tris: tris ?? triangleCount(root), colors: [...new Set(colors || [])].map(hex => ({ hex })) });

  function resize(force = false) {
    const rect = canvas.getBoundingClientRect?.() || {};
    const w = Math.max(1, Math.round(rect.width || canvas.clientWidth || 800));
    const h = Math.max(1, Math.round(rect.height || canvas.clientHeight || 600));
    if (!force && w === width && h === height) return;
    width = w; height = h;
    const narrow = width / height < 0.75;
    const dpr = quality === 'low' ? 0.75 : narrow
      ? Math.min(Math.max(globalThis.devicePixelRatio || 1, 1.5), 2)
      : Math.min(globalThis.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    ink?.setThickness(narrow ? 2.8 : 2.7);
    ink?.setWobble(narrow ? 0.25 : 0.75);
    ink?.resize(Math.round(width * (narrow && (globalThis.devicePixelRatio || 1) < 1.5 ? 1.5 : 1)),
      Math.round(height * (narrow && (globalThis.devicePixelRatio || 1) < 1.5 ? 1.5 : 1)));
    updateCamera();
  }

  function updateCamera() {
    const narrow = width / height < 0.75;
    const yaw = CAMERA_YAWS[yawIndex] - (narrow ? Math.PI * 0.08 : 0);
    const pitch = narrow ? Math.PI * 64 / 180 : CAMERA_PITCH;
    const frame = boardFrame(focusIndex, width, height, yaw, pitch);
    const frustum = frame.frustum * (focusIndex == null ? (narrow ? 0.945 : 0.93) : 1);
    const target = focusIndex == null
      ? { x: frame.target.x, y: narrow ? 0.25 : 0.45, z: narrow ? 0.35 : 0.15 }
      : frame.target;
    const halfH = frustum / 2, halfW = halfH * width / height;
    camera.left = -halfW; camera.right = halfW; camera.top = halfH; camera.bottom = -halfH;
    const distance = 22, cp = Math.cos(pitch);
    camera.position.set(target.x + Math.sin(yaw) * cp * distance,
      target.y + Math.sin(pitch) * distance, target.z + Math.cos(yaw) * cp * distance);
    camera.lookAt(target.x, target.y, target.z);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
    camState = { width, height, yaw, pitch, zoom: 1, target, frustum };
  }

  function update(view) {
    if (!view) return;
    currentView = view;
    const hidden = hiddenPositions(view);
    const activeTiles = sceneTiles(view, map);
    const signature = activeTiles.map((tile, i) => `${view.layout?.[i] ?? i}:${tile.type}:${tile.name || ''}`).join('|');
    if (roadTiles && signature !== lastTileSignature) {
      if (lastTileSignature) {
        scene.remove(roadTiles.group, lots.group);
        for (const group of [roadTiles.group, lots.group]) group.traverse(o => {
          o.geometry?.dispose(); o.material?.dispose();
        });
        roadTiles = buildClassicRoadAndTiles(palette, layout, activeTiles);
        lots = buildClassicLotPads(palette, layout, activeTiles);
        scene.add(roadTiles.group, lots.group);
      }
      lastTileSignature = signature;
    }
    if (houses) houses.group.visible = !Array.isArray(view.layout);
    if (hidden.length && !fog) { fog = buildFog(); scene.add(fog.group); }
    fog?.update(hidden);
    if (ownerMarks && houseMarks) {
      const transform = new THREE.Object3D();
      let owners = 0, levels = 0;
      const hiddenSet = new Set(hidden);
      for (let i = 0; i < 40; i++) {
        if (hiddenSet.has(i)) continue;
        const p = layout.LOT_POSITIONS[i];
        const seat = view.owner?.[i];
        if (seat != null) {
          transform.position.set(p.x, lots.padH + 0.025, p.z);
          transform.rotation.set(0, layout.lotYaw(p.side), 0);
          transform.scale.set(0.38, 0.025, 0.07); transform.updateMatrix();
          ownerMarks.setMatrixAt(owners, transform.matrix);
          ownerMarks.setColorAt(owners++, new THREE.Color(seatColor(view.players, seat)));
        }
        const level = Math.max(0, Math.min(5, Number(view.houses?.[i]) || 0));
        if (level && activeTiles[i]?.type === 'prop') {
          transform.position.set(p.x, lots.padH + 0.07 + level * 0.035, p.z);
          transform.rotation.set(0, layout.lotYaw(p.side), 0);
          transform.scale.set(0.17, 0.10 + level * 0.07, 0.16); transform.updateMatrix();
          houseMarks.setMatrixAt(levels, transform.matrix);
          houseMarks.setColorAt(levels++, new THREE.Color(level === 5 ? palette.inkStyle.architecture.gold : palette.inkStyle.architecture.roofRed));
        }
      }
      ownerMarks.count = owners; houseMarks.count = levels;
      ownerMarks.instanceMatrix.needsUpdate = houseMarks.instanceMatrix.needsUpdate = true;
      if (ownerMarks.instanceColor) ownerMarks.instanceColor.needsUpdate = true;
      if (houseMarks.instanceColor) houseMarks.instanceColor.needsUpdate = true;
    }
    if (!chars) return;
    const entries = chars.reportEntries;
    const seatsAt = new Map();
    for (let seat = 0; seat < roster.length; seat++) {
      const pos = view.players?.[seat]?.pos;
      if (!Number.isInteger(pos)) continue;
      if (!seatsAt.has(pos)) seatsAt.set(pos, []);
      seatsAt.get(pos).push(seat);
    }
    for (let seat = 0; seat < entries.length; seat++) {
      const root = entries.find(e => e.id === `player-${seat}-${roster[seat].id}`)?.obj;
      if (!root) continue;
      const player = view.players?.[seat];
      root.visible = Boolean(player);
      if (!player) continue;
      const pos = Number.isInteger(player.pos) ? player.pos : 0;
      const p = layout.TILE_POSITIONS[pos] || layout.TILE_POSITIONS[0];
      const sharing = seatsAt.get(pos) || [seat];
      const slot = sharing.indexOf(seat);
      const offsets = sharing.length <= 1 ? [[0, 0]]
        : sharing.length === 2 ? [[-0.24, 0], [0.24, 0]]
          : sharing.length <= 4 ? [[-0.24, -0.24], [0.24, -0.24], [-0.24, 0.24], [0.24, 0.24]]
            : [[-0.29, -0.22], [0, -0.22], [0.29, -0.22], [-0.29, 0.22], [0, 0.22], [0.29, 0.22]];
      const [dx, dz] = offsets[Math.max(0, slot)];
      root.scale.setScalar(sharing.length > 4 ? 0.62 : 1);
      root.position.set(p.x + dx, p.y + 0.012, p.z + dz);
      const ring = root.children[0];
      const color = seatColor(view.players, seat);
      // The builder owns the ring geometry; the seat tint comes from live game state.
      ring?.traverse(o => { if (o.isMesh && o.material?.color && o.material.color.getHexString().toUpperCase() === palette.seatColors[seat % 4].slice(1)) o.material.color.set(color); });
    }
  }

  const roster = (options.roster?.length ? options.roster : ['chu-do', 'be-den-long'].map(id => ({ id })))
    .slice(0, 6).map((entry, seat) => ({ id: entry.id, reportId: `player-${seat}-${entry.id}`,
      seat, tile: seat, glb: entry.glb || avatarUrl(entry.id) }));

  const ready = Promise.all([
    options.classicPalette ? Promise.resolve(options.classicPalette) : fetch(PALETTE_URL).then(r => r.json()),
    options.classicStyle ? Promise.resolve(options.classicStyle) : fetch(STYLE_URL).then(r => r.json()),
  ]).then(async ([paletteData, styleData]) => {
    if (disposed) return;
    palette = paletteData; style = styleData;
    const P = palette.inkStyle;
    setInkShadowColor(P.shadow);
    renderer.setClearColor(P.sky.mid);
    ink = createInkPipeline(renderer, { strokeWidth: 2.7, jitter: 0.75, shadowColor: P.shadow });
    sky = buildClassicSky(palette); scene.add(sky.mesh);
    sun = new THREE.DirectionalLight(P.light, 1.12);
    sun.position.set(-10.5, 13, 8.8); sun.castShadow = renderer.shadowMap.enabled;
    sun.shadow.mapSize.set(1024, 1024); sun.shadow.camera.near = 2; sun.shadow.camera.far = 42;
    sun.shadow.camera.left = sun.shadow.camera.bottom = -11.5;
    sun.shadow.camera.right = sun.shadow.camera.top = 11.5;
    sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03;
    scene.add(sun, new THREE.AmbientLight(P.light, 0.24));
    terrain = buildClassicTerrain(palette, layout); scene.add(terrain.group);
    hills = buildClassicHills(palette, layout); scene.add(hills.group);
    roadTiles = buildClassicRoadAndTiles(palette, layout, map.tiles); scene.add(roadTiles.group);
    lastTileSignature = map.tiles.map((tile, i) => `${i}:${tile.type}:${tile.name || ''}`).join('|');
    lots = buildClassicLotPads(palette, layout, map.tiles); scene.add(lots.group);
    houses = buildClassicHouses(palette, layout, map.tiles, lots.padH); scene.add(houses.group);
    river = buildClassicRiverAndBridge(palette, layout); scene.add(river.group);
    props = buildClassicStreetProps(palette, layout); scene.add(props.group);
    foliage = buildClassicFoliage(palette, layout); scene.add(foliage.group);
    const markMaterial = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
    ownerMarks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), markMaterial, 40);
    houseMarks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), markMaterial.clone(), 40);
    ownerMarks.count = houseMarks.count = 0;
    scene.add(ownerMarks, houseMarks);
    const ring = new THREE.RingGeometry(0.4, 0.45, 20).rotateX(-Math.PI / 2);
    pickMarks = new THREE.InstancedMesh(ring, new THREE.MeshBasicMaterial({ color: P.ink, side: THREE.DoubleSide }), 40);
    pickMarks.count = 0; scene.add(pickMarks);
    if (pickable) api.setPickable(pickable);
    chars = options.characters === false ? null : buildClassicCharacters(palette, layout, { roster });
    if (chars) scene.add(chars.group);
    addReport('classic-terrain', 'terrain', terrain.group, terrain.reportColors);
    addReport('classic-hills', 'terrain', hills.group, hills.reportColors);
    addReport('classic-road-tiles', 'terrain', roadTiles.group, roadTiles.reportColors);
    addReport('classic-lots', 'terrain', lots.group, lots.reportColors);
    for (const e of houses.reportEntries) addReport(e.id, e.kind, e.obj, e.colors, e.tris);
    addReport('classic-river-bridge', 'prop', river.bridgeMesh, river.reportColors);
    addReport('classic-street-props', 'prop', props.group, props.reportColors);
    addReport('classic-foliage', 'prop', foliage.group, foliage.reportColors);
    resize(true);
    await chars?.ready;
    if (disposed) return;
    for (const e of chars?.reportEntries || []) addReport(e.id, e.kind, e.obj, e.colors);
    update(currentView);
  });

  function frame(now) {
    if (disposed) return;
    raf = globalThis.requestAnimationFrame(frame);
    resize();
    if (!ink) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - (frame.prev || now)) / 1000));
    frame.prev = now;
    sky.tick(dt, yawIndex * 0.5); river.tick(dt); chars?.tick(dt); fog?.tick(dt);
    renderer.info.reset();
    ink.render(scene, camera, [sky.mesh, ...(terrain.skipInkMeshes || []), ...props.skipInkMeshes, ...river.skipInkMeshes]);
    frames++;
    if (now - fpsSince > 500) {
      lastStats = { fps: Math.round(frames * 1000 / (now - fpsSince)),
        calls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
      options.onStats?.(lastStats); frames = 0; fpsSince = now;
    }
  }
  resize(true);
  if (!options.headless && globalThis.requestAnimationFrame) raf = globalThis.requestAnimationFrame(frame);

  function bounds() {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const x of [layout.BOARD_MIN_X, layout.BOARD_MAX_X])
      for (const z of [layout.BOARD_MIN_Z, layout.BOARD_MAX_Z])
        for (const y of [-0.4, 0.35]) {
          const p = new THREE.Vector3(x, y, z).project(camera);
          const sx = (p.x * 0.5 + 0.5) * width, sy = (0.5 - p.y * 0.5) * height;
          minX = Math.min(minX, sx); maxX = Math.max(maxX, sx);
          minY = Math.min(minY, sy); maxY = Math.max(maxY, sy);
        }
    return { marginLeftPx: minX, marginRightPx: width - maxX, marginTopPx: minY,
      marginBottomPx: height - maxY, boardWidthShare: (maxX - minX) / width };
  }

  function getStyleReport() {
    if (!roadTiles) return { boardTiles: map.tiles.length, layers: [], objects: [] };
    const counts = { trees: foliage.treeCount, rocks: foliage.rockCount, bushes: foliage.bushCount,
      props: props.count, mountains: hills.count, clouds: sky.cloudCount, riverRipples: river.rippleCount,
      riverBankStones: river.bankStoneCount, tileInkOutlines: roadTiles.tileCount };
    const metrics = classicSceneMetrics({ layout, camera, terrain, river, foliage, hills, props, roadTiles, sky });
    let overviewOutside = 0;
    for (const tile of layout.TILE_POSITIONS) for (const dx of [-0.45, 0, 0.45])
      for (const dz of [-0.45, 0, 0.45]) {
        const p = new THREE.Vector3(tile.x + dx, tile.y, tile.z + dz).project(camera);
        const sx = (p.x * 0.5 + 0.5) * width, sy = (0.5 - p.y * 0.5) * height;
        if (sx < 8 || sx > width - 8 || sy < 8 || sy > height - 8) overviewOutside++;
      }
    return { boardTiles: roadTiles.tileCount, tileOrder: map.tiles.map(t => t.name),
      drawCalls: lastStats.calls || renderer.info.render.calls,
      triangles: lastStats.triangles || renderer.info.render.triangles,
      ...metrics, overviewOutside,
      layers: ['terrain', 'sky', 'clouds', 'mountains', 'trees', 'rocks', 'props', 'river', 'river-ripples', 'river-banks'],
      layerCounts: counts,
      shadingSteps: [{ material: 'ink-cel-2band', steps: 2 }], objects: reports,
      ...bounds(), styleLimits: { maxTriangles: style.maxTriangles, maxDrawCalls: style.maxDrawCalls } };
  }

  function renderOnce() {
    if (!ink) return;
    renderer.info.reset();
    ink.render(scene, camera, [sky.mesh, ...(terrain.skipInkMeshes || []), ...props.skipInkMeshes, ...river.skipInkMeshes]);
    lastStats = { fps: lastStats.fps, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    if (globalThis.window?.__styleReport === getStyleReport) delete globalThis.window.__styleReport;
    if (raf) globalThis.cancelAnimationFrame?.(raf);
    for (const timer of timers) globalThis.clearTimeout(timer);
    sky?.dispose(); fog?.dispose();
    scene.traverse(o => { o.geometry?.dispose(); if (o.material)
      (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose()); });
    ink?.dispose(); renderer.dispose();
  }
  const api = { map: map.id, tiles: map.tiles, ready, update,
    tileScreen: i => projectTile(i, camState),
    pick: (x, y) => { const i = pickTile(x, y, camState); return pickable && !pickable.has(i) ? -1 : i; },
    moveToken(seat, path, onDone) {
      const root = chars?.reportEntries.find(e => e.id === `player-${seat}-${roster[seat]?.id}`)?.obj;
      const steps = Array.isArray(path) ? path.filter(i => Number.isInteger(i) && i >= 0 && i < 40) : [];
      if (!root || !steps.length) { onDone?.(); return; }
      let n = 0;
      const next = () => { if (disposed || n >= steps.length) { onDone?.(); return; }
        const p = layout.TILE_POSITIONS[steps[n++]]; root.position.set(p.x, p.y + 0.17, p.z);
        const timer = globalThis.setTimeout(() => { timers.delete(timer); root.position.y = p.y + 0.012; next(); }, 160);
        timers.add(timer); };
      next();
    },
    emote() {}, focus(i) { focusIndex = Number.isInteger(i) && i >= 0 && i < 40 ? i : null; updateCamera(); },
    setPickable(indices) {
      pickable = indices == null ? null : new Set(indices);
      if (!pickMarks) return;
      const transform = new THREE.Object3D(); let count = 0;
      for (const i of pickable || []) {
        const p = layout.TILE_POSITIONS[i]; if (!p) continue;
        transform.position.set(p.x, p.y + 0.02, p.z); transform.updateMatrix();
        pickMarks.setMatrixAt(count++, transform.matrix);
      }
      pickMarks.count = count; pickMarks.instanceMatrix.needsUpdate = true;
    },
    setQuality(value) {
      quality = value === 'low' ? 'low' : 'high';
      renderer.shadowMap.enabled = quality === 'high' && options.shadows !== false && !crowdedRoster;
      if (sun) sun.castShadow = renderer.shadowMap.enabled;
      resize(true);
    },
    fx() {}, dispose, rotateCamera(step = 1) { yawIndex = (yawIndex + step + 4) % 4; updateCamera(); return yawIndex; },
    setThickness: value => ink?.setThickness(value), setWobble: value => ink?.setWobble(value),
    getStats: () => lastStats, getStyleReport, renderOnce };
  if (globalThis.window) globalThis.window.__styleReport = getStyleReport;
  return api;
}
