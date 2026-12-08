// Kiểm tra khoảng cách OKLab ΔE giữa mọi cặp màu nhấn nhân vật (K12).
// Chạy: node design/lab/ink/accentDistance.mjs
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dir = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dir, '../../..');
const style = JSON.parse(readFileSync(resolve(root, 'assets/3d/style-vietnam.json'), 'utf8'));
const palette = JSON.parse(readFileSync(resolve(root, 'assets/3d/palette-vietnam.json'), 'utf8'));
const charsSrc = readFileSync(resolve(__dir, 'characters.js'), 'utf8');

function srgbToLinear(c) {
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function hexToOklab(hex) {
  const s = hex.slice(1);
  const [r, g, b] = [0, 2, 4].map(i => srgbToLinear(parseInt(s.slice(i, i + 2), 16) / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s_ = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s_;
  const a = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s_;
  const bLab = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s_;
  return { L, a, b: bLab, C: Math.hypot(a, bLab) };
}

export function oklabDeltaE(hexA, hexB) {
  const x = hexToOklab(hexA);
  const y = hexToOklab(hexB);
  return Math.hypot(x.L - y.L, x.a - y.a, x.b - y.b);
}

const VALID_PATTERNS = new Set(['plain', 'stripes', 'dots', 'ticks']);

const rosterBlock = charsSrc.match(/export const CHARACTER_ROSTER = \[([\s\S]*?)\];/);
const entries = [];
if (rosterBlock) {
  for (const m of rosterBlock[1].matchAll(/id:\s*'([^']+)',\s*name:\s*'([^']+)'[\s\S]*?color:\s*'(#[0-9A-Fa-f]{6})'[\s\S]*?ringPattern:\s*'([^']+)'/g)) {
    entries.push({ id: m[1], name: m[2], hex: m[3].toUpperCase(), ringPattern: m[4], ...hexToOklab(m[3]) });
  }
}

const palAccents = palette.inkStyle?.characterAccents || {};
const mismatches = entries.filter(e => {
  const raw = palAccents[e.id];
  const palHex = (typeof raw === 'string' ? raw : raw?.hex || '').toUpperCase();
  const palPat = typeof raw === 'string' ? null : raw?.ringPattern;
  return palHex !== e.hex || palPat !== e.ringPattern;
});
const invalidPatterns = entries.filter(e => !VALID_PATTERNS.has(e.ringPattern));
const minLimit = style.minAccentDeltaE ?? 0.10;
const minAbDist = style.minAccentAbDist ?? 0.10;
const maxChroma = style.maxChroma ?? 0.20;
const maxLightness = style.maxLightness ?? 0.94;

const pairs = [];
const abClosePairs = [];
const abFailingPairs = [];
for (let i = 0; i < entries.length; i++) {
  for (let j = i + 1; j < entries.length; j++) {
    const d = Math.hypot(
      entries[i].L - entries[j].L,
      entries[i].a - entries[j].a,
      entries[i].b - entries[j].b,
    );
    const ab = Math.hypot(
      entries[i].a - entries[j].a,
      entries[i].b - entries[j].b,
    );
    const pair = { a: entries[i], b: entries[j], d, ab };
    pairs.push(pair);
    if (ab < minAbDist) {
      abClosePairs.push(pair);
      if (entries[i].ringPattern === entries[j].ringPattern) {
        abFailingPairs.push(pair);
      }
    }
  }
}
pairs.sort((x, y) => x.d - y.d);
abClosePairs.sort((x, y) => x.ab - y.ab);
abFailingPairs.sort((x, y) => x.ab - y.ab);

const worstC = entries.length ? Math.max(...entries.map(e => e.C)) : Infinity;
const worstL = entries.length ? Math.max(...entries.map(e => e.L)) : Infinity;
const minPair = pairs[0];
const ok =
  entries.length === 12 &&
  mismatches.length === 0 &&
  invalidPatterns.length === 0 &&
  minPair &&
  minPair.d >= minLimit &&
  abFailingPairs.length === 0 &&
  worstC <= maxChroma &&
  worstL <= maxLightness;

console.log(`Checked ${entries.length} accents (${pairs.length} pairs) against style-vietnam.json:`);
if (minPair) {
  console.log(`  minAccentDeltaE = ${minPair.d.toFixed(4)} (limit >= ${minLimit.toFixed(2)}) — ${minPair.a.name} ${minPair.a.hex} <-> ${minPair.b.name} ${minPair.b.hex}`);
}
console.log(`  minAccentAbDist = ${minAbDist.toFixed(2)} — ${abClosePairs.length} close pairs, ${abFailingPairs.length} pattern collisions`);
console.log(`  maxChroma       = ${worstC.toFixed(4)} (limit <= ${maxChroma.toFixed(2)})`);
console.log(`  maxLightness    = ${worstL.toFixed(4)} (limit <= ${maxLightness.toFixed(2)})`);
console.log(`  palette sync    = ${mismatches.length === 0 ? 'OK' : `MISMATCH (${mismatches.map(m => m.id).join(', ')})`}`);
if (invalidPatterns.length > 0) {
  console.log(`  invalid patterns= ${invalidPatterns.map(e => `${e.id}:${e.ringPattern}`).join(', ')}`);
}
console.log('Closest 5 ΔE pairs:');
for (const p of pairs.slice(0, 5)) {
  console.log(`  ΔE=${p.d.toFixed(4)} ab=${p.ab.toFixed(4)}  ${p.a.name} (${p.a.hex}/${p.a.ringPattern}) <-> ${p.b.name} (${p.b.hex}/${p.b.ringPattern})`);
}
if (abClosePairs.length > 0) {
  console.log(`Pairs with OKLab ab < ${minAbDist.toFixed(2)} (${abClosePairs.length}):`);
  for (const p of abClosePairs) {
    const status = p.a.ringPattern !== p.b.ringPattern ? 'OK' : 'FAIL(same pattern)';
    console.log(`  ab=${p.ab.toFixed(4)} [${status}] ${p.a.name} (${p.a.hex}/${p.a.ringPattern}) <-> ${p.b.name} (${p.b.hex}/${p.b.ringPattern})`);
  }
}
if (abFailingPairs.length > 0) {
  console.log('Failing ab-distance pairs (same ringPattern):');
  for (const p of abFailingPairs) {
    console.log(`  FAIL ab=${p.ab.toFixed(4)} ${p.a.id} (${p.a.ringPattern}) <-> ${p.b.id} (${p.b.ringPattern})`);
  }
}
console.log(`Result: ${ok ? 'PASS' : 'FAIL'}`);
process.exit(ok ? 0 : 1);
