// Form shading: the 16-bit look for big sprites.
//
// PixelCanvas paints flat colors. A FormCanvas paints *forms* instead: every pixel remembers
// which material it is and how much light falls on it, and only at the end (`resolve`) does
// that become a color, picked from the material's ramp (a short list of colors from deep
// shadow to highlight, hue-shifted by hand: shadows lean cool, highlights lean warm).
//
// So a limb is drawn once, as a rounded volume, and comes out with a lit side, a core shadow
// and the right colors. On top of that `resolve` adds what a pixel artist adds by hand:
//   - a contact shadow where one part overlaps another (so feathers and limbs separate)
//   - a cool rim light on the silhouette's edge away from the key light
//   - an outline tinted by the material it borders, lighter on the lit side
import { PixelCanvas, RGBA, hex, mix } from './pixel';

/** What a surface is made of. Each kind breaks up the smooth shading in its own way (see `grain`). */
export type Surface = 'fur' | 'scales' | 'cloth' | 'metal' | 'stone' | 'bone' | 'wood' | 'hide' | 'feathers';
/** A material: its colors, darkest first, and optionally what its surface is like. */
export interface Ramp extends Array<RGBA> {
  surface?: Surface;
}
export const ramp = (...h: string[]): Ramp => h.map((s) => hex(s));
/** A material with a surface: `made('fur', '#201814', ...)`. */
export const made = (surface: Surface, ...h: string[]): Ramp => Object.assign(ramp(...h), { surface });

/** A repeatable random number 0..1 for a grid square. */
const hash = (x: number, y: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
/**
 * How a surface changes the light at a point. (u, v) are pixels along and across the shape, so
 * the detail is fixed to the limb and moves with it; `r` is the shape's radius there (thin
 * parts are left smooth, where texture would only be noise) and `l` the light before.
 */
function grain(kind: Surface, u: number, v: number, r: number, l: number): number {
  if (r < 2.2) return kind === 'metal' ? l + (l > 0.78 ? 0.14 : l < 0.45 ? -0.08 : 0) : l;
  switch (kind) {
    case 'fur': // locks lying along the limb
      return l + (hash(Math.floor((u + Math.floor(v) * 2.6) / 4.5), Math.floor(v / 1.5)) - 0.5) * 0.26;
    case 'feathers': {
      const row = Math.floor(u / 5), a = ((v + (row % 2) * 2) % 4 + 4) % 4, b = ((u % 5) + 5) % 5;
      return l + (b < 1.1 + Math.abs(a - 2) * 0.7 ? -0.16 : 0.05);
    }
    case 'scales': {
      const row = Math.floor(u / 3), a = ((v + (row % 2) * 1.5) % 3 + 3) % 3, b = ((u % 3) + 3) % 3;
      return l + (b < 1 && a >= 1 ? 0.12 : b >= 2 || a < 1 ? -0.09 : 0);
    }
    case 'cloth': // folds running down the length, deeper toward the shade
      return l + Math.sin(v * 1.25 + Math.sin(u * 0.22) * 1.3) * (0.05 + (1 - l) * 0.07);
    case 'metal': // a hard highlight, a dark band under it, and a little of the ground thrown back
      return l > 0.86 ? l + 0.12 : l > 0.62 && l < 0.7 ? l + 0.07 : l < 0.5 && l > 0.32 ? l - 0.1 : l;
    case 'stone': {
      const h = hash(Math.floor(u / 2.4), Math.floor(v / 2.2));
      return l + (h > 0.86 ? -0.2 : h < 0.12 ? 0.12 : 0);
    }
    case 'bone': {
      const h = hash(Math.floor(u / 1.6), Math.floor(v / 1.6));
      return l + (h > 0.92 ? -0.2 : 0) + Math.sin(u * 0.7) * 0.03;
    }
    case 'wood':
      return l + (hash(Math.floor(u / 9), Math.floor(v / 1.2)) - 0.5) * 0.24;
    case 'hide': {
      const h = hash(Math.floor(u / 2.2), Math.floor(v / 2.2));
      return l + (h > 0.8 ? 0.1 : h < 0.2 ? -0.1 : 0);
    }
  }
}

export type V = [number, number];
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

export interface ResolveOpts {
  /** The outline's darkest color. */
  ink?: RGBA;
  /** The rim light's color (omit for no rim light). */
  rim?: RGBA;
  /**
   * How much darker a part gets right beside any part lying over it, whichever side the light
   * is on: the dark line a pixel artist puts round an arm that crosses a body of the same color.
   */
  contour?: number;
  /** false leaves the shape without an outline (flames, glows). */
  outline?: boolean;
}

export class FormCanvas {
  private mat: Int16Array; // ramp number + 1 (0 = empty)
  private lit: Float32Array; // light on the pixel, 0..1
  private part: Int32Array; // the part that painted it (later parts lie on top)
  private hgt: Float32Array; // how far it bulges toward the viewer, within its part
  private ramps: Ramp[] = [];
  private cur = 1;
  /** The box everything drawn so far fits in, so `resolve` can skip the empty rest of a big cell. */
  private x0 = Infinity;
  private y0 = Infinity;
  private x1 = -1;
  private y1 = -1;
  /** Unit vector toward the key light (x right, y down, z toward the viewer). */
  L: [number, number, number];
  /** Added to the light of everything drawn from now on (negative for far-side limbs). */
  bias = 0;
  /** Rows below this one are never drawn (a floor to lie on). */
  clipY = Infinity;
  constructor(public w: number, public h: number, light: [number, number, number] = [0.5, -0.65, 0.57]) {
    const n = w * h;
    this.mat = new Int16Array(n);
    this.lit = new Float32Array(n);
    this.part = new Int32Array(n);
    this.hgt = new Float32Array(n);
    const len = Math.hypot(...light);
    this.L = [light[0] / len, light[1] / len, light[2] / len];
  }
  /**
   * Start a new part. Shapes of one part melt together (the higher surface wins); a new part
   * lies on top of everything before it and drops a contact shadow on it.
   */
  next() {
    this.cur++;
  }
  private id(r: Ramp) {
    let i = this.ramps.indexOf(r);
    if (i < 0) i = this.ramps.push(r) - 1;
    return i + 1;
  }
  private put(x: number, y: number, m: number, lit: number, h: number) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h || y > this.clipY) return;
    const i = y * this.w + x;
    if (this.part[i] === this.cur && this.mat[i] && this.hgt[i] > h) return;
    if (x < this.x0) this.x0 = x;
    if (x > this.x1) this.x1 = x;
    if (y < this.y0) this.y0 = y;
    if (y > this.y1) this.y1 = y;
    this.mat[i] = m;
    this.lit[i] = clamp01(lit + this.bias);
    this.part[i] = this.cur;
    this.hgt[i] = h;
  }
  /**
   * Light on a surface whose normal is (nx, ny, nz): half-Lambert, so shadows keep some shape.
   * On anything big enough to show it (radius `r`), the edge turned right away from the light
   * picks up a little that bounces back off the surroundings, which is what makes it look round.
   */
  private light(nx: number, ny: number, nz: number, r = 0) {
    const d = nx * this.L[0] + ny * this.L[1] + nz * this.L[2];
    const bounce = r > 4 && d < -0.3 ? (-d - 0.3) * 0.34 : 0;
    return 0.5 + 0.5 * d + bounce;
  }
  filled(x: number, y: number) {
    x = Math.round(x);
    y = Math.round(y);
    return x >= 0 && y >= 0 && x < this.w && y < this.h && this.mat[y * this.w + x] > 0;
  }

  // ------------------------------------------------------------ volumes

  /** A rounded lump (an ellipsoid seen from the front), turned by `rot`. `flat` < 1 flattens its shading. */
  ball(cx: number, cy: number, rx: number, ry: number, r: Ramp, rot = 0, flat = 1) {
    const m = this.id(r), R = Math.max(rx, ry), c = Math.cos(rot), s = Math.sin(rot), small = Math.min(rx, ry), kind = r.surface;
    for (let y = Math.floor(cy - R); y <= Math.ceil(cy + R); y++)
      for (let x = Math.floor(cx - R); x <= Math.ceil(cx + R); x++) {
        const dx = x - cx, dy = y - cy;
        const u = (dx * c + dy * s) / rx, v = (-dx * s + dy * c) / ry;
        const q = u * u + v * v;
        if (q > 1) continue;
        const nz = Math.sqrt(1 - q * flat * flat);
        const lx = u * flat, ly = v * flat;
        const l = this.light(lx * c - ly * s, lx * s + ly * c, nz, small);
        this.put(x, y, m, kind ? grain(kind, u * rx, v * ry, small, l) : l, nz * small);
      }
  }
  /**
   * A limb: a round bar from (x0, y0) to (x1, y1) whose radius goes from r0 to r1.
   * `tone(t)` adds light along its length (t = 0 at the start, 1 at the end).
   */
  limb(x0: number, y0: number, x1: number, y1: number, r0: number, r1: number, r: Ramp, flat = 1, tone?: (t: number) => number) {
    const m = this.id(r), R = Math.max(r0, r1), kind = r.surface;
    const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy || 1, len = Math.sqrt(l2);
    for (let y = Math.floor(Math.min(y0, y1) - R); y <= Math.ceil(Math.max(y0, y1) + R); y++)
      for (let x = Math.floor(Math.min(x0, x1) - R); x <= Math.ceil(Math.max(x0, x1) + R); x++) {
        const t = clamp01(((x - x0) * dx + (y - y0) * dy) / l2);
        const rad = r0 + (r1 - r0) * t;
        const ox = x - (x0 + dx * t), oy = y - (y0 + dy * t);
        const d = Math.hypot(ox, oy);
        if (d > rad) continue;
        const k = flat / (rad || 1);
        const nz = Math.sqrt(Math.max(0, 1 - d * d * k * k));
        let l = this.light(ox * k, oy * k, nz, rad);
        if (kind) l = grain(kind, t * len, (ox * -dy + oy * dx) / len, rad, l);
        this.put(x, y, m, l + (tone ? tone(t) : 0), nz * rad);
      }
  }
  /** A flat disc at a fixed light (a glow, a flame's heart). */
  disc(cx: number, cy: number, rad: number, r: Ramp, lit: number) {
    const m = this.id(r);
    for (let y = Math.floor(cy - rad); y <= Math.ceil(cy + rad); y++)
      for (let x = Math.floor(cx - rad); x <= Math.ceil(cx + rad); x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= rad * rad) this.put(x, y, m, lit, 0);
  }
  /** A flat shape. `lit` is its light: one number, or a function of the pixel for a gradient. */
  poly(pts: [number, number][], r: Ramp, lit: number | ((x: number, y: number) => number)) {
    const m = this.id(r);
    let minY = Infinity, maxY = -Infinity;
    for (const p of pts) {
      minY = Math.min(minY, p[1]);
      maxY = Math.max(maxY, p[1]);
    }
    for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
      const xs: number[] = [];
      const sy = y + 0.5;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        if ((a[1] <= sy && b[1] > sy) || (b[1] <= sy && a[1] > sy)) xs.push(a[0] + ((sy - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      }
      xs.sort((p, q) => p - q);
      for (let k = 0; k + 1 < xs.length; k += 2)
        for (let x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++) this.put(x, y, m, typeof lit === 'number' ? lit : lit(x, y), 0);
    }
  }

  /** A tube along a curve: a limb through every point in turn, its radius running from r0 to r1. */
  tube(pts: V[], r0: number, r1: number, r: Ramp, flat = 1) {
    const n = pts.length - 1;
    for (let i = 0; i < n; i++) this.limb(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], r0 + ((r1 - r0) * i) / n, r0 + ((r1 - r0) * (i + 1)) / n, r, flat);
  }
  /**
   * Hanging cloth, stretched between strands (each a list of points from where it is pinned
   * down to the hem, all the same length). `folds` ridges run down it and deepen toward the
   * hem. Where the cloth has turned over, `lining` shows; `trim` colors the last bit of the hem.
   */
  cloth(strands: V[][], r: Ramp, o: { folds?: number; lining?: Ramp; trim?: Ramp; trimAt?: number; phase?: number } = {}) {
    const S = strands.length - 1, T = strands[0].length - 1, folds = o.folds ?? S;
    // a point of the cloth, left in (X, Y): this runs hundreds of thousands of times a sheet, so it makes no arrays
    let X = 0, Y = 0;
    const at = (u: number, t: number) => {
      const i = Math.min(S - 1, Math.floor(u * S)), a = u * S - i, j = Math.min(T - 1, Math.floor(t * T)), b = t * T - j;
      const p = strands[i][j], q = strands[i][j + 1], r = strands[i + 1][j], s = strands[i + 1][j + 1];
      X = (p[0] * (1 - b) + q[0] * b) * (1 - a) + (r[0] * (1 - b) + s[0] * b) * a;
      Y = (p[1] * (1 - b) + q[1] * b) * (1 - a) + (r[1] * (1 - b) + s[1] * b) * a;
    };
    let wide = 0, long = 0;
    for (let j = 0; j <= T; j++) wide = Math.max(wide, Math.hypot(strands[S][j][0] - strands[0][j][0], strands[S][j][1] - strands[0][j][1]));
    for (const st of strands) long = Math.max(long, st.slice(1).reduce((n, p, j) => n + Math.hypot(p[0] - st[j][0], p[1] - st[j][1]), 0));
    const nu = Math.max(2, Math.ceil(wide * 2.2)), nt = Math.max(2, Math.ceil(long * 2.2));
    for (let b = 0; b <= nt; b++)
      for (let a = 0; a <= nu; a++) {
        const u = a / nu, t = b / nt;
        at(u, Math.min(1, t + 0.06));
        let dx = X, dy = Y;
        at(u, Math.max(0, t - 0.06));
        dx -= X, dy -= Y; // which way is down the cloth here
        at(Math.min(1, u + 0.08), t);
        let ax = X, ay = Y;
        at(Math.max(0, u - 0.08), t);
        ax -= X, ay -= Y; // and which way is across it
        at(u, t);
        const turned = ax * dy - ay * dx < 0;
        const mat = o.trim && t > (o.trimAt ?? 0.9) ? o.trim : turned && o.lining ? o.lining : r;
        const dl = Math.hypot(dx, dy) || 1;
        // cloth blown out flat catches the light from above; hanging straight it is lit from the side
        const lift = 0.1 * (Math.abs(dx) / dl);
        const l = 0.45 + lift + Math.cos(u * folds * Math.PI * 2 + (o.phase || 0)) * (0.1 + 0.16 * t) - (turned ? 0.12 : 0);
        this.put(Math.round(X), Math.round(Y), this.id(mat), l, 0);
      }
  }
  /**
   * A shaggy coat over a limb or body running from a to b: rows of pointed locks, the lower
   * rows first so each row hangs over the next, sticking out past the edge so the outline is
   * ragged too. `fall` turns the locks from lying along the limb (0) to hanging straight down
   * (1), `sway` blows them sideways, `len` is a lock's length. Same `seed`, same coat.
   */
  pelt(a: V, b: V, r0: number, r1: number, r: Ramp, o: { len?: number; fall?: number; sway?: number; seed?: number; gap?: number } = {}) {
    const m = this.id(r), len = o.len ?? 7, fall = o.fall ?? 0.6, sway = o.sway ?? 0, seed = o.seed ?? 1, gap = o.gap ?? 4;
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
    const from = -(r0 * 0.75) / L, to = 1 + (r1 * 0.6) / L, rows = Math.max(1, Math.round(((to - from) * L) / gap));
    for (let j = rows; j >= 0; j--) {
      const t = from + (to - from) * (j / rows), round = t < 0 ? Math.sqrt(1 - Math.min(1, (t * L) / r0) ** 2) : 1, rad = (r0 + (r1 - r0) * clamp01(t)) * round, cx = a[0] + dx * t, cy = a[1] + dy * t;
      const n = Math.max(2, Math.round((rad * 2) / 3));
      this.next();
      for (let i = 0; i <= n; i++) {
        const v = ((i + (j % 2) * 0.5) / n) * 2 - 1;
        if (v > 1.05) continue;
        const h1 = hash(i + seed * 17, j + seed * 5), h2 = hash(j + seed * 3, i + seed * 29), V = Math.max(-0.95, Math.min(0.95, v));
        const nx = -uy * V, ny = ux * V, l = this.light(nx, ny, Math.sqrt(1 - V * V), rad) + (h1 - 0.5) * 0.12;
        // which way the lock lies: along the limb, down, outward at the edges, and with the wind
        let gx = ux * (1 - fall) + nx * 0.55 + sway * 0.6 + (h2 - 0.5) * 0.3, gy = uy * (1 - fall) + fall + ny * 0.55;
        const g = Math.hypot(gx, gy) || 1;
        gx /= g;
        gy /= g;
        const long = len * (0.65 + h2 * 0.7), wide = 1.9;
        const px = cx + nx * rad * 0.92, py = cy + ny * rad * 0.92;
        for (let q = 0; q <= long * 2; q++) {
          const s = q / (long * 2), w = wide * (1 - s * s) + 0.1, x = px + gx * long * s, y = py + gy * long * s;
          for (let e = -w; e <= w; e += 0.5) this.put(Math.round(x - gy * e), Math.round(y + gx * e), m, l - s * 0.2 + (gy * e > 0 ? -0.05 : 0.08) * (1 - s), 1 - s);
        }
      }
    }
  }
  /**
   * A sheet of armor: a flat outline lit as if it bulged, its edges beveled (bright where they
   * turn to the light, dark where they turn away) and drawn in `edge` if it is trimmed.
   */
  plate(pts: V[], mat: Ramp, bulge = 0.8, edge: Ramp = mat) {
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hw = (x1 - x0) / 2 || 1, hh = (y1 - y0) / 2 || 1;
    this.next();
    this.poly(pts, mat, (x, y) => {
      const u = ((x - cx) / hw) * bulge * 0.85, v = ((y - cy) / hh) * bulge * 0.6, n = Math.sqrt(Math.max(0.05, 1 - u * u - v * v));
      const l = 0.42 + 0.42 * (u * this.L[0] + v * this.L[1] + n * this.L[2] - 0.3) + (hash(x, y) - 0.5) * 0.05;
      return l > 0.62 && l < 0.67 ? l + 0.12 : l; // a streak of polish
    });
    let area = 0;
    pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; area += p[0] * q[1] - q[0] * p[1]; });
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, s = area > 0 ? 1 : -1;
      const nx = ((q[1] - p[1]) / L) * s, ny = (-(q[0] - p[0]) / L) * s;
      this.stroke(p[0] - nx, p[1] - ny, q[0] - nx, q[1] - ny, edge, 0.5 + 0.48 * (nx * this.L[0] + ny * this.L[1]));
    });
  }
  /**
   * A small picture drawn by hand: one character per pixel, `key` saying which material and
   * light each stands for (anything not in it is left out). Its point (ax, ay) lands on (x, y),
   * turned by `rot`. For faces, where every pixel has to be exactly where it is.
   */
  stamp(rows: string[], key: Record<string, [Ramp, number]>, x: number, y: number, ax: number, ay: number, rot = 0) {
    const c = Math.cos(rot), s = Math.sin(rot), w = rows[0].length, h = rows.length, R = Math.ceil(Math.hypot(w, h));
    const X = Math.round(x), Y = Math.round(y);
    for (let j = -R; j <= R; j++)
      for (let i = -R; i <= R; i++) {
        const u = Math.round(i * c + j * s + ax), v = Math.round(-i * s + j * c + ay);
        const k = key[rows[v]?.[u]];
        if (k) this.put(X + i, Y + j, this.id(k[0]), k[1], 99);
      }
  }

  // ------------------------------------------------------------ details

  /** One pixel of a material at a given light (an eye, a tooth, a glint). */
  dot(x: number, y: number, r: Ramp, lit: number) {
    this.put(Math.round(x), Math.round(y), this.id(r), lit, 99);
  }
  /** A line of a material at a given light (a hair strand, a claw, a chain). */
  stroke(x0: number, y0: number, x1: number, y1: number, r: Ramp, lit: number, thick = 1) {
    const m = this.id(r);
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2));
    for (let s = 0; s <= steps; s++) {
      const t = s / steps, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
      if (thick <= 1) this.put(Math.round(x), Math.round(y), m, lit, 99);
      else {
        const rr = thick / 2;
        for (let j = Math.floor(y - rr); j <= Math.ceil(y + rr); j++)
          for (let i = Math.floor(x - rr); i <= Math.ceil(x + rr); i++) if ((i - x) ** 2 + (j - y) ** 2 <= rr * rr) this.put(i, j, m, lit, 99);
      }
    }
  }
  /** Lighten (d > 0) or darken what is already drawn along a line: a rib, a fold, a feather's shaft. */
  groove(x0: number, y0: number, x1: number, y1: number, d: number) {
    const seen = new Set<number>();
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2));
    for (let s = 0; s <= steps; s++) {
      const t = s / steps, x = Math.round(x0 + (x1 - x0) * t), y = Math.round(y0 + (y1 - y0) * t);
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) continue;
      const i = y * this.w + x;
      if (!this.mat[i] || seen.has(i)) continue;
      seen.add(i);
      this.lit[i] = clamp01(this.lit[i] + d);
    }
  }

  /** Darken (d < 0) what is already drawn within `rad` of the line a-b: the shadow of the limb about to cross it. */
  shade(a: V, b: V, rad: number, d: number) {
    const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1;
    for (let y = Math.max(0, Math.floor(Math.min(a[1], b[1]) - rad)); y <= Math.min(this.h - 1, Math.max(a[1], b[1]) + rad); y++)
      for (let x = Math.max(0, Math.floor(Math.min(a[0], b[0]) - rad)); x <= Math.min(this.w - 1, Math.max(a[0], b[0]) + rad); x++) {
        const t = clamp01(((x - a[0]) * dx + (y - a[1]) * dy) / l2), q = Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t) / rad;
        const i = y * this.w + x;
        if (q < 1 && this.mat[i]) this.lit[i] = clamp01(this.lit[i] + d * Math.min(1, (1 - q) * 2.5));
      }
  }

  // ------------------------------------------------------------ to pixels

  resolve(o: ResolveOpts = {}): PixelCanvas {
    const { w, h, mat, lit, part, x0, y0, x1, y1 } = this;
    const ink = o.ink || hex('#0a0810');
    const out = new PixelCanvas(w, h);
    // which way the light comes from on screen
    const sx = this.L[0] >= 0 ? 1 : -1, sy = this.L[1] >= 0 ? 1 : -1;
    const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? -1 : y * w + x);
    const over = (i: number, x: number, y: number) => {
      const j = at(x, y);
      return j >= 0 && mat[j] > 0 && part[j] > part[i];
    };
    const empty = (x: number, y: number) => {
      const j = at(x, y);
      return j < 0 || mat[j] === 0;
    };
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const i = y * w + x;
        if (!mat[i]) continue;
        const r = this.ramps[mat[i] - 1], n = r.length;
        let l = lit[i];
        // a part lying over this one, on the side the light comes from, shades it
        if (over(i, x + sx, y) || over(i, x, y + sy) || over(i, x + sx, y + sy)) l -= 0.26;
        else if (over(i, x + 2 * sx, y + 2 * sy) || over(i, x + 2 * sx, y) || over(i, x, y + 2 * sy)) l -= 0.12;
        if (o.contour && (over(i, x - sx, y) || over(i, x, y - sy))) l -= o.contour;
        let band = Math.max(0, Math.min(n - 1, Math.floor(clamp01(l) * n)));
        let c = r[band];
        // rim light: the silhouette's edge that faces away from the key light
        if (o.rim && empty(x - sx, y) && band < n - 1) {
          band = Math.min(n - 1, band + 1);
          c = mix(r[band], o.rim, 0.3);
        }
        out.set(x, y, c);
      }
    if (o.outline === false) return out;
    // the outline, tinted by what it borders and lighter where the light hits
    const sides = [[-sx, 0], [0, -sy], [sx, 0], [0, sy]];
    for (let y = Math.max(0, y0 - 1); y <= Math.min(h - 1, y1 + 1); y++)
      for (let x = Math.max(0, x0 - 1); x <= Math.min(w - 1, x1 + 1); x++) {
        if (mat[y * w + x]) continue;
        let best = -1, lightSide = false;
        for (const [dx, dy] of sides) {
          const j = at(x + dx, y + dy);
          if (j < 0 || !mat[j]) continue;
          if (best < 0) {
            best = j;
            // the filled pixel lies away from the light, so this edge of it is the lit one
            lightSide = dx === -sx || dy === -sy;
          }
        }
        if (best < 0) continue;
        const r = this.ramps[mat[best] - 1];
        out.set(x, y, mix(ink, r[0], lightSide ? 0.75 : 0.3));
      }
    return out;
  }
}

/**
 * A loose end hanging in the air: points from `p`, setting off along screen angle `deg` (90 =
 * down) and bending by `bend` degrees over its length, with a wave of `amp` degrees running
 * down it. `phase` goes round once a loop, so a cycle of frames closes on itself.
 */
export function strand(p: V, deg: number, n: number, len: number, bend = 0, amp = 0, phase = 0): V[] {
  const out: V[] = [[p[0], p[1]]];
  for (let i = 0; i < n; i++) {
    const a = ((deg + (bend * i) / n + Math.sin(phase * Math.PI * 2 - i * 0.9) * amp * ((i + 1) / n)) * Math.PI) / 180;
    const q = out[i];
    out.push([q[0] + Math.cos(a) * len, q[1] + Math.sin(a) * len]);
  }
  return out;
}

/**
 * Drawing tools for one piece of a puppet: the piece is described in its own space (x toward
 * its nose, y toward its belly, in units of `k` pixels) and turned by `a` radians onto the
 * canvas at (cx, cy). With `mirror`, a piece heading left is flipped top to bottom, so what
 * is on top of it stays on top.
 */
export function turned(f: FormCanvas, cx: number, cy: number, a: number, mirror: boolean, k = 1) {
  const c = Math.cos(a), s = Math.sin(a), m = mirror && c < 0 ? -1 : 1;
  const T = (x: number, y: number): V => [cx + (x * c - y * m * s) * k, cy + (x * s + y * m * c) * k];
  return {
    T,
    limb(a0: V, a1: V, r0: number, r1: number, r: Ramp, flat = 1, tone?: (t: number) => number) {
      const p = T(...a0), q = T(...a1);
      f.limb(p[0], p[1], q[0], q[1], r0 * k, r1 * k, r, flat, tone);
    },
    ball(x: number, y: number, rx: number, ry: number, r: Ramp, flat = 1) {
      const p = T(x, y);
      f.ball(p[0], p[1], rx * k, ry * k, r, a, flat);
    },
    stroke(a0: V, a1: V, r: Ramp, lit: number, thick = 1) {
      const p = T(...a0), q = T(...a1);
      f.stroke(p[0], p[1], q[0], q[1], r, lit, thick);
    },
    groove(a0: V, a1: V, d: number) {
      const p = T(...a0), q = T(...a1);
      f.groove(p[0], p[1], q[0], q[1], d);
    },
    dot(x: number, y: number, r: Ramp, lit: number) {
      f.dot(...T(x, y), r, lit);
    },
  };
}
