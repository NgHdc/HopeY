// Các phép đo thuần cho bộ kiểm tra công thức thiết kế.
import { dirname, isAbsolute, resolve } from 'node:path';
const HEX = /^#([0-9a-f]{6}|[0-9a-f]{3})$/i;
export const HUE_GREY_THRESHOLD = 0.08; // HSL saturation < 8%: hue không ổn định, bỏ qua độ lệch hue.

export function hsl(hex) {
  if (typeof hex !== 'string' || !HEX.test(hex)) throw new TypeError(`Màu hex không hợp lệ: ${hex}`);
  let s = hex.slice(1);
  if (s.length === 3) s = [...s].map(c => c + c).join('');
  const [r, g, b] = [0, 2, 4].map(i => parseInt(s.slice(i, i + 2), 16) / 255);
  const hi = Math.max(r, g, b), lo = Math.min(r, g, b), delta = hi - lo;
  const l = (hi + lo) / 2;
  const saturation = delta === 0 ? 0 : delta / (1 - Math.abs(2 * l - 1));
  let hue = 0;
  if (delta) {
    if (hi === r) hue = ((g - b) / delta) % 6;
    else if (hi === g) hue = (b - r) / delta + 2;
    else hue = (r - g) / delta + 4;
    hue = (hue * 60 + 360) % 360;
  }
  return { hue, saturation };
}

export function hueDistance(a, b) {
  const d = Math.abs(hsl(a).hue - hsl(b).hue);
  return Math.min(d, 360 - d);
}

export function oklch(hex) {
  if (typeof hex !== 'string' || !HEX.test(hex)) throw new TypeError(`Màu hex không hợp lệ: ${hex}`);
  let digits = hex.slice(1);
  if (digits.length === 3) digits = [...digits].map(c => c + c).join('');
  const [r, g, b] = [0, 2, 4].map(i => {
    const channel = parseInt(digits.slice(i, i + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  // Björn Ottosson: linear sRGB → LMS → OKLab. Chroma là độ dài (a, b).
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const lightness = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
  const bLab = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
  return { lightness, a, b: bLab, chroma: Math.hypot(a, bLab) };
}

export function oklabDeltaE(hexA, hexB) {
  const a = oklch(hexA), b = oklch(hexB);
  return Math.hypot(a.lightness - b.lightness, a.a - b.a, a.b - b.b);
}

function oklchHueGap(a, b) {
  const hue = color => (Math.atan2(color.b, color.a) * 180 / Math.PI + 360) % 360;
  const gap = Math.abs(hue(a) - hue(b));
  return Math.min(gap, 360 - gap);
}

export function resolvePalettePath(stylePath, paletteFile = 'palette.json') {
  return isAbsolute(paletteFile) ? paletteFile : resolve(dirname(resolve(stylePath)), paletteFile);
}

function normalizedHex(hex) {
  const digits = hex.slice(1).toUpperCase();
  return digits.length === 3 ? `#${[...digits].map(c => c + c).join('')}` : `#${digits}`;
}

export function paletteColors(value, path = 'palette') {
  if (typeof value === 'string') return HEX.test(value) ? [{ path, hex: value }] : [];
  if (Array.isArray(value)) return value.flatMap((v, i) => paletteColors(v, `${path}[${i}]`));
  if (value && typeof value === 'object') return Object.entries(value).flatMap(([k, v]) => paletteColors(v, `${path}.${k}`));
  return [];
}

export function evaluateStyle(style, palette, pages) {
  const failures = [];
  const data = new Map();
  const limits = style.budgets || {};
  const specs = [
    ['contract', 0], ['drawCalls', limits.drawCalls],
    ['trisHouse', limits.trisHouse], ['trisLandmark', limits.trisLandmark],
    ['trisCharacter', limits.trisCharacter],
    ['hueShift', style.maxHueShift], ['consoleErrors', 0],
  ];
  if (style.maxChroma !== undefined) specs.push(['chroma', style.maxChroma], ['paletteChroma', style.maxChroma]);
  if (style.maxLightness !== undefined) specs.push(['lightness', style.maxLightness]);
  if (style.requiredLayers !== undefined) specs.push(['layers', 0]);
  if (style.maxShadingSteps !== undefined) specs.push(['shadingSteps', style.maxShadingSteps]);
  if (style.minAccentDeltaE !== undefined)
    data.set('accentDeltaE', { limit: style.minAccentDeltaE, worst: Infinity,
      pass: Number.isFinite(style.minAccentDeltaE) && style.minAccentDeltaE > 0 });
  const characterAccents = palette?.inkStyle?.characterAccents;
  if (characterAccents && Object.keys(characterAccents).length >= 2) {
    const hueLimit = style.sameHueDeg ?? 30;
    const distanceLimit = style.sameHueMinDeltaE ?? .20;
    data.set('sameHueDeltaE', { limit: distanceLimit, worst: Infinity,
      pass: Number.isFinite(hueLimit) && hueLimit > 0 && hueLimit <= 180 &&
        Number.isFinite(distanceLimit) && distanceLimit > 0 });
  }
  for (const [name, limit] of specs) data.set(name, { limit, worst: 0, pass: Number.isFinite(limit) });
  const sourceHexes = new Set();
  const accentIds = new Set(style.accentIds || []);
  function measure(name, value, label) {
    const item = data.get(name);
    item.worst = Math.max(item.worst, value);
    if (value > item.limit || !Number.isFinite(value)) {
      item.pass = false;
      failures.push(`${name}: ${label} (${value} > ${item.limit})`);
    }
  }
  const kinds = { house: 'trisHouse', landmark: 'trisLandmark', character: 'trisCharacter' };
  for (const page of pages) {
    const label = page.url || 'page';
    const report = page.report;
    if (!report || !Number.isFinite(report.drawCalls) || report.drawCalls < 0 || !Array.isArray(report.objects)) {
      measure('contract', 1, label);
    } else {
      measure('drawCalls', report.drawCalls, label);
      if (data.has('layers')) {
        if (!Array.isArray(style.requiredLayers) || style.requiredLayers.some(x => typeof x !== 'string') ||
            !Array.isArray(report.layers) || report.layers.some(x => typeof x !== 'string'))
          measure('contract', 1, `${label} layers`);
        else for (const layer of style.requiredLayers)
          if (!report.layers.includes(layer)) measure('layers', 1, `${label} ${layer}`);
      }
      if (data.has('shadingSteps')) {
        if (!Array.isArray(report.shadingSteps) || !report.shadingSteps.length)
          measure('contract', 1, `${label} shadingSteps`);
        else for (const material of report.shadingSteps) {
          if (!Number.isInteger(material?.steps) || material.steps < 1)
            measure('contract', 1, `${label} shadingSteps`);
          else measure('shadingSteps', material.steps, `${label} ${material.material || '?'}`);
        }
      }
      for (const object of report.objects) {
        const id = `${label} ${object?.id || '?'}`;
        if (!object || typeof object.id !== 'string' || !['house', 'landmark', 'character', 'prop', 'terrain'].includes(object.kind) || !Number.isFinite(object.tris) || object.tris < 0 || !Array.isArray(object.colors)) {
          measure('contract', 1, id);
          continue;
        }
        if (kinds[object.kind]) measure(kinds[object.kind], object.tris, id);
        for (const color of object.colors) {
          try {
            const current = hsl(color.hex);
            const perceptual = oklch(color.hex);
            if (data.has('chroma')) measure('chroma', perceptual.chroma, `${id} ${color.hex}`);
            if (data.has('lightness') && !accentIds.has(object.id)) measure('lightness', perceptual.lightness, `${id} ${color.hex}`);
            if (color.sourceHex) {
              const source = hsl(color.sourceHex);
              sourceHexes.add(normalizedHex(color.sourceHex));
              if (Math.min(current.saturation, source.saturation) >= HUE_GREY_THRESHOLD)
                measure('hueShift', hueDistance(color.hex, color.sourceHex), `${id} ${color.sourceHex}→${color.hex}`);
            }
          } catch { measure('contract', 1, `${id} color`); }
        }
      }
    }
    const errors = page.consoleErrors || [];
    measure('consoleErrors', errors.length, `${label} ${errors[0] || ''}`);
  }
  if (data.has('paletteChroma')) for (const color of paletteColors(palette)) {
    if (sourceHexes.has(normalizedHex(color.hex)))
      measure('paletteChroma', oklch(color.hex).chroma, `${color.path} ${color.hex}`);
  }
  if (data.has('accentDeltaE')) {
    const ids = style.accentIds;
    const accents = palette?.inkStyle?.characterAccents || {};
    if (!Array.isArray(ids) || ids.length < 2 || new Set(ids).size !== ids.length) {
      measure('contract', 1, 'accentIds');
    } else {
      const entries = ids.map(id => {
        const key = id.replace(/^player-\d+-/, '');
        const hex = accents[key] || palette?.players?.find(player => player.id === key)?.color;
        if (typeof hex !== 'string' || !HEX.test(hex)) measure('contract', 1, `accent ${id}`);
        return { id, hex };
      });
      if (entries.every(entry => typeof entry.hex === 'string' && HEX.test(entry.hex))) {
        for (let i = 0; i < entries.length; i++) for (let j = i + 1; j < entries.length; j++) {
          const distance = oklabDeltaE(entries[i].hex, entries[j].hex);
          const item = data.get('accentDeltaE');
          item.worst = Math.min(item.worst, distance);
          if (distance < item.limit) {
            item.pass = false;
            failures.push(`accentDeltaE: ${entries[i].id}/${entries[j].id} (${distance.toFixed(4)} < ${item.limit})`);
          }
        }
      }
    }
    if (!Number.isFinite(data.get('accentDeltaE').worst)) data.get('accentDeltaE').worst = 0;
  }
  if (data.has('sameHueDeltaE')) {
    const entries = Object.entries(characterAccents).map(([id, hex]) => ({ id, hex, color: HEX.test(hex) ? oklch(hex) : null }));
    for (const entry of entries) if (!entry.color) measure('contract', 1, `accent ${entry.id}`);
    if (entries.every(entry => entry.color)) {
      for (let i = 0; i < entries.length; i++) for (let j = i + 1; j < entries.length; j++) {
        const a = entries[i], b = entries[j];
        const grey = a.color.chroma < .03 || b.color.chroma < .03;
        const gap = grey ? null : oklchHueGap(a.color, b.color);
        if (grey || gap < (style.sameHueDeg ?? 30)) {
          const distance = Math.hypot(a.color.lightness - b.color.lightness, a.color.a - b.color.a, a.color.b - b.color.b);
          const item = data.get('sameHueDeltaE');
          item.worst = Math.min(item.worst, distance);
          if (distance < item.limit) {
            item.pass = false;
            failures.push(`sameHueDeltaE: ${a.id} ${a.hex}/${b.id} ${b.hex} hue=${grey ? 'grey' : `${gap.toFixed(1)}°`} ΔE=${distance.toFixed(4)} < ${item.limit}`);
          }
        }
      }
    }
    if (!Number.isFinite(data.get('sameHueDeltaE').worst)) data.get('sameHueDeltaE').worst = 0;
  }
  for (const [name, item] of data) if (!item.pass && !failures.some(f => f.startsWith(`${name}:`))) failures.push(`${name}: thiếu giới hạn hợp lệ`);
  const checks = [...data].map(([name, item]) => ({ name, pass: item.pass, worst: Number(item.worst.toFixed(3)) }));
  return { pass: checks.every(c => c.pass), checks, failures: failures.slice(0, 10) };
}
