// Sa bàn 3D style nét mực + tô phẳng 2 bậc (S1 · Đợt 12).
// Hợp đồng createBoard3D theo docs/ART_3D.md mục 3.6 + docs/NEXT_RELEASE.md mục 4.4:
//   update(view), tileScreen(i), pick(x, y), moveToken(seat, path, onDone),
//   focus(i | null), setQuality('high'|'low'), fx(name, i), dispose().
import * as THREE from '../vendor/three/three.module.js';
import { EDGE_TILES, tilePos } from '../three/layout.js';
import { PALETTE_INK } from './inkShader.js';
import { createInkPipeline } from './inkPass.js';
import {
  buildInkTerrain,
  buildInkRoadAndTiles,
  buildInkRiverAndRoadBridge,
  buildInkLotPads,
} from './terrainInk.js';
import { buildInkSky } from './sky.js';
import { buildInkTrees } from './trees.js';
import { buildInkCharacters } from './characters.js';
import { buildInkHousesLayer } from './houses.js';
import { buildInkDragonBridge } from './dragonBridge.js';
import { buildInkStreetProps } from './props.js';
import { buildInkStackScenery } from './stackScenery.js';

const CAMERA_ANGLES = [
  Math.PI * 0.14,  // 1/4: đông-nam (chính diện sa bàn)
  Math.PI * 0.64,  // 2/4: đông-bắc
  Math.PI * 1.14,  // 3/4: tây-bắc
  Math.PI * 1.64,  // 4/4: tây-nam
];

const CAMERA_PITCH = (44 * Math.PI) / 180;
const CAMERA_DIST = 20;
const DEFAULT_TARGET = new THREE.Vector3(0.0, 0.25, 1.25);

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
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setClearColor(new THREE.Color(PALETTE_INK.sky.mid), 1);
  renderer.info.autoReset = false;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE_INK.sky.mid);

  const frustumSize = 10.6;
  const camera = new THREE.OrthographicCamera(-5, 5, 5, -5, 0.5, 65);
  let camStep = 0;
  let curAzimuth = CAMERA_ANGLES[0];
  let targetAzimuth = CAMERA_ANGLES[0];
  let zoomLevel = 1.0;
  let targetZoom = 1.0;
  const curTarget = DEFAULT_TARGET.clone();
  const goalTarget = DEFAULT_TARGET.clone();
  let focusTile = null;

  function applyCameraTransform() {
    const cosP = Math.cos(CAMERA_PITCH);
    const sinP = Math.sin(CAMERA_PITCH);
    camera.position.set(
      curTarget.x + Math.sin(curAzimuth) * cosP * CAMERA_DIST,
      curTarget.y + sinP * CAMERA_DIST,
      curTarget.z + Math.cos(curAzimuth) * cosP * CAMERA_DIST,
    );
    camera.lookAt(curTarget);
    camera.zoom = zoomLevel;
    camera.updateProjectionMatrix();
  }
  applyCameraTransform();

  // Ánh sáng nắng dịu với shadow map cứng (2048 máy tính, 1024 điện thoại)
  const isMobile = (canvas.clientWidth || window.innerWidth) < 700;
  const sun = new THREE.DirectionalLight(PALETTE_INK.light, 1.0);
  sun.position.set(-7.8, 14.0, 8.2);
  sun.castShadow = renderer.shadowMap.enabled;
  const shadowRes = isMobile ? 1024 : 2048;
  sun.shadow.mapSize.set(shadowRes, shadowRes);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 38;
  sun.shadow.camera.left = -9.5;
  sun.shadow.camera.right = 9.5;
  sun.shadow.camera.top = 9.5;
  sun.shadow.camera.bottom = -9.5;
  sun.shadow.bias = -0.0007;
  sun.shadow.normalBias = 0.025;
  scene.add(sun);

  // Mốc 1: địa hình, đường, 11 ô, sông + cầu nhỏ, khung lô đất
  const terrain = buildInkTerrain();
  scene.add(terrain);

  const roadLayer = buildInkRoadAndTiles();
  scene.add(roadLayer.group);

  const riverLayer = buildInkRiverAndRoadBridge();
  scene.add(riverLayer.group);

  const lotPads = buildInkLotPads();
  scene.add(lotPads.group);

  // Mốc 2: trời mảng màu mây mép cọ và cây chùm
  const skyLayer = buildInkSky();
  scene.add(skyLayer.mesh);

  const treesLayer = buildInkTrees();
  scene.add(treesLayer.group);

  // Mốc 3: nhân vật 3D GLB có xương (Cô Hai, đứng + nhảy)
  const charsLayer = buildInkCharacters();
  scene.add(charsLayer.group);

  // Mốc 4: 3 mẫu nhà low-poly (cấp 1, cấp 3, phố) và Cầu Rồng low-poly
  const housesLayer = buildInkHousesLayer(lotPads.padH);
  scene.add(housesLayer.group);

  const dragonBridge = buildInkDragonBridge();
  scene.add(dragonBridge.group);

  // Mục 6 (S2): vật đời thường dọc đường (cột điện + dây, quán nước, xe máy) & bụi cỏ mép lô
  const propsLayer = buildInkStreetProps();
  scene.add(propsLayer.group);

  // S5: 5 địa danh cắt lớp đã gộp lát + sửa 3 lỗi S4 (hỗ trợ legacyS3/legacyS4 để chụp so sánh)
  const stackScenery = buildInkStackScenery({
    legacyS3: Boolean(options.legacyS3),
    legacyS4: Boolean(options.legacyS4),
    iouThreshold: options.iouThreshold,
  });
  scene.add(stackScenery.group);

  // Hậu kỳ nét mực ở độ phân giải thật
  const inkPipeline = createInkPipeline(renderer);
  let inkEnabled = options.ink !== false;
  let quality = options.quality === 'low' ? 'low' : 'high';
  inkPipeline.setInkEnabled(inkEnabled);

  const skipNormalMeshes = [skyLayer.mesh];
  const allPickTargets = [...roadLayer.pickTargets, ...lotPads.pickTargets];

  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const projVec = new THREE.Vector3();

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
    rtW: 0,
    rtH: 0,
    inkEnabled,
    quality,
    shadows: renderer.shadowMap.enabled,
  };

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width || canvas.clientWidth || 800));
    const h = Math.max(1, Math.round(rect.height || canvas.clientHeight || 600));
    if (w === width && h === height) return;
    width = w;
    height = h;
    const dpr = quality === 'low' ? 0.75 : Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    inkPipeline.resize(width, height);

    const aspect = width / height;
    const baseFrustum = aspect < 0.75 ? frustumSize * 1.88 : width < 700 ? frustumSize * 1.18 : frustumSize;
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

  let lastDrawCalls = 0;

  function renderFrame() {
    renderer.info.reset();
    inkPipeline.render(scene, camera, skipNormalMeshes);
    lastDrawCalls = renderer.info.render.calls;
  }

  function animate(now) {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
    lastFrameTime = now;

    resize();

    let camDirty = false;
    const diff = shortestAngleDiff(curAzimuth, targetAzimuth);
    if (Math.abs(diff) > 0.001) {
      curAzimuth += diff * Math.min(1, dt * 8.5);
      camDirty = true;
    } else if (curAzimuth !== targetAzimuth) {
      curAzimuth = targetAzimuth;
      camDirty = true;
    }
    if (Math.abs(zoomLevel - targetZoom) > 0.001) {
      zoomLevel += (targetZoom - zoomLevel) * Math.min(1, dt * 8.0);
      camDirty = true;
    }
    if (curTarget.distanceToSquared(goalTarget) > 0.0001) {
      curTarget.lerp(goalTarget, Math.min(1, dt * 7.5));
      camDirty = true;
    }
    if (camDirty) applyCameraTransform();

    skyLayer.tick(dt, curAzimuth);
    riverLayer.tick(dt);
    charsLayer.tick(dt);
    housesLayer.tick(dt);
    renderFrame();

    fpsCount++;
    if (now - fpsTimer >= 450) {
      const fps = Math.round((fpsCount * 1000) / (now - fpsTimer));
      fpsCount = 0;
      fpsTimer = now;
      const pInfo = inkPipeline.getInfo();
      lastStats = {
        fps,
        calls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        width,
        height,
        rtW: pInfo.rtW,
        rtH: pInfo.rtH,
        inkEnabled,
        quality: pInfo.quality,
        shadows: renderer.shadowMap.enabled,
      };
      if (onStats) onStats(lastStats);
    }
  }
  rafId = requestAnimationFrame(animate);

  function update(view) {
    if (!view) return;
    if (Array.isArray(view.owner) && Array.isArray(view.players)) {
      for (let i = 0; i < EDGE_TILES.length; i++) {
        const seat = view.owner[i];
        const color = seat != null && view.players[seat] ? view.players[seat].color : null;
        roadLayer.setTileOwner(i, color);
      }
      housesLayer.applyOwners(view.owner, view.players);
      const riverOwnerSeat = view.owner[6];
      const riverOwnerColor = riverOwnerSeat != null && view.players[riverOwnerSeat]
        ? view.players[riverOwnerSeat].color
        : null;
      dragonBridge.setOwnerHighlight(riverOwnerColor);
    }
    if (Array.isArray(view.houses)) {
      housesLayer.applyHouses(view.houses);
    }
    if (Array.isArray(view.players)) {
      charsLayer.applyPlayers(view.players);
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
    charsLayer.moveToken(seat, path, onDone);
  }

  function focus(tileIdx, instant = false) {
    if (tileIdx == null || tileIdx < 0 || tileIdx >= EDGE_TILES.length) {
      focusTile = null;
      goalTarget.copy(DEFAULT_TARGET);
      targetZoom = 1.0;
    } else {
      focusTile = tileIdx;
      const p = tilePos(tileIdx);
      goalTarget.set(p.x, 0.35, p.z + 0.2);
      targetZoom = 2.05;
    }
    if (instant) {
      curTarget.copy(goalTarget);
      zoomLevel = targetZoom;
      applyCameraTransform();
    }
    return focusTile;
  }

  function setQuality(nextQuality) {
    quality = nextQuality === 'low' ? 'low' : 'high';
    const dpr = quality === 'low' ? 0.75 : Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    inkPipeline.setQuality(quality, width, height);
    setShadows(quality !== 'low');
  }

  function fx(_name, _tileIdx) {
    // Khung chờ hiệu ứng khói xây nhà / mây tan / xu bay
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

  function setZoom(nextZoom, instant = true) {
    targetZoom = Math.max(0.65, Math.min(2.6, nextZoom));
    if (instant) {
      zoomLevel = targetZoom;
      applyCameraTransform();
    }
    return targetZoom;
  }

  function setInkEnabled(enabled) {
    inkEnabled = Boolean(enabled);
    inkPipeline.setInkEnabled(inkEnabled);
  }

  function setThickness(px) {
    inkPipeline.setThickness(px);
  }

  function setWobble(amount) {
    inkPipeline.setWobble(amount);
  }

  function focusPoint(x, y, z, nextZoom = 2.0, instant = true) {
    focusTile = null;
    goalTarget.set(x, y, z);
    targetZoom = Math.max(0.65, Math.min(3.2, nextZoom));
    if (instant) {
      curTarget.copy(goalTarget);
      zoomLevel = targetZoom;
      applyCameraTransform();
    }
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
    riverLayer.dispose();
    lotPads.dispose();
    skyLayer.dispose();
    treesLayer.dispose();
    charsLayer.dispose();
    housesLayer.dispose();
    dragonBridge.dispose();
    propsLayer.dispose();
    stackScenery.dispose();
    inkPipeline.dispose();
    scene.traverse(obj => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) m.dispose();
      }
    });
    renderer.dispose();
  }

  // Thu thập số tam giác và danh sách màu thực tế của một nhóm 3D cho hợp đồng window.__styleReport()
  function collectSubtreeReport(root) {
    let tris = 0;
    const hexSet = new Set();
    const tmpCol = new THREE.Color();

    const addHex = col => {
      if (!col) return;
      hexSet.add('#' + col.getHexString().toUpperCase());
    };

    root.traverse(obj => {
      if (!obj.isMesh || !obj.visible || !obj.geometry) return;
      const geom = obj.geometry;
      const pos = geom.attributes?.position;
      if (!pos) return;
      const baseTris = geom.index ? Math.floor(geom.index.count / 3) : Math.floor(pos.count / 3);
      const count = obj.isInstancedMesh ? obj.count : 1;
      tris += baseTris * count;

      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      const hasVertCol = Boolean(geom.attributes?.color);
      const hasInstCol = Boolean(obj.isInstancedMesh && obj.instanceColor);

      if (hasVertCol) {
        const cAttr = geom.attributes.color;
        const step = Math.max(1, Math.floor(cAttr.count / 600));
        for (let i = 0; i < cAttr.count; i += step) {
          tmpCol.setRGB(cAttr.getX(i), cAttr.getY(i), cAttr.getZ(i));
          addHex(tmpCol);
        }
      }
      if (hasInstCol) {
        for (let i = 0; i < obj.count; i++) {
          obj.getColorAt(i, tmpCol);
          addHex(tmpCol);
        }
      }
      if (!hasVertCol && !hasInstCol) {
        for (const m of mats) {
          // Bỏ qua màu nhân mặc định #FFFFFF trên vật liệu có texture map (màu thật nằm trên ảnh)
          if (m && m.color && !(m.map && m.color.getHex() === 0xffffff)) addHex(m.color);
        }
      }
    });

    return {
      tris,
      colors: Array.from(hexSet).map(hex => ({ hex, sourceHex: null })),
    };
  }

  function getStyleReport() {
    const objects = [];

    // 1. Địa hình, đường, sông, nền lô (kind: 'terrain')
    const terrainPairs = [
      ['terrain-surface', terrain],
      ['road-tiles', roadLayer.group],
      ['river-bridge', riverLayer.group],
      ['lot-pads', lotPads.group],
    ];
    for (const [id, node] of terrainPairs) {
      const r = collectSubtreeReport(node);
      objects.push({ id, kind: 'terrain', tris: r.tris, colors: r.colors });
    }

    // 2. Địa danh (kind: 'landmark'): Cầu Rồng low-poly + 5 địa danh cắt lớp
    const dr = collectSubtreeReport(dragonBridge.group);
    objects.push({ id: 'dn-cau-rong', kind: 'landmark', tris: dr.tris, colors: dr.colors });
    const sceneryStats = stackScenery.getStats();
    for (const it of sceneryStats.items) {
      objects.push({
        id: it.id,
        kind: 'landmark',
        tris: it.triangles,
        colors: (it.colors || []).map(c => ({ hex: c.hex, sourceHex: c.sourceHex ?? null })),
      });
    }

    // 3. Nhà trên lô & công trình ô đặc biệt (kind: 'house' / 'prop')
    for (let i = 0; i < housesLayer.group.children.length; i++) {
      const lotRoot = housesLayer.group.children[i];
      const tile = EDGE_TILES[i];
      if (!tile) continue;
      if (tile.buildable) {
        // lotRoot.children: [flagGroup, housesGroup]
        const housesGroup = lotRoot.children[1];
        if (housesGroup && housesGroup.children.length > 0) {
          const r = collectSubtreeReport(housesGroup);
          objects.push({ id: `house-tile-${tile.index}`, kind: 'house', tris: r.tris, colors: r.colors });
        }
      } else {
        const r = collectSubtreeReport(lotRoot);
        if (r.tris > 0) {
          objects.push({ id: `lot-prop-${tile.index}`, kind: 'prop', tris: r.tris, colors: r.colors });
        }
      }
    }

    // 4. Nhân vật 3D (kind: 'character')
    for (const slotRoot of charsLayer.group.children) {
      if (!slotRoot.visible) continue;
      const r = collectSubtreeReport(slotRoot);
      objects.push({ id: slotRoot.name || 'character', kind: 'character', tris: r.tris, colors: r.colors });
    }

    // 5. Cây cối & vật đời thường (kind: 'prop')
    const tr = collectSubtreeReport(treesLayer.group);
    objects.push({ id: 'trees-scenery', kind: 'prop', tris: tr.tris, colors: tr.colors });
    const pr = collectSubtreeReport(propsLayer.group);
    objects.push({ id: 'street-props', kind: 'prop', tris: pr.tris, colors: pr.colors });

    return {
      drawCalls: lastDrawCalls || lastStats.calls || renderer.info.render.calls,
      objects,
    };
  }

  return {
    map: mapId,
    tiles: EDGE_TILES,
    update,
    tileScreen,
    pick,
    moveToken,
    focus,
    setQuality,
    fx,
    dispose,
    setHighlight,
    rotateCamera,
    setCameraDirection,
    setZoom,
    setInkEnabled,
    setThickness,
    setWobble,
    setShadows,
    focusPoint,
    getSceneryStats: () => stackScenery.getStats(),
    getStyleReport,
    ready: Promise.all([charsLayer.ready, stackScenery.ready, housesLayer.ready]),
    getStats: () => lastStats,
  };
}
