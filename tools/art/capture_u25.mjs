import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const browser = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(existsSync);
if (!browser) throw new Error('Chrome/Edge not found');
const base = process.env.BASE_URL || 'http://127.0.0.1:5187';
const query = process.env.U25_QUERY || 'map=classic';
const style = JSON.parse(readFileSync(resolve('assets/3d/style-classic.json'), 'utf8'));
const profile = mkdtempSync(join(tmpdir(), 'u25-'));
const port = 9700 + Math.floor(Math.random() * 200);
const child = spawn(browser, ['--headless=new', '--no-sandbox', '--enable-unsafe-swiftshader',
  '--disable-gpu', '--no-first-run', `--remote-debugging-port=${port}`,
  `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
let ws;
try {
  let version;
  for (let i = 0; i < 50 && !version; i++) {
    try { version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); }
    catch { await sleep(200); }
  }
  if (!version) throw new Error('Chrome CDP did not start');
  ws = new WebSocket(version.webSocketDebuggerUrl);
  await new Promise(resolve => { ws.onopen = resolve; });
  let serial = 0;
  const pending = new Map();
  ws.onmessage = event => {
    const message = JSON.parse(event.data);
    const done = pending.get(message.id);
    if (done) { pending.delete(message.id); done(message); }
  };
  const send = (method, params = {}, sessionId) => new Promise(resolve => {
    const id = ++serial;
    pending.set(id, resolve);
    ws.send(JSON.stringify({ id, method, params, sessionId }));
  });
  mkdirSync(resolve('tools/art/out'), { recursive: true });
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const target = await send('Target.createTarget', { url: 'about:blank' });
    const targetId = target.result.targetId;
    const attached = await send('Target.attachToTarget', { targetId, flatten: true });
    const session = attached.result.sessionId;
    await send('Page.enable', {}, session);
    await send('Runtime.enable', {}, session);
    await send('Emulation.setDeviceMetricsOverride',
      { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 }, session);
    await send('Page.navigate', { url: `${base}/tools/art/board3d-demo.html?${query}` }, session);
    let ready = false;
    for (let i = 0; i < 150 && !ready; i++) {
      const result = await send('Runtime.evaluate', {
        expression: `window.__s5?.isReady?.() === true && window.__board3D?.getStyleReport?.().drawCalls > 0`,
        returnByValue: true,
      }, session);
      ready = result.result?.result?.value === true;
      if (!ready) await sleep(200);
    }
    if (!ready) throw new Error(`Classic scene not ready at ${w}x${h}`);
    await sleep(800);
    const metrics = await send('Runtime.evaluate', { expression: `({stats: window.__board3D.getStats(), report: window.__board3D.getStyleReport()})`, returnByValue: true }, session);
    const value = metrics.result.result.value;
    if (value.stats.triangles > style.maxTriangles || value.stats.calls > style.maxDrawCalls)
      throw new Error(`Render budget exceeded at ${w}x${h}: ${value.stats.triangles} triangles, ${value.stats.calls} calls`);
    let bytes = 0, out = null;
    if (!process.env.U25_METRICS_ONLY) {
      const shot = await send('Page.captureScreenshot', { format: 'png' }, session);
      out = resolve(`tools/art/out/u25-classic-${w}.png`);
      writeFileSync(out, Buffer.from(shot.result.data, 'base64'));
      const compressed = spawnSync('python', ['-c',
      'from PIL import Image; import sys; p=sys.argv[1]; im=Image.open(p).convert("RGB"); im.quantize(colors=128,method=Image.Quantize.MEDIANCUT).save(p,optimize=True)', out],
      { encoding: 'utf8' });
      if (compressed.status !== 0) throw new Error(compressed.stderr || 'PNG compression failed');
      bytes = readFileSync(out).length;
      if (bytes >= 400_000) throw new Error(`PNG exceeds 400 KB: ${bytes}`);
    }
    console.log(JSON.stringify({ viewport: `${w}x${h}`, fps: value.stats.fps,
      triangles: value.stats.triangles, drawCalls: value.stats.calls,
      layers: value.report.layerCountsInView, bytes, file: out }));
    await send('Target.closeTarget', { targetId });
  }
} finally {
  ws?.close(); child.kill();
  try { rmSync(profile, { recursive: true, force: true, maxRetries: 8, retryDelay: 250 }); }
  catch (error) { if (error.code !== 'EBUSY') throw error; }
}
