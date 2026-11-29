// Canvas drawing: a deep indigo room, a slow ring of moon tiles, stars that
// only come out as the room dims. Everything is drawn, nothing is an image.
import { TILE_COUNT, STEP, isJoined } from './ring.js';

// Stars are placed once, in a fixed pattern, and fade in with the dimming.
function makeStars(count) {
  const stars = [];
  let seed = 7;
  const next = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < count; i += 1) {
    stars.push({
      x: next(),
      y: next(),
      r: 0.6 + next() * 1.5,
      twinkle: next() * Math.PI * 2,
    });
  }
  return stars;
}

const STARS = makeStars(140);

function drawBackground(ctx, w, h, dimness) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  const top = 26 - dimness * 14;
  const bottom = 22 - dimness * 12;
  g.addColorStop(0, `rgb(${top | 0}, ${top - 6 | 0}, ${52 - dimness * 26 | 0})`);
  g.addColorStop(1, `rgb(${bottom | 0}, ${bottom - 8 | 0}, ${40 - dimness * 22 | 0})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

function drawStars(ctx, w, h, dimness, t) {
  if (dimness < 0.05) return;
  for (const s of STARS) {
    const a = dimness * (0.35 + 0.3 * Math.sin(t * 0.4 + s.twinkle));
    if (a <= 0.02) continue;
    ctx.globalAlpha = Math.max(0, Math.min(0.85, a));
    ctx.fillStyle = '#f5ecd2';
    ctx.beginPath();
    ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawTile(ctx, cx, cy, rOuter, rInner, tile, ringAngle, dimness, t, focused) {
  const a0 = ringAngle + tile.index * STEP;
  const a1 = a0 + STEP;
  const mid = (rOuter + rInner) / 2;
  const joined = isJoined(tile);

  // Wedge body. A focused tile gets its outline in soft gold, drawn on the
  // wedge itself — never a stray arc outside the ring.
  ctx.beginPath();
  ctx.arc(cx, cy, rOuter, a0 + 0.03, a1 - 0.03);
  ctx.arc(cx, cy, rInner, a1 - 0.03, a0 + 0.03, true);
  ctx.closePath();
  ctx.fillStyle = joined
    ? 'rgba(74, 60, 110, 0.85)'
    : 'rgba(52, 44, 86, 0.8)';
  ctx.fill();
  ctx.strokeStyle = focused
    ? 'rgba(246, 221, 154, 0.8)'
    : joined
      ? 'rgba(245, 220, 150, 0.55)'
      : 'rgba(160, 150, 200, 0.22)';
  ctx.lineWidth = focused ? 2.5 : 1.5;
  ctx.stroke();

  // The crescent: an arc at the wedge's middle radius, turned by the tile.
  // Home (offset 0) puts the crescent's opening on the guide ring; every
  // other turn swings it visibly away.
  const crescentAngle = a0 + STEP / 2 + tile.angle;
  const cr = mid;
  const span = STEP * 0.62;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(0);
  ctx.beginPath();
  ctx.arc(0, 0, cr, crescentAngle - span / 2, crescentAngle + span / 2);
  ctx.strokeStyle = joined ? '#f6dd9a' : '#b9b3d6';
  ctx.lineWidth = joined ? 13 : 10;
  ctx.lineCap = 'round';
  ctx.shadowColor = joined ? 'rgba(246, 221, 154, 0.9)' : 'rgba(0,0,0,0)';
  ctx.shadowBlur = joined ? 18 : 0;
  ctx.stroke();
  ctx.restore();

  // A small star at the wedge centre once the tile is joined.
  if (joined) {
    const sx = cx + Math.cos(a0 + STEP / 2) * mid;
    const sy = cy + Math.sin(a0 + STEP / 2) * mid;
    const pulse = 1 + 0.12 * Math.sin(t * 1.2 + tile.index);
    ctx.fillStyle = 'rgba(246, 221, 154, 0.95)';
    ctx.beginPath();
    ctx.arc(sx, sy, 3.4 * pulse, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGuideRing(ctx, cx, cy, rOuter, rInner, complete, t) {
  const mid = (rOuter + rInner) / 2;
  ctx.beginPath();
  ctx.arc(cx, cy, mid, 0, Math.PI * 2);
  ctx.strokeStyle = complete
    ? `rgba(246, 221, 154, ${0.5 + 0.25 * Math.sin(t * 0.8)})`
    : 'rgba(200, 190, 230, 0.10)';
  ctx.lineWidth = complete ? 3 : 1.5;
  ctx.stroke();
}

function drawTitle(ctx, w, dimness) {
  ctx.textAlign = 'center';
  ctx.fillStyle = `rgba(238, 228, 200, ${0.9 - dimness * 0.45})`;
  ctx.font = '300 44px Georgia, serif';
  ctx.fillText('Lullock', w / 2, 74);
  ctx.font = 'italic 16px Georgia, serif';
  ctx.fillStyle = `rgba(210, 200, 225, ${0.62 - dimness * 0.3})`;
  ctx.fillText('a slow puzzle for switching off', w / 2, 102);
}

function drawProgress(ctx, w, h, joined, total) {
  const y = h - 64;
  const gap = 26;
  const x0 = w / 2 - ((total - 1) * gap) / 2;
  for (let i = 0; i < total; i += 1) {
    ctx.beginPath();
    ctx.arc(x0 + i * gap, y, 5, 0, Math.PI * 2);
    ctx.fillStyle = i < joined ? '#f6dd9a' : 'rgba(200, 190, 230, 0.25)';
    ctx.fill();
  }
}

export function drawScene(ctx, w, h, state, t) {
  const { ring, dimness } = state;
  const cx = w / 2;
  const cy = h / 2 + 8;
  const rOuter = Math.min(w, h) * 0.36;
  const rInner = rOuter * 0.6;

  drawBackground(ctx, w, h, dimness);
  drawStars(ctx, w, h, dimness, t);
  drawTitle(ctx, w, dimness);

  // Soft centre glow behind the ring.
  const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, rOuter * 1.5);
  glow.addColorStop(0, `rgba(150, 130, 220, ${0.20 - dimness * 0.10})`);
  glow.addColorStop(1, 'rgba(150, 130, 220, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - rOuter * 1.5, cy - rOuter * 1.5, rOuter * 3, rOuter * 3);

  drawGuideRing(ctx, cx, cy, rOuter, rInner, state.complete, t);
  for (const tile of ring.tiles) {
    drawTile(ctx, cx, cy, rOuter, rInner, tile, ring.ringAngle, dimness, t,
      tile.index === state.focus && !state.complete);
  }

  drawProgress(ctx, w, h, state.joined, TILE_COUNT);

  // The dimming itself: a slow veil over the whole room.
  if (dimness > 0.01) {
    ctx.fillStyle = `rgba(6, 5, 18, ${dimness * 0.55})`;
    ctx.fillRect(0, 0, w, h);
  }
}
