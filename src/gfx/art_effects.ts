// Effects: sparks, smoke, fire, water, ice, everything thrown, and what the relics put around
// the hero. Redrawn in 0.37.0 with the same Painter and materials as the items (item_kit.ts).
//
// How they're played (game/fx.ts): a burst runs through its frames once and then holds the last
// one until its life ends, so a last frame must still be worth looking at. `smooth` animations
// have in-betweens and play that many times faster. Particles are often tinted (multiplied by a
// color), so sparks, stars, smoke and motes stay pale. The sprite shader draws a pixel or it
// doesn't: there is no half transparency inside a frame.
import { PixelCanvas, SheetBuilder, hex } from './pixel';
import { FormCanvas, Ramp, V, ramp } from './form';
import { Painter, noise } from './painter';
import { BLOOD, BONE, CHAR, CORK, DUSK, EMBER, GLASS, GOLD, INK, IN_FLAME, IRON, LEAF, LEATHER, PAPER, PEARL, RIME, ROYAL, STEEL, STONE, VIOLET, WOOD, bar, dome, flame, sprite } from './item_kit';

const FLASH = ramp('#b85a10', '#ffa828', '#ffd860', '#fff4b8', '#ffffff');
const SMOKE = ramp('#352e36', '#514850', '#6e626a', '#8c8088', '#b0a4aa');
const DUST = ramp('#4e423c', '#6e6058', '#8c7c70', '#ac9c8c', '#ccbeac');
const SNOW = ramp('#8098c4', '#a8bce0', '#ccdcf6', '#eaf2ff', '#ffffff');
const WATER = ramp('#2e6a94', '#5aa4c8', '#96d4ec', '#d4f4ff', '#ffffff');
const FLESH = ramp('#3a0a18', '#741c30', '#b03c50', '#e07080', '#ffc0bc');
const OOZE = ramp('#1c3410', '#3c6a1c', '#6ca230', '#a8d450', '#ecffa0');
const HOLY = ramp('#0c1c6a', '#1c48c0', '#3a86f4', '#7cc4ff', '#d8f4ff');
const HOLY_IN = ramp('#4a90f4', '#78b8ff', '#aadcff', '#dcf6ff', '#ffffff');
/** Ice left by the Frost Crawler, deep shadow to glint. */
const FROST = ramp('#2e6a98', '#5e9cc8', '#96cdec', '#c8ecff', '#ffffff');

const NICK = ramp('#0e0812', '#0e0812'); // a cut in an outline
const TAU = Math.PI * 2;

/** A tapered ray from `r0` to `r1` out from (8, 8). */
const ray = (p: Painter, a: number, r0: number, r1: number, w: number, r: Ramp, l0: number, l1: number, cx = 8, cy = 8) =>
  p.strand([[cx + Math.cos(a) * r0, cy + Math.sin(a) * r0], [cx + Math.cos(a) * r1, cy + Math.sin(a) * r1]], (t) => w * (1 - t * 0.75), r, (t) => l0 + (l1 - l0) * t);

/** A cloud blowing apart: `k` 0..1 from a tight ball to loose scraps. */
function cloud(p: Painter, k: number, r: Ramp, seed: number, size = 1, cx = 8, cy = 8) {
  const n = 6;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + noise(seed + i) * 0.8 + k * 0.7, d = (0.6 + k * 4.2 * (0.7 + noise(seed + i + 20) * 0.4)) * size;
    const s = (2 + Math.sin(Math.min(1, k * 1.35) * Math.PI) * 0.9 - k * 0.7) * size * (0.8 + noise(seed + i + 40) * 0.4);
    p.ball(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.9 - k * 0.6, s, s, r, { base: 0.5 - k * 0.12, gain: 0.42 });
  }
  if (k < 0.55) p.ball(cx, cy, (2.6 + k * 2) * size, (2.4 + k * 2) * size, r, { base: 0.56, gain: 0.42 });
}

export function buildFxSheet(): SheetBuilder {
  const b = new SheetBuilder(16, 16, 8, 8);
  /** `n` frames; `ink` = give it an outline; `rate` = in-betweens per old frame. */
  const add = (name: string, n: number, fn: (p: Painter, k: number, i: number) => void, o: { ink?: boolean | string; rate?: number; glints?: (i: number) => [number, number, string][] } = {}) =>
    b.smooth(name, o.rate || 1, ...Array.from({ length: n }, (_, i) => sprite(16, 16, (p) => fn(p, n > 1 ? i / (n - 1) : 0, i), o.glints?.(i), typeof o.ink === 'string' ? hex(o.ink) : o.ink ? INK : null)));

  // ---- light and smoke
  add('spark', 8, (p, k) => {
    // a cross of light that shoots out, then lets go of its middle
    const out = 2.6 + 5 * Math.sqrt(k), gone = Math.max(0, k - 0.45) * 9, w = 2.3 - k * 0.9;
    for (let i = 0; i < 4; i++) {
      ray(p, (i * TAU) / 4, gone, out, w, FLASH, 1 - k * 0.3, 0.75 - k * 0.35);
      if (k < 0.8) ray(p, (i * TAU) / 4 + TAU / 8, gone * 0.9, out * 0.62, w * 0.8, FLASH, 0.8 - k * 0.3, 0.45 - k * 0.2);
    }
    if (k < 0.4) p.dotAt(8, 8, 2.5 - k * 4, FLASH, 1);
  }, { rate: 2 });
  add('smoke', 8, (p, k) => cloud(p, k * 0.8, SMOKE, 3, 0.95), { rate: 2 });
  add('burst', 8, (p, k, i) => {
    // white heat, a ball of fire with a torn edge, then a ring of flame breaking into scraps
    if (i < 2) {
      p.dotAt(8, 8, 3.6 + i * 1.3, IN_FLAME, (x, y) => 1.05 - Math.hypot(x - 8, y - 8) * 0.07);
      for (let j = 0; j < 7; j++) ray(p, (j * TAU) / 7 + i, 2, 5.6 + i + noise(j) * 1.4, 2, IN_FLAME, 0.9, 0.5);
      return;
    }
    const q = (i - 2) / 5, hole = q * 6.2;
    for (let j = 0; j < 9; j++) {
      const a = (j / 9) * TAU + noise(j + 9) * 0.5, d = 2.6 + q * 3.6, s = (2.9 - q * 2) * (0.75 + noise(j + 30) * 0.5);
      p.ball(8 + Math.cos(a) * d, 8 + Math.sin(a) * d, s, s, EMBER, { base: 0.72 - q * 0.34, gain: 0.3 });
    }
    if (hole < 3) p.dotAt(8, 8, 4 - hole, IN_FLAME, 0.9 - q * 0.6);
  }, { rate: 2 });
  add('ember', 2, (p, _k, i) => {
    p.dotAt(8, 8, i ? 1.05 : 1.2, IN_FLAME, i ? 0.42 : 0.2);
    if (!i) p.dotAt(8.5, 7.5, 0.55, IN_FLAME, 0.95);
  });
  add('mote', 1, (p) => {
    p.poly([[8, 6.3], [9.7, 8], [8, 9.7], [6.3, 8]], RIME, 0.72);
    p.dotAt(8, 8, 0.9, RIME, 1);
  });
  add('star', 2, (p, _k, i) => {
    const R = i ? 1.6 : 3.4;
    p.poly(Array.from({ length: 8 }, (_, j): V => [8.5 + Math.cos((j * TAU) / 8) * (j % 2 ? R * 0.26 : R), 8.5 + Math.sin((j * TAU) / 8) * (j % 2 ? R * 0.26 : R)]), RIME, (x, y) => 1.05 - Math.hypot(x - 8.5, y - 8.5) * 0.14);
  });
  add('streak', 1, (p) => {
    p.strand([[0.8, 8.5], [15, 8.5]], (t) => 0.7 + t * 0.9, ROYAL, (t) => 0.5 + t * 0.55);
  });

  // ---- earth, water, snow
  add('dust', 6, (p, k) => {
    // kicked up low and to both sides, thinning as it rolls out
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      const d = 1 + k * (3 + i * 1.3) + i * 0.8, r = (2 - i * 0.35) * (1 - k * 0.5);
      p.ball(8 + s * d, 13 - i * 0.7 * (0.5 + k * 1.6), r, r * 0.9, DUST, { base: 0.5, gain: 0.4 });
    }
  }, { rate: 2 });
  add('puff', 8, (p, k) => cloud(p, k * 0.9, SNOW, 11, 1.05), { rate: 2 });
  add('flake', 2, (p, _k, i) => {
    if (i) return p.dotAt(8.5, 8.5, 0.8, SNOW, 1);
    for (let j = 0; j < 3; j++) p.strand([[8.5 - Math.cos(j * 1.047 + 0.52) * 2.3, 8.5 - Math.sin(j * 1.047 + 0.52) * 2.3], [8.5 + Math.cos(j * 1.047 + 0.52) * 2.3, 8.5 + Math.sin(j * 1.047 + 0.52) * 2.3]], 0.9, SNOW, 0.72);
    p.dotAt(8.5, 8.5, 0.8, SNOW, 1);
  });
  add('splash', 6, (p, k) => {
    // a crown of water: sheets rise from the surface, bead, and fall
    for (let j = -2; j <= 2; j++) {
      const h = Math.sin(Math.min(1, k * 0.8 + 0.14) * Math.PI) * (11 - Math.abs(j) * 2.4), x = 8 + j * (1.7 + k * 1.5);
      if (k < 0.75) p.strand([[8 + j * 1.6, 15.8], [8 + j * (1.7 + k * 0.6), 15.8 - h * 0.5], [x, 15.8 - h]], (t) => 2.2 - t * 1.1 - k, WATER, (t) => 0.4 + t * 0.5);
      p.dotAt(x + j * k * 0.5, 15 - h - k * 2.2, 1.05 - k * 0.3, WATER, 0.95);
    }
  }, { rate: 2 });
  add('bubble', 1, (p) => {
    p.strand(Array.from({ length: 13 }, (_, i): V => [8.5 + Math.cos((i / 12) * TAU) * 2, 8.5 + Math.sin((i / 12) * TAU) * 2]), 1, WATER, (_t, _u, x, y) => 0.62 + (x - 8.5 - (y - 8.5)) * 0.1);
  }, { glints: () => [[9, 7, '#ffffff']] });
  add('blood', 6, (p, k) => {
    // drops flung out in an arc
    for (let j = 0; j < 4; j++) {
      const a = -2.6 + j * 0.75, d = 0.5 + k * (3.4 + noise(j) * 2.4), s = (2.1 - j * 0.3) * (1 - k * 0.62);
      p.ball(8 + Math.cos(a) * d, 8 + Math.sin(a) * d + k * k * 4, s, s, BLOOD, { base: 0.4, gain: 0.4 });
    }
  }, { rate: 2 });
  add('slime', 2, (p, _k, i) => {
    p.fill(i ? [[5.6, 8], [8, 6.6], [10.4, 8.4], [9.4, 10.4], [6.8, 10.2]] : [[5, 9.6], [6.6, 6.2], [9, 5.4], [11.2, 7.8], [10.6, 10.8], [7.6, 11.8]], OOZE, dome(8, 8.6, 3.2, 3.2, 0.42, 0.5));
    p.dotAt(i ? 11.6 : 12.4, i ? 6.6 : 5, 0.8, OOZE, 0.7), p.dotAt(4, i ? 11 : 12.4, 0.8, OOZE, 0.45);
  }, { glints: (i) => [[i ? 9 : 9, i ? 7 : 6, '#f8ffd8']] });
  add('glass', 2, (p, _k, i) => {
    // splinters flying point first
    const s = i ? -1 : 1, shard = (x: number, y: number, l: number, w: number, k: number) => {
      p.poly([[x + l, y], [x - l * 0.6, y - w], [x - l, y + w * 0.6]], GLASS, k);
      p.poly([[x + l, y], [x - l * 0.6, y - w], [x - l * 0.2, y]], GLASS, 0.95);
    };
    shard(9.4, 8.2, 4.4, 1.7, 0.45), shard(4.6, 8 - s * 3.4, 2.2, 1.1, 0.6), shard(5.4, 8 + s * 3.6, 2.4, 1.1, 0.35);
  });

  // ---- the whip
  add('link', 1, (p) => {
    p.ellipse(8.5, 8.5, 2.9, 2, STEEL, (x, y) => 0.55 + 0.12 * (x - 8.5) - 0.2 * (y - 8.5));
    p.ellipse(8.5, 8.6, 1.3, 0.6, CHAR, 0.1);
  }, { ink: true, glints: () => [[9, 7, '#ffffff']] });
  add('tip', 1, (p) => {
    // a barbed steel point
    p.poly([[4, 8.5], [6.4, 5], [7.6, 7.2], [13.8, 8.5], [7.6, 9.8], [6.4, 12]], STEEL, (_x, y) => (y < 8.5 ? 0.92 : 0.46));
  }, { ink: true, glints: () => [[12, 8, '#ffffff']] });
  add('emberTip', 2, (p, _k, i) => {
    for (let j = 0; j < 6; j++) ray(p, (j * TAU) / 6 + i * 0.52, 1, 4.6 + (j % 2), 2.4, EMBER, 0.75, 0.4);
    p.dotAt(8, 8, 3, EMBER, 0.72), p.dotAt(8.3, 7.7, 1.8, IN_FLAME, 0.95);
  });

  // ---- things thrown
  add('bone', 1, (p) => {
    p.strand([[4.4, 11.2], [11.6, 4.8]], (t) => 2.6 - Math.sin(t * Math.PI) * 0.7, BONE, (_t, u) => 0.6 - 0.3 * u);
    for (const [x, y] of [[3, 10.6], [5, 13], [11, 3], [13, 5.4]]) p.ball(x, y, 1.7, 1.7, BONE, { base: 0.6, gain: 0.4 });
  }, { ink: true });
  add('fireball', 4, (p, _k, i) => {
    // a knot of fire with licks curling back round it
    const a0 = (i / 4) * (TAU / 5);
    for (let j = 0; j < 5; j++) {
      const a = a0 + (j * TAU) / 5;
      p.strand([[8 + Math.cos(a) * 2, 8 + Math.sin(a) * 2], [8 + Math.cos(a + 0.35) * 4.8, 8 + Math.sin(a + 0.35) * 4.8], [8 + Math.cos(a + 0.95) * 6, 8 + Math.sin(a + 0.95) * 6]], (t) => 3.8 - t * 2.7, EMBER, (t) => 0.66 - t * 0.32);
    }
    p.dotAt(8, 8, 4.2, EMBER, (x, y) => 0.85 - Math.hypot(x - 8, y - 8) * 0.09);
    p.dotAt(8.3, 7.7, 2.6, IN_FLAME, (x, y) => 1.1 - Math.hypot(x - 8.3, y - 7.7) * 0.2);
  }, { ink: '#4a0c04' });
  add('holyfly', 1, (p) => {
    p.strand([[8, 1.8], [8, 5.4]], 2.8, GLASS, bar(-0.3));
    p.ellipse(8, 9.4, 4.4, 4.4, GLASS, (x, y) => 0.4 + 0.08 * (x - 8 - (y - 9.4)));
    p.within([GLASS], () => p.fill([[3, 8], [3, 8], [13, 8], [13, 8], [11.8, 12], [8, 13.4], [4.2, 12]], ROYAL, (x, y) => 0.6 + 0.08 * (x - 8) - 0.05 * (y - 9)));
    p.strand([[8, 1], [8, 2.6]], 2.4, CORK, 0.6);
  }, { ink: true, glints: () => [[6, 7, '#ffffff'], [10, 11, '#d0f4ff']] });
  add('knife', 1, (p) => {
    p.strand([[1.6, 8.5], [5.4, 8.5]], 2, LEATHER, (t, u) => 0.5 - 0.2 * u + (Math.floor(t * 4) % 2 ? 0.16 : -0.1));
    p.poly([[6.4, 6.8], [12, 7], [15, 8.5], [12, 10], [6.4, 10.2]], STEEL, (_x, y) => (y < 8.5 ? 0.95 : 0.48));
    p.strand([[6, 5.6], [6, 11.4]], 1.4, GOLD, (t) => 0.85 - t * 0.4);
  }, { ink: true });
  add('feather', 1, (p) => {
    // a harpy's quill dart, pointing right
    p.fill([[1, 5.4], [1, 5.4], [6, 4.6], [11.4, 7.8], [11.4, 7.8], [11.4, 9.2], [11.4, 9.2], [6, 12.4], [1, 11.6], [1, 11.6], [2.8, 8.5]], DUSK, (x, y) => 0.36 + (y < 8.5 ? 0.24 : 0) + 0.14 * Math.sin((x + Math.abs(y - 8.5) * 0.8) * 2.4));
    p.strand([[1.4, 8.5], [14.8, 8.5]], 1, BONE, (t) => 0.7 + t * 0.3);
    p.poly([[5, 4.4], [6.4, 4.6], [5.4, 7]], NICK, 0), p.poly([[4, 12.4], [5.4, 12.2], [4.4, 10]], NICK, 0);
  }, { ink: true });
  add('rock', 2, (p, _k, i) => {
    const pts: V[] = i ? [[3, 7], [7, 3.4], [12, 4.6], [13, 9.4], [9.4, 13], [4.4, 11.8]] : [[3.4, 5], [8, 2.8], [12.4, 5.8], [12.2, 10.6], [7.4, 12.8], [3, 10]], c: V = [8.6, 7];
    pts.forEach((a, j) => {
      const q = pts[(j + 1) % pts.length], mx = (a[0] + q[0]) / 2 - 8, my = (a[1] + q[1]) / 2 - 8;
      p.poly([a, q, c], STONE, 0.5 + mx * 0.05 - my * 0.075); // one plane to each side
    });
    p.crease([[5, 9.6], [7, 8.4], [6.8, 6.4]], 0.7, -0.3);
  }, { ink: true });
  add('hook', 1, (p) => {
    // Hookjaw's hook, pointing right: rust-brown iron with two bright points
    p.strand([[1.4, 8.5], [8.4, 8.5]], 2.4, IRON, bar(-0.3));
    p.strand([[7.6, 8.4], [10.6, 4.4], [14, 4.4], [14.6, 8]], (t) => 2.7 - t * 2, STEEL, (t, u) => 0.56 - 0.26 * u + t * 0.2);
    p.strand([[7.6, 8.6], [10, 12], [13, 13], [14.2, 10.8]], (t) => 2.5 - t * 1.9, STEEL, (t, u) => 0.42 - 0.2 * u + t * 0.25);
    p.dotAt(8, 8.5, 1.6, LEATHER, 0.55);
  }, { ink: true });
  add('hex', 4, (p, k, i) => {
    // a seal of violet light, its triangle turning inside its ring
    const a = (i / 4) * (TAU / 3) - Math.PI / 2, pulse = Math.sin((i / 4) * TAU) * 0.4;
    p.dotAt(8, 8, 5.4 + pulse, VIOLET, (x, y) => 0.12 + Math.max(0, Math.hypot(x - 8, y - 8) - 3.6) * 0.3);
    for (let j = 0; j < 3; j++) {
      const t0 = a + (j * TAU) / 3, t1 = t0 + TAU / 3;
      p.strand([[8 + Math.cos(t0) * 4.4, 8 + Math.sin(t0) * 4.4], [8 + Math.cos(t1) * 4.4, 8 + Math.sin(t1) * 4.4]], 1.1, VIOLET, 0.86);
      ray(p, t0, 5, 7.6, 1.7, VIOLET, 0.8, 0.5);
    }
    p.dotAt(8, 8, 1.5, VIOLET, 1);
  }, { rate: 2 });
  add('page', 3, (p, _k, i) => {
    // a torn leaf turning over
    const leaf: V[] = [[[3.6, 6], [12, 4.6], [12.6, 9.6], [4.2, 11.4]], [[5, 4], [10.4, 5.4], [10, 12], [6.4, 11]], [[7, 3.6], [9, 4.4], [9.4, 12.4], [6.8, 11.6]]][i] as V[];
    p.poly(leaf, PAPER, (x, y) => 0.72 + (x - 8) * 0.04 - (y - 8) * 0.03);
    if (i < 2) for (const y of [6.8, 8.6]) p.strand([[6, y + 0.3], [10 - i, y - 0.3 + i * 0.6]], 0.7, WOOD, 0.15); // lines of writing
  }, { ink: true });
  add('book', 2, (p, _k, i) => {
    if (!i) {
      p.poly([[3, 4.6], [12.4, 3.8], [13.4, 11], [4, 12]], BLOOD, (x, y) => 0.36 + (x - 8) * 0.03 - (y - 8) * 0.03);
      p.poly([[4, 10.6], [13.2, 9.8], [13.4, 11.2], [4.2, 12.2]], PAPER, (_x, y) => 0.7 + 0.2 * Math.sin(y * 9));
      p.strand([[3.4, 4.8], [4.2, 11.8]], 1.6, BLOOD, 0.18);
      p.poly([[7.4, 5.8], [10, 5.6], [10.3, 8.4], [7.7, 8.6]], GOLD, 0.66), p.dotAt(8.9, 7.1, 0.7, BLOOD, 0.3);
    } else {
      for (const s of [-1, 1]) {
        const X = (x: number) => 8 + s * x, l = s > 0 ? 0.12 : 0;
        p.fill([[X(0), 8.4], [X(0), 8.4], [X(3.6), 5], [X(7), 4.6], [X(7), 4.6], [X(7), 9.4], [X(7), 9.4], [X(3.6), 9.8], [X(0), 12.6], [X(0), 12.6]], BLOOD, 0.3 + l);
        p.fill([[X(0), 7.2], [X(0), 7.2], [X(3.4), 3.8], [X(6.4), 3.6], [X(6.4), 3.6], [X(6.4), 7.8], [X(6.4), 7.8], [X(3.4), 8.2], [X(0), 11.2], [X(0), 11.2]], PAPER, (x) => 0.62 + l - Math.max(0, 1.6 - Math.abs(x - 8)) * 0.2);
        for (const y of [5.6, 7]) p.strand([[X(2.4), y + 0.6], [X(5.2), y - 0.6]], 0.6, WOOD, 0.2);
      }
    }
  }, { ink: true });
  add('web', 2, (p, _k, i) => {
    const R = i ? 7.2 : 5.4;
    for (let j = 0; j < 7; j++) ray(p, (j * TAU) / 7 + i * 0.4, 1, R * (0.8 + noise(j + i * 9) * 0.3), 1.1, PEARL, 0.7, 0.42);
    for (const q of i ? [0.42, 0.74] : [0.6]) p.strand(Array.from({ length: 8 }, (_, j): V => [8 + Math.cos((j * TAU) / 7 + i * 0.4) * R * q, 8 + Math.sin((j * TAU) / 7 + i * 0.4) * R * q]), 0.75, PEARL, 0.55); // the ring threads
    p.ball(8, 8, 2.3, 2.1, PEARL, { base: 0.7, gain: 0.3 });
  });
  add('shock', 4, (p, _k, i) => {
    // a crest of violet force running along the ground, its teeth rising and falling
    p.strand([[0.4, 15.2], [15.6, 15.2]], 1.6, VIOLET, 0.42);
    for (let j = 0; j < 5; j++) {
      const h = 4.6 + 6.4 * Math.abs(Math.sin(j * 1.7 + (i / 4) * Math.PI)), x = 1.8 + j * 3.1;
      p.fill([[x - 1.8, 15.6], [x - 1.8, 15.6], [x - 0.3, 15.6 - h * 0.5], [x + 1.4, 15.6 - h], [x + 1.4, 15.6 - h], [x + 1.2, 15.6 - h * 0.45], [x + 1.8, 15.6], [x + 1.8, 15.6]], VIOLET, (_x, y) => 0.98 - ((15.6 - y) / h) * 0.55);
    }
  }, { rate: 2 });

  // ---- monsters' leavings
  add('tongueSeg', 1, (p) => {
    p.ellipse(8.5, 8.5, 3.7, 2.8, FLESH, dome(8.5, 8.5, 3.7, 2.8, 0.45, 0.5));
    p.crease([[5.6, 9], [11.4, 9]], 0.8, -0.2);
  }, { ink: true, glints: () => [[9, 6, '#ffd8d0']] });
  add('tongueTip', 1, (p) => {
    for (const s of [-1, 1]) p.strand([[8.4, 8.5 + s * 1.6], [8, 8.5 + s * 4.4], [5.6, 8.5 + s * 5.4]], (t) => 1.7 - t * 1.1, BONE, 0.72 - s * 0.14); // barbs swept back
    p.poly([[8, 5.6], [15, 8.5], [8, 11.4]], BONE, (_x, y) => (y < 8.5 ? 0.92 : 0.5));
    p.ellipse(5.6, 8.5, 4, 3.1, FLESH, dome(5.6, 8.5, 4, 3.1, 0.45, 0.5));
  }, { ink: true, glints: () => [[6, 6, '#ffd8d0']] });
  // a patch of a Frost Crawler's trail, glazed over the floor (bottom rows of the cell): a skin
  // of meltwater frozen as it ran, thick in the middle, with a ripple caught in it
  b.add('iceSlick', ...[0, 1].map((i) => {
    const f = new FormCanvas(16, 16);
    f.poly([[0, 12.6], [16, 12.6], [16, 16], [0, 16]], FROST, (x, y) => 0.42 + (y < 14 ? 0.22 : 0) + Math.sin((x + i * 5) * 0.8) * 0.1 - (y > 14 ? 0.14 : 0));
    // it stands a little proud of the floor, in low swells
    for (let k = 0; k < 3; k++) f.ball(2.5 + k * 5.5 + i * 2, 12.6, 2.6, 1.3, FROST, 0, 0.7);
    f.stroke(2 + i * 5, 12, 5 + i * 5, 12, FROST, 0.99); // light skating on it
    f.dot(11 - i * 6, 14, FROST, 0.99);
    // a frost flower
    const cx = 7 + i * 4;
    f.dot(cx, 10, FROST, 0.99);
    f.dot(cx - 1, 11, FROST, 0.8);
    f.dot(cx + 1, 11, FROST, 0.8);
    return f.resolve({ outline: false });
  }));
  // an icicle, point down (its root on row 0): three faces, frosted at the root
  add('icicle', 1, (p) => {
    p.poly([[4.4, 0], [7.4, 0], [8, 15], [6.2, 8.4]], FROST, 0.28);
    p.poly([[7.4, 0], [10.2, 0], [9.6, 7], [8, 15]], FROST, (_x, y) => 0.92 - y * 0.02);
    p.poly([[10.2, 0], [11.8, 0], [9.8, 8], [8, 15], [9.6, 7]], FROST, 0.5);
    p.fill([[3.6, 0], [3.6, 0], [12.4, 0], [12.4, 0], [11.4, 2.4], [9.4, 1.6], [7.6, 3], [5.6, 1.8], [4.4, 2.6]], SNOW, 0.85);
  }, { ink: true, glints: () => [[8, 5, '#ffffff'], [8, 6, '#ffffff']] });
  // a strand of spider silk: stretched to length in game (Sprite mesh scale)
  const silk = b.canvas();
  for (let y = 0; y < 16; y++) silk.set(8, y, hex(y % 5 === 2 ? '#ffffff' : '#d0d0cc'));
  b.add('silk', silk);
  return b;
}

// ------------------------------------------------------------ what the relics put around her

/**
 * Bigger effects worn by the hero: the Duskwing Shroud's wings while gliding, the Ashglass
 * Ward's shield bubble, the raised shield. 48x48 cells, anchored at the center.
 */
export function buildRelicFxSheet(): SheetBuilder {
  const b = new SheetBuilder(48, 48, 24, 24);
  b.add('wings', ...[0, 1, 2, 3, 4, 5].map((i) => mothWings(Math.sin((i / 6) * TAU))));
  b.add('bubble', ...Array.from({ length: 8 }, (_, i) => bubble(21, i / 8, [hex('#4a74c4'), hex('#7ab0f0'), hex('#b0dcff'), hex('#ffffff')], 5)));
  // a Gloomcaster's hex bubble, holding her whip: violet glass with a sheen sliding round it
  b.smooth('hexBubble', 2, ...Array.from({ length: 8 }, (_, i) => bubble(12, i / 8, [hex('#5a2c9a'), hex('#a070f0'), hex('#f0a8e8'), hex('#ffe8ff')], 3)));
  // the raised shield, seen from the side: a narrow face held out in front of her.
  // Frame 0: held level. Frame 1: aimed up and forward, its top leaning back over her head (\ when
  // facing right). Frame 2: held flat overhead.
  for (const [look, paint] of Object.entries(SHIELDS))
    b.add(`shield_${look}`, ...[0, -0.75, -Math.PI / 2].map((angle) => sprite(48, 48, (p) => {
      paint(p);
      if (angle) p.turn(24, 24, angle);
      p.light(null, (x, y, l) => l + (x - 24) * 0.012 - (y - 24) * 0.012); // the light stays put as it turns
    })));
  b.add('iceBlock', ...[0, 1, 2].map(iceBlock));
  return b;
}

/**
 * Moth wings spread behind the shoulders (art faces right, wings trail back-left). A wing is a
 * fan of ribs with dusty skin hung between them, scalloped along its hem. `flap` -1..1.
 */
function mothWings(flap: number): PixelCanvas {
  return sprite(48, 48, (p) => {
    const at: V = [28, 20];
    /** `ribs`: [degrees, length] from the leading edge round to the last; 180 = straight back. */
    const fan = (ribs: V[], l: number, spread: number) => {
      const tips = ribs.map(([d, r], i): V => {
        const a = ((d + flap * 11 * spread * (1 - (i / ribs.length) * 0.5)) * Math.PI) / 180;
        return [at[0] + Math.cos(a) * r, at[1] + Math.sin(a) * r];
      });
      const hem: V[] = [];
      tips.forEach((t, i) => {
        hem.push(t, t);
        const n = tips[i + 1];
        if (n) hem.push([(t[0] + n[0]) / 2 * 0.86 + at[0] * 0.14, (t[1] + n[1]) / 2 * 0.86 + at[1] * 0.14]);
      });
      p.fill([at, at, ...hem], DUSK, (x, y) => {
        const d = Math.hypot(x - at[0], y - at[1]);
        return l - 0.1 + (d > 15 ? 0.16 : 0) - (d > 18.5 && d < 20 ? 0.2 : 0); // a pale border with a dark thread in it
      });
      tips.forEach((t, i) => p.strand([at, [(at[0] + t[0]) / 2, (at[1] + t[1]) / 2 - (i ? 0.4 : 1.6)], t], (k) => (i ? 1.1 : 2.1) - k * (i ? 0.4 : 1.1), DUSK, i ? l - 0.34 : l + 0.32));
      return tips;
    };
    fan([[222, 25], [207, 25], [193, 23], [180, 19]], 0.26, 0.8); // the far wing
    p.group(() => fan([[158, 17], [143, 21], [127, 21], [112, 16]], 0.46, 0.4), { dx: 0, dy: 1, blur: 1, dark: 0.3 }); // the hind wing
    p.group(() => {
      const t = fan([[212, 27], [197, 27.5], [183, 26], [169, 22], [156, 16]], 0.66, 1);
      const ex = at[0] + (t[1][0] + t[2][0] - at[0] * 2) * 0.31, ey = at[1] + (t[1][1] + t[2][1] - at[1] * 2) * 0.31; // the eye spot
      p.dotAt(ex, ey, 2.7, CHAR, 0.15), p.dotAt(ex, ey, 2.1, GOLD, 0.72), p.dotAt(ex, ey, 1.05, CHAR, 0);
    }, { dx: 0, dy: 1.6, blur: 1.4, dark: 0.35 });
  });
}

/** A bubble's rim of light: bright arcs slide round it as `k` runs 0..1. `c` = dark to light. */
function bubble(r: number, k: number, c: ReturnType<typeof hex>[], motes: number): PixelCanvas {
  const p = new PixelCanvas(48, 48);
  for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) {
    const dx = x + 0.5 - 24, dy = y + 0.5 - 24, a = Math.atan2(dy, dx);
    const R = r + Math.sin(a * 3 + k * TAU) * 0.45, d = R - Math.hypot(dx, dy); // the skin wobbles
    const lit = Math.max(0, Math.cos(a - k * TAU)) ** 3 + Math.max(0, Math.cos(a - k * TAU - 2.6)) ** 6 * 0.7, wide = 1 + lit * r * 0.09;
    if (d < 0 || d > wide + 1) continue;
    if (d < 1) p.set(x, y, c[lit > 0.7 ? 3 : lit > 0.25 ? 2 : 1]);
    else if (d < wide) p.set(x, y, c[lit > 0.75 ? 2 : 1]);
    else if (lit > 0.1 || (x + y) % 2) p.set(x, y, c[0]);
  }
  // the window of light every bubble carries, at the upper right, and a small one across from it
  for (let j = 0; j < Math.round(r * 0.42); j++) {
    const a = -0.95 + (j / (r * 0.42)) * 0.62;
    for (const q of r > 15 ? [0.8, 0.75] : [0.72]) p.set(24 + Math.cos(a) * r * q, 24 + Math.sin(a) * r * q, c[3]);
  }
  p.set(24 - r * 0.55, 24 + r * 0.55, c[2]);
  // motes drifting up inside
  for (let j = 0; j < motes; j++) {
    const up = (k + j / motes) % 1, x = 24 + Math.sin(j * 2.4 + up * 4) * r * 0.55, y = 24 + r * (0.6 - up * 1.2);
    p.set(x, y, c[up > 0.75 ? 1 : 2]);
    if (j % 2 && up < 0.6) p.set(x, y + 1, c[1]);
  }
  return p;
}

/** The shields edge on, about 8x24, drawn around the middle of a 48x48 cell. */
const SHIELDS: Record<string, (p: Painter) => void> = {
  wood: (p) => {
    p.ellipse(24, 24, 4.4, 10.8, IRON, (x) => 0.56 + (x - 24) * 0.06);
    p.ellipse(23.7, 24, 3.2, 9.4, WOOD, (x, y) => 0.5 + (x - 24) * 0.05 + 0.07 * Math.sin(y * 1.9) - (Math.abs(x - 23.6) < 0.4 ? 0.26 : 0));
    for (const y of [15, 19, 29, 33]) p.dotAt(27.3, y, 0.55, STEEL, 0.95);
    p.ball(25.6, 24, 2.3, 2.9, IRON, { base: 0.62 }); // the boss stands out in front
  },
  iron: (p) => {
    p.fill([[20.4, 13.4], [20.4, 13.4], [27.6, 12.8], [27.6, 12.8], [28.8, 20], [28, 27], [24.6, 35.6], [24.6, 35.6], [21, 28], [20, 20]], STEEL, (x) => 0.46 + (x - 24) * 0.05);
    p.fill([[21.6, 15], [21.6, 15], [26.6, 14.6], [26.6, 14.6], [27.6, 20.4], [26.8, 26.6], [24.5, 32.6], [24.5, 32.6], [22, 27], [21.2, 20]], BLOOD, (x) => 0.36 + (x - 24) * 0.07);
    p.strand([[25.2, 15], [26, 21], [24.8, 32]], 1.6, STEEL, 0.86);
  },
  bone: (p) => {
    p.fill([[20, 13], [20, 13], [24, 11.8], [28, 13], [28, 13], [28.4, 33], [28.4, 33], [24, 36.2], [19.6, 33], [19.6, 33]], IRON, (x) => 0.36 + (x - 24) * 0.05 + (x > 27 || x < 20.8 ? 0.2 : 0));
    p.ball(24.8, 20, 3, 3.2, BONE, { base: 0.6 }), p.poly([[23.2, 22], [27, 22], [26.4, 25], [23.8, 25]], BONE, 0.66);
    p.dotAt(24, 20.4, 0.9, CHAR, 0), p.dotAt(26.6, 20.4, 0.9, CHAR, 0);
    for (const y of [27.6, 30.6]) p.strand([[21.2, y], [27.4, y]], 1.2, BONE, (t) => 0.5 + t * 0.35);
  },
  ash: (p) => {
    p.fill([[24.4, 11.8], [24.4, 11.8], [28.4, 15.4], [28.4, 15.4], [27.6, 27], [24.4, 36.2], [24.4, 36.2], [21, 27], [20, 15.4], [20, 15.4]], CHAR, (x) => (x > 24.6 ? 0.66 : 0.4));
    for (const pts of [[[24.6, 13.6], [24, 20], [25, 27], [24.4, 34]], [[24.2, 20], [22.4, 18.4], [21.2, 18.6]], [[24.4, 21], [26.4, 19], [27.8, 19]], [[24.9, 27], [26.4, 27.6]]] as V[][]) p.strand(pts, (t) => 1.5 - t * 0.5, EMBER, (t) => 0.9 - t * 0.35);
    p.dotAt(24.4, 21, 1.4, IN_FLAME, 0.95);
  },
};

/** A block of ice around a frozen hero (Frost Crawler trails): whole, cracked, about to burst. */
function iceBlock(crack: number): PixelCanvas {
  return sprite(48, 48, (p) => {
    // big flat faces, as if hewn: the light one looks up and to the right
    p.poly([[11, 12], [17, 4.6], [31, 4], [37.4, 10.4], [38, 44.4], [10.4, 44.4]], RIME, 0.42);
    p.poly([[17, 4.6], [31, 4], [28, 10.6], [19, 11.4]], RIME, 0.86);
    p.poly([[31, 4], [37.4, 10.4], [33.4, 16], [28, 10.6]], RIME, 0.7);
    p.poly([[37.4, 10.4], [38, 44.4], [33.6, 40.6], [33.4, 16]], RIME, 0.54);
    p.poly([[11, 12], [17, 4.6], [19, 11.4], [15, 19]], RIME, 0.6);
    p.poly([[11, 12], [15, 19], [14.6, 39.4], [10.4, 44.4]], RIME, 0.26);
    p.poly([[10.4, 44.4], [14.6, 39.4], [33.6, 40.6], [38, 44.4]], RIME, 0.2);
    // long glints, and air caught inside
    p.crease([[31, 16], [23, 36]], 1.8, 0.4), p.crease([[27.6, 15], [22, 29]], 0.9, 0.35);
    for (const [x, y, r] of [[18, 34, 1], [20, 37, 0.7], [29.6, 33, 0.9], [18.4, 24, 0.7]]) p.dotAt(x, y, r, RIME, 0.86);
    // icicles round the foot
    for (let i = 0; i < 6; i++) p.poly([[9.4 + i * 5, 44.6], [11.6 + i * 5, 41 - (i % 2) * 2.4], [14 + i * 5, 44.6]], RIME, i % 2 ? 0.8 : 0.62);
    // cracks spreading from the middle as she struggles
    const cracks: V[][] = [[[24, 22], [27, 18.4], [29, 14]], [[24, 22], [21, 25.4], [19, 31]], [[29, 14], [33, 12.6], [35, 9]], [[24, 22], [29, 24], [34, 28.6]], [[19, 31], [15.4, 32.4], [12, 36]], [[24, 22], [22.4, 15], [21, 7]], [[29, 24], [30, 31], [28, 39]]];
    for (const c of cracks.slice(0, [0, 2, 7][crack])) p.strand(c.flatMap((q): V[] => [q, q]), 1.5, RIME, 0.1), p.strand(c.map(([x, y]): V => [x + 0.7, y - 0.4]), 0.9, RIME, 1);
  }, [], hex('#0e2440'));
}

// ------------------------------------------------------------ rings of sound

/**
 * The ring of sound a Bell Wraith's toll sends out around it: big frames (128x128, centered)
 * that grow from a tight ring to a faint wide one.
 */
export const RING_RADII = [10, 20, 30, 40, 48, 54];
export function buildRingSheet(): SheetBuilder {
  const b = new SheetBuilder(128, 128, 64, 64);
  const [glow, mid, edge, white] = [hex('#5a3cb0'), hex('#9478ec'), hex('#cdb8ff'), hex('#ffffff')];
  b.add('ring', ...RING_RADII.map((r, i) => {
    const p = b.canvas(), w = 7 - i * 0.6;
    for (let y = 0; y < 128; y++)
      for (let x = 0; x < 128; x++) {
        const dx = x + 0.5 - 64, dy = y + 0.5 - 64, a = Math.atan2(dy, dx), d = r - Math.hypot(dx, dy);
        // the ring hums: its inner edge ripples, and it breaks up as it spreads
        const swell = w * (0.72 + 0.28 * Math.sin(a * 14 + i * 1.7)), torn = i > 3 && Math.sin(a * 9 + i * 2.1) > 1.5 - i * 0.16;
        if (d > 0 && d < swell && !torn) p.set(x, y, d < 1.1 ? white : d < swell * 0.42 ? edge : d < swell * 0.75 ? mid : glow);
        // two fainter echoes following it out
        else for (const [back, arcs] of [[w + 4, 10], [w + 9, 7]]) if (i > 0 && r > back + 4 && Math.abs(d - back) < 0.6 && Math.sin(a * arcs - i * 0.9) > 0.1) p.set(x, y, back < w + 5 ? mid : glow);
      }
    return p;
  }));
  return b;
}

// ------------------------------------------------------------ fire

/** Tall flame for holy water fire and the wyrm's burning breath. Its foot is at the bottom of the cell. */
export function buildFireSheet(): SheetBuilder {
  const b = new SheetBuilder(16, 32, 8, 31);
  const N = 8;
  const burn = (outer: Ramp, inner: Ramp, seed: number) => Array.from({ length: N }, (_, i) => sprite(16, 32, (p) => {
    const t = i / N;
    // scraps of flame that tear off the top and rise, shrinking
    for (let j = 0; j < 3; j++) {
      const k = (t + j / 3) % 1, s = (1 - k) * 1.7, x = 8 + Math.sin(k * 5 + j * 2.3 + seed) * 3, y = 14 - k * 12;
      if (s > 0.45) p.fill([[x, y + s], [x - s * 0.7, y], [x + 0.3, y - s * 1.5], [x + 0.3, y - s * 1.5], [x + s * 0.7, y]], outer, 0.75 - k * 0.4);
    }
    // two tongues at the sides, out of step with the big one
    flame(p, 8, 32.4, 9.4, 25 + 2 * Math.sin(t * TAU + seed), t, outer, inner);
    flame(p, 3.7, 32.4, 5.6, 14 + 3.4 * Math.sin((t + 0.3) * TAU), (t + 0.35) % 1, outer, inner);
    flame(p, 12.3, 32.4, 5.6, 16.4 + 3.4 * Math.sin((t + 0.75) * TAU), (t + 0.7) % 1, outer, inner);
  }, [], null));
  b.smooth('holyfire', 2, ...burn(HOLY, HOLY_IN, 0));
  b.smooth('fire', 2, ...burn(EMBER, IN_FLAME, 1.4));
  return b;
}
