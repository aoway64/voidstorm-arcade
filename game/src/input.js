// Keyboard + mouse input. Keys are tracked by code; edge-triggered presses are
// consumed once per frame so Enter / P / R / M fire exactly once per keypress.
import { VIEW_W, VIEW_H } from './config.js';

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const mouse = { x: VIEW_W / 2, y: VIEW_H - 140, down: false, moved: false };

  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
      y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) pressed.add(event.code);
    keys.add(event.code);
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => {
    keys.clear();
    mouse.down = false;
  });
  canvas.addEventListener('mousemove', (event) => {
    const p = toCanvas(event);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.moved = true;
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = toCanvas(event);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.down = true;
  });
  window.addEventListener('mouseup', () => {
    mouse.down = false;
  });

  return {
    keys,
    mouse,
    down(code) {
      return keys.has(code);
    },
    // True once for the frame the key went down; call after update to clear.
    wasPressed(code) {
      return pressed.has(code);
    },
    endFrame() {
      pressed.clear();
    },
    // -1 / 0 / 1 on each axis from arrows or WASD.
    axis() {
      const x = (this.down('ArrowRight') || this.down('KeyD') ? 1 : 0) - (this.down('ArrowLeft') || this.down('KeyA') ? 1 : 0);
      const y = (this.down('ArrowDown') || this.down('KeyS') ? 1 : 0) - (this.down('ArrowUp') || this.down('KeyW') ? 1 : 0);
      return { x, y };
    },
    firing() {
      return mouse.down || this.down('Space');
    },
  };
}
