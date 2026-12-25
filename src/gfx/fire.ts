// Fire for the big form-shaded puppets: tongues of flame, and a crust that splits over embers.
// Both are driven by a loop's clock (0..1, once round per animation), so a cycle closes on itself.
import { FormCanvas, ramp, Ramp, strand, V } from './form';

export const FIRE = ramp('#5a0c04', '#a82408', '#f05010', '#ff9a24', '#ffd860', '#fffbd8');

const hash = (x: number, y: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

/**
 * Tongues of flame standing along the line a-b: `n` of them, about `len` long, each licking on
 * its own beat. `back` leans them that many degrees to the left (the wind of running right).
 */
export function flames(f: FormCanvas, a: V, b: V, n: number, len: number, wide: number, o: { clock: number; seed: number; back?: number; mat?: Ramp }) {
  const mat = o.mat || FIRE;
  for (let i = 0; i < n; i++) {
    const h = hash(i + o.seed, o.seed * 3), u = n > 1 ? i / (n - 1) : 0.5, p: V = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    const l = len * (0.62 + h * 0.5 + Math.sin((o.clock + h) * Math.PI * 2) * 0.16);
    const st = strand(p, -96 - (o.back || 0) - h * 22, 5, l / 5, -22 + h * 16, 24, o.clock + h);
    f.next();
    for (let j = 0; j < 5; j++) f.limb(...st[j], ...st[j + 1], wide * (1 - j * 0.19), wide * (0.82 - j * 0.19), mat, 0.5, () => 0.1 - j * 0.15);
    f.limb(...st[0], ...st[2], wide * 0.5, 0.4, mat, 0.3, () => 0.26); // its white heart
  }
}

/**
 * The crust splitting over the fire: the edges between scattered cells, wherever something is
 * already drawn inside the ellipse. Pinned to its center, so the cracks ride with the body.
 * `heat` (about 1) is how much of it glows; the rest is only dark seams.
 */
export function cracks(f: FormCanvas, cx: number, cy: number, rx: number, ry: number, seed: number, heat: number) {
  const C = 7; // a flake of crust, in pixels
  const X = Math.round(cx), Y = Math.round(cy);
  f.next();
  for (let y = -Math.ceil(ry); y <= ry; y++)
    for (let x = -Math.ceil(rx); x <= rx; x++) {
      const q = (x / rx) ** 2 + (y / ry) ** 2;
      if (q > 1 || !f.filled(X + x, Y + y) || !f.filled(X + x - 1, Y + y - 1) || !f.filled(X + x, Y + y + 2)) continue;
      // (the grid is bent, so the flakes are not all one size)
      const u = (x + Math.sin(y * 0.31 + seed) * 2.6) / C + 40 + seed * 9, v = (y + Math.sin(x * 0.23 + seed * 2) * 3) / (C * 1.25) + 40, gu = Math.floor(u), gv = Math.floor(v);
      let d1 = 9, d2 = 9;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const D = Math.hypot(gu + i + hash(gu + i, gv + j) - u, gv + j + hash(gv + j + 7, gu + i) - v);
        if (D < d1) d2 = d1, d1 = D;
        else if (D < d2) d2 = D;
      }
      const gap = d2 - d1, hot = heat * (0.62 + 0.42 * Math.sin(x * 0.21 + seed * 1.7) * Math.cos(y * 0.17 + seed)) * (1.08 - q * 0.8);
      if (gap < 0.05 + hot * 0.12 && hot > 0.3) f.dot(X + x, Y + y, FIRE, Math.min(0.92, hot * 0.75 + (0.1 - gap) * 1.8));
      else if (gap < 0.2) f.groove(X + x, Y + y, X + x, Y + y, -0.2);
      else if (gap < 0.34) f.groove(X + x, Y + y, X + x, Y + y, 0.07); // the lifted lip of a flake
    }
}
