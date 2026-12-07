// Số phiên bản. Quy tắc tăng số: docs/RELEASE.md mục 1.
export const APP_VERSION = '0.10.0';
// Tăng khi đổi định dạng tin nhắn giữa các máy → khác số thì không vào chung phòng.
export const PROTOCOL_VERSION = 7; // 0.10: lệ làng (action claim, S.xl.customs chỉ gửi tên)
// Tăng khi đổi cấu trúc trạng thái ván đã lưu → viết thêm bước trong migrate().
export const SCHEMA_VERSION = 5;

/** Nâng trạng thái ván cũ lên SCHEMA_VERSION hiện tại. Trả về null nếu không đọc được. */
export function migrate(state) {
  if (!state || typeof state !== 'object' || !Array.isArray(state.players)) return null;
  const v = state.schemaVersion || 0;
  if (v > SCHEMA_VERSION) return null; // ván của bản mới hơn: bản này không mở được
  // v0 (bản 0.2.x) → v1: thêm schemaVersion, rng, opts
  if (v < 1) {
    state.schemaVersion = 1;
    if (typeof state.rng !== 'number') state.rng = (Math.random() * 2 ** 32) >>> 0;
    if (!state.opts) state.opts = {};
  }
  // v1 (0.3.x) → v2: thêm thống kê cho màn hình kết thúc ván
  if (state.schemaVersion < 2) {
    const n = state.players.length;
    state.stats = { rent: Array(n).fill(0), lands: {}, jails: Array(n).fill(0), worth: [state.players.map(p => p.money ?? 0)], outRound: state.players.map(p => (p.out ? state.round || 1 : null)) };
    state.schemaVersion = 2;
  }
  // v2 (0.4.x) → v3: nhiều map (ván cũ là bàn gốc), vé giảm giá, phase lựa chọn, cơ chế ẩn
  if (state.schemaVersion < 3) {
    if (!state.map) state.map = 'classic';
    state.players.forEach(p => { if (typeof p.discount !== 'number') p.discount = 0; });
    if (!('choice' in state)) state.choice = null;
    if (!('gamble' in state)) state.gamble = null;
    if (!state.secret) state.secret = {};
    if (!state.decks) state.decks = {};
    state.schemaVersion = 3;
  }
  // v3 (0.8.x) → v4: cải tạo nhà, hội làng (Xóm lạ)
  if (state.schemaVersion < 4) {
    if (!state.reno) state.reno = {};
    if (!('fest' in state)) state.fest = null;
    state.schemaVersion = 4;
  }
  // v4 (0.9.x) → v5: lệ làng trong Xóm lạ (ván cũ không có lệ)
  if (state.schemaVersion < 5) {
    const x = state.xl;
    if (x && !x.customs) Object.assign(x, { customs: [], fund: 0, notes: {}, claims: state.players.map(() => 0), claimed: false, again: false });
    state.schemaVersion = 5;
  }
  return state;
}
