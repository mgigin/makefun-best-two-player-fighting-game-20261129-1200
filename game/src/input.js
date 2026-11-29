// Ember Clash — keyboard + mouse input. Two players share one keyboard;
// menus also work with the mouse (click) and Enter / Escape.
import { CONTROLS } from './config.js';

const keysDown = new Set();
const keysPressed = new Set(); // edge-triggered: consumed once per frame
const mouse = { x: 0, y: 0, clicked: false, down: false };

export function initInput(canvas) {
  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) keysPressed.add(event.code);
    keysDown.add(event.code);
  });
  window.addEventListener('keyup', (event) => keysDown.delete(event.code));
  window.addEventListener('blur', () => { keysDown.clear(); keysPressed.clear(); });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = (event.clientX - rect.left) * (canvas.width / rect.width);
    mouse.y = (event.clientY - rect.top) * (canvas.height / rect.height);
  });
  canvas.addEventListener('mousedown', (event) => {
    mouse.down = true; mouse.clicked = true;
    const rect = canvas.getBoundingClientRect();
    mouse.x = (event.clientX - rect.left) * (canvas.width / rect.width);
    mouse.y = (event.clientY - rect.top) * (canvas.height / rect.height);
  });
  window.addEventListener('mouseup', () => { mouse.down = false; });
}

export function endFrameInput() {
  keysPressed.clear();
  mouse.clicked = false;
}

export function wasPressed(code) {
  return keysPressed.has(code);
}

export function isDown(code) {
  return keysDown.has(code);
}

export function mouseState() {
  return mouse;
}

// One player's held + pressed intents, resolved from the key map.
export function readPlayer(map, alt) {
  const pressed = (code) => keysPressed.has(code);
  const down = (code) => keysDown.has(code);
  const punch = pressed(map.punch) || (alt && pressed(alt.punch));
  const kick = pressed(map.kick) || (alt && pressed(alt.kick));
  const special = pressed(map.special) || (alt && pressed(alt.special));
  return {
    left: down(map.left), right: down(map.right),
    jump: pressed(map.jump), down: down(map.down),
    punch, kick, special,
  };
}

export function readP1() { return readPlayer(CONTROLS.p1); }
export function readP2() { return readPlayer(CONTROLS.p2, CONTROLS.p2alt); }
