// Dimming: how dark and quiet the room gets. Two slow sources — the puzzle
// coming together, and time itself passing — so the session winds down even
// for a player who lingers. There is no timer shown anywhere.
export const MAX_DIMNESS = 0.85;

export function dimnessFor(joined, total, elapsedSec) {
  const fromPlay = (joined / total) * 0.6;
  const fromTime = Math.min(0.25, elapsedSec / 240);
  return Math.min(MAX_DIMNESS, fromPlay + fromTime);
}

// The room's sound follows the light down.
export function volumeFor(dimness) {
  return 0.22 * (1 - dimness * 0.9);
}
