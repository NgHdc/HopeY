// K7/K9 · Đưa sa bàn three.js (src/render/board3d.js) vào màn chơi thật.
// Canvas được tạo một lần mỗi ván và gắn lại vào .go-stage sau mỗi render() (render() thay innerHTML của #root;
// chuyển nút canvas sang chỗ mới vẫn giữ nguyên ngữ cảnh WebGL). three.js chỉ được nạp khi chế độ là 3D.
import { createFpsGuard } from './gfx.js';

/** 4 màu ghế (khớp assets/3d/palette-vietnam.json `seatColors`, test kiểm). Vòng chân, cờ chủ đất, thẻ người chơi. */
export const SEAT_COLORS = ['#C93A2B', '#22509E', '#EAB22C', '#44A182'];
export const seatColorOf = seat => SEAT_COLORS[((seat % 4) + 4) % 4];

/** Có WebGL không (không nạp three.js). */
export function hasWebGL() {
  try {
    const c = globalThis.document?.createElement('canvas');
    return Boolean(c?.getContext('webgl2') || c?.getContext('webgl'));
  } catch { return false; }
}

/**
 * Xóm lạ: thứ tự ô đã xáo, nhưng ô còn sương thì không đưa gì sang bộ vẽ (kể cả số quận),
 * vì ván trên một máy giữ trạng thái đầy đủ. `fests`: chỉ ô hội làng đã mở, khóa là chỉ số ô gốc như S.xl.fests.
 */
function xomlaFor3d(S) {
  const seen = S.xl.seen.map(Boolean), layout = S.layout.map((o, i) => (seen[i] ? o : -1));
  const fests = Object.fromEntries(Object.entries(S.xl.fests || {}).filter(([o]) => layout.includes(+o)));
  return { layout, seen, fests, xl: { fests } };
}

/** Trạng thái game → dữ liệu sa bàn cần. `pos`: vị trí đang hiển thị (lúc quân đang đi), null = theo S. */
export function viewFor3d(S, pos = null) {
  return {
    map: S.map,
    owner: S.owner || {},
    houses: S.houses || {},
    mort: S.mort || {},
    ...(S.layout && S.xl ? xomlaFor3d(S) : {}),
    players: S.players.map((p, i) => (p.out ? null : { pos: pos?.[i] ?? p.pos, color: seatColorOf(i) })),
  };
}

/** Ô camera nhắm tới: màn hẹp luôn theo ô đang xem/tới lượt; màn rộng chỉ khi game cần nhìn ô (`zoom`), còn lại cả bàn. */
export function focusFor3d({ narrow, turnTile, viewTile = null, zoom = null }) {
  if (narrow) return viewTile ?? turnTile ?? null;
  return zoom ?? null;
}

/** Nhân vật 3D theo quân đã chọn. `avatars`: danh sách nhân vật của map (avatars.json). null = thiếu dữ liệu, dùng mặc định. */
export function rosterFor3d(S, avatars) {
  const ids = S.players.map(p => avatars?.[p.piece]?.id);
  if (!ids.length || ids.some(id => !id)) return null;
  return ids.map(id => ({ id, glb: new URL(`../../assets/avatars/lab/${id}-rigged.glb`, import.meta.url).href }));
}

/** Thời gian tối đa chờ quân đi: tab ẩn hoặc máy quá chậm thì không được giữ ván lại. */
export const walkLimitMs = steps => 1500 + steps * 500;

export function createBoardHost({ onSlow } = {}) {
  let board = null, canvas = null, boardKey = null, walking = null, loading = null, raf = 0, slowSent = false;
  const guard = createFpsGuard();
  function loop(now) {
    raf = requestAnimationFrame(loop);
    if (!slowSent && guard.tick(now)) { slowSent = true; onSlow?.(); }
  }
  async function create(id, roster, key) {
    const mod = await import('../render/board3d.js');
    canvas = document.createElement('canvas');
    canvas.id = 'board3d';
    canvas.setAttribute('aria-label', 'Sa bàn');
    board = mod.createBoard3D(canvas, { map: id, roster: roster || undefined });
    boardKey = key;
    guard.reset(); raf = requestAnimationFrame(loop);
    return board;
  }
  return {
    get board() { return board; },
    get ready() { return Boolean(board); },
    isFor: key => Boolean(board) && boardKey === key,
    /** Nạp (một lần) rồi trả board; `key` (map + nhân vật) đổi thì dựng lại. */
    async ensure(id, roster = null, key = id) {
      while (loading) await loading;
      if (board && boardKey === key) return board;
      if (board) this.dispose();
      loading = create(id, roster, key).finally(() => { loading = null; });
      return loading;
    },
    /** Gắn canvas vào .go-stage hiện tại và đẩy trạng thái mới. */
    sync(S, pos, focus) {
      if (!board || !S) return;
      const st = document.querySelector('.go-stage');
      if (st && canvas.parentElement !== st) st.append(canvas);
      board.update(viewFor3d(S, pos));
      board.focus(focus);
    },
    /** Đi từng ô; resolve khi xong, khi quá giờ, hoặc khi sa bàn bị gỡ giữa chừng (ván không bao giờ đứng). */
    walk(seat, path) {
      if (!board) return Promise.resolve();
      return new Promise(res => {
        const done = () => { clearTimeout(timer); if (walking === done) walking = null; res(); };
        const timer = setTimeout(done, walkLimitMs(path.length));
        walking = done;
        board.moveToken(seat, path, done);
      });
    },
    emote(seat, name) { board?.emote?.(seat, name); },
    /** Khung ô trên màn hình (như getBoundingClientRect), để con dấu / hiệu ứng / biểu cảm bám đúng ô. */
    tileRect(i) {
      if (!board || !canvas?.isConnected) return null;
      const a = board.tileScreen(i), b = board.tileScreen((i + 1) % 40), r = canvas.getBoundingClientRect();
      if (!a || !b) return null;
      const w = Math.max(24, Math.hypot(a.x - b.x, a.y - b.y));
      return { left: r.left + a.x - w / 2, top: r.top + a.y - w / 2, width: w, height: w };
    },
    /** Toạ độ chuột (clientX/Y) → số ô, -1 nếu trượt. */
    pick(clientX, clientY) {
      if (!board || !canvas) return -1;
      const r = canvas.getBoundingClientRect();
      return board.pick(clientX - r.left, clientY - r.top);
    },
    isCanvas: el => Boolean(canvas) && el === canvas,
    dispose() {
      cancelAnimationFrame(raf); raf = 0;
      const stop = walking;
      board?.dispose(); canvas?.remove();
      board = canvas = boardKey = null;
      stop?.();
    },
  };
}
