// U14: một mặt đất pixel liền vành. Không phụ thuộc engine hay DOM trong hàm vẽ.
const DISTRICT = ['#86a866', '#91ad79', '#a8b875', '#97b38a', '#8eab7b', '#b5b477', '#8eb18d', '#a2b27c'];
const PALETTES = {
  vietnam: { soil: '#70553d', edge: '#493a30', path: '#d4ad75', pathLight: '#e6c998', fog: '#a6aa9b' },
  classic: { soil: '#695445', edge: '#433b37', path: '#c9a782', pathLight: '#e3c6a1', fog: '#a5aaa1' },
};
export const GROUND_KINDS = Object.freeze({ prop: 'district', station: 'stone', util: 'concrete', tax: 'brick', card: 'square', corner: 'plaza', fest: 'square' });

export function groundKind(tile, hidden = false) {
  if (hidden) return 'fog';
  return GROUND_KINDS[tile?.type] || 'square';
}

const rectFor = (i, size) => {
  const unit = size / 12, corner = unit * 1.5;
  const axis = n => n === 0 ? 0 : n === 10 ? size - corner : corner + (n - 1) * unit;
  const span = n => n === 0 || n === 10 ? corner : unit;
  let x, y;
  if (i <= 10) { x = 10 - i; y = 10; }
  else if (i <= 20) { x = 0; y = 20 - i; }
  else if (i <= 30) { x = i - 20; y = 0; }
  else { x = 10; y = i - 30; }
  return { x: axis(x), y: axis(y), w: span(x), h: span(y) };
};
const hash = (x, y, salt = 0) => ((x * 73856093) ^ (y * 19349663) ^ (salt * 83492791)) >>> 0;
const colorFor = (kind, tile, palette) => ({
  district: DISTRICT[((Number(tile?.d) || 1) - 1) % 8], stone: '#9ba39a',
  concrete: '#b2ada0', brick: '#b27762', square: '#c1a789', plaza: '#c6b597', fog: palette.fog,
})[kind];

/** Vẽ đúng một lần cho mỗi thay đổi trạng thái. w/h là kích thước bitmap, không phải CSS pixel. */
export function drawGround(ctx2d, { tiles, layout, seen, w, h, palette = 'vietnam' }) {
  if (!ctx2d || !Array.isArray(tiles) || !w || !h) return [];
  const p = typeof palette === 'string' ? (PALETTES[palette] || PALETTES.vietnam) : palette;
  const size = Math.min(w, h), rects = layout?.rects || tiles.map((_, i) => rectFor(i, size));
  const kinds = tiles.map((tile, i) => groundKind(tile, seen ? !!seen[i] === false : !!tile?.hidden));
  ctx2d.clearRect(0, 0, w, h);
  ctx2d.fillStyle = p.soil; ctx2d.fillRect(0, 0, size, size);
  for (let i = 0; i < Math.min(40, tiles.length); i++) {
    const { x, y, w: cw, h: ch } = rects[i], color = colorFor(kinds[i], tiles[i], p);
    ctx2d.fillStyle = color;
    ctx2d.fillRect(Math.floor(x), Math.floor(y), Math.ceil(cw), Math.ceil(ch));
    // Hoa văn nhỏ theo vật liệu, giữ cùng bảng màu và tránh nhiễu dày.
    ctx2d.fillStyle = kinds[i] === 'fog' ? '#929d9b' : kinds[i] === 'district' ? '#749960' : '#8b7b70';
    for (let yy = Math.ceil(y + 3); yy < y + ch - 2; yy += 7)
      for (let xx = Math.ceil(x + 3); xx < x + cw - 2; xx += 7)
        if (hash(xx, yy, i) % 3 === 0) ctx2d.fillRect(xx, yy, 2, 1);
  }
  // Dải dither 2–4px qua biên chung: màu của ô sau len vào ô trước.
  for (let i = 0; i < 40; i++) {
    const j = (i + 1) % 40, a = rects[i], b = rects[j];
    if (!a || !b || kinds[i] === kinds[j] && tiles[i]?.d === tiles[j]?.d) continue;
    const ca = colorFor(kinds[i], tiles[i], p), cb = colorFor(kinds[j], tiles[j], p);
    const vertical = Math.abs(a.x + a.w - b.x) < 1 || Math.abs(b.x + b.w - a.x) < 1;
    const horizontal = Math.abs(a.y + a.h - b.y) < 1 || Math.abs(b.y + b.h - a.y) < 1;
    if (vertical) {
      const edge = Math.round(Math.max(a.x, b.x)), lo = Math.ceil(Math.max(a.y, b.y)), hi = Math.floor(Math.min(a.y + a.h, b.y + b.h));
      for (let yy = lo; yy < hi; yy++) for (let dx = -3; dx <= 3; dx++) if (hash(edge + dx, yy) % 5 < 2) { ctx2d.fillStyle = dx < 0 ? cb : ca; ctx2d.fillRect(edge + dx, yy, 1, 1); }
    } else if (horizontal) {
      const edge = Math.round(Math.max(a.y, b.y)), lo = Math.ceil(Math.max(a.x, b.x)), hi = Math.floor(Math.min(a.x + a.w, b.x + b.w));
      for (let xx = lo; xx < hi; xx++) for (let dy = -3; dy <= 3; dy++) if (hash(xx, edge + dy) % 5 < 2) { ctx2d.fillStyle = dy < 0 ? cb : ca; ctx2d.fillRect(xx, edge + dy, 1, 1); }
    }
  }
  const innerStart = Math.round(rects[20].x + rects[20].w);
  ctx2d.clearRect(innerStart, innerStart, size - innerStart * 2, size - innerStart * 2);
  // Đường đi chạy qua tâm 40 phiến; lineJoin/lineCap tạo cua tròn ở góc.
  ctx2d.beginPath();
  rects.forEach((r, i) => { const x = r.x + r.w / 2, y = r.y + r.h / 2; if (!i) ctx2d.moveTo(x, y); else ctx2d.lineTo(x, y); });
  const first = rects[0]; ctx2d.lineTo(first.x + first.w / 2, first.y + first.h / 2);
  ctx2d.lineJoin = 'round'; ctx2d.lineCap = 'round';
  ctx2d.strokeStyle = p.soil; ctx2d.lineWidth = Math.max(7, size / 42); ctx2d.stroke();
  ctx2d.strokeStyle = p.path; ctx2d.lineWidth = Math.max(5, size / 52); ctx2d.stroke();
  ctx2d.setLineDash?.([Math.max(2, size / 105), Math.max(5, size / 47)]);
  ctx2d.strokeStyle = p.pathLight; ctx2d.lineWidth = 1; ctx2d.stroke(); ctx2d.setLineDash?.([]);
  // Đáy ngoài và trong: các dải sắc bậc tạo cảm giác một phiến dày.
  const depth = Math.max(5, Math.round(size / 80));
  ctx2d.fillStyle = p.soil; ctx2d.fillRect(0, size - depth, size, depth);
  ctx2d.fillStyle = p.edge; ctx2d.fillRect(0, size - 2, size, 2);
  const inner = size - innerStart - 1;
  ctx2d.fillStyle = p.soil; ctx2d.fillRect(rects[20].x + rects[20].w, inner, size - 2 * (rects[20].x + rects[20].w), depth);
  ctx2d.fillStyle = p.edge; ctx2d.fillRect(rects[20].x + rects[20].w, inner + depth - 2, size - 2 * (rects[20].x + rects[20].w), 2);
  return kinds;
}

/** Cầu nối UI: MutationObserver chỉ lên lịch sau render; canvas không vẽ mỗi frame. */
export function installGround(root = document) {
  if (typeof document === 'undefined' || !root?.documentElement) return () => {};
  let pending = false, last = '', canvas = null;
  const paint = () => {
    pending = false;
    const board = root.querySelector('.go .board'), holder = board?.parentElement;
    if (!board || !holder) { last = ''; return; }
    const nodes = [...board.querySelectorAll('.tile[data-tile]')];
    if (nodes.length !== 40) return;
    const size = Math.max(1, Math.round(board.clientWidth / 2));
    const tiles = nodes.map(n => ({ type: n.dataset.type, d: Number(n.dataset.d), hidden: n.classList.contains('fog') }));
    const key = `${root.querySelector('.game.go')?.dataset.map}|${size}|${tiles.map(t => `${t.hidden ? 'f' : t.type}:${t.d}`).join(',')}`;
    if (key === last && canvas?.parentElement === holder) return;
    last = key;
    if (!canvas || canvas.parentElement !== holder) { canvas = root.createElement('canvas'); canvas.className = 'ground-canvas'; canvas.setAttribute('aria-hidden', 'true'); holder.insertBefore(canvas, board); }
    canvas.width = size; canvas.height = size;
    drawGround(canvas.getContext('2d'), { tiles, w: size, h: size, palette: root.querySelector('.game.go')?.dataset.map });
  };
  const schedule = () => { if (!pending) { pending = true; requestAnimationFrame(paint); } };
  const observer = new MutationObserver(schedule);
  observer.observe(root.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'data-map'] });
  addEventListener('resize', schedule);
  schedule();
  return () => { observer.disconnect(); removeEventListener('resize', schedule); };
}
