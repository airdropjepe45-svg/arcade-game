// Keyboard and mouse input: held-key state, one-shot presses, and the aim point.
// Mouse coordinates are converted into arena space so the ship aims where the cursor sits.

import { ARENA } from './config.js';

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const mouse = { x: ARENA.width / 2, y: ARENA.height / 3, down: false, clicked: false };

  const MOVE_KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];

  window.addEventListener('keydown', (e) => {
    if (MOVE_KEYS.includes(e.code)) e.preventDefault();
    if (!e.repeat) pressed.add(e.code);
    held.add(e.code);
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => {
    held.clear();
    mouse.down = false;
  });

  function toArena(e) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * ARENA.width;
    mouse.y = ((e.clientY - rect.top) / rect.height) * ARENA.height;
  }
  canvas.addEventListener('mousemove', toArena);
  canvas.addEventListener('mousedown', (e) => {
    toArena(e);
    mouse.down = true;
    mouse.clicked = true;
  });
  window.addEventListener('mouseup', () => {
    mouse.down = false;
  });

  return {
    mouse,
    moveAxis() {
      let x = 0;
      let y = 0;
      if (held.has('KeyA') || held.has('ArrowLeft')) x -= 1;
      if (held.has('KeyD') || held.has('ArrowRight')) x += 1;
      if (held.has('KeyW') || held.has('ArrowUp')) y -= 1;
      if (held.has('KeyS') || held.has('ArrowDown')) y += 1;
      if (x !== 0 && y !== 0) {
        const inv = 1 / Math.SQRT2;
        x *= inv;
        y *= inv;
      }
      return { x, y };
    },
    firing() {
      return mouse.down || held.has('Space');
    },
    wasPressed(code) {
      return pressed.has(code);
    },
    wasClicked() {
      return mouse.clicked;
    },
    endFrame() {
      pressed.clear();
      mouse.clicked = false;
    },
  };
}
