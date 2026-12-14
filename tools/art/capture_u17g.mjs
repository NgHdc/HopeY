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
const profile = mkdtempSync(join(tmpdir(), 'u17g-'));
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
    { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false }, session);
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
  await sleep(2400);
  const sideReport = await send('Runtime.evaluate', {
    expression: `(() => [...document.querySelectorAll('iframe')].map(f => f.contentWindow.__styleReport?.()))()`,
    returnByValue: true,
  }, session);
  console.log(JSON.stringify({ sides: sideReport.result?.result?.value?.map(r => ({
    drawCalls: r?.drawCalls, layerCounts: r?.layerCounts, layerCountsInView: r?.layerCountsInView,
    floatingObjects: r?.floatingObjects, floatingDetails: r?.floatingDetails,
  })) }));
  const labView = await send('Runtime.evaluate', {
    expression: `(async () => {
      const f = document.querySelector('iframe').contentWindow;
      const T = await import(new URL('../../design/lab/vendor/three/three.module.js', location.href));
      const { buildInkTrees } = await import(new URL('../../design/lab/ink/trees.js', location.href));
      const { buildInkStreetProps } = await import(new URL('../../design/lab/ink/props.js', location.href));
      const { buildInkRiverAndRoadBridge } = await import(new URL('../../design/lab/ink/terrainInk.js', location.href));
      const trees = buildInkTrees(), props = buildInkStreetProps(), river = buildInkRiverAndRoadBridge();
      const aspect = 720 / 900, span = 10.6, yaw = Math.PI * .14, pitch = Math.PI * 44 / 180;
      const cam = new T.OrthographicCamera(-span * aspect / 2, span * aspect / 2, span / 2, -span / 2, .5, 65);
      const target = new T.Vector3(0, .25, 1.25);
      cam.position.set(target.x + Math.sin(yaw) * Math.cos(pitch) * 20,
        target.y + Math.sin(pitch) * 20, target.z + Math.cos(yaw) * Math.cos(pitch) * 20);
      cam.lookAt(target); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
      const frustum = new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
      const matrix = new T.Matrix4(), world = new T.Matrix4();
      function count(mesh) {
        if (!mesh) return -1;
        mesh.geometry.computeBoundingBox(); mesh.updateMatrixWorld(true); let n = 0;
        for (let i = 0; i < mesh.count; i++) {
          mesh.getMatrixAt(i, matrix); world.multiplyMatrices(mesh.matrixWorld, matrix);
          if (frustum.intersectsBox(mesh.geometry.boundingBox.clone().applyMatrix4(world))) n++;
        }
        return n;
      }
      const t = trees.group.children;
      return { trees: count(t[0]), rocks: count(t[4]), bushes: count(t[5]),
        props: 8,
        grassTufts: count(props.group.children[1]),
        riverBankStones: count(river.group.children.find(o => o.isInstancedMesh && o.count >= 40)) };
    })()`, returnByValue: true, awaitPromise: true,
  }, session);
  console.log(JSON.stringify({ labLayerCountsInView: labView.result?.result?.value,
    labError: labView.result?.exceptionDetails?.text }));
  const shot = await send('Page.captureScreenshot', { format: 'png' }, session);
  const out = resolve('tools/art/fixtures/u17g-compare.png');
  writeFileSync(out, Buffer.from(shot.result.data, 'base64'));
  const compressed = spawnSync('python', ['-c',
    'from PIL import Image; import sys; p=sys.argv[1]; im=Image.open(p).convert("RGB"); im.quantize(colors=128,method=Image.Quantize.MEDIANCUT).save(p,optimize=True)', out],
  { encoding: 'utf8' });
  if (compressed.status !== 0) throw new Error(compressed.stderr || 'Không nén được PNG');
  const bytes = readFileSync(out).length;
  if (bytes >= 400_000) throw new Error(`Ảnh quá lớn: ${bytes} byte`);
  console.log(JSON.stringify({ file: out, bytes }));
  await send('Page.navigate', { url: pathToFileURL(resolve('tools/art/board3d-demo.html')).href }, session);
  let wholeReady = false;
  for (let i = 0; i < 150 && !wholeReady; i++) {
    const result = await send('Runtime.evaluate', {
      expression: `window.__s5?.isReady?.() === true && window.__styleReport?.().drawCalls > 0`,
      returnByValue: true,
    }, session);
    wholeReady = result.result?.result?.value === true;
    if (!wholeReady) await sleep(200);
  }
  if (!wholeReady) throw new Error('Sa bàn toàn cảnh chưa tải xong');
  await sleep(500);
  const wholeShot = await send('Page.captureScreenshot', { format: 'png' }, session);
  const wholeOut = resolve('tools/art/fixtures/u17g-whole.png');
  writeFileSync(wholeOut, Buffer.from(wholeShot.result.data, 'base64'));
  const wholeCompressed = spawnSync('python', ['-c',
    'from PIL import Image; import sys; p=sys.argv[1]; im=Image.open(p).convert("RGB"); im.quantize(colors=128,method=Image.Quantize.MEDIANCUT).save(p,optimize=True)', wholeOut],
  { encoding: 'utf8' });
  if (wholeCompressed.status !== 0) throw new Error(wholeCompressed.stderr || 'Không nén được ảnh toàn bàn');
  console.log(JSON.stringify({ file: wholeOut, bytes: readFileSync(wholeOut).length }));
  await send('Emulation.setDeviceMetricsOverride',
    { width: 390, height: 844, deviceScaleFactor: 1, mobile: true }, session);
  await send('Page.navigate', { url: pathToFileURL(resolve('tools/art/board3d-demo.html')).href + '?focus=5' }, session);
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
  const mobileOut = resolve('tools/art/fixtures/u17g-390.png');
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
