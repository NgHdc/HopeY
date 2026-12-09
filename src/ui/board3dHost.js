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

/** Trạng thái game → dữ liệu sa bàn cần. `pos`: vị trí đang hiển thị (lúc quân đang đi), null = theo S. */
export function viewFor3d(S, pos = null) {
  return {
    map: S.map,
    owner: S.owner || {},
    houses: S.houses || {},
    players: S.players.map((p, i) => (p.out ? null : { pos: pos?.[i] ?? p.pos, color: seatColorOf(i) })),
  };
}

/** Ô camera nhắm tới: màn hẹp luôn theo ô đang xem/tới lượt; màn rộng chỉ khi game cần nhìn ô (`zoom`), còn lại cả bàn. */
export function focusFor3d({ narrow, turnTile, viewTile = null, zoom = null }) {
  if (narrow) return viewTile ?? turnTile ?? null;
  return zoom ?? null;
}

export function createBoardHost({ onSlow } = {}) {
  let board = null, canvas = null, mapId = null, loading = null, raf = 0, slowSent = false;
  const guard = createFpsGuard();
  function loop(now) {
    raf = requestAnimationFrame(loop);
    if (!slowSent && guard.tick(now)) { slowSent = true; onSlow?.(); }
  }
  async function create(id) {
    const mod = await import('../render/board3d.js');
    canvas = document.createElement('canvas');
    canvas.id = 'board3d';
    canvas.setAttribute('aria-label', 'Sa bàn');
    board = mod.createBoard3D(canvas, { map: id });
    mapId = id;
    guard.reset(); raf = requestAnimationFrame(loop);
    return board;
  }
  return {
    get board() { return board; },
    get ready() { return Boolean(board); },
    /** Nạp (một lần) rồi trả board; gọi lại khi đổi bản đồ thì dựng lại. */
    async ensure(id) {
      if (board && mapId === id) return board;
      if (loading) await loading;
      if (board && mapId === id) return board;
      if (board) this.dispose();
      loading = create(id).finally(() => { loading = null; });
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
    /** Đi từng ô; resolve khi xong. */
    walk(seat, path) {
      return new Promise(res => (board ? board.moveToken(seat, path, res) : res()));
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
      board?.dispose(); canvas?.remove();
      board = canvas = mapId = null;
    },
  };
}
