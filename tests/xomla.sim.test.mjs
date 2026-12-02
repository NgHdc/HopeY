// X4: giả lập cân bằng Xóm lạ với 4 kiểu bot. Mặc định 60 ván (chỉ kiểm không kẹt).
// Cổng phát hành 0.9.0 (docs/NEXT_RELEASE.md mục 2): SIM=1 npm test → 1 000 ván, kiểm
//   - không kiểu bot nào thắng quá 40% số ván nó chơi;
//   - trung bình mỗi ván mở ≥ 60% số ô.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, applyAction } from '../src/core/rules.js';
import { BOT_STYLES, botAct, botSeats } from '../src/core/bots.js';
import { MAP_IDS } from '../src/core/maps/index.js';

const FULL = !!process.env.SIM;
const GAMES = Number(process.env.SIM_GAMES || (FULL ? 1000 : 60));
const STYLES = Object.keys(BOT_STYLES);
// ước lượng thời gian ván thật: mỗi lượt ~20 s, mỗi hội làng ~30 s
const TURN_S = 20, FEST_S = 30;

function rng(seed) { return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; }; }

/** Chơi một ván tới hết, trả về số liệu. */
export function playGame(seed, styles, map) {
  const r = rng(seed * 7 + 3);
  let S = createGame(styles.map((s, k) => `${s}${k}`), { seed, map, xomla: true });
  let turns = 0, fests = 0;
  for (let n = 0; n < 20000 && S.winner == null; n++) {
    const seat = botSeats(S)[0];
    const a = botAct(S, seat, styles[seat], r);
    const res = applyAction(S, seat, a);
    if (!res.ok) throw new Error(`ván ${seed}: ${styles[seat]} làm sai ${JSON.stringify(a)} ở phase ${S.phase}`);
    if (a.type === 'roll') turns++;
    fests += res.events.filter(e => e.type === 'fest-reveal').length;
    S = res.state;
  }
  return { S, turns, fests, opened: S.xl.seen.filter(Boolean).length };
}

test(`Xóm lạ · ${GAMES} ván 4 kiểu bot: ${FULL ? 'cổng cân bằng 0.9.0' : 'không kẹt'}`, () => {
  const wins = Object.fromEntries(STYLES.map(s => [s, 0])), played = { ...wins };
  let turns = 0, fests = 0, opened = 0, minutes = 0, maxMin = 0;
  for (let g = 0; g < GAMES; g++) {
    const n = 3 + (g % 2); // 3 hoặc 4 người
    // mỗi kiểu ngồi mỗi ghế và vắng mặt (ván 3 người) đều nhau: xoay ghế theo g, bỏ một kiểu theo g/2
    const order = STYLES.filter((_, j) => n === 4 || j !== Math.floor(g / 2) % 4);
    const styles = order.map((_, k) => order[(k + g) % order.length]);
    const res = playGame(g + 1, styles, MAP_IDS[g % MAP_IDS.length]);
    assert.ok(res.S.winner != null, `ván ${g + 1} phải kết thúc`);
    styles.forEach(s => played[s]++);
    wins[styles[res.S.winner]]++;
    turns += res.turns; fests += res.fests; opened += res.opened;
    const min = (res.turns * TURN_S + res.fests * FEST_S) / 60;
    minutes += min; maxMin = Math.max(maxMin, min);
  }
  const rate = s => wins[s] / played[s];
  console.log(`  ${GAMES} ván · TB ${(turns / GAMES).toFixed(0)} lượt, ${(fests / GAMES).toFixed(1)} hội làng, mở ${(opened / GAMES / 40 * 100).toFixed(0)}% ô · ước ${(minutes / GAMES).toFixed(0)} phút/ván (dài nhất ${maxMin.toFixed(0)})`);
  for (const s of STYLES) console.log(`  ${BOT_STYLES[s].padEnd(14)} thắng ${wins[s]}/${played[s]} = ${(rate(s) * 100).toFixed(1)}%`);
  if (!FULL) return;
  for (const s of STYLES) assert.ok(rate(s) <= 0.4, `${BOT_STYLES[s]} thắng quá 40% (${(rate(s) * 100).toFixed(1)}%)`);
  assert.ok(opened / GAMES >= 24, `mỗi ván phải mở ≥ 60% số ô (được ${(opened / GAMES / 40 * 100).toFixed(0)}%)`);
});
