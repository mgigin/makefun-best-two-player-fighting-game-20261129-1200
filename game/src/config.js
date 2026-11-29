// Ember Clash — configuration: view, physics, fighters, stage.
// All art is drawn in code; all sounds are synthesized. No network requests.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 612;
export const ARENA_LEFT = 70;
export const ARENA_RIGHT = 1210;
export const GRAVITY = 0.85;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;

// Attack frame data: startup / active / recovery in frames (60fps), reach in px
// from the fighter's front edge, damage, knockback, hitstun, blockstun, meter gain.
export const MOVES = {
  punch: { startup: 5, active: 4, recovery: 9, reach: 92, damage: 6, knockback: 4, hitstun: 13, blockstun: 8, meter: 7, height: 'mid' },
  kick: { startup: 9, active: 5, recovery: 14, reach: 128, damage: 10, knockback: 8, hitstun: 18, blockstun: 11, meter: 10, height: 'mid' },
  sweep: { startup: 12, active: 5, recovery: 18, reach: 118, damage: 8, knockback: 6, hitstun: 20, blockstun: 10, meter: 9, height: 'low' },
  special: { startup: 14, active: 2, recovery: 20, reach: 0, damage: 0, knockback: 0, hitstun: 0, blockstun: 0, meter: 0, height: 'mid' },
};

export const FIGHTERS = [
  {
    id: 'kira', name: 'KIRA', title: 'Ember Fist', color: '#ff5a2a', dark: '#c22e08',
    accent: '#ffb347', skin: '#f2c19b', hair: '#2b1a12', cloth: '#7a1f1f',
    scale: 1.0, walkSpeed: 3.4, jumpVel: -15.5, hp: 100,
    punchMul: 1.0, kickMul: 1.0, speedMul: 1.0,
    special: { name: 'Ember Bolt', kind: 'bolt', damage: 14, speed: 9.5, size: 26, color: '#ff7a1a', cost: 50 },
    blurb: 'Balanced brawler. Her Ember Bolt flies fast and straight.',
  },
  {
    id: 'rook', name: 'ROOK', title: 'Stone Guard', color: '#8d9bb5', dark: '#4c5a75',
    accent: '#d7e0f0', skin: '#d9a06f', hair: '#3d3d3d', cloth: '#33415c',
    scale: 1.12, walkSpeed: 2.6, jumpVel: -14.0, hp: 115,
    punchMul: 1.25, kickMul: 1.3, speedMul: 0.85,
    special: { name: 'Quake Slam', kind: 'wave', damage: 18, speed: 6.0, size: 34, color: '#c9a86a', cost: 50 },
    blurb: 'Slow granite wall. Hits like a landslide; Quake Slam crawls the ground.',
  },
  {
    id: 'mira', name: 'MIRA', title: 'Storm Blade', color: '#37c8e8', dark: '#0f7ea6',
    accent: '#b8f1ff', skin: '#f6d3ae', hair: '#12303d', cloth: '#0f4c63',
    scale: 0.94, walkSpeed: 4.1, jumpVel: -16.5, hp: 90,
    punchMul: 0.85, kickMul: 0.9, speedMul: 1.15,
    special: { name: 'Gale Slash', kind: 'slash', damage: 11, speed: 13.0, size: 20, color: '#7fe7ff', cost: 40 },
    blurb: 'Fastest feet in the arena. Gale Slash crosses the screen in a blink.',
  },
  {
    id: 'drak', name: 'DRAK', title: 'Inferno Brute', color: '#a34df0', dark: '#5e1a9e',
    accent: '#ff5d8f', skin: '#c98d5f', hair: '#1c0b2e', cloth: '#3d1a5c',
    scale: 1.2, walkSpeed: 2.9, jumpVel: -14.5, hp: 120,
    punchMul: 1.4, kickMul: 1.45, speedMul: 0.9,
    special: { name: 'Hellfire Wave', kind: 'wave', damage: 22, speed: 7.0, size: 40, color: '#ff3d7f', cost: 60 },
    blurb: 'A walking furnace. Every blow hurts; Hellfire Wave eats half a bar.',
  },
];

export const STAGE = {
  name: 'EMBER ARENA',
  skyTop: '#1b1035', skyMid: '#57244a', skyLow: '#c65a2e',
  sunColor: '#ffb347', mountainFar: '#3a1f4d', mountainNear: '#2a1638',
  pillar: '#4a3550', pillarTop: '#6b4a63', floor: '#241a2e', floorLine: '#3d2c4a',
  torch: '#ff9a2a', bannerA: '#ff5a2a', bannerB: '#37c8e8',
};

export const CONTROLS = {
  p1: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', down: 'KeyS', punch: 'KeyF', kick: 'KeyG', special: 'KeyH' },
  p2: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', down: 'ArrowDown', punch: 'KeyK', kick: 'KeyL', special: 'Semicolon' },
  p2alt: { punch: 'Numpad1', kick: 'Numpad2', special: 'Numpad3' },
};
