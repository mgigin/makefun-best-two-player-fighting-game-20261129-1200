// Ember Clash — screens, game loop, menus, and screenshot staging.
// Title -> select -> fight (best of 3, 60s rounds) -> victory.
// ?shot=title|clash|special|victory stages a frozen scene for screenshots.
import { FIGHTERS, ROUND_TIME } from './config.js';
import { SoundBank } from './audio.js';
import { readP1, readP2, initInput, endFrameInput, wasPressed, mouseState } from './input.js';
import { Match } from './world.js';
import { Fighter } from './fighters.js';
import { hashSeed } from './random.js';
import {
  drawStage, drawFighter, drawProjectile, drawHud, drawBanner,
  drawTitle, drawSelect, drawVictory, titleMenuRects, selectCardRects,
} from './render.js';
import { stageShot, SHOT_FIGHTERS } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = hashSeed(params.get('seed') ?? 'ember-clash-1');

const sfx = new SoundBank();
let screen = 'title'; // title | select | fight | victory
let mode = 'versus';
let match = null;
let sel1 = 0;
let sel2 = 1;
let sel1Locked = false;
let sel2Locked = false;
let paused = false;
let hoverKey = null;
let hoverCard = -1;
let ghostHp = { p1: 100, p2: 100 };
let frame = 0;
let last = 0;
let acc = 0;
let readyFlag = false;

initInput(canvas);
window.addEventListener('keydown', () => sfx.unlock(), { once: true });
window.addEventListener('mousedown', () => sfx.unlock(), { once: true });
window.addEventListener('keydown', (event) => {
  if (event.code === 'KeyM') sfx.toggleMute();
});

function newMatch(p1def, p2def, m) {
  match = new Match(p1def, p2def, { mode: m, seed });
  match.sfx = (name) => sfx.play(name);
  match.announce = () => {};
  match.startMatch();
  ghostHp = { p1: p1def.hp, p2: p2def.hp };
  screen = 'fight';
}

function startSelect(m) {
  mode = m;
  screen = 'select';
  sel1 = 0;
  sel2 = 1;
  sel1Locked = false;
  sel2Locked = false;
  if (m === 'demo') {
    sel1 = 0; sel2 = 2;
    sel1Locked = true; sel2Locked = true;
  }
}

function confirmSelect() {
  const p1def = FIGHTERS[sel1];
  let p2def = FIGHTERS[sel2];
  if (mode === 'cpu' || mode === 'demo') {
    // CPU takes a different fighter at random.
    const others = FIGHTERS.filter((_, i) => i !== sel1);
    p2def = others[Math.floor(Math.random() * others.length)];
  }
  if (sel1 === sel2 && (mode === 'cpu' || mode === 'demo')) {
    p2def = FIGHTERS[(sel1 + 1) % FIGHTERS.length];
  }
  sfx.play('select');
  newMatch(p1def, p2def, mode);
}

function pointInRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function updateTitle() {
  const m = mouseState();
  hoverKey = null;
  for (const r of titleMenuRects()) {
    if (pointInRect(m.x, m.y, r)) hoverKey = r.key;
  }
  if (m.clicked && hoverKey) { sfx.unlock(); startSelect(hoverKey); return; }
  if (wasPressed('Digit1') || wasPressed('Numpad1')) startSelect('cpu');
  else if (wasPressed('Digit2') || wasPressed('Numpad2')) startSelect('versus');
  else if (wasPressed('Digit3') || wasPressed('Numpad3')) startSelect('demo');
  else if (wasPressed('Enter')) startSelect('versus');
}

function updateSelect() {
  const m = mouseState();
  hoverCard = -1;
  for (const r of selectCardRects()) {
    if (pointInRect(m.x, m.y, r)) hoverCard = r.index;
  }
  if (m.clicked && hoverCard >= 0) {
    if (!sel1Locked) { sel1 = hoverCard; sel1Locked = true; sfx.play('select'); }
    else if (!sel2Locked && mode === 'versus') { sel2 = hoverCard; sel2Locked = true; sfx.play('select'); }
  }
  if (wasPressed('Escape')) { screen = 'title'; return; }
  if (!sel1Locked) {
    if (wasPressed('KeyA')) { sel1 = (sel1 + FIGHTERS.length - 1) % FIGHTERS.length; sfx.play('select'); }
    if (wasPressed('KeyD')) { sel1 = (sel1 + 1) % FIGHTERS.length; sfx.play('select'); }
    if (wasPressed('KeyF') || wasPressed('Enter')) { sel1Locked = true; sfx.play('select'); }
  } else if (!sel2Locked && mode === 'versus') {
    if (wasPressed('ArrowLeft')) { sel2 = (sel2 + FIGHTERS.length - 1) % FIGHTERS.length; sfx.play('select'); }
    if (wasPressed('ArrowRight')) { sel2 = (sel2 + 1) % FIGHTERS.length; sfx.play('select'); }
    if (wasPressed('KeyK') || wasPressed('Enter')) { sel2Locked = true; sfx.play('select'); }
  }
  if (mode === 'cpu' && sel1Locked) {
    sel2 = (sel1 + 1 + Math.floor(Math.random() * (FIGHTERS.length - 1))) % FIGHTERS.length;
    sel2Locked = true;
  }
  if (sel1Locked && sel2Locked) confirmSelect();
}

function updateFight() {
  if (wasPressed('KeyP')) { paused = !paused; return; }
  if (wasPressed('Escape')) { screen = 'title'; paused = false; return; }
  if (paused) return;
  if (match.phase === 'matchEnd') { screen = 'victory'; return; }
  const i1 = mode === 'demo' ? { left: false, right: false, jump: false, down: false, punch: false, kick: false, special: false } : readP1();
  const i2 = mode === 'cpu' || mode === 'demo'
    ? { left: false, right: false, jump: false, down: false, punch: false, kick: false, special: false }
    : readP2();
  match.update(i1, i2);
  // Ghost health bars ease toward the real value.
  ghostHp.p1 += (match.p1.hp - ghostHp.p1) * 0.04;
  ghostHp.p2 += (match.p2.hp - ghostHp.p2) * 0.04;
  if (Math.abs(ghostHp.p1 - match.p1.hp) < 0.6) ghostHp.p1 = match.p1.hp;
  if (Math.abs(ghostHp.p2 - match.p2.hp) < 0.6) ghostHp.p2 = match.p2.hp;
}

function updateVictory() {
  if (wasPressed('KeyR')) {
    newMatch(match.p1.def, match.p2.def, mode);
    return;
  }
  if (wasPressed('Escape') || wasPressed('Enter')) { screen = 'title'; }
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  if (match && match.shake > 0.4) {
    ctx.translate((Math.random() - 0.5) * match.shake, (Math.random() - 0.5) * match.shake);
  }
  drawStage(ctx, frame);

  if (screen === 'title') {
    // Two fighters idle on the stage behind the logo.
    drawFighter(ctx, titleFighterA, frame);
    drawFighter(ctx, titleFighterB, frame);
    drawTitle(ctx, frame, hoverKey);
  } else if (screen === 'select') {
    drawSelect(ctx, FIGHTERS, sel1Locked ? sel1 : sel1, sel2Locked ? sel2 : sel2, hoverCard, mode);
  } else if (match) {
    for (const p of match.projectiles) drawProjectile(ctx, p);
    drawFighter(ctx, match.p1, frame);
    drawFighter(ctx, match.p2, frame);
    match.particles.draw(ctx);
    drawHud(ctx, match, ghostHp);
    drawBanner(ctx, match);
    if (paused) {
      ctx.fillStyle = 'rgba(10,6,18,0.6)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.font = '900 56px "Arial Black", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('PAUSED', 640, 340);
      ctx.font = '700 18px system-ui, sans-serif';
      ctx.fillText('P — resume · Esc — title', 640, 390);
    }
    if (screen === 'victory') drawVictory(ctx, match, frame);
  }
  ctx.restore();
}

// Title-screen posers (not a real match — just two idle fighters).
const titleFighterA = new Fighter(FIGHTERS[0], 470, 1, 1);
const titleFighterB = new Fighter(FIGHTERS[2], 810, -1, 2);
titleFighterA.state = 'idle';
titleFighterB.state = 'idle';

function step(timestamp) {
  requestAnimationFrame(step);
  if (!last) last = timestamp;
  let dt = timestamp - last;
  last = timestamp;
  if (dt > 250) dt = 250;
  acc += dt;
  const frameMs = 1000 / 60;
  let steps = 0;
  while (acc >= frameMs && steps < 4) {
    acc -= frameMs;
    steps += 1;
    frame += 1;
    if (screen === 'title') updateTitle();
    else if (screen === 'select') updateSelect();
    else if (screen === 'fight') updateFight();
    else if (screen === 'victory') updateVictory();
    endFrameInput();
  }
  draw();
  if (!readyFlag) {
    readyFlag = true;
    window.__gameReady = true;
  }
}

// ---- screenshot staging ----
if (shotName) {
  const p1def = SHOT_FIGHTERS[0];
  const p2def = SHOT_FIGHTERS[1];
  match = new Match(p1def, p2def, { mode: 'demo', seed });
  match.sfx = () => {};
  match.announce = () => {};
  // Deterministic fighters for the shot: no CPU brains deciding.
  match.p1.ai = null;
  match.p2.ai = null;
  if (shotName === 'title') {
    screen = 'title';
    stageShot(match, 'title');
    titleFighterA.def = p1def;
    titleFighterB.def = p2def;
  } else if (shotName === 'victory') {
    screen = 'victory';
    stageShot(match, 'victory');
    ghostHp = { p1: match.p1.hp, p2: match.p2.hp };
  } else {
    screen = 'fight';
    stageShot(match, shotName);
    ghostHp = { p1: match.p1.hp, p2: match.p2.hp };
    // Ghost bars show the staged damage immediately.
    ghostHp.p1 = match.p1.hp;
    ghostHp.p2 = match.p2.hp;
  }
  // Freeze the staged frame; render it once and signal readiness.
  match.frozen = true;
  draw();
  window.__gameReady = true;
  window.__game = { match, screen, shot: shotName };
} else {
  window.__game = { get match() { return match; }, get screen() { return screen; } };
  requestAnimationFrame(step);
}

// Keep the timer honest for the HUD even before a match starts.
void ROUND_TIME;
