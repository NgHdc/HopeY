// K4: giao diện lệ làng trong bố cục go (chỉ dựng HTML, không cần trình duyệt).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createGame, applyAction, viewFor } from '../src/core/rules.js';
import * as V from '../src/ui/view.js';

const TEXT = JSON.parse(readFileSync(new URL('../content/xomla.json', import.meta.url), 'utf8'));
V.setFestContent(TEXT);
const xl = () => {
  const S = createGame(['An', 'Bình', 'Chi'], { seed: 5, map: 'vietnam', xomla: true, dev: true });
  S.xl.customs = [{ id: 'si_dien', cond: 'under500', owner: null, known: false }, { id: 'phep_vua', cond: 'richest', owner: 1, known: true }];
  S.xl.notes = { si_dien: [{ r: 1, seat: 0, i: 5, dice: [2, 3], before: 700, after: 650, with: [] }], phep_vua: [] };
  S.xl.fund = 230;
  return S;
};
const ctx = (over = {}) => ({ me: 0, mine: true, mode: 'local', room: '', status: '', dev: false, version: 't', busy: false, tab: 'land', layout: 'go', popup: false, customFx: [], marks: {}, ...over });

test('HUD có hũ quỹ; khay đầu lượt có nút Trình làng bật được', () => {
  const S = xl(), h = V.gameHtml(S, ctx());
  assert.match(h, /class="go-fund"/);
  assert.match(h, /data-fund-value="230"/);
  assert.match(h, /data-act="claim-open"(?![^>]*disabled)/);
  assert.equal(V.claimBlock(S, ctx()), '');
});

test('nút Trình làng mờ kèm lý do: chưa tới lượt, đã trình lượt này, không đủ tiền phạt', () => {
  const S = xl();
  assert.match(V.claimBlock(S, ctx({ mine: false })), /lượt/);
  const C = structuredClone(S); C.xl.claimed = true;
  assert.ok(V.claimBlock(C, ctx()).length > 0);
  const P = structuredClone(S); P.players[0].money = 10;
  assert.match(V.claimBlock(P, ctx()), /80/);
  assert.match(V.gameHtml(P, ctx()), /data-act="claim-open" disabled title="/);
  assert.equal(V.claimBlock(createGame(['A', 'B'], { seed: 1 }), ctx()), 'none', 'cổ điển không có nút');
});

test('máy khách: sổ tay và cửa sổ trình làng không lộ điều kiện lệ chưa lộ, hương ước hiện lệ đã lộ', () => {
  const S = viewFor(xl(), 2);
  const notes = V.gameHtml(S, ctx({ tab: 'notes', me: 2, mode: 'guest', mine: false }));
  assert.match(notes, /Sổ tay/);
  assert.ok(!notes.includes(TEXT.customs.find(c => c.id === 'si_dien').hint), 'hint lệ chưa lộ không hiện');
  const charter = V.gameHtml(S, ctx({ tab: 'charter' }));
  assert.match(charter, /Hương ước · 1\/2/);
  assert.ok(charter.includes(TEXT.customConds.richest));
  const dlg = V.gameHtml(S, ctx({ claim: { step: 3, pick: { id: 'si_dien', ev: 'buy' } } }));
  assert.match(dlg, /custom-dialog/);
  assert.match(dlg, /80/, 'tiền phạt lấy từ XL_TUNE');
});

test('banner lệ ứng nghiệm và con dấu trình làng nằm trên bàn', () => {
  const S = xl();
  const h = V.gameHtml(S, ctx({ customFx: [{ type: 'custom', id: 'si_dien', seat: 0, fx: { fund: 50 }, line: 1 }, { type: 'claim', seat: 1, ok: false }] }));
  assert.match(h, /class="go-custom"/);
  assert.match(h, /custom-banner/);
  assert.match(h, /custom-stamp wrong/);
});

test('trình làng qua action rồi vẽ lại: hũ quỹ giảm nửa, hương ước có thêm lệ', () => {
  const S = xl();
  const r = applyAction(S, 0, { type: 'claim', id: 'si_dien', ev: 'buy', cond: 'under500' });
  assert.ok(r.ok);
  const h = V.gameHtml(r.state, ctx({ tab: 'charter' }));
  assert.match(h, /data-fund-value="120"/);
  assert.match(h, /Hương ước · 2\/2/);
});

test('luật chơi có mục lệ làng khi đang chơi Xóm lạ', () => {
  assert.match(V.rulesHtml(undefined, true), /Lệ làng/);
  assert.doesNotMatch(V.rulesHtml(), /Lệ làng/);
});
