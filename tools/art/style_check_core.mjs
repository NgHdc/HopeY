// Các phép đo thuần cho bộ kiểm tra công thức thiết kế.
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
    ['saturation', style.maxSaturation], ['hueShift', style.maxHueShift],
    ['paletteSaturation', style.maxSaturation], ['consoleErrors', 0],
  ];
  for (const [name, limit] of specs) data.set(name, { limit, worst: 0, pass: Number.isFinite(limit) });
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
            measure('saturation', current.saturation, `${id} ${color.hex}`);
            if (color.sourceHex) {
              const source = hsl(color.sourceHex);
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
  for (const color of paletteColors(palette)) measure('paletteSaturation', hsl(color.hex).saturation, `${color.path} ${color.hex}`);
  for (const [name, item] of data) if (!item.pass && !failures.some(f => f.startsWith(`${name}:`))) failures.push(`${name}: thiếu giới hạn hợp lệ`);
  const checks = [...data].map(([name, item]) => ({ name, pass: item.pass, worst: Number(item.worst.toFixed(3)) }));
  return { pass: checks.every(c => c.pass), checks, failures: failures.slice(0, 10) };
}
