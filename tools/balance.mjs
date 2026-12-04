// Cân bằng Xóm lạ bằng lý thuyết trò chơi thực nghiệm (empirical game-theoretic analysis).
//
// 1. Chiến lược = kiểu bot (Địa chủ, Liều, Thám tử). Mỗi ván 4 người.
// 2. Giả lập mọi tổ hợp 4 người từ 3 chiến lược (15 tổ hợp), đo u(s | tổ hợp) = xác suất một người chơi s thắng.
// 3. Trò chơi đối xứng: payoff của s trước "xóm" có tỉ lệ x = Σ P(3 người kia ~ x) · u(s | s + 3 người kia).
// 4. Replicator dynamics: x_s ← x_s · u_s / ū — người chơi dần chuyển sang chiến lược đang thắng nhiều hơn.
//    Điểm dừng = cân bằng Nash của trò chơi tổng (meta-game).
// 5. Cân bằng tốt: cả 3 chiến lược cùng sống trong cân bằng (không ai bị loại), và trước một xóm trộn đều,
//    không chiến lược nào thắng xa mức công bằng 25%.
//
// Chạy: node tools/balance.mjs [số ván mỗi tổ hợp = 40] [--sweep]
import { XL_TUNE } from '../src/core/rules.js';
import { BOT_STYLES, playBotGame } from '../src/core/bots.js';
import { MAP_IDS } from '../src/core/maps/index.js';

const STRATS = ['landlord', 'gambler', 'detective'];
const N = 4, G = Number(process.argv.find(a => /^\d+$/.test(a)) || 40);

/** Mọi đa tập kích thước k từ các chỉ số 0..m-1 (dạng mảng số đếm). */
function multisets(k, m = STRATS.length) {
  if (m === 1) return [[k]];
  const out = [];
  for (let c = k; c >= 0; c--) for (const rest of multisets(k - c, m - 1)) out.push([c, ...rest]);
  return out;
}
const fact = n => (n <= 1 ? 1 : n * fact(n - 1));
const multinom = (cnt, x) => fact(cnt.reduce((a, b) => a + b, 0)) / cnt.reduce((a, c) => a * fact(c), 1) * cnt.reduce((a, c, i) => a * x[i] ** c, 1);

/** u[key(tổ hợp)][s] = xác suất thắng của MỘT người chơi chiến lược s trong tổ hợp đó. */
function payoffTable(seed0 = 1) {
  const table = {};
  let g = seed0;
  for (const cnt of multisets(N)) {
    const seats = cnt.flatMap((c, i) => Array(c).fill(STRATS[i]));
    const wins = Object.fromEntries(STRATS.map(s => [s, 0]));
    for (let j = 0; j < G; j++, g++) {
      // xoay ghế để không chiến lược nào luôn được đi trước
      const styles = seats.map((_, k) => seats[(k + j) % N]);
      const { S } = playBotGame(g, styles, MAP_IDS[j % MAP_IDS.length]);
      wins[styles[S.winner]]++;
    }
    table[cnt.join()] = Object.fromEntries(STRATS.map((s, i) => [s, cnt[i] ? wins[s] / (G * cnt[i]) : null]));
  }
  return table;
}

/** Payoff kỳ vọng của từng chiến lược trước xóm có tỉ lệ x. */
function payoffs(table, x) {
  return STRATS.map((s, i) => multisets(N - 1).reduce((acc, others) => {
    const cnt = others.slice(); cnt[i]++;
    return acc + multinom(others, x) * table[cnt.join()][s];
  }, 0));
}

function replicator(table, x0 = STRATS.map(() => 1 / STRATS.length)) {
  let x = x0.slice();
  for (let t = 0; t < 5000; t++) {
    const u = payoffs(table, x), avg = u.reduce((a, v, i) => a + v * x[i], 0);
    x = x.map((v, i) => v * u[i] / avg);
  }
  return x;
}

function analyse(label) {
  const table = payoffTable();
  const uni = payoffs(table, STRATS.map(() => 1 / 3));
  // vài điểm xuất phát khác nhau để thấy cân bằng có duy nhất không
  const starts = [[1 / 3, 1 / 3, 1 / 3], [0.6, 0.2, 0.2], [0.2, 0.6, 0.2], [0.2, 0.2, 0.6]];
  const eqs = starts.map(x0 => replicator(table, x0));
  const eq = eqs[0], ueq = payoffs(table, eq);
  const pct = v => (v * 100).toFixed(1).padStart(5) + '%';
  console.log(`\n== ${label}`);
  console.log('  trước xóm trộn đều (công bằng 25%): ' + STRATS.map((s, i) => `${BOT_STYLES[s]} ${pct(uni[i])}`).join(' · '));
  console.log('  cân bằng Nash (tỉ lệ người chơi):   ' + STRATS.map((s, i) => `${BOT_STYLES[s]} ${pct(eq[i])}`).join(' · '));
  console.log('  thắng tại cân bằng:                 ' + STRATS.map((s, i) => `${BOT_STYLES[s]} ${pct(ueq[i])}`).join(' · '));
  const spread = Math.max(...eqs.map(e => Math.max(...e.map((v, i) => Math.abs(v - eq[i])))));
  if (spread > 0.05) console.log(`  (cân bằng phụ thuộc điểm xuất phát, lệch tới ${pct(spread)})`);
  // điểm cân bằng: chiến lược yếu nhất còn bao nhiêu trong cân bằng, và lệch xa 25% bao nhiêu khi xóm trộn đều
  const score = { minShare: Math.min(...eq), maxDev: Math.max(...uni.map(v => Math.abs(v - 0.25))) };
  console.log(`  → chiến lược ít nhất còn ${pct(score.minShare)} trong cân bằng; lệch tối đa so với 25%: ${pct(score.maxDev)}`);
  return score;
}

if (process.env.TUNE) Object.assign(XL_TUNE, JSON.parse(process.env.TUNE));
const base = { ...XL_TUNE };
if (!process.argv.includes('--sweep')) analyse(`luật hiện tại ${JSON.stringify(base)}, ${G} ván/tổ hợp`);
else {
  const res = [];
  for (const houseMult of [1.2, 1.6]) for (const exploreEvery of [4, 5, 7]) for (const marketPrize of [50, 100]) {
    Object.assign(XL_TUNE, { houseMult, exploreEvery, marketPrize });
    res.push({ tune: { houseMult, exploreEvery, marketPrize }, ...analyse(JSON.stringify(XL_TUNE)) });
  }
  Object.assign(XL_TUNE, base);
  res.sort((a, b) => b.minShare - a.minShare || a.maxDev - b.maxDev);
  console.log('\n== xếp hạng (cân bằng đều nhất trước)');
  for (const r of res.slice(0, 6)) console.log(`  ${JSON.stringify(r.tune)}  ít nhất ${(r.minShare * 100).toFixed(0)}% · lệch ${(r.maxDev * 100).toFixed(1)}%`);
}
