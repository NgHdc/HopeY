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

export function detectWebGL() {
  try {
    const canvas = globalThis.document?.createElement('canvas');
    const gl = canvas?.getContext('webgl2') || canvas?.getContext('webgl');
    return Boolean(gl);
  } catch { return false; }
}

const PITCH = Math.PI * 44 / 180;
const ANGLES = [0.14, 0.64, 1.14, 1.64].map(n => n * Math.PI);
const PLAYER_COLORS = ['#C93A2B', '#467FA6', '#D9A434', '#3E7F64'];

export function createBoard3D(canvas, options = {}) {
  if (!canvas) throw new TypeError('createBoard3D cần canvas');
  const map = MAPS[options.map] || MAPS.vietnam;
  const renderer = options.rendererFactory
    ? options.rendererFactory(canvas)
    : new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = options.shadows !== false;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.info.autoReset = false;
  renderer.setClearColor(PALETTE_INK.sky.mid);
  const ink = createInkPipeline(renderer, {
    strokeWidth: options.strokeWidth ?? 2,
    jitter: options.jitter ?? 1,
    shadowColor: options.shadowColor ?? PALETTE_INK.shadow,
  });
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE_INK.sky.mid);
  const camera = new THREE.OrthographicCamera(-8.5, 8.5, 8.5, -8.5, 0.1, 80);
  const sun = new THREE.DirectionalLight(PALETTE_INK.light, 1.1);
  sun.position.set(-7, 14, 9);
  sun.castShadow = renderer.shadowMap.enabled;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = sun.shadow.camera.bottom = -10;
  sun.shadow.camera.right = sun.shadow.camera.top = 10;
  scene.add(sun);
  const terrain = buildTerrain();
  const tiles = buildTiles(map.tiles);
  const lots = buildLots(map.tiles);
  const river = buildRiver();
  const landmarks = options.landmarks === false ? { group: new THREE.Group(), ready: Promise.resolve(), getStats: () => ({ loaded: 0, items: [] }) } : buildLandmarks();
  scene.add(terrain, river, tiles.group, lots.group, landmarks.group);
  const tokens = Array.from({ length: 4 }, (_, i) => {
    const group = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.25, 3, 6), new THREE.MeshToonMaterial({ color: PLAYER_COLORS[i] }));
    body.position.y = 0.39; body.castShadow = true; group.add(body); group.visible = false; scene.add(group);
    return group;
  });
  let width = 1, height = 1, frustum = 17, yaw = ANGLES[0], zoom = 1, quality = options.quality === 'low' ? 'low' : 'high';
  let target = { x: 0, y: 0, z: 0 }, disposed = false, raf = 0;
  let lastStats = { fps: 0, calls: 0, triangles: 0 };
  let frameCount = 0, fpsStart = 0;
  const tokenTimers = new Set();
  const viewProjection = () => ({ width, height, yaw, pitch: PITCH, zoom, target, frustum });

  function updateCamera() {
    const distance = 25, cp = Math.cos(PITCH);
    camera.position.set(target.x + Math.sin(yaw) * cp * distance,
      target.y + Math.sin(PITCH) * distance,
      target.z + Math.cos(yaw) * cp * distance);
    camera.lookAt(target.x, target.y, target.z);
    camera.zoom = zoom;
    camera.updateProjectionMatrix();
  }
  function resize() {
    const rect = canvas.getBoundingClientRect?.() || {};
    const w = Math.max(1, Math.round(rect.width || canvas.clientWidth || 800));
    const h = Math.max(1, Math.round(rect.height || canvas.clientHeight || 600));
    if (w === width && h === height) return;
    width = w; height = h;
    const dpr = quality === 'low' ? 0.75 : Math.min(globalThis.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); ink.resize(w, h);
    const aspect = w / h;
    frustum = Math.max(17, 16 / aspect);
    camera.left = -frustum * aspect / 2; camera.right = frustum * aspect / 2;
    camera.top = frustum / 2; camera.bottom = -frustum / 2;
    camera.updateProjectionMatrix();
  }
  resize(); updateCamera(); ink.setQuality(quality, width, height);

  function positionToken(seat, index, hop = 0) {
    const p = TILE_POSITIONS[index];
    if (!p || !tokens[seat]) return;
    const lane = (seat - 1.5) * 0.16;
    tokens[seat].position.set(p.x + lane, p.y + hop, p.z + lane);
    tokens[seat].visible = true;
  }
  function update(view) {
    if (!view) return;
    const viewMap = Array.isArray(view.layout) ? mapOf({ ...view, map: view.map || map.id }) : map;
    tiles.setMapTiles(viewMap.tiles);
    lots.setMapTiles(viewMap.tiles);
    lots.update(view);
    for (let i = 0; i < TILE_COUNT; i++) {
      const seat = view.owner?.[i];
      tiles.setOwner(i, seat == null ? null : view.players?.[seat]?.color || PLAYER_COLORS[seat % 4]);
    }
    for (let i = 0; i < tokens.length; i++) {
      const player = view.players?.[i];
      tokens[i].visible = Boolean(player && Number.isInteger(player.pos));
      if (tokens[i].visible) positionToken(i, player.pos);
    }
  }
  function tileScreen(i) { return projectTile(i, viewProjection()); }
  function pick(x, y) { return pickTile(x, y, viewProjection()); }
  function moveToken(seat, path, onDone) {
    const steps = Array.isArray(path) ? path.filter(i => Number.isInteger(i) && i >= 0 && i < TILE_COUNT) : [];
    if (!steps.length || !tokens[seat]) { onDone?.(); return; }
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
    target = p ? { x: p.x, y: 0, z: p.z } : { x: 0, y: 0, z: 0 };
    zoom = p ? 1.65 : 1; updateCamera();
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
    yaw = ANGLES[index]; updateCamera(); return index;
  }
  function frame(now) {
    if (disposed) return;
    raf = globalThis.requestAnimationFrame(frame);
    resize();
    renderer.info.reset(); ink.render(scene, camera);
    frameCount++;
    if (now - fpsStart > 500) {
      lastStats = { fps: Math.round(frameCount * 1000 / (now - fpsStart)),
        calls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
      options.onStats?.(lastStats); frameCount = 0; fpsStart = now;
    }
  }
  if (!options.headless && globalThis.requestAnimationFrame) raf = globalThis.requestAnimationFrame(frame);
  function getStyleReport() {
    const objects = [];
    for (const [id, kind, root] of [['terrain', 'terrain', terrain], ['tiles', 'terrain', tiles.group],
      ['lots', 'terrain', lots.group], ['river', 'terrain', river]]) {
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
        } else if (o.material?.color) add(o.material.color);
      });
      objects.push({ id, kind, tris, colors: [...colors].map(hex => ({ hex, sourceHex: null })) });
    }
    const houseMesh = lots.group.children[1];
    if (houseMesh.count) objects.push({ id: 'houses', kind: 'house', tris: 12 * houseMesh.count,
      colors: [{ hex: PALETTE_INK.arch.wallCream.toUpperCase(), sourceHex: null }] });
    for (let i = 0; i < tokens.length; i++) if (tokens[i].visible) {
      const body = tokens[i].children[0];
      objects.push({ id: `player-${i}`, kind: 'character', tris: body.geometry.index.count / 3,
        colors: [{ hex: `#${body.material.color.getHexString().toUpperCase()}`, sourceHex: null }] });
    }
    for (const item of landmarks.getStats().items) objects.push({ id: item.id, kind: 'landmark', tris: item.triangles,
      colors: item.colors.map(c => ({ hex: c.hex, sourceHex: c.sourceHex ?? null })) });
    return { drawCalls: lastStats.calls || renderer.info.render.calls, objects };
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    if (raf) globalThis.cancelAnimationFrame?.(raf);
    for (const timer of tokenTimers) globalThis.clearTimeout(timer);
    scene.traverse(o => {
      if (o.userData?.sharedAsset) return;
      o.geometry?.dispose();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose());
    });
    ink.dispose(); renderer.dispose();
  }
  return { map: map.id, tiles: map.tiles, ready: landmarks.ready, update, tileScreen, pick,
    moveToken, focus, setQuality, fx, dispose, rotateCamera,
    setThickness: ink.setThickness, setWobble: ink.setWobble,
    getStats: () => lastStats, getStyleReport };
}
