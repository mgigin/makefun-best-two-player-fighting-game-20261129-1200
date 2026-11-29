// Ember Clash — screenshot tool over the Chrome DevTools Protocol:
// start headless Chrome, open a URL, collect console errors, wait for
// window.__gameReady, then save a 1280x720 JPEG.
// Usage: node tools/shoot.mjs <url> <out.jpg> [waitMs]
import { spawn } from 'node:child_process';
import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const url = process.argv[2] ?? 'http://127.0.0.1:8080/';
const out = process.argv[3] ?? '/tmp/ember-clash.jpg';
const extraWait = Number(process.argv[4] ?? 600);
const port = 9334;

function findChrome() {
  if (process.env.CHROME_BIN) return process.env.CHROME_BIN;
  const candidates = [
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ];
  const playwright = join(process.env.HOME ?? '', '.cache', 'ms-playwright');
  if (existsSync(playwright)) {
    for (const entry of readdirSync(playwright).sort().reverse()) {
      if (!entry.startsWith('chromium-')) continue;
      for (const dir of ['chrome-linux64', 'chrome-linux']) {
        candidates.push(join(playwright, entry, dir, 'chrome'));
      }
    }
  }
  candidates.push('/opt/meta-chromium/chrome');
  const found = candidates.find((path) => existsSync(path));
  if (!found) throw new Error('No Chrome found: set CHROME_BIN to a Chrome or Chromium binary');
  return found;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const chrome = spawn(findChrome(), [
  '--headless=new',
  `--remote-debugging-port=${port}`,
  '--user-data-dir=/tmp/ember-clash-chrome-profile',
  '--window-size=1280,720',
  '--hide-scrollbars',
  '--force-device-scale-factor=1',
  '--use-angle=swiftshader',
  '--enable-unsafe-swiftshader',
  '--disable-background-timer-throttling',
  '--disable-renderer-backgrounding',
  '--disable-backgrounding-occluded-windows',
  '--disable-features=CalculateNativeWinOcclusion',
  '--no-sandbox',
  '--disable-dev-shm-usage',
  '--no-first-run',
  '--no-default-browser-check',
  'about:blank',
], { stdio: 'ignore' });

const errors = [];
let exitCode = 0;

async function debuggerSocket() {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (response.ok) return (await response.json()).webSocketDebuggerUrl;
    } catch {
      // Chrome has not opened the port yet.
    }
    await sleep(150);
  }
  throw new Error('Chrome did not open its debugging port');
}

try {
  const browserWs = await debuggerSocket();
  const target = await (
    await fetch(`http://127.0.0.1:${port}/json/new?url=${encodeURIComponent('about:blank')}`, { method: 'PUT' })
  ).json();
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });

  let sequence = 0;
  const pending = new Map();
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++sequence;
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
  socket.addEventListener('message', (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    }
    if (msg.method === 'Runtime.exceptionThrown') {
      errors.push(`exception: ${msg.params.exceptionDetails?.text ?? ''} ${msg.params.exceptionDetails?.exception?.description ?? ''}`);
    }
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      errors.push(`console.error: ${msg.params.args.map((a) => a.value ?? a.description ?? '').join(' ')}`);
    }
    if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') {
      errors.push(`log: ${msg.params.entry.text} ${msg.params.entry.url ?? ''}`);
    }
  });

  await send('Runtime.enable');
  await send('Log.enable');
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url });
  // Wait for the game to signal readiness.
  let ready = false;
  for (let i = 0; i < 60; i += 1) {
    await sleep(250);
    try {
      const r = await send('Runtime.evaluate', { expression: 'window.__gameReady === true', returnByValue: true });
      if (r?.result?.value === true) { ready = true; break; }
    } catch { /* keep waiting */ }
  }
  if (!ready) {
    const state = await send('Runtime.evaluate', { expression: '({ready: window.__gameReady, game: !!window.__game})', returnByValue: true }).catch(() => null);
    throw new Error(`game never became ready: ${JSON.stringify(state?.result?.value)}`);
  }
  await sleep(extraWait);
  const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 85 });
  writeFileSync(out, Buffer.from(shot.data, 'base64'));
  console.log(JSON.stringify({ out, ready: true, errors }));
  if (errors.length > 0) exitCode = 2;
} catch (err) {
  errors.push(String(err?.message ?? err));
  console.log(JSON.stringify({ out, ready: false, errors }));
  exitCode = 1;
} finally {
  chrome.kill('SIGKILL');
}
process.exit(exitCode);
