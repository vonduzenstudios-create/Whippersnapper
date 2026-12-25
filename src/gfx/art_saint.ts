// The Censer Saint: a gaunt priest in ash-white vestments and a tall mitre, eyes bound, embers
// glowing in his collar. His censer and its chain are drawn by the game; here he only holds it.
// Puppet channel `b` = how hot the embers at his throat burn (0..1).
import { SheetBuilder, PixelCanvas, hex } from './pixel';
import { FormCanvas, made, ramp, strand } from './form';
import { Rig, Build, Cell, Pose, STAND, V, bake, wave, pose, bust } from './puppet';

export const SAINT_CELL: Cell = { w: 152, h: 152, ax: 76, ay: 142 };
const BUILD: Build = { k: 1.5, torso: 12.5, hipR: 3.8, chestR: 4.6, neck: 2.6, headR: 3.9, arm: [9, 9, 2.6, 1.5], leg: [10, 10, 2, 1.6], foot: 3, shoulder: 1.4, hipW: 1 };

const ROBE = made('cloth', '#14121c', '#2a2634', '#46404e', '#686270', '#948e94', '#c2bcb8', '#ece6dc'); // dark mid-range, or the half-Lambert light washes him out
const STOLE = made('cloth', '#24060c', '#4e0c16', '#841822', '#b43030', '#dc6048');
const GOLD = made('metal', '#3a2008', '#7a4c10', '#b88424', '#e4bc50', '#fff0a8');
const SKIN = ramp('#2e2a38', '#565064', '#847c8a', '#aaa2a8', '#ccc4c0');
const LINEN = ramp('#2a2634', '#5e586a', '#968e96', '#c8c0bc', '#ece6dc', '#fffaf0');
const SINGED = made('cloth', '#08060a', '#141018', '#262028', '#3c3438');
const DARK = ramp('#06040a', '#16101a', '#2a2030');
const EMBER = ramp('#7a1c08', '#e85a10', '#ffb030', '#fff4b0');
const RIM = hex('#e09060');

const BASE: Pose = pose(STAND, { an1: 70, an2: 30, af1: 96, af2: 70, b: 0.4 });

export function saint(P: Pose, cell: Cell = SAINT_CELL, k = BUILD.k): { f: FormCanvas; head: V } {
  const f = new FormCanvas(cell.w, cell.h);
  const R = new Rig(f, P, { ...BUILD, k }, cell), J = R.J;
  const F = (x: number, y: number) => R.face(x, y), K = (x: number, y: number) => R.body(x, y);
  const sleeve = (side: 'N' | 'F') => R.sleeve(side, ROBE, SKIN, 3.9, { trim: GOLD, dark: DARK });
  R.dim(-0.16, () => sleeve('F'));
  // the alb: a long fall of cloth to the floor, singed black along the hem
  R.robe(ROBE, 21, 8, 4.2, 7, { trim: SINGED, trimAt: 0.9, rag: 1.2, lining: DARK });
  R.torso(ROBE, SKIN);
  // the stole down his front, gold worked on it, a fringe at the end
  const drift = P.sway * 2;
  f.next();
  f.cloth([[K(-0.6, -11), K(-0.8, -4), K(-0.8 - drift * 0.3, 3), K(-1 - drift, 10)], [K(2.8, -11.4), K(2.8, -4), K(2.6 - drift * 0.3, 3), K(2.6 - drift, 10)]], STOLE, { folds: 1, trim: GOLD, trimAt: 0.9 });
  for (let i = 0; i < 4; i++) {
    const c = K(1 - drift * i * 0.12, -6.4 + i * 4.2);
    R.stroke(R.at(c, -90, 1), R.at(c, 90, 1.2), GOLD, 0.9);
    R.stroke(R.at(c, 0, 0.8), R.at(c, 180, 0.8), GOLD, 0.7);
  }
  // the chasuble: a stiff bell of white over the shoulders, banded in gold
  const flare = 0.6 + P.breath * 0.3;
  f.next();
  f.cloth([[K(-3.4, -12.4), K(-5.2, -8), K(-6 - flare - drift * 0.3, -2.6)], [K(-1, -13), K(-2.4, -7), K(-3 - drift * 0.3, 0.4)], [K(2, -13), K(1.8, -7), K(1.4 - drift * 0.3, 1.2)], [K(4.2, -12), K(5.2, -8), K(5.4 + flare - drift * 0.2, -2.8)]], ROBE, { folds: 3, trim: GOLD, trimAt: 0.88 });
  R.stroke(K(1.4, -11.6), K(1.4, 0), STOLE, 0.6, 1.6);
  // a collar of gold with the coals burning in it
  f.next();
  f.tube([K(-3.6, -11.6), K(-1, -10.6), K(2, -10.6), K(4.6, -12)], 1.5 * k, 1.5 * k, GOLD);
  for (let i = 0; i < 5; i++) R.dot(K(-2.6 + i * 1.7, -11 + Math.abs(i - 2) * 0.2), EMBER, 0.35 + P.b * 0.65 - (i % 2) * 0.2);
  // a gaunt grey face; a band of black silk where the eyes are, a glow leaking through it
  R.visage(SKIN, { eye: EMBER, dark: DARK, gaunt: 1.3, nose: 0.2, jaw: 1.12, shut: true, ear: true });
  f.next();
  R.limb(F(-3.6, -0.6), F(4, -0.2), 1.05, 0.95, DARK);
  R.dot(F(1.8, -0.4), EMBER, 0.25 + P.b * 0.75);
  R.dot(F(3.6, -0.3), EMBER, 0.15 + P.b * 0.7);
  if (P.b > 0.7) R.dot(F(1.8, 0.8), EMBER, 0.2); // a tear of it
  for (const s of [0, 1]) f.tube(strand(F(-3.6, -0.4), 128 + s * 24 + P.sway * 40, 4, 1.6 * k, -20, 14, P.sway * 0.3 + s * 0.4), 0.6 * k, 0.3 * k, DARK); // the band's loose ends
  // the mitre: two tall leaves of white and gold, lappets trailing behind
  f.next();
  for (const s of [0, 1]) f.tube(strand(F(-2.8, -2.4), 110 + s * 16 + P.sway * 40, 6, 1.7 * k, -8, 10, s * 0.4 + P.sway * 0.2), 0.9 * k, 0.7 * k, STOLE);
  R.dim(-0.2, () => f.poly([F(-4.4, -3), F(2.4, -3), F(1.4, -8), F(-2.4, -14.4), F(-5, -8.4)], ROBE, 0.4)); // the back leaf
  f.plate([F(-3.6, -2.6), F(4.2, -2.4), F(4.8, -7.4), F(1.2, -14.2), F(-3.4, -8)], LINEN, 1.1, LINEN);
  R.stroke(F(4.6, -7.2), F(1.2, -14), GOLD, 0.8);
  R.stroke(F(1.2, -14), F(-3.4, -8), GOLD, 0.6);
  f.next();
  R.limb(F(-3.7, -2.6), F(4.2, -2.3), 1, 1, GOLD);
  R.stroke(F(0.5, -4), F(1.1, -12.6), GOLD, 0.8);
  R.ball(F(0.9, -8), 1.2, 1.2, GOLD);
  R.dot(F(0.9, -8), EMBER, 0.5 + P.b * 0.5);
  for (const x of [-2, 0.4, 2.8]) R.dot(F(x, -2.5), STOLE, 0.8);
  sleeve('N');
  return { f, head: J.head };
}

const draw = (P: Pose) => saint(P).f.resolve({ rim: RIM, contour: 0.1 });

const idle = (t: number): Pose => pose(BASE, { breath: 0.5 + wave(t) * 0.5, oy: wave(t) * 0.7, head: wave(t, 0.2) * 3, an2: 30 + wave(t, 0.15) * 4, af2: 70 + wave(t, 0.3) * 4, sway: wave(t, 0.3) * 0.35, b: 0.4 + wave(t) * 0.2 });
const walk = (t: number): Pose => pose(BASE, { lean: 5 + wave(t) * 1.5, oy: Math.abs(wave(t)) * -1.6, head: -2 + wave(t, 0.2) * 3, an1: 64 + wave(t) * 6, af1: 100 - wave(t) * 6, sway: 0.5 + wave(t * 2, 0.2) * 0.5, b: 0.6 });
const cast = (t: number): Pose => pose(BASE, { lean: -7 + wave(t) * 1.5, head: -18 + wave(t, 0.2) * 3, an1: -128 + wave(t) * 5, an2: -86 + wave(t, 0.2) * 7, af1: -48 + wave(t) * 5, af2: -80 + wave(t, 0.2) * 7, mouth: 0.8 + wave(t) * 0.2, breath: 1, oy: wave(t) * 1.2, sway: wave(t, 0.3) * 0.6, b: 1 });
/** The near arm goes round once (the game picks the frame that matches the censer's angle). */
const swing = (t: number): Pose => pose(BASE, { an1: t * 360 - 90, an2: t * 360 - 78, lean: Math.cos(t * Math.PI * 2) * 5, head: -6, mouth: 1, af1: 120, af2: 100, b: 0.8, sway: Math.sin(t * Math.PI * 2) * 0.6 });
const stun = (t: number): Pose => pose(BASE, { lean: 46 + wave(t) * 5, head: 26 + wave(t * 2) * 8, an1: 40, an2: -50 + wave(t * 2) * 6, af1: 30, af2: -60, mouth: 1, oy: 3, b: 0, sway: -0.4 });

export function buildSaintSheet(): SheetBuilder {
  const C = SAINT_CELL, b = new SheetBuilder(C.w, C.h, C.ax, C.ay);
  bake(b, 'idle', 8, idle, draw);
  bake(b, 'walk', 8, walk, draw);
  bake(b, 'cast', 8, cast, draw);
  bake(b, 'swing', 12, swing, draw);
  bake(b, 'stun', 8, stun, draw);
  return b;
}

export function saintPortrait(angry: boolean): PixelCanvas {
  return bust((cell) => saint(pose(BASE, { mouth: angry ? 1 : 0, head: angry ? -8 : 0, an1: 100, an2: 100, af1: 100, af2: 100, b: angry ? 1 : 0.3 }), cell, 3.3), RIM, -5);
}

/** 48x48, centered: `lit` (4 frames, the coals pulsing), `out` (cold, a thread of smoke). */
export function buildSaintProps(): SheetBuilder {
  const b = new SheetBuilder(48, 48, 24, 26);
  const censer = (heat: number) => {
    const f = new FormCanvas(48, 48);
    for (const x of [15, 33]) f.limb(24, 2, x, 15, 0.6, 0.6, GOLD); // three chains to one ring
    f.limb(24, 2, 24, 9, 0.6, 0.6, GOLD);
    f.next();
    f.ball(24, 11.5, 3, 3, GOLD);
    f.poly([[17, 18], [20, 13], [28, 13], [31, 18]], GOLD, (x) => 0.35 + (x - 17) * 0.035); // the lid
    f.next();
    f.ball(24, 27, 11.5, 10.5, GOLD);
    // pierced arches: the fire inside shows through
    f.next();
    for (let i = 0; i < 5; i++) {
      const x = 15.6 + i * 4.2, h = 4.6 - Math.abs(i - 2) * 1.1, m = heat >= 0 ? EMBER : DARK;
      f.limb(x, 26 - h, x, 27 + h * 0.8, 1.3, 1.3, m, 0.3, (t) => (heat >= 0 ? heat * 0.5 - 0.5 + t * 0.4 : -0.3));
    }
    f.next();
    f.limb(12.6, 20, 35.4, 20, 1.5, 1.5, GOLD, 0.9);
    f.limb(14.6, 33.6, 33.4, 33.6, 1.3, 1.3, GOLD, 0.9);
    for (let i = 0; i < 6; i++) f.dot(14 + i * 4, 20, i % 2 ? STOLE : GOLD, 0.95);
    f.next();
    f.limb(24, 37, 24, 40, 2.6, 1.6, GOLD);
    f.limb(18.5, 42, 29.5, 42, 1.5, 1.5, GOLD, 0.8);
    return f.resolve({ rim: RIM });
  };
  b.add('lit', censer(0.2), censer(0.6), censer(1), censer(0.6));
  b.add('out', censer(-1));
  return b;
}

/** The chapel's rose window (144x144, centered), dim behind the smoke. */
export function buildRoseWindow(): SheetBuilder {
  const b = new SheetBuilder(144, 144, 72, 72), p = new PixelCanvas(144, 144);
  p.circle(72, 72, 70, hex('#16101c'));
  const glass = ['#5a1420', '#6a4410', '#1c3458', '#3a1c50', '#14403a'];
  for (let ring = 0; ring < 3; ring++)
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + ring * 0.26, r = 20 + ring * 19;
      p.ellipse(72 + Math.cos(a) * r, 72 + Math.sin(a) * r, 7 - ring * 0.5, 7 - ring * 0.5, hex(glass[(i + ring * 2) % glass.length]));
    }
  p.circle(72, 72, 11, hex('#7a5a18'));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.13;
    p.line(72 + Math.cos(a) * 12, 72 + Math.sin(a) * 12, 72 + Math.cos(a) * 68, 72 + Math.sin(a) * 68, hex('#16101c'), 2);
  }
  b.add('rose', p);
  return b;
}
