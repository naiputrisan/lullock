// The ring: eight moon tiles around a slow-turning circle. Each tile carries
// one crescent; a tile is "joined" when its crescent points home, and the ring
// is complete when all eight point home. Turning a tile never fails — there
// is no wrong move, only a slower wind-down.
import { mulberry32 } from './random.js';

export const TILE_COUNT = 8;
export const STEP = (Math.PI * 2) / TILE_COUNT;

// Fixed seed so every session opens on the same gentle scramble.
export const SEED = 20261129;

export function createRing() {
  const rng = mulberry32(SEED);
  const tiles = [];
  for (let i = 0; i < TILE_COUNT; i += 1) {
    // Each tile starts 1..4 turns away from home: enough to play with,
    // never already joined, never a long grind.
    const turnsAway = 1 + Math.floor(rng() * 4);
    tiles.push({
      index: i,
      // Logical orientation in quarter-turns away from home.
      offset: turnsAway,
      // Display angle eases toward the target angle; both in radians.
      angle: turnsAway * STEP,
      targetAngle: turnsAway * STEP,
    });
  }
  return { tiles, ringAngle: 0 };
}

export function isJoined(tile) {
  return tile.offset % TILE_COUNT === 0;
}

export function joinedCount(ring) {
  return ring.tiles.filter(isJoined).length;
}

export function isComplete(ring) {
  return joinedCount(ring) === TILE_COUNT;
}

// Turn one tile a single slow step clockwise.
export function turnTile(ring, index) {
  const tile = ring.tiles[index];
  tile.offset = (tile.offset + 1) % TILE_COUNT;
  tile.targetAngle += STEP;
  return isJoined(tile);
}

export function resetRing(ring) {
  const fresh = createRing();
  ring.tiles = fresh.tiles;
  ring.ringAngle = 0;
}
