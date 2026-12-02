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
// Ô hội làng (Xóm lạ): thay vài ô thẻ của map gốc, xem rules.js makeFests.
const FEST_NAMES = { auction: 'Đấu giá kín', baucua: 'Bầu cua', market: 'Đoán giá chợ' };
const FESTS = new Map();
const festTile = kind => {
  if (!FESTS.has(kind)) FESTS.set(kind, Object.freeze({ type: 'fest', kind, name: `Hội làng · ${FEST_NAMES[kind]}`, short: 'Hội', desc: 'Dừng ở đây thì cả xóm cùng chơi một trò, mọi người chọn kín rồi lật cùng lúc.' }));
  return FESTS.get(kind);
};
const derived = new Map();
export const mapOf = S => {
  const base = baseOf(S);
  if (!S || !Array.isArray(S.layout)) return base;
  const fests = (S.xl && S.xl.fests) || {};
  const key = base.id + ':' + S.layout.join(',') + ':' + JSON.stringify(fests);
  let m = derived.get(key);
  if (!m) {
    if (derived.size > 32) derived.clear();
    const tile = i => (i < 0 ? fogTile(-1 - i) : fests[i] ? festTile(fests[i]) : base.tiles[i]);
    m = { ...base, tiles: S.layout.map(tile), base };
    derived.set(key, m);
  }
  return m;
};
