// The sound workshop: plain math that draws sound into arrays of samples. Nothing here touches
// the browser, so the same code runs in the game, in its background worker and in Node
// (tools/render_audio.ts writes the results to .wav files for checking).

export const SR = 44100;
export type Rng = () => number;

/** A repeatable random source: the same seed always gives the same sound. */
export function makeRng(seed: string): Rng {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Wave = 'sine' | 'tri' | 'saw' | 'square';
type FilterType = 'lp' | 'bp' | 'hp';

/** When a layer sounds and how loud: rise over `a`, stay for `hold`, then die away by `dur`. */
interface Env {
  at?: number; // seconds into the clip
  dur: number;
  a?: number;
  hold?: number;
  v?: number;
}
interface OscOpts extends Env {
  w?: Wave;
  f: number;
  to?: number; // the pitch glides here...
  g?: number; // ...with this time constant (default: a third of dur)
  fm?: number; // FM depth, as a multiple of f (dies away with the note)
  fmr?: number; // FM ratio
  vib?: number; // vibrato depth (share of the pitch)
  vibf?: number;
}
interface NoiseOpts extends Env {
  type?: FilterType;
  f: number;
  to?: number;
  g?: number;
  q?: number;
}
/** One ringing mode of a struck object: pitch ratio, loudness, seconds to fall silent. */
export type Mode = [ratio: number, amp: number, t60: number];

/** Removes the click a saw or square makes where it jumps (polyBLEP). */
function blep(p: number, dp: number) {
  if (p < dp) {
    const t = p / dp;
    return t + t - t * t - 1;
  }
  if (p > 1 - dp) {
    const t = (p - 1) / dp;
    return t * t + t + t + 1;
  }
  return 0;
}

/** State-variable filter: one step per sample, safe to sweep. */
export class Svf {
  private a = 0;
  private b = 0;
  private g = 0;
  private k = 1;
  private n = 0;
  constructor(public type: FilterType, f: number, q = 0.7) {
    this.set(f, q);
  }
  set(f: number, q: number) {
    this.g = Math.tan(Math.PI * Math.min(0.45, Math.max(10, f) / SR));
    this.k = 1 / q;
    this.n = 1 / (1 + this.g * (this.g + this.k));
  }
  run(x: number) {
    const v3 = x - this.b;
    const v1 = this.n * (this.a + this.g * v3);
    const v2 = this.b + this.g * v1;
    this.a = 2 * v1 - this.a;
    this.b = 2 * v2 - this.b;
    if (this.type === 'lp') return v2;
    if (this.type === 'bp') return v1 * this.k;
    return x - this.k * v1 - v2;
  }
}

/** A stretch of mono sound that layers are added to. Every method returns the clip, so they chain. */
export class Clip {
  d: Float32Array;
  constructor(sec: number, public r: Rng) {
    this.d = new Float32Array(Math.ceil(sec * SR));
  }
  /** A random number between lo and hi. */
  rnd(lo: number, hi: number) {
    return lo + this.r() * (hi - lo);
  }

  private each(o: Env, fn: (t: number, e: number) => number) {
    const { at = 0, dur, a = 0.001, hold = 0, v = 1 } = o;
    const i0 = Math.round(at * SR), n = Math.min(this.d.length - i0, Math.round(dur * SR));
    const fall = Math.max(0.001, dur - a - hold), tail = Math.min(n / 2, 0.004 * SR);
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      let e = t < a ? t / a : t < a + hold ? 1 : Math.exp((-6.2 * (t - a - hold)) / fall);
      if (n - i < tail) e *= (n - i) / tail;
      this.d[i0 + i] += fn(t, e) * e * v;
    }
    return this;
  }

  osc(o: OscOpts) {
    const { w = 'sine', f, to = f, g = o.dur / 3, fm = 0, fmr = 1.41, vib = 0, vibf = 5.5 } = o;
    let p = 0, mp = 0;
    return this.each(o, (t, e) => {
      let hz = to === f ? f : to + (f - to) * Math.exp(-t / g);
      if (vib) hz *= 1 + vib * Math.sin(2 * Math.PI * vibf * t);
      if (fm) {
        mp += (hz * fmr) / SR;
        hz += Math.sin(2 * Math.PI * mp) * fm * f * e;
      }
      const dp = Math.min(0.49, Math.abs(hz) / SR);
      p += hz / SR;
      p -= Math.floor(p);
      if (w === 'sine') return Math.sin(2 * Math.PI * p);
      if (w === 'tri') return 1 - 4 * Math.abs(p - 0.5);
      if (w === 'saw') return 2 * p - 1 - blep(p, dp);
      return (p < 0.5 ? 1 : -1) + blep(p, dp) - blep((p + 0.5) % 1, dp);
    });
  }

  noise(o: NoiseOpts) {
    const { type = 'bp', f, to = f, g = o.dur / 3, q = 0.8 } = o;
    const flt = new Svf(type, f, q);
    let i = 0;
    return this.each(o, (t) => {
      if (to !== f && i++ % 16 === 0) flt.set(to + (f - to) * Math.exp(-t / g), q);
      return flt.run(this.r() * 2 - 1);
    });
  }

  /** Something struck: each mode is a sine that rings and fades on its own. */
  modal(o: { f: number; modes: Mode[]; at?: number; v?: number; bend?: number }) {
    const { f, modes, at = 0, v = 1, bend = 0 } = o;
    for (const [ratio, amp, t60] of modes) {
      if (f * ratio > SR * 0.45) continue;
      this.osc({ f: f * ratio * (1 + bend), to: f * ratio, g: 0.02, at, dur: t60, a: 0.0006, v: v * amp });
    }
    return this;
  }

  /** A plucked string (Karplus-Strong): `bright` 0..1 is the pick, `ring` its seconds to fall silent. */
  pluck(o: { f: number; dur: number; ring?: number; bright?: number; pos?: number; at?: number; v?: number }) {
    const { f, dur, ring = dur, bright = 0.6, pos = 0.2, at = 0, v = 1 } = o;
    const i0 = Math.round(at * SR), n = Math.min(this.d.length - i0, Math.round(dur * SR));
    const period = SR / f - 0.5, N = Math.max(2, Math.floor(period)), frac = period - N;
    const c = (1 - frac) / (1 + frac); // tunes the string between whole samples
    const line = new Float32Array(N);
    let lp = 0;
    for (let i = 0; i < N; i++) {
      lp += (this.r() * 2 - 1 - lp) * (0.15 + 0.85 * bright);
      line[i] = lp;
    }
    const off = Math.max(1, Math.floor(N * pos)), src = line.slice(); // plucked off-center: some harmonics go missing
    for (let i = 0; i < N; i++) line[i] = src[i] - src[(i + off) % N];
    const loss = Math.pow(10, (-3 * period) / (ring * SR));
    let k = 0, prev = 0, ax = 0, ay = 0;
    for (let i = 0; i < n; i++) {
      const x = line[k];
      const y = loss * (0.5 * x + 0.5 * prev);
      prev = x;
      ay = c * y + ax - c * ay;
      ax = y;
      line[k] = ay;
      k = (k + 1) % N;
      this.d[i0 + i] += x * v * Math.min(1, (n - i) / 200);
    }
    return this;
  }

  /** Little scattered events: calls `fn(t, i)` n times at random moments in [from, to], thinning out with `bias` > 1. */
  scatter(n: number, from: number, to: number, fn: (t: number, i: number) => void, bias = 1) {
    for (let i = 0; i < n; i++) fn(from + Math.pow(this.r(), bias) * (to - from), i);
    return this;
  }

  // ------------------------------------------------ whole-clip processing

  map(fn: (x: number, i: number) => number) {
    for (let i = 0; i < this.d.length; i++) this.d[i] = fn(this.d[i], i);
    return this;
  }
  /** Overdrive: peaks fold over softly, which is what makes a hit sound hard rather than loud. */
  drive(k: number) {
    this.norm();
    const top = Math.tanh(k);
    return this.map((x) => Math.tanh(x * k) / top);
  }
  filter(type: FilterType, f: number, q = 0.7) {
    const s = new Svf(type, f, q);
    return this.map((x) => s.run(x));
  }
  /** Boost (or cut, below 1) a band. */
  peak(f: number, gain: number, q = 1) {
    const s = new Svf('bp', f, q);
    return this.map((x) => x + s.run(x) * (gain - 1));
  }
  /** A few fading repeats. */
  echo(sec: number, fb: number, times = 3) {
    const n = Math.round(sec * SR), src = this.d.slice();
    let g = fb;
    for (let k = 1; k <= times; k++, g *= fb) for (let i = n * k; i < this.d.length; i++) this.d[i] += src[i - n * k] * g;
    return this;
  }
  /** Mix another clip in. */
  mix(o: Clip, v = 1, at = 0) {
    const i0 = Math.round(at * SR), n = Math.min(o.d.length, this.d.length - i0);
    for (let i = 0; i < n; i++) this.d[i0 + i] += o.d[i] * v;
    return this;
  }
  /** Scale so the loudest sample is `peak`. */
  norm(peak = 1) {
    let m = 0;
    for (const x of this.d) m = Math.max(m, Math.abs(x));
    return m > 0 ? this.map((x) => (x * peak) / m) : this;
  }
  /** Make [from, to] loop without a seam: the end blends into what comes just before `from`. */
  seam(from: number, to: number, blend: number) {
    const s = Math.round(from * SR), e = Math.round(to * SR), n = Math.min(s, Math.round(blend * SR));
    for (let i = 0; i < n; i++) {
      const k = i / n;
      this.d[e - n + i] = this.d[e - n + i] * Math.cos((k * Math.PI) / 2) + this.d[s - n + i] * Math.sin((k * Math.PI) / 2);
    }
    this.d = this.d.slice(0, e);
    return this;
  }
}
