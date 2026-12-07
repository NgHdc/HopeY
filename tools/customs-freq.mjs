// Đo mỗi lệ làng ứng nghiệm bao nhiêu lần một ván (mục tiêu 4–8, docs/NEXT_RELEASE.md cổng 1).
// Mỗi ván ép đúng một lệ (một biến thể điều kiện), bot 4 kiểu chơi trọn 12 vòng.
// node tools/customs-freq.mjs [số ván mỗi biến thể = 200]
import { createGame, applyAction } from '../src/core/rules.js';
import { CUSTOMS } from '../src/core/customs.js';
import { botSeats, botAct, botRng } from '../src/core/bots.js';

const N = +process.argv[2] || 200, styles = ['landlord', 'gambler', 'detective', 'random'];

function hitsIn(seed, custom) {
  const r = botRng(seed * 7 + 3);
  let S = createGame(styles.map((s, k) => `${s}${k}`), { seed, map: seed % 2 ? 'vietnam' : 'classic', xomla: true });
  S.xl.customs = [custom]; S.xl.notes = { [custom.id]: [] };
  let hits = 0;
  for (let n = 0; n < 20000 && S.winner == null; n++) {
    const seat = botSeats(S)[0];
    const res = applyAction(S, seat, botAct(S, seat, styles[seat], r));
    if (!res.ok) throw new Error(`ván ${seed}: bot làm sai ở phase ${S.phase}`);
    hits += res.events.filter(e => e.type === 'custom').length;
    S = res.state;
  }
  return hits;
}

const rows = [];
for (const C of CUSTOMS) for (const cond of C.conds) {
  let hits = 0;
  for (let g = 1; g <= N; g++) hits += hitsIn(g * 31 + 7, { id: C.id, cond, owner: null, known: false });
  const avg = hits / N;
  rows.push({ lệ: C.id, điều_kiện: cond, lần_mỗi_ván: +avg.toFixed(2), đạt: avg >= 4 && avg <= 8 ? '✓' : '✗' });
}
console.table(rows);
