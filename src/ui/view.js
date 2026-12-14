// Hàm vẽ thuần: nhận trạng thái + ngữ cảnh, trả về chuỗi HTML. Không đọc/ghi DOM.
// Bố cục theo mockup 0.4 "Giấy mới". Màu/font: design/tokens.css (qua class trong style.css).
import { CUR, BAIL, SALARY, START_MONEY, GO_JAIL, buyable, groupOf, unmortCost } from '../core/board.js';
import { MAPS, mapOf } from '../core/maps/index.js';
import { seatColorOf } from './board3dHost.js';
import { ownsGroup, ownedOfType, canManage, rentFor, netWorth, choiceTiles, betRange, prestige, festBounds, BC_FACES } from '../core/rules.js';
import { festPanelHtml, festRevealHtml, setFestContent as setFest, xlTitlesHtml } from './festival.js';
import { xlTitles } from '../core/bots.js';
import { XL_TUNE, CLAIM_PHASES } from '../core/rules.js';
import { customBannerHtml, notebookHtml, claimDialogHtml, claimResultHtml, fundHtml, charterHtml } from '../render/customs.js';
// Chữ Xóm lạ (content/xomla.json): hội làng (festival.js) và lệ làng (render/customs.js) dùng chung
let XT = null;
export function setFestContent(json) { XT = json; setFest(json); }
const hasCustoms = S => !!(S.xl && S.xl.customs && S.xl.customs.length);
/** Lý do chưa trình làng được (câu noClaim của G12), hoặc '' nếu được. UI chỉ đọc state, luật thật ở rules.js. */
export function claimBlock(S, ctx) {
  if (!hasCustoms(S) || S.winner != null) return 'none';
  const t = XT?.noClaim || {}, fine = XL_TUNE.claimFine, f = s => (s || '').replaceAll('{fine}', fine);
  if (!ctx.mine || !CLAIM_PHASES.includes(S.phase)) return f(t.turn) || 'Chỉ trình làng được khi tới lượt mình.';
  if (S.xl.claimed) return f(t.claimed) || 'Lượt này bạn đã trình làng rồi.';
  if (S.players[S.turn].money < fine) return f(t.money) || `Cần ${fine} tiền mặt để trình làng.`;
  if (!S.xl.customs.some(c => !c.known)) return 'Mọi lệ đã vào hương ước.';
  return '';
}
const claimBtn = (S, ctx) => {
  const why = claimBlock(S, ctx);
  if (why === 'none') return '';
  return `<button type="button" class="btn claim-btn" data-act="claim-open" ${why || ctx.busy ? `disabled title="${esc(why)}"` : ''}>Trình làng</button>`;
};

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const pad = n => String(n + 1).padStart(2, '0');
const money = n => (n < 0 ? '−' : '') + Math.abs(n).toLocaleString('vi-VN').replace(/\./g, ' ');

// ---------- quân cờ ----------
export const PIECES = [
  { n: 'tròn', s: '<circle cx="8" cy="8" r="6.5"/><circle cx="8" cy="8" r="2.4" fill="none" stroke="var(--paper)" stroke-width=".8"/>' },
  { n: 'tam giác', s: '<path d="M8 1.5 L15 14.5 H1Z"/><line x1="8" y1="6" x2="8" y2="12" stroke="var(--ink)" stroke-width=".6"/>' },
  { n: 'vuông', s: '<rect x="2" y="2" width="12" height="12"/><path d="M2 8 H14 M8 2 V14" stroke="var(--paper)" stroke-width=".6"/>' },
  { n: 'lục giác', s: '<path d="M8 1 L14.1 4.5 V11.5 L8 15 L1.9 11.5 V4.5Z"/><circle cx="8" cy="8" r="1.6" fill="var(--paper)"/>' },
  { n: 'ngôi nhà', s: '<path d="M1.5 7.5 L8 2 L14.5 7.5 V14.5 H1.5Z"/><rect x="6.5" y="9.5" width="3" height="5" fill="var(--accent-2)"/>' },
  { n: 'chiếc lá', s: '<path d="M1.5 14.5 C1.5 6 6 1.5 14.5 1.5 C14.5 10 10 14.5 1.5 14.5Z"/><path d="M2.5 13.5 L11 5" stroke="var(--paper)" stroke-width=".7"/>' },
];
// Nhân vật pixel của map đang xem (main.js nạp avatars.json rồi gọi setAvatars). Chưa nạp xong thì vẽ quân hình học.
let AV = [];
export const setAvatars = list => { AV = Array.isArray(list) ? list : []; };
export const avatars = () => AV;
export const pieceColor = k => (AV[k] && AV[k].color) || `var(--piece-${k})`;
/** Màu chủ đất: sa bàn 3D dùng màu ghế (khớp vòng chân), bản Đơn giản dùng màu quân (đủ 6 người). */
const ownerColor = (S, ctx, k) => (ctx.gfx3d ? seatColorOf(k) : pieceColor(S.players[k].piece));
export const pieceName = k => (AV[k] ? AV[k].name : 'quân ' + PIECES[k].n);
export const pieceSvg = (k, sz, label = true) => AV[k]
  ? `<img class="piece av" src="${esc(AV[k].portraitUrl)}" width="${sz}" height="${sz}" ${label ? `alt="${esc(AV[k].name)}"` : 'alt="" aria-hidden="true"'}>`
  : `<svg class="piece" width="${sz}" height="${sz}" viewBox="0 0 16 16" style="fill:${pieceColor(k)}" ${label ? `role="img" aria-label="quân ${PIECES[k].n}"` : 'aria-hidden="true"'}>${PIECES[k].s}</svg>`;

// ---------- ô ----------
function cell(i) {
  if (i === 0) return [11, 11];
  if (i < 10) return [11, 11 - i];
  if (i === 10) return [11, 1];
  if (i < 20) return [11 - (i - 10), 1];
  if (i === 20) return [1, 1];
  if (i < 30) return [1, 1 + (i - 20)];
  if (i === 30) return [1, 11];
  return [1 + (i - 30), 11];
}
export const swClass = (t, M) => t.type === 'prop' ? 'd' + t.d : t.type === 'station' ? 'st' : t.type === 'util' ? 'ut' : t.type === 'tax' ? 'tx' : t.type === 'card' ? M.decks[t.deck].cls : '';

export const currentView = (S, ctx) => ctx.viewOverride || S.view;
const btn = (act, label, cls = '', { arg = '', disabled = false, id = '' } = {}) =>
  `<button type="button" class="btn ${cls}" data-act="${act}"${arg !== '' ? ` data-arg="${arg}"` : ''}${id ? ` id="${id}"` : ''}${disabled ? ' disabled' : ''}>${label}</button>`;

// ============ TRANG ĐẦU ============

/** Nút chọn map (trang đầu, sảnh). */
export const mapSeg = cur => `<div class="seg" role="group" aria-label="Bàn cờ" id="maps">${Object.values(MAPS).map(m => `<button type="button" data-act="map" data-arg="${m.id}" class="${m.id === cur ? 'on' : ''}" aria-pressed="${m.id === cur}" title="${esc(m.blurb)}">${esc(m.name)}</button>`).join('')}</div>`;

export function homeHtml({ name, code, online, hasLocalSave, devDefault, version, mapId, xomla, hostSave = null }) {
  // Màn mở đầu kiểu game: bản đồ pixel nghiêng phủ nền, thẻ tiêu đề ở giữa, nút lớn. Giữ nguyên id cho main.js + e2e.
  const cast = AV.map((a, k) => `<span class="hc" style="--d:${k * 0.13}s">${pieceSvg(k, 64)}</span>`).join('');
  return `<main class="home title-screen">
    <div class="ts-bg" aria-hidden="true"><div class="ts-map home-map"></div></div>
    <section class="ts-card" aria-label="Bắt đầu">
      <div class="ts-top"><span class="label">v${version}</span><a href="#" data-act="rules" class="label">Luật chơi</a></div>
      <header class="ts-logo">
        <span class="kicker">Ai sẽ sống ở phố này?</span>
        <h1 class="ts-title">Phố Giấy</h1>
        <p class="ts-tag">Mỗi người một máy, chung một con phố.</p>
      </header>
      <div class="ts-cast" aria-hidden="true">${cast}</div>
      <label class="field ts-name"><span class="label">tên của bạn</span><input id="nm" maxlength="14" value="${esc(name)}" placeholder="ví dụ: Lan" autocomplete="nickname"></label>
      ${!online ? '<p class="label">Không tải được thư viện kết nối nên chưa chơi online được (kiểm tra mạng). Vẫn chơi thử trên máy này được.</p>' : `
      <button type="button" class="btn primary ts-big" id="create">Tạo phòng mới</button>
      ${hostSave ? `<button type="button" class="btn ghost sm" id="resume-host" data-code="${esc(hostSave.code)}">Mở lại phòng ${esc(hostSave.code)} · vòng ${hostSave.round}</button>` : ''}
      <div class="ts-join">
        <label class="sr" for="code">Mã phòng</label>
        <input id="code" class="code-in" maxlength="5" placeholder="MÃ PHÒNG" value="${esc(code)}" autocomplete="off">
        <button type="button" class="btn" id="join">Vào phòng</button>
      </div>`}
      <p class="err label" id="err" role="alert"></p>
      <details class="ts-local"${hasLocalSave ? ' open' : ''}>
        <summary><span>Chơi thử trên máy này</span><span class="label">không cần mạng</span></summary>
        <div class="local-row">${mapSeg(mapId)}</div>
        <span class="label">${esc(MAPS[mapId].blurb)}</span>
        <div class="local-row">
          <span class="label">số người</span>
          <div class="seg" role="group" aria-label="Số người chơi" id="count">${[2, 3, 4, 5, 6].map(n => `<button type="button" data-n="${n}" class="${n === 3 ? 'on' : ''}" aria-pressed="${n === 3}">${n}</button>`).join('')}</div>
        </div>
        <div class="local-row">
          <label class="check" title="Bàn cờ phủ sương, xáo mỗi ván, chọn cách đi, 12 vòng tính uy tín"><input type="checkbox" id="xlchk" ${xomla ? 'checked' : ''}>Xóm lạ (thử)</label>
          <label class="check"><input type="checkbox" id="devchk" ${devDefault ? 'checked' : ''}>công cụ dev</label>
        </div>
        <div class="local-row">
          <button type="button" class="btn" id="local">Chơi thử ngay</button>
          ${hasLocalSave ? '<button type="button" class="btn ghost sm" id="resume-local">Tiếp tục ván thử</button>' : ''}
        </div>
      </details>
      <div class="foot"><span>board game mua bán xây phố</span><a href="../versions/">Các phiên bản</a></div>
    </section>
  </main>`;
}

// ============ SẢNH CHỜ ============
const XL_BLURB = 'Bàn phủ sương, xáo mỗi ván. Chọn cách đi, 12 vòng, ai nhiều uy tín nhất thắng. Có hội làng chọn kín.';
const modeSeg = xl => `<div class="seg" role="group" aria-label="Chế độ" id="modes">${[['off', 'Cổ điển'], ['on', 'Xóm lạ']].map(([k, n]) => `<button type="button" data-act="xlmode" data-arg="${k}" class="${(k === 'on') === xl ? 'on' : ''}" aria-pressed="${(k === 'on') === xl}">${n}</button>`).join('')}</div>`;
export function lobbyHtml({ room, url, seats, me, isHost, canStart, status, statusOk, mapId, xomla = false, watchers = [] }) {
  const M = MAPS[mapId] || MAPS.vietnam;
  const taken = new Set(seats.map(x => x.piece));
  const mine = seats[me];
  const offline = seats.filter(x => x.online === false).map(x => x.name);
  // Khách chưa nhận được danh sách ghế = chưa nối được với chủ phòng: đừng vẽ sảnh rỗng như thể đã vào.
  if (!isHost && !seats.length) return `<main class="page">
    <div class="topline"><span class="t">Phố Giấy / Phòng ${esc(room)}</span><div class="r">${btn('exit', 'Rời phòng', 'xs')}</div></div>
    <section class="card connecting" aria-live="polite">
      <span class="kicker">Chưa vào được phòng</span>
      <h2 class="h3">Đang nối với chủ phòng ${esc(room)}…</h2>
      <p class="human">${esc(status)}</p>
      <p class="label">Chủ phòng chỉ thấy bạn khi nối xong. Quá 20 giây chưa được thì thường do mạng (4G, wifi công ty) chặn kết nối trực tiếp: thử cho hai máy dùng chung một wifi.</p>
    </section>
  </main>`;
  return `<main class="page">
    <div class="topline">
      <span class="t">Phố Giấy / Sảnh chờ</span>
      <div class="r"><span class="label ${statusOk ? 'ok' : 'bad'}">● ${esc(status)}</span>${btn('exit', 'Rời phòng', 'xs')}</div>
    </div>
    <div class="lobby">
      <section class="left">
        <span class="kicker">Ai đã đến?</span>
        <div><span class="label">mã phòng</span><div class="room-code">${esc(room)}</div></div>
        <p class="human">Gửi mã hoặc đường link cho bạn bè. Ai mở trên máy mình là vào được phòng.</p>
        <div class="copy-row"><label class="sr" for="roomlink">Link phòng</label><input id="roomlink" class="link" readonly value="${esc(url)}"><button type="button" class="btn dark" id="copy">Sao chép link</button></div>
        <div class="rules-box">
          <div style="display:flex;justify-content:space-between;align-items:baseline"><span class="kicker" style="color:var(--ink)">Luật ván này</span><span class="label">chủ phòng chọn bàn</span></div>
          <div style="display:flex;flex-direction:column;gap:4px"><span class="label">bàn cờ</span>${isHost ? mapSeg(M.id) : `<b>${esc(M.name)}</b>`}<span class="label">${esc(M.blurb)}</span></div>
          <div style="display:flex;flex-direction:column;gap:4px"><span class="label">chế độ</span>${isHost ? modeSeg(xomla) : `<b id="lobby-mode">${xomla ? 'Xóm lạ' : 'Cổ điển'}</b>`}<span class="label">${xomla ? XL_BLURB : 'Mua đất, xây nhà, thu tiền thuê. Người cuối cùng còn tiền thắng.'}</span></div>
          <div class="grid"><div><span class="label">tiền khởi đầu</span><span>${money(START_MONEY)}</span></div><div><span class="label">lương qua ${esc(M.terms.start)}</span><span>${SALARY}</span></div><div><span class="label">${xomla ? 'hội làng' : 'đấu giá'}</span><span>${xomla ? 'đấu giá kín, bầu cua, đoán giá' : 'chưa có'}</span></div><div><span class="label">${xomla ? 'số vòng' : 'giới hạn giờ'}</span><span>${xomla ? '12 vòng' : 'không'}</span></div></div>
        </div>
      </section>
      <section class="right">
        <div style="display:flex;justify-content:space-between;align-items:baseline"><h2 class="h3" style="font-size:24px">Ghế quanh bàn</h2><span class="label">${seats.length} / 6</span></div>
        <div class="seats">
          ${seats.map((x, k) => `<div class="seat">${pieceSvg(x.piece, 40)}<div style="display:flex;flex-direction:column;gap:2px;flex:1;min-width:0"><span class="nm">${esc(x.name)}${k === me ? ' <small class="label">(bạn)</small>' : ''}</span><span class="label ${x.online === false ? 'bad' : k === 0 ? '' : 'ok'}">${k === 0 ? 'chủ phòng' : x.online === false ? 'đang nối lại…' : 'đã vào'}</span></div>${isHost && k > 0 ? `<button type="button" class="btn ghost xs kick" data-act="kick" data-arg="${k}" aria-label="Mời ${esc(x.name)} ra khỏi phòng" title="Mời ra khỏi phòng">Mời ra</button>` : ''}</div>`).join('')}
          ${Array.from({ length: Math.max(0, 6 - seats.length) }, () => '<div class="seat empty">ghế trống</div>').join('')}
        </div>
        ${watchers.length ? `<p class="label watchers">khán giả (${watchers.length}): ${esc(watchers.join(', '))}</p>` : ''}
        ${me < 0 ? '<p class="human" style="font-size:14px">Phòng đã đủ 6 người. Bạn đang ngồi xem.</p>' : ''}
        ${mine ? `<div style="display:flex;flex-direction:column;gap:10px;border-top:var(--hair) solid var(--neutral);padding-top:16px">
          <div class="rename-row"><label class="label" for="rename">tên của bạn</label><input id="rename" maxlength="14" value="${esc(mine.name)}" autocomplete="off">${btn('rename', 'Đổi tên', 'xs')}</div>
          <span style="font-size:13px;font-weight:600">Chọn quân cờ của bạn</span>
          <div class="pick" role="radiogroup" aria-label="Quân cờ">${PIECES.map((p, k) => {
            const chosen = mine.piece === k, busy = taken.has(k) && !chosen;
            return `<button type="button" role="radio" aria-checked="${chosen}" aria-label="${esc(pieceName(k))}${busy ? ', đã có người chọn' : ''}" data-act="piece" data-arg="${k}" ${busy ? 'disabled' : ''}>${pieceSvg(k, 30, false)}</button>`;
          }).join('')}</div>
        </div>` : ''}
        <div class="go-row">
          ${isHost ? btn('start', `Bắt đầu ván · ${seats.length} người`, 'primary lg', { disabled: !canStart, id: 'go' }) : '<span class="label">chờ chủ phòng bắt đầu ván…</span>'}
          <span class="human" style="font-size:14px">${isHost && seats.length < 2 ? 'Cần ít nhất 2 người.' : offline.length ? `${esc(offline.join(', '))} đang nối lại. Bắt đầu bây giờ vẫn vào được khi nối xong.` : ''}</span>
        </div>
      </section>
    </div>
  </main>`;
}

// ============ CHAT + BIỂU CẢM (P5, giao diện U6) ============
export const EMOTES = [['wave', 'Vẫy tay'], ['smile', 'Cười'], ['laugh', 'Cười lớn'], ['sad', 'Buồn'], ['angry', 'Giận'], ['heart', 'Tim'], ['wow', 'Ngạc nhiên'], ['expensive', 'Đắt quá!'], ['thanks', 'Cảm ơn'], ['sleep', 'Ngủ']];
export const emoteSrc = id => `../assets/ui/emotes/${id}.png`;
export const chatLogHtml = chat => chat.map(m => `<li><b>${esc(m.name)}:</b> ${esc(m.text)}</li>`).join('');
export const chatToggleLabel = chat => `Chat · ${chat.length} tin`;
function socialHtml(ctx) {
  const so = ctx.social;
  if (!so) return '';
  return `<button type="button" class="social-chat-toggle" data-act="chat-toggle" aria-expanded="${!!so.open}">${chatToggleLabel(so.chat)}</button>
    <section class="social-chat${so.open ? ' open' : ''}" aria-label="Chat">
      <h2>Chuyện trong xóm</h2>
      <ol class="social-log" id="chat-log" aria-live="polite">${chatLogHtml(so.chat)}</ol>
      <form id="chat-form"><input id="chat-msg" maxlength="80" placeholder="Gõ tin nhắn (tối đa 80 ký tự)" aria-label="Tin nhắn" autocomplete="off"><button type="submit">Gửi</button></form>
    </section>
    ${so.mic ? `<section class="social-mic" aria-label="Mic"><button type="button" id="mic" data-act="mic" aria-pressed="${so.mic.on}">${so.mic.on ? 'Tắt mic' : 'Mở mic'}</button><span class="label">${esc(so.mic.msg || (so.mic.on ? 'mọi người trong ván đang nghe bạn' : 'mic đang tắt · bấm để nói chuyện'))}</span></section>` : ''}
    ${ctx.me >= 0 ? `<section class="social-emotes" aria-label="Biểu cảm"><h2>Biểu cảm</h2><div class="social-emote-grid">${EMOTES.map(([id, name]) => `<button type="button" data-act="emote" data-arg="${id}" aria-label="${esc(name)}" title="${esc(name)}"><img src="${emoteSrc(id)}" alt=""></button>`).join('')}</div></section>` : ''}`;
}

// ============ BÀN CỜ ============
/** Xóm lạ: ô i còn phủ sương. */
export const isFog = (S, i) => !!(S.xl && !S.xl.seen[i]);
const roundLabel = S => (S.xl ? `vòng ${S.round}/${S.xl.rounds}` : `vòng ${S.round}`);
const fogCardHtml = () => `<div class="card deed fog-card"><span class="kicker">Chưa ai tới đây</span><h3 class="h3">Sương còn phủ</h3><p class="human">Ai dừng chân ở ô này đầu tiên sẽ thấy ở đây có gì, được thưởng khai hoang và được mua trước.</p></div>`;

function tileHtml(S, ctx, t, i, sel, picks) {
  const [r, c] = cell(i);
  const pos = k => (ctx.pos && ctx.pos[k] != null ? ctx.pos[k] : S.players[k].pos);
  // ctx.layer: quân vẽ ở lớp riêng (src/ui/pieces.js), ô chỉ còn chỗ trống
  const here = ctx.layer ? '' : S.players.map((p, k) => (!p.out && pos(k) === i ? pieceSvg(p.piece, 15) : '')).join('');
  const o = S.owner[i], h = S.houses[i] || 0;
  const cls = ['tile', t.type === 'corner' ? 'corner' : '', i === sel ? 'sel' : '', S.mort[i] ? 'mort' : '', picks && picks.has(i) ? 'can-pick' : ''].join(' ');
  const label = `${t.name}${o != null ? ', của ' + S.players[o].name : ''}`;
  if (ctx.layout === 'go') {
    const fog = isFog(S, i);
    const price = buyable(t) ? t.price : t.type === 'tax' ? '−' + t.amount : '';
    const short = fog ? '?' : esc(t.short || t.name);
    const owner = !fog && o != null ? `<span class="go-flag" style="--flag:${ownerColor(S, ctx, o)}" aria-hidden="true"></span>` : '';
    return `<button type="button" class="${cls} go-tile${fog ? ' fog' : ''}" style="grid-row:${r};grid-column:${c}" data-tile="${i}" data-type="${fog ? '' : esc(t.type)}" data-d="${fog ? '' : (t.d || '')}" aria-label="${fog ? 'Ô chưa ai tới' : esc(label)}">
      <span class="go-sign"><span class="go-sign-num">${pad(i)}</span><span class="go-sign-name">${short}</span>${price && !fog ? `<span class="go-sign-price">${price}</span>` : ''}${owner}</span>
      ${!fog && t.type === 'prop' ? `<span class="go-fence" style="--district:${['#86a866','#91ad79','#a8b875','#97b38a','#8eab7b','#b5b477','#8eb18d','#a2b27c'][(t.d || 1) - 1]}"></span>` : ''}
      <span class="pieces">${here}</span></button>`;
  }
  if (isFog(S, i)) {
    // Xóm lạ: ô chưa ai dừng chân. Không lộ gì: không tên, không giá, không màu quận.
    return `<button type="button" class="tile fog ${i === sel ? 'sel' : ''} ${picks && picks.has(i) ? 'can-pick' : ''}" style="grid-row:${r};grid-column:${c}" data-tile="${i}" aria-label="Ô chưa ai tới"><span class="fog-q" aria-hidden="true">?</span><span class="pieces">${here}</span></button>`;
  }
  const open = `<button type="button" class="${cls}" style="grid-row:${r};grid-column:${c}" data-tile="${i}" aria-label="${esc(label)}">`;
  if (t.type === 'corner') {
    return `${open}<span class="t-name">${t.name}</span><span class="t-note">${t.note || ''}</span><span class="big">${pad(i)}</span><span class="pieces">${here}</span></button>`;
  }
  const price = buyable(t) ? t.price : t.type === 'tax' ? '−' + t.amount : '?';
  const houses = h === 5 ? '<b></b>' : '<i></i>'.repeat(h);
  return `${open}
    <span class="t-top"><span class="t-num">${pad(i)}</span><span class="sw ${swClass(t, mapOf(S))}"></span></span>
    <span class="t-name">${t.short || t.name}</span>
    <span class="pieces">${here}</span>
    <span class="t-bot"><span>${price}</span><span class="houses">${houses}</span><span class="own" style="background:${o != null ? ownerColor(S, ctx, o) : 'transparent'}"></span></span>
  </button>`;
}

function dieSvg(n, label) {
  return `<img class="die px" src="../assets/ui/icons/dice-${n}.png" alt="${label} ${n}" width="64" height="64">`;
}

function gambleResultHtml(S) {
  const g = S.gamble;
  if (!g) return '';
  const sum = g.dice[0] + g.dice[1];
  return `<div class="gamble-res ${g.win ? 'win' : 'lose'}"><span class="label">ván cược · ${esc(S.players[g.seat].name)} đoán ${g.pick === 'even' ? 'chẵn' : 'lẻ'} · ${g.bet} ${CUR}</span>
    <div class="dice-row">${dieSvg(g.dice[0], 'xúc xắc cược')}${dieSvg(g.dice[1], 'xúc xắc cược')}<span class="dice-sum">${sum}</span><b>${sum % 2 ? 'lẻ' : 'chẵn'} · ${g.win ? 'thắng +' + g.bet * 2 : 'thua'}</b></div></div>`;
}

function centerHtml(S, ctx) {
  const v = currentView(S, ctx);
  const last = S.players[S.turn];
  return `<div class="center">
    <span class="reg tl"></span><span class="reg tr"></span><span class="reg bl"></span><span class="reg br"></span>
    <div class="c-left">
      <div style="display:flex;flex-direction:column;gap:6px">
        <span class="label" style="text-transform:uppercase;letter-spacing:.12em;font-family:var(--font-sans);font-size:11px">${roundLabel(S)} · xúc xắc</span>
        <div class="dice-row">${dieSvg(S.dice[0], 'xúc xắc')}${dieSvg(S.dice[1], 'xúc xắc')}<span class="dice-sum">${S.dice[0] + S.dice[1]}</span></div>
      </div>
      ${gambleResultHtml(S)}
      <p class="msg" aria-live="polite">${esc(S.msg)}</p>
      <div class="recent"><span class="label">vừa xảy ra</span>${S.log.slice(0, 2).map(l => `<span>${esc(l)}</span>`).join('')}</div>
    </div>
    <div class="c-right">${v.kind === 'card' ? eventCardHtml(S, v) : isFog(S, v.i) ? fogCardHtml() : deedHtml(S, v.i, last)}</div>
  </div>`;
}

export function deedHtml(S, i) {
  const M = mapOf(S), TILES = M.tiles, DISTRICTS = M.districts, group = d => groupOf(TILES, d);
  const t = TILES[i], o = S.owner[i];
  const kick = { prop: 'Ai sống ở đây?', station: 'Đi đâu hôm nay?', util: 'Ai giữ cho phố sáng?', tax: 'Phải đóng gì?', card: 'Rút một thẻ?', corner: 'Dừng lại ở đâu?', fest: 'Hội làng!' }[t.type];
  const grp = t.type === 'prop' ? DISTRICTS[t.d].name : t.type === 'station' ? 'Nhà ga' : t.type === 'util' ? 'Tiện ích' : t.name;
  let body = '';
  if (t.type === 'prop') {
    const h = S.houses[i] || 0, full = ownsGroup(S, o, t.d);
    const rows = [['đất trống', t.rent[0]], ['cả quận', t.rent[0] * 2], ['1 nhà', t.rent[1]], ['2 nhà', t.rent[2]], ['3 nhà', t.rent[3]], ['4 nhà', t.rent[4]], ['phố', t.rent[5]]];
    const on = o == null ? -1 : h ? h + 1 : full ? 1 : 0;
    const others = group(t.d).filter(j => j !== i).map(j => `${TILES[j].name}: ${S.owner[j] == null ? 'chưa có chủ' : 'của ' + S.players[S.owner[j]].name}`);
    body = `<div class="rent">${rows.map((r, k) => `<div class="${k === on ? 'on' : ''}"><span>${r[0]}${k === on ? ' ◂' : ''}</span><span>${r[1]} ${CUR}</span></div>`).join('')}</div>
      <div class="foot2">giá mua <b>${t.price} ${CUR}</b> · nhà ${DISTRICTS[t.d].house} · thế chấp ${t.price / 2}</div>
      <div class="note">${esc(others.join(' · '))}</div>${secretHtml(S, t.d)}`;
  } else if (t.type === 'station') {
    const n = o != null ? ownedOfType(S, o, 'station') : 0;
    body = `<div class="rent">${[1, 2, 3, 4].map(k => `<div class="${k === n ? 'on' : ''}"><span>có ${k} ga${k === n ? ' ◂' : ''}</span><span>${25 * 2 ** (k - 1)} ${CUR}</span></div>`).join('')}</div>
      <div class="foot2">giá mua <b>${t.price} ${CUR}</b> · thế chấp ${t.price / 2}</div>`;
  } else if (t.type === 'util') {
    const n = o != null ? ownedOfType(S, o, 'util') : 0;
    body = `<div class="rent"><div class="${n === 1 ? 'on' : ''}"><span>có 1 tiện ích</span><span>4 × xúc xắc</span></div><div class="${n === 2 ? 'on' : ''}"><span>có cả 2</span><span>10 × xúc xắc</span></div></div>
      <div class="foot2">giá mua <b>${t.price} ${CUR}</b> · thế chấp ${t.price / 2}</div>`;
  } else if (t.type === 'tax') {
    body = `<div class="foot2">đóng <b>${t.amount} ${CUR}</b> cho phố</div>`;
  } else if (t.type === 'card') {
    body = `<div class="foot2">dừng ở đây → rút một thẻ ${t.name}</div>`;
  } else if (t.type === 'fest') {
    body = `<p class="human">${esc(t.desc)}</p>`;
  }
  const owner = buyable(t) ? `<div class="note">${o == null ? 'chưa có ai ở' : 'chủ: ' + esc(S.players[o].name) + (S.mort[i] ? ' · đang thế chấp' : '')}</div>` : '';
  return `<article class="card">
    <div class="strip"><span>${esc(M.name)} / ${grp}</span><span>${pad(i)} / 40</span></div>
    <div class="k-row"><span class="kicker">${kick}</span>${t.type === 'corner' ? '' : `<span class="sw lg ${swClass(t, M)}"></span>`}</div>
    <h3 class="h3">${t.name}</h3>
    ${t.human ? `<p class="human">${t.human}</p>` : ''}
    ${body}${owner}
  </article>`;
}

/** Dòng bí mật của quận (Thanh Hóa): gợi ý trước khi kích hoạt, luật sau khi kích hoạt. */
function secretHtml(S, d) {
  const D = mapOf(S).districts[d];
  if (!D.hint) return '';
  const sec = S.secret && S.secret.th;
  if (!sec || !sec.fired) return `<div class="note secret">${esc(D.hint)}</div>`;
  return `<div class="note secret on">${esc(D.reveal)}${sec.king != null ? ` Vua hiện tại: <b>${esc(S.players[sec.king].name)}</b>.` : ' Hiện chưa ai giữ đủ.'}</div>`;
}

export function eventCardHtml(S, v) {
  const M = mapOf(S), D = M.decks[v.deck], c = D.cards[v.id];
  return `<article class="card ev" data-deck="${esc(v.deck)}">
    <div class="strip"><span>${esc(M.name)} / ${esc(D.name)}</span><span>thẻ ${String(v.id + 1).padStart(2, '0')}</span></div>
    <div class="k-row"><span class="kicker">${c.k}</span>${D.mark ? `<span class="mark" aria-hidden="true">${D.mark}</span>` : ''}</div>
    <h3 class="ev-title">${c.t}</h3>
    <div class="act">→ ${c.a}</div>
  </article>`;
}

export const FEST_NAMES = { auction: 'Đấu giá kín', baucua: 'Bầu cua', market: 'Đoán giá chợ' };
const BC_NAMES = { bau: 'Bầu', cua: 'Cua', tom: 'Tôm', ca: 'Cá', ga: 'Gà', nai: 'Nai' };
/**
 * Hội làng (X3): ô chọn kín. Mỗi người chỉ thấy lựa chọn của mình; ai đã chọn thì hiện "đã chọn".
 * Bản tạm bằng nút + thanh trượt; K3 thay bằng cửa sổ có art (phong bì, chiếu bầu cua, cái cân).
 */
/** X5: một máy, lựa chọn kín → che màn, chuyền máy cho người kế tiếp. */
function curtainHtml(S, ctx) {
  const f = S.fest, name = esc(S.players[ctx.curtain].name);
  const done = f.picked.length, n = f.seats.length;
  return `<div class="curtain" role="dialog" aria-modal="true" aria-labelledby="curtain-t">
    <div class="curtain-card">
      <span class="kicker">${FEST_NAMES[f.kind]} · chọn kín</span>
      <h2 class="h3" id="curtain-t">Đưa máy cho ${name}</h2>
      <p class="human">${done ? `${done}/${n} người đã chọn xong. ` : ''}Người khác đừng nhìn màn hình cho tới khi ${name} chọn xong.</p>
      ${btn('handoff', `Tôi là ${name}`, 'primary lg', { id: 'handoff' })}
    </div>
  </div>`;
}
function festDockHtml(S, ctx) {
  const f = S.fest, me = ctx.me, busy = ctx.busy;
  if (ctx.curtain != null) return `<div class="dock fest"><span class="label">đang chuyền máy cho ${esc(S.players[ctx.curtain].name)}…</span></div>`;
  if (ctx.layout === 'go') return festPanelHtml(S, { ...ctx, pieceSvg });
  const left = f.seats.filter(k => !f.picked.includes(k)).map(k => esc(S.players[k].name));
  const wait = `<span class="label">${FEST_NAMES[f.kind]} · ${left.length ? 'đang chờ ' + left.join(', ') : 'đang lật'}${ctx.mode !== 'local' ? ' · còn <b id="festleft">…</b> giây' : ''}</span>`;
  if (!ctx.mine) {
    const msg = f.seats.includes(me) ? 'Bạn đã chọn xong. Chờ mọi người rồi lật cùng lúc.' : 'Bạn không chơi trò này, xem mọi người chọn.';
    return `<div class="dock fest"><span style="font-weight:700">${msg}</span>${wait}</div>`;
  }
  const b = festBounds(S, me);
  const who = ctx.mode === 'local' ? `<span class="kicker">lượt chọn kín của ${esc(S.players[me].name)} · người khác đừng nhìn</span>` : '';
  const range = (v, unit) => `<label class="bet"><span class="label">${b.min}–${b.max}</span><input type="range" id="fv" data-out="fvv" min="${b.min}" max="${b.max}" step="${b.step}" value="${v}"${busy ? ' disabled' : ''}><b id="fvv">${v}</b>${unit}</label>`;
  let body = '';
  if (f.kind === 'auction') {
    const t = mapOf(S).tiles[f.data.i];
    body = `<span style="font-weight:700">Phong bì kín cho ${esc(t.name)} · giá gốc ${t.price} ${CUR}</span>
      ${range(b.min, ' ' + CUR)}
      <div class="row">${btn('pick', 'Bỏ phong bì', 'primary', { disabled: busy })}${btn('pick', 'Không đặt', '', { arg: '0', disabled: busy })}</div>
      <span class="label">giá sàn ${b.min} · giá cao nhất được đất · hòa thì người ngồi gần người dừng chân hơn</span>`;
  } else if (f.kind === 'baucua') {
    body = `<span style="font-weight:700">Đặt một cửa bầu cua</span>
      ${range(b.min, ' ' + CUR)}
      <div class="row">${BC_FACES.map(x => btn('pick', BC_NAMES[x], '', { arg: x, disabled: busy })).join('')}</div>
      <span class="label">mỗi hột trùng cửa của bạn: +1 lần tiền cược · không trùng: mất cược</span>`;
  } else {
    body = `<span style="font-weight:700">Ghi kín một số từ 0 đến 100</span>
      ${range(50, '')}
      <div class="row">${btn('pick', 'Ghi kín số này', 'primary', { disabled: busy })}</div>
      <span class="label">ai gần 2/3 trung bình của cả bàn nhất thì thắng</span>`;
  }
  return `<div class="dock fest">${who}${body}${wait}</div>`;
}

function dockHtml(S, ctx) {
  if (S.phase === 'secret' && S.fest) return festDockHtml(S, ctx);
  const p = S.players[S.turn], { mine, mode, busy } = ctx;
  if (!mine) {
    let html = `<span class="label">${p.online === false ? esc(p.name) + ' đang mất kết nối…' : 'đang chờ ' + esc(p.name) + '…'}</span>`;
    if (mode === 'host' && p.online === false) html += `<div class="row">${btn('forfeit', `Cho ${esc(p.name)} rời ván`, 'dark')}</div>`;
    return `<div class="dock">${html}</div>`;
  }
  const d = { disabled: busy };
  if (p.money < 0 && S.phase === 'end') {
    return `<div class="dock">
      <div class="debt"><span style="font-weight:700">${p.creditor != null ? 'Bạn còn thiếu ' + esc(S.players[p.creditor].name) : 'Bạn đang nợ'}</span><b>${money(p.money)} ${CUR}</b></div>
      <span class="human" style="font-size:14px">Bán bớt nhà hoặc thế chấp đất ở tab "Đất của tôi". Chưa đủ thì đành rời phố.</span>
      <div class="row">${btn('end', 'Kết thúc lượt', 'primary', { disabled: true })}${btn('bankrupt', S.xl ? 'Trắng tay, đi làm thuê' : 'Phá sản, rời ván', '', d)}</div>
    </div>`;
  }
  if (S.phase === 'roll') {
    return `<div class="dock">
      <div class="row">${btn('roll', p.jail ? 'Lăn tìm đôi' : 'Lăn xúc xắc', 'primary', d)}${claimBtn(S, ctx)}${p.jail ? btn('bail', `Trả ${BAIL} ${CUR}`, '', { disabled: busy || p.money < BAIL }) + (p.cards ? btn('ticket', 'Dùng vé', '', d) : '') : ''}</div>
      <span class="label">${p.jail ? `đang ở ${esc(mapOf(S).terms.jail)} · lần thử ${p.jail}/3` : 'phím Space để lăn'}</span>
    </div>`;
  }
  if (S.phase === 'move') {
    const T = mapOf(S).tiles;
    return `<div class="dock">
      <span style="font-weight:700">Đi theo tổng, hay theo một con xúc xắc?</span>
      <div class="row">${S.choice.opts.map((n, k) => { const to = (p.pos + n) % 40; return btn('move', `Đi ${n} ô · ${isFog(S, to) ? 'vào sương' : esc(T[to].short || T[to].name)}`, k === 0 ? 'primary' : '', { arg: n, disabled: busy }); }).join('')}</div>
      <span class="label">ô chưa ai tới còn phủ sương · ai mở ô đầu tiên được thưởng khai hoang</span>
    </div>`;
  }
  if (S.phase === 'downgrade' || S.phase === 'fly') {
    const opts = choiceTiles(S), v = currentView(S, ctx), T = mapOf(S).tiles;
    const sel = v.kind === 'tile' && opts.includes(v.i) ? v.i : null;
    const verb = S.phase === 'fly' ? 'Bay tới' : 'Hạ cấp';
    const hint = S.phase === 'fly'
      ? `Bấm một ô trên bàn cờ để bay tới (trừ ${esc(T[GO_JAIL].name)}). Qua ${esc(mapOf(S).terms.start)} vẫn nhận lương.`
      : 'Bấm một ô sáng trên bàn cờ: công trình đó bị hạ 1 bậc, chủ không được hoàn tiền.';
    return `<div class="dock">
      <span class="human" style="font-size:14px">${hint}</span>
      <div class="row">${btn(S.phase, sel != null ? `${verb} ${esc(T[sel].name)}` : 'Chọn một ô trên bàn cờ', 'primary', { arg: sel ?? '', disabled: busy || sel == null })}</div>
    </div>`;
  }
  if (S.phase === 'gamble') {
    const r = betRange(S), T = mapOf(S).tiles, tgt = S.choice ? S.choice.target : null;
    const bet = Math.min(r.max, Math.max(r.min, ctx.bet || r.min));
    const risk = tgt == null ? 'không bị đưa đi đâu' : S.owner[tgt] != null ? `bị đưa tới ${esc(T[tgt].name)}, trả thuê ${rentFor(S, tgt)} ${CUR}` : `bị đưa tới ${esc(T[tgt].name)} (chưa có chủ)`;
    return `<div class="dock gamble">
      <label class="bet"><span class="label">mức cược ${r.min}–${r.max}</span><input type="range" id="bet" min="${r.min}" max="${r.max}" step="${r.step}" value="${bet}"${busy ? ' disabled' : ''}><b id="betv">${bet} ${CUR}</b></label>
      <div class="row">${btn('gamble', 'Chẵn', 'primary', { arg: 'even', disabled: busy })}${btn('gamble', 'Lẻ', 'primary', { arg: 'odd', disabled: busy })}</div>
      <span class="label">thắng: +<span id="betw">${bet * 2}</span> ${CUR} · thua: mất cược và ${risk}</span>
    </div>`;
  }
  if (S.phase === 'buy') {
    const t = mapOf(S).tiles[p.pos];
    return `<div class="dock">
      <div class="row">${btn('buy', `Mua ${t.name} · ${t.price} ${CUR}`, 'primary', d)}${btn('skip', 'Bỏ qua', '', d)}</div>
      <span class="label">mua xong còn ${money(p.money - t.price)} ${CUR} · phím B mua · S bỏ qua</span>
    </div>`;
  }
  return `<div class="dock">
    <div class="row">${btn('end', 'Kết thúc lượt', 'primary', d)}${claimBtn(S, ctx)}</div>
    <span class="label">xây nhà hoặc thế chấp trước khi kết thúc lượt · phím E</span>
  </div>`;
}

function landsHtml(S, ctx) {
  const me = ctx.me;
  if (me < 0) return '<p class="label empty-note">bạn đang xem ván này</p>';
  const mine = Object.keys(S.owner).map(Number).filter(i => S.owner[i] === me).sort((a, b) => a - b);
  if (!mine.length) return '<p class="label empty-note">chưa có mảnh đất nào. Dừng ở ô trống để mua.</p>';
  const canAct = ctx.mine && !ctx.busy;
  const ok = (type, i) => canAct && canManage(S, type, i);
  const M = mapOf(S), TILES = M.tiles, DISTRICTS = M.districts;
  return `<div class="lands">${mine.map(i => {
    const t = TILES[i], h = S.houses[i] || 0;
    const meta = S.mort[i] ? 'đang thế chấp' : t.type === 'prop' ? `${h === 5 ? 'phố' : h + ' nhà'}${S.reno && S.reno[i] ? ' · đã cải tạo' : ''} · thuê ${rentFor(S, i)}${!h && ownsGroup(S, me, t.d) ? ' (cả quận)' : ''}` : t.type === 'station' ? `${ownedOfType(S, me, 'station')} ga · thuê ${rentFor(S, i)}` : `${ownedOfType(S, me, 'util')} tiện ích`;
    const acts = [];
    if (t.type === 'prop' && !S.mort[i]) {
      if (ownsGroup(S, me, t.d) && h < 5) acts.push(btn('build', `+ ${h === 4 ? 'Phố' : 'Nhà'} · ${DISTRICTS[t.d].house}`, 'sm', { arg: i, disabled: !ok('build', i) }));
      if (h > 0 && !(S.reno && S.reno[i])) acts.push(btn('renovate', `Cải tạo · ${DISTRICTS[t.d].house}`, 'sm', { arg: i, disabled: !ok('renovate', i) }));
      if (h > 0) acts.push(btn('sell', `Bán · +${DISTRICTS[t.d].house / 2}`, 'sm', { arg: i, disabled: !ok('sell', i) }));
    }
    if (S.mort[i]) acts.push(btn('unmort', `Chuộc · ${unmortCost(t)}`, 'sm', { arg: i, disabled: !ok('unmort', i) }));
    else if (!h) acts.push(btn('mort', `Thế chấp · +${t.price / 2}`, 'sm', { arg: i, disabled: !ok('mort', i) }));
    return `<div class="land"><span class="sw md ${swClass(t, M)}"></span><div style="display:flex;flex-direction:column;gap:1px;min-width:0"><button type="button" class="nm" data-tile="${i}">${t.name}</button><span class="meta">${meta}</span></div><div class="acts">${acts.join('')}</div></div>`;
  }).join('')}</div>`;
}

function devHtml(S, ctx) {
  const opts = [1, 2, 3, 4, 5, 6].map(n => `<option>${n}</option>`).join('');
  const v = currentView(S, ctx), vi = v.kind === 'tile' ? v.i : null;
  const canRoll = S.phase === 'roll' && !ctx.busy && S.winner == null;
  const M = mapOf(S), TILES = M.tiles;
  const cards = Object.entries(M.decks).flatMap(([k, d]) => d.cards.map((c, id) => `<option value="${k}:${id}">${esc(d.name)} ${String(id + 1).padStart(2, '0')} · ${esc(c.a)}</option>`)).join('');
  return `<div class="dev">
    <span class="label">công cụ dev · chỉ có ở ván thử</span>
    <div class="row">
      <label class="sr" for="dv1">xúc xắc 1</label><select id="dv1">${opts}</select><label class="sr" for="dv2">xúc xắc 2</label><select id="dv2">${opts}</select>
      ${btn('dev-roll', 'Lăn số này', 'xs', { disabled: !canRoll })}${btn('dev-money', '+500', 'xs', { arg: 500 })}${btn('dev-money', '−500', 'xs', { arg: -500 })}
    </div>
    <div class="row">
      ${vi != null ? btn('dev-goto', `Nhảy tới ${esc(TILES[vi].name)}`, 'xs', { arg: vi, disabled: !canRoll }) : ''}
      ${vi != null && buyable(TILES[vi]) && S.owner[vi] == null ? btn('dev-own', `Nhận ${esc(TILES[vi].name)}`, 'xs', { arg: vi }) : ''}
      ${btn('dev-own-district', 'Nhận cả quận', 'xs', { arg: vi ?? '', disabled: !(vi != null && TILES[vi].type === 'prop') })}
    </div>
    <div class="row"><label class="sr" for="dvc">thẻ</label><select id="dvc">${cards}</select>${btn('dev-card', 'Rút thẻ này', 'xs', { disabled: !canRoll })}</div>
  </div>`;
}

function sideHtml(S, ctx) {
  const p = S.players[S.turn], { me, mine, mode } = ctx, local = mode === 'local';
  const M = mapOf(S), TILES = M.tiles, king = S.secret && S.secret.th ? S.secret.th.king : null;
  const human = me < 0 && !local ? 'Bạn đang xem ván này.'
    : !mine ? `Pha ấm trà, chờ ${esc(p.name)} lăn xúc xắc.`
    : p.money < 0 ? 'Túi rỗng rồi. Bán gì đó, hoặc nhờ hàng xóm.'
    : p.jail ? 'Ngồi ghế đá, ngắm người qua lại.'
    : { move: 'Đi đường quen, hay liều vào sương?', roll: 'Xúc xắc đang chờ trong lòng bàn tay.', buy: 'Một mảnh phố đang chờ người đến ở.', end: 'Uống ngụm trà rồi chuyền xúc xắc.', fly: 'Vé đã trong tay, chỉ còn chọn nơi đến.', downgrade: 'Nhìn quanh bàn cờ, chọn một công trình.', gamble: 'Ván xúc xắc vỉa hè: cược bao nhiêu?' }[S.phase] || '';
  const title = local ? `Lượt của ${esc(p.name)}.` : mine ? 'Lượt của bạn.' : `Lượt của ${esc(p.name)}.`;
  const myCount = me >= 0 ? Object.values(S.owner).filter(o => o === me).length : 0;
  return `<aside class="side" aria-label="Lượt chơi">
    <div class="turn">
      <div class="strip"><span>Đến lượt ai?</span><span>${pad(S.turn)} / ${String(S.players.length).padStart(2, '0')}</span></div>
      <h2 class="h2" style="margin-top:4px">${title}</h2>
      <p class="human">${human}</p>
    </div>
    ${dockHtml(S, ctx)}
    <div class="players">${S.players.map((x, k) => {
      const chips = Object.keys(S.owner).map(Number).filter(i => S.owner[i] === k).sort((a, b) => a - b).map(i => `<span class="sw ${swClass(TILES[i], M)}" title="${esc(TILES[i].name)}"></span>`).join('');
      const tags = [S.xl ? `uy tín ${prestige(S, k).total}` : '', x.worker ? 'làm thuê' : '', k === me && !local ? '(bạn)' : '', king === k ? 'vua Thanh Hóa' : '', x.jail ? `${M.terms.jail.toLowerCase()} · thử ${x.jail}/3` : '', x.cards ? `vé ra ×${x.cards}` : '', x.discount ? `giảm 50% ×${x.discount}` : '', x.out ? 'đã rời phố' : ''].filter(Boolean).join(' · ');
      return `<div class="pl ${k === S.turn ? 'cur' : ''} ${x.out ? 'out' : ''}">
        ${pieceSvg(x.piece, 20)}
        <div class="info"><span class="nm">${esc(x.name)}${k === 0 && !local ? '<span class="social-badge">chủ phòng</span>' : ''}${x.online === false && !x.out ? '<span class="social-badge lost">mất kết nối</span>' : ''} <small>${esc(tags)}</small></span><span class="chips">${chips}</span></div>
        <span class="money ${x.money < 0 ? 'neg' : ''}">${money(x.money)}</span>
      </div>`;
    }).join('')}</div>
    ${socialHtml(ctx)}
    <div>
      <div class="tabs" role="tablist" aria-label="Thông tin">
        <button type="button" class="tab" role="tab" aria-selected="${ctx.tab === 'land'}" data-act="tab" data-arg="land">${local ? 'Đất của ' + esc(p.name) : 'Đất của tôi'} · ${local ? Object.values(S.owner).filter(o => o === S.turn).length : myCount}</button>
        <button type="button" class="tab" role="tab" aria-selected="${ctx.tab === 'log'}" data-act="tab" data-arg="log">Nhật ký</button>
        ${hasCustoms(S) ? `<button type="button" class="tab" role="tab" aria-selected="${ctx.tab === 'notes'}" data-act="tab" data-arg="notes">Sổ tay</button><button type="button" class="tab" role="tab" aria-selected="${ctx.tab === 'charter'}" data-act="tab" data-arg="charter">Hương ước · ${S.xl.customs.filter(c => c.known).length}/${S.xl.customs.length}</button>` : ''}
      </div>
      <div role="tabpanel">${ctx.tab === 'log' ? `<ul class="log">${S.log.map(l => `<li>${esc(l)}</li>`).join('')}</ul>`
        : ctx.tab === 'notes' && hasCustoms(S) ? notebookHtml(S, XT, ctx.marks || {})
        : ctx.tab === 'charter' && hasCustoms(S) ? charterHtml(S, XT)
        : landsHtml(S, ctx)}</div>
    </div>
    ${ctx.dev && S.opts.dev ? devHtml(S, ctx) : ''}
    <div class="side-foot"><span>Phố Giấy v${ctx.version}</span><span>${S.players.filter(x => !x.out).length} người còn chơi</span></div>
  </aside>`;
}

export function gameHtml(S, ctx) {
  const v = currentView(S, ctx), sel = v.kind === 'tile' ? v.i : -1, M = mapOf(S);
  const picking = ctx.mine && (S.phase === 'fly' || S.phase === 'downgrade');
  const picks = picking ? new Set(choiceTiles(S)) : null;
  const where = ctx.mode === 'local' ? 'ván thử trên máy này' : `phòng ${esc(ctx.room)}`;
  const head = `<header class="topbar">
      <div class="l"><span class="brand">Phố Giấy</span><span class="label">${esc(M.name)}${S.xl ? ' · Xóm lạ' : ''} · ${where} · ${roundLabel(S)} · ${S.players.length} người${ctx.watchers ? ` · ${ctx.watchers} người xem` : ''}${ctx.mode === 'guest' && ctx.me < 0 ? ' · <b>bạn đang xem</b>' : ''}</span></div>
      <div class="r">${ctx.net ? `<span class="social-net${ctx.net.ok ? '' : ' offline'}" role="status">${esc(ctx.net.text)}</span>` : ''}${S.winner != null ? btn('review-end', 'Xem kết quả', 'xs') : ''}${btn('layout', ctx.layout === 'go' ? 'Bố cục cũ' : 'Bố cục mới (thử)', 'xs ghost')}${btn('sound', ctx.sound ? 'Tắt tiếng' : 'Bật tiếng', 'xs ghost')}${btn('rules', 'Luật chơi', 'xs')}${btn('exit', ctx.mode === 'local' ? 'Thoát ván' : 'Rời phòng', 'xs')}</div>
    </header>
    ${ctx.banner ? `<div class="banner" role="status"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" stroke-width="1.5" aria-hidden="true"><path d="M3 12 a9 9 0 1 1 3 6.7"/><path d="M3 20 V13 H10"/></svg><b>${esc(ctx.banner)}</b><span class="human" style="font-size:14px">Bàn cờ vẫn ở đây. Đang thử nối lại mỗi 3 giây…</span></div>` : ''}
`;
  const top = head + (ctx.curtain != null ? curtainHtml(S, ctx) : '');
  if (ctx.layout === 'go') return top + goHtml(S, ctx, v, sel, picks, picking);
  return `${top}
    <main class="game" data-map="${M.id}">
      <section class="board-sec" aria-label="Bàn cờ">
        <div class="board${picking ? ' picking' : ''}">${M.tiles.map((t, i) => tileHtml(S, ctx, t, i, sel, picks)).join('')}${centerHtml(S, ctx)}</div>
      </section>
      ${sideHtml(S, ctx)}
    </main>`;
}

/**
 * L1 (bố cục thử `?layout=go`): bàn cờ chiếm cả màn, nghiêng 3D (CSS), thông tin nổi trên bàn.
 * Trên cùng: tiền mọi người. Dưới cùng: nút hành động. Thẻ đất / thẻ rút: cửa sổ bật lên.
 * Phần còn lại (đất, nhật ký, chat, công cụ dev) nằm trong ngăn kéo.
 */
function goHtml(S, ctx, v, sel, picks, picking) {
  const M = mapOf(S), local = ctx.mode === 'local';
  const chips = S.players.map((x, k) => `<div class="pl ${k === S.turn ? 'cur' : ''} ${x.out ? 'out' : ''}" style="--seat:${ownerColor(S, ctx, k)}" title="${esc(x.name)}">
      ${pieceSvg(x.piece, 20)}<span class="nm">${esc(x.name)}${k === ctx.me && !local ? ' <small>(bạn)</small>' : ''}</span>
      <span class="money ${x.money < 0 ? 'neg' : ''}">${money(x.money)}</span>${S.xl ? `<span class="rep" title="uy tín"><img src="../assets/xomla/icons/prestige.png" alt="uy tín">${prestige(S, k).total}</span>` : ''}</div>`).join('');
  const pop = ctx.popup && v ? (v.kind === 'card' ? eventCardHtml(S, v) : isFog(S, v.i) ? fogCardHtml() : deedHtml(S, v.i)) : '';
  const reveal = ctx.festReveal ? festRevealHtml(S, { pieceSvg }) : '';
  const fund = hasCustoms(S) ? `<div class="go-fund">${fundHtml(ctx.fundShown ?? S.xl.fund)}</div>` : '';
  // lệ ứng nghiệm / kết quả trình làng: hiện vài giây rồi tự tắt (main.js giữ danh sách)
  const flash = (ctx.customFx || []).map(ev => (ev.type === 'custom' ? customBannerHtml(ev, S, XT) : claimResultHtml(ev, S, XT))).join('');
  const claim = ctx.claim && hasCustoms(S)
    ? `<div class="go-claim" data-act="claim-close">${claimDialogHtml(ctx.claim.step, S, XT, ctx.claim.pick, XL_TUNE.claimFine).replace('<section class="custom-dialog"', '<section data-stop="1" class="custom-dialog"')}</div>` : '';
  // K5 (U16): thẻ bật lên nghiêng theo chuột, nút hành động nảy khi bấm
  const tilt = h => h.replace(/^(\s*<\w+)/, '$1 data-juice-tilt');
  const bounce = h => h.replaceAll('class="btn ', 'data-juice-bounce class="btn ');
  return `
    <main class="game go" data-map="${M.id}">
      <div class="players go-players" aria-label="Người chơi">${chips}${fund}</div>
      ${flash ? `<div class="go-custom" aria-live="polite">${flash}</div>` : ''}
      ${claim}
      <section class="board-sec go-stage" aria-label="Bàn cờ">
        <div class="cam"><div class="board-3d">
          <div class="board${picking ? ' picking' : ''}">${M.tiles.map((t, i) => tileHtml(S, ctx, t, i, sel, picks)).join('')}<div class="center go-center" aria-hidden="true"></div></div>
        </div></div><div class="board-objs" aria-hidden="true"></div>
      </section>
      <div class="go-dice">
        <span class="label">${roundLabel(S)}</span>
        <div class="dice-row">${dieSvg(S.dice[0], 'xúc xắc')}${dieSvg(S.dice[1], 'xúc xắc')}<span class="dice-sum">${S.dice[0] + S.dice[1]}</span></div>
        <p class="msg" aria-live="polite">${esc(S.msg)}</p>
        ${S.xl && S.round >= S.xl.rounds && S.winner == null ? '<img class="xl-final" src="../assets/xomla/banner-final.png" alt="Vòng 12, vòng cuối">' : ''}
        ${gambleResultHtml(S)}
      </div>
      ${reveal || (pop ? `<div class="go-pop" role="dialog" aria-label="Thông tin ô">${tilt(pop)}${btn('go-close', 'Đóng', 'xs ghost')}</div>` : '')}
      <div class="go-dock">${bounce(dockHtml(S, ctx))}</div>
      ${btn('drawer', ctx.drawer ? 'Đóng bảng' : 'Đất · nhật ký · chat', 'sm go-menu')}
      <div class="go-drawer${ctx.drawer ? ' open' : ''}">
        <div class="go-drawer-acts">${btn('layout', 'Bố cục cũ', 'xs ghost')}${ctx.gfxLabel ? btn('gfx', ctx.gfxLabel, 'xs ghost') : ''}${btn('sound', ctx.sound ? 'Tắt tiếng' : 'Bật tiếng', 'xs ghost')}${btn('rules', 'Luật chơi', 'xs')}${btn('exit', ctx.mode === 'local' ? 'Thoát ván' : 'Rời phòng', 'xs')}${btn('drawer', 'Đóng', 'xs ghost')}</div>
        ${sideHtml(S, ctx)}
      </div>
    </main>`;
}

// ============ KẾT THÚC VÁN ============
export function endHtml(S, ctx) {
  const st = S.stats, w = S.winner, n = S.players.length, M = mapOf(S), TILES = M.tiles;
  const argmax = arr => arr.reduce((b, v, i) => (v > arr[b] ? i : b), 0);
  const rentK = argmax(st.rent);
  const landEntries = Object.entries(st.lands).filter(([i]) => TILES[i].type !== 'corner' || i !== '0');
  const topLand = landEntries.sort((a, b) => b[1] - a[1])[0];
  const jailK = argmax(st.jails);
  const XL = S.xl && S.xl.final;
  const order = XL
    ? S.players.map((p, k) => k).sort((a, b) => XL[b].total - XL[a].total || (a === w ? -1 : b === w ? 1 : 0))
    : S.players.map((p, k) => k).sort((a, b) => (a === w ? -1 : b === w ? 1 : (st.outRound[b] ?? 1e9) - (st.outRound[a] ?? 1e9)));
  const xlRow = k => `uy tín ${XL[k].total} · tài sản ${XL[k].worth} · khai hoang ${XL[k].explore}${XL[k].rules ? ' · lệ ' + XL[k].rules : ''}${XL[k].games ? ' · hội ' + XL[k].games : ''}`;
  // biểu đồ tài sản
  const series = st.worth, maxV = Math.max(1, ...series.flat());
  const X = i => (series.length < 2 ? 0 : (i / (series.length - 1)) * 600), Y = v => 186 - (v / maxV) * 170;
  const dash = ['', '6 3', '2 3', '8 3 2 3', '1 2', '4 4'];
  const lines = S.players.map((p, k) => `<polyline points="${series.map((row, i) => `${X(i).toFixed(1)},${Y(row[k] ?? 0).toFixed(1)}`).join(' ')}" fill="none" stroke="${pieceColor(p.piece)}" stroke-width="${k === w ? 3 : 1.6}" stroke-dasharray="${k === w ? '' : dash[k % dash.length]}"/>`).join('');
  return `<main class="page">
    <div class="topline"><span class="t">Phố Giấy / ${ctx.mode === 'local' ? 'Ván thử' : 'Phòng ' + esc(ctx.room)} / Kết thúc</span><span class="label">${S.round} vòng · ${n} người</span></div>
    <div class="end-hero">
      <div class="txt">
        <span class="kicker">${XL ? 'Ai được cả xóm nể?' : 'Ai giữ được phố?'}</span>
        <h1 class="h1">${esc(S.players[w].name)} ${XL ? 'có uy tín nhất xóm.' : 'giữ được phố.'}</h1>
        <p class="human" style="font-size:18px;max-width:620px">${XL ? `Sau ${S.xl.rounds} vòng, sương đã tan ở ${S.xl.seen.filter(Boolean).length}/40 ô. Người mới đến giờ đã thành hàng xóm.` : 'Những người còn lại đã bán nhà, thế chấp đất, rồi lần lượt rời phố. Phố vẫn còn đó, và những người đã sống ở đây.'}</p>
        <div class="row" style="display:flex;gap:12px;flex-wrap:wrap;margin-top:8px">
          ${ctx.mode !== 'guest' ? btn('new', ctx.mode === 'host' ? 'Chơi ván mới, cùng phòng' : 'Chơi ván mới', 'primary lg') : '<span class="label">chờ chủ phòng mở ván mới…</span>'}
          ${btn('review', 'Xem lại bàn cờ', 'lg')}${btn('exit', 'Về trang đầu', 'ghost lg')}
        </div>
      </div>
      <svg viewBox="0 0 360 220" aria-hidden="true">
        <line x1="0" y1="210" x2="360" y2="210" stroke="var(--ink)" stroke-width=".8"/>
        <rect x="40" y="120" width="40" height="90" fill="var(--d5)"/><rect x="90" y="80" width="46" height="130" fill="var(--d5)"/><circle cx="113" cy="62" r="14" fill="none" stroke="var(--accent)" stroke-width="2"/>
        <rect x="146" y="140" width="36" height="70" fill="none" stroke="var(--ink)" stroke-width=".8"/><path d="M140 140 L164 120 L188 140" fill="none" stroke="var(--ink)" stroke-width=".8"/>
        <path d="M150 30 Q230 60 330 30" fill="none" stroke="var(--ink)" stroke-width=".6"/>
        <circle cx="190" cy="44" r="7" fill="var(--accent)"/><circle cx="240" cy="50" r="7" fill="var(--accent-2)"/><circle cx="290" cy="44" r="7" fill="var(--accent)"/>
        <g fill="none" stroke="var(--ink)" stroke-width="1.6"><circle cx="250" cy="160" r="6" fill="var(--ink)"/><path d="M250 166 V186 M238 170 L250 176 L262 166 M250 186 L242 208 M250 186 L258 208"/></g>
      </svg>
    </div>
    <div class="stats">
      <div class="stat"><b style="color:var(--accent)">${money(netWorth(S, w))}</b><span class="label">${CUR} tài sản của ${esc(S.players[w].name)}</span></div>
      <div class="stat"><b style="color:var(--cool-2)">${money(st.rent[rentK])}</b><span class="label">${CUR} tiền thuê ${esc(S.players[rentK].name)} thu được</span></div>
      <div class="stat"><b>${topLand ? esc(TILES[topLand[0]].name) : '—'}</b><span class="label">ô được dừng chân nhiều nhất${topLand ? ' · ' + topLand[1] + ' lần' : ''}</span></div>
      <div class="stat"><b>${st.jails[jailK]}</b><span class="label">lần ${esc(S.players[jailK].name)} vào ${esc(M.terms.jail)}</span></div>
    </div>
    ${XL ? xlTitlesHtml(S, order, xlTitles(S), pieceSvg) : ''}
    <div class="end-bottom">
      <figure>
        <figcaption>Tài sản theo vòng</figcaption>
        <svg viewBox="0 0 600 200" role="img" aria-label="Biểu đồ tài sản ${n} người chơi theo vòng">
          <g stroke="var(--neutral)" stroke-width=".5"><line x1="0" y1="${Y(maxV / 2)}" x2="600" y2="${Y(maxV / 2)}"/><line x1="0" y1="${Y(maxV)}" x2="600" y2="${Y(maxV)}"/></g>
          <line x1="0" y1="188" x2="600" y2="188" stroke="var(--ink)" stroke-width=".8"/>
          ${lines}
          <g font-family="IBM Plex Mono, monospace" font-size="11" fill="var(--ink-2)"><text x="2" y="${Y(maxV) - 4}">${money(maxV)}</text><text x="2" y="${Y(maxV / 2) - 4}">${money(Math.round(maxV / 2))}</text></g>
        </svg>
        <div class="legend">${S.players.map((p, k) => `<span><i style="background:${pieceColor(p.piece)}"></i>${esc(p.name)}</span>`).join('')}</div>
      </figure>
      <div class="rank">
        <span class="rank-title" style="padding-bottom:8px">${XL ? 'Bảng uy tín' : 'Thứ tự rời phố'}</span>
        ${order.map((k, i) => `<div class="r ${i === 0 ? 'first' : ''}"><span class="mono" style="color:${i === 0 ? 'var(--accent)' : 'var(--ink-2)'}">${String(i + 1).padStart(2, '0')}</span>${pieceSvg(S.players[k].piece, 18)}<span style="font-weight:${i === 0 ? 700 : 600}">${esc(S.players[k].name)}</span><span class="label">${XL ? xlRow(k) : k === w ? 'còn lại' : st.outRound[k] ? 'vòng ' + st.outRound[k] : ''}</span></div>`).join('')}
      </div>
    </div>
  </main>`;
}

// ============ LỖI, HỘP THOẠI ============
export function errorHtml({ kicker = 'Có trục trặc', title, text, table = null, primary = null }) {
  return `<main class="page"><div class="err-card">
    <span class="kicker">${esc(kicker)}</span>
    <h1 class="h3" style="font-size:26px">${esc(title)}</h1>
    ${table ? `<div class="vtable">${table.map(([a, b, bad]) => `<span class="label">${esc(a)}</span><span class="${bad ? 'bad' : ''}">${esc(b)}</span>`).join('')}</div>` : ''}
    <p class="human">${esc(text)}</p>
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:8px">${primary ? btn(primary[0], primary[1], 'primary') : ''}${btn('home', 'Về trang đầu', primary ? 'ghost' : 'primary')}</div>
  </div></main>`;
}

export function modalHtml(m) {
  return `<div class="modal-bg" data-act="modal-cancel"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="mtitle" data-stop="1">
    <div class="strip"><span>${esc(m.strip || 'Phố Giấy')}</span><span>${esc(m.stripR || '')}</span></div>
    ${m.kicker ? `<span class="kicker">${esc(m.kicker)}</span>` : ''}
    <h2 class="h3" id="mtitle" style="font-size:24px">${esc(m.title)}</h2>
    ${m.html || (m.text ? `<p class="human">${esc(m.text)}</p>` : '')}
    <div class="row">${m.ok ? btn('modal-ok', esc(m.ok), m.danger ? 'dark' : 'primary') : ''}${btn('modal-cancel', esc(m.cancel || 'Đóng'), '')}</div>
  </section></div>`;
}

export const rulesHtml = (M = MAPS.vietnam, xl = false) => `${xl && XT?.customsHelp ? `<h3 class="h3">Lệ làng (Xóm lạ)</h3><ul class="human" style="font-style:normal;font-family:var(--font-sans);font-size:14px;color:var(--ink)">${XT.customsHelp.map(l => `<li>${esc(l.replaceAll('{fine}', XL_TUNE.claimFine))}</li>`).join('')}</ul><h3 class="h3">Luật chung</h3>` : ''}<ol class="human" style="font-style:normal;font-family:var(--font-sans);font-size:14px;color:var(--ink)">
  <li>Mỗi người bắt đầu với ${money(START_MONEY)} ${CUR}. Đi qua <b>${M.terms.start}</b> nhận ${SALARY} ${CUR}.</li>
  <li>Dừng ở đất chưa có chủ: mua hoặc bỏ qua. Đất có chủ: trả tiền thuê, gấp đôi nếu chủ có cả quận.</li>
  <li>Có cả quận thì xây nhà, xây đều từng ô; 4 nhà rồi lên <b>phố</b>.</li>
  <li>Lăn đôi được lăn tiếp; 3 lần đôi liền hoặc dừng ở <b>${M.terms.goJail}</b> thì vào <b>${M.terms.jail}</b>.</li>
  <li>Ở ${M.terms.jail}: lăn đôi, trả ${BAIL} ${CUR} hoặc dùng vé. Sau 3 lần thử phải trả.</li>
  <li>Thiếu tiền: bán nhà, thế chấp đất. Vẫn âm thì phá sản. Người cuối cùng còn lại giữ được phố.</li>
  ${M.id === 'vietnam' ? '<li>Thẻ <b>Vận mệnh</b>: có thẻ cho bay tới ô bất kỳ, hạ cấp nhà đối thủ, giảm nửa tiền thuê, hoặc kéo bạn vào một ván cược chẵn lẻ: thua thì mất cược và bị đưa tới ô của đối thủ có tiền thuê cao nhất.</li>' : ''}
</ol>`;
