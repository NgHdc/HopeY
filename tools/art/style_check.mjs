#!/usr/bin/env node
// Ví dụ: node tools/art/style_check.mjs --style assets/3d/style-vietnam.json --url http://127.0.0.1:5173/design/lab/board-ink.html
// Khóa style: maxChroma (OKLCH C), maxLightness (OKLCH L), accentIds (id miễn trần sáng).
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { evaluateStyle, resolvePalettePath } from './style_check_core.mjs';

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const browser = process.env.BROWSER || [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/microsoft-edge', '/usr/bin/google-chrome', '/usr/bin/chromium',
].find(existsSync);

function output(value, code = 0) {
  // Đầu ra luôn là JSON một dòng, tối đa 2 KB kể cả khi trình duyệt trả lỗi dài.
  let result = value;
  while (Buffer.byteLength(JSON.stringify(result)) > 2048 && (result.warnings?.length || result.failures?.length > 1))
    result = result.warnings?.length
      ? { ...result, warnings: result.warnings.slice(0, -1) }
      : { ...result, failures: result.failures.slice(0, -1) };
  if (Buffer.byteLength(JSON.stringify(result)) > 2048)
    result = { ...result, failures: result.failures?.map(s => s.slice(0, 120)) || [] };
  process.stdout.write(JSON.stringify(result) + '\n');
  process.exitCode = code;
}

function argsOf(argv) {
  const args = { urls: [] };
  for (let i = 0; i < argv.length; i += 2) {
    if (!argv[i + 1]) throw new Error(`Thiếu giá trị cho ${argv[i]}`);
    if (argv[i] === '--style') args.style = argv[i + 1];
    else if (argv[i] === '--url') args.urls.push(new URL(argv[i + 1], process.env.BASE_URL || 'http://127.0.0.1:5173/').href);
    else if (argv[i] === '--required-layers') args.requiredLayers = argv[i + 1].split(',').filter(Boolean);
    else if (argv[i] === '--max-shading-steps') args.maxShadingSteps = Number(argv[i + 1]);
    else if (argv[i] === '--viewport') {
      const match = /^(\d+)x(\d+)$/.exec(argv[i + 1]);
      if (!match || Number(match[1]) < 1 || Number(match[2]) < 1) throw new Error('Viewport cần dạng WIDTHxHEIGHT');
      args.viewport = { width: Number(match[1]), height: Number(match[2]) };
    }
    else throw new Error(`Tùy chọn không hợp lệ: ${argv[i]}`);
  }
  if (!args.style || !args.urls.length) throw new Error('Cần --style và ít nhất một --url');
  return args;
}

async function browserReports(urls, viewport) {
  if (!browser) throw new Error('Không tìm thấy Edge/Chrome; đặt BROWSER');
  const profile = mkdtempSync(join(tmpdir(), 'style-check-'));
  const port = 9300 + Math.floor(Math.random() * 500);
  const child = spawn(browser, [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--enable-unsafe-swiftshader',
    '--allow-file-access-from-files',
    `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, 'about:blank',
  ], { stdio: 'ignore' });
  let ws;
  try {
    let version;
    for (let i = 0; i < 50 && !version; i++) {
      try { version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); }
      catch { await sleep(200); }
    }
    if (!version) throw new Error('Edge CDP không mở được');
    ws = new WebSocket(version.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
    let id = 0;
    const pending = new Map();
    ws.onmessage = event => {
      const message = JSON.parse(event.data);
      if (message.id && pending.has(message.id)) {
        pending.get(message.id)(message);
        pending.delete(message.id);
      } else if (message.sessionId) onEvent(message);
    };
    const errors = new Map();
    function onEvent(m) {
      const bucket = errors.get(m.sessionId);
      if (!bucket) return;
      if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error')
        bucket.push(m.params.args.map(a => a.value ?? a.description ?? '').join(' '));
      if (m.method === 'Runtime.exceptionThrown')
        bucket.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
      if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error')
        bucket.push(m.params.entry.text);
    }
    const send = (method, params = {}, sessionId) => new Promise(resolve => {
      const callId = ++id;
      pending.set(callId, resolve);
      ws.send(JSON.stringify({ id: callId, method, params, sessionId }));
    });
    const pages = [];
    for (const url of urls) {
      const target = await send('Target.createTarget', { url: 'about:blank' });
      const targetId = target.result?.targetId;
      if (!targetId) throw new Error('Không tạo được CDP target');
      const attached = await send('Target.attachToTarget', { targetId, flatten: true });
      const session = attached.result?.sessionId;
      if (!session) throw new Error('Không gắn được CDP session');
      errors.set(session, []);
      await send('Runtime.enable', {}, session);
      await send('Log.enable', {}, session);
      await send('Page.enable', {}, session);
      if (viewport) await send('Emulation.setDeviceMetricsOverride',
        { ...viewport, deviceScaleFactor: 1, mobile: viewport.width < 500 }, session);
      await send('Page.navigate', { url }, session);
      let report;
      for (let i = 0; i < 150; i++) {
        const evaluated = await send('Runtime.evaluate', {
          expression: `(() => { const ready = window.__s5?.isReady?.() ?? window.__s5Gallery?.isReady?.() ?? true; return ready && typeof window.__styleReport === 'function' ? window.__styleReport() : null; })()`,
          returnByValue: true, awaitPromise: true,
        }, session);
        // __styleReport có thể xuất hiện trước khung hình đầu tiên; chờ thống kê render thật.
        if (evaluated.result?.result?.value?.drawCalls > 0) { report = evaluated.result.result.value; break; }
        await sleep(200);
      }
      if (!report) errors.get(session).push('Thiếu __styleReport() hoặc trang chưa render sau 30 giây');
      pages.push({ url, report, consoleErrors: errors.get(session) });
      await send('Target.closeTarget', { targetId });
    }
    return pages;
  } finally {
    ws?.close();
    child.kill();
    try { rmSync(profile, { recursive: true, force: true }); } catch { /* Windows còn giữ profile */ }
  }
}

try {
  const args = argsOf(process.argv.slice(2));
  const stylePath = resolve(args.style);
  const style = JSON.parse(readFileSync(stylePath, 'utf8'));
  if (args.requiredLayers) style.requiredLayers = args.requiredLayers;
  if (args.maxShadingSteps !== undefined) style.maxShadingSteps = args.maxShadingSteps;
  if (style.maxSaturation !== undefined && style.maxChroma === undefined)
    process.stderr.write('Cảnh báo: maxSaturation đã cũ; bỏ qua kiểm tra độ đậm màu. Hãy dùng maxChroma.\n');
  const palettePath = resolvePalettePath(stylePath, style.paletteFile);
  const palette = JSON.parse(readFileSync(palettePath, 'utf8'));
  const pages = await browserReports(args.urls, args.viewport);
  const result = evaluateStyle(style, palette, pages);
  output(result, result.pass ? 0 : 1);
} catch (error) {
  output({ pass: false, checks: [{ name: 'setup', pass: false, worst: 1 }], failures: [String(error.message || error).slice(0, 300)] }, 1);
}
