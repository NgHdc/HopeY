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

function seatColorsOf(value, palette) {
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string' || !value) return null;
  return value.split('.').reduce((node, key) => node?.[key], palette);
}

export function evaluateStyle(style, palette, pages) {
  const failures = [];
  const warnings = [];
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
  if (style.maxFloatingObjects !== undefined) specs.push(['floatingObjects', style.maxFloatingObjects]);
  specs.push(['tileOverlaps', 0]);
  specs.push(['powerLineConflicts', 0]);
  specs.push(['overviewOutside', 0]);
  specs.push(['terrainOutside', 0]);
  if (style.minLayerCounts !== undefined) {
    if (!style.minLayerCounts || Array.isArray(style.minLayerCounts) || typeof style.minLayerCounts !== 'object' ||
        !Object.keys(style.minLayerCounts).length || Object.entries(style.minLayerCounts).some(([key, value]) =>
          !key || !Number.isInteger(value) || value < 0))
      specs.push(['layerCounts', NaN]);
    else for (const [key, minimum] of Object.entries(style.minLayerCounts))
      data.set(`layerCount.${key}`, { limit: minimum, worst: Infinity, pass: true });
  }
  if (style.seatColors !== undefined) {
    const abLimit = style.minSeatAbDist ?? .10;
    const deltaLimit = style.minAccentDeltaE ?? .10;
    data.set('seatAbDist', { limit: abLimit, worst: Infinity, pass: Number.isFinite(abLimit) && abLimit > 0 });
    data.set('seatDeltaE', { limit: deltaLimit, worst: Infinity, pass: Number.isFinite(deltaLimit) && deltaLimit > 0 });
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
      if (report.boardTiles === 40) {
        measure('overviewOutside', report.overviewOutside, label);
        measure('terrainOutside', report.terrainOutside, label);
      }
      if (data.has('floatingObjects')) measure('floatingObjects', report.floatingObjects, label);
      if (report.tileOverlaps !== undefined) measure('tileOverlaps', report.tileOverlaps, label);
      else if (report.layers?.includes('terrain')) measure('tileOverlaps', NaN, label);
      if (report.powerLineConflicts === null) {
        const item = data.get('powerLineConflicts');
        item.notApplicable = (item.notApplicable || 0) + 1;
      } else if (report.powerLineConflicts !== undefined) {
        const parts = ['polesInRiver', 'wiresAcrossTiles', 'wiresAcrossRiver', 'wiresAcrossBuildings'];
        const values = parts.map(key => report.powerLineConflicts?.[key]);
        measure('powerLineConflicts', values.every(Number.isInteger) ? values.reduce((a, b) => a + b, 0) : NaN, label);
      } else if (report.layers?.includes('terrain')) measure('powerLineConflicts', NaN, label);
      if (data.has('layers')) {
        if (!Array.isArray(style.requiredLayers) || style.requiredLayers.some(x => typeof x !== 'string') ||
            !Array.isArray(report.layers) || report.layers.some(x => typeof x !== 'string'))
          measure('contract', 1, `${label} layers`);
        else for (const layer of style.requiredLayers)
          if (!report.layers.includes(layer)) measure('layers', 1, `${label} ${layer}`);
      }
      if (style.minLayerCounts && !Array.isArray(style.minLayerCounts) && typeof style.minLayerCounts === 'object') {
        if (!report.layerCounts || Array.isArray(report.layerCounts) || typeof report.layerCounts !== 'object')
          measure('contract', 1, `${label} layerCounts`);
        else for (const [key, minimum] of Object.entries(style.minLayerCounts)) {
          const value = report.layerCounts[key];
          const item = data.get(`layerCount.${key}`);
          if (!item) continue;
          item.worst = Math.min(item.worst, value);
          if (!Number.isInteger(value) || value < minimum) {
            item.pass = false;
            failures.push(`layerCount.${key}: ${label} (${value ?? 'missing'} < ${minimum})`);
          }
        }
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
  if (style.minAccentDeltaE !== undefined) {
    const ids = style.accentIds;
    const accents = palette?.inkStyle?.characterAccents || {};
    if (Array.isArray(ids) && ids.length >= 2 && new Set(ids).size === ids.length) {
      const entries = ids.map(id => {
        const key = id.replace(/^player-\d+-/, '');
        const hex = accents[key] || palette?.players?.find(player => player.id === key)?.color;
        return { id, hex };
      });
      if (entries.every(entry => typeof entry.hex === 'string' && HEX.test(entry.hex))) {
        for (let i = 0; i < entries.length; i++) for (let j = i + 1; j < entries.length; j++) {
          const distance = oklabDeltaE(entries[i].hex, entries[j].hex);
          if (distance < style.minAccentDeltaE)
            warnings.push(`accentDeltaE: ${entries[i].id}/${entries[j].id} (${distance.toFixed(4)} < ${style.minAccentDeltaE})`);
        }
      }
    }
  }
  if (data.has('seatAbDist')) {
    const colors = seatColorsOf(style.seatColors, palette);
    if (!Array.isArray(colors) || colors.length !== 4 || colors.some(hex => typeof hex !== 'string' || !HEX.test(hex)))
      measure('contract', 1, 'seatColors: cần đúng 4 màu hex');
    else {
      const labs = colors.map(oklch);
      for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
        const ab = Math.hypot(labs[i].a - labs[j].a, labs[i].b - labs[j].b);
        const delta = Math.hypot(labs[i].lightness - labs[j].lightness, ab);
        for (const [name, value] of [['seatAbDist', ab], ['seatDeltaE', delta]]) {
          const item = data.get(name);
          item.worst = Math.min(item.worst, value);
          if (value < item.limit) {
            item.pass = false;
            failures.push(`${name}: ghế ${i}/${j} ${colors[i]}/${colors[j]} (${value.toFixed(4)} < ${item.limit})`);
          }
        }
      }
    }
    for (const name of ['seatAbDist', 'seatDeltaE'])
      if (!Number.isFinite(data.get(name).worst)) data.get(name).worst = 0;
  }
  for (const [name, item] of data) if (!item.pass && !failures.some(f => f.startsWith(`${name}:`))) failures.push(`${name}: thiếu giới hạn hợp lệ`);
  const checks = [...data].map(([name, item]) => ({ name, pass: item.pass,
    worst: item.notApplicable && item.worst === 0 ? null : Number.isFinite(item.worst) ? Number(item.worst.toFixed(3)) : 0,
    ...(item.notApplicable ? { notApplicable: item.notApplicable } : {}) }));
  return { pass: checks.every(c => c.pass), checks, failures: failures.slice(0, 10), warnings: warnings.slice(0, 10) };
}
