// Danh sách map. Mỗi map: id, name, blurb, terms, districts, tiles (40 ô), decks, hooks.
import { CLASSIC } from './classic.js';
import { VIETNAM } from './vietnam.js';

export const MAPS = { vietnam: VIETNAM, classic: CLASSIC };
export const MAP_IDS = Object.keys(MAPS);
export const DEFAULT_MAP = 'vietnam';
/** Map của một ván. Ván cũ chưa có `map` là bàn gốc. */
const baseOf = S => MAPS[(S && S.map) || 'classic'] || MAPS.classic;
// Chế độ Xóm lạ: S.layout[vị trí] = chỉ số ô gốc của map. Bàn đã xáo được dựng một lần rồi giữ lại,
// nên luật và giao diện đọc `mapOf(S).tiles` như bàn thường.
// Máy khách nhận bàn đã lọc (rules.js `viewFor`): ô còn sương có số âm, -1 - quận (0: không phải đất).
// Ô sương chỉ giữ quận để máy khách tính đúng "đủ quận"; ô sương luôn chưa có chủ.
const FOG = new Map();
const fogTile = d => {
  if (!FOG.has(d)) FOG.set(d, Object.freeze({ type: 'fog', name: 'Ô chưa ai tới', short: '?', ...(d ? { d } : {}) }));
  return FOG.get(d);
};
const derived = new Map();
export const mapOf = S => {
  const base = baseOf(S);
  if (!S || !Array.isArray(S.layout)) return base;
  const key = base.id + ':' + S.layout.join(',');
  let m = derived.get(key);
  if (!m) {
    if (derived.size > 32) derived.clear();
    m = { ...base, tiles: S.layout.map(i => (i >= 0 ? base.tiles[i] : fogTile(-1 - i))), base };
    derived.set(key, m);
  }
  return m;
};
