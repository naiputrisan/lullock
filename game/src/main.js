// Lullock — boot and game loop. One slow ring, one slow dimming, one slow
// breath. The loop only ever moves forward; nothing here can fail the player.
import { createRing, turnTile, joinedCount, isComplete, resetRing, STEP } from './ring.js';
import { dimnessFor, volumeFor } from './dim.js';
import { createAudio } from './audio.js';
import { createBreath, startBreath, updateBreath, drawBreath } from './breath.js';
import { drawScene } from './render.js';
import { bindInput } from './input.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const hintEl = document.getElementById('hint');
const soundBtn = document.getElementById('sound');

const audio = createAudio();
const state = {
  w: 0,
  h: 0,
  ring: createRing(),
  dimness: 0,
  joined: 0,
  complete: false,
  focus: 0,
  breath: createBreath(),
  startedAt: performance.now(),
  started: false,
};

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  state.w = window.innerWidth;
  state.h = window.innerHeight;
  canvas.width = Math.floor(state.w * dpr);
  canvas.height = Math.floor(state.h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

function setHint(text) {
  hintEl.textContent = text;
}
setHint('turn the tiles until the moons join — click a tile to turn it');

function onTurn(index) {
  if (state.complete) return;
  if (!state.started) {
    state.started = true;
    audio.ensure();
  }
  const joinedNow = turnTile(state.ring, index);
  if (joinedNow) audio.chime();
  state.joined = joinedCount(state.ring);
  if (isComplete(state.ring)) {
    state.complete = true;
    setHint('');
    startBreath(state.breath);
  } else if (state.joined > 0) {
    setHint(`${state.joined} of 8 moons joined — the room is getting darker`);
  }
}

bindInput(canvas, state, onTurn);

soundBtn.addEventListener('click', () => {
  audio.ensure();
  const muted = audio.toggleMute();
  soundBtn.classList.toggle('off', muted);
  soundBtn.textContent = muted ? '♪̸' : '♪';
});

// Click anywhere on the goodnight screen to begin again.
canvas.addEventListener('pointerdown', () => {
  if (state.breath.phase === 'done') {
    resetRing(state.ring);
    state.breath = createBreath();
    state.complete = false;
    state.joined = 0;
    state.startedAt = performance.now();
    setHint('turn the tiles until the moons join — click a tile to turn it');
  }
});

// Test hook for the maker's own verification script: lets it stage the
// session (align n tiles at once) and read the live state. Not part of play.
window.__lullock = {
  state,
  align(target) {
    // Stage the session at `target` moons joined in total (not "align this
    // many more") — so align(4) then align(7) lands on 7, not 8.
    const ring = state.ring;
    for (const tile of ring.tiles) {
      if (joinedCount(ring) >= target) break;
      if (tile.offset === 0) continue;
      while (tile.offset !== 0) {
        turnTile(ring, tile.index);
      }
      tile.angle = tile.targetAngle;
    }
    state.joined = joinedCount(ring);
    if (isComplete(ring)) {
      state.complete = true;
      setHint('');
      startBreath(state.breath);
    }
    return state.joined;
  },
  setDimness(d) {
    state.dimness = d;
  },
};

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  const t = now / 1000;

  // The ring itself drifts, slow as a mobile over a crib.
  state.ring.ringAngle += dt * 0.008;

  // Tiles ease toward their target angles.
  for (const tile of state.ring.tiles) {
    const diff = tile.targetAngle - tile.angle;
    tile.angle += diff * Math.min(1, dt * 4);
    if (Math.abs(tile.targetAngle - tile.angle) < 0.0005) tile.angle = tile.targetAngle;
  }

  // Dimming follows the puzzle and the clock, unless a test staged it.
  const elapsed = (now - state.startedAt) / 1000;
  const target = dimnessFor(state.joined, 8, elapsed);
  state.dimness += (target - state.dimness) * Math.min(1, dt * 0.5);
  audio.setVolume(volumeFor(state.dimness));

  updateBreath(state.breath, dt);

  ctx.clearRect(0, 0, state.w, state.h);
  drawScene(ctx, state.w, state.h, state, t);
  drawBreath(ctx, state.w, state.h, state.breath, t);

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
