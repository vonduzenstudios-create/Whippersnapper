// The Star-Reader: a stooped astrologer in a midnight robe sewn with constellations, a beard
// to his belt, a tall bent hat, and a staff topped with a little armillary sphere.
// Puppet channels: `a` = the staff's angle, `b` = how brightly its star burns (0..1).
import { SheetBuilder, PixelCanvas, hex } from './pixel';
import { FormCanvas, made, ramp, strand } from './form';
import { Rig, Build, Cell, Pose, STAND, V, DEG, bake, wave, pose, bust } from './puppet';

export const STARREADER_CELL: Cell = { w: 160, h: 160, ax: 78, ay: 150 };
const BUILD: Build = { k: 1.5, torso: 11, hipR: 4, chestR: 4.8, neck: 1.8, headR: 4, arm: [8.5, 8.5, 2.4, 1.5], leg: [9.5, 9.5, 2, 1.6], foot: 3, shoulder: 1.4, hipW: 1 };

const ROBE = made('cloth', '#05040f', '#0b0c26', '#131a44', '#1d2e6a', '#2f4a92', '#5878bc');
const GOLD = made('metal', '#3a2008', '#7a4c10', '#b88424', '#e4bc50', '#fff0a8');
const SKIN = ramp('#3a2c34', '#6c5658', '#a08478', '#c8ac98', '#e4d0bc');
const BEARD = ramp('#3c3a4c', '#6e6c80', '#a4a2b0', '#d4d2da', '#f6f6f8');
const UNDER = made('cloth', '#1a1028', '#342050', '#54347c', '#7a54a4', '#a484c8');
const WOOD = made('wood', '#160c10', '#341c1a', '#5a3426', '#865436', '#b07c50');
const STAR = ramp('#3a60c0', '#80b0ff', '#d0e8ff', '#ffffff');
const DARK = ramp('#04020a', '#100c1c');
const RIM = hex('#80a0ff');

const BASE: Pose = pose(STAND, { lean: 12, head: -6, an1: 50, an2: -10, af1: 100, af2: 60, a: -84, b: 0.5 });

export function starreader(P: Pose, cell: Cell = STARREADER_CELL, k = BUILD.k): { f: FormCanvas; head: V } {
  const f = new FormCanvas(cell.w, cell.h);
  const R = new Rig(f, P, { ...BUILD, k }, cell), J = R.J;
  const F = (x: number, y: number) => R.face(x, y), K = (x: number, y: number) => R.body(x, y);
  const sleeve = (side: 'N' | 'F') => R.sleeve(side, ROBE, SKIN, 4.4, { trim: GOLD, dark: DARK });
  R.dim(-0.18, () => sleeve('F'));
  // the robe: night-blue velvet over a paler underrobe, gold along the hem
  R.robe(UNDER, 20.4, 6.4, 3.8, 6, { x: 2.2, trim: GOLD, trimAt: 0.97 });
  R.robe(ROBE, 20, 8.6, 4.2, 6, { trim: GOLD, trimAt: 0.92, lining: UNDER, x: -1 });
  R.torso(ROBE, SKIN);
  // the constellations stitched on it: stars joined by thread, brighter as his star burns
  const drift = (y: number) => P.sway * Math.max(0, y) * 0.17;
  const signs: V[][] = [[[-4, 3], [-2.6, 6.4], [-4.6, 9.4], [-2, 12.4], [-4, 15.6]], [[1.6, 4], [3.4, 7.6], [1.8, 10.4], [4.6, 13], [3, 16.6]], [[-3.2, -8.6], [-1.4, -6.4], [-2.6, -3.6]]];
  for (const line of signs)
    line.forEach((s, i) => {
      const p = K(s[0] - drift(s[1]), s[1]);
      if (i) R.groove(K(line[i - 1][0] - drift(line[i - 1][1]), line[i - 1][1]), p, 0.1 + P.b * 0.08);
      if (!f.filled(...p)) return; // sat down, the robe is shorter than its pattern
      R.dot(p, i % 2 ? GOLD : STAR, 0.55 + P.b * 0.45);
      if (i % 2 === 0) for (const a of k > 2 ? [0, 90, 180, 270] : []) R.dot(R.at(p, a, 0.5), GOLD, 0.6);
    });
  // a short cape of ermine-edged velvet, clasped at the throat
  f.next();
  f.cloth([[K(-2.6, -12), K(-5.4, -9), K(-6.2 - P.sway, -4.4)], [K(-0.6, -12.4), K(-2, -8), K(-2.6 - P.sway, -2.8)], [K(2, -12.4), K(2.4, -8), K(2 - P.sway, -3)], [K(3.6, -11.6), K(5.4, -9), K(5.6 - P.sway * 0.6, -5)]], ROBE, { folds: 3, trim: BEARD, trimAt: 0.86 });
  // the girdle: a cord with a bronze astrolabe hung from it
  f.next();
  R.limb(K(-4.2, -0.6), K(4.4, -1), 0.7, 0.7, GOLD);
  f.tube(strand(K(-2.4, -0.4), 94 + P.sway * 30, 3, 1.7 * k, 0, 8, P.sway * 0.2), 0.4 * k, 0.4 * k, GOLD);
  const ast = R.at(K(-2.4, -0.4), 94 + P.sway * 30, 6.4);
  f.next();
  R.ball(ast, 1.8, 1.8, GOLD);
  R.ball(ast, 0.9, 0.9, DARK, 0, 0.3);
  // head: hollow cheeks, a hooked nose, brows like a hedge
  R.visage(SKIN, { eye: STAR, dark: DARK, brow: BEARD, nose: 0.34, gaunt: 1, jaw: 1, glow: P.b > 0.8, angry: 0.3 + P.mouth * 0.4 });
  R.limb(F(4, 0.4), F(5.4, 1.9), 0.75, 0.5, SKIN); // the hook of it
  for (const [x, l] of [[1.2, 1.8], [3.4, 1.2]] as V[]) R.limb(F(x, -1.3 - P.mouth * 0.4), F(x + l, -1.7 - P.mouth * 0.4), 0.65, 0.35, BEARD);
  // the beard: many long locks, tapering together to his belt, swinging a beat behind him
  f.next();
  for (let i = 0; i < 6; i++) f.tube(strand(F(-2.6 + i * 0.3, -1 + i * 0.7), 116 - i * 4 + P.sway * 26, 5, 1.5 * k, 20, 12, P.sway * 0.2 + i * 0.15), 1 * k, 0.3 * k, BEARD); // his hair, behind the ear
  f.next();
  const jaw = P.mouth * 0.9;
  for (let i = 0; i < 7; i++) {
    const u = i / 6, len = 2.5 + Math.sin(u * 3.14) * 0.9;
    const root = F(0.4 + u * 3.2, 2 + Math.sin(u * 3.1) * 1.2 + jaw), to = K(3.4 - P.sway * 2.4 + (u - 0.5) * 1.6, -1 + Math.sin(u * 3.1) * 3);
    const aim = Math.atan2(to[1] - root[1], to[0] - root[0]) / DEG;
    f.tube(strand(root, aim, 5, len * k, P.sway * 22, 9, P.sway * 0.2 + u * 0.7), (1.5 - Math.abs(u - 0.5) * 0.6) * k, 0.3 * k, BEARD);
  }
  for (let i = 0; i < 4; i++) R.groove(F(1 + i * 0.9, 3.4 + jaw), K(2.4 + i * 0.6 - P.sway * 2, -2 + (i % 2) * 2), i % 2 ? 0.14 : -0.2);
  f.next();
  f.tube([F(4, 1.8), F(2.6, 2.3), F(1.4, 3.4), F(1, 5)], 0.85 * k, 0.3 * k, BEARD); // the moustache
  f.tube([F(4.2, 1.9), F(4.9, 3), F(4.8, 4.6)], 0.7 * k, 0.3 * k, BEARD);
  if (P.mouth > 0.4) R.ball(F(3.3, 3 + jaw * 0.6), 0.8, 0.5 + P.mouth * 0.3, DARK, 0, 0.2);
  // the hat: a tall cone that folds over near the top, a star hanging from the tip
  f.next();
  f.tube([F(-6.2, -1 + P.sway * 0.6), F(-3, -2.7), F(1, -3.2), F(4.4, -2.9), F(6.6, -1.7)], 0.9 * k, 0.7 * k, ROBE);
  f.next();
  const cone = strand(F(-0.3, -3.2), -98 + P.lean + P.head, 8, 2 * k, -78 - P.sway * 26, 0);
  f.tube(cone, 3.8 * k, 0.5 * k, ROBE);
  for (const [i, a] of [[3, 20], [5, 0]] as V[]) R.groove(R.at(cone[i], a + 10, 2.6), R.at(cone[i], a + 170, 2.6), -0.2);
  for (const [i, off, s] of [[1, 1.4, 1], [2, -0.8, 0.6], [4, 0.6, 1]] as [number, number, number][]) R.dot(R.at(cone[i], P.lean + P.head, off), s > 0.8 ? STAR : GOLD, 0.6 + P.b * 0.4);
  f.next();
  f.tube([F(-4, -3.3), F(0, -4.1), F(3.8, -3.7)], 0.75 * k, 0.75 * k, GOLD);
  const tip = cone[8], hang: V = [tip[0] - P.sway * 2, tip[1] + 3.6 * k];
  R.stroke(tip, hang, GOLD, 0.6);
  f.next();
  for (const a of [0, 90, 180, 270]) R.limb(hang, R.at(hang, a, 1.3), 0.5, 0.2, STAR, 0.5, () => P.b * 0.3);
  // the staff and its armillary: rings turned at angles round a point of light
  f.next();
  const top = R.at(J.handN, P.a, 23), foot = R.at(J.handN, P.a + 180, 14);
  R.limb(foot, top, 0.75, 0.75, WOOD);
  for (const d of [4, 12, 20]) R.limb(R.at(R.at(J.handN, P.a, d), P.a + 90, 0.7), R.at(R.at(J.handN, P.a, d), P.a - 90, 0.7), 0.5, 0.5, GOLD);
  R.limb(foot, R.at(foot, P.a + 180, 1.6), 0.9, 0.4, GOLD);
  f.next();
  for (const s of [-1, 1]) f.tube([R.at(top, P.a, -0.5), R.at(R.at(top, P.a, 1.4), P.a + 90 * s, 2.4), R.at(R.at(top, P.a, 3), P.a + 90 * s, 3.4)], 0.7 * k, 0.3 * k, GOLD); // the claw that holds it
  const orb = R.at(top, P.a, 5.4), turn = P.b * 60;
  const ring = (rx: number, ry: number, rot: number, front: boolean) => {
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2, b = ((i + 1) / 18) * Math.PI * 2;
      if (Math.sin(a + 0.01) > 0 !== front) continue;
      const at2 = (t: number): V => [orb[0] + (Math.cos(t) * rx * Math.cos(rot) - Math.sin(t) * ry * Math.sin(rot)) * k, orb[1] + (Math.cos(t) * rx * Math.sin(rot) + Math.sin(t) * ry * Math.cos(rot)) * k];
      R.stroke(at2(a), at2(b), GOLD, front ? 0.85 : 0.3, k > 2 ? 2 : 1);
    }
  };
  const spin = turn * DEG;
  ring(4.4, 1.6, 0.4 + spin, false);
  ring(4.4, 1.8, -0.9 + spin, false);
  f.next();
  f.disc(orb[0], orb[1], (1.2 + P.b * 0.9) * k, STAR, 0.25 + P.b * 0.35);
  f.disc(orb[0], orb[1], (0.6 + P.b * 0.6) * k, STAR, 0.6 + P.b * 0.4);
  if (P.b > 0.7) for (const a of [0, 90, 180, 270]) R.stroke(R.at(orb, a, 1.8), R.at(orb, a, 3 + P.b), STAR, 0.6);
  f.next();
  ring(4.4, 1.6, 0.4 + spin, true);
  ring(4.4, 1.8, -0.9 + spin, true);
  ring(4.5, 4.5, 0, true);
  ring(4.5, 4.5, 0, false);
  sleeve('N');
  return { f, head: J.head };
}

const draw = (P: Pose) => starreader(P).f.resolve({ rim: RIM, contour: 0.1 });

const idle = (t: number): Pose => pose(BASE, { breath: 0.5 + wave(t) * 0.5, oy: wave(t) * 0.6, head: -6 + wave(t, 0.2) * 3, a: -84 + wave(t, 0.1) * 2, sway: wave(t, 0.3) * 0.5, b: 0.5 + wave(t * 2) * 0.2 });
const cast = (t: number): Pose => pose(BASE, { lean: 2 + wave(t) * 2, head: -16 + wave(t, 0.2) * 3, an1: -70 + wave(t) * 6, an2: -84, a: -96 + wave(t, 0.15) * 8, af1: 20 + wave(t) * 8, af2: -30, mouth: 1, b: 1, oy: wave(t) * 1.2, sway: wave(t, 0.3) * 0.8 });
const nova = (t: number): Pose => pose(BASE, { lean: -8 + wave(t) * 2, head: -26, an1: -110 + wave(t) * 4, an2: -96, af1: -64 - wave(t) * 4, af2: -88, a: -90, mouth: 1, b: 1, oy: wave(t * 2) * 1.4, sway: wave(t * 2) * 1 });
/** His stars gone out: sat on the floor, hat over his eyes, the staff across his knees. */
const stun = (t: number): Pose => pose(BASE, { lean: -4 + wave(t) * 3, head: 34 + wave(t, 0.2) * 5, an1: 70, an2: 20, af1: 80, af2: 30, a: 10, oy: 9, b: 0, sway: 1 });

export function buildStarReaderSheet(): SheetBuilder {
  const C = STARREADER_CELL, b = new SheetBuilder(C.w, C.h, C.ax, C.ay);
  bake(b, 'idle', 8, idle, draw);
  bake(b, 'cast', 8, cast, draw);
  bake(b, 'nova', 6, nova, draw);
  bake(b, 'stun', 6, stun, draw);
  return b;
}

export function starreaderPortrait(angry: boolean): PixelCanvas {
  return bust((cell) => starreader(pose(BASE, { lean: 4, mouth: angry ? 1 : 0, head: angry ? -12 : -2, b: angry ? 1 : 0.4, an1: 100, an2: 100, af1: 100, af2: 100, a: 90 }), cell, 3.6), RIM, -6);
}

/** 48x48, centered: `planet0..2` (lit, stopped), `lens` (bright x2, dark, cracked). */
export function buildOrreryProps(): SheetBuilder {
  const b = new SheetBuilder(48, 48, 24, 24);
  const WORLDS = [ramp('#3a1408', '#8a3418', '#d0703a', '#f4b880'), ramp('#0a2a24', '#1c6450', '#48a884', '#a0e4c4'), ramp('#2a1a44', '#5a3c8c', '#9470c8', '#d0b8f0')];
  const ICE = ramp('#283848', '#587088', '#98b0c4', '#e0ecf4');
  WORLDS.forEach((w, i) => {
    const planet = (stopped: boolean) => {
      const f = new FormCanvas(48, 48), r = 9 + i * 1.5;
      if (i === 2) f.limb(6, 28, 42, 20, 1.6, 1.6, stopped ? ICE : GOLD, 0.5); // a ringed world
      f.next();
      f.ball(24, 24, r, r, stopped ? ICE : w);
      for (let s = 0; s < 5; s++) f.groove(24 - r, 17 + s * 3.4, 24 + r, 15 + s * 3.4, s % 2 ? 0.14 : -0.16);
      for (const [x, y] of [[20, 27], [28, 22], [25, 30]]) f.shade([x, y], [x + 1, y], 2.2, -0.2);
      f.shade([24 - r, 24 + r], [24 - r * 0.4, 24 + r], r * 0.9, -0.24); // its night side
      f.next();
      f.limb(24 - r - 3, 24, 24 + r + 3, 24, 0.8, 0.8, GOLD, 0.5); // the brass arm that carries it
      return f.resolve({ rim: RIM });
    };
    b.add(`planet${i}`, planet(false), planet(true));
  });
  const lens = (lit: number, cracked = false) => {
    const f = new FormCanvas(48, 48);
    f.ball(24, 24, 15, 15, GOLD, 0, 0.5);
    f.next();
    f.ball(24, 24, 11, 11, lit > 0 ? STAR : ROBE, 0, 0.7);
    if (lit > 0) {
      f.disc(24, 24, 5 + lit * 3, STAR, 0.6 + lit * 0.4);
      for (let i = 0; i < 8; i++) f.stroke(24 + Math.cos(i * 0.785) * 4, 24 + Math.sin(i * 0.785) * 4, 24 + Math.cos(i * 0.785) * 10, 24 + Math.sin(i * 0.785) * 10, STAR, 1);
    }
    for (let i = 0; i < 12; i++) f.dot(24 + Math.cos(i * 0.524) * 13, 24 + Math.sin(i * 0.524) * 13, DARK, 0.6); // the bezel's screws
    if (cracked) for (const [x, y] of [[16, 18], [30, 16], [33, 31], [18, 32]]) f.groove(24, 24, x, y, 0.4);
    return f.resolve({ rim: RIM });
  };
  b.add('lens', lens(0.5), lens(1), lens(0), lens(0, true));
  return b;
}

/** The orrery's brass tracks (336x336, centered): three orbits and the spokes that hold them. */
export function buildOrbits(): SheetBuilder {
  const b = new SheetBuilder(336, 336, 168, 168), p = new PixelCanvas(336, 336);
  const brass = hex('#5c3c14'), dim = hex('#3a2610');
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.26;
    p.line(168, 168, 168 + Math.cos(a) * 160, 168 + Math.sin(a) * 160, dim);
  }
  for (const r of [60, 105, 150])
    for (let s = 0; s < 720; s++) {
      const a = (s / 720) * Math.PI * 2;
      p.set(168 + Math.cos(a) * r, 168 + Math.sin(a) * r, brass);
      if (s % 30 === 0) p.set(168 + Math.cos(a) * (r + 1), 168 + Math.sin(a) * (r + 1), hex('#aa7a28'));
    }
  b.add('orbits', p);
  return b;
}
