const names = { auction: 'Đấu giá kín', baucua: 'Bầu cua', market: 'Đoán giá chợ' };
const faces = ['bau', 'cua', 'tom', 'ca', 'ga', 'nai'];
const faceNames = ['Bầu', 'Cua', 'Tôm', 'Cá', 'Gà', 'Nai'];
const safe = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const integer = (value, fallback = 0) => Number.isFinite(Number(value)) ? Math.trunc(Number(value)) : fallback;
const image = (path, alt, className = '') => `<img class="${className}" src="../../assets/xomla/${path}" alt="${safe(alt)}">`;

/** Chỉ nhận dữ liệu công khai của S.fest; picks kín không được đọc hoặc dựng ra HTML. */
export function festivalHtml(secret, me, ctx = {}) {
  if (!secret || !names[secret.kind]) return '';
  const seats = Array.isArray(secret.seats) ? secret.seats : [];
  const picked = Array.isArray(secret.picked) ? secret.picked : [];
  const result = secret.result;
  const done = !!(secret.done || result);
  const players = ctx.players || [];
  const who = k => safe(players[k]?.name || `Người ${k + 1}`);
  const bounds = ctx.bounds || { min: secret.kind === 'market' ? 0 : 10, max: secret.kind === 'market' ? 100 : 300, step: secret.kind === 'market' ? 1 : 10 };
  const min = integer(bounds.min), max = Math.max(min, integer(bounds.max, 100)), step = Math.max(1, integer(bounds.step, 1));
  const value = Math.max(min, Math.min(max, integer(ctx.value, min)));
  const seconds = Math.max(0, Math.ceil((integer(secret.deadline, Date.now()) - integer(ctx.now, Date.now())) / 1000));
  const selected = picked.includes(me), winner = result?.winner;
  const status = `<div class="fest-status" aria-label="Người đã chọn">${seats.map(k => `<span class="${picked.includes(k) ? 'picked' : ''}">${who(k)} <b>${picked.includes(k) ? '✓ Đã chọn' : '○ Đang chờ'}</b></span>`).join('')}</div>`;
  const slider = (label, suffix = '') => `<label class="fest-slider">${label}<input id="fv" type="range" min="${min}" max="${max}" step="${step}" value="${value}" ${selected || done ? 'disabled' : ''}><output id="fvv">${value}</output>${suffix}<small>${min}–${max}</small></label>`;
  let art = '', form = '', reveal = '';
  if (secret.kind === 'auction') {
    art = image(`envelope-${done ? 'open' : 'closed'}.png`, done ? 'Phong bì đã mở' : 'Phong bì niêm kín', 'fest-envelope');
    form = `<p>Ô ${integer(secret.data?.i) + 1} · ${safe(ctx.tileName || 'ô đất vừa mở')} · giá sàn ${min}</p>${slider('Giá trong phong bì', ' xu')}<label>Nhập giá <input id="fest-number" type="number" min="${min}" max="${max}" step="${step}" value="${value}" ${selected || done ? 'disabled' : ''}></label><div class="fest-actions"><button data-fest="pick" data-kind="auction" ${selected || done ? 'disabled' : ''}>Bỏ phong bì</button><button data-fest="pass" ${selected || done ? 'disabled' : ''}>Không đặt</button></div>`;
    reveal = `<div class="fest-reveal"><h3>Phong bì đã lật</h3><div class="fest-bids">${seats.map(k => `<div class="${k === winner ? 'winner' : ''}">${image('envelope-open.png', '')}<span>${who(k)}</span>${k === winner ? '<strong>Thắng</strong>' : ''}</div>`).join('')}</div><p>${winner == null ? 'Không ai thắng.' : `${who(winner)} thắng · trả ${integer(result.price)} xu.`}</p></div>`;
  } else if (secret.kind === 'baucua') {
    const face = faces.includes(ctx.face) ? ctx.face : faces[0];
    const hits = new Set(result?.dice || []);
    art = `<div class="fest-mat-wrap">${image('baucua/mat.png', 'Chiếu bầu cua sáu cửa', 'fest-mat')}${done ? `<div class="fest-mat-hits">${[5, 0, 4, 3, 1, 2].map(n => `<span class="${hits.has(n) || hits.has(faces[n]) ? 'hit' : ''}"></span>`).join('')}</div>` : ''}</div>`;
    form = `<p>Chọn một cửa, rồi đặt cược. Mỗi hột trùng cửa trả thêm một lần tiền cược.</p><div class="fest-faces">${faces.map((x, i) => `<button class="${x === face ? 'active' : ''}" data-face="${x}" aria-pressed="${x === face}" ${selected || done ? 'disabled' : ''}>${image(`baucua/${x}.png`, faceNames[i])}<span>${faceNames[i]}</span></button>`).join('')}</div>${slider('Tiền cược', ' xu')}<button data-fest="pick" data-kind="baucua" ${selected || done ? 'disabled' : ''}>Đặt tiền</button>`;
    reveal = `<div class="fest-reveal"><h3>Ba hột đã lăn</h3><div class="fest-dice">${(result?.dice || []).map(x => image(`baucua/die-${faces[x] || x}.png`, 'Kết quả bầu cua')).join('')}</div><p>${faces.map((x, i) => (result?.dice || []).some(d => d === i || d === x) ? faceNames[i] : '').filter(Boolean).join(' · ')}</p><div class="fest-net">${seats.map(k => `<span>${who(k)} <b>${integer(result?.net?.[k]) >= 0 ? '+' : ''}${integer(result?.net?.[k])}</b></span>`).join('')}</div></div>`;
  } else {
    art = `<div class="fest-market-art"><div class="fest-item" aria-label="Món hàng chợ">Món hàng ${integer(secret.data?.item) + 1}</div>${image('market-scale.png', 'Cân chợ', 'fest-scale')}</div>`;
    form = `<p>Ghi kín một số 0–100. Ai gần 2/3 trung bình của cả bàn nhất sẽ thắng.</p>${slider('Số của bạn')}<label>Nhập số <input id="fest-number" type="number" min="0" max="100" value="${value}" ${selected || done ? 'disabled' : ''}></label><button data-fest="pick" data-kind="market" ${selected || done ? 'disabled' : ''}>Ghi kín số này</button>`;
    const target = Math.max(0, Math.min(100, Number(result?.target) || 0));
    reveal = `<div class="fest-reveal"><h3>Vạch 2/3 trung bình</h3><div class="fest-axis"><i style="left:${target}%"></i></div><p>Mốc cần đoán: <strong>${target.toFixed(1)}</strong> / 100 · ${Array.isArray(result?.winners) ? result.winners.map(who).join(', ') : '—'} thắng.</p></div>`;
  }
  return `<section class="go-pop festival festival-${secret.kind}" role="dialog" aria-modal="true" aria-label="${names[secret.kind]}"><header><span>HỘI LÀNG · ${names[secret.kind]}</span><strong class="fest-clock" aria-live="off">${done ? 'Đã lật' : `${seconds}s`}</strong></header><div class="fest-art">${art}</div>${done ? reveal : selected ? '<p class="fest-submitted">✓ Đã nộp kín. Đợi mọi người cùng lật.</p>' : form}${status}<p class="fest-note">${picked.length}/${seats.length} người đã chọn · chưa hiện lựa chọn của người khác</p></section>`;
}
