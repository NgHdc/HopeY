// Chụp lab U14 sau khi 40 ô và canvas đã vẽ (Chrome/Edge qua CDP, không cần npm).
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const browser = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
if (!browser) throw new Error('Không tìm thấy Chrome/Edge');
const port = 9600 + Math.floor(Math.random() * 200);
const proc = spawn(browser, ['--headless=new', '--disable-gpu', '--no-first-run', `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'u14-'))}`, 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
let version;
for (let i = 0; i < 100 && !version; i++) { try { version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { await sleep(200); } }
if (!version) { proc.kill(); throw new Error('Trình duyệt không mở cổng CDP'); }
const ws = new WebSocket(version.webSocketDebuggerUrl);
await new Promise(resolve => { ws.onopen = resolve; });
let serial = 0; const pending = new Map();
ws.onmessage = event => { const msg = JSON.parse(event.data); if (pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); } };
const send = (method, params = {}, sessionId) => new Promise(resolve => { const id = ++serial; pending.set(id, resolve); ws.send(JSON.stringify({ id, method, params, sessionId })); });
const out = 'design/lab/check'; mkdirSync(out, { recursive: true });
try {
  for (const [name, query, width, height] of [
    ['vietnam-1440', '', 1440, 900], ['vietnam-390', '', 390, 844],
    ['classic-1440', '?map=classic', 1440, 900], ['classic-390', '?map=classic', 390, 844],
    ['fog-1440', '?fog', 1440, 900], ['fog-390', '?fog', 390, 844],
  ]) {
    const { result: { targetId } } = await send('Target.createTarget', { url: `http://127.0.0.1:5173/design/lab/board-slab.html${query}` });
    const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 700 }, sessionId);
    await send('Page.enable', {}, sessionId);
    let ready = false;
    for (let i = 0; i < 60 && !ready; i++) {
      const r = await send('Runtime.evaluate', { expression: 'document.querySelectorAll("#board .tile").length===40 && document.querySelector(".ground-canvas")?.width>0', returnByValue: true }, sessionId);
      ready = r.result?.result?.value === true; if (!ready) await sleep(200);
    }
    if (!ready) throw new Error(`${name}: bàn chưa vẽ`);
    await sleep(1300);
    const shot = await send('Page.captureScreenshot', { format: 'png' }, sessionId);
    writeFileSync(`${out}/u14-${name}.png`, Buffer.from(shot.result.data, 'base64'));
    const fps = await send('Runtime.evaluate', { expression: 'document.querySelector("#stats").textContent', returnByValue: true }, sessionId);
    console.log(`${name}: ${fps.result.result.value}`);
    await send('Target.closeTarget', { targetId });
  }
} finally { ws.close(); proc.kill(); }
