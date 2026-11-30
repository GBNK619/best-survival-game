// Keyboard and mouse, in canvas coordinates. Clicks are consumed once, so a
// single click never gathers twice or presses a button and gathers at once.
import { CONFIG } from './config.js';

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouseX: 0,
    mouseY: 0,
    clickX: null,
    clickY: null,
    clicked: false,
  };
  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    input.keys.add(event.code);
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.code);
  });
  const toCanvas = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * CONFIG.canvasWidth,
      y: ((event.clientY - rect.top) / rect.height) * CONFIG.canvasHeight,
    };
  };
  canvas.addEventListener('mousemove', (event) => {
    const p = toCanvas(event);
    input.mouseX = p.x;
    input.mouseY = p.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = toCanvas(event);
    input.clickX = p.x;
    input.clickY = p.y;
    input.clicked = true;
  });
  return input;
}

export function takeClick(input) {
  if (!input.clicked) return null;
  input.clicked = false;
  return { x: input.clickX, y: input.clickY };
}
