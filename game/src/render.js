// Ember Clash — all drawing: stage, procedural fighters, projectiles,
// particles, HUD, banners, and the title / select / victory screens.
// Canvas is 1280x720; everything is drawn in code, no image assets.
import { GROUND_Y, STAGE, VIEW_H, VIEW_W } from './config.js';

// ---- helpers ----
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function text(ctx, str, x, y, size, color, align = 'center', font = '"Arial Black", system-ui, sans-serif') {
  ctx.font = `900 ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 8);
  ctx.strokeStyle = 'rgba(10,6,18,0.85)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

// ---- stage ----
export function drawStage(ctx, t, rngState) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, STAGE.skyTop);
  g.addColorStop(0.45, STAGE.skyMid);
  g.addColorStop(0.75, STAGE.skyLow);
  g.addColorStop(1, '#2a1638');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Low sun.
  ctx.fillStyle = STAGE.sunColor;
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.arc(640, 430, 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.35;
  ctx.beginPath();
  ctx.arc(640, 430, 110, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Mountains.
  ctx.fillStyle = STAGE.mountainFar;
  ctx.beginPath();
  ctx.moveTo(0, 520);
  ctx.lineTo(180, 380); ctx.lineTo(330, 500); ctx.lineTo(520, 360);
  ctx.lineTo(700, 500); ctx.lineTo(880, 390); ctx.lineTo(1060, 510);
  ctx.lineTo(1280, 400); ctx.lineTo(1280, 560); ctx.lineTo(0, 560);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = STAGE.mountainNear;
  ctx.beginPath();
  ctx.moveTo(0, 560);
  ctx.lineTo(240, 460); ctx.lineTo(470, 560); ctx.lineTo(760, 450);
  ctx.lineTo(1010, 560); ctx.lineTo(1280, 470); ctx.lineTo(1280, 620); ctx.lineTo(0, 620);
  ctx.closePath(); ctx.fill();

  // Arena pillars + banners.
  for (const px of [120, 1160]) {
    ctx.fillStyle = STAGE.pillar;
    ctx.fillRect(px - 26, 250, 52, 362);
    ctx.fillStyle = STAGE.pillarTop;
    ctx.fillRect(px - 36, 232, 72, 26);
    ctx.fillRect(px - 36, 596, 72, 16);
    const banner = px < 640 ? STAGE.bannerA : STAGE.bannerB;
    ctx.fillStyle = banner;
    ctx.beginPath();
    ctx.moveTo(px - 20, 258); ctx.lineTo(px + 20, 258); ctx.lineTo(px + 20, 330);
    ctx.lineTo(px, 312); ctx.lineTo(px - 20, 330); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '900 22px "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(px < 640 ? 'EM' : 'CL', px, 292);
  }

  // Crowd silhouettes.
  ctx.fillStyle = '#160d24';
  for (let i = 0; i < 46; i += 1) {
    const cx = 30 + i * 27 + ((i * 37) % 13);
    const bob = Math.sin(t * 0.06 + i * 1.7) * 3;
    const ch = 26 + ((i * 53) % 18);
    ctx.beginPath();
    ctx.arc(cx, 600 - ch + bob, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - 11, 600 - ch + 8 + bob, 22, ch);
  }
  // Crowd glow strip.
  ctx.fillStyle = 'rgba(255,150,60,0.16)';
  ctx.fillRect(0, 596, VIEW_W, 4);

  // Floor.
  ctx.fillStyle = STAGE.floor;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = STAGE.floorLine;
  ctx.fillRect(0, GROUND_Y, VIEW_W, 3);
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let i = 0; i < 12; i += 1) {
    ctx.fillRect(60 + i * 105, GROUND_Y + 34, 52, 3);
  }
  // Center emblem.
  ctx.strokeStyle = 'rgba(255,179,71,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(640, GROUND_Y + 52, 46, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(640, GROUND_Y + 14); ctx.lineTo(640, GROUND_Y + 90);
  ctx.moveTo(602, GROUND_Y + 52); ctx.lineTo(678, GROUND_Y + 52);
  ctx.stroke();

  // Torches.
  drawTorch(ctx, 210, t);
  drawTorch(ctx, 1070, t);
  void rngState;
}

function drawTorch(ctx, x, t) {
  ctx.fillStyle = '#3a2a1a';
  ctx.fillRect(x - 4, GROUND_Y - 150, 8, 150);
  ctx.fillStyle = '#6b4a2a';
  ctx.fillRect(x - 10, GROUND_Y - 158, 20, 12);
  const flick = Math.sin(t * 0.35) * 4 + Math.sin(t * 0.9) * 2;
  const fg = ctx.createRadialGradient(x, GROUND_Y - 178, 2, x, GROUND_Y - 178, 34);
  fg.addColorStop(0, 'rgba(255,220,120,0.9)');
  fg.addColorStop(0.5, 'rgba(255,140,40,0.45)');
  fg.addColorStop(1, 'rgba(255,100,20,0)');
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.arc(x, GROUND_Y - 178, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.moveTo(x - 9, GROUND_Y - 158);
  ctx.quadraticCurveTo(x - 12, GROUND_Y - 186 + flick, x, GROUND_Y - 196 + flick);
  ctx.quadraticCurveTo(x + 12, GROUND_Y - 186 + flick, x + 9, GROUND_Y - 158);
  ctx.closePath();
  ctx.fill();
}

// ---- fighters ----
export function drawFighter(ctx, f, t) {
  const s = f.scale;
  const def = f.def;
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(f.facing, 1);

  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  const shW = f.state === 'ko' ? 74 * s : 46 * s;
  ctx.beginPath();
  ctx.ellipse(0, 4, shW, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  if (f.state === 'ko') {
    drawKo(ctx, f, s);
    ctx.restore();
    return;
  }

  const bob = f.state === 'idle' ? Math.sin(t * 0.08 + f.id * 2) * 2 : 0;
  const hipY = -78 * s + bob;
  const chestY = -116 * s + bob;
  const headY = -134 * s + bob;
  const flash = f.flash > 0;

  // Legs by pose.
  const legColor = def.cloth;
  const skin = flash ? '#ffffff' : def.skin;
  if (f.state === 'crouch' || f.state === 'block' && f.crouching) {
    limb(ctx, -6 * s, hipY + 22 * s, -26 * s, -8 * s, 13 * s, legColor);
    limb(ctx, 6 * s, hipY + 22 * s, 28 * s, -8 * s, 13 * s, legColor);
  } else if (f.state === 'walk') {
    const sw = Math.sin(f.walkPhase) * 16 * s;
    limb(ctx, -4 * s, hipY, -14 * s + sw, 0, 13 * s, legColor);
    limb(ctx, 4 * s, hipY, 14 * s - sw, 0, 13 * s, legColor);
  } else if (f.state === 'jump') {
    limb(ctx, -5 * s, hipY, -20 * s, -26 * s, 13 * s, legColor);
    limb(ctx, 5 * s, hipY, 18 * s, -18 * s, 13 * s, legColor);
  } else if (f.state === 'kick' || f.state === 'sweep') {
    const ext = f.state === 'sweep' ? -46 * s : -78 * s;
    const legY = f.state === 'sweep' ? -30 * s : -58 * s;
    limb(ctx, -4 * s, hipY, -16 * s, 0, 13 * s, legColor);
    limb(ctx, 4 * s, hipY, 108 * s, legY, 14 * s, flash ? '#ffffff' : def.color);
    limb(ctx, 108 * s, legY, 122 * s, legY, 10 * s, skin);
  } else {
    limb(ctx, -5 * s, hipY, -12 * s, 0, 13 * s, legColor);
    limb(ctx, 5 * s, hipY, 14 * s, 0, 13 * s, legColor);
  }

  // Torso.
  const lean = f.state === 'hit' ? -10 * s : f.state === 'block' || f.state === 'blockstun' ? -4 * s : f.state === 'walk' ? 4 * s : 0;
  ctx.fillStyle = flash ? '#ffffff' : def.color;
  ctx.save();
  ctx.translate(lean, 0);
  rr(ctx, -22 * s, chestY - 4 * s, 44 * s, 46 * s, 10 * s);
  ctx.fill();
  // Belt + chest mark.
  ctx.fillStyle = flash ? '#ffffff' : def.accent;
  ctx.fillRect(-22 * s, hipY - 2 * s, 44 * s, 7 * s);
  ctx.fillStyle = flash ? '#dddddd' : def.dark;
  ctx.beginPath();
  ctx.arc(6 * s, chestY + 14 * s, 7 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Head.
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(4 * s, headY, 15 * s, 0, Math.PI * 2);
  ctx.fill();
  // Hair / headband.
  ctx.fillStyle = flash ? '#ffffff' : def.hair;
  ctx.beginPath();
  ctx.arc(2 * s, headY - 4 * s, 14 * s, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = flash ? '#ffffff' : def.accent;
  ctx.fillRect(-11 * s, headY - 9 * s, 30 * s, 5 * s);
  ctx.fillRect(16 * s, headY - 9 * s, 12 * s, 4 * s);
  // Eye.
  ctx.fillStyle = '#14101c';
  ctx.beginPath();
  ctx.arc(12 * s, headY - 1 * s, 2.2 * s, 0, Math.PI * 2);
  ctx.fill();

  // Arms by pose.
  const shoulderY = chestY + 6 * s;
  const armColor = flash ? '#ffffff' : def.color;
  if (f.state === 'punch') {
    const ext = f.attack ? Math.min(1, f.attack.frame / 5) * 62 * s : 62 * s;
    limb(ctx, 0, shoulderY, 22 * s + ext, shoulderY + 2 * s, 12 * s, armColor);
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(26 * s + ext, shoulderY + 2 * s, 8 * s, 0, Math.PI * 2);
    ctx.fill();
    limb(ctx, -2 * s, shoulderY + 4 * s, -16 * s, shoulderY + 26 * s, 11 * s, armColor);
  } else if (f.state === 'special') {
    const glow = f.attack && f.attack.frame < 14 ? 0.6 + 0.4 * Math.sin(t * 0.5) : 0.4;
    ctx.globalAlpha = glow;
    ctx.fillStyle = def.special.color;
    ctx.beginPath();
    ctx.arc(34 * s, shoulderY + 2 * s, 16 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    limb(ctx, 0, shoulderY, 30 * s, shoulderY + 2 * s, 12 * s, armColor);
    limb(ctx, -2 * s, shoulderY, 28 * s, shoulderY + 14 * s, 12 * s, armColor);
  } else if (f.state === 'block' || f.state === 'blockstun') {
    limb(ctx, 0, shoulderY, 22 * s, shoulderY - 6 * s, 12 * s, armColor);
    limb(ctx, -2 * s, shoulderY + 4 * s, 18 * s, shoulderY + 12 * s, 11 * s, armColor);
  } else if (f.state === 'hit') {
    limb(ctx, 0, shoulderY, -18 * s, shoulderY - 16 * s, 11 * s, armColor);
    limb(ctx, -2 * s, shoulderY + 4 * s, -14 * s, shoulderY + 22 * s, 11 * s, armColor);
  } else if (f.state === 'win') {
    limb(ctx, 0, shoulderY, 10 * s, shoulderY - 42 * s, 12 * s, armColor);
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(11 * s, shoulderY - 48 * s, 8 * s, 0, Math.PI * 2);
    ctx.fill();
    limb(ctx, -2 * s, shoulderY + 4 * s, -16 * s, shoulderY + 24 * s, 11 * s, armColor);
  } else {
    const swing = f.state === 'walk' ? Math.sin(f.walkPhase) * 8 * s : Math.sin(t * 0.08) * 2;
    limb(ctx, 0, shoulderY, 20 * s, shoulderY + 26 * s + swing, 11 * s, armColor);
    limb(ctx, -2 * s, shoulderY + 2 * s, -18 * s, shoulderY + 26 * s - swing, 11 * s, armColor);
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(20 * s, shoulderY + 28 * s + swing, 7 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-18 * s, shoulderY + 28 * s - swing, 7 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawKo(ctx, f, s) {
  const def = f.def;
  // Lying flat, head toward the side they were hit from.
  ctx.fillStyle = def.color;
  rr(ctx, -58 * s, -16 * s, 116 * s, 26 * s, 12 * s);
  ctx.fill();
  ctx.fillStyle = def.skin;
  ctx.beginPath();
  ctx.arc(-66 * s, -6 * s, 14 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = def.hair;
  ctx.beginPath();
  ctx.arc(-68 * s, -10 * s, 12 * s, Math.PI, Math.PI * 2);
  ctx.fill();
  // X eyes.
  ctx.strokeStyle = '#14101c';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-72 * s, -10 * s); ctx.lineTo(-64 * s, -2 * s);
  ctx.moveTo(-64 * s, -10 * s); ctx.lineTo(-72 * s, -2 * s);
  ctx.stroke();
  limb(ctx, 40 * s, -8 * s, 62 * s, 2 * s, 11 * s, def.cloth);
  limb(ctx, 36 * s, 2 * s, 58 * s, 8 * s, 11 * s, def.cloth);
  ctx.fillStyle = def.accent;
  ctx.fillRect(-58 * s, -18 * s, 116 * s, 4 * s);
}

// ---- projectiles ----
export function drawProjectile(ctx, p) {
  for (let i = 0; i < p.trail.length; i += 1) {
    const tr = p.trail[i];
    ctx.globalAlpha = (i / p.trail.length) * 0.4;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(tr.x, tr.y, p.size * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.size);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.35, p.color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
  ctx.fill();
}

// ---- HUD ----
export function drawHud(ctx, match, ghostHp) {
  const { p1, p2 } = match;
  drawHealthBar(ctx, 40, 26, 520, 30, p1, ghostHp.p1, false);
  drawHealthBar(ctx, 720, 26, 520, 30, p2, ghostHp.p2, true);
  // Portraits + names.
  drawPortrait(ctx, 52, 62, p1.def, false);
  drawPortrait(ctx, 1228, 62, p2.def, true);
  text(ctx, `${p1.def.name} — ${p1.def.title}`, 96, 44, 17, '#ffffff', 'left');
  text(ctx, `${p2.def.name} — ${p2.def.title}`, 1184, 44, 17, '#ffffff', 'right');
  // Round pips.
  for (let i = 0; i < 2; i += 1) {
    ctx.fillStyle = i < p1.wins ? '#ffd76a' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(60 + i * 26, 92, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i < p2.wins ? '#ffd76a' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(1220 - i * 26, 92, 8, 0, Math.PI * 2); ctx.fill();
  }
  // Timer.
  ctx.fillStyle = 'rgba(10,6,18,0.8)';
  ctx.beginPath(); ctx.arc(640, 52, 34, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(640, 52, 34, 0, Math.PI * 2); ctx.stroke();
  text(ctx, String(Math.max(0, match.timer)), 640, 54, 30, match.timer <= 10 ? '#ff5a5a' : '#ffffff');
  // Super meters.
  drawMeter(ctx, 40, 668, 300, p1, false);
  drawMeter(ctx, 940, 668, 300, p2, true);
  // Combo callout.
  if (p1.combo >= 2) text(ctx, `${p1.combo} HITS`, 200, 130, 26, '#ffb347');
  if (p2.combo >= 2) text(ctx, `${p2.combo} HITS`, 1080, 130, 26, '#ffb347');
}

function drawHealthBar(ctx, x, y, w, h, f, ghost, flip) {
  ctx.fillStyle = 'rgba(10,6,18,0.75)';
  rr(ctx, x - 4, y - 4, w + 8, h + 8, 6);
  ctx.fill();
  const frac = Math.max(0, f.hp / f.maxHp);
  const gfrac = Math.max(0, ghost / f.maxHp);
  const drawFrac = (fr, color) => {
    ctx.fillStyle = color;
    const bw = w * fr;
    if (flip) ctx.fillRect(x + w - bw, y, bw, h);
    else ctx.fillRect(x, y, bw, h);
  };
  drawFrac(gfrac, '#ffb347');
  const col = frac > 0.5 ? '#7ee081' : frac > 0.25 ? '#ffc94d' : '#ff5a5a';
  drawFrac(frac, col);
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

function drawMeter(ctx, x, y, w, f, flip) {
  const label = 'SUPER';
  ctx.fillStyle = 'rgba(10,6,18,0.7)';
  rr(ctx, x - 4, y - 4, w + 8, 22, 6);
  ctx.fill();
  const frac = f.meter / 100;
  const col = frac >= f.def.special.cost / 100 ? f.def.special.color : '#7a6a8a';
  ctx.fillStyle = col;
  const bw = w * frac;
  if (flip) ctx.fillRect(x + w - bw, y, bw, 14);
  else ctx.fillRect(x, y, bw, 14);
  // Cost tick.
  const tickX = flip ? x + w - (w * f.def.special.cost) / 100 : x + (w * f.def.special.cost) / 100;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(tickX - 1, y - 2, 2, 18);
  text(ctx, `${label} · ${f.def.special.name} (${f.def.special.cost})`, flip ? x + w : x, y + 30, 13, '#ffffff', flip ? 'right' : 'left');
}

function drawPortrait(ctx, cx, cy, def, flip) {
  ctx.fillStyle = def.dark;
  ctx.beginPath(); ctx.arc(cx, cy, 24, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = def.color;
  ctx.beginPath(); ctx.arc(cx, cy - 4, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = def.skin;
  ctx.beginPath(); ctx.arc(cx, cy - 6, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = def.hair;
  ctx.beginPath(); ctx.arc(cx, cy - 9, 9, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = def.accent;
  ctx.fillRect(cx - 10, cy - 12, 20, 3);
  ctx.strokeStyle = def.accent;
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(cx, cy, 24, 0, Math.PI * 2); ctx.stroke();
  void flip;
}

// ---- banners ----
export function drawBanner(ctx, match) {
  if (match.bannerTime <= 0 || !match.banner) return;
  const pop = match.bannerTime > 95 ? (110 - match.bannerTime) / 15 : 1;
  const size = Math.round(84 * Math.min(1, 0.6 + pop * 0.4));
  const alpha = Math.min(1, match.bannerTime / 25);
  ctx.save();
  ctx.globalAlpha = alpha;
  text(ctx, match.banner, 640, 300, size, match.banner === 'K.O.!' ? '#ff3d2e' : '#ffd76a');
  ctx.restore();
}

// ---- screens ----
export function titleMenuRects() {
  return [
    { key: 'cpu', label: '1P vs CPU', x: 340, y: 470, w: 180, h: 52 },
    { key: 'versus', label: '2 PLAYERS', x: 550, y: 470, w: 180, h: 52 },
    { key: 'demo', label: 'CPU vs CPU', x: 760, y: 470, w: 180, h: 52 },
  ];
}

export function drawTitle(ctx, t, hoverKey) {
  text(ctx, 'EMBER', 640, 170, 110, '#ff5a2a');
  text(ctx, 'CLASH', 640, 268, 110, '#ffb347');
  text(ctx, 'TWIN-FLAME ARENA DUEL', 640, 348, 26, '#ffffff');
  text(ctx, 'Two fighters. One arena. First to two rounds takes the flame.', 640, 392, 18, '#e8d8ff');
  for (const r of titleMenuRects()) {
    const hovered = hoverKey === r.key;
    ctx.fillStyle = hovered ? '#ffb347' : 'rgba(10,6,18,0.8)';
    rr(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = hovered ? '#ffffff' : '#ffb347';
    ctx.lineWidth = 2;
    rr(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.stroke();
    text(ctx, r.label, r.x + r.w / 2, r.y + r.h / 2 + 1, 20, hovered ? '#1b1035' : '#ffffff');
  }
  text(ctx, 'P1: A/D move · W jump · S block · F punch · G kick · H special', 640, 560, 16, '#cfc4e0');
  text(ctx, 'P2: Arrows move · Down block · K punch · L kick · ; special — M mute · Enter to start', 640, 588, 16, '#cfc4e0');
  const pulse = 0.6 + 0.4 * Math.sin(t * 0.12);
  ctx.globalAlpha = pulse;
  text(ctx, 'PRESS 1, 2 OR 3 — OR CLICK A MODE', 640, 640, 18, '#ffd76a');
  ctx.globalAlpha = 1;
}

export function selectCardRects() {
  const w = 260, h = 300, gap = 24;
  const total = 4 * w + 3 * gap;
  const x0 = (VIEW_W - total) / 2;
  return [0, 1, 2, 3].map((i) => ({ index: i, x: x0 + i * (w + gap), y: 190, w, h }));
}

export function drawSelect(ctx, defs, sel1, sel2, hoverIndex, mode) {
  text(ctx, 'CHOOSE YOUR FIGHTER', 640, 90, 44, '#ffd76a');
  text(ctx, mode === 'cpu' ? 'P1 picks — CPU takes the other corner' : 'P1 picks with A/D + F · P2 picks with ←/→ + K', 640, 140, 17, '#e8d8ff');
  for (const r of selectCardRects()) {
    const def = defs[r.index];
    const hovered = hoverIndex === r.index;
    const is1 = sel1 === r.index;
    const is2 = sel2 === r.index;
    ctx.fillStyle = hovered ? 'rgba(255,179,71,0.22)' : 'rgba(10,6,18,0.75)';
    rr(ctx, r.x, r.y, r.w, r.h, 14);
    ctx.fill();
    ctx.strokeStyle = is1 ? '#ff5a2a' : is2 ? '#37c8e8' : hovered ? '#ffb347' : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = is1 || is2 ? 4 : 2;
    rr(ctx, r.x, r.y, r.w, r.h, 14);
    ctx.stroke();
    // Bust.
    ctx.fillStyle = def.color;
    ctx.beginPath(); ctx.arc(r.x + r.w / 2, r.y + 92, 52, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = def.skin;
    ctx.beginPath(); ctx.arc(r.x + r.w / 2, r.y + 84, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = def.hair;
    ctx.beginPath(); ctx.arc(r.x + r.w / 2, r.y + 74, 31, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = def.accent;
    ctx.fillRect(r.x + r.w / 2 - 34, r.y + 52, 68, 8);
    ctx.fillStyle = '#14101c';
    ctx.beginPath(); ctx.arc(r.x + r.w / 2 + 12, r.y + 86, 4, 0, Math.PI * 2); ctx.fill();
    text(ctx, def.name, r.x + r.w / 2, r.y + 178, 34, '#ffffff');
    text(ctx, def.title, r.x + r.w / 2, r.y + 212, 18, def.accent);
    text(ctx, def.special.name, r.x + r.w / 2, r.y + 244, 16, '#e8d8ff');
    text(ctx, `HP ${def.hp} · SPD ${Math.round(def.speedMul * 10)}`, r.x + r.w / 2, r.y + 268, 14, '#cfc4e0');
    if (is1) text(ctx, 'P1 ✓', r.x + r.w / 2, r.y + 34, 20, '#ff5a2a');
    if (is2) text(ctx, 'P2 ✓', r.x + r.w / 2, r.y + 34, 20, '#37c8e8');
  }
  text(ctx, 'P1: A/D choose · F confirm — P2: ←/→ choose · K confirm', 640, 540, 16, '#cfc4e0');
  text(ctx, 'Esc — back to title', 640, 570, 16, '#cfc4e0');
}

export function drawVictory(ctx, match, t) {
  const w = match.winner;
  ctx.fillStyle = 'rgba(10,6,18,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, `${w.def.name} WINS!`, 640, 150, 76, '#ffd76a');
  text(ctx, `${w.def.title} takes the Ember Arena`, 640, 215, 22, '#ffffff');
  const loser = w === match.p1 ? match.p2 : match.p1;
  text(ctx, `Rounds  ${match.p1.wins} — ${match.p2.wins}`, 640, 262, 26, '#e8d8ff');
  text(ctx, `Damage dealt: ${w.def.name} ${w.damageDealt}  ·  ${loser.def.name} ${loser.damageDealt}`, 640, 320, 18, '#cfc4e0');
  text(ctx, `Best combo: ${w.def.name} ${w.maxCombo} hits  ·  ${loser.def.name} ${loser.maxCombo} hits`, 640, 350, 18, '#cfc4e0');
  const pulse = 0.6 + 0.4 * Math.sin(t * 0.12);
  ctx.globalAlpha = pulse;
  text(ctx, 'R — REMATCH    ·    ESC — TITLE', 640, 430, 20, '#ffffff');
  ctx.globalAlpha = 1;
}
