// K3: cửa sổ hội làng trên bố cục go (dựa trên lab U12 của Codex, art A9/A12 của Agy).
// Chỉ dựng HTML từ phần S.fest mà máy này được thấy (viewFor đã giấu picks của người khác tới khi lật).
// Giữ nguyên id/data-act của bản tạm (#fv, #fvv, #festleft, data-act="pick") để main.js và e2e dùng chung.
import { mapOf } from '../core/maps/index.js';
import { festBounds, BC_FACES } from '../core/rules.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const img = (p, alt = '', cls = '') => `<img class="${cls}" src="../assets/xomla/${p}" alt="${esc(alt)}" draggable="false">`;
export const FEST_NAMES = { auction: 'Đấu giá kín', baucua: 'Bầu cua', market: 'Đoán giá chợ' };
export const BC_NAMES = { bau: 'Bầu', cua: 'Cua', tom: 'Tôm', ca: 'Cá', ga: 'Gà', nai: 'Nai' };

// Lời trong content/xomla.json (G7/G10). Nạp một lần lúc mở trang; chưa có thì dùng lời mặc định.
let C = null;
export function setFestContent(json) { C = json; }
const marketItem = S => C?.market?.items?.[S.fest.data?.item] || null;
/** Một câu bình cho người thắng, chọn theo độ dài nhật ký (mọi máy cùng câu). */
function line(S, kind, vars) {
  const pool = C?.festivals?.[kind]?.lines?.win;
  if (!pool || !pool.length) return '';
  return esc(pool[S.log.length % pool.length]).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
}

const who = (S, k) => esc(S.players[k]?.name ?? '');
const avatar = (ctx, S, k) => ctx.pieceSvg ? ctx.pieceSvg(S.players[k].piece, 18, false) : '';

function status(S, ctx) {
  const f = S.fest;
  return `<div class="fest-who" aria-label="Ai đã chọn">${f.seats.map(k => `<span class="${f.picked.includes(k) ? 'ok' : ''}">${avatar(ctx, S, k)}${who(S, k)}<b>${f.picked.includes(k) ? '✓' : '…'}</b></span>`).join('')}</div>`;
}

/** Bảng chọn kín (phase 'secret') trong .go-dock. */
export function festPanelHtml(S, ctx) {
  const f = S.fest, me = ctx.me, busy = ctx.busy, cur = ctx.mode === 'local' ? ` · ${who(S, me)} chọn` : '';
  const clock = ctx.mode !== 'local' ? `<b class="fest-clock"><span id="festleft">…</span>s</b>` : '';
  const head = `<header class="fest-head"><span>Hội làng · ${FEST_NAMES[f.kind]}${cur}</span>${clock}</header>`;
  if (!ctx.mine) {
    const msg = f.seats.includes(me) ? 'Đã bỏ kín. Chờ mọi người rồi lật cùng lúc.' : 'Bạn không chơi trò này. Xem cả xóm chọn.';
    return `<div class="dock fest go-fest">${head}<p class="fest-wait">${msg}</p>${status(S, ctx)}</div>`;
  }
  const b = festBounds(S, me);
  const range = (v, unit) => `<label class="fest-range"><input type="range" id="fv" data-out="fvv" min="${b.min}" max="${b.max}" step="${b.step}" value="${v}"${busy ? ' disabled' : ''}><output id="fvv">${v}</output>${unit}</label>`;
  const btn = (label, cls, arg = '') => `<button type="button" class="btn ${cls}" data-act="pick"${arg !== '' ? ` data-arg="${arg}"` : ''}${busy ? ' disabled' : ''}>${label}</button>`;
  let art = '', body = '';
  if (f.kind === 'auction') {
    const t = mapOf(S).tiles[f.data.i];
    art = img('envelope-closed.png', 'Phong bì niêm kín', 'fest-env');
    body = `<p class="fest-q">Phong bì kín cho <b>${esc(t.name)}</b> · giá gốc ${t.price} · sàn ${b.min}</p>
      ${range(b.min, ' đ')}
      <div class="fest-acts">${btn('Bỏ phong bì', 'primary')}${btn('Không đặt', 'ghost', '0')}</div>`;
  } else if (f.kind === 'baucua') {
    const mat = mapOf(S).id === 'classic' ? 'baucua/mat-classic.png' : 'baucua/mat.png';
    art = img(mat, 'Chiếu bầu cua', 'fest-mat');
    body = `<p class="fest-q">Kéo mức cược rồi bấm một cửa. Mỗi hột trùng cửa: +1 lần tiền cược.</p>
      ${range(b.min, ' đ')}
      <div class="fest-faces">${BC_FACES.map(x => `<button type="button" class="btn face" data-act="pick" data-arg="${x}" aria-label="Đặt cửa ${BC_NAMES[x]}"${busy ? ' disabled' : ''}>${img(`baucua/${x}.png`)}<span>${BC_NAMES[x]}</span></button>`).join('')}</div>`;
  } else {
    const it = marketItem(S);
    art = `<span class="fest-market">${it ? img(`market/${it.id}.png`, it.name, 'fest-item') : ''}${img('market-scale.png', 'Cân chợ', 'fest-scale')}</span>`;
    body = `<p class="fest-q">${it ? `Phiên chợ hôm nay: <b>${esc(it.name)}</b>. ` : ''}Ghi kín một số 0–100. Ai gần <b>2/3 trung bình</b> cả bàn nhất thắng.</p>
      ${range(50, '')}
      <div class="fest-acts">${btn('Ghi kín số này', 'primary')}</div>`;
  }
  return `<div class="dock fest go-fest">${head}<div class="fest-body"><div class="fest-art">${art}</div><div class="fest-form">${body}</div></div>${status(S, ctx)}</div>`;
}

/** Cửa sổ lật kết quả (sau khi đủ người). */
export function festRevealHtml(S, ctx) {
  const f = S.fest, r = f && f.result;
  if (!f || !f.done || !r) return '';
  let art = '', text = '';
  if (f.kind === 'auction') {
    const t = mapOf(S).tiles[f.data.i];
    art = `<div class="fest-bids">${f.seats.map(k => `<div class="${k === r.winner ? 'win' : ''}">${img(k === r.winner ? 'envelope-open-anim.png' : 'envelope-open.png', '', k === r.winner ? 'env-anim' : '')}<span>${who(S, k)}</span><b>${f.picks[k] ? f.picks[k] : '—'}</b></div>`).join('')}</div>`;
    text = r.winner == null ? `Không ai bỏ phong bì. ${esc(t.name)} vẫn về làng.` : line(S, 'auction', { name: who(S, r.winner), amount: r.price }) || `${who(S, r.winner)} trả ${r.price}, được ${esc(t.name)}.`;
  } else if (f.kind === 'baucua') {
    art = `<div class="fest-dice">${r.dice.map((d, n) => `<span style="--n:${n}">${img(`baucua/die-${d}.png`, BC_NAMES[d])}</span>`).join('')}</div>
      <div class="fest-net">${f.seats.map(k => `<span class="${r.net[k] > 0 ? 'up' : 'down'}">${who(S, k)} · ${BC_NAMES[f.picks[k].face]} <b>${r.net[k] > 0 ? '+' : ''}${r.net[k]}</b></span>`).join('')}</div>`;
    text = r.winners.length ? line(S, 'baucua', { name: r.winners.map(k => who(S, k)).join(', '), amount: Math.max(...Object.values(r.net)) }) || `${r.winners.map(k => who(S, k)).join(', ')} ăn đậm nhất.` : 'Nhà cái ăn hết.';
  } else {
    const pct = v => Math.max(0, Math.min(100, v));
    art = `<div class="fest-axis" aria-hidden="true"><i class="target" style="left:${pct(r.target)}%"><em>${r.target}</em></i>${f.seats.map(k => `<span class="${r.winners.includes(k) ? 'win' : ''}" style="left:${pct(f.picks[k])}%" title="${who(S, k)}: ${f.picks[k]}">${avatar(ctx, S, k)}</span>`).join('')}</div>
      <div class="fest-net">${f.seats.map(k => `<span class="${r.winners.includes(k) ? 'up' : ''}">${who(S, k)} <b>${f.picks[k]}</b></span>`).join('')}</div>`;
    text = line(S, 'market', { name: r.winners.map(k => who(S, k)).join(', '), amount: r.share }) || `${r.winners.map(k => who(S, k)).join(', ')} đoán gần ${r.target} nhất.`;
  }
  return `<div class="go-pop fest-reveal fest-${f.kind}" role="dialog" aria-label="Kết quả ${FEST_NAMES[f.kind]}">
    <header class="fest-head"><span>Hội làng · ${FEST_NAMES[f.kind]} · đã lật</span></header>
    ${art}<p class="fest-line">${text}</p>
    <button type="button" class="btn xs" data-act="fest-close">Đóng</button>
  </div>`;
}

/** K3/A13: danh hiệu cuối ván (theo cách chơi, `titleOf` trong bots.js) + lời trong content `titles`. */
export function xlTitlesHtml(S, order, titles, pieceSvg) {
  const T = Object.fromEntries((C?.titles || []).map(t => [t.id, t]));
  return `<section class="xl-titles" aria-label="Danh hiệu cuối ván">
    <span class="rank-title">Danh hiệu cả xóm đặt cho</span>
    <div class="xl-title-row">${order.map(k => {
      const id = titles[k], t = T[id] || { name: id, text: '' };
      return `<div class="xl-title">${img(`titles/${id}.png`, t.name, 'xl-title-img')}<div><span class="xl-title-who">${pieceSvg(S.players[k].piece, 18, false)}${who(S, k)}</span><b>${esc(t.name)}</b><p>${esc(t.text)}</p></div></div>`;
    }).join('')}</div>
  </section>`;
}
