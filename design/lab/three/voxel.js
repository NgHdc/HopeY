// Chuyển đổi trực tiếp dải lát cắt pixel ngang (assets/stacks/out/*.png) thành lưới voxel 3D BufferGeometry có loại mặt ẩn.
// Mỗi mô hình chỉ tốn đúng 1 draw call, giữ nguyên bảng màu A1 và hình khối của sprite stack gốc.
import * as THREE from '../vendor/three/three.module.js';

const geometryCache = new Map();

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Không tải được lát cắt voxel: ${url}`));
    img.src = url;
  });
}

// 6 hướng mặt của 1 khối voxel (thứ tự đỉnh ngược chiều kim đồng hồ khi nhìn từ ngoài vào)
const FACES = [
  { dir: [1, 0, 0],  shade: 0.96, corners: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]] }, // +X
  { dir: [-1, 0, 0], shade: 0.88, corners: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]] }, // -X
  { dir: [0, 1, 0],  shade: 1.00, corners: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]] }, // +Y (trên)
  { dir: [0, -1, 0], shade: 0.72, corners: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] }, // -Y (đáy)
  { dir: [0, 0, 1],  shade: 0.94, corners: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] }, // +Z
  { dir: [0, 0, -1], shade: 0.86, corners: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]] }, // -Z
];

/**
 * Dựng BufferGeometry voxel từ ảnh dải lát ngang (width = w * count, height = h).
 * Lát z = 0 là tầng đáy, z = count - 1 là tầng đỉnh.
 * Trả về { geometry, size: { x, y, z }, voxelCount, faceCount }.
 */
export async function loadVoxelStrip(url, { w, h, count, voxelSize = 1, verticalScale = 1, alphaThreshold = 120 }) {
  const key = `${url}|${w}|${h}|${count}|${voxelSize}|${verticalScale}`;
  if (geometryCache.has(key)) return geometryCache.get(key);

  const img = await loadImage(url);
  const cv = document.createElement('canvas');
  cv.width = img.width;
  cv.height = img.height;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0);
  const { data } = ctx.getImageData(0, 0, cv.width, cv.height);

  // Lưu mảng đặc trưng voxel: [yLayer][zRow][xCol] -> RGBA hoặc -1 nếu rỗng
  const total = w * h * count;
  const solid = new Uint8Array(total);
  const rgba = new Uint8Array(total * 3);
  const idxOf = (x, y, z) => (y * h + z) * w + x;

  let minX = w, maxX = -1, minY = count, maxY = -1, minZ = h, maxZ = -1;
  let voxelCount = 0;

  for (let layer = 0; layer < count; layer++) {
    const sliceOffsetX = layer * w;
    for (let row = 0; row < h; row++) {
      for (let col = 0; col < w; col++) {
        const px = sliceOffsetX + col;
        const pIdx = (row * cv.width + px) * 4;
        if (data[pIdx + 3] >= alphaThreshold) {
          const vIdx = idxOf(col, layer, row);
          solid[vIdx] = 1;
          rgba[vIdx * 3] = data[pIdx];
          rgba[vIdx * 3 + 1] = data[pIdx + 1];
          rgba[vIdx * 3 + 2] = data[pIdx + 2];
          voxelCount++;
          if (col < minX) minX = col;
          if (col > maxX) maxX = col;
          if (layer < minY) minY = layer;
          if (layer > maxY) maxY = layer;
          if (row < minZ) minZ = row;
          if (row > maxZ) maxZ = row;
        }
      }
    }
  }

  const positions = [];
  const normals = [];
  const colors = [];
  const indices = [];

  const cx = (minX + maxX + 1) / 2;
  const cz = (minZ + maxZ + 1) / 2;
  const baseLayer = minY <= maxY ? minY : 0;
  const tmpColor = new THREE.Color();

  const isFilled = (x, y, z) => {
    if (x < 0 || x >= w || y < 0 || y >= count || z < 0 || z >= h) return false;
    return solid[idxOf(x, y, z)] === 1;
  };

  let vertCursor = 0;
  let faceCount = 0;

  for (let y = minY; y <= maxY; y++) {
    // Khẽ tối ở các lát sát chân công trình tạo độ tiếp đất tự nhiên
    const heightBoost = 0.93 + 0.07 * ((y - baseLayer) / Math.max(1, maxY - baseLayer));
    for (let z = minZ; z <= maxZ; z++) {
      for (let x = minX; x <= maxX; x++) {
        const vIdx = idxOf(x, y, z);
        if (solid[vIdx] !== 1) continue;

        const r = rgba[vIdx * 3] / 255;
        const g = rgba[vIdx * 3 + 1] / 255;
        const b = rgba[vIdx * 3 + 2] / 255;
        tmpColor.setRGB(r, g, b, THREE.SRGBColorSpace);

        for (const face of FACES) {
          const nx = x + face.dir[0];
          const ny = y + face.dir[1];
          const nz = z + face.dir[2];
          if (isFilled(nx, ny, nz)) continue;

          const shade = face.shade * heightBoost;
          const cr = Math.min(1, tmpColor.r * shade);
          const cg = Math.min(1, tmpColor.g * shade);
          const cb = Math.min(1, tmpColor.b * shade);

          for (const [dx, dy, dz] of face.corners) {
            positions.push(
              (x + dx - cx) * voxelSize,
              (y + dy - baseLayer) * voxelSize * verticalScale,
              (z + dz - cz) * voxelSize,
            );
            normals.push(face.dir[0], face.dir[1], face.dir[2]);
            colors.push(cr, cg, cb);
          }

          indices.push(
            vertCursor, vertCursor + 1, vertCursor + 2,
            vertCursor, vertCursor + 2, vertCursor + 3,
          );
          vertCursor += 4;
          faceCount++;
        }
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  const size = {
    x: (maxX - minX + 1) * voxelSize,
    y: (maxY - minY + 1) * voxelSize * verticalScale,
    z: (maxZ - minZ + 1) * voxelSize,
  };

  const result = { geometry, size, voxelCount, faceCount };
  geometryCache.set(key, result);
  return result;
}
