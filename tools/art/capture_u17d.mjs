// Chụp hai sa bàn sau khi GLB và địa danh đã tải xong, không cần máy chủ hay npm.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const browser = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(existsSync);
if (!browser) throw new Error('Không tìm thấy Chrome/Edge');
const profile = mkdtempSync(join(tmpdir(), 'u17d-'));
const port = 9600 + Math.floor(Math.random() * 200);
const child = spawn(browser, ['--headless=new', '--no-sandbox', '--enable-unsafe-swiftshader',
  '--allow-file-access-from-files', '--disable-web-security', '--no-first-run',
  `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
let ws;
try {
  let version;
  for (let i = 0; i < 50 && !version; i++) {
    try { version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); }
    catch { await sleep(200); }
  }
  if (!version) throw new Error('Không mở được cổng Chrome DevTools');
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
  const target = await send('Target.createTarget', { url: 'about:blank' });
  const targetId = target.result.targetId;
  const attached = await send('Target.attachToTarget', { targetId, flatten: true });
  const session = attached.result.sessionId;
  await send('Page.enable', {}, session);
  await send('Runtime.enable', {}, session);
  await send('Emulation.setDeviceMetricsOverride',
    { width: 2880, height: 900, deviceScaleFactor: 1, mobile: false }, session);
  const url = pathToFileURL(resolve('tools/art/board3d-compare.html')).href;
  await send('Page.navigate', { url }, session);
  let loaded = false;
  for (let i = 0; i < 150 && !loaded; i++) {
    const result = await send('Runtime.evaluate', {
      expression: `(() => [...document.querySelectorAll('iframe')].length === 2 &&
        [...document.querySelectorAll('iframe')].every(f => f.contentWindow.__s5?.isReady?.()))()`,
      returnByValue: true,
    }, session);
    loaded = result.result?.result?.value === true;
    if (!loaded) await sleep(200);
  }
  if (!loaded) throw new Error('Hai sa bàn chưa tải xong sau 30 giây');
  await sleep(600);
  const shot = await send('Page.captureScreenshot', { format: 'png' }, session);
  const out = resolve('tools/art/fixtures/u17d-compare.png');
  writeFileSync(out, Buffer.from(shot.result.data, 'base64'));
  const compressed = spawnSync('python', ['-c',
    'from PIL import Image; import sys; p=sys.argv[1]; im=Image.open(p).convert("RGB"); im.quantize(colors=128,method=Image.Quantize.MEDIANCUT).save(p,optimize=True)', out],
  { encoding: 'utf8' });
  if (compressed.status !== 0) throw new Error(compressed.stderr || 'Không nén được PNG');
  const bytes = readFileSync(out).length;
  if (bytes >= 400_000) throw new Error(`Ảnh quá lớn: ${bytes} byte`);
  console.log(JSON.stringify({ file: out, bytes }));
  await send('Emulation.setDeviceMetricsOverride',
    { width: 390, height: 844, deviceScaleFactor: 1, mobile: true }, session);
  await send('Page.navigate', { url: pathToFileURL(resolve('tools/art/board3d-demo.html')).href }, session);
  let mobileReady = false;
  for (let i = 0; i < 150 && !mobileReady; i++) {
    const result = await send('Runtime.evaluate', {
      expression: `window.__s5?.isReady?.() === true && window.__styleReport?.().drawCalls > 0`,
      returnByValue: true,
    }, session);
    mobileReady = result.result?.result?.value === true;
    if (!mobileReady) await sleep(200);
  }
  if (!mobileReady) throw new Error('Sa bàn điện thoại chưa tải xong');
  await sleep(500);
  const mobileShot = await send('Page.captureScreenshot', { format: 'png' }, session);
  const mobileOut = resolve('tools/art/fixtures/u17d-390.png');
  writeFileSync(mobileOut, Buffer.from(mobileShot.result.data, 'base64'));
  const mobileCompressed = spawnSync('python', ['-c',
    'from PIL import Image; import sys; p=sys.argv[1]; im=Image.open(p).convert("RGB"); im.quantize(colors=128,method=Image.Quantize.MEDIANCUT).save(p,optimize=True)', mobileOut],
  { encoding: 'utf8' });
  if (mobileCompressed.status !== 0) throw new Error(mobileCompressed.stderr || 'Không nén được ảnh điện thoại');
  const mobileBytes = readFileSync(mobileOut).length;
  if (mobileBytes >= 400_000) throw new Error(`Ảnh điện thoại quá lớn: ${mobileBytes} byte`);
  console.log(JSON.stringify({ file: mobileOut, bytes: mobileBytes }));
  await send('Target.closeTarget', { targetId });
} finally {
  ws?.close();
  child.kill();
  try { rmSync(profile, { recursive: true, force: true }); } catch { /* Windows còn giữ profile */ }
}

