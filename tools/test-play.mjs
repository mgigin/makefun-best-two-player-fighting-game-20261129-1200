// Ember Clash — headless play test: drive the real game with CDP key events
// (title -> 2P select -> confirm both -> fight with real punches/kicks),
// then report match state. Also runs a CPU demo to confirm rounds end.
// Usage: node tools/test-play.mjs [baseUrl]
import { spawn } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const base = process.argv[2] ?? 'http://127.0.0.1:8099/';
const port = 9335;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function findChrome() {
  const candidates = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'];
  const pw = join(process.env.HOME ?? '', '.cache', 'ms-playwright');
  if (existsSync(pw)) {
    for (const e of readdirSync(pw).sort().reverse()) {
      if (e.startsWith('chromium-')) for (const d of ['chrome-linux64', 'chrome-linux']) candidates.push(join(pw, e, d, 'chrome'));
    }
  }
  candidates.push('/opt/meta-chromium/chrome');
  return candidates.find((p) => existsSync(p));
}

const chrome = spawn(findChrome(), [
  '--headless=new', `--remote-debugging-port=${port}`, '--user-data-dir=/tmp/ember-clash-test-profile',
  '--window-size=1280,720', '--hide-scrollbars', '--force-device-scale-factor=1',
  '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox', '--disable-dev-shm-usage',
  '--no-first-run', '--no-default-browser-check', 'about:blank',
], { stdio: 'ignore' });

const errors = [];
let code = 0;
async function wsUrl() {
  for (let i = 0; i < 80; i += 1) {
    try { const r = await fetch(`http://127.0.0.1:${port}/json/version`); if (r.ok) return (await r.json()).webSocketDebuggerUrl; } catch {}
    await sleep(150);
  }
  throw new Error('no chrome');
}
try {
  await wsUrl(); // wait for Chrome's debugging port
  const target = await (await fetch(`http://127.0.0.1:${port}/json/new?url=${encodeURIComponent('about:blank')}`, { method: 'PUT' })).json();
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { socket.addEventListener('open', res, { once: true }); socket.addEventListener('error', rej, { once: true }); });
  let seq = 0;
  const pending = new Map();
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++seq; pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
  socket.addEventListener('message', (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { const { resolve, reject } = pending.get(m.id); pending.delete(m.id); m.error ? reject(new Error(m.error.message)) : resolve(m.result); }
    if (m.method === 'Runtime.exceptionThrown') errors.push(`exception: ${m.params.exceptionDetails?.exception?.description ?? m.params.exceptionDetails?.text ?? ''}`);
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(`console.error: ${m.params.args.map((a) => a.value ?? a.description ?? '').join(' ')}`);
  });
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  const evalJs = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    return r?.result?.value;
  };
  const key = async (type, codeName, keyName) => send('Input.dispatchKeyEvent', { type, code: codeName, key: keyName, windowsVirtualKeyCode: 0 });
  const tap = async (codeName, keyName) => { await key('keyDown', codeName, keyName); await sleep(60); await key('keyUp', codeName, keyName); };

  // --- Test 1: real 2P flow ---
  await send('Page.navigate', { url: base });
  await sleep(1500);
  console.log('screen at load:', await evalJs('window.__game.screen'));
  await tap('Digit2', '2'); // 2 players
  await sleep(400);
  console.log('screen after 2:', await evalJs('window.__game.screen'));
  await tap('KeyD', 'd'); // P1 moves cursor
  await sleep(200);
  await tap('KeyF', 'f'); // P1 confirm
  await sleep(200);
  await tap('ArrowRight', 'ArrowRight'); // P2 moves cursor
  await sleep(200);
  await tap('KeyK', 'k'); // P2 confirm
  await sleep(2500); // intro runs
  console.log('screen after confirms:', await evalJs('window.__game.screen'));
  console.log('phase:', await evalJs('window.__game.match && window.__game.match.phase'));
  // Fight: walk P1 toward P2 and punch repeatedly.
  await key('keyDown', 'KeyD', 'd');
  await sleep(900);
  await key('keyUp', 'KeyD', 'd');
  for (let i = 0; i < 12; i += 1) {
    await tap('KeyF', 'f');
    await sleep(320);
    if (i % 3 === 2) { await tap('KeyG', 'g'); await sleep(320); }
  }
  await sleep(500);
  const state1 = await evalJs('(() => { const m = window.__game.match; return { phase: m.phase, round: m.round, timer: m.timer, p1hp: m.p1.hp, p2hp: m.p2.hp, p1state: m.p1.state, p2state: m.p2.state, hits: m.stats.hits }; })()');
  console.log('after fight input:', JSON.stringify(state1));

  // --- Test 2: CPU vs CPU demo reaches a round end ---
  await send('Page.navigate', { url: base });
  await sleep(1200);
  await tap('Digit3', '3'); // CPU vs CPU demo
  await sleep(500);
  // Both CPUs auto-pick; poll until the round ends or 100s pass.
  let demo = null;
  for (let i = 0; i < 20; i += 1) {
    await sleep(5000);
    demo = await evalJs('(() => { const m = window.__game.match; if (!m) return null; return { screen: window.__game.screen, phase: m.phase, round: m.round, timer: m.timer, p1hp: m.p1.hp, p2hp: m.p2.hp, p1wins: m.p1.wins, p2wins: m.p2.wins }; })()');
    console.log(`demo t+${(i + 1) * 5}s:`, JSON.stringify(demo));
    if (demo && (demo.round > 1 || demo.phase === 'matchEnd' || demo.screen === 'victory')) break;
  }
  console.log('demo final:', JSON.stringify(demo));

  console.log('errors:', JSON.stringify(errors));
  if (errors.length) code = 2;
} catch (err) {
  console.log('TEST FAILED:', err?.message ?? err);
  code = 1;
} finally {
  chrome.kill('SIGKILL');
}
process.exit(code);
