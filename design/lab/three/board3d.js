// Hợp đồng sa bàn 3D theo docs/ART_3D.md mục 3.6:
//   const board = createBoard3D(canvas, { map: 'vietnam' });
//   board.update(view);
//   board.tileScreen(i);
//   board.pick(x, y);
//   board.moveToken(seat, path, onDone);
//   board.dispose();
// Không đọc DOM ngoài canvas, không tự tính luật.

import * as THREE from '../vendor/three/three.module.js';
import { PALETTE_VN, createToonGradient } from './palette.js';
import { EDGE_TILES, tilePos } from './layout.js';
import { buildTerrain } from './terrain.js';
import { buildRoadAndTiles } from './tiles.js';
import { buildLotsLayer } from './lots.js';
import { buildRiverAndBridges } from './river.js';
import { buildScenery } from './scenery.js';
import { buildTokensLayer } from './tokens.js';
import { createPixelPipeline } from './pixelPass.js';

const CAMERA_ANGLES = [
  Math.PI * 0.14,  // Hướng 0: chính diện hơi chéo đông-nam (thấy rõ 11 ô, lô đất, cầu nhỏ và Cầu Rồng)
  Math.PI * 0.64,  // Hướng 1: xoay +90° (từ đông-bắc nhìn qua Cầu Rồng xuống tuyến đường)
  Math.PI * 1.14,  // Hướng 2: xoay +180° (từ tây-bắc nhìn dọc sông ra cầu nhỏ và lô đất)
  Math.PI * 1.64,  // Hướng 3: xoay +270° (từ tây-nam nhìn lên dãy nhà và Cầu Rồng)
];

const CAMERA_PITCH = (46 * Math.PI) / 180; // góc cố định ~45°
const CAMERA_DIST = 19;
const CAMERA_TARGET = new THREE.Vector3(0.0, 0.25, 1.30);

export function createBoard3D(canvas, options = {}) {
  const mapId = options.map || 'vietnam';
  const onStats = typeof options.onStats === 'function' ? options.onStats : null;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = options.shadows !== false;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(new THREE.Color(PALETTE_VN.sky), 1);
  // Tự reset mỗi khung để đo đúng tổng số lần vẽ (gồm cả color pass + normal pass + post pass)
  renderer.info.autoReset = false;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE_VN.sky);

  // Camera trực giao góc cố định ~45°, xoay 4 hướng và zoom (không bám bước quân)
  const frustumSize = 10.6;
  const camera = new THREE.OrthographicCamera(-5, 5, 5, -5, 0.5, 60);
  let camStep = 0;
  let curAzimuth = CAMERA_ANGLES[0];
  let targetAzimuth = CAMERA_ANGLES[0];
  let zoomLevel = 1.0;

  function applyCameraTransform() {
    const cosP = Math.cos(CAMERA_PITCH);
    const sinP = Math.sin(CAMERA_PITCH);
    camera.position.set(
      CAMERA_TARGET.x + Math.sin(curAzimuth) * cosP * CAMERA_DIST,
      CAMERA_TARGET.y + sinP * CAMERA_DIST,
      CAMERA_TARGET.z + Math.cos(curAzimuth) * cosP * CAMERA_DIST,
    );
    camera.lookAt(CAMERA_TARGET);
    camera.zoom = zoomLevel;
    camera.updateProjectionMatrix();
  }
  applyCameraTransform();

  // Ánh sáng: 1 đèn hướng có bóng đổ (1024 PCF) + 1 đèn môi trường
  const hemi = new THREE.HemisphereLight('#FFFBF0', '#6E8EA8', 1.15);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight('#FFF6E0', 1.65);
  sun.position.set(-7.5, 13.5, 8.0);
  sun.castShadow = renderer.shadowMap.enabled;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 36;
  sun.shadow.camera.left = -9.5;
  sun.shadow.camera.right = 9.5;
  sun.shadow.camera.top = 9.5;
  sun.shadow.camera.bottom = -9.5;
  sun.shadow.bias = -0.0008;
  scene.add(sun);

  const gradientMap = createToonGradient();

  // Mốc 1: mặt đất liên tục + đường + 11 ô
  const terrain = buildTerrain(gradientMap);
  scene.add(terrain);

  const roadLayer = buildRoadAndTiles(gradientMap);
  scene.add(roadLayer.group);

  // Mốc 2: lô đất cạnh đường + nhà voxel cấp 0–4 và phố
  const lotsLayer = buildLotsLayer(gradientMap);
  scene.add(lotsLayer.group);

  // Mốc 3: dòng sông, cầu nhỏ trên đường, Cầu Rồng voxel và cảnh quan cây/đá
  const riverLayer = buildRiverAndBridges(gradientMap);
  scene.add(riverLayer.group);

  const sceneryLayer = buildScenery(gradientMap);
  scene.add(sceneryLayer.group);

  // Mốc 4: 3 quân cờ pixel + bộ lọc pixel (render target thu nhỏ + viền 1px #1B263B)
  const tokensLayer = buildTokensLayer(gradientMap);
  scene.add(tokensLayer.group);

  const pixelPipeline = createPixelPipeline(renderer);
  let pixelated = options.pixelated !== false;

  const allPickTargets = [...roadLayer.pickTargets, ...lotsLayer.pickTargets];

  // Raycaster dùng cho pick(x, y)
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const projVec = new THREE.Vector3();

  // Trạng thái khung hình & hiệu năng
  let width = 1;
  let height = 1;
  let disposed = false;
  let rafId = 0;
  let lastFrameTime = performance.now();
  let fpsTimer = lastFrameTime;
  let fpsCount = 0;
  let lastStats = {
    fps: 0,
    calls: 0,
    triangles: 0,
    width: 0,
    height: 0,
    lowW: 0,
    lowH: 0,
    pixelScale: 3,
    pixelated,
    shadows: renderer.shadowMap.enabled,
  };

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width || canvas.clientWidth || 800));
    const h = Math.max(1, Math.round(rect.height || canvas.clientHeight || 600));
    if (w === width && h === height) return;
    width = w;
    height = h;
    // Khi bật lọc pixel dùng pixelRatio=1 để tránh vẽ thừa khung phóng to; tắt lọc thì dùng DPR tối đa 2 cho mịn
    renderer.setPixelRatio(pixelated ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    pixelPipeline.resize(width, height);

    const aspect = width / height;
    // Màn hình dọc điện thoại mở rộng frustum để thấy trọn dải đường 11 ô, nhà và Cầu Rồng
    const baseFrustum = aspect < 0.75 ? frustumSize * 1.92 : width < 700 ? frustumSize * 1.18 : frustumSize;
    camera.left = (-baseFrustum * aspect) / 2;
    camera.right = (baseFrustum * aspect) / 2;
    camera.top = baseFrustum / 2;
    camera.bottom = -baseFrustum / 2;
    camera.updateProjectionMatrix();
  }

  resize();

  function shortestAngleDiff(from, to) {
    let diff = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return diff;
  }

  function renderFrame() {
    renderer.info.reset();
    if (pixelated) {
      pixelPipeline.render(scene, camera, tokensLayer.skipNormalMeshes);
    } else {
      renderer.shadowMap.needsUpdate = renderer.shadowMap.enabled;
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
    }
  }

  function animate(now) {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
    lastFrameTime = now;

    resize();

    // Xoay camera mượt về 1 trong 4 hướng cố định
    const diff = shortestAngleDiff(curAzimuth, targetAzimuth);
    if (Math.abs(diff) > 0.001) {
      curAzimuth += diff * Math.min(1, dt * 8.5);
      applyCameraTransform();
    } else if (curAzimuth !== targetAzimuth) {
      curAzimuth = targetAzimuth;
      applyCameraTransform();
    }

    lotsLayer.tick(dt);
    riverLayer.tick(dt);
    tokensLayer.tick(dt, camera);
    renderFrame();

    fpsCount++;
    if (now - fpsTimer >= 450) {
      const fps = Math.round((fpsCount * 1000) / (now - fpsTimer));
      fpsCount = 0;
      fpsTimer = now;
      const pInfo = pixelPipeline.getInfo();
      lastStats = {
        fps,
        calls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        width,
        height,
        lowW: pInfo.lowW,
        lowH: pInfo.lowH,
        pixelScale: pInfo.pixelScale,
        pixelated,
        shadows: renderer.shadowMap.enabled,
      };
      if (onStats) onStats(lastStats);
    }
  }

  rafId = requestAnimationFrame(animate);

  // Hợp đồng mục 3.6
  function update(view) {
    if (!view) return;
    if (Array.isArray(view.owner) && Array.isArray(view.players)) {
      for (let i = 0; i < EDGE_TILES.length; i++) {
        const seat = view.owner[i];
        const color = seat != null && view.players[seat] ? view.players[seat].color : null;
        roadLayer.setTileOwner(i, color);
      }
      lotsLayer.applyOwners(view.owner, view.players);
      const riverOwnerSeat = view.owner[6];
      const riverOwnerColor = riverOwnerSeat != null && view.players[riverOwnerSeat]
        ? view.players[riverOwnerSeat].color
        : null;
      riverLayer.setOwnerHighlight(riverOwnerColor);
    }
    if (Array.isArray(view.houses)) {
      lotsLayer.applyHouses(view.houses);
    }
    if (Array.isArray(view.players)) {
      tokensLayer.applyPlayers(view.players);
    }
  }

  function tileScreen(i) {
    if (i < 0 || i >= EDGE_TILES.length) return { x: -9999, y: -9999 };
    const p = tilePos(i);
    projVec.set(p.x, p.y + 0.14, p.z);
    projVec.project(camera);
    return {
      x: (projVec.x * 0.5 + 0.5) * width,
      y: (-projVec.y * 0.5 + 0.5) * height,
    };
  }

  function pick(x, y) {
    if (width <= 0 || height <= 0) return -1;
    ndc.set((x / width) * 2 - 1, -(y / height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(allPickTargets, false);
    if (hits.length === 0) return -1;
    const hit = hits[0];
    if (hit.object.userData.isLotPadInst && Number.isInteger(hit.instanceId)) {
      return hit.instanceId;
    }
    const idx = hit.object.userData.tileIndex;
    return Number.isInteger(idx) ? idx : -1;
  }

  function moveToken(seat, path, onDone) {
    tokensLayer.moveToken(seat, path, onDone);
  }

  function setHighlight(index) {
    roadLayer.setHighlight(index);
  }

  function rotateCamera(stepDelta = 1, instant = false) {
    camStep = (camStep + stepDelta + 400) % 4;
    targetAzimuth = CAMERA_ANGLES[camStep];
    if (instant) {
      curAzimuth = targetAzimuth;
      applyCameraTransform();
    }
    return camStep;
  }

  function setCameraDirection(step, instant = false) {
    camStep = ((step % 4) + 4) % 4;
    targetAzimuth = CAMERA_ANGLES[camStep];
    if (instant) {
      curAzimuth = targetAzimuth;
      applyCameraTransform();
    }
    return camStep;
  }

  function setZoom(nextZoom) {
    zoomLevel = Math.max(0.65, Math.min(2.2, nextZoom));
    applyCameraTransform();
    return zoomLevel;
  }

  function setPixelated(enabled) {
    pixelated = Boolean(enabled);
    renderer.setPixelRatio(pixelated ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    const pInfo = pixelPipeline.getInfo();
    lastStats = { ...lastStats, pixelated, lowW: pInfo.lowW, lowH: pInfo.lowH, pixelScale: pInfo.pixelScale };
    if (onStats) onStats(lastStats);
  }

  function setShadows(enabled) {
    renderer.shadowMap.enabled = Boolean(enabled);
    sun.castShadow = Boolean(enabled);
    scene.traverse(obj => {
      if (obj.isMesh && obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) m.needsUpdate = true;
      }
    });
  }

  function dispose() {
    disposed = true;
    cancelAnimationFrame(rafId);
    roadLayer.dispose();
    lotsLayer.dispose();
    riverLayer.dispose();
    tokensLayer.dispose();
    pixelPipeline.dispose();
    gradientMap.dispose();
    scene.traverse(obj => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) m.dispose();
      }
    });
    renderer.dispose();
  }

  return {
    map: mapId,
    tiles: EDGE_TILES,
    update,
    tileScreen,
    pick,
    moveToken,
    dispose,
    setHighlight,
    rotateCamera,
    setCameraDirection,
    setZoom,
    setPixelated,
    setShadows,
    ready: Promise.all([lotsLayer.ready, riverLayer.ready, tokensLayer.ready]),
    getStats: () => lastStats,
  };
}
