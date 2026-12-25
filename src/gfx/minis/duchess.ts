// The Sanguine Duchess: a vampire noblewoman. Skin like candle wax, red eyes, black hair pinned
// high, a stiff winged collar framing her head, a gown of black and wine red with a gold-laced
// bodice. A lace fan in one hand; from the other a lash of her own blood uncoils.
// Channels: `a` = the lash's angle, `b` = how far it is paid out (0..1), `c` = the fan open (0..1).
// `dissolve` frames are her bursting into bats: pixels drop away by a fixed noise.
import { SheetBuilder, PixelCanvas } from '../pixel';
import { FormCanvas, made, ramp, strand } from '../form';
import { Rig, Build, Cell, Pose, STAND, V, keyed, bake, wave, pose } from '../puppet';
import { GOLD, INK, RIM, toward } from './common';

export const DUCHESS_CELL: Cell = { w: 196, h: 108, ax: 70, ay: 102 };
const BUILD: Build = { k: 1.3, torso: 12.5, hipR: 3.8, chestR: 4.8, neck: 2.4, headR: 3.2, arm: [7.6, 7.2, 1.7, 1.3], leg: [9.6, 9.4, 2.2, 1.6], foot: 3.6, shoulder: 1.4, hipW: 1 };

const SKIN = ramp('#342a44', '#665878', '#a090a8', '#d0c0cc', '#f0e4e4', '#fffaf6');
const GOWN = made('cloth', '#06040a', '#120c1a', '#20162e', '#342444', '#4e385e', '#745680');
const WINE = made('cloth', '#1a0208', '#42081a', '#700e24', '#a01c32', '#cc3a42', '#ec7468');
const HAIR = ramp('#060408', '#120c14', '#201824', '#302636');
const BLOOD = ramp('#2a0004', '#5c0410', '#9a0a18', '#d02030', '#ff6060');
const FANG = ramp('#f0f0f0', '#ffffff');
const EYE = ramp('#600008', '#e01020', '#ff9090');
const LACE = ramp('#2a2228', '#5a4e56', '#8e8288', '#c2b6b8');

const BASE: Pose = pose(STAND, { lean: -2, head: -4, an1: 70, an2: 40, af1: 50, af2: -20, a: 100, b: 0, c: 0.4, ln1: 96, lf1: 84 });

/** The blood lash: a tapering crimson whip following an arc from the hand, with droplets flying off. */
function lash(R: Rig, from: V, deg: number, len: number, curl: number) {
  const f = R.f;
  let p = from, a = deg;
  const n = Math.max(2, Math.round(len / 3));
  f.next();
  for (let i = 0; i < n; i++) {
    a += curl;
    const q = toward(p, a, 3);
    const r = 1.1 - (i / n) * 0.8;
    f.limb(p[0], p[1], q[0], q[1], r * R.k, r * R.k * 0.9, BLOOD, 1, () => 0.1);
    if (i % 4 === 3 && len > 20) f.dot(...toward(q, a + 90, 2.4), BLOOD, 0.8);
    p = q;
  }
  f.dot(...p, BLOOD, 1);
}

export function duchess(P: Pose, cell: Cell = DUCHESS_CELL): FormCanvas {
  const f = new FormCanvas(cell.w, cell.h);
  const R = new Rig(f, P, BUILD, cell), J = R.J, k = BUILD.k;
  const F = (x: number, y: number) => R.face(x, y), K = (x: number, y: number) => R.body(x, y);
  // the gown's train, pooling along the floor behind her
  const px = J.pelvis[0], floor = cell.ay - 1, drag = P.sway * 3;
  f.next();
  f.cloth([
    [K(-3, 0), [px - 6 * k, floor - 9 * k], [px - (10 + drag) * k, floor - 3 * k], [px - (18 + drag * 1.6) * k, floor - 1.4 * k]],
    [K(-2, 1), [px - 4 * k, floor - 6 * k], [px - (9 + drag) * k, floor - 1.6 * k], [px - (19.6 + drag * 1.6) * k, floor]],
    [K(0, 2), [px - 2 * k, floor - 3 * k], [px - 6 * k, floor], [px - (14 + drag) * k, floor]],
  ], GOWN, { folds: 2.4, lining: WINE, trim: GOLD, trimAt: 0.95 });
  R.dim(-0.16, () => {
    R.arm('F', GOWN, SKIN);
    f.next();
    R.limb(R.beside(J.elF, J.handF, 0.5), R.beside(J.elF, J.handF, 0.86), 1.5, 2.6, GOWN, 0.8);
    R.stroke(R.beside(J.elF, J.handF, 0.9, -2.4), R.beside(J.elF, J.handF, 0.9, 2.4), LACE, 0.9, 1.4);
  });
  // the fan: black lace on gilt ribs
  const fh = J.handF, open = P.c, n = 8;
  f.next();
  for (let i = 0; i < n; i++) {
    const ang = -110 + P.lean + (i - (n - 1) / 2) * (5 + open * 13), w = 3 + open * 6.5;
    f.poly([fh, toward(fh, ang - w, 7.6 * k), toward(fh, ang, 8.6 * k), toward(fh, ang + w, 7.6 * k)], i % 2 ? WINE : GOWN, (x, y) => 0.34 + Math.hypot(x - fh[0], y - fh[1]) / (22 * k) + (i % 2) * 0.1);
    if (i % 2 || open > 0.5) R.stroke(toward(fh, ang, 2.4 * k), toward(fh, ang, 7 * k), GOLD, 0.6);
    R.stroke(toward(fh, ang - w, 7.6 * k), toward(fh, ang, 8.8 * k), LACE, 0.8);
    R.stroke(toward(fh, ang, 8.8 * k), toward(fh, ang + w, 7.6 * k), LACE, 0.6);
  }
  R.ball(fh, 1, 1, GOLD);
  // the skirt: a bell of black over wine-red, held open at the front, roses of lace down the split
  R.robe(WINE, 16.6, 8, BUILD.hipR * 1.1, 6, { x: 1.4, trim: LACE, trimAt: 0.93 });
  const sw = P.sway, hem = floor - 0.4;
  f.next();
  f.cloth([0, 1, 2, 3, 4].map((i) => { // the black overskirt sweeps back from her hip
    const u = i / 4, x1 = -9.4 + u * 9.6;
    return [K(-3.8 + u * 5.4, -0.8), K(-6.4 + u * 7, 3 - u), [px + (x1 * 0.9 - sw) * k, J.pelvis[1] + 9 * k], [px + (x1 - sw * 2) * k, Math.min(hem, J.pelvis[1] + (16.6 - u * 0.8) * k)]] as V[];
  }), GOWN, { folds: 3.4, trim: GOLD, trimAt: 0.95 });
  for (let i = 0; i < 4; i++) {
    const p: V = [px + (1.4 - i * 0.3 - sw * i * 0.5) * k, J.pelvis[1] + (1.6 + i * 3.4) * k];
    R.ball(p, 0.95 + i * 0.12, 0.9, LACE);
    R.dot(p, BLOOD, 0.6);
  }
  // the bodice: boned, laced with gold, cut low and square under a rope of garnets
  R.torso(GOWN, SKIN);
  f.next();
  R.limb(K(-2.4, -BUILD.torso + 0.6), K(3.4, -BUILD.torso + 0.8), 1.9, 1.9, SKIN);
  R.limb(J.chest, J.neck, 1.5, 1.2, SKIN);
  R.groove(K(0.6, -BUILD.torso - 0.6), K(3, -BUILD.torso + 1.4), -0.16);
  f.plate([K(-3.8, -10.2), K(0.6, -9.6), K(4.6, -10.4), K(4.8, -7.6), K(2.8, -0.8), K(1, 1.6), K(-2.4, -0.4), K(-4, -6)], GOWN, 1.15, GOLD);
  R.groove(K(-1.6, -9), K(-0.8, -0.8), 0.16);
  f.poly([K(1, -9.4), K(3.4, -9.8), K(2.2, 0)], WINE, 0.62);
  for (let i = 0; i < 4; i++) {
    R.stroke(K(1.2 + i * 0.1, -8.6 + i * 2), K(3.2 - i * 0.2, -7.6 + i * 2), GOLD, 0.95);
    R.stroke(K(3.2 - i * 0.2, -8.6 + i * 2), K(1.2 + i * 0.1, -7.6 + i * 2), GOLD, 0.6);
  }
  f.next();
  for (let i = 0; i < 5; i++) R.dot(K(-0.6 + i * 1.1, -BUILD.torso + 0.4 + Math.sin((i / 4) * 3.1) * 1.6), BLOOD, i === 2 ? 1 : 0.6);
  R.ball(K(1.6, -BUILD.torso + 2.4), 0.9, 1, BLOOD);
  // the high winged collar standing up behind her head, red within
  f.next();
  const back = K(-1.6, -BUILD.torso - 0.2);
  for (let i = 0; i < 5; i++) {
    const ang = -168 + i * 21 + P.lean, long = 9.4 - Math.abs(i - 2) * 0.7;
    f.poly([back, toward(back, ang - 13, (long - 1.6) * k), toward(back, ang, long * k), toward(back, ang + 13, (long - 1.6) * k)], WINE, 0.3 + i * 0.09);
    R.stroke(back, toward(back, ang, (long - 0.6) * k), GOWN, 0.5);
    R.stroke(toward(back, ang - 13, (long - 1.4) * k), toward(back, ang, long * k), GOLD, 0.85);
    R.stroke(toward(back, ang, long * k), toward(back, ang + 13, (long - 1.4) * k), GOLD, 0.6);
  }
  // hair down her back, then the face: pale, fine boned, red eyes under heavy lids
  f.next();
  for (let i = 0; i < 4; i++) f.tube(strand(F(-1.8 - i * 0.4, -0.6), 104 + i * 9 + P.sway * 34, 6, (1.5 + i * 0.1) * k, 12, 14, P.sway * 0.2 + i * 0.2), 1.1 * k, 0.3 * k, HAIR);
  R.visage(SKIN, { eye: EYE, dark: INK, lips: BLOOD, brow: HAIR, nose: 0.05, gaunt: 0.7, jaw: 1, ear: false, glow: true });
  R.dot(F(0.9, 0.5), INK, 0.9); // a beauty mark
  if (P.mouth > 0.5) for (const x of [1.9, 2.7]) R.stroke(F(x, 1.6), F(x, 2.4), FANG, 1);
  f.next();
  R.ball(F(-1.1, -2.2), 3.3, 2.5, HAIR, P.lean + P.head - 14);
  f.tube([F(1.6, -3), F(2.4, -1.8), F(-0.4, -1.4), F(-1.6, 0.4)], 0.9 * k, 0.45 * k, HAIR); // swept over the brow and back past the ear
  R.ball(F(-2.2, -5.2), 2.4, 2.6, HAIR, P.lean + P.head); // the pinned coil
  R.ball(F(-2.6, -7.6), 1.4, 1.4, HAIR);
  for (const y of [-6.2, -5, -3.8]) R.groove(F(-4.4, y + 0.6), F(0, y - 0.4), y === -5 ? 0.24 : -0.16);
  // a coronet of gold and garnets
  f.next();
  f.tube([F(-3.4, -3.6), F(-0.6, -4.4), F(2, -3.4)], 0.5 * k, 0.45 * k, GOLD);
  for (let i = 0; i < 4; i++) {
    const p = F(-2.8 + i * 1.5, -4 - Math.sin((i / 3) * 3.1) * 0.5);
    R.stroke(p, R.at(p, -96 + i * 8 + P.lean, i === 2 ? 2.4 : 1.6), GOLD, 0.95);
    R.dot(p, BLOOD, 0.8);
  }
  R.dot(F(-0.9, 1.6), GOLD, 1); // an earring
  // near arm: a gigot sleeve, lace at the wrist, and the lash
  R.arm('N', GOWN, SKIN);
  f.next();
  R.muscle(J.shN, R.beside(J.shN, J.elN, 0.8), 2, 2.7, 1.5, GOWN, 0.35);
  for (const s of [-0.9, 0.7]) R.groove(R.beside(J.shN, J.elN, 0.02, s), R.beside(J.shN, J.elN, 0.72, s * 0.8), s < 0 ? 0.18 : -0.18);
  R.stroke(R.beside(J.shN, J.elN, 0.84, -1.5), R.beside(J.shN, J.elN, 0.84, 1.5), GOLD, 0.8);
  f.next();
  R.limb(R.beside(J.elN, J.handN, 0.56), R.beside(J.elN, J.handN, 0.86), 1.4, 2.4, GOWN, 0.8);
  R.stroke(R.beside(J.elN, J.handN, 0.9, -2.3), R.beside(J.elN, J.handN, 0.9, 2.3), LACE, 0.9, 1.4);
  if (P.b > 0.02) lash(R, J.handN, P.a, 6 + P.b * 66, P.b > 0.7 ? 1 - P.sway * 3 : 9);
  else R.ball(R.at(J.handN, 0, 1.4), 1.3, 1.3, BLOOD); // a bead of it in her palm
  return f;
}

/** Her figure with pixels falling away: `d` 0 = whole, 1 = gone. */
function dissolved(P: Pose, d: number): PixelCanvas {
  const pc = duchess(P).resolve({ rim: RIM, contour: 0.1 });
  if (d <= 0) return pc;
  for (let y = 0; y < pc.h; y++)
    for (let x = 0; x < pc.w; x++) {
      const n = ((x * 73856093) ^ (y * 19349663)) >>> 0;
      const r = (n % 1000) / 1000, rise = (pc.h - y) / pc.h; // the top goes first
      if (r * 0.7 + (1 - rise) * 0.3 < d) pc.data[(y * pc.w + x) * 4 + 3] = 0;
    }
  return pc;
}

const draw = (P: Pose) => dissolved(P, 0);

// ---------------------------------------------------------------- animations

const idle = (t: number): Pose => pose(BASE, { breath: 0.5 + wave(t) * 0.5, oy: wave(t) * 0.5, c: 0.6 + wave(t) * 0.4, af1: 50 + wave(t) * 6, head: -4 + wave(t, 0.3) * 2 });
/** She doesn't walk so much as drift: the hem sways, the head stays level. */
const walk = (t: number): Pose => pose(BASE, { lean: 4, oy: wave(t) * 0.6, ln1: 92 + wave(t) * 10, lf1: 88 - wave(t) * 10, c: 0.2, an1: 74 + wave(t) * 4 });
/** Raised, flung, and cracked out along the floor. */
const crack = keyed(BASE, [
  [0, { b: 0.05 }],
  [0.3, { an1: -150, an2: -160, a: -150, b: 0.3, lean: -8, head: -10, c: 0 }],
  [0.5, { an1: -100, an2: -80, a: -60, b: 0.8, lean: -2, c: 0 }],
  [0.65, { an1: 10, an2: 0, a: 4, b: 1, lean: 10, head: 0, ox: 3, mouth: 1, c: 0 }],
  [0.85, { an1: 14, an2: 6, a: 10, b: 0.9, lean: 8, ox: 3, mouth: 1, c: 0 }],
  [1, { b: 0.05 }],
]);
/** Palm up, then pressed to the floor: the spikes come up out of the stone. */
const spikes = keyed(BASE, [
  [0, {}],
  [0.35, { an1: -40, an2: -80, lean: -10, head: -14, c: 1, mouth: 1 }],
  [0.65, { an1: 70, an2: 90, lean: 30, head: 10, oy: 6, ln1: 60, ln2: 150, lf1: 80, lf2: 150, c: 1, mouth: 1 }],
  [1, { an1: 70, an2: 90, lean: 28, head: 8, oy: 6, ln1: 60, ln2: 150, lf1: 80, lf2: 150, c: 0.6 }],
]);
const burst = (t: number) => pose(BASE, { an1: -60, an2: -100, af1: -60, af2: -100, lean: -6, head: -16, mouth: 1, c: 1, oy: -t * 2 });

export function buildDuchessSheet(): SheetBuilder {
  const C = DUCHESS_CELL, b = new SheetBuilder(C.w, C.h, C.ax, C.ay);
  bake(b, 'idle', 8, idle, draw);
  bake(b, 'walk', 8, walk, draw);
  bake(b, 'crack', 12, crack, draw, false);
  bake(b, 'spikes', 8, spikes, draw, false);
  // bursting into bats, and back: the same frames played forward and backward
  const frames = [0, 0.2, 0.4, 0.6, 0.8, 0.95].map((d, i) => dissolved(burst(i / 5), d));
  b.add('burst', ...frames);
  b.add('reform', ...[...frames].reverse());
  return b;
}

/** 24x48 with the anchor at the bottom: `spike` (5 frames of a blood spike growing out of the floor and drying). */
export function buildDuchessProps(): SheetBuilder {
  const b = new SheetBuilder(24, 48, 12, 47);
  b.add('spike', ...[0.3, 0.7, 1, 1, 0.6].map((h, i) => {
    const f = new FormCanvas(24, 48);
    const top = 47 - h * 40;
    f.poly([[6, 47], [12, top], [18, 47]], i === 4 ? WINE : BLOOD, (x) => 0.35 + (x - 6) * 0.04);
    f.poly([[3, 47], [7, 47 - h * 18], [10, 47]], BLOOD, 0.4);
    f.poly([[14, 47], [17, 47 - h * 22], [21, 47]], BLOOD, 0.55);
    f.stroke(12, top + 2, 11, top + 14, BLOOD, 1);
    return f.resolve({ rim: RIM });
  }));
  return b;
}
