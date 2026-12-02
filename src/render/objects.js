import { frameFor, stackLayout } from './stack.js';
import { installGround } from './ground.js';

if (typeof document !== 'undefined') installGround();

const maps = new Map();
const manifestUrl = new URL('../../assets/stacks/manifest.json', import.meta.url);

/** Nạp mô tả sprite baked. Chỉ map Dải đất có địa danh G8. */
export async function loadObjects(mapId, { manifest } = {}) {
  const key = String(mapId);
  if (maps.has(key) && !manifest) return maps.get(key);
  if (!manifest) {
    const response = await fetch(manifestUrl);
    if (!response.ok) throw new Error(`Không tải được vật thể: ${response.status}`);
    manifest = await response.json();
  }
  if (!Array.isArray(manifest.assets)) throw new TypeError('Manifest cần mảng assets');
  const tiles = new Map(), houses = new Map();
  if (key === 'vietnam') for (const entry of manifest.assets) {
    if (!entry.baked || !Number.isInteger(entry.frameW) || !Number.isInteger(entry.frameH)) continue;
    // nhà đã cải tạo (A14) có khóa riêng 'r<cấp>' để không đè bản thường cùng cấp
    if (entry.kind === 'house' && Number.isInteger(entry.level)) houses.set(entry.renovated ? `r${entry.level}` : entry.level, entry);
    else for (const tile of entry.tiles ?? (Number.isInteger(entry.tile) ? [entry.tile] : [])) tiles.set(tile, entry);
  }
  const index = { tiles, houses };
  maps.set(key, index);
  return index;
}

/** Một sprite có đáy giữa tại (0,0) của phần tử chứa nó. */
export function objectHtml({ tile, houses = 0, owner = -1, angle = 0, scale = 1, mapId = 'vietnam', renovated = false } = {}) {
  const index = maps.get(mapId);
  if (!index || !Number.isInteger(tile)) return '';
  const lv = Math.min(5, houses);
  const entry = houses > 0 && owner >= 0 ? (renovated && index.houses.get(`r${lv}`)) || index.houses.get(lv) : index.tiles.get(tile);
  if (!entry || !Number.isFinite(scale) || scale <= 0) return '';
  const frame = frameFor(angle);
  const layout = stackLayout(entry.w, entry.h, entry.count, entry.squash, entry.spacing);
  const url = new URL(entry.baked, manifestUrl).href;
  const width = entry.frameW * scale, height = entry.frameH * scale;
  const baseY = layout.baseY * scale;
  return `<span class="obj3d" data-asset="${entry.id}" data-frame="${frame}" style="--obj-w:${width}px;--obj-h:${height}px;--obj-base:${baseY}px;--obj-x:${-frame * width}px;--obj-sheet:${16 * width}px;--obj-image:url('${url}')"></span>`;
}

/** Chỉ vẽ màn sương theo vị trí; tuyệt đối không chép dữ liệu ô vào HTML. */
export function fogHtml(tile, { scale = 2, mapId = 'vietnam', clearing = false } = {}) {
  const i = typeof tile === 'number' ? tile : tile?.tile;
  if (!Number.isInteger(i) || i < 0 || i > 39 || !Number.isFinite(scale) || scale <= 0) return '';
  const vertical = (i > 10 && i < 20) || (i > 30 && i < 40);
  const suffix = mapId === 'classic' ? '-classic' : '';
  const width = (clearing ? 32 : vertical ? 24 : 32) * scale;
  const height = (clearing ? 32 : vertical ? 32 : 24) * scale;
  const file = clearing ? `fog-clear${suffix}.png` : `fog-tile-${vertical ? 'v' : 'h'}${suffix}.png`;
  const url = new URL(`../../assets/xomla/fog/${file}`, import.meta.url).href;
  return `<span class="obj-fog${clearing ? ' clearing' : ''}" data-fog="${i}" style="--fog-w:${width}px;--fog-h:${height}px;--fog-sheet:${clearing ? width * 3 : width}px;--fog-image:url('${url}')"></span>`;
}
