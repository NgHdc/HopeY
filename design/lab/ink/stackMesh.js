// Bộ chuyển đổi dải lát sprite stack cũ (assets/stacks/out/<id>.png) thành mô hình 3D "giấy cắt lớp"
// cho style nét mực + tô phẳng 2 bậc (S4 · Đợt 0):
//   - Gộp các lát liền nhau có đường viền gần giống nhau (IoU mặt nạ >= 0.85, chỉnh được) thành một khối đùn cao liền,
//     loại bỏ hoàn toàn sọc ngang kiểu "bánh nhiều tầng".
//   - Mặt bên của mỗi khối tô MỘT màu (màu chiếm nhiều nhất của nhóm lát), nắp trên tô theo màu lát trên cùng.
//   - Làm trơn pháp tuyến mặt bên ở các góc cong nhẹ để Sobel pháp tuyến không bắt vạch thừa, chỉ vẽ nét mực ở mép khối & bậc thụt thật sự.
//   - Gộp toàn bộ khối của 1 mẫu thành 1 BufferGeometry duy nhất (1 draw call), có cache, ngân sách ≤ 1 500 tam giác.
import * as THREE from '../vendor/three/three.module.js';
import { PALETTE_INK, createCelMaterial } from './inkShader.js';

const DEFAULT_MANIFEST_URL = '../../assets/stacks/manifest.json';
const DEFAULT_PALETTE_URL = '../../assets/3d/palette-vietnam.json';
const DEFAULT_STACK_BASE = '../../assets/stacks/';

let manifestPromise = null;
let palettePromise = null;
let sharedCelMaterial = null;
const modelCache = new Map();

// Bảng màu dự phòng đồng bộ với assets/3d/palette-vietnam.json (phòng khi gọi đồng bộ trước khi fetch xong)
const FALLBACK_SWATCHES = [
  '#1B263B', '#FBF5E8', '#677E96', '#42556E',
  '#EAB22C', '#C93A2B', '#D99B1E', '#B84274',
  '#F6F2E8', '#C3D6D4', '#8AC4C8', '#B3DADC',
  '#96AC8E', '#7E977D', '#637C68', '#738C79', '#6E7E7E',
  '#DDD2B8', '#B5A082', '#8E7962', '#436E80', '#679EAE', '#4E8397', '#E8F0EB',
  '#D4C9B8', '#ACA08F', '#EFEAE0', '#C4BCAE', '#9BB092', '#E2DAC7', '#8D8170',
  '#966852', '#68483B',
  '#6E8D76', '#859D7B', '#527060', '#A2B694', '#7A5E4D',
  '#AE5242', '#BD6A52', '#566B84', '#EFE7D8', '#DFCCA6', '#CBD4C6',
  '#85634D', '#4E647A', '#F5CA52', '#EEDBA6', '#A8AEB0', '#C8C1B4',
  '#9C6848', '#467FA6', '#B36638', '#7E579B', '#B64E58', '#3E7F64', '#456496',
];

function hexToRgb255(hex) {
  const clean = String(hex).replace('#', '').trim();
  const n = parseInt(clean.length === 3
    ? clean.split('').map(c => c + c).join('')
    : clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function buildPaletteEntries(hexList) {
  const seen = new Set();
  const entries = [];
  for (const hex of hexList) {
    if (typeof hex !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(hex.trim())) continue;
    const norm = hex.trim().toUpperCase();
    if (seen.has(norm)) continue;
    seen.add(norm);
    const [r, g, b] = hexToRgb255(norm);
    const col = new THREE.Color(norm);
    entries.push({ hex: norm, r, g, b, lr: col.r, lg: col.g, lb: col.b });
  }
  return { entries, lookup: new Map() };
}

function collectHexesFromPaletteJson(json) {
  const out = [];
  const pushObj = obj => {
    if (!obj || typeof obj !== 'object') return;
    for (const v of Object.values(obj)) {
      if (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v.trim())) out.push(v.trim());
      else if (v && typeof v === 'object' && !Array.isArray(v)) pushObj(v);
    }
  };
  if (json && json.inkStyle) {
    pushObj(json.inkStyle);
  }
  // Bổ sung các sắc quận dịu từ PALETTE_INK để các mái/tường tím, xanh lam, đỏ đất có màu đích êm
  pushObj(PALETTE_INK.districts);
  pushObj(PALETTE_INK.special);
  return out.length > 0 ? out : FALLBACK_SWATCHES;
}

/** Tải và cache bảng màu dịu từ assets/3d/palette-vietnam.json. */
export async function loadVietnamPalette(paletteUrl = DEFAULT_PALETTE_URL) {
  if (!palettePromise) {
    palettePromise = fetch(paletteUrl)
      .then(res => (res.ok ? res.json() : null))
      .then(json => buildPaletteEntries(collectHexesFromPaletteJson(json)))
      .catch(() => buildPaletteEntries(FALLBACK_SWATCHES));
  }
  return palettePromise;
}

/** Ánh xạ màu sRGB (0..255) về màu dịu gần nhất trong bảng màu (khoảng cách redmean, có cache). */
export function mapRgbToPalette(r, g, b, palette) {
  // Lượng tử 6-bit mỗi kênh để tăng tỷ lệ trúng cache mà vẫn chuẩn xác
  const key = ((r >> 2) << 12) | ((g >> 2) << 6) | (b >> 2);
  const cached = palette.lookup.get(key);
  if (cached) return cached;

  let best = palette.entries[0];
  let bestDist = Infinity;
  for (let i = 0; i < palette.entries.length; i++) {
    const e = palette.entries[i];
    const rMean = (r + e.r) * 0.5;
    const dr = r - e.r;
    const dg = g - e.g;
    const db = b - e.b;
    const dist = (2 + rMean / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rMean) / 256) * db * db;
    if (dist < bestDist) {
      bestDist = dist;
      best = e;
    }
  }
  palette.lookup.set(key, best);
  return best;
}

/** Tải và cache manifest 38 mẫu sprite stack. */
export async function loadStackManifest(manifestUrl = DEFAULT_MANIFEST_URL) {
  if (!manifestPromise) {
    manifestPromise = fetch(manifestUrl).then(res => {
      if (!res.ok) throw new Error(`Không tải được manifest: ${manifestUrl}`);
      return res.json();
    });
  }
  return manifestPromise;
}

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Không tải được ảnh lát cắt: ${url}`));
    img.src = url;
  });
}

// ============================================================================
// Marching Squares -> nối vòng khép kín -> phân loại vòng ngoài/lỗ -> làm trơn -> giản lược RDP
// ============================================================================

// Bảng đoạn có hướng sao cho vùng đặc (1) luôn nằm bên PHẢI khi nhìn từ +Y xuống (+X phải, +Z xuống).
// Điểm giữa 4 cạnh: 0=Top(x+0.5,z), 1=Right(x+1,z+0.5), 2=Bottom(x+0.5,z+1), 3=Left(x,z+0.5)
const MS_TABLE = [
  [],                 // 0:  0000
  [[3, 2]],           // 1:  0001 (BL)
  [[2, 1]],           // 2:  0010 (BR)
  [[3, 1]],           // 3:  0011 (BL,BR)
  [[1, 0]],           // 4:  0100 (TR)
  [[1, 0], [3, 2]],   // 5:  0101 (TR,BL - saddle)
  [[2, 0]],           // 6:  0110 (TR,BR)
  [[3, 0]],           // 7:  0111 (TR,BR,BL)
  [[0, 3]],           // 8:  1000 (TL)
  [[0, 2]],           // 9:  1001 (TL,BL)
  [[0, 3], [2, 1]],   // 10: 1010 (TL,BR - saddle)
  [[0, 1]],           // 11: 1011 (TL,BR,BL)
  [[1, 3]],           // 12: 1100 (TL,TR)
  [[1, 2]],           // 13: 1101 (TL,TR,BL)
  [[2, 3]],           // 14: 1110 (TL,TR,BR)
  [],                 // 15: 1111
];

function edgePoint(x, z, edgeId) {
  if (edgeId === 0) return [x + 0.5, z];
  if (edgeId === 1) return [x + 1.0, z + 0.5];
  if (edgeId === 2) return [x + 0.5, z + 1.0];
  return [x, z + 0.5];
}

function keyPt(p) {
  return `${Math.round(p[0] * 2)},${Math.round(p[1] * 2)}`;
}

/** Chạy Marching Squares trên lưới nhị phân có viền 0 (kích thước gw x gh), trả về các vòng khép kín. */
function extractContours(grid, gw, gh) {
  const adj = new Map(); // startKey -> array of [endPt, endKey]
  for (let z = 0; z < gh - 1; z++) {
    const row0 = z * gw;
    const row1 = (z + 1) * gw;
    for (let x = 0; x < gw - 1; x++) {
      const code =
        (grid[row0 + x] << 3) |
        (grid[row0 + x + 1] << 2) |
        (grid[row1 + x + 1] << 1) |
        grid[row1 + x];
      if (code === 0 || code === 15) continue;
      const segs = MS_TABLE[code];
      for (let s = 0; s < segs.length; s++) {
        const pA = edgePoint(x, z, segs[s][0]);
        const pB = edgePoint(x, z, segs[s][1]);
        const kA = keyPt(pA);
        const kB = keyPt(pB);
        let list = adj.get(kA);
        if (!list) {
          list = [];
          adj.set(kA, list);
        }
        list.push({ pA, pB, kB, used: false });
      }
    }
  }

  const loops = [];
  for (const [startKey, list] of adj.entries()) {
    for (let i = 0; i < list.length; i++) {
      if (list[i].used) continue;
      const loop = [];
      let curSeg = list[i];
      let curKey = startKey;
      let guard = 0;
      while (curSeg && !curSeg.used && guard < 10000) {
        guard++;
        curSeg.used = true;
        loop.push(curSeg.pA);
        curKey = curSeg.kB;
        if (curKey === startKey) break;
        const nextList = adj.get(curKey);
        curSeg = null;
        if (nextList) {
          for (let j = 0; j < nextList.length; j++) {
            if (!nextList[j].used) {
              curSeg = nextList[j];
              break;
            }
          }
        }
      }
      if (loop.length >= 3) loops.push(loop);
    }
  }
  return loops;
}

function signedArea2D(pts) {
  let a = 0;
  for (let i = 0, n = pts.length; i < n; i++) {
    const p0 = pts[i];
    const p1 = pts[(i + 1) % n];
    a += p0[0] * p1[1] - p1[0] * p0[1];
  }
  return a * 0.5;
}

function pointInPolygon(pt, poly) {
  const px = pt[0];
  const pz = pt[1];
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], zi = poly[i][1];
    const xj = poly[j][0], zj = poly[j][1];
    const hit = ((zi > pz) !== (zj > pz)) &&
      (px < ((xj - xi) * (pz - zi)) / (zj - zi + 1e-12) + xi);
    if (hit) inside = !inside;
  }
  return inside;
}

/** Làm trơn nhẹ 1 lượt (Laplacian có trọng số thấp) để bỏ góc bậc thang vuông mà vẫn giữ dáng giấy cắt. */
function smoothClosedLoop(pts, weight = 0.28) {
  const n = pts.length;
  if (n < 4) return pts.slice();
  const out = new Array(n);
  const keep = 1 - weight;
  const half = weight * 0.5;
  for (let i = 0; i < n; i++) {
    const prev = pts[(i - 1 + n) % n];
    const cur = pts[i];
    const next = pts[(i + 1) % n];
    out[i] = [
      cur[0] * keep + (prev[0] + next[0]) * half,
      cur[1] * keep + (prev[1] + next[1]) * half,
    ];
  }
  return out;
}

function pointSegmentDistSq(p, a, b) {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 1e-10) {
    const ex = p[0] - a[0];
    const ez = p[1] - a[1];
    return ex * ex + ez * ez;
  }
  let t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const px = a[0] + t * dx;
  const pz = a[1] + t * dz;
  const ex = p[0] - px;
  const ez = p[1] - pz;
  return ex * ex + ez * ez;
}

function rdpOpen(pts, epsSq) {
  if (pts.length <= 2) return pts;
  const first = pts[0];
  const last = pts[pts.length - 1];
  let maxDist = -1;
  let splitIdx = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = pointSegmentDistSq(pts[i], first, last);
    if (d > maxDist) {
      maxDist = d;
      splitIdx = i;
    }
  }
  if (maxDist > epsSq) {
    const left = rdpOpen(pts.slice(0, splitIdx + 1), epsSq);
    const right = rdpOpen(pts.slice(splitIdx), epsSq);
    return left.slice(0, -1).concat(right);
  }
  return [first, last];
}

/** Giản lược vòng khép kín bằng Ramer-Douglas-Peucker, giữ tối thiểu 3 đỉnh. */
function simplifyClosedLoop(pts, eps) {
  const n = pts.length;
  if (n <= 4 || eps <= 0) return pts;

  // Chọn cặp đỉnh xa nhau nhất để tách vòng thành 2 cung đối xứng
  let idxA = 0;
  let idxB = Math.floor(n / 2);
  let maxD = -1;
  for (let i = 0; i < n; i++) {
    const opp = (i + Math.floor(n / 2)) % n;
    const dx = pts[i][0] - pts[opp][0];
    const dz = pts[i][1] - pts[opp][1];
    const d = dx * dx + dz * dz;
    if (d > maxD) {
      maxD = d;
      idxA = i;
      idxB = opp;
    }
  }

  const arc1 = [];
  for (let i = idxA; ; i = (i + 1) % n) {
    arc1.push(pts[i]);
    if (i === idxB) break;
  }
  const arc2 = [];
  for (let i = idxB; ; i = (i + 1) % n) {
    arc2.push(pts[i]);
    if (i === idxA) break;
  }

  const epsSq = eps * eps;
  const s1 = rdpOpen(arc1, epsSq);
  const s2 = rdpOpen(arc2, epsSq);
  const combined = s1.slice(0, -1).concat(s2.slice(0, -1));

  // Loại đỉnh quá sát nhau
  const cleaned = [];
  for (let i = 0; i < combined.length; i++) {
    const cur = combined[i];
    const prev = cleaned[cleaned.length - 1];
    if (!prev || (cur[0] - prev[0]) ** 2 + (cur[1] - prev[1]) ** 2 > 0.025) {
      cleaned.push(cur);
    }
  }
  if (cleaned.length > 2) {
    const first = cleaned[0];
    const last = cleaned[cleaned.length - 1];
    if ((first[0] - last[0]) ** 2 + (first[1] - last[1]) ** 2 <= 0.025) {
      cleaned.pop();
    }
  }
  return cleaned.length >= 3 ? cleaned : pts;
}

// ============================================================================
// Đùn các nhóm lát thành BufferGeometry giấy cắt lớp (1 lần vẽ)
// ============================================================================

/**
 * Lấy màu RGB (đã ánh xạ bảng màu dịu) của pixel đặc gần tọa độ (gx, gz) nhất trong nhóm lát.
 * gx, gz nằm trong tọa độ lưới đã đệm +1 (pixel gốc ở x = gx - 1, z = gz - 1).
 */
function sampleGroupColor(gx, gz, gw, gh, groupGrid, groupRgb, palette, fallbackColor) {
  const ix = Math.round(gx);
  const iz = Math.round(gz);
  for (let rad = 0; rad <= 3; rad++) {
    let bestD = Infinity;
    let bestIdx = -1;
    const x0 = Math.max(0, ix - rad);
    const x1 = Math.min(gw - 1, ix + rad);
    const z0 = Math.max(0, iz - rad);
    const z1 = Math.min(gh - 1, iz + rad);
    for (let z = z0; z <= z1; z++) {
      for (let x = x0; x <= x1; x++) {
        const idx = z * gw + x;
        if (groupGrid[idx] !== 1) continue;
        const dx = x - gx;
        const dz = z - gz;
        const d = dx * dx + dz * dz;
        if (d < bestD) {
          bestD = d;
          bestIdx = idx;
        }
      }
    }
    if (bestIdx >= 0) {
      const r = groupRgb[bestIdx * 3];
      const g = groupRgb[bestIdx * 3 + 1];
      const b = groupRgb[bestIdx * 3 + 2];
      return mapRgbToPalette(r, g, b, palette);
    }
  }
  return fallbackColor;
}

/** Chọn cỡ nhóm lát mặc định cho chế độ S3 cũ (chỉ dùng để so sánh & đo tam giác trước gộp). */
function defaultGroupSize(sliceCount) {
  if (sliceCount <= 15) return 1;
  if (sliceCount <= 30) return 2;
  return 3;
}

/** Tính chỉ số giao trên hợp (IoU) giữa 2 mặt nạ nhị phân cùng kích thước. */
function computeMaskIoU(maskA, maskB) {
  let inter = 0;
  let union = 0;
  for (let i = 0; i < maskA.length; i++) {
    const a = maskA[i];
    const b = maskB[i];
    if (a | b) {
      union++;
      if (a & b) inter++;
    }
  }
  return union === 0 ? 1 : inter / union;
}

/**
 * Quét toàn bộ dải lát: trích mặt nạ nhị phân từng lát và bounding box tổng.
 */
function extractSliceMasks(rgbaData, imgW, meta, alphaThreshold) {
  const { w, h, count } = meta;
  const totalPx = w * h;
  let minX = w, maxX = -1, minZ = h, maxZ = -1, minY = count, maxY = -1;
  const sliceHasPixels = new Uint8Array(count);
  const sliceMasks = new Array(count);

  for (let layer = 0; layer < count; layer++) {
    const mask = new Uint8Array(totalPx);
    const ox = layer * w;
    let has = 0;
    for (let z = 0; z < h; z++) {
      const rowOff = z * w;
      for (let x = 0; x < w; x++) {
        const pIdx = (z * imgW + (ox + x)) * 4;
        if (rgbaData[pIdx + 3] >= alphaThreshold) {
          mask[rowOff + x] = 1;
          has = 1;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (z < minZ) minZ = z;
          if (z > maxZ) maxZ = z;
          if (layer < minY) minY = layer;
          if (layer > maxY) maxY = layer;
        }
      }
    }
    sliceHasPixels[layer] = has;
    sliceMasks[layer] = mask;
  }

  return { sliceMasks, sliceHasPixels, minX, maxX, minZ, maxZ, minY, maxY };
}

/**
 * Gộp các lát liền nhau có đường viền gần giống nhau theo ngưỡng IoU thành các khối đùn cao liền.
 * So cả với lát đầu nhóm (anchor) lẫn lát liền trước để tường thẳng gộp thành 1 khối dài,
 * còn mái dốc thu nhỏ dần vẫn giữ đúng bậc kiến trúc.
 */
function groupSlicesByIoU(sliceMasks, sliceHasPixels, minY, maxY, iouThreshold) {
  const groups = [];
  let layer = minY;
  while (layer <= maxY) {
    if (!sliceHasPixels[layer]) {
      layer++;
      continue;
    }
    const lStart = layer;
    const anchor = sliceMasks[lStart];
    let lEnd = lStart;
    while (lEnd + 1 <= maxY && sliceHasPixels[lEnd + 1]) {
      const nextMask = sliceMasks[lEnd + 1];
      const iouAnchor = computeMaskIoU(anchor, nextMask);
      const iouPrev = computeMaskIoU(sliceMasks[lEnd], nextMask);
      if (iouAnchor >= iouThreshold && iouPrev >= iouThreshold) {
        lEnd++;
      } else {
        break;
      }
    }
    groups.push({ lStart, lEnd });
    layer = lEnd + 1;
  }
  return groups;
}

/** Tìm màu bảng màu dịu chiếm nhiều pixel nhất trong một nhóm lát [lStart..lEnd]. */
function findDominantGroupColor(rgbaData, imgW, meta, lStart, lEnd, alphaThreshold, palette, fallbackColor) {
  const { w, h } = meta;
  const counts = new Map();
  let bestEntry = fallbackColor;
  let bestCount = -1;

  for (let layer = lStart; layer <= lEnd; layer++) {
    const ox = layer * w;
    for (let z = 0; z < h; z++) {
      for (let x = 0; x < w; x++) {
        const pIdx = (z * imgW + (ox + x)) * 4;
        if (rgbaData[pIdx + 3] < alphaThreshold) continue;
        const entry = mapRgbToPalette(rgbaData[pIdx], rgbaData[pIdx + 1], rgbaData[pIdx + 2], palette);
        const nextC = (counts.get(entry.hex) || 0) + 1;
        counts.set(entry.hex, nextC);
        if (nextC > bestCount) {
          bestCount = nextC;
          bestEntry = entry;
        }
      }
    }
  }
  return bestEntry;
}

/**
 * Dựng lưới 3D cho một nhóm lát đã xác định.
 * - S4 (mergeByIoU = true): mặt nạ đa số (majority), mặt bên tô 1 màu dominant + làm trơn pháp tuyến góc cong nhẹ,
 *   nắp trên tô theo đúng màu lát trên cùng (lEnd).
 * - S3 cũ (legacyS3 = true): giữ hành vi S3 (nhóm cố định, màu tường lấy theo từng đoạn) để so sánh & đo tam giác trước gộp.
 */
function buildPaperLayersOnce(rgbaData, imgW, meta, palette, cfg, precomputed) {
  const { w, h, count, spacing = 1.0 } = meta;
  const {
    legacyS3 = false,
    groupSize = 2,
    iouThreshold = 0.85,
    minSpan = 1,
    simplifyEps = 0.42,
    smoothWeight = 0.28,
    alphaThreshold = 120,
    unitScale,
    verticalScale,
    smoothCreaseCos = 0.72,
  } = cfg;

  const gw = w + 2;
  const gh = h + 2;
  const scan = precomputed || extractSliceMasks(rgbaData, imgW, meta, alphaThreshold);
  const { sliceMasks, sliceHasPixels, minX, maxX, minZ, maxZ, minY, maxY } = scan;

  if (maxX < minX || maxY < minY) {
    const empty = new THREE.BufferGeometry();
    return { geometry: empty, size: { x: 0, y: 0, z: 0 }, triangles: 0, layerGroups: 0 };
  }

  // Tâm lưới đã đệm (+1)
  const centerX = (minX + maxX) * 0.5 + 1.0;
  const centerZ = (minZ + maxZ) * 0.5 + 1.0;
  const baseLayer = minY;
  const sliceStepY = spacing * verticalScale * unitScale;

  const positions = [];
  const normals = [];
  const colors = [];

  const groupGrid = new Uint8Array(gw * gh);
  const groupRgb = new Uint8Array(gw * gh * 3);
  const topGrid = new Uint8Array(gw * gh);
  const topRgb = new Uint8Array(gw * gh * 3);
  const voteCounts = new Uint16Array(w * h);
  const fallbackColor = palette.entries[0];

  // Tạo danh sách các nhóm lát
  let groups;
  if (legacyS3) {
    groups = [];
    for (let lStart = minY; lStart <= maxY; lStart += groupSize) {
      groups.push({ lStart, lEnd: Math.min(maxY, lStart + groupSize - 1) });
    }
  } else {
    groups = groupSlicesByIoU(sliceMasks, sliceHasPixels, minY, maxY, iouThreshold);
    if (minSpan > 1 && groups.length > 1) {
      const merged = [];
      let cur = { ...groups[0] };
      for (let i = 1; i < groups.length; i++) {
        if (cur.lEnd - cur.lStart + 1 < minSpan) {
          cur.lEnd = groups[i].lEnd;
        } else {
          merged.push(cur);
          cur = { ...groups[i] };
        }
      }
      merged.push(cur);
      groups = merged;
    }
  }

  let layerGroups = 0;

  function pushVert(vx, vy, vz, nx, ny, nz, col, shade) {
    positions.push(vx, vy, vz);
    normals.push(nx, ny, nz);
    colors.push(
      Math.min(1, col.lr * shade),
      Math.min(1, col.lg * shade),
      Math.min(1, col.lb * shade),
    );
  }

  for (let gi = 0; gi < groups.length; gi++) {
    const { lStart, lEnd } = groups[gi];
    const spanLen = lEnd - lStart + 1;
    groupGrid.fill(0);

    let filledCount = 0;
    let sumR = 0, sumG = 0, sumB = 0;

    if (legacyS3) {
      // S3 cũ: hợp tất cả pixel trong nhóm 1–3 lát
      for (let layer = lStart; layer <= lEnd; layer++) {
        if (!sliceHasPixels[layer]) continue;
        const ox = layer * w;
        for (let z = 0; z < h; z++) {
          for (let x = 0; x < w; x++) {
            const pIdx = (z * imgW + (ox + x)) * 4;
            if (rgbaData[pIdx + 3] >= alphaThreshold) {
              const gIdx = (z + 1) * gw + (x + 1);
              if (groupGrid[gIdx] === 0) filledCount++;
              groupGrid[gIdx] = 1;
              const r = rgbaData[pIdx];
              const g = rgbaData[pIdx + 1];
              const b = rgbaData[pIdx + 2];
              groupRgb[gIdx * 3] = r;
              groupRgb[gIdx * 3 + 1] = g;
              groupRgb[gIdx * 3 + 2] = b;
              sumR += r;
              sumG += g;
              sumB += b;
            }
          }
        }
      }
    } else {
      // S4: mặt nạ đa số (majority vote) cho khối đùn để biên mượt, không phình do 1 pixel lẻ
      voteCounts.fill(0);
      for (let layer = lStart; layer <= lEnd; layer++) {
        const m = sliceMasks[layer];
        for (let i = 0; i < m.length; i++) {
          if (m[i]) voteCounts[i]++;
        }
      }
      const majorityMin = Math.ceil(spanLen * 0.5);
      for (let z = 0; z < h; z++) {
        const rowOff = z * w;
        for (let x = 0; x < w; x++) {
          if (voteCounts[rowOff + x] >= majorityMin) {
            groupGrid[(z + 1) * gw + (x + 1)] = 1;
            filledCount++;
          }
        }
      }
      // Fallback sang hợp nếu majority rỗng (trường hợp hiếm)
      if (filledCount === 0) {
        for (let z = 0; z < h; z++) {
          const rowOff = z * w;
          for (let x = 0; x < w; x++) {
            if (voteCounts[rowOff + x] > 0) {
              groupGrid[(z + 1) * gw + (x + 1)] = 1;
              filledCount++;
            }
          }
        }
      }

      // Chuẩn bị lưới màu của đúng lát trên cùng (lEnd) cho nắp trên
      topGrid.fill(0);
      const topOx = lEnd * w;
      for (let z = 0; z < h; z++) {
        for (let x = 0; x < w; x++) {
          const pIdx = (z * imgW + (topOx + x)) * 4;
          if (rgbaData[pIdx + 3] >= alphaThreshold) {
            const gIdx = (z + 1) * gw + (x + 1);
            topGrid[gIdx] = 1;
            topRgb[gIdx * 3] = rgbaData[pIdx];
            topRgb[gIdx * 3 + 1] = rgbaData[pIdx + 1];
            topRgb[gIdx * 3 + 2] = rgbaData[pIdx + 2];
          }
        }
      }
    }

    if (filledCount === 0) continue;
    layerGroups++;

    const dominantCol = legacyS3
      ? (mapRgbToPalette(
          Math.round(sumR / filledCount),
          Math.round(sumG / filledCount),
          Math.round(sumB / filledCount),
          palette,
        ) || fallbackColor)
      : findDominantGroupColor(rgbaData, imgW, meta, lStart, lEnd, alphaThreshold, palette, fallbackColor);

    const y0 = (lStart - baseLayer) * sliceStepY;
    const y1 = (lEnd + 1 - baseLayer) * sliceStepY + (legacyS3 ? 0.002 : 0.0);
    const hNorm = (lStart - baseLayer) / Math.max(1, maxY - baseLayer);
    const heightShade = legacyS3 ? (0.94 + 0.07 * hNorm) : 1.0;

    const rawLoops = extractContours(groupGrid, gw, gh);
    if (rawLoops.length === 0) continue;

    // Phân loại vòng ngoài (area > 0) và lỗ (area < 0)
    const outers = [];
    const holes = [];
    for (let i = 0; i < rawLoops.length; i++) {
      const area = signedArea2D(rawLoops[i]);
      if (Math.abs(area) < 0.35) continue;
      const smoothed = smoothClosedLoop(rawLoops[i], smoothWeight);
      const simp = simplifyClosedLoop(smoothed, simplifyEps);
      if (simp.length < 3) continue;
      const simpArea = signedArea2D(simp);
      if (Math.abs(simpArea) < 0.25) continue;
      if (simpArea > 0) {
        outers.push({ pts: simp, area: simpArea, holes: [] });
      } else {
        holes.push({ pts: simp, area: Math.abs(simpArea) });
      }
    }

    // Sắp xếp vòng ngoài theo diện tích tăng dần để gán lỗ vào vòng ngoài nhỏ nhất bao quanh nó
    outers.sort((a, b) => a.area - b.area);
    for (let hi = 0; hi < holes.length; hi++) {
      const hole = holes[hi];
      const probe = hole.pts[0];
      for (let oi = 0; oi < outers.length; oi++) {
        if (pointInPolygon(probe, outers[oi].pts)) {
          outers[oi].holes.push(hole.pts);
          break;
        }
      }
    }

    // Dựng mặt trên, mặt dưới và thành bên cho từng mảng trong khối đùn
    for (let oi = 0; oi < outers.length; oi++) {
      const outer = outers[oi];
      const contourV2 = outer.pts.map(p => new THREE.Vector2(p[0], p[1]));
      const holesV2 = outer.holes.map(hPts => hPts.map(p => new THREE.Vector2(p[0], p[1])));

      let faces;
      try {
        faces = THREE.ShapeUtils.triangulateShape(contourV2, holesV2);
      } catch (_err) {
        faces = [];
      }

      const allPts = outer.pts.slice();
      for (let hi = 0; hi < outer.holes.length; hi++) {
        for (let pi = 0; pi < outer.holes[hi].length; pi++) {
          allPts.push(outer.holes[hi][pi]);
        }
      }

      // Màu nắp trên: S4 lấy từ đúng lát trên cùng (lEnd); S3 lấy từ groupRgb
      const capGrid = legacyS3 ? groupGrid : topGrid;
      const capRgb = legacyS3 ? groupRgb : topRgb;
      const vertColors = allPts.map(p =>
        sampleGroupColor(p[0], p[1], gw, gh, capGrid, capRgb, palette, dominantCol)
      );

      // Mặt trên (+Y) và mặt dưới (-Y)
      const topShade = legacyS3 ? heightShade * 1.02 : 1.0;
      const botShade = legacyS3 ? heightShade * 0.86 : 0.90;
      for (let fi = 0; fi < faces.length; fi++) {
        const [ia, ib, ic] = faces[fi];
        const pa = allPts[ia];
        const pb = allPts[ib];
        const pc = allPts[ic];

        const ax = (pa[0] - centerX) * unitScale;
        const az = (pa[1] - centerZ) * unitScale;
        const bx = (pb[0] - centerX) * unitScale;
        const bz = (pb[1] - centerZ) * unitScale;
        const cx = (pc[0] - centerX) * unitScale;
        const cz = (pc[1] - centerZ) * unitScale;

        const crossY = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
        const ca = vertColors[ia];
        const cb = vertColors[ib];
        const cc = vertColors[ic];
        const bca = legacyS3 ? ca : dominantCol;
        const bcb = legacyS3 ? cb : dominantCol;
        const bcc = legacyS3 ? cc : dominantCol;

        if (crossY >= 0) {
          pushVert(ax, y1, az, 0, 1, 0, ca, topShade);
          pushVert(bx, y1, bz, 0, 1, 0, cb, topShade);
          pushVert(cx, y1, cz, 0, 1, 0, cc, topShade);

          pushVert(ax, y0, az, 0, -1, 0, bca, botShade);
          pushVert(cx, y0, cz, 0, -1, 0, bcc, botShade);
          pushVert(bx, y0, bz, 0, -1, 0, bcb, botShade);
        } else {
          pushVert(ax, y1, az, 0, 1, 0, ca, topShade);
          pushVert(cx, y1, cz, 0, 1, 0, cc, topShade);
          pushVert(bx, y1, bz, 0, 1, 0, cb, topShade);

          pushVert(ax, y0, az, 0, -1, 0, bca, botShade);
          pushVert(bx, y0, bz, 0, -1, 0, bcb, botShade);
          pushVert(cx, y0, cz, 0, -1, 0, bcc, botShade);
        }
      }

      // Thành bên (side walls) cho vòng ngoài và các lỗ
      const wallLoops = [outer.pts, ...outer.holes];
      for (let li = 0; li < wallLoops.length; li++) {
        const loop = wallLoops[li];
        const len = loop.length;
        if (len < 3) continue;

        // Tính trước pháp tuyến từng cạnh để làm trơn ở góc cong nhẹ (S4)
        const edgeNormals = new Array(len);
        for (let i = 0; i < len; i++) {
          const p0 = loop[i];
          const p1 = loop[(i + 1) % len];
          const dx = p1[0] - p0[0];
          const dz = p1[1] - p0[1];
          const edgeLen = Math.hypot(dx, dz);
          edgeNormals[i] = edgeLen > 1e-5 ? [dz / edgeLen, -dx / edgeLen] : [0, 1];
        }

        const sideShade = legacyS3 ? heightShade * 0.96 : 1.0;

        for (let i = 0; i < len; i++) {
          const p0 = loop[i];
          const p1 = loop[(i + 1) % len];
          const dx = p1[0] - p0[0];
          const dz = p1[1] - p0[1];
          const edgeLen = Math.hypot(dx, dz);
          if (edgeLen < 1e-5) continue;

          const curN = edgeNormals[i];
          let n0x = curN[0], n0z = curN[1];
          let n1x = curN[0], n1z = curN[1];

          if (!legacyS3) {
            const prevN = edgeNormals[(i - 1 + len) % len];
            const nextN = edgeNormals[(i + 1) % len];
            if (prevN[0] * curN[0] + prevN[1] * curN[1] > smoothCreaseCos) {
              const sx = prevN[0] + curN[0];
              const sz = prevN[1] + curN[1];
              const sl = Math.hypot(sx, sz) || 1;
              n0x = sx / sl;
              n0z = sz / sl;
            }
            if (nextN[0] * curN[0] + nextN[1] * curN[1] > smoothCreaseCos) {
              const sx = nextN[0] + curN[0];
              const sz = nextN[1] + curN[1];
              const sl = Math.hypot(sx, sz) || 1;
              n1x = sx / sl;
              n1z = sz / sl;
            }
          }

          // S4: mặt bên của cả khối tô MỘT màu duy nhất (dominantCol); S3: lấy mẫu từng cạnh
          let wallCol = dominantCol;
          if (legacyS3) {
            const mx = (p0[0] + p1[0]) * 0.5 - curN[0] * 0.45;
            const mz = (p0[1] + p1[1]) * 0.5 - curN[1] * 0.45;
            wallCol = sampleGroupColor(mx, mz, gw, gh, groupGrid, groupRgb, palette, dominantCol);
          }

          const x0 = (p0[0] - centerX) * unitScale;
          const z0 = (p0[1] - centerZ) * unitScale;
          const x1 = (p1[0] - centerX) * unitScale;
          const z1 = (p1[1] - centerZ) * unitScale;

          // 2 tam giác CCW hướng ra ngoài
          pushVert(x0, y0, z0, n0x, 0, n0z, wallCol, sideShade);
          pushVert(x0, y1, z0, n0x, 0, n0z, wallCol, sideShade);
          pushVert(x1, y1, z1, n1x, 0, n1z, wallCol, sideShade);

          pushVert(x0, y0, z0, n0x, 0, n0z, wallCol, sideShade);
          pushVert(x1, y1, z1, n1x, 0, n1z, wallCol, sideShade);
          pushVert(x1, y0, z1, n1x, 0, n1z, wallCol, sideShade);
        }
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  const triangles = Math.floor(positions.length / 9);
  const size = {
    x: (maxX - minX + 1) * unitScale,
    y: (maxY - minY + 1) * sliceStepY,
    z: (maxZ - minZ + 1) * unitScale,
  };

  return { geometry, size, triangles, layerGroups };
}

/**
 * Dựng BufferGeometry giấy cắt lớp từ ảnh dải lát (S4: gộp lát liền nhau theo IoU, ngân sách mặc định ≤ 1 500 tam giác).
 */
export function buildStackPaperGeometry(rgbaData, imgW, meta, palette, options = {}) {
  const legacyS3 = Boolean(options.legacyS3);
  const maxTriangles = options.maxTriangles || (legacyS3 ? 4000 : 1500);
  const unitScale = options.unitScale || (1 / Math.max(meta.w, meta.h, 24));
  const verticalScale = options.verticalScale || 1.0;
  const alphaThreshold = options.alphaThreshold || 120;
  let iouThreshold = options.iouThreshold != null ? options.iouThreshold : 0.85;
  let groupSize = options.groupSize || defaultGroupSize(meta.count);
  let simplifyEps = options.simplifyEps != null ? options.simplifyEps : 0.44;
  const smoothWeight = options.smoothWeight != null ? options.smoothWeight : 0.28;

  const scan = extractSliceMasks(rgbaData, imgW, meta, alphaThreshold);

  let res = buildPaperLayersOnce(rgbaData, imgW, meta, palette, {
    legacyS3,
    groupSize,
    iouThreshold,
    simplifyEps,
    smoothWeight,
    alphaThreshold,
    unitScale,
    verticalScale,
  }, scan);

  // Nếu mẫu phức tạp vượt ngân sách tam giác, tăng dần độ giản lược / hạ nhẹ ngưỡng IoU / gộp nhóm mỏng cho tới khi ≤ maxTriangles
  let attempt = 0;
  let minSpan = 1;
  while (res.triangles > maxTriangles && attempt < 12) {
    attempt++;
    res.geometry.dispose();
    if (legacyS3) {
      if (attempt % 2 === 1) simplifyEps += 0.22;
      else groupSize = Math.min(4, groupSize + 1);
    } else if (attempt <= 4) {
      if (attempt % 2 === 1) simplifyEps += 0.22;
      else iouThreshold = Math.max(0.55, Number((iouThreshold - 0.10).toFixed(2)));
    } else {
      minSpan = Math.min(6, minSpan + 1);
      simplifyEps += 0.16;
    }
    res = buildPaperLayersOnce(rgbaData, imgW, meta, palette, {
      legacyS3,
      groupSize,
      iouThreshold,
      minSpan,
      simplifyEps,
      smoothWeight: 0.24,
      alphaThreshold,
      unitScale,
      verticalScale,
    }, scan);
  }

  let trianglesBefore = null;
  let layerGroupsBefore = null;
  if (!legacyS3 && options.computeBefore) {
    const s3GroupSize = defaultGroupSize(meta.count);
    const s3Res = buildPaperLayersOnce(rgbaData, imgW, meta, palette, {
      legacyS3: true,
      groupSize: s3GroupSize,
      simplifyEps: 0.42,
      smoothWeight: 0.28,
      alphaThreshold,
      unitScale,
      verticalScale,
    }, scan);
    trianglesBefore = s3Res.triangles;
    layerGroupsBefore = s3Res.layerGroups;
    s3Res.geometry.dispose();
  }

  return {
    ...res,
    legacyS3,
    iouThreshold,
    groupSize,
    simplifyEps,
    rawSlices: meta.count,
    trianglesBefore,
    layerGroupsBefore,
  };
}

function getSharedStackMaterial() {
  if (!sharedCelMaterial) {
    sharedCelMaterial = createCelMaterial({
      vertexColors: true,
      threshold: 0.14,
      shadowStrength: 0.66,
    });
  }
  return sharedCelMaterial;
}

/**
 * Tải 1 mẫu từ assets/stacks/manifest.json và dựng lưới giấy cắt lớp đã gộp lát theo IoU (có cache).
 * Trả về bản ghi `{ mesh, geometry, material, size, triangles, trianglesBefore, layerGroups, layerGroupsBefore, rawSlices, iouThreshold, meta }`.
 */
export async function loadStackPaperAsset(entryOrId, options = {}) {
  const {
    manifestUrl = DEFAULT_MANIFEST_URL,
    paletteUrl = DEFAULT_PALETTE_URL,
    stackBase = DEFAULT_STACK_BASE,
    legacyS3 = false,
    iouThreshold = 0.85,
    maxTriangles = legacyS3 ? 4000 : 1500,
    targetWidth = null,
    targetHeight = null,
    verticalScale = 1.0,
    computeBefore = false,
  } = options;

  let meta = entryOrId;
  if (typeof entryOrId === 'string') {
    const manifest = await loadStackManifest(manifestUrl);
    meta = manifest.assets.find(a => a.id === entryOrId);
    if (!meta) throw new Error(`Không tìm thấy mẫu sprite stack: ${entryOrId}`);
  }

  const cacheKey = `${meta.id}|${legacyS3 ? 's3' : 's4'}|${iouThreshold}|${maxTriangles}|${verticalScale}|${computeBefore ? 1 : 0}`;
  if (!modelCache.has(cacheKey)) {
    const promise = (async () => {
      const [palette, img] = await Promise.all([
        loadVietnamPalette(paletteUrl),
        loadImage(stackBase + meta.strip),
      ]);

      const cv = document.createElement('canvas');
      cv.width = img.width;
      cv.height = img.height;
      const ctx = cv.getContext('2d', { willReadFrequently: true });
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, 0, 0);
      const { data } = ctx.getImageData(0, 0, cv.width, cv.height);

      // Quy chuẩn hóa đơn vị: chiều lớn nhất trên mặt đáy (w, h) = 1.0 đơn vị (dễ scale theo ô)
      const baseUnit = 1 / Math.max(meta.w, meta.h, 16);
      const built = buildStackPaperGeometry(data, cv.width, meta, palette, {
        legacyS3,
        iouThreshold,
        maxTriangles,
        unitScale: baseUnit,
        verticalScale,
        computeBefore,
      });

      const material = getSharedStackMaterial();
      return {
        ...built,
        material,
        meta,
      };
    })();
    modelCache.set(cacheKey, promise);
  }

  const asset = await modelCache.get(cacheKey);
  const mesh = new THREE.Mesh(asset.geometry, asset.material);
  mesh.name = `stack-paper-${meta.id}`;
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  // Co giãn tự chọn theo chiều rộng đáy hoặc chiều cao mong muốn
  if (targetWidth && asset.size.x > 0) {
    const horizMax = Math.max(asset.size.x, asset.size.z);
    const s = targetWidth / horizMax;
    mesh.scale.setScalar(s);
  } else if (targetHeight && asset.size.y > 0) {
    const s = targetHeight / asset.size.y;
    mesh.scale.setScalar(s);
  }

  return {
    mesh,
    ...asset,
  };
}

/** Giải phóng cache khi đóng trang lab. */
export function clearStackMeshCache() {
  for (const p of modelCache.values()) {
    p.then(asset => {
      if (asset && asset.geometry) asset.geometry.dispose();
    }).catch(() => {});
  }
  modelCache.clear();
  if (sharedCelMaterial) {
    sharedCelMaterial.dispose();
    sharedCelMaterial = null;
  }
}
