import test from 'node:test';
import assert from 'node:assert/strict';
import { customBannerHtml, notebookHtml, claimDialogHtml, claimResultHtml, fundHtml, charterHtml } from '../../src/render/customs.js';

const text = { customs: [{ id: 'si_dien', name: 'Lệ Sĩ diện', teaser: 'Lời hé mở', hint: 'BÍ_MẬT_HINT_937', fire: ['{name} nộp tiền'] }, { id: 'khao_lang', name: 'Lệ Khao làng', teaser: 'Lời hé mở khác', hint: 'Gợi ý đã lộ', fire: [] }], customEvents: { buy: 'Mua đất', land: 'Dừng chân' }, customConds: { under500: 'Dưới 500', over1500: 'Trên 1.500' }, noClaim: { money: 'Cần {fine} tiền mặt.' }, customsHelp: ['Đoán sai nộp {fine} vào quỹ đình.'] };
const view = { players: [{ name: 'Lan' }, { name: 'An' }], xl: { fund: 230, customs: [{ id: 'si_dien', owner: null, known: false, cond: 'BÍ_MẬT_937' }, { id: 'khao_lang', owner: 1, known: true, cond: 'over1500' }], notes: { si_dien: [{ r: 2, seat: 0, i: 5, dice: [2, 4], before: 600, after: 550, with: [1] }] } } };

test('không ghép điều kiện kín của lệ chưa lộ vào bất kỳ HTML nào', () => {
  const html = [customBannerHtml({ type: 'custom', id: 'si_dien', seat: 0, fx: { fund: 50 } }, view, text), notebookHtml(view, text), claimDialogHtml(1, view, text), claimDialogHtml(2, view, text), claimDialogHtml(3, view, text), claimResultHtml({ type: 'claim', seat: 0, ok: false }, view, text), fundHtml(230), charterHtml(view, text)].join('');
  assert.doesNotMatch(html, /BÍ_MẬT_937/);
  assert.doesNotMatch(html, /BÍ_MẬT_HINT_937/);
  assert.match(notebookHtml(view, text), /Lời hé mở/);
  assert.match(charterHtml(view, text), /Gợi ý đã lộ/);
  assert.match(charterHtml(view, text), /Trên 1\.500/);
  assert.doesNotMatch(charterHtml(view, text), /Sĩ diện/);
});

test('escape chữ từ view, text, marks và sự kiện; sai không lộ lựa chọn', () => {
  const bad = '<img src=x onerror=alert(1)>';
  const v = structuredClone(view), t = structuredClone(text);
  v.players[0].name = bad; t.customs[0].name = bad; t.customConds.under500 = bad;
  const html = [customBannerHtml({ type: 'custom', id: 'si_dien', seat: 0, fx: { fund: 50 } }, v, t), notebookHtml(v, t, { si_dien: { under500: bad } }), claimDialogHtml(3, v, t, { cond: 'under500' }), claimResultHtml({ type: 'claim', seat: 0, ok: true, pot: 100 }, v, t)].join('');
  assert.doesNotMatch(html, /<img/);
  assert.match(html, /&lt;img/);
  const wrong = claimResultHtml({ type: 'claim', ok: false, id: bad, ev: bad, cond: bad }, v, t);
  assert.equal(wrong.includes(bad), false);
  assert.match(wrong, />SAI</);
});

test('trình làng đủ ba bước và quỹ chia bốn bậc', () => {
  assert.match(claimDialogHtml(1, view, text), /data-claim-id/);
  assert.match(claimDialogHtml(2, view, text), /data-claim-ev/);
  const final = claimDialogHtml(3, view, text, { id: 'si_dien', ev: 'buy', cond: 'under500' });
  assert.match(final, /Đoán sai nộp 80 vào quỹ đình/);
  assert.match(claimDialogHtml(3, view, text, {}, 90), /Đoán sai nộp 90 vào quỹ đình/);
  assert.match(final, /data-claim-submit/);
  assert.deepEqual([0, 50, 230, 400].map(n => fundHtml(n).match(/data-fund-level="(\d)"/)[1]), ['0', '1', '2', '3']);
});
