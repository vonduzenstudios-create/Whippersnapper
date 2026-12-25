// The Unhelmed: a knight in blackened plate with gilt edges and a torn cape, and no head. Cold blue
// fire burns up out of his gorget. He carries his own head in an iron lantern in his far hand,
// its eyes still open, and a long sword in the near one.
// Channels: `a` = the sword's angle, `b` = the neck fire's flicker (0..1, loops),
// `c` = 1 while the head is away from his hand (thrown, rolling: the AI draws it).
import { SheetBuilder } from '../pixel';
import { FormCanvas, made, ramp, strand } from '../form';
import { Rig, Build, Cell, Pose, STAND, V, DEG, keyed, bake, wave, pose } from '../puppet';
import { IRON, STEEL, GOLD, LEATHER, INK, RIM, toward } from './common';

export const UNHELMED_CELL: Cell = { w: 168, h: 112, ax: 72, ay: 106 };
const BUILD: Build = { k: 1.35, torso: 12.5, hipR: 4.6, chestR: 6.6, neck: 1.4, headR: 3.4, arm: [8.4, 8, 2.8, 2.2], leg: [9.6, 9.4, 3.2, 2.4], foot: 4.4, shoulder: 1.8, hipW: 1.3 };

const PLATE = made('metal', '#05060c', '#0e1220', '#1a2136', '#2c3754', '#465678', '#7088ac', '#b8cce4');
const MAIL = made('metal', '#06060a', '#121218', '#22242c', '#3a3e48', '#5a606c');
const SINGED = ramp('#060406', '#120a0c', '#241416', '#3a2020');
const CAPE = made('cloth', '#16040a', '#300810', '#520e1a', '#781a24', '#a03030', '#c8503e');
const FIRE = ramp('#0c2a6a', '#1e5ad0', '#5aa8ff', '#bfe8ff', '#ffffff');
const FACE = ramp('#2a2a34', '#5a5a66', '#8a8894', '#b4b0b4', '#d6d0cc');
const HAIR = ramp('#141016', '#2a2428', '#463c3c', '#625650');

const BASE: Pose = pose(STAND, { an1: 70, an2: 50, af1: 84, af2: 40, a: 66, b: 0, c: 0, ln1: 102, lf1: 78 });

/** The head in its lantern: an iron cage with a ring on top, the dead face inside. `roll` turns all of it. */
export function drawHead(f: FormCanvas, x: number, y: number, roll: number, k: number, lit = 0.6) {
  const c = Math.cos(roll * DEG), s = Math.sin(roll * DEG);
  const at = (u: number, v: number): V => [x + (u * c - v * s) * k, y + (u * s + v * c) * k];
  const T = (pts: V[]) => pts.map(([u, v]) => at(u, v));
  f.next();
  // long dead hair behind, then the face: hollow, grey, bearded
  for (let i = 0; i < 4; i++) f.tube(T([[-1 - i * 0.5, -2.8 + i * 0.4], [-3 - i * 0.2, -0.6 + i * 0.6], [-3.1 + i * 0.2, 2 + i * 0.5]]), 1.2 * k, 0.35 * k, HAIR);
  f.next();
  f.ball(...at(0.2, -0.3), 3 * k, 3.2 * k, FACE, roll * DEG);
  f.limb(...at(0.8, 1), ...at(1.6, 2.6), 1.9 * k, 1 * k, FACE);
  f.limb(...at(2.7, -0.4), ...at(3.5, 0.8), 0.5 * k, 0.55 * k, FACE); // nose
  f.groove(...at(0.4, 0.8), ...at(1.4, 2), -0.24); // sunken cheeks
  f.groove(...at(0.6, -0.9), ...at(3, -0.8), -0.34);
  for (const [u, l] of [[1.4, 0.3], [2.8, 0]]) f.dot(...at(u, -0.4), FIRE, Math.min(1, lit + l)); // eyes still open, lit from inside
  f.next();
  for (let i = 0; i < 4; i++) f.tube(T([[0.2 + i * 0.7, 1.7], [0.5 + i * 0.7, 3], [0.9 + i * 0.4, 4]]), 0.75 * k, 0.25 * k, HAIR);
  f.stroke(...at(1.6, 1.8), ...at(2.8, 1.7), INK, 0.2);
  f.tube(T([[1.6, -3], [-0.4, -3.4], [-2.4, -2.4], [-2.8, 0]]), 1 * k, 0.8 * k, HAIR);
  // the lantern round it: bars, a peaked cap, a floor, a ring
  f.next();
  for (const i of [-1, 0, 1]) f.tube(T([[i * 2.6, -3.8], [i * 4, 0], [i * 3.2, 4]]), 0.35 * k, 0.35 * k, IRON);
  f.poly(T([[-4, -3.4], [0, -6.2], [4, -3.4]]), IRON, 0.5);
  f.limb(...at(-4, -3.6), ...at(4, -3.6), 0.6 * k, 0.6 * k, IRON);
  f.limb(...at(-3.8, 4.2), ...at(3.8, 4.2), 0.8 * k, 0.8 * k, IRON);
  f.ball(...at(0, -6.8), 1.2 * k, 1.1 * k, IRON, roll * DEG, 0.6);
  f.dot(...at(0, -6.8), INK, 0);
}

/** Cold fire licking up out of an open collar at `p`, leaning `lean` degrees. */
function neckFire(R: Rig, p: V, lean: number, flick: number, big = 1) {
  const f = R.f;
  f.next();
  for (let i = 0; i < 5; i++) {
    const ph = (flick + i * 0.23) % 1, u = i / 4 - 0.5;
    const base: V = [p[0] + u * 4 * R.k, p[1]];
    const h = (4.5 + Math.sin(ph * Math.PI * 2) * 1.6 + (i === 2 ? 2.4 : 0)) * big;
    const tip = toward(base, -90 + lean * 0.6 + u * 30 + Math.sin((ph + 0.3) * Math.PI * 2) * 12, h * R.k);
    f.limb(base[0], base[1], tip[0], tip[1], 1.4 * R.k, 0.2, FIRE, 1, (t) => 0.2 + t * 0.4 - 0.3);
  }
  f.next();
  for (let i = 0; i < 3; i++) { // the white heart of it
    const w = Math.sin((flick + i * 0.3) * Math.PI * 2);
    f.limb(p[0] + (i - 1) * 1.1 * R.k, p[1], p[0] + ((i - 1) * 0.8 + w * 0.5) * R.k + lean * 0.05, p[1] - (2.4 + w * 0.8 + (i === 1 ? 1.4 : 0)) * big * R.k, 0.9 * R.k, 0.2, FIRE, 0.3, () => 0.3);
  }
}

export function unhelmed(P: Pose, cell: Cell = UNHELMED_CELL): FormCanvas {
  const f = new FormCanvas(cell.w, cell.h);
  const R = new Rig(f, P, BUILD, cell), J = R.J, k = BUILD.k;
  const K = (x: number, y: number) => R.body(x, y);
  const plate = (pts: V[], bulge = 0.9) => f.plate(pts.map(([x, y]) => K(x, y)), PLATE, bulge, GOLD);
  // the cape: heavy, lined in black, torn into tongues at the hem
  const cape: V[][] = [];
  for (let i = 0; i <= 10; i++) {
    const u = i / 10, root = K(-3 + u * 4, -BUILD.torso + 0.4 - u * 0.4), len = (18 + (i % 2) * 3.4 + ((i * 7) % 5) * 0.6 - u * 2) / 6;
    cape.push(strand(root, 128 - u * 34 + P.sway * 16 + P.lean * 0.5, 6, len * k, -22 + P.sway * 40, 9, P.b + u * 0.4));
  }
  f.next();
  f.cloth(cape, CAPE, { folds: 4, lining: INK, trim: SINGED, trimAt: 0.92 });
  // far side: leg, arm, and the lantern with his head in it
  R.dim(-0.18, () => {
    R.plateLeg('F', PLATE, GOLD, MAIL);
    R.plateArm('F', PLATE, GOLD, MAIL);
    R.pauldron(J.shF, 3, PLATE, GOLD, 90 + P.lean, 2);
  });
  if (P.c < 0.5) {
    const hang = toward(J.handF, 90, 2 * k);
    R.stroke(J.handF, hang, IRON, 0.7, 1);
    drawHead(f, hang[0], hang[1] + 5.6 * k, P.lean * 0.4 - P.sway * 10, k * 0.9);
  }
  // mail to the thigh, a torn tabard of the cape's red hung down the front of it
  R.torso(MAIL, MAIL);
  R.robe(MAIL, 6, 5.4, 4.2, 5);
  f.next();
  f.cloth([strand(K(-0.6, -1), 94 + P.sway * 14, 4, 2.9 * k, 0, 8, P.b), strand(K(1.8, -1), 90 + P.sway * 16, 4, 2.5 * k, 0, 8, P.b + 0.2), strand(K(4.2, -1.4), 86 + P.sway * 18, 4, 3 * k, 0, 8, P.b + 0.4)].reverse(), CAPE, { folds: 1.5, lining: CAPE });
  // the cuirass: black plate chased with gilt, faulds below, a hole over the heart with the cold fire in it
  for (let i = 0; i < 3; i++) plate([[-4.4, -5 + i * 1.6], [4.6 + i * 0.3, -5.4 + i * 1.6], [5 + i * 0.3, -3.5 + i * 1.6], [-4.8, -3 + i * 1.6]]);
  plate([[-5.6, -11.6], [-2.6, -13.4], [3.4, -13.4], [6.4, -10.6], [6.8 + P.breath * 0.3, -7.6], [4.8, -4.4], [-4.4, -4.2], [-6, -8]], 1.1);
  R.groove(K(3.4, -12.6), K(4, -5), 0.22); // the keel
  R.groove(K(2.4, -12.6), K(3, -5), -0.14);
  f.next();
  f.poly([K(-0.4, -10.4), K(1.4, -9.6), K(0.6, -8.4), K(2, -7.2), K(0, -6.4), K(-1, -8.4)], FIRE, 0.35 + Math.sin(P.b * 6.28) * 0.08);
  R.dot(K(0.4, -8.6), FIRE, 0.8);
  R.stroke(K(1.4, -9.6), K(3, -11.4), INK, 0.2); // cracks running from it
  R.stroke(K(0, -6.4), K(-0.8, -4.8), INK, 0.2);
  // the gorget, open, and the fire coming out of it
  neckFire(R, R.at(J.neck, -90 + P.lean, 0.4), P.lean, P.b, P.c > 0.5 ? 1.7 : 1.15);
  f.plate([K(-3.6, -13), K(-2.8, -15.2), K(3.4, -15.4), K(4.4, -13.2), K(0.4, -11.6)], PLATE, 1, GOLD);
  // near leg, tassets over the hip
  R.plateLeg('N', PLATE, GOLD, MAIL);
  const sw = P.sway;
  plate([[-4.6, -0.2], [0.2, -0.4], [0 - sw, 5.6], [-2.4 - sw, 7], [-5 - sw, 5.2]]);
  f.next();
  R.limb(K(-4.8, -0.6), K(5, -1), 0.9, 0.9, LEATHER);
  R.ball(K(3.8, -1), 1.1, 1.1, GOLD);
  // the sword: a long straight blade, a crossguard, a wheel pommel, blue light along the edge
  f.next();
  const ux = Math.cos(P.a * DEG), uy = Math.sin(P.a * DEG), o = J.handN;
  const along = (d: number, side = 0): V => [o[0] + (ux * d - uy * side) * k, o[1] + (uy * d + ux * side) * k];
  R.limb(along(-3.4), along(1.6), 0.75, 0.75, LEATHER);
  R.ball(along(-4), 1.3, 1.3, GOLD);
  R.dot(along(-4), CAPE, 0.9);
  f.next();
  f.tube([along(2.6, -3.4), along(1.8, -1.6), along(1.8, 1.6), along(2.6, 3.4)], 0.6 * k, 0.6 * k, GOLD);
  f.next();
  f.poly([along(2.4, -1.35), along(26, -0.95), along(30, 0), along(26, 0.95), along(2.4, 1.35)], STEEL, (x, y) => (((x - o[0]) * -uy + (y - o[1]) * ux) < 0 ? 0.92 : 0.5));
  R.stroke(along(3.4, 0), along(20, 0), STEEL, 0.2, 1); // the fuller
  for (const d of [8, 14, 19, 24]) R.dot(along(d, -1), FIRE, 0.7);
  // near arm, a fluted pauldron
  R.plateArm('N', PLATE, GOLD, MAIL);
  R.pauldron(R.at(J.shN, -90 + P.lean, 0.6), 4.2, PLATE, GOLD);
  return f;
}

const draw = (P: Pose) => unhelmed(P).resolve({ rim: RIM, contour: 0.12 });

// ---------------------------------------------------------------- animations

const idle = (t: number): Pose => pose(BASE, { breath: 0.5 + wave(t) * 0.5, oy: wave(t) * 0.5, b: t, a: 66 + wave(t, 0.1) * 3, af1: 84 + wave(t, 0.3) * 3 });
const walk = (t: number): Pose => {
  const s = wave(t), c = wave(t, 0.25);
  return pose(BASE, { ln1: 92 + s * 22, ln2: 100 + s * 14 + Math.max(0, c) * 22, lf1: 92 - s * 22, lf2: 100 - s * 14 + Math.max(0, -c) * 22, lean: 4, oy: Math.abs(c) * -1.2, af1: 84 + s * 8, an1: 60 - s * 6, b: t * 2 % 1, a: 62 + s * 4 });
};
/** Bowling the head: swung far back, then low and forward along the floor. */
const bowl = keyed(BASE, [
  [0, {}],
  [0.4, { af1: 160, af2: 170, lean: 14, ox: -2, ln1: 112, lf1: 70, a: -20, an1: 30 }],
  [0.62, { af1: 30, af2: 40, lean: 26, ox: 5, ln1: 120, ln2: 100, lf1: 60, lf2: 104, c: 1, a: 0, an1: 50 }],
  [1, { af1: 40, af2: 50, lean: 20, ox: 4, ln1: 114, lf1: 66, c: 1 }],
]);
/** A two-handed overhead cut. */
const slash = keyed(BASE, [
  [0, {}],
  [0.35, { an1: -120, an2: -110, a: -150, lean: -10, ln1: 108, lf1: 74 }],
  [0.55, { an1: -124, an2: -116, a: -160, lean: -12, ln1: 110, lf1: 72 }],
  [0.7, { an1: 30, an2: 20, a: 30, lean: 24, ox: 6, ln1: 118, ln2: 100, lf1: 60, lf2: 102 }],
  [1, { an1: 40, an2: 30, a: 40, lean: 20, ox: 5, ln1: 116, lf1: 62 }],
]);
/** Headless and blind: stumbling, the sword swept wildly back and forth. */
const blind = (t: number): Pose => {
  const s = wave(t), c = wave(t, 0.25);
  return pose(BASE, {
    c: 1, b: (t * 3) % 1, lean: 10 + s * 8, ln1: 92 + s * 24, ln2: 100 + Math.max(0, c) * 22, lf1: 92 - s * 24, lf2: 100 + Math.max(0, -c) * 22,
    an1: -40 + s * 90, an2: -20 + s * 90, a: -60 + s * 110, af1: -40 - s * 30, af2: -60, oy: Math.abs(c) * -1.2,
  });
};
/** The far hand up, catching the lantern as it comes back. */
const caught = keyed(BASE, [
  [0, { c: 1, af1: -70, af2: -80, lean: -6 }],
  [0.3, { c: 0, af1: -60, af2: -70, lean: -8 }],
  [1, {}],
]);
/** Staggered: his head was struck while it was away. */
const stagger = (t: number): Pose => pose(BASE, { c: 1, b: (t * 2) % 1, lean: -14 + wave(t) * 4, ox: -3, an1: 120, an2: 140, a: 100, af1: -40, af2: -10, ln1: 84, lf1: 104, lf2: 70 });

export function buildUnhelmedSheet(): SheetBuilder {
  const C = UNHELMED_CELL, b = new SheetBuilder(C.w, C.h, C.ax, C.ay);
  bake(b, 'idle', 8, idle, draw);
  bake(b, 'walk', 8, walk, draw);
  bake(b, 'bowl', 10, bowl, draw, false);
  bake(b, 'slash', 10, slash, draw, false);
  bake(b, 'blind', 8, blind, draw);
  bake(b, 'catch', 5, caught, draw, false);
  bake(b, 'stagger', 4, stagger, draw);
  return b;
}

/** 36x36, centered: `head` (8 frames of the lantern rolling over). */
export function buildUnhelmedProps(): SheetBuilder {
  const b = new SheetBuilder(36, 36, 18, 18);
  b.add('head', ...Array.from({ length: 8 }, (_, i) => {
    const f = new FormCanvas(36, 36);
    drawHead(f, 18, 18, i * 45, 1.6, 0.6 + (i % 2) * 0.2);
    return f.resolve({ rim: RIM });
  }));
  return b;
}
