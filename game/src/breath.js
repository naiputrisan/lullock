// The closing breathing cue. Once the ring is complete the puzzle rests and
// the screen breathes: in for four seconds, out for six, three times, then a
// quiet goodnight. The cue is the end of the session, not a reward screen.
export const BREATHS = 3;
const IN_SEC = 4;
const OUT_SEC = 6;

export function createBreath() {
  return {
    phase: 'idle', // idle | waiting | breathing | done
    waitLeft: 0,
    breath: 0,
    t: 0, // seconds inside the current in/out half
    half: 'in', // in | out
  };
}

export function startBreath(breath) {
  if (breath.phase === 'idle') {
    breath.phase = 'waiting';
    breath.waitLeft = 1.4;
  }
}

export function updateBreath(breath, dt) {
  if (breath.phase === 'waiting') {
    breath.waitLeft -= dt;
    if (breath.waitLeft <= 0) {
      breath.phase = 'breathing';
      breath.breath = 0;
      breath.t = 0;
      breath.half = 'in';
    }
    return;
  }
  if (breath.phase !== 'breathing') return;
  breath.t += dt;
  const span = breath.half === 'in' ? IN_SEC : OUT_SEC;
  if (breath.t >= span) {
    breath.t = 0;
    if (breath.half === 'in') {
      breath.half = 'out';
    } else {
      breath.half = 'in';
      breath.breath += 1;
      if (breath.breath >= BREATHS) breath.phase = 'done';
    }
  }
}

// 0..1 progress through the current half, eased.
export function breathEase(breath) {
  const span = breath.half === 'in' ? IN_SEC : OUT_SEC;
  const p = Math.min(1, breath.t / span);
  return p * p * (3 - 2 * p);
}

export function drawBreath(ctx, w, h, breath, t) {
  if (breath.phase === 'idle') return;
  const cx = w / 2;
  const cy = h / 2;

  ctx.fillStyle = 'rgba(5, 4, 16, 0.72)';
  ctx.fillRect(0, 0, w, h);

  if (breath.phase === 'waiting') {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(238, 228, 200, 0.85)';
    ctx.font = 'italic 22px Georgia, serif';
    ctx.fillText('the moons are joined', cx, cy);
    return;
  }

  if (breath.phase === 'done') {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(238, 228, 200, 0.92)';
    ctx.font = '300 40px Georgia, serif';
    ctx.fillText('sleep well', cx, cy - 8);
    ctx.font = 'italic 17px Georgia, serif';
    ctx.fillStyle = 'rgba(210, 200, 225, 0.7)';
    ctx.fillText('the ring will be here when you wake', cx, cy + 30);
    ctx.font = '15px Georgia, serif';
    ctx.fillStyle = 'rgba(238, 228, 200, 0.55)';
    ctx.fillText('click anywhere to begin again', cx, cy + 72);
    return;
  }

  // Breathing circle: grows on the in-breath, settles on the out-breath.
  const e = breathEase(breath);
  const base = Math.min(w, h) * 0.13;
  const r = breath.half === 'in' ? base + e * base * 0.45 : base * 1.45 - e * base * 0.45;
  const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, r * 1.6);
  glow.addColorStop(0, 'rgba(246, 221, 154, 0.30)');
  glow.addColorStop(1, 'rgba(246, 221, 154, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - r * 1.6, cy - r * 1.6, r * 3.2, r * 3.2);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(246, 221, 154, 0.85)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(238, 228, 200, 0.92)';
  ctx.font = '300 30px Georgia, serif';
  const words = breath.half === 'in' ? 'breathe in…' : 'breathe out…';
  ctx.fillText(words, cx, cy + 6);
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillStyle = 'rgba(210, 200, 225, 0.6)';
  ctx.fillText(`breath ${breath.breath + 1} of ${BREATHS}`, cx, cy + r + 44);
}
