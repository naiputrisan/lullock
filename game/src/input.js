// Input: click or tap a tile to turn it one slow step; arrow keys move a
// soft focus around the ring, Enter or Space turns the focused tile.
import { STEP } from './ring.js';

export function tileAtPoint(state, x, y) {
  const { w, h, ring } = state;
  const cx = w / 2;
  const cy = h / 2 + 8;
  const rOuter = Math.min(w, h) * 0.36;
  const rInner = rOuter * 0.6;
  const dx = x - cx;
  const dy = y - cy;
  const r = Math.hypot(dx, dy);
  if (r < rInner || r > rOuter) return -1;
  let a = Math.atan2(dy, dx) - ring.ringAngle;
  while (a < 0) a += Math.PI * 2;
  while (a >= Math.PI * 2) a -= Math.PI * 2;
  return Math.floor(a / STEP);
}

export function bindInput(canvas, state, onTurn) {
  canvas.addEventListener('pointerdown', (ev) => {
    const rect = canvas.getBoundingClientRect();
    const x = ev.clientX - rect.left;
    const y = ev.clientY - rect.top;
    const idx = tileAtPoint(state, x, y);
    if (idx >= 0) {
      state.focus = idx;
      onTurn(idx);
    }
  });

  window.addEventListener('keydown', (ev) => {
    if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') {
      state.focus = (state.focus + 7) % 8;
      ev.preventDefault();
    } else if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') {
      state.focus = (state.focus + 1) % 8;
      ev.preventDefault();
    } else if (ev.key === 'Enter' || ev.key === ' ') {
      if (state.focus >= 0) onTurn(state.focus);
      ev.preventDefault();
    }
  });
}
