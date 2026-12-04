// Lớp quân cờ: mỗi quân là MỘT phần tử sống suốt ván, nằm ngoài #root nên render() không xóa nó.
// Quân trượt giữa các ô bằng transform (Web Animations API), không tính lại bố cục trang.
// Xem docs/HOSTING.md mục 2 (Giai đoạn A).

const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const MAX = 6;

/**
 * `pieceSvg(piece, size)`: quân hình học (dự phòng).
 * `sprite()`: { list, html(list, k), setAnim(el, anim, list, k) } — nhân vật pixel của map; trả list rỗng khi chưa nạp.
 */
const goMode = () => document.body.dataset.layout === 'go';
/** Cạnh bàn của ô i trên bố cục go: -1 cột trái (11–19), 1 cột phải (31–39), 0 hàng trên/dưới và góc. */
export const goSide = i => (i > 10 && i < 20 ? -1 : i > 30 && i < 40 ? 1 : 0);
/**
 * Toạ độ trên trang của một hình chữ nhật trên bàn, bỏ phần camera bám đang phóng (.go-stage có transform,
 * gốc 0 0). Lớp quân được phóng cùng phép biến đổi nên mọi vị trí quân/khối tính ở toạ độ gốc này.
 */
export function toBase(r) {
  const x = r.left + scrollX, y = r.top + scrollY;
  const st = document.querySelector('.go-stage'), tf = st && getComputedStyle(st).transform;
  if (!tf || tf === 'none') return { x, y, w: r.width, h: r.height };
  const m = new DOMMatrixReadOnly(tf), s = m.a || 1, g = st.parentElement.getBoundingClientRect();
  const ax = g.left + scrollX + st.offsetLeft, ay = g.top + scrollY + st.offsetTop;
  return { x: ax + (x - ax - m.e) / s, y: ay + (y - ay - m.f) / s, w: r.width / s, h: r.height / s };
}
// Tư thế co giãn: bình thường, bẹp (nhún / chạm đất), dãn (đang bay)
const S1 = 'scale(1, 1)', SQ = 'scale(1.2, 0.8)', ST = 'scale(0.88, 1.14)';
const SETTLE = [{ transform: SQ }, { transform: 'scale(0.95, 1.06)', offset: 0.5 }, { transform: S1 }];
/** Khung co giãn cho n bước nhảy liên tiếp (offset theo cả đoạn). */
function hopFrames(n) {
  const f = [];
  for (let k = 0; k < n; k++) {
    const at = t => (k + t) / n;
    f.push({ offset: at(0), transform: k ? SQ : S1 }, { offset: at(0.12), transform: SQ }, { offset: at(0.32), transform: ST },
      { offset: at(0.5), transform: S1 }, { offset: at(0.8), transform: ST }, { offset: at(0.96), transform: SQ });
  }
  f.push({ offset: 1, transform: SQ });
  return f;
}

export function createPieces({ pieceSvg, sprite }) {
  const layer = document.createElement('div');
  layer.className = 'pieces-layer';
  layer.setAttribute('aria-hidden', 'true');
  document.body.append(layer);
  // Khối 3D trên bàn (bố cục go) ở chung lớp với quân để xếp trước–sau theo chân trên màn hình (painter's order):
  // vật nào thấp hơn trên màn hình thì gần người nhìn hơn, vẽ đè lên. Lớp con này không tạo stacking context riêng.
  const objs = document.createElement('div');
  objs.className = 'objs-layer';
  layer.append(objs);
  const els = new Map(); // seat → { el, piece, size, list, emote }

  /** Vị trí trên trang của ô i (null nếu chưa có bàn cờ). `spot`: chỗ dành cho quân (span .pieces trong ô). */
  function box(i) {
    const t = document.querySelector(`.board [data-tile="${i}"]`);
    if (!t) return null;
    const r = toBase(t.getBoundingClientRect()), s = t.querySelector('.pieces');
    const q = s && toBase(s.getBoundingClientRect());
    return { ...r, spot: q && { ...q, corner: t.classList.contains('corner') } };
  }

  /** Cỡ quân theo cỡ ô nhỏ nhất (ô thường). Nhân vật pixel: bội của 8 (16–32px) cho nét đều; quân hình học: 12–20px. */
  function pieceSize(pixel) {
    const b = box(1);
    if (!b) return 16;
    // Bàn 3D (bố cục go): nhân vật đứng nổi trên ô như con rối, to hơn ô (bội 16 để nét pixel đều)
    // Bàn 3D (bố cục go): kiểu sa bàn — người cao khoảng nửa nhà; cảm giác "to" do camera bám quân phóng lên (main.js)
    if (goMode()) return pixel ? Math.max(32, Math.min(64, Math.floor(b.w * 0.8 / 16) * 16)) : Math.max(20, Math.min(32, Math.round(b.w * 0.45)));
    const m = Math.min(b.w, b.h);
    return pixel ? Math.max(16, Math.min(32, Math.floor(m * 0.42 / 8) * 8)) : Math.max(12, Math.min(20, Math.round(m * 0.32)));
  }

  /** Chỗ đứng {x, y, k} của quân `seat` ở ô i (k: hệ số co), xếp cùng các quân khác trong ô. */
  function slot(i, seat, pos, players, size, pixel) {
    const b = box(i);
    if (!b) return null;
    const here = players.map((p, k) => k).filter(k => !players[k].out && pos[k] === i);
    if (!here.includes(seat)) here.push(seat);
    if (goMode()) {
      // chân đặt ở 2/3 ô, nhiều người cùng ô thì đứng so le, gối nhau nửa thân
      const n = here.length, j = here.indexOf(seat), spread = size * 0.4;
      // Ô chia đường / lô (cùng quy ước với khối 3D trong main.js `lotOf`): hàng trên/dưới thì lô ở nửa xa camera,
      // người đứng trên đường ở mép gần; cột trái/phải thì lô ở phía ngoài bàn, người đứng cạnh, phía trong.
      const side = goSide(i), cx = side ? b.x + b.w * (side < 0 ? 0.7 : 0.3) : b.x + b.w / 2;
      const fy = side ? 0.8 : 0.88;
      return { x: cx - size / 2 + (j - (n - 1) / 2) * spread, y: b.y + b.h * fy - size + (j % 2) * size * 0.06, k: 1 };
    }
    const sp = b.spot;
    // Vùng cho quân: dải .pieces (U7). Góc: dải cao 0 ở mép dưới, quân xếp lên trên tới nửa ô.
    let area = sp
      ? (sp.corner && sp.h < size ? { x: sp.x, y: sp.y + sp.h - b.h * 0.45, w: sp.w, h: b.h * 0.45, bottom: true } : { ...sp, bottom: sp.corner })
      : { x: b.x, y: b.y, w: b.w, h: b.h };
    // Dải có thể tràn ra ngoài ô (ô cạnh dọc thấp hơn dải): chỉ dùng phần nằm trong ô.
    area = clipTo(area, b);
    const min = pixel ? 16 : 10;
    if (area.h < min) area = { ...area, y: b.y + b.h - min - 2, h: min, bottom: true };
    return layoutSlots(here.length, area, size, pixel)[here.indexOf(seat)];
  }

  function ensure(seat, piece, size) {
    let o = els.get(seat);
    if (!o) {
      const el = document.createElement('div');
      el.className = 'pc';
      el.dataset.seat = seat;
      layer.append(el);
      o = { el, piece: -1, size: 0 };
      els.set(seat, o);
    }
    const list = sprite ? sprite().list : [];
    if (o.piece !== piece || o.size !== size || o.list !== list) {
      const html = list[piece] && sprite().html(list, piece);
      // .pc-body: lớp co giãn (squash & stretch) gốc ở chân, tách khỏi .sprite (đã dùng transform để lật trái/phải)
      o.el.innerHTML = `<span class="pc-body">${html || pieceSvg(piece, size, false)}</span>`;
      o.body = o.el.firstElementChild;
      o.sp = html ? o.el.querySelector('.sprite') : null;
      if (o.sp) {
        // cỡ khung theo ô (sprite.js chỉ nhận hệ số nguyên)
        o.sp.style.setProperty('--frame', size + 'px');
        // lưới sheet suy ra từ anims như src/render/sprite.js (A11: 6×6, sheet cũ 4×4)
        const all = Object.values(list[piece].anims || {}).filter(Array.isArray);
        const cols = Math.max(4, ...all.map(a => a[1])), rows = Math.max(4, ...all.map(a => a[0] + 1));
        o.sp.style.setProperty('--sheet-width', size * cols + 'px');
        o.sp.style.setProperty('--sheet-height', size * rows + 'px');
      }
      o.piece = piece; o.size = size; o.list = list;
    }
    return o;
  }

  /** Bảng tên dưới chân (chỉ hiện ở bố cục go) và đánh dấu quân của mình / người đang tới lượt. */
  function tag(o, text, mine, turn) {
    let t = o.el.querySelector('.pc-tag');
    if (!t) { t = document.createElement('span'); t.className = 'pc-tag'; o.el.append(t); }
    if (t.textContent !== text) t.textContent = text;
    o.el.classList.toggle('me', mine);
    o.el.classList.toggle('turn', turn);
  }

  /** Đổi hoạt ảnh (idle/walk/happy/sad) và hướng nhìn của nhân vật. Quân hình học thì bỏ qua. */
  function pose(o, anim, flip) {
    if (!o.sp) return;
    sprite().setAnim(o.sp, anim, o.list, o.piece);
    if (flip != null) o.sp.style.setProperty('--flip', flip ? -1 : 1);
  }

  const tf = p => `translate(${p.x}px, ${p.y}px) scale(${p.k ?? 1})`;
  /** Độ sâu theo chân quân: cùng thang với khối 3D (toạ độ y đáy trên trang). */
  const depth = (el, p) => { el.style.zIndex = String(Math.round(p.y + (p.size || el.offsetHeight || 0))); };
  const place = (el, p) => { el.style.transform = tf(p); depth(el, p); };

  /**
   * Đặt mọi quân đúng chỗ, không hoạt ảnh. Gọi sau mỗi render() và khi đổi kích thước.
   * `me`: ghế của máy này (mũi tên + nhãn "BẠN"); chơi một máy thì là người đang tới lượt.
   */
  function sync(S, pos, { me = null } = {}) {
    const onBoard = S && document.querySelector('.board');
    layer.hidden = !onBoard;
    if (!onBoard) return;
    const pixel = !!(sprite && sprite().list.length);
    const size = pieceSize(pixel);
    const at = pos || S.players.map(p => p.pos);
    S.players.forEach((p, k) => {
      const o = ensure(k, p.piece, size);
      o.el.hidden = !!p.out;
      tag(o, k === me ? 'BẠN' : p.name, k === me, k === S.turn);
      if (o.anim) return; // đang chạy hoạt ảnh: để yên
      const s = slot(at[k], k, at, S.players, size, !!o.sp);
      if (s) place(o.el, s);
    });
    for (const [k, o] of els) if (k >= S.players.length) { o.el.remove(); els.delete(k); }
    xray();
  }

  /** Quân `seat` đi bộ qua từng ô của `path`, mỗi bước nhảy nhẹ. Trả Promise khi tới nơi. */
  async function walk(S, pos, seat, path, stepMs) {
    const o = els.get(seat);
    if (!o || !path.length || !document.querySelector('.board')) return;
    const size = o.size, at = pos.slice(), px = !!o.sp;
    const pts = [slot(at[seat], seat, at, S.players, size, px)];
    for (const i of path) { at[seat] = i; pts.push(slot(i, seat, at, S.players, size, px)); }
    if (pts.some(p => !p)) return;
    const end = pts[pts.length - 1];
    if (reduced()) { place(o.el, end); return; }
    const lift = Math.round(size * (o.sp ? 0.2 : 0.45));
    // các đoạn liên tiếp cùng hướng ngang (đi sang trái thì nhân vật quay mặt sang trái)
    const runs = [];
    let face = null;
    for (let s = 0; s < pts.length - 1; s++) {
      const dx = pts[s + 1].x - pts[s].x, f = dx < 0 ? true : dx > 0 ? false : face;
      if (!runs.length || f !== face) runs.push({ face: f, from: s, to: s + 1 }); else runs[runs.length - 1].to = s + 1;
      face = f;
    }
    pose(o, 'walk');
    for (const r of runs) {
      const n = r.to - r.from, frames = [], last = pts[r.to];
      pose(o, 'walk', !!r.face);
      for (let s = r.from; s < r.to; s++) {
        const a = pts[s], b = pts[s + 1], k = s - r.from;
        frames.push({ offset: k / n, transform: tf(a), easing: 'ease-out' });
        frames.push({ offset: (k + 0.5) / n, transform: tf({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - lift, k: Math.max(a.k, b.k) }), easing: 'ease-in' });
      }
      frames.push({ offset: 1, transform: tf(last) });
      squash(o, hopFrames(n), n * stepMs);
      // thứ tự trước–sau đổi theo ô đang tới (giữa mỗi bước nhảy, lúc quân ở trên cao)
      const steps = [];
      for (let s = r.from + 1; s <= r.to; s++) steps.push(setTimeout(() => { depth(o.el, { ...pts[s], size }); xray(); }, (s - r.from - 0.5) * stepMs));
      await run(o, frames, n * stepMs, last);
    }
    xray();
    pose(o, 'idle');
    squash(o, SETTLE, 260);
  }

  /**
   * Co giãn thân nhân vật (nguyên tắc hoạt hình: nhún trước khi nhảy, dãn khi bay, bẹp khi chạm đất).
   * Chạy song song với hoạt ảnh vị trí, không chặn luồng.
   */
  function squash(o, frames, duration) {
    if (!o.body || reduced()) return;
    o.body.animate(frames, { duration, easing: 'linear' });
  }

  /** Nhân vật vui (`happy`) hoặc buồn (`sad`) một lúc rồi đứng yên lại. Không chặn luồng game. */
  function emote(seat, anim, ms = 1400) {
    const o = els.get(seat);
    if (!o || !o.sp || reduced()) return;
    clearTimeout(o.emote);
    pose(o, anim);
    o.emote = setTimeout(() => { if (!o.anim) pose(o, 'idle'); }, ms);
  }

  /** Bay thẳng tới ô `to` (vé máy bay, vào Tù, thẻ dịch chuyển): vòng cung và phóng to ở giữa. */
  async function jump(S, pos, seat, to, ms = 520) {
    const o = els.get(seat);
    if (!o || !document.querySelector('.board')) return;
    const at = pos.slice();
    const px = !!o.sp;
    const a = slot(at[seat], seat, at, S.players, o.size, px);
    at[seat] = to;
    const b = slot(to, seat, at, S.players, o.size, px);
    if (!a || !b) return;
    if (reduced()) { place(o.el, b); return; }
    const mid = tf({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - o.size * 2, k: 1.6 });
    // nhún lấy đà trước khi bay
    squash(o, [{ transform: S1 }, { transform: SQ, offset: 0.7 }, { transform: S1 }], 160);
    await new Promise(r => setTimeout(r, 120));
    squash(o, [{ transform: SQ }, { transform: ST, offset: 0.2 }, { transform: S1, offset: 0.5 }, { transform: ST, offset: 0.85 }, { transform: SQ, offset: 0.97 }, { transform: S1 }], ms);
    await run(o, [{ transform: tf(a), easing: 'ease-out' }, { transform: mid, offset: 0.5, easing: 'ease-in' }, { transform: tf(b) }], ms, b);
    squash(o, SETTLE, 260);
  }

  async function run(o, frames, duration, end) {
    o.el.classList.add('moving');
    place(o.el, end); // giá trị cuối; hoạt ảnh phủ lên trong lúc chạy
    o.anim = o.el.animate(frames, { duration, easing: 'linear' });
    try { await o.anim.finished; } catch { /* bị hủy */ }
    o.anim = null;
    o.el.classList.remove('moving');
  }

  /** Bong bóng biểu cảm trên đầu quân `seat` trong 2 giây (P5). */
  function bubble(seat, src, label) {
    const o = els.get(seat);
    if (!o || o.el.hidden) return;
    const b = document.createElement('span');
    b.className = 'social-bubble';
    const img = document.createElement('img');
    img.src = src; img.alt = label || '';
    b.append(img);
    o.el.append(b);
    setTimeout(() => b.remove(), 2000);
  }

  function clear() { for (const o of els.values()) { clearTimeout(o.emote); o.el.remove(); } els.clear(); layer.hidden = true; }

  /** Thay các khối 3D (chuỗi HTML, mỗi khối có z-index = y đáy). */
  function setObjects(html) { if (objs.innerHTML !== html) objs.innerHTML = html; xray(); }

  /**
   * Nhìn xuyên: khối 3D nào đứng trước (gần camera hơn) và che quá 1/4 một quân thì mờ đi,
   * để không bao giờ mất dấu quân sau một ngôi nhà.
   */
  function xray() {
    const list = objs.children;
    if (!list.length) return;
    const ps = [...els.values()].filter(o => !o.el.hidden).map(o => ({ z: +o.el.style.zIndex || 0, r: o.el.getBoundingClientRect() }));
    for (const t of list) {
      const z = +t.style.zIndex || 0, b = t.firstElementChild && t.firstElementChild.getBoundingClientRect();
      if (!b) continue;
      const hit = ps.some(({ z: pz, r }) => {
        if (pz >= z) return false;
        const w = Math.min(r.right, b.right) - Math.max(r.left, b.left), h = Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top);
        return w > 0 && h > 0 && w * h > 0.25 * r.width * r.height;
      });
      t.classList.toggle('xray', hit);
    }
  }

  return { sync, walk, jump, emote, bubble, clear, layer, setObjects, xray };
}

/** Phần của vùng `a` nằm trong khung `b` (cả hai dạng {x, y, w, h}). */
export function clipTo(a, b) {
  const x = Math.max(a.x, b.x), y = Math.max(a.y, b.y);
  return { ...a, x, y, w: Math.max(0, Math.min(a.x + a.w, b.x + b.w) - x), h: Math.max(0, Math.min(a.y + a.h, b.y + b.h) - y) };
}

/**
 * Xếp `n` quân cỡ `base` vào vùng `area` {x, y, w, h, bottom?} mà không tràn ra ngoài (P0).
 * 1. Thử cỡ gốc rồi nhỏ dần (nhân vật pixel: bội của 8, tối thiểu 16; quân hình học: tối thiểu 10)
 *    tới khi lưới đủ chỗ. Mỗi hàng căn giữa; khối căn giữa dải (`bottom`: bám mép dưới, như ô góc).
 * 2. Vẫn chật thì giữ cỡ nhỏ nhất và cho quân gối lên nhau theo chiều ngang.
 * Trả mảng [{x, y, k}] theo thứ tự quân; k = cỡ mới / cỡ gốc (dùng cho scale, gốc biến đổi ở góc trái-trên).
 */
export function layoutSlots(n, area, base, pixel) {
  const gap = 2, out = [];
  if (n <= 0) return out;
  const sizes = [];
  if (pixel) for (let s = base; s >= Math.min(16, base); s -= 8) sizes.push(s);
  else for (let s = base; s >= Math.min(10, base); s -= 2) sizes.push(s);
  // dải thấp hơn cỡ nhỏ nhất (theme không có U7): coi như đủ một hàng cỡ nhỏ nhất
  const W = Math.max(0, area.w), H = Math.max(sizes[sizes.length - 1], area.h);
  let size = sizes[sizes.length - 1], cols = n, stepX = size + gap, stepY = size + gap;
  let fit = false;
  for (const s of sizes) {
    const c = Math.max(1, Math.min(n, Math.floor((W + gap) / (s + gap))));
    const rows = Math.ceil(n / c);
    if (rows * (s + gap) - gap <= H + 1) {
      size = s; cols = c; stepX = stepY = s + gap; fit = true;
      break;
    }
  }
  if (!fit) {
    // Gối lên nhau: số hàng vừa với chiều cao, mỗi hàng dàn đều trong bề ngang.
    const rowsFit = Math.max(1, Math.min(n, Math.floor((H + gap) / (size + gap))));
    cols = Math.ceil(n / rowsFit);
    stepX = cols > 1 ? Math.min(size + gap, Math.max(0, (W - size) / (cols - 1))) : 0;
    stepY = size + gap;
  }
  const rows = Math.ceil(n / cols);
  const blockH = (rows - 1) * stepY + size;
  const y0 = area.bottom ? area.y + H - blockH : area.y + (H - blockH) / 2;
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / cols), c = i % cols;
    const inRow = r === rows - 1 ? n - r * cols : cols;
    const rowW = (inRow - 1) * stepX + size;
    out.push({
      x: Math.round(area.x + (W - rowW) / 2 + c * stepX),
      y: Math.round(y0 + r * stepY),
      k: size / base,
    });
  }
  return out;
}

/** Đồng hồ FPS nhỏ (bật bằng ?fps) để đo độ mượt khi thử. */
export function fpsMeter() {
  const el = document.createElement('div');
  el.className = 'fps';
  document.body.append(el);
  let n = 0, t0 = performance.now(), worst = 0, last = t0;
  const tick = now => {
    n++; worst = Math.max(worst, now - last); last = now;
    if (now - t0 >= 1000) {
      el.textContent = `${Math.round(n * 1000 / (now - t0))} fps · khung chậm nhất ${Math.round(worst)} ms`;
      n = 0; t0 = now; worst = 0;
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
