// K9 · Chọn đồ họa: "3D" (sa bàn three.js) hay "Đơn giản" (bố cục cũ).
// Hàm thuần, không đụng DOM: main.js đọc localStorage / detectWebGL rồi gọi vào đây.

export const GFX_KEY = 'phogiay-gfx';
export const GFX_MODES = ['3d', 'simple'];
export const DEFAULT_GFX = 'simple'; // 0.11.0: 3D còn thử nghiệm, người chơi tự bật
export const MAX_3D_SEATS = 4;       // sa bàn có 4 nhân vật, 4 màu ghế
export const LOW_FPS = 25;      // dưới mức này…
export const LOW_FPS_SECS = 5;  // …liên tục chừng này giây thì gợi ý chuyển sang Đơn giản

const valid = m => GFX_MODES.includes(m);

/** Chế độ dùng thật: tham số URL > lựa chọn đã lưu > mặc định. Không có WebGL thì luôn Đơn giản. */
export function resolveGfx({ param = null, stored = null, webgl = true } = {}) {
  if (!webgl) return 'simple';
  if (valid(param)) return param;
  if (valid(stored)) return stored;
  return DEFAULT_GFX;
}

/**
 * Ván này có lên sa bàn được không. 0.11.x: map Việt Nam và Phố Giấy (U25), ván thường, tối đa 4 người.
 * Xóm lạ (ô xáo, sương) và ván 5–6 người dùng bản Đơn giản.
 */
const MAPS_3D = new Set(['vietnam', 'classic']);
export function supports3d(S, mapId) {
  return Boolean(S) && MAPS_3D.has(mapId) && !S.xl && !Array.isArray(S.layout) && S.players.length <= MAX_3D_SEATS;
}

/** Nhãn nút đổi chế độ (nút nói chế độ sẽ chuyển sang). */
export function gfxToggleLabel(mode, webgl = true) {
  if (!webgl) return null; // không có WebGL: không hiện nút
  return mode === '3d' ? 'Đồ họa: Đơn giản' : 'Đồ họa: 3D (thử nghiệm)';
}

/**
 * Canh hình/giây. Gọi tick(now_ms) mỗi khung. Trả true đúng một lần khi
 * hình/giây trung bình mỗi giây đều < LOW_FPS suốt LOW_FPS_SECS giây liền.
 * Tab bị ẩn (khoảng cách khung > 1 s) thì đếm lại từ đầu.
 */
export function createFpsGuard({ low = LOW_FPS, secs = LOW_FPS_SECS } = {}) {
  let start = null, last = null, frames = 0, slowSecs = 0, fired = false;
  return {
    tick(now) {
      if (fired) return false;
      if (last != null && now - last > 1000) { start = null; slowSecs = 0; }
      last = now;
      if (start == null) { start = now; frames = 0; return false; }
      frames++;
      if (now - start < 1000) return false;
      const fps = frames * 1000 / (now - start);
      slowSecs = fps < low ? slowSecs + 1 : 0;
      start = now; frames = 0;
      if (slowSecs >= secs) { fired = true; return true; }
      return false;
    },
    reset() { start = last = null; frames = slowSecs = 0; fired = false; },
  };
}
