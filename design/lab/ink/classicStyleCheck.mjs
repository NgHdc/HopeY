#!/usr/bin/env node
// Kiểm tra các quy tắc Kaizen trong assets/3d/style-classic.json trên design/lab/board-classic-sample.html.
// Chạy tĩnh (palette + phân tích mã nguồn mẫu) và chạy động (Edge CDP ở 390x844 để đo khung hình ô 0 & 10).
import { readFileSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawn } from 'node:child_process';
import { oklch, oklabDeltaE } from '../../../tools/art/style_check_core.mjs';

const ROOT = resolve(import.meta.dirname, '../../..');
const style = JSON.parse(readFileSync(join(ROOT, 'assets/3d/style-classic.json'), 'utf8'));
const palette = JSON.parse(readFileSync(join(ROOT, 'assets/3d', style.paletteFile), 'utf8'));
const html = readFileSync(join(ROOT, 'design/lab/board-classic-sample.html'), 'utf8');

const urlArgIdx = process.argv.indexOf('--url');
const pageUrl = urlArgIdx >= 0 ? process.argv[urlArgIdx + 1] : null;
const isFullBoard = Boolean(pageUrl && pageUrl.includes('board-classic.html'));

const checks = [];
function check(name, pass, detail) {
  checks.push({ name, pass: Boolean(pass), detail });
}

// 1. Đèn đường: sắc độ, kích thước đầu đèn, quầng phẳng và vệt sáng mặt đường
const lampYellow = oklch(palette.inkStyle.architecture.lampYellow);
const lampHalo = oklch(palette.inkStyle.architecture.lampHalo);
const [cMin, cMax] = style.lampChromaRange;
check('lampChroma', lampYellow.chroma >= cMin && lampYellow.chroma <= cMax && lampYellow.chroma <= style.maxChroma && lampYellow.lightness <= style.maxLightness,
  `lampYellow C=${lampYellow.chroma.toFixed(3)} L=${lampYellow.lightness.toFixed(3)} (range [${cMin},${cMax}])`);
check('lampHaloChroma', lampHalo.chroma <= style.maxChroma && lampHalo.lightness <= style.maxLightness,
  `lampHalo C=${lampHalo.chroma.toFixed(3)} L=${lampHalo.lightness.toFixed(3)}`);

const bulbRadiusMatch = html.match(/const\s+LAMP_HEAD_R\s*=\s*([0-9.]+)/) || html.match(/bulb\s*=\s*new THREE\.Mesh\(new THREE\.(?:Octahedron|Cylinder)Geometry\(([0-9.]+)/);
const bulbR = bulbRadiusMatch ? Number(bulbRadiusMatch[1]) : 0;
check('lampHeadMinRadius', bulbR >= style.lampHeadMinRadius, `bulbR=${bulbR} >= ${style.lampHeadMinRadius}`);

const haloOutMatch = html.match(/const\s+LAMP_HALO_OUT_R\s*=\s*([0-9.]+)/) || html.match(/hOut\s*=\s*new THREE\.Mesh\(new THREE\.(?:Octahedron|Circle)Geometry\(([0-9.]+)/);
const haloOutR = haloOutMatch ? Number(haloOutMatch[1]) : 0;
check('lampGlowOuterMinRadius', haloOutR >= style.lampGlowOuterMinRadius, `haloOutR=${haloOutR} >= ${style.lampGlowOuterMinRadius}`);

const haloOutOpMatch = html.match(/haloOuterMesh\s*=\s*makeGlowLayer\([^,]+,\s*([0-9.]+)\)/);
const haloInOpMatch = html.match(/haloInnerMesh\s*=\s*makeGlowLayer\([^,]+,\s*([0-9.]+)\)/);
const haloOutOp = haloOutOpMatch ? Number(haloOutOpMatch[1]) : 0;
const haloInOp = haloInOpMatch ? Number(haloInOpMatch[1]) : 0;
check('lampGlowMinOpacity', haloOutOp >= style.lampGlowMinOpacity && haloInOp >= style.lampGlowInnerMinOpacity,
  `outer=${haloOutOp} (>=${style.lampGlowMinOpacity}), inner=${haloInOp} (>=${style.lampGlowInnerMinOpacity})`);

const poolOutRMatch = html.match(/const\s+LAMP_POOL_OUT_R\s*=\s*([0-9.]+)/) || html.match(/poolOuter\s*=\s*new THREE\.Mesh\(new THREE\.CylinderGeometry\(([0-9.]+)/);
const poolOutOpMatch = html.match(/poolOuterMesh\s*=\s*makeGlowLayer\([^,]+,\s*([0-9.]+)\)/);
const poolOutR = poolOutRMatch ? Number(poolOutRMatch[1]) : 0;
const poolOutOp = poolOutOpMatch ? Number(poolOutOpMatch[1]) : 0;
check('lampPoolVisibility', poolOutR >= style.lampPoolMinRadius && poolOutOp >= style.lampPoolMinOpacity,
  `poolR=${poolOutR} (>=${style.lampPoolMinRadius}), poolOp=${poolOutOp} (>=${style.lampPoolMinOpacity})`);

// 2. Đỉnh đồi: sáng ấm hơn, bỏ/làm mềm dải bóng nặng
const hillC = oklch(palette.inkStyle.terrain.hill);
const mtnC = oklch(palette.inkStyle.terrain.mountain);
check('hillMinLightness', hillC.lightness >= style.hillMinLightness && mtnC.lightness >= style.hillMinLightness,
  `hill L=${hillC.lightness.toFixed(3)}, mountain L=${mtnC.lightness.toFixed(3)} (>=${style.hillMinLightness})`);
check('hillMinWarmB', hillC.b >= style.hillMinWarmB && mtnC.b >= style.hillMinWarmB,
  `hill b=${hillC.b.toFixed(3)}, mountain b=${mtnC.b.toFixed(3)} (>=${style.hillMinWarmB})`);

const hillMatMatches = [...html.matchAll(/hillMat[AB]\s*=\s*cel\(\{[^}]*shadowStrength:\s*([0-9.]+)/g)].map(m => Number(m[1]));
const maxHillShadow = hillMatMatches.length ? Math.max(...hillMatMatches) : 1;
check('hillMaxShadowStrength', hillMatMatches.length > 0 && maxHillShadow <= style.hillMaxShadowStrength,
  `maxHillShadow=${maxHillShadow} (<=${style.hillMaxShadowStrength})`);

// 2b. Tương phản lô cỏ xanh so với giấy ngà (A23c)
if (Number.isFinite(style.lotPaperMinDeltaL) || Number.isFinite(style.lotPaperMinDeltaE)) {
  const paperHex = palette.inkStyle.terrain.sand;
  const lotHex = palette.inkStyle.terrain.lotGrass;
  const dL = oklch(paperHex).lightness - oklch(lotHex).lightness;
  const dE = oklabDeltaE(paperHex, lotHex);
  const minDL = style.lotPaperMinDeltaL ?? 0.16;
  const minDE = style.lotPaperMinDeltaE ?? 0.18;
  check('lotPaperContrast', dL >= minDL && dE >= minDE,
    `paper=${paperHex} vs lotGrass=${lotHex}: dL=${dL.toFixed(3)} (>=${minDL}), dE=${dE.toFixed(3)} (>=${minDE})`);
}

// 2c. Độ dày nét mực chính trên board-classic.html (A23c)
if (Number.isFinite(style.inkThicknessMin)) {
  const fullHtml = readFileSync(join(ROOT, 'design/lab/board-classic.html'), 'utf8');
  const mInk = fullHtml.match(/inkPass\.setThickness\(isNarrow\s*\?\s*([0-9.]+)\s*:\s*([0-9.]+)\)/);
  const tNarrow = mInk ? Number(mInk[1]) : 0;
  const tWide = mInk ? Number(mInk[2]) : 0;
  check('inkThicknessMin', tNarrow >= style.inkThicknessMin && tWide >= style.inkThicknessMin,
    `wide=${tWide}, narrow=${tNarrow} (>=${style.inkThicknessMin})`);
}

// 3. Mép đáy sông: không khoét khấc chữ nhật ở z = BOARD_MAX_Z (không dùng capMesh vuông & bờ trước phẳng liên tục)
const hasRiverFrontCap = /const\s+capMesh\s*=/.test(html);
const hasRiverFrontFade = /frontFade|riverEndZ|RIVER_END_Z/.test(html);
check('riverBottomEdgeContinuous', !hasRiverFrontCap && hasRiverFrontFade,
  `hasRiverFrontCap=${hasRiverFrontCap}, hasRiverFrontFade=${hasRiverFrontFade}`);

// 4. Khung 390px: antialias & bước Sobel >= 1.0 texel (tránh răng cưa NearestFilter)
const hasAntialias = /WebGLRenderer\(\{[^}]*antialias:\s*true/.test(html);
check('narrowAntialias', hasAntialias === style.narrowAntialias, `antialias=${hasAntialias}`);

const thickNarrowMatch = html.match(/inkPass\.setThickness\(isNarrow\s*\?\s*([0-9.]+)/);
const narrowThick = thickNarrowMatch ? Number(thickNarrowMatch[1]) : 0;
const narrowStepTexels = narrowThick * 0.52;
check('narrowInkStepMinTexels', narrowStepTexels >= style.narrowInkStepMinTexels,
  `stepSil=${narrowStepTexels.toFixed(3)} texels (>=${style.narrowInkStepMinTexels})`);

// Nếu có --url, kiểm tra thêm biên khung 390x844 thật trong Edge CDP
if (pageUrl) {
  const browser = process.env.BROWSER || [
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
  ].find(existsSync);
  if (!browser) throw new Error('Không tìm thấy Edge/Chrome');
  const profile = mkdtempSync(join(tmpdir(), 'classic-check-'));
  const port = 9400 + Math.floor(Math.random() * 400);
  const child = spawn(browser, [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--enable-unsafe-swiftshader',
    `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, 'about:blank',
  ], { stdio: 'ignore' });
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  let ws;
  try {
    let ver;
    for (let i = 0; i < 40 && !ver; i++) {
      try { ver = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { await sleep(200); }
    }
    ws = new WebSocket(ver.webSocketDebuggerUrl);
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
    let id = 0;
    const pending = new Map();
    ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
    const send = (method, params = {}, sessionId) => new Promise(res => { const cid = ++id; pending.set(cid, res); ws.send(JSON.stringify({ id: cid, method, params, sessionId })); });
    async function measureViewport(width, height, mobile) {
      const t = await send('Target.createTarget', { url: 'about:blank' });
      const s = (await send('Target.attachToTarget', { targetId: t.result.targetId, flatten: true })).result.sessionId;
      await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile }, s);
      await send('Page.navigate', { url: pageUrl }, s);
      let metrics = null;
      for (let i = 0; i < 120; i++) {
        const ev = await send('Runtime.evaluate', {
          expression: `(() => {
            if (!window.__s5?.isReady?.()) return null;
            const m = typeof window.__classicMetrics === 'function' ? window.__classicMetrics() : { fallback: true };
            const r = typeof window.__styleReport === 'function' ? window.__styleReport() : null;
            const statsText = document.getElementById('stats')?.textContent || '';
            const triMatch = statsText.match(/([0-9]+)\\s*△/);
            const fpsMatch = statsText.match(/FPS\\s*([0-9]+)/i);
            return {
              ...m,
              drawCalls: r?.drawCalls ?? m.drawCalls ?? null,
              triangles: m.triangles ?? r?.triangles ?? (triMatch ? Number(triMatch[1]) : null),
              fps: m.fps ?? (fpsMatch ? Number(fpsMatch[1]) : null),
            };
          })()`,
          returnByValue: true,
        }, s);
        if (ev.result?.result?.value) { metrics = ev.result.result.value; break; }
        await sleep(200);
      }
      await send('Target.closeTarget', { targetId: t.result.targetId });
      return metrics;
    }

    if (isFullBoard) {
      const minShare = style.minBoardWidthShare ?? 0.55;
      const minMargin = Math.min(8, style.viewportMarginPx ?? 8);
      const m1440 = await measureViewport(1440, 900, false);
      const m390 = await measureViewport(390, 844, true);
      if (m1440 && !m1440.fallback) {
        check('board1440WholeAndWidth',
          m1440.overviewOutside === 0 && m1440.terrainOutside === 0 && m1440.boardWidthShare >= minShare,
          `share=${(m1440.boardWidthShare * 100).toFixed(1)}% (>=${(minShare * 100).toFixed(0)}%), overviewOut=${m1440.overviewOutside}, terrainOut=${m1440.terrainOutside}`);
        if (Number.isFinite(style.maxTriangles)) {
          check('maxTriangles1440',
            Number.isFinite(m1440.triangles) && m1440.triangles > 0 && m1440.triangles <= style.maxTriangles,
            `tris=${m1440.triangles} (<=${style.maxTriangles})`);
        }
        if (Number.isFinite(style.maxDrawCalls)) {
          check('maxDrawCalls1440',
            Number.isFinite(m1440.drawCalls) && m1440.drawCalls > 0 && m1440.drawCalls <= style.maxDrawCalls,
            `drawCalls=${m1440.drawCalls} (<=${style.maxDrawCalls})`);
        }
      } else {
        check('board1440WholeAndWidth', false, 'thiếu __classicMetrics ở 1440');
      }
      if (m390 && !m390.fallback) {
        const marginTop = m390.marginTopPx ?? minMargin;
        const marginBot = m390.marginBottomPx ?? minMargin;
        check('board390MarginAndWidth',
          m390.marginLeftPx >= minMargin && m390.marginRightPx >= minMargin
            && marginTop >= minMargin && marginBot >= minMargin
            && m390.overviewOutside === 0 && m390.terrainOutside === 0
            && m390.boardWidthShare >= minShare,
          `marginL=${m390.marginLeftPx.toFixed(1)}px, marginR=${m390.marginRightPx.toFixed(1)}px, marginT=${marginTop.toFixed(1)}px, marginB=${marginBot.toFixed(1)}px (>=${minMargin}px), share=${(m390.boardWidthShare * 100).toFixed(1)}% (>=${(minShare * 100).toFixed(0)}%), out=${m390.overviewOutside}/${m390.terrainOutside}`);
        if (Number.isFinite(style.maxTriangles)) {
          check('maxTriangles390',
            Number.isFinite(m390.triangles) && m390.triangles > 0 && m390.triangles <= style.maxTriangles,
            `tris=${m390.triangles} (<=${style.maxTriangles})`);
        }
        if (Number.isFinite(style.maxDrawCalls)) {
          check('maxDrawCalls390',
            Number.isFinite(m390.drawCalls) && m390.drawCalls > 0 && m390.drawCalls <= style.maxDrawCalls,
            `drawCalls=${m390.drawCalls} (<=${style.maxDrawCalls})`);
        }
      } else {
        check('board390MarginAndWidth', false, 'thiếu __classicMetrics ở 390');
      }
    } else {
      const metrics = await measureViewport(390, 844, true);
      if (metrics && !metrics.fallback) {
        const m = style.viewportMarginPx;
        check('viewport390EndsMargin',
          metrics.streetLeftPx >= m && metrics.streetRightPx <= 390 - m && metrics.tile10LeftPx >= m && metrics.tile0RightPx <= 390 - m,
          `tile10L=${metrics.tile10LeftPx.toFixed(1)}px, tile0R=${metrics.tile0RightPx.toFixed(1)}px, streetL=${metrics.streetLeftPx.toFixed(1)}px, streetR=${metrics.streetRightPx.toFixed(1)}px (margin>=${m}px)`);
      } else {
        check('viewport390EndsMargin', false, 'thiếu window.__classicMetrics() trên bản a23a2');
      }
    }
  } finally {
    ws?.close();
    child.kill();
    try { rmSync(profile, { recursive: true, force: true }); } catch {}
  }
}

const pass = checks.every(c => c.pass);
console.log(JSON.stringify({ pass, passed: checks.filter(c => c.pass).length, total: checks.length, checks }, null, 2));
process.exitCode = pass ? 0 : 1;
