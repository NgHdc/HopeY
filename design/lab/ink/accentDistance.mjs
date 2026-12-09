// Kiểm tra 4 màu ghế cố định (seatColors: a,b dist >= 0,10 và ΔE_OK >= 0,10) và cảnh báo mềm cho 12 màu nhấn quần áo (K12).
// Chạy: node design/lab/ink/accentDistance.mjs
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dir = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dir, '../../..');
const style = JSON.parse(readFileSync(resolve(root, 'assets/3d/style-vietnam.json'), 'utf8'));
const palette = JSON.parse(readFileSync(resolve(root, 'assets/3d/palette-vietnam.json'), 'utf8'));
const charsSrc = readFileSync(resolve(__dir, 'characters.js'), 'utf8');

const HEX = /^#[0-9A-Fa-f]{6}$/;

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

function resolveDotPath(obj, path) {
  if (Array.isArray(path)) return path;
  if (typeof path !== 'string' || !path) return null;
  return path.split('.').reduce((node, key) => node?.[key], obj);
}

const minSeatAb = style.minSeatAbDist ?? 0.10;
const minSeatDeltaE = style.minAccentDeltaE ?? 0.10;
const maxChroma = style.maxChroma ?? 0.20;
const maxLightness = style.maxLightness ?? 0.94;

// 1. Kiểm cứng 4 màu ghế (seatColors)
const rawSeats = resolveDotPath(palette, style.seatColors ?? 'seatColors');
const seatColors = Array.isArray(rawSeats) ? rawSeats.map(h => String(h).toUpperCase()) : [];
const seatsValid = seatColors.length === 4 && seatColors.every(h => HEX.test(h));

const seatBlock = charsSrc.match(/export const SEAT_COLORS = \[([\s\S]*?)\];/);
const labSeats = seatBlock ? [...seatBlock[1].matchAll(/'(#[0-9A-Fa-f]{6})'/g)].map(m => m[1].toUpperCase()) : [];
const seatSyncOk = seatsValid && labSeats.length === 4 && seatColors.every((h, i) => labSeats[i] === h);

const seatEntries = seatsValid ? seatColors.map((hex, seat) => ({ seat, hex, ...hexToOklab(hex) })) : [];
const seatPairs = [];
for (let i = 0; i < seatEntries.length; i++) {
  for (let j = i + 1; j < seatEntries.length; j++) {
    const ab = Math.hypot(seatEntries[i].a - seatEntries[j].a, seatEntries[i].b - seatEntries[j].b);
    const d = Math.hypot(seatEntries[i].L - seatEntries[j].L, ab);
    seatPairs.push({ a: seatEntries[i], b: seatEntries[j], ab, d });
  }
}
seatPairs.sort((x, y) => x.ab - y.ab);
const minSeatAbPair = seatPairs[0];
const minSeatDeltaPair = [...seatPairs].sort((x, y) => x.d - y.d)[0];
const seatWorstC = seatEntries.length ? Math.max(...seatEntries.map(e => e.C)) : Infinity;
const seatWorstL = seatEntries.length ? Math.max(...seatEntries.map(e => e.L)) : Infinity;

// 2. Cảnh báo mềm (warn only) cho 12 màu nhấn quần áo nhân vật
const rosterBlock = charsSrc.match(/export const CHARACTER_ROSTER = \[([\s\S]*?)\];/);
const accents = [];
if (rosterBlock) {
  for (const m of rosterBlock[1].matchAll(/id:\s*'([^']+)',\s*name:\s*'([^']+)'[\s\S]*?color:\s*'(#[0-9A-Fa-f]{6})'/g)) {
    accents.push({ id: m[1], name: m[2], hex: m[3].toUpperCase(), ...hexToOklab(m[3]) });
  }
}
const palAccents = palette.inkStyle?.characterAccents || {};
const accentWarnings = [];
for (const e of accents) {
  const palHex = typeof palAccents[e.id] === 'string' ? palAccents[e.id].toUpperCase() : null;
  if (palHex !== e.hex) accentWarnings.push(`palette sync mismatch: ${e.id} (${e.hex} vs ${palHex})`);
}
const accentPairs = [];
for (let i = 0; i < accents.length; i++) {
  for (let j = i + 1; j < accents.length; j++) {
    const ab = Math.hypot(accents[i].a - accents[j].a, accents[i].b - accents[j].b);
    const d = Math.hypot(accents[i].L - accents[j].L, ab);
    accentPairs.push({ a: accents[i], b: accents[j], ab, d });
    if (d < minSeatDeltaE) {
      accentWarnings.push(`accent ΔE < ${minSeatDeltaE}: ${accents[i].name} <-> ${accents[j].name} (${d.toFixed(4)})`);
    }
  }
}
accentPairs.sort((x, y) => x.d - y.d);

const ok =
  seatsValid &&
  seatSyncOk &&
  minSeatAbPair &&
  minSeatAbPair.ab >= minSeatAb &&
  minSeatDeltaPair &&
  minSeatDeltaPair.d >= minSeatDeltaE &&
  seatWorstC <= maxChroma &&
  seatWorstL <= maxLightness;

console.log(`Checked ${seatEntries.length} seatColors (${seatPairs.length} pairs) against style-vietnam.json:`);
if (minSeatAbPair && minSeatDeltaPair) {
  console.log(`  minSeatAbDist   = ${minSeatAbPair.ab.toFixed(4)} (limit >= ${minSeatAb.toFixed(2)}) — seat ${minSeatAbPair.a.seat} ${minSeatAbPair.a.hex} <-> seat ${minSeatAbPair.b.seat} ${minSeatAbPair.b.hex}`);
  console.log(`  minSeatDeltaE   = ${minSeatDeltaPair.d.toFixed(4)} (limit >= ${minSeatDeltaE.toFixed(2)}) — seat ${minSeatDeltaPair.a.seat} ${minSeatDeltaPair.a.hex} <-> seat ${minSeatDeltaPair.b.seat} ${minSeatDeltaPair.b.hex}`);
}
console.log(`  maxChroma       = ${seatWorstC.toFixed(4)} (limit <= ${maxChroma.toFixed(2)})`);
console.log(`  maxLightness    = ${seatWorstL.toFixed(4)} (limit <= ${maxLightness.toFixed(2)})`);
console.log(`  characters sync = ${seatSyncOk ? 'OK' : `MISMATCH (${labSeats.join(', ')})`}`);
for (const p of seatPairs) {
  console.log(`  seat ${p.a.seat} (${p.a.hex}) <-> seat ${p.b.seat} (${p.b.hex}): ab=${p.ab.toFixed(4)} ΔE=${p.d.toFixed(4)}`);
}
console.log(`Character accents (${accents.length}, warn-only): min ΔE=${accentPairs[0]?.d.toFixed(4) ?? 'n/a'}, ${accentWarnings.length} warning(s)`);
for (const w of accentWarnings) console.log(`  WARN: ${w}`);
console.log(`Result: ${ok ? 'PASS' : 'FAIL'}`);
process.exit(ok ? 0 : 1);
