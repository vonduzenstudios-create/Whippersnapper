// Every sound effect, drawn with the tools in dsp.ts. A sound is a recipe: `make` paints it into
// a clip, and the rest says how it's played. Sounds heard all the time come in a few variants
// (`n`), each painted with different random grit, so a flurry of blows never sounds like a machine.
import { Clip, makeRng, Mode } from './dsp';

export interface SfxDef {
  /** Length in seconds. */
  len: number;
  /** Loudness, 0..1 (every recipe is scaled to the same peak first). */
  vol: number;
  /** How many variants to paint. */
  n?: number;
  /** Echo: share sent to the room's reverb. */
  verb?: number;
  /** Random pitch spread each time it plays (0.04 = up to 4% either way). */
  jit?: number;
  /** How far the music dips under it (0..1), and it swells back after. */
  duck?: number;
  /** Shortest time between two of these, in seconds. */
  gap?: number;
  /** What the `p` of AudioEngine.play(name, p) means: a pitch (default) or a loudness. */
  p?: 'pitch' | 'gain';
  make: (c: Clip) => void;
}

// what things are made of, as the modes they ring with when struck
const IRON: Mode[] = [[1, 1, 0.5], [2.76, 0.7, 0.36], [5.4, 0.5, 0.22], [8.9, 0.35, 0.12], [13.3, 0.2, 0.07]];
const BRONZE: Mode[] = [[0.5, 0.5, 1], [1, 1, 0.8], [1.19, 0.6, 0.7], [1.5, 0.35, 0.5], [2, 0.6, 0.45], [2.74, 0.35, 0.3], [4.1, 0.2, 0.16], [5.4, 0.12, 0.1]];
const WOOD: Mode[] = [[1, 1, 0.09], [2.3, 0.6, 0.06], [3.9, 0.4, 0.04], [6.1, 0.2, 0.025]];
const BONE: Mode[] = [[1, 1, 0.05], [1.62, 0.8, 0.04], [2.9, 0.6, 0.03], [4.4, 0.35, 0.02]];
const GLASS: Mode[] = [[1, 1, 0.35], [1.83, 0.7, 0.25], [2.91, 0.6, 0.2], [4.3, 0.4, 0.12]];
const long = (m: Mode[], k: number): Mode[] => m.map(([r, a, t]) => [r, a, t * k]);

// ---- building blocks shared by many sounds

/** The weight under a blow: a low drum that drops in pitch. */
const thump = (c: Clip, f: number, dur: number, v: number, at = 0) => c.osc({ f: f * 3.2, to: f, g: 0.018, dur, v, at, a: 0.0008 });
/** The first instant of a blow: a tick of raw noise that makes it land. */
const snap = (c: Clip, f: number, v: number, at = 0, dur = 0.012) => c.noise({ type: 'hp', f, dur, v, at, a: 0.0002 });
/** Rubble: `n` little knocks falling over `span` seconds. */
const rubble = (c: Clip, n: number, at: number, span: number, lo: number, hi: number, v: number) =>
  c.scatter(n, at, at + span, (t) => c.modal({ f: c.rnd(lo, hi), modes: BONE, at: t, v: v * c.rnd(0.3, 1) * (1 - (t - at) / (span * 1.3)) }), 1.5);
/** A creature's throat: a rough buzz through two mouth shapes that slide. */
function voice(c: Clip, o: { f: number; to: number; dur: number; rough?: number; mouth: [number, number]; mouthTo?: [number, number]; v?: number; at?: number; a?: number }) {
  const { f, to, dur, rough = 0.35, mouth, mouthTo = mouth, v = 1, at = 0, a = 0.03 } = o;
  const raw = new Clip(dur, c.r);
  for (const d of [1, 1.013, 0.503]) raw.osc({ w: 'saw', f: f * d, to: to * d, g: dur / 2, dur, a, hold: dur * 0.45, v: d < 1 ? 0.8 : 0.6, fm: rough, fmr: 0.47 });
  raw.noise({ type: 'lp', f: 1800, dur, a, hold: dur * 0.4, v: 0.5 });
  const out = new Clip(dur, c.r);
  mouth.forEach((m, i) => {
    const band = new Clip(dur, c.r);
    band.d.set(raw.d);
    const steps = 24, n = band.d.length;
    // move the mouth in small steps: filter each slice, carrying on from the last
    for (let k = 0; k < steps; k++) {
      const hz = m + (mouthTo[i] - m) * (k / steps);
      const s0 = Math.floor((n * k) / steps), s1 = Math.floor((n * (k + 1)) / steps), pre = Math.max(0, s0 - 600);
      const part = new Clip((s1 - pre) / 44100, c.r);
      part.d.set(raw.d.subarray(pre, Math.min(s1, pre + part.d.length)));
      part.filter('bp', hz, 3.5);
      for (let j = s0; j < s1; j++) band.d[j] = part.d[j - pre] || 0;
    }
    out.mix(band, i ? 0.7 : 1);
  });
  out.mix(raw, 0.12);
  c.mix(out.drive(2.2), v, at);
}

export const SFX: Record<string, SfxDef> = {
  // ================================================================ her attacks

  // the whip: air tearing as it comes over her shoulder, then the crack (at 95 ms, the frame it
  // starts to bite: see ATK_WIND in player.ts) and its slap back off the walls
  whip: {
    len: 0.55, vol: 0.95, n: 4, verb: 0.22, jit: 0.04,
    make: (c) => {
      c.noise({ f: 380, to: 2600, g: 0.05, q: 1.6, dur: 0.12, a: 0.08, v: 0.4 });
      c.noise({ f: 900, to: 5200, g: 0.03, q: 2.5, at: 0.035, dur: 0.075, a: 0.055, v: 0.3 });
      const t = 0.095;
      snap(c, 2600, 1.5, t, 0.007);
      c.osc({ f: 5200, to: 700, g: 0.004, at: t, dur: 0.03, a: 0.0002, v: 0.9 });
      c.noise({ f: 2100, q: 0.9, at: t + 0.001, dur: 0.055, a: 0.0005, v: 0.95 });
      c.noise({ type: 'hp', f: 5200, at: t, dur: 0.09, a: 0.0005, v: 0.3 });
      c.noise({ f: 1500, q: 0.8, at: t + 0.058, dur: 0.07, v: 0.16 }); // slap-back
      c.noise({ f: 1200, q: 0.8, at: t + 0.13, dur: 0.1, v: 0.07 });
      c.scatter(7, t + 0.03, t + 0.3, (at) => c.modal({ f: c.rnd(2600, 5200), modes: IRON, at, v: 0.03 }), 1.4); // the links settle
      c.drive(3);
    },
  },
  // the third blow of a run: the same crack thrown with her whole body
  whipHeavy: {
    len: 0.75, vol: 0.95, n: 3, verb: 0.32, jit: 0.03,
    make: (c) => {
      c.noise({ f: 200, to: 1900, g: 0.05, q: 1.3, dur: 0.125, a: 0.085, v: 0.65 });
      c.noise({ f: 700, to: 4600, g: 0.03, q: 2, at: 0.03, dur: 0.08, a: 0.06, v: 0.35 });
      const t = 0.095;
      snap(c, 1800, 1.6, t, 0.009);
      c.osc({ f: 3900, to: 320, g: 0.006, at: t, dur: 0.05, a: 0.0002, v: 1 });
      thump(c, 62, 0.2, 0.55, t);
      c.noise({ f: 1500, q: 0.7, at: t, dur: 0.1, a: 0.0005, v: 1 });
      c.noise({ f: 1100, q: 0.8, at: t + 0.07, dur: 0.11, v: 0.24 });
      c.noise({ f: 900, q: 0.8, at: t + 0.16, dur: 0.16, v: 0.12 });
      c.scatter(10, t + 0.03, t + 0.42, (at) => c.modal({ f: c.rnd(2200, 4600), modes: IRON, at, v: 0.035 }), 1.4);
      c.drive(3);
    },
  },
  // a quick lash of the dangling chain: no wind-up, mostly links
  flick: {
    len: 0.26, vol: 0.5, n: 3, verb: 0.12, jit: 0.07,
    make: (c) => {
      c.noise({ f: 900, to: 3800, g: 0.03, q: 1.8, dur: 0.07, a: 0.04, v: 0.6 });
      snap(c, 3200, 0.8, 0.05, 0.006);
      c.noise({ f: 2600, q: 1, at: 0.05, dur: 0.035, v: 0.5 });
      c.scatter(9, 0.04, 0.2, (at) => c.modal({ f: c.rnd(2400, 5600), modes: IRON, at, v: 0.07 }));
    },
  },

  // ---- the blow landing. impact.ts stacks these: a body (`thud`), what it struck (`hit_*`),
  // and for the best blows a `crit` or a `kill` on top.
  thud: {
    len: 0.34, vol: 0.72, n: 3, jit: 0.04, gap: 0.02,
    make: (c) => {
      snap(c, 1500, 0.7);
      thump(c, 54, 0.3, 1);
      c.osc({ w: 'tri', f: 420, to: 95, g: 0.012, dur: 0.09, v: 0.65 });
      c.noise({ type: 'lp', f: 2400, to: 260, g: 0.02, dur: 0.12, v: 0.7 });
      c.drive(2.6);
    },
  },
  hit_flesh: {
    len: 0.3, vol: 0.75, n: 4, jit: 0.06, gap: 0.02,
    make: (c) => {
      snap(c, 2200, 0.9, 0, 0.006);
      c.noise({ f: 1150, to: 480, g: 0.02, q: 1.1, dur: 0.085, v: 1 }); // the slap
      c.noise({ type: 'lp', f: 900, to: 220, dur: 0.14, v: 0.6 });
      c.scatter(6, 0.012, 0.13, (at) => c.osc({ f: c.rnd(300, 620), to: c.rnd(700, 1300), g: 0.02, at, dur: 0.028, v: 0.18 })); // wet
      c.drive(2);
    },
  },
  hit_bone: {
    len: 0.32, vol: 0.55, n: 4, jit: 0.06, gap: 0.02,
    make: (c) => {
      snap(c, 2600, 1, 0, 0.005);
      c.modal({ f: c.rnd(760, 880), modes: BONE, v: 1 });
      c.modal({ f: c.rnd(1250, 1450), modes: BONE, at: 0.004, v: 0.7 });
      c.noise({ f: 2400, q: 1.4, dur: 0.045, v: 0.7 }); // the crack
      rubble(c, 7, 0.03, 0.2, 900, 2400, 0.28);
      c.drive(1.8);
    },
  },
  hit_armor: {
    len: 0.7, vol: 0.5, n: 4, jit: 0.05, verb: 0.2, gap: 0.02,
    make: (c) => {
      snap(c, 3000, 1.1, 0, 0.006);
      c.modal({ f: c.rnd(560, 640), modes: IRON, v: 0.8, bend: 0.02 });
      c.modal({ f: c.rnd(1180, 1320), modes: long(IRON, 0.7), v: 0.5 });
      c.noise({ f: 3800, q: 1, dur: 0.06, v: 0.6 });
      c.noise({ type: 'lp', f: 700, to: 200, dur: 0.1, v: 0.6 });
      c.drive(1.8);
    },
  },
  hit_ghost: {
    len: 0.6, vol: 0.5, n: 3, jit: 0.06, verb: 0.5, gap: 0.02,
    make: (c) => {
      snap(c, 3500, 0.5);
      c.noise({ f: 2600, to: 420, g: 0.08, q: 3, dur: 0.4, v: 1 });
      for (const f of [466, 494, 740]) c.osc({ f: f * 1.3, to: f * 0.7, g: 0.15, dur: 0.5, v: 0.22, vib: 0.02, vibf: 9 });
      c.drive(1.5);
    },
  },
  hit_ooze: {
    len: 0.36, vol: 0.6, n: 4, jit: 0.08, gap: 0.02,
    make: (c) => {
      c.noise({ type: 'lp', f: 1500, to: 240, g: 0.03, q: 2.2, dur: 0.16, v: 1 });
      c.scatter(12, 0, 0.24, (at) => c.osc({ f: c.rnd(160, 420), to: c.rnd(500, 1100), g: 0.018, at, dur: c.rnd(0.025, 0.06), v: 0.35 }));
      c.osc({ f: 190, to: 70, dur: 0.14, v: 0.6 });
      c.drive(1.7);
    },
  },
  hit_wood: {
    len: 0.34, vol: 0.55, n: 4, jit: 0.06, gap: 0.02,
    make: (c) => {
      snap(c, 1800, 0.9);
      c.modal({ f: c.rnd(300, 350), modes: long(WOOD, 1.4), v: 1 });
      c.modal({ f: c.rnd(520, 610), modes: WOOD, at: 0.003, v: 0.7 });
      c.scatter(6, 0.01, 0.16, (at) => c.noise({ f: c.rnd(1400, 3600), q: 3, at, dur: 0.02, v: 0.4 })); // splinters
      c.drive(1.7);
    },
  },
  hit_paper: {
    len: 0.36, vol: 0.55, n: 3, jit: 0.07, gap: 0.02,
    make: (c) => {
      c.noise({ f: 1500, to: 700, q: 0.9, dur: 0.06, v: 1 });
      c.osc({ f: 260, to: 120, dur: 0.07, v: 0.7 });
      c.scatter(16, 0.02, 0.3, (at) => c.noise({ f: c.rnd(2600, 6000), q: 1.4, at, dur: c.rnd(0.01, 0.03), v: 0.35 }));
    },
  },
  hit_stone: {
    len: 0.42, vol: 0.55, n: 3, jit: 0.05, gap: 0.02,
    make: (c) => {
      snap(c, 2400, 1);
      c.modal({ f: c.rnd(410, 470), modes: long(BONE, 1.6), v: 1 });
      c.noise({ f: 1700, q: 1, dur: 0.05, v: 0.8 });
      rubble(c, 12, 0.03, 0.32, 500, 1900, 0.35);
      c.drive(2);
    },
  },
  hit_ice: {
    len: 0.5, vol: 0.5, n: 3, jit: 0.05, verb: 0.25, gap: 0.02,
    make: (c) => {
      snap(c, 4200, 1);
      c.modal({ f: c.rnd(1300, 1500), modes: long(GLASS, 0.6), v: 0.6 });
      c.noise({ type: 'hp', f: 3600, dur: 0.06, v: 0.7 });
      c.scatter(14, 0.01, 0.3, (at) => c.modal({ f: c.rnd(2200, 6000), modes: long(GLASS, 0.3), at, v: 0.16 }), 1.6);
    },
  },
  // a critical blow: a blade of sound over the top, ringing off into the room
  crit: {
    len: 0.95, vol: 0.5, n: 2, jit: 0.03, verb: 0.5, duck: 0.25,
    make: (c) => {
      snap(c, 5000, 1.2, 0, 0.01);
      c.noise({ f: 7000, to: 1400, g: 0.03, q: 1.2, dur: 0.16, v: 0.9 });
      for (const [f, v] of [[1480, 0.5], [2217, 0.4], [2960, 0.35], [4435, 0.2]]) c.osc({ f, dur: 0.8, v, fm: 0.4, fmr: 2.76, a: 0.0005 });
      thump(c, 46, 0.3, 0.9);
      c.drive(1.6);
    },
  },
  // the killing blow: crunch, a gut-deep drop, then the body blown apart
  kill: {
    len: 0.85, vol: 0.8, n: 3, jit: 0.04, verb: 0.3, duck: 0.45,
    make: (c) => {
      snap(c, 1600, 1.2, 0, 0.012);
      thump(c, 41, 0.62, 1.25);
      c.osc({ w: 'saw', f: 230, to: 48, g: 0.03, dur: 0.18, v: 0.5 });
      c.scatter(9, 0, 0.05, (at) => c.noise({ f: c.rnd(700, 2800), q: 2.5, at, dur: c.rnd(0.012, 0.035), v: 0.8 })); // crunch
      c.noise({ type: 'lp', f: 4200, to: 180, g: 0.07, dur: 0.5, v: 0.6 });
      c.drive(3);
    },
  },
  // what's left of a monster burning away to ash
  enemyDie: {
    len: 1.0, vol: 0.42, n: 3, jit: 0.06, verb: 0.4,
    make: (c) => {
      c.noise({ f: 500, to: 3200, g: 0.3, q: 0.9, dur: 0.8, a: 0.09, v: 0.7 });
      c.noise({ type: 'lp', f: 700, to: 140, dur: 0.6, v: 0.7 });
      c.scatter(38, 0.02, 0.85, (at) => c.noise({ type: 'hp', f: c.rnd(2400, 6000), at, dur: c.rnd(0.003, 0.014), v: c.rnd(0.2, 0.8) }), 1.3);
      for (const f of [196, 207, 293]) c.osc({ f, to: f * 0.55, g: 0.4, dur: 0.8, a: 0.05, v: 0.14, vib: 0.02, vibf: 7 });
    },
  },
  // generic names older code still calls
  hit: {
    len: 0.34, vol: 0.66, n: 4, jit: 0.05,
    make: (c) => {
      snap(c, 2000, 0.9);
      thump(c, 58, 0.26, 0.9);
      c.noise({ f: 1100, to: 420, g: 0.02, q: 0.9, dur: 0.1, v: 0.9 });
      c.drive(2.2);
    },
  },
  bossHit: {
    len: 0.7, vol: 0.72, n: 3, jit: 0.04, verb: 0.3, duck: 0.25,
    make: (c) => {
      snap(c, 1700, 1.2, 0, 0.01);
      thump(c, 44, 0.42, 1.2);
      c.noise({ f: 1300, to: 380, g: 0.03, q: 0.8, dur: 0.16, v: 1 });
      c.modal({ f: 176, modes: long(IRON, 0.8), v: 0.4 });
      c.scatter(6, 0.01, 0.07, (at) => c.noise({ f: c.rnd(900, 3000), q: 2.5, at, dur: 0.02, v: 0.6 }));
      c.drive(2.8);
    },
  },
  // a blow that does nothing: steel skids off, bright and hollow, so it can't be mistaken for a hit
  clink: {
    len: 0.7, vol: 0.4, n: 3, jit: 0.05, verb: 0.3,
    make: (c) => {
      snap(c, 5200, 1, 0, 0.005);
      c.modal({ f: c.rnd(1750, 1950), modes: long(IRON, 0.9), v: 0.8, bend: 0.03 });
      c.modal({ f: c.rnd(2650, 2850), modes: long(IRON, 0.6), v: 0.45, at: 0.004 });
      c.noise({ f: 6200, to: 3000, g: 0.04, q: 2, dur: 0.12, v: 0.3 });
    },
  },

  // ---- sub-weapons
  throw: {
    len: 0.24, vol: 0.36, n: 3, jit: 0.07,
    make: (c) => {
      c.noise({ f: 600, to: 2600, g: 0.06, q: 1.5, dur: 0.17, a: 0.05, v: 1 });
      c.noise({ type: 'lp', f: 500, dur: 0.05, v: 0.4 });
    },
  },
  cross: {
    len: 0.5, vol: 0.3, n: 2, jit: 0.03, verb: 0.3,
    make: (c) => {
      for (let i = 0; i < 5; i++) {
        c.noise({ f: 1900 - i * 120, q: 3.5, at: i * 0.085, dur: 0.085, a: 0.04, v: 0.7 - i * 0.08 });
        c.osc({ f: 1174 - i * 10, at: i * 0.085, dur: 0.12, a: 0.02, v: 0.2, fm: 0.5, fmr: 2.76 });
      }
    },
  },
  glass: {
    len: 0.75, vol: 0.5, n: 3, jit: 0.05, verb: 0.3,
    make: (c) => {
      snap(c, 4500, 1.2, 0, 0.01);
      c.noise({ type: 'hp', f: 3400, dur: 0.12, v: 0.8 });
      c.scatter(26, 0, 0.5, (at) => c.modal({ f: c.rnd(1900, 7200), modes: long(GLASS, 0.5), at, v: c.rnd(0.08, 0.35) }), 2.2);
    },
  },
  fire: {
    len: 1.2, vol: 0.5, n: 2, jit: 0.05, verb: 0.15,
    make: (c) => {
      c.noise({ type: 'lp', f: 240, to: 1500, g: 0.05, dur: 0.35, a: 0.05, v: 1 }); // whoomph
      thump(c, 48, 0.3, 0.6);
      c.noise({ type: 'lp', f: 900, to: 300, dur: 1.1, a: 0.06, hold: 0.3, v: 0.6 });
      c.scatter(46, 0.05, 1.05, (at) => c.noise({ type: 'hp', f: c.rnd(1800, 5000), at, dur: c.rnd(0.002, 0.012), v: c.rnd(0.2, 0.9) }));
    },
  },
  flame: {
    len: 0.35, vol: 0.24, n: 3, jit: 0.08,
    make: (c) => {
      c.noise({ f: 420, to: 1100, q: 0.8, dur: 0.3, a: 0.06, v: 1 });
      c.scatter(9, 0, 0.28, (at) => c.noise({ type: 'hp', f: 3000, at, dur: 0.006, v: 0.5 }));
    },
  },

  // ================================================================ her body
  jump: {
    len: 0.16, vol: 0.24, n: 3, jit: 0.06,
    make: (c) => {
      c.noise({ f: 500, to: 1500, g: 0.04, q: 1, dur: 0.13, a: 0.03, v: 0.8 }); // cloth
      c.noise({ type: 'lp', f: 600, dur: 0.04, v: 0.9 }); // boot leaves stone
      c.osc({ f: 130, to: 210, dur: 0.07, v: 0.35 });
    },
  },
  land: {
    len: 0.2, vol: 0.34, n: 3, jit: 0.07,
    make: (c) => {
      thump(c, 62, 0.11, 0.8);
      c.noise({ type: 'lp', f: 1100, to: 200, g: 0.02, dur: 0.09, v: 1 });
      c.scatter(5, 0.01, 0.12, (at) => c.noise({ f: c.rnd(1500, 3400), q: 2, at, dur: 0.012, v: 0.25 }));
    },
  },
  dash: {
    len: 0.26, vol: 0.34, n: 3, jit: 0.05,
    make: (c) => {
      c.noise({ f: 1900, to: 420, g: 0.06, q: 1.2, dur: 0.22, a: 0.015, v: 1 });
      c.noise({ type: 'lp', f: 420, dur: 0.07, v: 0.7 });
    },
  },
  slide: {
    len: 0.42, vol: 0.36, n: 2, jit: 0.05,
    make: (c) => {
      c.noise({ f: 2400, to: 700, q: 1, dur: 0.38, a: 0.012, hold: 0.08, v: 1 });
      c.scatter(20, 0, 0.32, (at) => c.noise({ f: c.rnd(1500, 4200), q: 3, at, dur: 0.012, v: 0.4 }));
    },
  },
  djump: {
    len: 0.4, vol: 0.4, n: 2, jit: 0.04, verb: 0.2,
    make: (c) => {
      c.noise({ f: 420, to: 2800, g: 0.07, q: 1.2, dur: 0.24, a: 0.03, v: 1 });
      c.noise({ type: 'lp', f: 900, dur: 0.05, v: 0.8 }); // the cloak snaps open
      c.scatter(5, 0.04, 0.24, (at) => c.noise({ f: 1500, q: 1.6, at, dur: 0.03, v: 0.4 })); // feathers
    },
  },
  glide: {
    len: 0.5, vol: 0.28, n: 2, jit: 0.05,
    make: (c) => {
      for (let i = 0; i < 4; i++) c.noise({ f: 800 + i * 170, q: 1.5, at: i * 0.05, dur: 0.06, a: 0.02, v: 0.8 });
      c.noise({ type: 'lp', f: 900, to: 420, dur: 0.45, a: 0.1, v: 0.6 });
    },
  },
  swim: {
    len: 0.35, vol: 0.32, n: 3, jit: 0.08,
    make: (c) => {
      c.noise({ f: 700, to: 1500, q: 1.2, dur: 0.18, a: 0.04, v: 1 });
      c.scatter(8, 0.03, 0.28, (at) => c.osc({ f: c.rnd(260, 600), to: c.rnd(700, 1500), g: 0.02, at, dur: 0.04, v: 0.3 }));
    },
  },
  splash: {
    len: 0.7, vol: 0.45, n: 3, jit: 0.06, verb: 0.15,
    make: (c) => {
      c.noise({ type: 'lp', f: 3200, to: 400, g: 0.08, dur: 0.42, a: 0.006, v: 1 });
      c.noise({ f: 5200, q: 0.7, at: 0.03, dur: 0.35, a: 0.05, v: 0.35 });
      c.scatter(18, 0.08, 0.6, (at) => c.osc({ f: c.rnd(500, 1300), to: c.rnd(1200, 2600), g: 0.012, at, dur: 0.03, v: 0.16 }), 1.3);
    },
  },
  hurt: {
    len: 0.5, vol: 0.62, n: 3, jit: 0.04, duck: 0.4,
    make: (c) => {
      snap(c, 1500, 1);
      thump(c, 52, 0.28, 1.1);
      c.noise({ f: 900, to: 300, q: 0.9, dur: 0.14, v: 1 });
      c.osc({ w: 'saw', f: 311, to: 147, g: 0.08, dur: 0.3, a: 0.004, v: 0.3 }); // two sour notes falling: it's you who's hit
      c.osc({ w: 'saw', f: 330, to: 156, g: 0.08, dur: 0.3, a: 0.004, v: 0.3 });
      c.drive(2.4).filter('lp', 5200);
    },
  },
  death: {
    len: 2.6, vol: 0.62, verb: 0.6, duck: 0.6,
    make: (c) => {
      thump(c, 38, 0.9, 1.1);
      c.noise({ type: 'lp', f: 2400, to: 120, dur: 0.7, v: 0.7 });
      [392, 349.2, 311.1, 261.6, 196].forEach((f, i) => {
        c.osc({ w: 'saw', f, at: 0.12 + i * 0.2, dur: 0.75, a: 0.02, v: 0.22, vib: 0.008 });
        c.osc({ f: f / 2, at: 0.12 + i * 0.2, dur: 0.9, a: 0.02, v: 0.3 });
      });
      c.modal({ f: 98, modes: long(BRONZE, 2), at: 1.1, v: 0.5 });
      c.filter('lp', 3600);
    },
  },
  spike: {
    len: 0.55, vol: 0.62, jit: 0.04, n: 2, duck: 0.4,
    make: (c) => {
      c.noise({ f: 5200, to: 1800, g: 0.03, q: 3, dur: 0.12, v: 0.8 }); // the blade going in
      c.modal({ f: 1650, modes: long(IRON, 0.5), v: 0.4 });
      thump(c, 56, 0.24, 1, 0.02);
      c.noise({ type: 'lp', f: 1300, to: 240, at: 0.02, dur: 0.16, v: 1 });
      c.scatter(8, 0.04, 0.26, (at) => c.osc({ f: c.rnd(260, 480), to: c.rnd(600, 1000), g: 0.02, at, dur: 0.03, v: 0.25 }));
      c.drive(2);
    },
  },
  // the shield
  block: {
    len: 0.55, vol: 0.66, n: 3, jit: 0.05, verb: 0.2, duck: 0.2,
    make: (c) => {
      snap(c, 2400, 1.1, 0, 0.008);
      thump(c, 74, 0.2, 1);
      c.modal({ f: 215, modes: long(WOOD, 2), v: 1 });
      c.modal({ f: 930, modes: long(IRON, 0.9), v: 0.45, bend: 0.02 });
      c.noise({ f: 1600, q: 1.2, dur: 0.05, v: 0.8 });
      c.drive(2);
    },
  },
  shieldUp: {
    len: 0.16, vol: 0.24, n: 2, jit: 0.05,
    make: (c) => {
      c.noise({ f: 700, to: 1700, q: 1.4, dur: 0.09, a: 0.03, v: 0.8 });
      c.modal({ f: 420, modes: WOOD, at: 0.05, v: 0.6 });
      c.modal({ f: 1900, modes: long(IRON, 0.2), at: 0.05, v: 0.3 });
    },
  },
  shieldDown: {
    len: 0.6, vol: 0.45, jit: 0.04, n: 2, verb: 0.15,
    make: (c) => {
      c.modal({ f: 250, modes: long(WOOD, 2), v: 1 });
      c.modal({ f: 820, modes: long(IRON, 0.7), v: 0.5 });
      [0.17, 0.29, 0.37, 0.42].forEach((at, i) => c.modal({ f: 330 + i * 24, modes: WOOD, at, v: 0.6 - i * 0.12 }));
    },
  },
  // the chain on a ring
  grapple: {
    len: 0.7, vol: 0.5, n: 2, jit: 0.03, verb: 0.3,
    make: (c) => {
      snap(c, 4000, 1);
      c.modal({ f: 1180, modes: IRON, v: 0.8 });
      c.scatter(9, 0.02, 0.2, (at) => c.modal({ f: c.rnd(1800, 4200), modes: long(IRON, 0.3), at, v: 0.25 }));
      c.osc({ f: 180, to: 90, dur: 0.12, at: 0.03, v: 0.6 }); // the slack comes out
    },
  },
  chain: {
    len: 0.3, vol: 0.32, n: 4, jit: 0.08,
    make: (c) => {
      c.scatter(9, 0, 0.17, (at) => c.modal({ f: c.rnd(1500, 4400), modes: long(IRON, 0.25), at, v: c.rnd(0.3, 0.9) }));
    },
  },
  tingle: {
    len: 0.6, vol: 0.09, verb: 0.8,
    make: (c) => {
      [2637, 3136, 3951].forEach((f, i) => c.osc({ f, at: i * 0.04, dur: 0.45, a: 0.004, v: 0.6 }));
    },
  },
  // the Ashglass Ward
  ward: {
    len: 1.1, vol: 0.4, verb: 0.6,
    make: (c) => {
      [440, 660, 990, 1320].forEach((f, i) => c.osc({ f, to: f * 1.5, g: 0.12, at: i * 0.05, dur: 0.85, a: 0.05, v: 0.45, fm: 0.2, fmr: 3.01 }));
      c.noise({ type: 'hp', f: 3000, to: 7000, dur: 0.7, a: 0.2, v: 0.25 });
    },
  },
  wardHit: {
    len: 0.5, vol: 0.36, n: 3, jit: 0.05, verb: 0.5,
    make: (c) => {
      snap(c, 5000, 0.6);
      c.modal({ f: 1650, modes: GLASS, v: 1, bend: 0.06 });
      c.osc({ f: 240, to: 130, dur: 0.12, v: 0.6 });
    },
  },
  wardPop: {
    len: 0.9, vol: 0.55, verb: 0.5, duck: 0.2,
    make: (c) => {
      SFX.glass.make(c);
      c.osc({ f: 1500, to: 180, g: 0.08, dur: 0.35, v: 1 });
      thump(c, 60, 0.3, 0.8);
    },
  },
  wardOff: {
    len: 0.6, vol: 0.22, verb: 0.6,
    make: (c) => {
      [1320, 990].forEach((f, i) => c.osc({ f, to: f / 2, at: i * 0.06, dur: 0.45, a: 0.02, v: 0.6 }));
    },
  },

  // ================================================================ rewards and menus
  heart: {
    len: 0.35, vol: 0.26, verb: 0.25, jit: 0.02,
    make: (c) => {
      c.osc({ f: 988, dur: 0.12, a: 0.002, v: 0.8, fm: 0.3, fmr: 2 });
      c.osc({ f: 1480, at: 0.055, dur: 0.28, a: 0.002, v: 0.8, fm: 0.3, fmr: 2 });
    },
  },
  coin: {
    len: 0.4, vol: 0.24, jit: 0.03, verb: 0.15,
    make: (c) => {
      c.modal({ f: 1975, modes: long(GLASS, 0.4), v: 0.8 });
      c.modal({ f: 2637, modes: long(GLASS, 0.8), at: 0.055, v: 1 });
    },
  },
  item: {
    len: 1.0, vol: 0.34, verb: 0.45,
    make: (c) => {
      [523.3, 659.3, 784, 1046.5].forEach((f, i) => {
        c.osc({ f, at: i * 0.065, dur: 0.6, a: 0.002, v: 0.7, fm: 0.5, fmr: 3 });
        c.osc({ f: f * 2, at: i * 0.065, dur: 0.3, a: 0.002, v: 0.25 });
      });
    },
  },
  relic: {
    len: 3.2, vol: 0.5, verb: 0.7, duck: 0.7,
    make: (c) => {
      [196, 293.7, 392, 587.3].forEach((f) => c.osc({ w: 'saw', f, dur: 3, a: 0.5, hold: 0.8, v: 0.07, vib: 0.004 }));
      c.filter('lp', 1800);
      [392, 523.3, 659.3, 784, 1046.5, 1318.5, 1568].forEach((f, i) => {
        c.osc({ f, at: i * 0.11, dur: 1.9, a: 0.002, v: 0.4, fm: 0.6, fmr: 3.5 });
        c.osc({ f: f * 2, at: i * 0.11 + 0.02, dur: 1, a: 0.002, v: 0.12 });
      });
      c.modal({ f: 196, modes: long(BRONZE, 2.6), v: 0.35 });
    },
  },
  levelUp: {
    len: 1.8, vol: 0.42, verb: 0.5, duck: 0.4,
    make: (c) => {
      const horn = (f: number, at: number, dur: number) => {
        for (const d of [0.997, 1.003]) c.osc({ w: 'saw', f: f * d, at, dur, a: 0.012, hold: dur * 0.4, v: 0.2 });
      };
      [[392, 0], [523.3, 0.1], [659.3, 0.2], [784, 0.3]].forEach(([f, at]) => horn(f, at, 0.2));
      [523.3, 659.3, 784, 1046.5].forEach((f) => horn(f, 0.42, 1.2));
      c.filter('lp', 3400);
      c.scatter(14, 0.42, 1.2, (at) => c.modal({ f: c.rnd(2000, 5000), modes: long(GLASS, 0.6), at, v: 0.05 }));
    },
  },
  chime: {
    len: 1.2, vol: 0.16, verb: 0.8,
    make: (c) => {
      [1568, 2093].forEach((f, i) => c.osc({ f, at: i * 0.13, dur: 1, a: 0.003, v: 0.7, fm: 0.3, fmr: 3.5 }));
    },
  },
  save: {
    len: 3, vol: 0.4, verb: 0.8, duck: 0.5,
    make: (c) => {
      [220, 440, 554.4, 659.3, 880].forEach((f, i) => c.osc({ f, at: i * 0.05, dur: 2.8, a: 0.4, hold: 0.5, v: 0.35, vib: 0.004, vibf: 5 }));
      [880, 1108.7, 1318.5, 1760].forEach((f, i) => c.osc({ f, at: 0.3 + i * 0.12, dur: 1.6, a: 0.003, v: 0.16, fm: 0.5, fmr: 3.5 }));
    },
  },
  menu: {
    len: 0.09, vol: 0.2,
    make: (c) => {
      c.modal({ f: 720, modes: WOOD, v: 1 });
      snap(c, 4000, 0.3, 0, 0.004);
    },
  },
  confirm: {
    len: 0.5, vol: 0.28, verb: 0.3,
    make: (c) => {
      c.modal({ f: 587, modes: WOOD, v: 0.7 });
      c.osc({ f: 587.3, dur: 0.25, a: 0.002, v: 0.5, fm: 0.4, fmr: 2 });
      c.osc({ f: 880, at: 0.05, dur: 0.4, a: 0.002, v: 0.6, fm: 0.4, fmr: 2 });
    },
  },
  cancel: {
    len: 0.22, vol: 0.24,
    make: (c) => {
      c.modal({ f: 330, modes: long(WOOD, 1.3), v: 1 });
      c.osc({ w: 'tri', f: 330, to: 220, dur: 0.16, v: 0.5 });
    },
  },
  pause: {
    len: 0.6, vol: 0.26, verb: 0.4,
    make: (c) => {
      c.osc({ f: 880, dur: 0.3, a: 0.002, v: 0.7, fm: 0.5, fmr: 3.5 });
      c.osc({ f: 587.3, at: 0.09, dur: 0.45, a: 0.002, v: 0.7, fm: 0.5, fmr: 3.5 });
    },
  },
  mark: {
    len: 0.14, vol: 0.2,
    make: (c) => {
      c.noise({ f: 2600, q: 1.5, dur: 0.05, a: 0.01, v: 0.5 }); // a nib on paper
      c.osc({ w: 'tri', f: 880, to: 1320, dur: 0.09, v: 0.7 });
    },
  },
  talk: {
    len: 0.05, vol: 0.12, n: 3, jit: 0.12,
    make: (c) => {
      c.osc({ w: 'tri', f: 540, to: 500, dur: 0.04, a: 0.003, v: 1 });
    },
  },

  // ================================================================ the world
  candle: {
    len: 0.4, vol: 0.44, n: 3, jit: 0.07,
    make: (c) => {
      c.modal({ f: 1250, modes: long(IRON, 0.35), v: 0.5 });
      c.modal({ f: 480, modes: WOOD, v: 0.8 });
      c.noise({ f: 700, to: 3400, g: 0.05, q: 1, at: 0.015, dur: 0.24, a: 0.02, v: 0.9 }); // the flame puffs out
      c.scatter(5, 0.03, 0.2, (at) => c.modal({ f: c.rnd(1500, 3000), modes: BONE, at, v: 0.3 }));
    },
  },
  crumble: {
    len: 0.95, vol: 0.55, n: 3, jit: 0.07, verb: 0.15,
    make: (c) => {
      snap(c, 1300, 1);
      thump(c, 50, 0.3, 0.9);
      c.noise({ type: 'lp', f: 1700, to: 160, g: 0.08, dur: 0.45, v: 1 });
      rubble(c, 24, 0.03, 0.75, 260, 1500, 0.55);
      c.drive(1.9);
    },
  },
  door: {
    len: 0.9, vol: 0.5, verb: 0.3,
    make: (c) => {
      c.noise({ type: 'lp', f: 420, to: 90, dur: 0.7, a: 0.05, v: 1 });
      c.modal({ f: 92, modes: long(WOOD, 4), at: 0.5, v: 1 });
    },
  },
  gate: {
    len: 1.7, vol: 0.66, verb: 0.35, duck: 0.35,
    make: (c) => {
      c.scatter(16, 0, 0.75, (at) => c.modal({ f: c.rnd(300, 900), modes: long(IRON, 0.3), at, v: 0.2 }));
      c.noise({ type: 'lp', f: 520, to: 150, dur: 1, a: 0.05, hold: 0.4, v: 0.7 });
      thump(c, 38, 0.8, 1.3, 0.8); // and it slams home
      c.modal({ f: 148, modes: IRON, at: 0.8, v: 0.9 });
      c.noise({ type: 'lp', f: 1500, to: 120, at: 0.8, dur: 0.5, v: 0.8 });
      c.drive(1.9);
    },
  },
  lever: {
    len: 0.95, vol: 0.5, verb: 0.25,
    make: (c) => {
      c.modal({ f: 240, modes: long(IRON, 0.5), v: 0.9 });
      thump(c, 80, 0.15, 0.7);
      for (let i = 0; i < 6; i++) c.modal({ f: 1400 + i * 60, modes: long(IRON, 0.12), at: 0.08 + i * 0.055, v: 0.5 }); // the ratchet
      c.modal({ f: 620, modes: IRON, at: 0.46, v: 1 });
    },
  },
  drain: {
    len: 1.4, vol: 0.42, n: 2, jit: 0.05, verb: 0.2,
    make: (c) => {
      c.noise({ type: 'lp', f: 620, to: 200, dur: 1.3, a: 0.15, hold: 0.4, v: 1 });
      c.scatter(22, 0, 1.15, (at) => {
        const f = c.rnd(140, 420);
        c.osc({ f, to: f * 2, g: 0.05, at, dur: c.rnd(0.06, 0.13), v: 0.3 });
      });
    },
  },
  tide: {
    len: 2.6, vol: 0.42, verb: 0.3,
    make: (c) => {
      c.noise({ type: 'lp', f: 260, to: 900, g: 0.7, dur: 2.5, a: 0.8, hold: 0.4, v: 1 });
      c.noise({ f: 1700, to: 700, q: 0.7, at: 0.4, dur: 2, a: 0.6, v: 0.3 });
      c.osc({ f: 44, dur: 2.2, a: 0.6, v: 0.5 });
    },
  },
  explode: {
    len: 1.7, vol: 0.78, n: 3, jit: 0.06, verb: 0.4, duck: 0.55, gap: 0.05,
    make: (c) => {
      snap(c, 900, 1.3, 0, 0.02);
      thump(c, 34, 1.1, 1.6);
      c.noise({ type: 'lp', f: 5200, to: 130, g: 0.11, dur: 1.2, v: 1.1 });
      c.noise({ f: 480, to: 160, q: 0.7, dur: 0.8, v: 0.7 });
      rubble(c, 22, 0.15, 1.2, 180, 1100, 0.3);
      c.drive(3.2);
    },
  },
  rumble: {
    len: 1.8, vol: 0.55, n: 2, jit: 0.05,
    make: (c) => {
      c.noise({ type: 'lp', f: 170, to: 80, dur: 1.7, a: 0.3, hold: 0.4, v: 1.6 });
      c.osc({ f: 43, to: 34, dur: 1.6, a: 0.25, v: 0.6, vib: 0.06, vibf: 7 });
      c.scatter(12, 0.2, 1.4, (at) => c.noise({ type: 'lp', f: c.rnd(200, 600), at, dur: 0.07, v: 0.4 }));
    },
  },
  avalanche: {
    len: 3.2, vol: 0.68, verb: 0.35, duck: 0.4,
    make: (c) => {
      thump(c, 30, 1.8, 1.2);
      c.noise({ type: 'lp', f: 2200, to: 140, g: 0.6, dur: 3, a: 0.05, hold: 0.5, v: 1.2 });
      c.noise({ f: 3400, to: 700, q: 0.6, dur: 2.2, a: 0.08, v: 0.4 });
      rubble(c, 60, 0.1, 2.6, 110, 900, 0.5);
      c.drive(2.4);
    },
  },
  // the freeze frame: an orchestra's worth of dread in one chord
  sting: {
    len: 2, vol: 0.72, verb: 0.5, duck: 0.6,
    make: (c) => {
      thump(c, 36, 1, 1.3);
      c.noise({ type: 'lp', f: 2600, to: 140, dur: 0.35, v: 0.8 });
      for (const f of [73.4, 110, 146.8, 155.6, 220.5, 311.1]) for (const d of [0.996, 1.004]) c.osc({ w: 'saw', f: f * d, dur: 1.8, a: 0.004, hold: 0.12, v: 0.2 });
      c.filter('lp', 2100);
      c.modal({ f: 73.4, modes: long(BRONZE, 2), v: 0.6 });
      c.drive(1.8);
    },
  },

  // ================================================================ bells
  toll: {
    len: 6, vol: 0.6, verb: 0.7,
    make: (c) => {
      c.modal({ f: 98, modes: long(BRONZE, 7), v: 1 });
      c.modal({ f: 98.7, modes: long(BRONZE, 6), v: 0.5 }); // two of itself, beating
      c.noise({ f: 1500, q: 0.8, dur: 0.06, v: 0.4 });
    },
  },
  dong: {
    len: 3.4, vol: 0.72, n: 2, jit: 0.015, verb: 0.6, duck: 0.3,
    make: (c) => {
      c.modal({ f: 147, modes: long(BRONZE, 4), v: 1 });
      c.modal({ f: 149.3, modes: long(BRONZE, 3), v: 0.55 });
      c.noise({ f: 2200, q: 0.9, dur: 0.05, v: 0.9 });
      thump(c, 46, 0.45, 0.9);
      c.drive(1.5);
    },
  },
  handbell: {
    len: 1.6, vol: 0.26, verb: 0.6, n: 2, jit: 0.02,
    make: (c) => {
      for (const at of [0, 0.13, 0.24]) c.modal({ f: 1180, modes: long(BRONZE, 1.3), at, v: 1 - at * 2 });
    },
  },
  // struck at pitch p (1 = A4)
  note: {
    len: 1.4, vol: 0.3, verb: 0.6,
    make: (c) => {
      c.osc({ f: 440, dur: 1.3, a: 0.002, v: 1, fm: 0.7, fmr: 3.5 });
      c.osc({ f: 880, dur: 0.6, a: 0.002, v: 0.3 });
    },
  },
  bell: {
    len: 2.4, vol: 0.72, verb: 0.5, duck: 0.2,
    make: (c) => {
      c.modal({ f: 440, modes: long(BRONZE, 2.4), v: 1 });
      c.modal({ f: 441.4, modes: long(BRONZE, 2), v: 0.4 });
      c.noise({ f: 2600, q: 1.2, dur: 0.04, v: 0.7 });
    },
  },

  // ================================================================ monsters
  bone: {
    len: 0.35, vol: 0.45, n: 3, jit: 0.08,
    make: (c) => {
      c.scatter(6, 0, 0.18, (at) => c.modal({ f: c.rnd(700, 1900), modes: BONE, at, v: c.rnd(0.5, 1) }));
    },
  },
  snap: {
    len: 0.14, vol: 0.4, n: 3, jit: 0.08,
    make: (c) => {
      snap(c, 3600, 1, 0, 0.01);
      c.osc({ f: 2600, to: 500, g: 0.01, dur: 0.05, v: 0.8 });
      c.noise({ f: 1500, q: 1.2, dur: 0.05, v: 0.6 });
    },
  },
  skitter: {
    len: 0.3, vol: 0.28, n: 3, jit: 0.1,
    make: (c) => {
      for (let i = 0; i < 8; i++) c.modal({ f: c.rnd(1700, 3200), modes: BONE, at: i * 0.028 + c.rnd(0, 0.01), v: c.rnd(0.4, 1) });
    },
  },
  roar: {
    len: 2.2, vol: 0.62, n: 3, jit: 0.07, verb: 0.5, duck: 0.5,
    make: (c) => {
      voice(c, { f: 92, to: 47, dur: 2, rough: 0.7, mouth: [420, 1150], mouthTo: [240, 700], a: 0.12, v: 1 });
      voice(c, { f: 141, to: 66, dur: 1.7, rough: 0.9, mouth: [700, 1900], mouthTo: [380, 1000], a: 0.18, v: 0.6 });
      c.osc({ f: 58, to: 34, dur: 1.6, a: 0.12, v: 0.8 });
      c.drive(2.6);
    },
  },
  screech: {
    len: 2.9, vol: 0.6, verb: 0.5, duck: 0.6,
    make: (c) => {
      voice(c, { f: 640, to: 280, dur: 2.6, rough: 0.8, mouth: [1500, 3300], mouthTo: [800, 2100], a: 0.07, v: 1 });
      voice(c, { f: 905, to: 380, dur: 2.3, rough: 0.6, mouth: [2100, 4200], mouthTo: [1200, 2600], a: 0.1, v: 0.6 });
      voice(c, { f: 86, to: 46, dur: 2.4, rough: 0.8, mouth: [380, 1000], a: 0.15, v: 0.9 });
      c.drive(2.4);
    },
  },
  growl: {
    len: 0.7, vol: 0.45, n: 3, jit: 0.08, verb: 0.1,
    make: (c) => {
      voice(c, { f: 74, to: 58, dur: 0.62, rough: 1.2, mouth: [340, 900], mouthTo: [260, 760], a: 0.08 });
      c.d.forEach((x, i) => (c.d[i] = x * (0.55 + 0.45 * Math.sin((i / 44100) * 2 * Math.PI * 27)))); // the rattle
    },
  },
  bark: {
    len: 0.26, vol: 0.55, n: 3, jit: 0.08, verb: 0.15,
    make: (c) => {
      voice(c, { f: 330, to: 130, dur: 0.2, rough: 0.7, mouth: [900, 1900], mouthTo: [450, 1200], a: 0.008 });
    },
  },
  howl: {
    len: 2.6, vol: 0.3, n: 2, jit: 0.04, verb: 0.8,
    make: (c) => {
      for (const [f, at, v] of [[220, 0, 1], [277, 0.18, 0.7]]) {
        c.osc({ w: 'tri', f, to: f * 1.95, g: 0.22, at, dur: 1.1, a: 0.12, hold: 0.7, v, vib: 0.006 });
        c.osc({ w: 'tri', f: f * 1.95, to: f * 1.1, g: 0.6, at: at + 0.95, dur: 1.4, a: 0.12, hold: 0.3, v, vib: 0.012 });
      }
      c.noise({ f: 900, q: 1, dur: 2.2, a: 0.3, v: 0.1 });
      c.drive(1.8);
    },
  },
  harpy: {
    len: 0.6, vol: 0.4, n: 3, jit: 0.08, verb: 0.35,
    make: (c) => {
      voice(c, { f: 1050, to: 520, dur: 0.5, rough: 0.5, mouth: [2100, 3900], mouthTo: [1300, 2600], a: 0.02 });
    },
  },
  breath: {
    len: 1.6, vol: 0.5, n: 2, jit: 0.05, verb: 0.2,
    make: (c) => {
      c.noise({ f: 360, to: 1500, g: 0.4, q: 0.8, dur: 1.5, a: 0.12, hold: 0.5, v: 1 });
      c.noise({ type: 'lp', f: 420, dur: 1.4, a: 0.1, hold: 0.4, v: 0.8 });
      c.scatter(40, 0.1, 1.3, (at) => c.noise({ type: 'hp', f: 2400, at, dur: 0.006, v: 0.4 }));
    },
  },
  spit: {
    len: 0.3, vol: 0.4, n: 3, jit: 0.08,
    make: (c) => {
      c.noise({ f: 1300, to: 380, g: 0.04, q: 1.4, dur: 0.14, v: 1 });
      c.osc({ f: 420, to: 130, dur: 0.12, v: 0.7 });
      c.scatter(5, 0.03, 0.2, (at) => c.osc({ f: c.rnd(300, 600), to: c.rnd(800, 1200), g: 0.015, at, dur: 0.03, v: 0.3 }));
    },
  },
  bite: {
    len: 0.24, vol: 0.52, n: 3, jit: 0.07,
    make: (c) => {
      snap(c, 1900, 1);
      c.modal({ f: 620, modes: BONE, v: 1 });
      c.modal({ f: 900, modes: BONE, at: 0.012, v: 0.8 });
      c.osc({ f: 210, to: 80, dur: 0.1, v: 0.9 });
      c.drive(1.9);
    },
  },
  squelch: {
    len: 0.36, vol: 0.46, n: 4, jit: 0.1,
    make: (c) => {
      SFX.hit_ooze.make(c);
    },
  },
  hex: {
    len: 1.4, vol: 0.34, verb: 0.7, n: 2, jit: 0.03,
    make: (c) => {
      for (const f of [155.6, 220, 233, 311]) c.osc({ w: 'saw', f, to: f * 1.07, dur: 1.2, a: 0.4, hold: 0.2, v: 0.35, vib: 0.012, vibf: 6.5 });
      c.filter('lp', 1100);
      c.scatter(14, 0.1, 1.1, (at) => c.noise({ f: c.rnd(1800, 4200), q: 5, at, dur: 0.09, a: 0.04, v: 0.5 })); // whispers
    },
  },
  blink: {
    len: 0.45, vol: 0.36, n: 2, jit: 0.05, verb: 0.4,
    make: (c) => {
      c.noise({ f: 300, to: 2400, g: 0.05, q: 1.6, dur: 0.13, a: 0.11, v: 0.8 }); // sucked in
      c.osc({ f: 700, to: 90, g: 0.05, at: 0.12, dur: 0.22, v: 1 });
    },
  },
  creak: {
    len: 0.6, vol: 0.26, n: 3, jit: 0.1, verb: 0.15,
    make: (c) => {
      let t = 0;
      while (t < 0.5) {
        // wood sticking and slipping: ticks that bunch up in the middle
        c.modal({ f: c.rnd(420, 560), modes: long(WOOD, 0.8), at: t, v: c.rnd(0.5, 1) });
        t += 0.006 + 0.016 * Math.abs(Math.sin(t * 9)) + c.rnd(0, 0.004);
      }
    },
  },
  knock: {
    len: 0.24, vol: 0.46, n: 3, jit: 0.08,
    make: (c) => {
      c.modal({ f: 165, modes: long(WOOD, 1.6), v: 1 });
      c.modal({ f: 390, modes: WOOD, v: 0.7 });
      c.noise({ type: 'lp', f: 900, dur: 0.03, v: 0.8 });
    },
  },
  pages: {
    len: 0.42, vol: 0.36, n: 3, jit: 0.08,
    make: (c) => {
      for (let i = 0; i < 9; i++) c.noise({ f: c.rnd(2400, 4800), q: 1, at: i * 0.032, dur: 0.04, a: 0.012, v: c.rnd(0.5, 1) });
      c.osc({ f: 230, to: 120, dur: 0.09, v: 0.5 });
    },
  },
  flutter: {
    len: 0.28, vol: 0.28, n: 3, jit: 0.1,
    make: (c) => {
      for (let i = 0; i < 5; i++) c.noise({ f: 1100 + i * 120, q: 1.4, at: i * 0.043, dur: 0.04, a: 0.014, v: 1 - i * 0.1 });
    },
  },
  powder: {
    len: 0.55, vol: 0.38, n: 3, jit: 0.07,
    make: (c) => {
      c.noise({ f: 1600, to: 420, q: 0.7, dur: 0.4, a: 0.005, v: 1 });
      thump(c, 68, 0.14, 0.7);
    },
  },
  scrape: {
    len: 0.26, vol: 0.3, n: 3, jit: 0.1, p: 'gain',
    make: (c) => {
      c.noise({ type: 'lp', f: 520, to: 180, dur: 0.22, a: 0.03, v: 1 });
      c.scatter(7, 0, 0.18, (at) => c.modal({ f: c.rnd(700, 1700), modes: BONE, at, v: 0.35 }));
    },
  },
  burrow: {
    len: 0.65, vol: 0.44, n: 3, jit: 0.08,
    make: (c) => {
      c.noise({ f: 460, to: 240, q: 1, dur: 0.6, a: 0.06, hold: 0.1, v: 1 });
      rubble(c, 18, 0, 0.5, 300, 1200, 0.5);
    },
  },
  fart: {
    len: 0.95, vol: 0.35,
    make: (c) => {
      let p = 0;
      c.map((_, i) => {
        const t = i / 44100, f = 62 + 58 * Math.exp(-t * 2.4) + 24 * Math.sin(2 * Math.PI * (32 - 16 * t) * t);
        p = (p + f / 44100) % 1;
        return (2 * p - 1) * Math.min(1, t * 30) * Math.exp(-Math.max(0, t - 0.5) * 7);
      });
      c.filter('lp', 560).noise({ type: 'lp', f: 380, dur: 0.8, a: 0.03, v: 0.4 });
    },
  },
};

/** The sounds of a fight, painted before all the others so the first blow isn't late. */
export const FIRST = ['whip', 'thud', 'hit_flesh', 'hit_bone', 'kill', 'enemyDie', 'menu', 'confirm', 'jump', 'land', 'candle', 'hurt', 'crit', 'whipHeavy', 'clink', 'hit', 'flick'];

/** Paint variant `i` of a sound. */
export function renderSfx(name: string, i: number): Float32Array {
  const def = SFX[name];
  const c = new Clip(def.len, makeRng(`${name}:${i}`));
  def.make(c);
  c.norm(0.95);
  // no clicks at the end
  const n = Math.min(c.d.length, 400);
  for (let k = 0; k < n; k++) c.d[c.d.length - 1 - k] *= k / n;
  return c.d;
}
