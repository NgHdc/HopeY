// U15: HTML thuần từ viewFor; không truy cập state kín của máy chủ.
import { customOf } from '../core/customs.js';
import { XL_TUNE } from '../core/rules.js';
export const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const e = escapeHtml;
const customs = view => view?.xl?.customs ?? [];
const copy = (text, id) => text?.customs?.find(c => c.id === id) ?? {};
const player = (view, seat) => view?.players?.[seat]?.name ?? `Ghế ${Number(seat) + 1}`;
const icon = id => `<span class="custom-icon" data-icon="${e(id)}" aria-hidden="true"></span>`;
const name = (view, text, id) => copy(text, id).name ?? customs(view).find(c => c.id === id)?.name ?? id;
const money = n => Number.isFinite(Number(n)) ? Math.round(Number(n)).toLocaleString('vi-VN') : '0';
const LABEL = { fund: n => `nộp ${money(n)} vào quỹ`, fundPct: n => `nộp ${money(n)}% tiền mặt vào quỹ`, each: n => n < 0 ? `trả mỗi người ${money(-n)}` : `nhận từ mỗi người ${money(n)}`, shared: n => `cùng người đứng chung nhận ${money(n)}`, again: () => 'được đổ thêm một lượt' };
const effect = fx => Object.entries(fx ?? {}).map(([key, value]) => LABEL[key]?.(value)).filter(Boolean).join(' · ');
const condLabel = (text, id) => text?.customConds?.[id] ?? id;
const eventLabel = (text, id) => text?.customEvents?.[id] ?? id;
const revealed = c => c?.known === true;

export function customBannerHtml(ev, view, text) {
  if (ev?.type !== 'custom') return '';
  const c = customs(view).find(item => item.id === ev.id);
  if (!c) return '';
  const person = player(view, ev.seat);
  const lines = copy(text, c.id).fire ?? [];
  const line = lines.length ? lines[Math.abs(Number(ev.line ?? 0)) % lines.length].replaceAll('{name}', person) : '';
  return `<aside class="custom-banner" role="status">${icon(c.id)}<div><b>${e(name(view, text, c.id))} ứng nghiệm</b><p>${e(person)} · ${e(effect(ev.fx))}</p>${line ? `<small>${e(line)}</small>` : ''}</div></aside>`;
}

const noteRow = (n, view) => `<tr><td>${e(n.r)}</td><td>${e(player(view, n.seat))}</td><td>${e(n.i)}</td><td>${e((n.dice ?? []).join(' + '))}</td><td>${e(money(n.before))} → ${e(money(n.after))}</td><td>${e((n.with ?? []).map(s => player(view, s)).join(', ') || '—')}</td></tr>`;
export function notebookHtml(view, text, marks = {}) {
  return `<section class="custom-notebook"><h2>${icon('notebook')} Sổ tay lệ làng</h2>${customs(view).map(c => {
    const rows = view?.xl?.notes?.[c.id] ?? [];
    const known = revealed(c);
    const conditions = known ? `<p class="custom-reveal">KHI ${e(eventLabel(text, customOf(c.id)?.ev ?? ''))} · MÀ ${e(condLabel(text, c.cond))} · THÌ ${e(effect(customOf(c.id)?.fx))}<br>Chủ lệ: ${e(c.owner == null ? '—' : player(view, c.owner))}</p>` : `<div class="custom-mark-grid" aria-label="Giả thuyết điều kiện">${Object.entries(text?.customConds ?? {}).map(([id, label]) => `<button type="button" data-mark-custom="${e(c.id)}" data-mark-cond="${e(id)}" aria-label="${e(label)}: ${e(marks?.[c.id]?.[id] ?? '?')}"><span>${e(marks?.[c.id]?.[id] ?? '?')}</span>${e(label)}</button>`).join('')}</div>`;
    return `<article class="custom-entry${known ? ' is-known' : ''}"><header>${icon(c.id)}<div><h3>${e(name(view, text, c.id))}</h3><span>${rows.length} lần ứng nghiệm${known ? ' · Đã lộ' : ''}</span></div></header>${known ? '' : `<p>${e(copy(text, c.id).teaser ?? '')}</p>`}<div class="custom-table-wrap"><table><thead><tr><th>Vòng</th><th>Ai</th><th>Ô</th><th>Xúc xắc</th><th>Tiền trước → sau</th><th>Cùng ô</th></tr></thead><tbody>${rows.map(n => noteRow(n, view)).join('') || '<tr><td colspan="6">Chưa có ghi chép</td></tr>'}</tbody></table></div>${known ? '' : conditions}</article>`;
  }).join('')}</section>`;
}

const GROUPS = [
  ['Tiền', ['round100', 'round50', 'under500', 'over1500']],
  ['Xúc xắc', ['doubles', 'low3', 'low4', 'high10', 'high11']],
  ['Vị trí', ['shared', 'alone']],
  ['Tài sản', ['poorest', 'belowAvg', 'richest', 'lead2', 'initial3', 'own5']],
  ['Vòng', ['oddRound', 'evenRound']],
];
export function claimDialogHtml(step, view, text, pick = {}, fine = XL_TUNE.claimFine) {
  const s = Math.max(1, Math.min(3, Number(step) || 1));
  const options = s === 1 ? `<div class="custom-options">${customs(view).filter(c => !revealed(c)).map(c => `<button type="button" data-claim-id="${e(c.id)}">${icon(c.id)} ${e(name(view, text, c.id))}</button>`).join('') || '<p>Không còn lệ chưa lộ.</p>'}</div>` : s === 2 ? `<div class="custom-options">${Object.entries(text?.customEvents ?? {}).map(([id, label]) => `<button type="button" data-claim-ev="${e(id)}" aria-pressed="${pick.ev === id}">${e(label)}</button>`).join('')}</div>` : GROUPS.map(([group, ids]) => `<fieldset><legend>${e(group)}</legend><div class="custom-options">${ids.filter(id => id in (text?.customConds ?? {})).map(id => `<button type="button" data-claim-cond="${e(id)}" aria-pressed="${pick.cond === id}">${e(condLabel(text, id))}</button>`).join('')}</div></fieldset>`).join('');
  const fineCopy = text?.customsHelp?.find(line => line.includes('{fine}')) ?? text?.noClaim?.money ?? 'Đoán sai nộp {fine} vào quỹ đình.';
  return `<section class="custom-dialog" role="dialog" aria-modal="true" aria-label="Trình làng"><header><span>TRÌNH LÀNG · ${s}/3</span><h2>${['Chọn lệ', 'Chọn sự kiện', 'Chọn điều kiện'][s - 1]}</h2></header><div class="custom-progress"><i style="--step:${s}"></i></div>${options}${s === 3 ? `<p class="custom-fine">${e(fineCopy.replaceAll('{fine}', money(fine)))}</p>` : ''}<footer>${s > 1 ? `<button type="button" data-claim-back="${s - 1}">← Quay lại</button>` : '<span></span>'}${s === 3 ? `<button type="button" data-claim-submit ${pick.id && pick.ev && pick.cond ? '' : 'disabled'}>Trình làng</button>` : `<button type="button" data-claim-next="${s + 1}" ${s === 1 && !pick.id || s === 2 && !pick.ev ? 'disabled' : ''}>Tiếp tục →</button>`}</footer></section>`;
}

export function claimResultHtml(ev, view, text) {
  if (ev?.type !== 'claim') return '';
  if (!ev.ok) return '<div class="custom-stamp wrong" role="status" aria-label="Sai">SAI</div>';
  const lines = text?.claim?.ok ?? [];
  const line = lines.length && Number.isInteger(ev.line) ? lines[Math.abs(ev.line) % lines.length] : '';
  return `<div class="custom-stamp ok" role="status"><b>TRÌNH LÀNG ĐÚNG</b><span>${e(player(view, ev.seat))} nhận ${e(money(ev.pot))} từ quỹ</span>${line ? `<small>${e(line)}</small>` : ''}</div>`;
}

export function fundHtml(amount) {
  const n = Math.max(0, Number(amount) || 0), level = n === 0 ? 0 : n < 150 ? 1 : n < 400 ? 2 : 3;
  return `<div class="custom-fund" data-fund-level="${level}" aria-label="Quỹ đình ${e(money(n))}"><span class="custom-fund-icon" aria-hidden="true"></span><span>QUỸ ĐÌNH<strong data-fund-value="${e(Math.round(n))}">${e(money(n))}</strong></span></div>`;
}

// Gọi sau mỗi lần cập nhật HUD; HTML gốc vẫn là hàm thuần để dùng trong render().
const fundAnimations = new WeakMap();
export function updateFund(el, amount) {
  if (!el) return;
  const old = Number(el.querySelector('[data-fund-value]')?.dataset.fundValue ?? amount) || 0;
  const target = Math.max(0, Math.round(Number(amount) || 0));
  const prior = fundAnimations.get(el);
  if (prior != null) cancelAnimationFrame(prior);
  el.innerHTML = fundHtml(target);
  const label = el.querySelector('[data-fund-value]');
  if (!label || old === target || typeof requestAnimationFrame !== 'function' || globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const start = performance.now(), duration = 450;
  function tick(now) {
    const t = Math.min(1, (now - start) / duration);
    label.textContent = money(old + (target - old) * (1 - (1 - t) ** 3));
    if (t < 1) fundAnimations.set(el, requestAnimationFrame(tick));
    else fundAnimations.delete(el);
  }
  fundAnimations.set(el, requestAnimationFrame(tick));
}

export function charterHtml(view, text) {
  const list = customs(view).filter(revealed);
  return `<section class="custom-charter"><h2>Hương ước</h2>${list.length ? list.map(c => `<article>${icon(c.id)}<div><h3>${e(name(view, text, c.id))}</h3><p>${e(copy(text, c.id).hint ?? '')}</p><p>KHI ${e(eventLabel(text, customOf(c.id)?.ev ?? ''))} · MÀ ${e(condLabel(text, c.cond))} · THÌ ${e(effect(customOf(c.id)?.fx))}</p><small>Chủ lệ: ${e(c.owner == null ? '—' : player(view, c.owner))}</small></div></article>`).join('') : '<p>Chưa có lệ nào được trình làng.</p>'}</section>`;
}
