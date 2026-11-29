// Ember Clash — staged scenes for screenshots (shots.json).
// Each shot runs the real game for a fixed number of frames, then freezes
// it, so the capture is a genuine render of the game's own code.
import { FIGHTERS } from './config.js';

const IDLE = { left: false, right: false, jump: false, down: false, punch: false, kick: false, special: false };

function runFrames(match, n, i1 = IDLE, i2 = IDLE) {
  for (let k = 0; k < n; k += 1) match.update(i1, i2);
}

// Pose both fighters and run the loop until the moment we want to freeze.
export function stageShot(match, name) {
  if (name === 'title') {
    // Title screen is drawn by main.js; the fighters idle on the stage behind it.
    match.startMatch();
    match.phase = 'fight';
    match.p1.setState('idle');
    match.p2.setState('idle');
    match.p1.x = 470; match.p2.x = 810;
    runFrames(match, 20);
    match.frozen = true;
    return;
  }
  if (name === 'clash') {
    match.startMatch();
    match.phase = 'fight';
    match.p1.setState('idle');
    match.p2.setState('idle');
    match.timer = 42;
    match.p1.hp = 78; match.p2.hp = 55;
    match.p1.meter = 65; match.p2.meter = 40;
    match.p1.x = 560; match.p2.x = 700;
    match.p1.facing = 1; match.p2.facing = -1;
    // P1 throws a punch; P2 takes it on the chin.
    match.p1.startAttack('punch', match);
    runFrames(match, 7);
    match.p2.hp = 55; // keep the staged bar (the hit already landed)
    match.particles.spawnBurst(660, 500, '#ffd76a', 16, 7);
    match.banner = '';
    match.bannerTime = 0;
    match.frozen = true;
    return;
  }
  if (name === 'special') {
    match.startMatch();
    match.phase = 'fight';
    match.p1.setState('idle');
    match.p2.setState('idle');
    match.timer = 35;
    match.p1.hp = 64; match.p2.hp = 71;
    match.p1.meter = 20; match.p2.meter = 90;
    match.p1.x = 400; match.p2.x = 880;
    match.p1.facing = 1; match.p2.facing = -1;
    match.p1.startAttack('special', match);
    // Hold P2 in crouch-guard while the fireball flies.
    runFrames(match, 15, IDLE, { ...IDLE, down: true });
    // Nudge the projectile mid-screen for the shot.
    const proj = match.projectiles[0];
    if (proj) { proj.x = 640; proj.y = 517; }
    match.particles.spawnEmber(640, 500, '#ff7a1a');
    match.particles.spawnEmber(600, 470, '#ff7a1a');
    match.banner = '';
    match.bannerTime = 0;
    match.frozen = true;
    return;
  }
  if (name === 'victory') {
    match.startMatch();
    match.phase = 'fight';
    match.p1.setState('idle');
    match.p2.setState('idle');
    match.p1.x = 560; match.p2.x = 760;
    match.p1.facing = 1; match.p2.facing = -1;
    match.p2.hp = 0;
    match.endRound(match.p1, match.p2, 'ko');
    match.phase = 'matchEnd';
    match.winner = match.p1;
    match.p1.wins = 2; match.p2.wins = 1;
    match.p1.damageDealt = 87; match.p2.damageDealt = 52;
    match.p1.maxCombo = 4; match.p2.maxCombo = 2;
    match.timer = 12;
    runFrames(match, 12);
    match.particles.spawnKoBurst(760, 520);
    match.particles.spawnEmber(500, 300, '#ffd76a');
    match.particles.spawnEmber(780, 260, '#ff9a2a');
    match.banner = '';
    match.bannerTime = 0;
    match.frozen = true;
    return;
  }
  // Default: a live demo fight.
  match.startMatch();
  runFrames(match, 90);
  match.frozen = true;
}

export const SHOT_NAMES = ['title', 'clash', 'special', 'victory'];
export const SHOT_FIGHTERS = [FIGHTERS[0], FIGHTERS[2]];
