// Art for the 0.18.0 expansion: the Temple Asp, the storybook figures the Head Archivist
// writes into his room, and the bosses' dialogue portraits. (The bosses themselves have
// a file each: art_lockwyrm, art_stonebride, art_rimehide, art_colossus, art_archivist.)
// Everything faces right, like the rest of the art.
import { PixelCanvas, SheetBuilder, hex, RGBA, mix } from './pixel';
import { FormCanvas, made, ramp, Ramp, V } from './form';

const INK = hex('#0c0810');
const WHITE = hex('#f4f0e4');

/** A limb or body drawn as a line that changes thickness from r0 to r1. */
function taper(p: PixelCanvas, x0: number, y0: number, x1: number, y1: number, r0: number, r1: number, c: RGBA) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)) + 1;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    p.circle(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r0 + (r1 - r0) * t, c);
  }
}

// ---------------------------------------------------------------- Temple Asp

const ASP = made('scales', '#04221c', '#0e4030', '#1f6a34', '#4c983a', '#94c850', '#e0f090');
const DARK_GREEN = ramp('#04100e', '#0a2018');
const ASP_BELLY = ramp('#7a5a2c', '#c89c4c', '#f2d880', '#fff8cc');
const ASP_MOUTH = ramp('#3a0418', '#840e28', '#d83848', '#ff8a7c');
const ASP_EYE = ramp('#a04008', '#ffc020', '#fff4a0');
const FANG = ramp('#a8a498', '#fffbe8');
const ASP_HEAD = {
  shut: ['...bcd.....', '.bcdeeed...', 'bcdeeeeeed.', 'bcdegxdeeed', 'abcdddddcxx', '.abyyyyyyy.', '..zyyyyyz..'],
  open: ['...bcde....', '.bcdeeeeed.', 'bcdegxeeeee', 'abcdrrrrdcd', '.abrrRtrrt.', '..arRRt.t..', '..zyRRr....', '...zyyyyy..'],
};

/**
 * A cobra of the temple: banded scales, a gold-bellied hood that spreads when it rears. 56x48
 * cell, anchored at the bottom middle. `slither` is a loop; the other poses are single frames.
 */
export function buildSerpentSheet(): SheetBuilder {
  const b = new SheetBuilder(56, 48, 28, 47);
  /** `wave`: phase of the slither. `up`: how high the neck is raised (0 flat .. 1 reared). `reach`: head thrown forward. */
  const draw = (wave: number, up: number, reach = 0, mouth = false) => {
    const f = new FormCanvas(56, 48);
    f.clipY = 46;
    // the body along the floor: a wave from the tail to the neck, and the far bends of it
    // dimmer, so it reads as coils lying across each other
    const body: V[] = [];
    for (let i = 0; i <= 24; i++) {
      const u = i / 24, x = 3 + u * 28 + Math.cos(u * 11 + wave) * 1.6 * (1 - u);
      body.push([x, 43.4 - (0.5 + 0.5 * Math.sin(u * 11 + wave)) * 5 * Math.sin(Math.min(1, u * 1.4) * Math.PI * 0.8)]);
    }
    for (let i = 1; i <= 24; i++) {
      const r = 0.7 + (i / 24) * 2.7, down = body[i][1] - body[i - 1][1];
      if (i % 6 === 1) f.next();
      f.limb(...body[i - 1], ...body[i], r - 0.1, r, ASP, 1, () => (i % 4 < 2 ? 0.02 : -0.2) + (down > 0.4 ? -0.08 : 0));
    }
    // the neck rising out of it in an S, and the head
    const n0 = body[24], hx = 34 + reach * 12 - up * 4, hy = 40 - up * 21;
    const neck: V[] = [n0, [n0[0] + 4 + up * 1.5, n0[1] - 1 - up * 4], [hx - 4 - up * 2, (n0[1] + hy) / 2 - up * 2], [hx - 1.5, hy + 1]];
    f.next();
    f.tube(neck, 3.4, 2.6, ASP);
    if (up > 0.4) {
      // the hood, spread, a mark like an eye on it
      const cx = hx - 2.2, cy = hy + 5.4;
      f.next();
      f.ball(cx, cy, 3.4 + up * 2, 6, ASP, 0.1);
      f.next();
      f.ball(cx + 1.6, cy + 0.4, 2 + up, 5, ASP_BELLY, 0.1, 0.8);
      for (let k = 0; k < 4; k++) f.groove(cx - 0.6, cy - 3 + k * 2.4, cx + 4.4, cy - 3.4 + k * 2.4, -0.24);
      f.dot(cx - 2.6, cy - 1, ASP_EYE, 0.6);
      f.dot(cx - 2.6, cy, DARK_GREEN, 0);
    } else {
      f.next();
      f.tube(neck.map(([x, y]): V => [x + 0.6, y + 1.8]), 1.1, 1, ASP_BELLY, 0.7);
    }
    f.next();
    const key: Record<string, [Ramp, number]> = { g: [ASP_EYE, 0.7], x: [DARK_GREEN, 0], y: [ASP_BELLY, 0.65], z: [ASP_BELLY, 0.3], r: [ASP_MOUTH, 0.35], R: [ASP_MOUTH, 0.7], t: [FANG, 0.9] };
    'abcde'.split('').forEach((c, i) => (key[c] = [ASP, (i + 1) / 6]));
    f.stamp(mouth ? ASP_HEAD.open : ASP_HEAD.shut, key, hx, hy, 3, 3);
    if (!mouth && Math.sin(wave * 2) > -0.4) {
      // a flick of its tongue
      f.stroke(hx + 8, hy + 1, hx + 11, hy + 2, ASP_MOUTH, 0.7);
      f.dot(hx + 12, hy + 1, ASP_MOUTH, 0.7);
      f.dot(hx + 12, hy + 3, ASP_MOUTH, 0.7);
    }
    return f.resolve({ contour: 0.16 });
  };
  b.add('slither', ...Array.from({ length: 8 }, (_, i) => draw((i / 8) * Math.PI * 2, 0.15 + 0.05 * Math.sin((i / 8) * Math.PI * 2))));
  b.add('coil', draw(0, 0.5, -0.4));
  b.add('strike', draw(2, 0.1, 1, true));
  b.add('rear', draw(1, 1, 0, true));
  return b;
}

// ---------------------------------------------------------------- storybook figures
