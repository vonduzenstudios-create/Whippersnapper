// The portrait painter: how the big dialogue faces are drawn (0.37.0).
//
// PixelCanvas paints pixels and FormCanvas paints shaded volumes, both one screen pixel at a
// time. A face needs finer drawing than that: an eyelid is thinner than a pixel. So a Painter
// works on a grid SS times finer than the picture, with smooth curves, and `resolve` boils
// that down to pixels at the end:
//   - every fine point remembers its material (a Ramp) and its light, 0..1, as in form.ts
//   - a pixel that is all one material gets one clean tone of that ramp, so surfaces stay
//     flat-banded like the rest of the game's art
//   - a pixel that two materials share gets a blend, which is the "anti-aliasing by hand" a
//     pixel artist puts on the inside edges of a face
// Light is painted on like airbrush (`shade`), and a `group` can drop a soft shadow on
// whatever is under it (a fringe on a forehead), which is most of what makes a face look solid.
import { PixelCanvas, RGBA, hex, mix } from './pixel';
import { Ramp, V } from './form';

const SS = 4;
const MISS = 9; // a point no stroke has touched
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** A repeatable random number 0..1. */
export const noise = (n: number) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};

/** Light on a shape: one number, or a function of the point (in picture pixels). */
export type Light = number | ((x: number, y: number) => number);

/** A smooth curve through points. Give a point twice to make a corner there. */
export function curve(pts: V[], closed = false, steps = 10): V[] {
  const out: V[] = [], n = pts.length, at = (i: number) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    for (let s = 0; s < steps; s++) {
      const t = s / steps, t2 = t * t, t3 = t2 * t;
      const k = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3);
      out.push([k(0), k(1)]);
    }
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}

export interface Cast {
  /** How far the shadow falls, how soft it is (pixels), and how dark. */
  dx: number;
  dy: number;
  blur: number;
  dark: number;
}

export class Painter {
  private W: number;
  private H: number;
  private mat: Uint8Array; // ramp number + 1 (0 = empty)
  private lit: Float32Array;
  private ramps: Ramp[] = [];
  // scratch space for strands: where along and across the stroke each touched point is
  private bestT: Float32Array;
  private bestU: Float32Array;
  private touched: Int32Array;
  private tints: { cx: number; cy: number; rx: number; ry: number; c: RGBA; by: number; mats?: Ramp[] }[] = [];
  /** Fills and strands only land where one of these materials already is (null = anywhere). */
  only: Ramp[] | null = null;
  /** `ox`: everything is drawn this many pixels further right. */
  constructor(public w: number, public h: number, private ox = 0) {
    this.W = w * SS;
    this.H = h * SS;
    this.mat = new Uint8Array(this.W * this.H);
    this.lit = new Float32Array(this.W * this.H);
    this.bestT = new Float32Array(this.W * this.H);
    this.bestU = new Float32Array(this.W * this.H).fill(MISS);
    this.touched = new Int32Array(this.W * this.H);
  }
  private id(r: Ramp) {
    let i = this.ramps.indexOf(r);
    if (i < 0) i = this.ramps.push(r) - 1;
    return i + 1;
  }
  private allowed(i: number, only = this.only) {
    return !only || (this.mat[i] > 0 && only.includes(this.ramps[this.mat[i] - 1]));
  }
  /** Paint only inside these materials while `fn` runs. */
  within(mats: Ramp[], fn: () => void) {
    const was = this.only;
    this.only = mats;
    fn();
    this.only = was;
  }

  // ------------------------------------------------------------ shapes

  /** Every fine point inside a closed outline. */
  private scan(poly: V[], hit: (i: number, x: number, y: number) => void) {
    let y0 = Infinity, y1 = -Infinity;
    for (const p of poly) y0 = Math.min(y0, p[1]), y1 = Math.max(y1, p[1]);
    for (let Y = Math.max(0, Math.floor(y0 * SS)); Y <= Math.min(this.H - 1, Math.ceil(y1 * SS)); Y++) {
      const y = (Y + 0.5) / SS, xs: number[] = [];
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i], b = poly[(i + 1) % poly.length];
        if (a[1] <= y !== b[1] <= y) xs.push(a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      }
      xs.sort((p, q) => p - q);
      for (let k = 0; k + 1 < xs.length; k += 2)
        for (let X = Math.max(0, Math.ceil((xs[k] + this.ox) * SS - 0.5)); X < Math.min(this.W, (xs[k + 1] + this.ox) * SS - 0.5); X++) hit(Y * this.W + X, (X + 0.5) / SS - this.ox, y);
    }
  }
  /** A smooth closed shape through these points (a doubled point is a corner). */
  fill(pts: V[], r: Ramp, light: Light) {
    const m = this.id(r);
    this.scan(curve(pts, true), (i, x, y) => {
      if (!this.allowed(i)) return;
      this.mat[i] = m;
      this.lit[i] = typeof light === 'number' ? light : light(x, y);
    });
  }
  /** The same with straight edges. */
  poly(pts: V[], r: Ramp, light: Light) {
    this.fill(pts.flatMap((p): V[] => [p, p]), r, light);
  }
  ellipse(cx: number, cy: number, rx: number, ry: number, r: Ramp, light: Light, rot = 0) {
    const c = Math.cos(rot), s = Math.sin(rot);
    this.fill(Array.from({ length: 12 }, (_, i): V => {
      const a = (i / 12) * Math.PI * 2, x = Math.cos(a) * rx, y = Math.sin(a) * ry;
      return [cx + x * c - y * s, cy + x * s + y * c];
    }), r, light);
  }
  /** A ball lit from `L` (toward the light). */
  ball(cx: number, cy: number, rx: number, ry: number, r: Ramp, o: { L?: [number, number, number]; gain?: number; base?: number } = {}) {
    const [lx, ly, lz] = o.L || [0.5, -0.62, 0.6], g = o.gain ?? 0.5, b = o.base ?? 0.5;
    this.ellipse(cx, cy, rx, ry, r, (x, y) => {
      const u = (x - cx) / rx, v = (y - cy) / ry, z = Math.sqrt(Math.max(0, 1 - u * u - v * v));
      const d = u * lx + v * ly + z * lz;
      return b + g * d + (d < -0.35 ? (-d - 0.35) * 0.35 : 0);
    });
  }
  /**
   * A stroke along a smooth curve, `width(t)` wide in pixels (t = 0 at its start, 1 at its end).
   * `light(t, u, x, y)`: u runs -1..1 across it, from its left edge to its right.
   */
  strand(pts: V[], width: number | ((t: number) => number), r: Ramp, light: number | ((t: number, u: number, x: number, y: number) => number)) {
    const ox = this.ox, c = pts.length > 2 ? curve(pts) : pts, m = this.id(r), wf = typeof width === 'number' ? () => width : width;
    const len = [0];
    for (let i = 1; i < c.length; i++) len.push(len[i - 1] + Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]));
    const L = len[len.length - 1] || 1;
    // the best (most central) hit on each point, so bends don't show a seam
    const { bestT, bestU, touched } = this;
    let hits = 0;
    for (let i = 1; i < c.length; i++) {
      const [ax, ay] = c[i - 1], dx = c[i][0] - ax, dy = c[i][1] - ay, l2 = dx * dx + dy * dy || 1e-6, ln = Math.sqrt(l2);
      const R = Math.max(wf(len[i - 1] / L), wf(len[i] / L)) / 2 + 0.3;
      const x0 = Math.max(0, Math.floor((Math.min(ax, c[i][0]) - R + ox) * SS)), x1 = Math.min(this.W - 1, Math.ceil((Math.max(ax, c[i][0]) + R + ox) * SS));
      const y0 = Math.max(0, Math.floor((Math.min(ay, c[i][1]) - R) * SS)), y1 = Math.min(this.H - 1, Math.ceil((Math.max(ay, c[i][1]) + R) * SS));
      for (let Y = y0; Y <= y1; Y++)
        for (let X = x0; X <= x1; X++) {
          const x = (X + 0.5) / SS - ox - ax, y = (Y + 0.5) / SS - ay, k = clamp01((x * dx + y * dy) / l2);
          const d = Math.hypot(x - dx * k, y - dy * k), t = (len[i - 1] + ln * k) / L, hw = wf(t) / 2;
          if (d > hw) continue;
          const q = d / (hw || 1), j = Y * this.W + X;
          if (bestU[j] === MISS) touched[hits++] = j;
          else if (q >= Math.abs(bestU[j])) continue;
          bestT[j] = t;
          bestU[j] = x * -dy + y * dx > 0 ? q : -q;
        }
    }
    for (let k = 0; k < hits; k++) {
      const j = touched[k], t = bestT[j], u = bestU[j];
      bestU[j] = MISS;
      if (!this.allowed(j)) continue;
      this.mat[j] = m;
      this.lit[j] = typeof light === 'number' ? light : light(t, u, ((j % this.W) + 0.5) / SS - ox, (Math.floor(j / this.W) + 0.5) / SS);
    }
  }

  // ------------------------------------------------------------ light

  /** Airbrush: add `by` light in a soft oval (full in the middle, nothing at its edge). */
  shade(cx: number, cy: number, rx: number, ry: number, by: number, mats?: Ramp[], rot = 0) {
    const c = Math.cos(rot), s = Math.sin(rot), R = Math.max(rx, ry);
    for (let Y = Math.max(0, Math.floor((cy - R) * SS)); Y <= Math.min(this.H - 1, (cy + R) * SS); Y++)
      for (let X = Math.max(0, Math.floor((cx - R + this.ox) * SS)); X <= Math.min(this.W - 1, (cx + R + this.ox) * SS); X++) {
        const i = Y * this.W + X;
        if (!this.mat[i] || !this.allowed(i, mats || null)) continue;
        const x = (X + 0.5) / SS - this.ox - cx, y = (Y + 0.5) / SS - cy, u = (x * c + y * s) / rx, v = (-x * s + y * c) / ry, q = 1 - u * u - v * v;
        if (q > 0) this.lit[i] += by * q * q;
      }
  }
  /** A round spot `r` pixels wide each way. */
  dotAt(x: number, y: number, r: number, m: Ramp, light: Light) {
    this.ellipse(x, y, r, r, m, light);
  }
  /** Airbrush a color over some materials (a blush, the glow of a lamp): `by` = how strongly, in the middle. */
  tint(cx: number, cy: number, rx: number, ry: number, r: Ramp, by: number, mats?: Ramp[]) {
    this.tints.push({ cx, cy, rx, ry, c: r[0], by, mats });
  }
  /** Change the light everywhere on some materials. */
  light(mats: Ramp[] | null, fn: (x: number, y: number, l: number) => number) {
    for (let i = 0; i < this.mat.length; i++) if (this.mat[i] && this.allowed(i, mats)) this.lit[i] = fn(((i % this.W) + 0.5) / SS - this.ox, (Math.floor(i / this.W) + 0.5) / SS, this.lit[i]);
  }
  /** Add light along a line, soft to its edges (a crease, a gleam). */
  crease(pts: V[], width: number, by: number, mats?: Ramp[]) {
    const c = pts.length > 2 ? curve(pts) : pts, { bestU, touched } = this;
    let hits = 0;
    for (let i = 1; i < c.length; i++) {
      const [ax, ay] = c[i - 1], dx = c[i][0] - ax, dy = c[i][1] - ay, l2 = dx * dx + dy * dy || 1e-6, end = Math.min(1, 4 * Math.min(i, c.length - i) / c.length + 0.2);
      for (let Y = Math.max(0, Math.floor((Math.min(ay, ay + dy) - width) * SS)); Y <= Math.min(this.H - 1, (Math.max(ay, ay + dy) + width) * SS); Y++)
        for (let X = Math.max(0, Math.floor((Math.min(ax, ax + dx) - width + this.ox) * SS)); X <= Math.min(this.W - 1, (Math.max(ax, ax + dx) + width + this.ox) * SS); X++) {
          const x = (X + 0.5) / SS - this.ox - ax, y = (Y + 0.5) / SS - ay, k = clamp01((x * dx + y * dy) / l2), q = 1 - Math.hypot(x - dx * k, y - dy * k) / width;
          if (q <= 0) continue;
          const j = Y * this.W + X, v = q * end;
          if (bestU[j] === MISS) touched[hits++] = j;
          else if (v <= bestU[j]) continue;
          bestU[j] = v;
        }
    }
    for (let k = 0; k < hits; k++) {
      const j = touched[k], v = bestU[j];
      bestU[j] = MISS;
      if (this.mat[j] && this.allowed(j, mats || null)) this.lit[j] += by * v;
    }
  }

  // ------------------------------------------------------------ groups

  /** Draw something as one piece that lies over what is there, and drops a soft shadow on it. */
  group(fn: () => void, cast?: Cast) {
    const below = { mat: this.mat, lit: this.lit }, only = this.only;
    this.mat = new Uint8Array(below.mat.length);
    this.lit = new Float32Array(below.lit.length);
    this.only = null;
    fn();
    const top = { mat: this.mat, lit: this.lit };
    this.mat = below.mat;
    this.lit = below.lit;
    this.only = only;
    if (cast) {
      const sh = this.blurred(top.mat, cast.blur), w2 = this.W >> 1, ox = cast.dx * SS, oy = cast.dy * SS;
      for (let Y = 0; Y < this.H; Y++)
        for (let X = 0; X < this.W; X++) {
          const x = (X - ox) >> 1, y = (Y - oy) >> 1, i = Y * this.W + X;
          if (this.mat[i] && x >= 0 && y >= 0 && x < w2 && y < this.H >> 1) this.lit[i] -= sh[y * w2 + x] * cast.dark;
        }
    }
    for (let i = 0; i < top.mat.length; i++) if (top.mat[i] && this.allowed(i)) (this.mat[i] = top.mat[i]), (this.lit[i] = top.lit[i]);
  }
  /** Where something is, 0..1, with its edges softened (a box blur each way, twice), at half the fine grid's size. */
  private blurred(mat: Uint8Array, blur: number): Float32Array {
    const W = this.W >> 1, H = this.H >> 1, r = Math.max(1, Math.round((blur * SS) / 4)), norm = 1 / (2 * r + 1);
    let a = new Float32Array(W * H), b = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (mat[y * 2 * this.W + x * 2]) a[y * W + x] = 1;
    /** Blur `lines` lines of `n` points; `step` = from one point to the next, `skip` = from one line to the next. */
    const pass = (n: number, lines: number, step: number, skip: number) => {
      for (let j = 0; j < lines; j++) {
        let sum = 0;
        for (let i = -r, o = j * skip; i < n; i++) {
          if (i + r < n) sum += a[o + (i + r) * step];
          if (i - r - 1 >= 0) sum -= a[o + (i - r - 1) * step];
          if (i >= 0) b[o + i * step] = sum * norm;
        }
      }
      [a, b] = [b, a];
    };
    for (let k = 0; k < 2; k++) pass(W, H, 1, W), pass(H, W, W, 1);
    return a;
  }

  /** Turn everything drawn so far about (cx, cy), on the fine grid, so the edges stay clean. */
  turn(cx: number, cy: number, angle: number) {
    const { W, H, mat, lit } = this, c = Math.cos(angle), s = Math.sin(angle), px = (cx + this.ox) * SS, py = cy * SS;
    this.mat = new Uint8Array(mat.length);
    this.lit = new Float32Array(lit.length);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const x = X + 0.5 - px, y = Y + 0.5 - py, x0 = Math.floor(px + x * c + y * s), y0 = Math.floor(py - x * s + y * c);
      if (x0 < 0 || y0 < 0 || x0 >= W || y0 >= H) continue;
      this.mat[Y * W + X] = mat[y0 * W + x0];
      this.lit[Y * W + X] = lit[y0 * W + x0];
    }
  }

  // ------------------------------------------------------------ to pixels

  /** `ink`: the outline's color (null = none). `rim`: a colored light catching the left edge, from behind. */
  resolve(o: { ink?: RGBA | null; rim?: RGBA } = {}): PixelCanvas {
    const { w, h, W, mat, lit, ramps } = this, out = new PixelCanvas(w, h), ink = o.ink === undefined ? hex('#0c0812') : o.ink;
    const n = ramps.length + 1, cov = new Float32Array(n), sum = new Float32Array(n);
    const main = new Int16Array(w * h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        cov.fill(0);
        sum.fill(0);
        for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) {
          const k = (y * SS + j) * W + x * SS + i;
          cov[mat[k]]++;
          sum[mat[k]] += clamp01(lit[k]);
        }
        const all = SS * SS - cov[0];
        if (all < SS * SS * 0.5) continue;
        let r = 0, g = 0, b = 0, top = 0, m = 0;
        for (let k = 1; k < n; k++) if (cov[k] > top) (top = cov[k]), (m = k);
        for (let k = 1; k < n; k++) {
          // a sliver of a second material is dropped, so surfaces keep clean edges
          if (!cov[k] || (k !== m && cov[k] < all * 0.13)) continue;
          const c = tone(ramps[k - 1], sum[k] / cov[k]), q = cov[k];
          r += c[0] * q, g += c[1] * q, b += c[2] * q;
          cov[0] += q;
        }
        const t = cov[0] - (SS * SS - all);
        main[y * w + x] = m;
        let c: RGBA = [Math.round(r / t), Math.round(g / t), Math.round(b / t), 255];
        for (const T of this.tints) {
          if (T.mats && !T.mats.includes(ramps[m - 1])) continue;
          const q = 1 - ((x + 0.5 - this.ox - T.cx) / T.rx) ** 2 - ((y + 0.5 - T.cy) / T.ry) ** 2;
          if (q > 0) c = mix(c, T.c, Math.round(q * 4) / 4 * T.by);
        }
        out.set(x, y, c);
      }
    if (o.rim) {
      // only the true outside edge, facing open air: not the gaps between locks of hair
      const src = out.clone(), air = 9;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (!main[y * w + x] || (x + 2 < w && !main[y * w + x + 2])) continue;
        let k = 1;
        while (k <= air && x - k >= 0 && !main[y * w + x - k]) k++;
        if (k > air || (k > 1 && x - k < 0)) {
          out.set(x, y, mix(src.get(x, y), o.rim, 0.55));
          out.set(x + 1, y, mix(src.get(x + 1, y), o.rim, 0.22));
        }
      }
    }
    if (ink) {
      const marks: [number, number, RGBA][] = [];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (main[y * w + x]) continue;
        for (const [i, j] of [[-1, 0], [0, 1], [1, 0], [0, -1]]) {
          const X = x + i, Y = y + j;
          if (X < 0 || Y < 0 || X >= w || Y >= h || !main[Y * w + X]) continue;
          marks.push([x, y, mix(ink, ramps[main[Y * w + X] - 1][0], j === 1 || i === -1 ? 0.55 : 0.25)]);
          break;
        }
      }
      for (const m of marks) out.set(...m);
    }
    return out;
  }
}

/** A ramp's tone at a given light: its own colors and one step between each pair. */
function tone(r: Ramp, l: number): RGBA {
  const n = r.length * 2 - 1, k = Math.max(0, Math.min(n - 1, Math.floor(clamp01(l) * n)));
  return k % 2 ? mix(r[k >> 1], r[(k >> 1) + 1], 0.5) : r[k >> 1];
}
