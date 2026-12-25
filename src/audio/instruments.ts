// The band. Each instrument paints one note at a time into a clip (see dsp.ts); music.ts then
// plays those notes like a sampler, bending each painted note by a semitone or so to cover its
// neighbors. Notes that can be held have a loop: a stretch in the middle that repeats.
import { Clip, makeRng, Mode, SR, Svf } from './dsp';

export interface Sample {
  d: Float32Array;
  /** Samples per second. Mellow instruments are kept at half rate, which halves their memory. */
  sr: number;
  /** Seconds. Set if the note can be held forever. */
  loop?: [number, number];
}
export interface InstDef {
  /** Semitones between painted notes (1 = every note painted, for the ones that hate bending). */
  every: number;
  /** Seconds to die away once the note ends. Struck and plucked things may ring on (`ring`). */
  release: number;
  /** Plays to its own end, whatever the note's length says. */
  ring?: boolean;
  /** Loudness, to even the band out. */
  gain: number;
  /** Has nothing above 9 kHz worth keeping: store it at half rate. */
  dark?: boolean;
  /** How many different takes to paint; the player alternates between them. */
  takes?: number;
  make: (c: Clip, f: number, take: number) => [number, number] | void;
  len: number | ((f: number) => number);
}

const TAU = Math.PI * 2;

/** Several slightly different players on one note: each drifts in pitch in its own way. */
function section(c: Clip, f: number, players: number, spread: number, a: number, wave: (p: number, dp: number, i: number) => number, vib = 0.004) {
  const n = c.d.length;
  for (let k = 0; k < players; k++) {
    const det = 1 + (players > 1 ? ((k / (players - 1)) * 2 - 1) * spread : 0) + c.rnd(-0.0006, 0.0006);
    const vf = c.rnd(4.6, 6.2), vp = c.rnd(0, TAU), wf = c.rnd(0.3, 0.8), wp = c.rnd(0, TAU);
    const late = c.rnd(0, 0.03);
    let p = c.r();
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      const v = vib * Math.min(1, Math.max(0, (t - 0.15) * 3));
      const dp = (f * det * (1 + v * Math.sin(TAU * vf * t + vp) + 0.0012 * Math.sin(TAU * wf * t + wp))) / SR;
      p += dp;
      if (p >= 1) p -= 1;
      c.d[i] += wave(p, dp, k) * Math.min(1, Math.max(0, t - late) / a) / Math.sqrt(players);
    }
  }
}
const saw = (p: number, dp: number) => {
  let v = 2 * p - 1;
  if (p < dp) {
    const t = p / dp;
    v -= t + t - t * t - 1;
  } else if (p > 1 - dp) {
    const t = (p - 1) / dp;
    v -= t * t + t + t + 1;
  }
  return v;
};
/** Resonances of a wooden body or a mouth: the clip through several bands at once, plus a little of it dry. */
function formants(c: Clip, bands: [f: number, q: number, v: number][], dry = 0.1) {
  const fl = bands.map(([f, q]) => new Svf('bp', f, q));
  c.map((x) => {
    let y = x * dry;
    for (let i = 0; i < fl.length; i++) y += fl[i].run(x) * bands[i][2];
    return y;
  });
}
/** A guitar amp: tighten the lows, clip hard, then the speaker rolls off the fizz. */
function amp(c: Clip, gain: number, dark = 4200) {
  c.norm().filter('hp', 110).map((x) => {
    const y = x * gain + 0.12;
    return Math.tanh(y) - Math.tanh(0.12);
  });
  c.map((x) => Math.tanh(x * 1.6)).peak(650, 0.62, 0.8).peak(2300, 1.7, 0.9).filter('lp', dark, 0.8).filter('lp', dark * 1.25, 0.6).filter('hp', 75);
}

const TUBE: Mode[] = [[0.5, 0.35, 3.4], [1, 1, 3], [1.19, 0.35, 2.2], [2, 0.6, 1.8], [2.74, 0.3, 1.1], [3, 0.24, 1], [4.07, 0.16, 0.6], [5.43, 0.1, 0.35]];

export const INSTRUMENTS: Record<string, InstDef> = {
  // two strings per key, plucked by a quill
  harpsi: {
    every: 3, release: 0.09, gain: 0.8, len: 2.2, takes: 2,
    make: (c, f) => {
      c.pluck({ f, dur: 2.2, ring: Math.min(3.4, 520 / f + 1.2), bright: 0.97, pos: 0.11, v: 1 });
      c.pluck({ f: f * 2.003, dur: 1.6, ring: 1.4, bright: 0.95, pos: 0.13, v: 0.42 });
      c.noise({ f: 3400, q: 1, dur: 0.012, a: 0.0004, v: 0.35 });
      c.filter('hp', 130).peak(1100, 1.4, 1.2).peak(3200, 1.35, 1);
    },
  },
  // a soft gut-strung harp
  harp: {
    dark: true, every: 3, release: 0.5, ring: true, gain: 1, len: 2.8,
    make: (c, f) => {
      c.pluck({ f, dur: 2.8, ring: Math.min(4, 420 / f + 1.6), bright: 0.32, pos: 0.42, v: 1 });
      c.osc({ f, dur: 1.4, a: 0.002, v: 0.25 });
      c.noise({ type: 'lp', f: 700, dur: 0.03, v: 0.1 });
    },
  },
  // felt-muted piano: close, worn, a little out of tune
  piano: {
    dark: true, every: 3, release: 0.25, gain: 0.9, len: 3.4,
    make: (c, f) => {
      const B = 0.0004 * (f / 260);
      for (const det of [0.9994, 1.0007])
        for (let k = 1; k <= 9 && f * k < 9000; k++)
          c.osc({ f: f * det * k * Math.sqrt(1 + B * k * k), dur: Math.min(3.4, (4.2 * Math.sqrt(260 / f)) / (0.6 + k * 0.45)), a: 0.003, v: 0.6 / Math.pow(k, 1.45) });
      c.noise({ type: 'lp', f: 480, dur: 0.05, a: 0.001, v: 0.3 });
    },
  },
  // the great organ: principal pipes stacked up to the bright mixture, with a breath as they speak
  organ: {
    dark: true, every: 4, release: 0.18, gain: 0.62, len: 3,
    make: (c, f) => {
      const pipe = (r: number, v: number) => section(c, f * r, 2, 0.0009, 0.035, (p) => v * (Math.sin(TAU * p) + 0.32 * Math.sin(TAU * 2 * p) + 0.12 * Math.sin(TAU * 3 * p)), 0.0004);
      for (const [r, v] of [[0.5, 0.4], [1, 1], [2, 0.62], [3, 0.26], [4, 0.3], [5, 0.1], [6, 0.13], [8, 0.1]]) if (f * r < 9000) pipe(r, v);
      c.noise({ f: f * 3, q: 3, dur: 0.07, a: 0.008, v: 0.7 });
      return [0.9, 2.9];
    },
  },
  // a small, breathy organ for quiet rooms
  flue: {
    dark: true, every: 4, release: 0.25, gain: 0.8, len: 3,
    make: (c, f) => {
      section(c, f, 2, 0.0012, 0.07, (p) => Math.sin(TAU * p) + 0.16 * Math.sin(TAU * 2 * p) + 0.05 * Math.sin(TAU * 4 * p), 0.0006);
      c.noise({ f: f * 2, q: 5, dur: 2.99, a: 0.05, hold: 2.9, v: 0.12 });
      return [0.9, 2.9];
    },
  },
  // a string orchestra
  strings: {
    dark: true, every: 3, release: 0.28, gain: 0.8, len: 3.6,
    make: (c, f) => {
      section(c, f, 7, 0.0042, 0.11, saw, 0.0045);
      const top = Math.min(6500, 1500 + f * 4);
      formants(c, [[290, 1.4, 0.5], [520, 1.6, 0.45], [1150, 1.2, 0.4], [2600, 1, 0.28]], 0.5);
      c.filter('lp', top, 0.6).filter('hp', Math.max(60, f * 0.6));
      return [1.1, 3.5];
    },
  },
  // the same players, short off-the-string bows
  stacc: {
    every: 3, release: 0.1, ring: true, gain: 0.95, len: 0.42, takes: 2,
    make: (c, f) => {
      section(c, f, 6, 0.004, 0.006, saw, 0);
      c.noise({ f: 2600, q: 0.8, dur: 0.035, a: 0.002, v: 0.9 });
      formants(c, [[290, 1.4, 0.5], [560, 1.6, 0.5], [1400, 1.2, 0.5], [2900, 1, 0.3]], 0.5);
      c.map((x, i) => x * Math.exp((-i / SR) * 11)).filter('lp', Math.min(7000, 2200 + f * 4), 0.6);
    },
  },
  // one violin (or, low down, one cello), leaning into its vibrato
  violin: {
    dark: true, every: 2, release: 0.12, gain: 0.85, len: 3.4,
    make: (c, f) => {
      let p = 0;
      const n = c.d.length, sc = new Clip(3.4, c.r);
      sc.noise({ f: 3200, q: 0.7, dur: 3.39, a: 0.03, hold: 3.3, v: 0.05 });
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        const vib = 0.0085 * Math.min(1, Math.max(0, (t - 0.18) * 2.6)) * Math.sin(TAU * 5.6 * t);
        const scoop = -0.012 * Math.exp(-t * 38);
        const dp = (f * (1 + vib + scoop)) / SR;
        p = (p + dp) % 1;
        c.d[i] = (saw(p, dp) + sc.d[i]) * Math.min(1, t / 0.045) * (1 + 0.1 * Math.sin(TAU * 5.6 * t));
      }
      const lo = f < 220 ? 0.55 : 1; // a cello's body is bigger
      formants(c, [[285 * lo, 3, 0.5], [470 * lo, 3.5, 0.7], [700 * lo, 3, 0.45], [1250 * lo, 2.5, 0.5], [2900 * lo, 1.6, 0.6]], 0.28);
      c.filter('lp', 6500, 0.6).filter('hp', f * 0.7);
      return [1.0, 1.0 + 11 / 5.6]; // whole turns of the vibrato, so the loop is smooth
    },
  },
  // a choir singing "ah" somewhere behind the altar
  choir: {
    dark: true, every: 3, release: 0.45, gain: 0.95, len: 4,
    make: (c, f) => {
      section(c, f, 7, 0.0065, 0.2, saw, 0.0065);
      c.noise({ type: 'bp', f: 1800, q: 0.7, dur: 3.99, a: 0.2, hold: 3.7, v: 0.12 });
      formants(c, f < 260 ? [[620, 7, 1], [1040, 8, 0.55], [2450, 9, 0.2], [2900, 9, 0.14]] : [[790, 6, 1], [1200, 8, 0.5], [2850, 9, 0.2], [3500, 9, 0.1]], 0.025);
      return [1.2, 3.9];
    },
  },
  // boys' voices, "oo": thin and cold
  oo: {
    dark: true, every: 3, release: 0.4, gain: 0.95, len: 4,
    make: (c, f) => {
      section(c, f, 5, 0.005, 0.16, (p, dp) => 0.3 * saw(p, dp) + Math.sin(TAU * p), 0.006);
      formants(c, [[380, 4, 0.7], [820, 7, 0.3]], 0.35);
      c.noise({ f: f * 2, q: 2, dur: 3.99, a: 0.15, hold: 3.7, v: 0.05 }).filter('lp', 2600);
      return [1.2, 3.9];
    },
  },
  // horns: the harder the note is held, the brassier
  horn: {
    dark: true, every: 3, release: 0.16, gain: 0.8, len: 2.8,
    make: (c, f) => {
      section(c, f, 3, 0.0022, 0.05, saw, 0.0025);
      const lp = new Svf('lp', f * 2, 0.8);
      c.map((x, i) => {
        const t = i / SR;
        if (i % 32 === 0) lp.set(f * (1.5 + 5.5 * Math.min(1, t / 0.09) * (0.75 + 0.25 * Math.exp(-t * 3))), 0.8);
        return lp.run(x);
      });
      formants(c, [[480, 2, 0.5], [1150, 2, 0.3]], 0.7);
      return [0.9, 2.7];
    },
  },
  // a wooden flute, half air
  flute: {
    dark: true, every: 3, release: 0.1, gain: 0.85, len: 3,
    make: (c, f) => {
      let p = 0;
      for (let i = 0; i < c.d.length; i++) {
        const t = i / SR, vb = Math.sin(TAU * 5 * t) * Math.min(1, Math.max(0, (t - 0.25) * 2));
        p += (f * (1 + 0.0035 * vb - 0.01 * Math.exp(-t * 50))) / SR;
        c.d[i] = (Math.sin(TAU * p) + 0.22 * Math.sin(TAU * 2 * p) + 0.09 * Math.sin(TAU * 3 * p)) * Math.min(1, t / 0.04) * (1 + 0.14 * vb);
      }
      c.noise({ f: f * 1.02, q: 4, dur: 2.99, a: 0.02, hold: 2.95, v: 0.25 });
      c.noise({ f: 4200, q: 0.8, dur: 0.05, a: 0.004, v: 0.2 });
      return [1.0, 2.8];
    },
  },
  // the lead guitar: an over-wound amp that sings on, with a slow shake on long notes
  guitar: {
    dark: true, every: 2, release: 0.07, gain: 0.72, len: 3.6,
    make: (c, f) => {
      const n = c.d.length;
      let p = 0;
      for (let i = 0; i < n; i++) {
        const t = i / SR;
        const vib = 0.0075 * Math.min(1, Math.max(0, (t - 0.28) * 2.2)) * Math.sin(TAU * 5.4 * t);
        const dp = (f * (1 + vib - 0.022 * Math.exp(-t * 55))) / SR; // a little scoop into the note
        p = (p + dp) % 1;
        const sq = saw(p, dp) - 0.7 * saw((p + 0.27) % 1, dp); // the neck pickup's hollow
        c.d[i] = sq * (0.5 + 0.5 * Math.exp(-t * 2.2)) * Math.min(1, t / 0.003);
      }
      c.noise({ f: 2400, q: 0.8, dur: 0.018, a: 0.0005, v: 1.2 });
      c.filter('lp', 3600, 0.8);
      amp(c, 7, 4600);
      return [1.0, 1.0 + 13 / 5.4];
    },
  },
  // rhythm guitar: root, fifth and octave through one roaring amp
  power: {
    dark: true, every: 2, release: 0.05, gain: 0.7, len: 3, takes: 2,
    make: (c, f, take) => {
      for (const [r, v] of [[1, 1], [1.4983, 0.8], [2, 0.6]]) c.pluck({ f: f * r * (take ? 1.0016 : 0.9988), dur: 3, ring: 7, bright: 0.85, pos: 0.16, v });
      c.noise({ f: 1800, q: 0.8, dur: 0.015, v: 1 });
      amp(c, 26, take ? 4300 : 4800);
    },
  },
  // the same, palm on the strings: chug
  chug: {
    every: 2, release: 0.04, ring: true, gain: 0.85, len: 0.24, takes: 2,
    make: (c, f, take) => {
      for (const [r, v] of [[1, 1], [1.4983, 0.5]]) c.pluck({ f: f * r * (take ? 1.0016 : 0.9988), dur: 0.24, ring: 0.32, bright: 0.6, pos: 0.16, v });
      c.osc({ f: f * 0.99, dur: 0.16, v: 0.7 });
      c.noise({ f: 1500, q: 0.8, dur: 0.01, v: 1.2 });
      amp(c, 16, 3400);
    },
  },
  // picked electric bass
  bass: {
    dark: true, every: 3, release: 0.06, gain: 0.85, len: 2.6,
    make: (c, f) => {
      c.pluck({ f, dur: 2.6, ring: 4.5, bright: 0.75, pos: 0.12, v: 1 });
      c.osc({ f, dur: 2.6, a: 0.004, hold: 0.6, v: 0.75 });
      c.noise({ f: 1700, q: 1, dur: 0.012, v: 0.8 });
      c.norm().map((x) => Math.tanh(x * 2.6)).peak(800, 1.5, 0.9).filter('lp', 2600);
    },
  },
  // cellos and basses with the bow dug in
  contra: {
    dark: true, every: 4, release: 0.2, gain: 0.9, len: 3.2,
    make: (c, f) => {
      section(c, f, 4, 0.003, 0.06, saw, 0.002);
      c.osc({ f, dur: 3.19, a: 0.05, hold: 3.1, v: 0.5 });
      formants(c, [[180, 1.5, 0.6], [420, 1.8, 0.4], [900, 1.4, 0.2]], 0.5);
      c.filter('lp', 1500, 0.7);
      return [1, 3.1];
    },
  },
  // tubular bells
  bell: {
    every: 4, release: 0.6, ring: true, gain: 0.7, len: 3.4,
    make: (c, f) => {
      c.modal({ f, modes: TUBE });
      c.noise({ f: Math.min(5000, f * 4), q: 1.2, dur: 0.02, v: 0.35 });
    },
  },
  // a music box
  box: {
    every: 4, release: 0.5, ring: true, gain: 0.75, len: 2,
    make: (c, f) => {
      c.modal({ f, modes: [[1, 1, 1.9], [2.01, 0.16, 1], [5.95, 0.3, 0.3], [9.1, 0.1, 0.1]] });
      c.noise({ f: 5200, q: 2, dur: 0.006, v: 0.35 });
    },
  },
  timp: {
    dark: true, every: 3, release: 0.4, ring: true, gain: 1, len: 1.9,
    make: (c, f) => {
      c.modal({ f, modes: [[1, 1, 1.7], [1.5, 0.6, 1.1], [1.98, 0.42, 0.8], [2.44, 0.25, 0.5]], bend: 0.03 });
      c.noise({ type: 'lp', f: 900, to: 160, dur: 0.12, v: 0.9 });
    },
  },
  // the same strings, plucked: dry and wooden
  pizz: {
    dark: true, every: 3, release: 0.3, ring: true, gain: 1, len: 1, takes: 2,
    make: (c, f) => {
      c.pluck({ f, dur: 0.95, ring: Math.min(1.1, 150 / f + 0.35), bright: 0.4, pos: 0.24, v: 1 });
      c.osc({ f, dur: 0.35, a: 0.002, v: 0.4 });
      c.noise({ type: 'lp', f: 900, dur: 0.025, v: 0.3 });
      formants(c, [[290, 1.4, 0.5], [560, 1.6, 0.35]], 0.7);
    },
  },
  // a clarinet down in its low, hollow register
  clar: {
    dark: true, every: 3, release: 0.12, gain: 0.8, len: 3,
    make: (c, f) => {
      const hz = [1, 2, 3, 4, 5, 7, 9].map((k) => [k, k % 2 ? 1 / Math.pow(k, 1.15) : 0.05]).filter(([k]) => f * k < 5200);
      let p = 0;
      for (let i = 0; i < c.d.length; i++) {
        const t = i / SR, vb = Math.sin(TAU * 4.6 * t) * Math.min(1, Math.max(0, (t - 0.4) * 1.5));
        p += (f * (1 + 0.0025 * vb - 0.006 * Math.exp(-t * 40))) / SR;
        let y = 0;
        for (const [k, v] of hz) y += v * Math.sin(TAU * k * p) * Math.min(1, t / (0.03 + 0.012 * k)); // the top speaks last
        c.d[i] = y * (1 + 0.08 * vb);
      }
      c.noise({ f: 1500, q: 0.7, dur: 2.99, a: 0.03, hold: 2.95, v: 0.05 }).filter('lp', 2600 + f * 2, 0.6);
      return [1.0, 1.0 + 8 / 4.6]; // whole turns of the vibrato
    },
  },
  // a barrel organ: two reeds a hair apart, wheezing on every turn of the crank
  barrel: {
    dark: true, every: 3, release: 0.07, gain: 0.62, len: 3,
    make: (c, f) => {
      const pulse = (p: number, dp: number) => saw(p, dp) - saw((p + 0.32) % 1, dp);
      section(c, f, 2, 0.0045, 0.018, pulse, 0);
      section(c, f * 2, 1, 0, 0.03, (p) => 0.5 * Math.sin(TAU * p), 0);
      c.map((x, i) => x * (1 + 0.16 * Math.sin((TAU * 5 * i) / SR)));
      formants(c, [[700, 1.5, 0.5], [1500, 2, 0.4], [2700, 2, 0.25]], 0.4);
      c.noise({ f: 2200, q: 1, dur: 0.03, a: 0.002, v: 0.5 }).filter('hp', 180);
      return [1.0, 2.8];
    },
  },
  // wet fingers round the rims of glasses
  glass: {
    dark: true, every: 3, release: 0.7, gain: 0.85, len: 4,
    make: (c, f) => {
      section(c, f, 3, 0.0016, 0.3, (p) => Math.sin(TAU * p) + 0.09 * Math.sin(TAU * 2 * p) + 0.05 * Math.sin(TAU * 3 * p), 0.0008);
      c.map((x, i) => x * (1 + 0.14 * Math.sin((TAU * 4 * i) / SR)));
      c.noise({ f: Math.min(7000, f * 4), q: 6, dur: 3.99, a: 0.25, hold: 3.6, v: 0.06 });
      return [1.25, 3.75];
    },
  },
  // something breathing under the floor
  drone: {
    dark: true, every: 5, release: 1, gain: 0.85, len: 6,
    make: (c, f) => {
      section(c, f, 3, 0.004, 0.9, saw, 0.001);
      section(c, f * 1.4983, 2, 0.003, 1.2, (p) => 0.5 * Math.sin(TAU * p), 0.001);
      const lp = new Svf('lp', 200, 1.4);
      c.map((x, i) => {
        if (i % 32 === 0) lp.set(260 + 170 * Math.sin((TAU * i) / SR / 4), 1.4); // one breath every 4 s: the loop's length
        return lp.run(x);
      });
      c.noise({ type: 'lp', f: 220, dur: 5.99, a: 0.8, hold: 5.1, v: 0.4 });
      return [1.8, 5.8];
    },
  },
};

// ------------------------------------------------------------------ the kit

/** Drum letters used in songs.ts patterns. */
export const DRUMS: Record<string, { len: number; gain: number; takes?: number; pan?: number; make: (c: Clip) => void }> = {
  // kick
  k: { len: 0.45, gain: 0.27, takes: 2, make: (c) => {
    c.osc({ f: 190, to: 47, g: 0.022, dur: 0.42, a: 0.0008, v: 1.2 });
    c.noise({ f: 3400, q: 0.8, dur: 0.012, v: 0.7 }).noise({ type: 'lp', f: 500, dur: 0.05, v: 0.5 }).drive(2.2);
  } },
  // snare: the head, the wires, the room
  s: { len: 0.42, gain: 0.72, takes: 3, make: (c) => {
    c.osc({ f: 330, to: 192, g: 0.012, dur: 0.14, v: 0.9 }).osc({ f: 480, to: 288, g: 0.01, dur: 0.08, v: 0.4 });
    c.noise({ f: 4300, q: 0.5, dur: 0.24, v: 0.9 }).noise({ type: 'hp', f: 1900, dur: 0.13, v: 0.6 });
    c.noise({ type: 'hp', f: 1500, dur: 0.008, v: 1.2 }).drive(2.2);
  } },
  // ghost snare
  g: { len: 0.16, gain: 0.4, takes: 3, make: (c) => {
    c.osc({ f: 230, to: 185, dur: 0.06, v: 0.6 }).noise({ f: 3600, q: 0.6, dur: 0.1, v: 1 });
  } },
  // closed hat, open hat
  h: { len: 0.08, gain: 0.6, takes: 4, pan: 0.3, make: (c) => {
    for (const f of [3150, 4320, 5470, 6240, 7830]) c.osc({ w: 'square', f, dur: 0.05, v: 0.25 });
    c.filter('hp', 6800).noise({ type: 'hp', f: 8200, dur: 0.045, v: 0.9 });
  } },
  o: { len: 0.4, gain: 0.5, takes: 2, pan: 0.3, make: (c) => {
    for (const f of [3150, 4320, 5470, 6240, 7830]) c.osc({ w: 'square', f, dur: 0.36, v: 0.25 });
    c.filter('hp', 6500).noise({ type: 'hp', f: 7600, dur: 0.36, v: 0.8 });
  } },
  // crash, ride
  c: { len: 2.4, gain: 0.85, takes: 2, pan: -0.35, make: (c) => {
    for (let i = 0; i < 14; i++) c.osc({ f: c.rnd(2400, 9500), dur: c.rnd(0.6, 2.2), v: 0.12 });
    c.noise({ type: 'hp', f: 4200, dur: 2.2, v: 0.8 }).noise({ f: 2600, q: 0.6, dur: 0.4, v: 0.6 });
  } },
  r: { len: 1, gain: 0.55, takes: 2, pan: -0.3, make: (c) => {
    c.modal({ f: 3180, modes: [[1, 1, 0.5], [1.47, 0.7, 0.7], [2.09, 0.6, 0.6], [2.56, 0.4, 0.4]] }).noise({ type: 'hp', f: 7000, dur: 0.6, v: 0.35 });
  } },
  // toms, high to low
  t: { len: 0.5, gain: 0.42, pan: 0.25, make: (c) => tom(c, 176) },
  m: { len: 0.55, gain: 0.45, pan: 0, make: (c) => tom(c, 128) },
  f: { len: 0.7, gain: 0.42, pan: -0.25, make: (c) => tom(c, 86) },
  // a big frame drum, fingers on its rim
  D: { len: 0.9, gain: 0.36, takes: 2, make: (c) => {
    c.osc({ f: 118, to: 66, g: 0.03, dur: 0.8, v: 1.1 }).noise({ type: 'lp', f: 900, to: 200, dur: 0.09, v: 0.9 }).osc({ f: 168, dur: 0.3, v: 0.2 }).drive(1.5);
  } },
  d: { len: 0.2, gain: 0.5, takes: 3, pan: 0.2, make: (c) => {
    c.osc({ f: 330, to: 270, dur: 0.1, v: 0.8 }).noise({ f: 2300, q: 1, dur: 0.05, v: 0.9 });
  } },
  // tambourine, wood block, clock tick
  j: { len: 0.22, gain: 0.42, takes: 3, pan: -0.25, make: (c) => {
    c.scatter(10, 0, 0.06, (at) => c.noise({ f: c.rnd(6500, 9500), q: 4, at, dur: 0.12, v: 1 }));
  } },
  w: { len: 0.12, gain: 0.6, takes: 2, pan: 0.35, make: (c) => {
    c.modal({ f: 880, modes: [[1, 1, 0.09], [2.5, 0.4, 0.04]] });
  } },
  q: { len: 0.06, gain: 0.6, takes: 2, pan: -0.2, make: (c) => {
    c.modal({ f: 2350, modes: [[1, 1, 0.03], [1.7, 0.6, 0.02]] }).noise({ type: 'hp', f: 5000, dur: 0.006, v: 0.7 });
  } },
  // hammer on anvil, chains dropped on stone
  A: { len: 1.1, gain: 0.5, takes: 2, pan: -0.15, make: (c) => {
    c.modal({ f: 830, modes: [[1, 1, 0.8], [2.76, 0.8, 0.6], [5.4, 0.5, 0.3], [8.9, 0.3, 0.15]] }).noise({ type: 'hp', f: 2500, dur: 0.02, v: 1 }).osc({ f: 150, to: 80, dur: 0.12, v: 0.7 });
  } },
  z: { len: 0.4, gain: 0.55, takes: 3, pan: 0.2, make: (c) => {
    c.scatter(14, 0, 0.22, (at) => c.modal({ f: c.rnd(1500, 4600), modes: [[1, 1, 0.09], [2.76, 0.5, 0.05]], at, v: c.rnd(0.3, 1) }));
  } },
  // a swell of cymbal and air into the next bar
  u: { len: 1.6, gain: 0.6, make: (c) => {
    c.noise({ type: 'hp', f: 3800, dur: 1.59, a: 1.5, v: 1 }).noise({ f: 700, to: 2400, dur: 1.59, a: 1.5, v: 0.5 });
  } },
  // one enormous drum in an empty hall
  B: { len: 2, gain: 0.5, make: (c) => {
    c.osc({ f: 105, to: 38, g: 0.05, dur: 1.6, v: 1.3 }).noise({ type: 'lp', f: 700, to: 90, dur: 0.4, v: 0.9 }).drive(1.8);
  } },
  // a gust round a tower
  W: { len: 6, gain: 0.3, takes: 3, make: (c) => {
    const f = c.rnd(340, 460);
    c.noise({ f, to: f * 2.1, g: 1.6, q: 2.2, dur: 5.9, a: 2.4, v: 1 }).noise({ f: f * 2.4, to: f * 3.6, g: 2, q: 5, dur: 5.4, a: 2.8, v: 0.5 });
  } },
  // embers: a soft roar with sparks popping in it
  e: { len: 3.4, gain: 0.4, takes: 3, pan: 0.1, make: (c) => {
    c.scatter(16, 0.1, 3, (at) => c.noise({ f: c.rnd(1400, 5200), q: 1.4, at, dur: c.rnd(0.006, 0.03), a: 0.0004, v: c.rnd(0.3, 1) }));
    c.noise({ type: 'lp', f: 260, dur: 3.35, a: 1.2, hold: 0.8, v: 0.35 });
  } },
  // a drop of water falling a long way
  p: { len: 0.9, gain: 0.4, takes: 4, pan: 0.3, make: (c) => {
    const f = c.rnd(620, 1150);
    c.osc({ f, to: f * 1.9, g: 0.03, dur: 0.11, a: 0.002, v: 1 }).noise({ type: 'hp', f: 3000, dur: 0.01, v: 0.25 }).echo(0.21, 0.32, 3);
  } },
  // a knock on a very heavy door, from the far side
  K: { len: 1.4, gain: 0.6, takes: 2, make: (c) => {
    c.osc({ f: 128, to: 62, g: 0.02, dur: 0.5, v: 1.2 }).modal({ f: 174, modes: [[1, 0.6, 0.35], [1.62, 0.4, 0.22], [2.7, 0.25, 0.12]] });
    c.noise({ type: 'lp', f: 1100, to: 200, dur: 0.07, v: 0.8 }).drive(1.5).echo(0.33, 0.16, 2);
  } },
};
function tom(c: Clip, f: number) {
  c.osc({ f: f * 1.7, to: f, g: 0.03, dur: 0.42, v: 1 }).osc({ f: f * 1.6, dur: 0.12, v: 0.25 }).noise({ type: 'lp', f: 2600, to: 300, dur: 0.06, v: 0.6 }).drive(1.6);
}

export const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

/** The painted note nearest to MIDI note `n` on this instrument. */
export function rootOf(inst: string, n: number) {
  const e = INSTRUMENTS[inst].every;
  return Math.round(n / e) * e;
}
export const takesOf = (inst: string) => INSTRUMENTS[inst]?.takes || DRUMS[inst.slice(5)]?.takes || 1;

/** Paint one note. Drums are asked for as 'drum:<letter>' (the note is ignored). */
export function renderNote(inst: string, root: number, take: number): Sample {
  const rng = makeRng(`${inst}:${root}:${take}`);
  if (inst.startsWith('drum:')) {
    const def = DRUMS[inst.slice(5)], c = new Clip(def.len, rng);
    def.make(c);
    return { d: c.norm(0.9).d, sr: SR };
  }
  const def = INSTRUMENTS[inst], f = mtof(root);
  const c = new Clip(typeof def.len === 'number' ? def.len : def.len(f), rng);
  const loop = def.make(c, f, take);
  // even out loudness by the note's body, not its first tick
  const loud = (a: number, b: number) => {
    let s = 0;
    const i0 = Math.floor(a * SR), i1 = Math.min(c.d.length, Math.floor(b * SR));
    for (let i = i0; i < i1; i++) s += c.d[i] * c.d[i];
    return Math.sqrt(s / Math.max(1, i1 - i0));
  };
  const rms = loop ? loud(loop[0], loop[1]) : loud(0, 0.2);
  const k = 0.2 / Math.max(1e-6, rms);
  let peak = 0;
  for (const x of c.d) peak = Math.max(peak, Math.abs(x * k));
  c.map((x) => x * (peak > 0.98 ? (k * 0.98) / peak : k));
  if (loop) c.seam(loop[0], loop[1], Math.min(0.5, loop[0] * 0.8));
  if (!def.dark) return { d: c.d, sr: SR, loop: loop || undefined };
  c.filter('lp', 9000, 0.54).filter('lp', 9000, 1.3);
  const half = new Float32Array(c.d.length >> 1);
  for (let i = 0; i < half.length; i++) half[i] = c.d[i * 2];
  return { d: half, sr: SR / 2, loop: loop || undefined };
}
