import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const browser = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(existsSync);
if (!browser) throw new Error('Chrome/Edge unavailable');
const profile = mkdtempSync(join(tmpdir(), 'u22-capture-'));
const port = 9800 + Math.floor(Math.random() * 100);
const child = spawn(browser, ['--headless=new', '--no-sandbox', '--enable-unsafe-swiftshader',
  `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
let ws;
try {
  let version;
  for (let i = 0; i < 50 && !version; i++) {
    try { version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); }
    catch { await sleep(200); }
  }
  if (!version) throw new Error('CDP unavailable');
  ws = new WebSocket(version.webSocketDebuggerUrl);
  await new Promise((ok, bad) => { ws.onopen = ok; ws.onerror = bad; });
  let id = 0; const pending = new Map();
  ws.onmessage = event => { const message = JSON.parse(event.data); pending.get(message.id)?.(message); pending.delete(message.id); };
  const send = (method, params = {}, sessionId) => new Promise(ok => {
    const call = ++id; pending.set(call, ok); ws.send(JSON.stringify({ id: call, method, params, sessionId }));
  });
  const target = (await send('Target.createTarget', { url: 'about:blank' })).result.targetId;
  const session = (await send('Target.attachToTarget', { targetId: target, flatten: true })).result.sessionId;
  await send('Page.enable', {}, session); await send('Runtime.enable', {}, session);
  for (const [width, height, suffix] of [[1440, 900, '1440'], [390, 844, '390']]) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 500 }, session);
    const focus = width < 500 ? '&focus=15' : '';
    await send('Page.navigate', { url: `http://127.0.0.1:5184/tools/art/board3d-demo.html?map=vietnam${focus}` }, session);
    let ready = false;
    for (let i = 0; i < 150 && !ready; i++) {
      const result = await send('Runtime.evaluate', { expression: `window.__s5?.isReady?.() === true && window.__styleReport?.().drawCalls > 0`, returnByValue: true }, session);
      ready = result.result?.result?.value === true;
      if (!ready) await sleep(200);
    }
    if (!ready) throw new Error(`Board ${suffix} unavailable`);
    await send('Runtime.evaluate', { expression: `window.__board3D.setPickable([13, 15, 17])` }, session);
    await sleep(600);
    const shot = await send('Page.captureScreenshot', { format: 'png' }, session);
    const path = resolve(`tools/art/u22-${suffix}.png`);
    writeFileSync(path, Buffer.from(shot.result.data, 'base64'));
    const optimized = spawnSync('python', ['-c',
      'from PIL import Image; import sys; im=Image.open(sys.argv[1]).convert("RGB"); im.quantize(colors=192, method=Image.Quantize.MEDIANCUT).save(sys.argv[1], optimize=True)', path],
    { encoding: 'utf8' });
    if (optimized.status !== 0) throw new Error(`PNG optimization failed: ${optimized.stderr}`);
    const stats = await send('Runtime.evaluate', { expression: `({ calls: window.__board3D.getStats().calls, conflicts: window.__styleReport().powerLineConflicts })`, returnByValue: true }, session);
    console.log(JSON.stringify({ path, ...stats.result?.result?.value }));
  }
} finally {
  ws?.close(); child.kill(); await sleep(250);
  try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
  catch { /* Edge may keep the temporary profile locked briefly on Windows. */ }
}
