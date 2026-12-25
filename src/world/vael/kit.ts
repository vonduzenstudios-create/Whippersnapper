// Helpers the rebuilt Vael Keep's rooms share, on top of the kit (abbey_kit.ts).
//
// Rows: a room one cell high has its floor at row 12 (k.F); two cells, 26; three, 40; four,
// 54; five, 68. Side doorways are rows 8-11 of their cell, holes columns 10-13 of theirs.
import type { Kit } from '../abbey_kit';

/** Bookcases: [x, y, width, height] (walk-through, the top is a ledge). */
export function cases(k: Kit, ...list: [number, number, number, number][]) {
  for (const [x, y, w, h] of list) k.fill(x, y, w, h, 'K');
}
/** Tables with a chair at each end: [x, y, width, left, right] ('n' a chair, 'a' a Restless Chair, '' none). */
export function tables(k: Kit, ...list: [number, number, number, string, string][]) {
  for (const [x, y, w, l, r] of list) {
    k.fill(x, y, w, 1, 'D');
    if (l) k.e(x - 1, y, l);
    if (r) k.e(x + w, y, r);
  }
}
/** Solid blocks standing on the floor: [x, top row, width]. */
export function blocks(k: Kit, ...list: [number, number, number][]) {
  for (const [x, top, w] of list) k.block(x, top, w, k.F - top);
}
/** A ramp of `n` tiles' rise from standing row `base`, solid under it. dir 1 climbs to the right (x = its low end). */
export function ramp(k: Kit, x: number, base: number, n: number, dir: 1 | -1) {
  for (let i = 0; i < n; i++) {
    const y = base - 1 - i, x0 = dir > 0 ? x + i * 2 : x - i * 2 - 1;
    k.fill(x0, y, 2, 1, dir > 0 ? '/' : '\\').fill(x0, y + 1, 2, k.F - y - 1, '#');
  }
}
/** A stone floor two tiles thick across the whole room at `row`, with a gap at x..x+w-1. */
export function slab(k: Kit, row: number, x: number, w: number) {
  k.fill(1, row, k.W - 2, 2).fill(x, row, w, 2, '.');
}
/**
 * The ledges under a ceiling hole (cell column `cell`), climbed from standing row `from`: for
 * holes whose link gate is 'manual', in rooms with a slab under the hole.
 */
export function upHole(k: Kit, cell: number, from: number) {
  const hx = k.holeX(cell), right = hx + 9 < k.W - 1;
  k.soft(right ? hx : hx - 2, 4, 6).soft(hx, 2, 4);
  k.climb(right ? hx + 3 : hx - 5, right ? hx + 6 : hx - 8, from, 4);
}
/** A cubby in the floor's wall shut by cracked stones: a w x 4 room at x, opening on `side`. */
export function cubby(k: Kit, x: number, w: number, side: 'L' | 'R', floor = k.F) {
  k.block(x, floor - 5, w, 5).fill(x + 1, floor - 4, w - 2, 4, '.');
  k.fill(side === 'L' ? x : x + w - 1, floor - 4, 1, 4, 'B');
}
/** A curtain of ashfire from the ceiling above to the floor row `floor`: only the Ashglass Ward passes. */
export function ashfire(k: Kit, x: number, floor = k.F, h = 11) {
  for (let y = floor - 1; y >= 0 && y >= floor - h && k.g[y][x] === '.'; y--) k.fill(x, y, 2, 1, 'F');
  return k.candles([x - 5, floor - 1], [x - 3, floor - 1], [x + 5, floor - 1], [x + 7, floor - 1]); // hearts for the ward, both sides
}
/**
 * A boss chamber of the ten built with game/boss_kit.ts: 2 x 2 cells with walls eight tiles
 * thick (the arena is columns 8-39), a ceiling down to row `ceil` (0 = open sky), and a tunnel
 * through the wall to each doorway. Pair it with `extra: { boss, arena: [8, 39] }`.
 */
export function chamber(k: Kit, ceil: number, bossCol: number) {
  k.fill(0, 0, 8, 28).fill(40, 0, 8, 28);
  if (ceil) k.fill(0, 0, 48, ceil);
  for (const d of k.doors) k.fill(d.side === 'L' ? 0 : 40, d.cell * 14 + 8, 8, 4, '.');
  k.e(bossCol, 25, 'W');
}
