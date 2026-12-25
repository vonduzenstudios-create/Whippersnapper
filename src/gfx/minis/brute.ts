// The Stitchwork Brute: a giant sewn together from what the anatomists threw out. The near arm is
// enormous and grey-green, the far one pale and human; every seam is stitched with black thread.
// Iron bolts in its neck, a plate riveted over the top of its skull, one great eye and a mouth sewn
// half shut. Two copper electrodes stand out of its back and spit sparks.
// Channels: `b` = the sparks' flicker (0..1), `c` = 1 while it holds a block of masonry overhead.
import { SheetBuilder } from '../pixel';
import { FormCanvas, made, ramp, strand } from '../form';
import { Rig, Build, Cell, Pose, STAND, V, keyed, bake, wave, pose } from '../puppet';
import { IRON, LEATHER, INK, RIM, rng, toward, angle } from './common';

export const BRUTE_CELL: Cell = { w: 196, h: 156, ax: 90, ay: 150 };
const BUILD: Build = { k: 2, torso: 15, hipR: 5.4, chestR: 10, neck: 1.6, headR: 3, arm: [9.4, 9, 4.2, 3.6], leg: [7.2, 7, 4, 3.2], foot: 4.6, shoulder: 2.6, hipW: 1.8 };

const GREY = made('hide', '#0c1614', '#1a2e28', '#2e4a3e', '#486a56', '#6a8c6c', '#94b088', '#c4d4a8');
const PINK = made('hide', '#241018', '#4e2430', '#824448', '#b06c62', '#d49a84', '#f0c4a8', '#fce6cc');
const CLOTH = made('cloth', '#0e0a08', '#201812', '#36281c', '#4e3a28', '#6a5036');
const COPPER = made('metal', '#2a0e04', '#5a2a10', '#8e4a1c', '#c07a34', '#eab060');
const SPARK = ramp('#2050c0', '#60a0ff', '#c0e8ff', '#ffffff');
const MILK = ramp('#6a6458', '#b4ac98', '#e8e0c8', '#fffaf0');
const SACKING = made('cloth', '#1c1610', '#3e3222', '#645238', '#8c7652', '#b49c74');
const ROPE = ramp('#2e2010', '#644a24', '#9a7840', '#ccac6c');
const EYE = ramp('#5a4a10', '#c8b030', '#fff4a0');
const STONE = made('stone', '#1e1a20', '#3a3640', '#58525c', '#7a7480', '#a09aa4');

const BASE: Pose = pose(STAND, { lean: 18, head: -12, an1: 18, an2: 60, af1: 60, af2: 80, ln1: 98, lf1: 80, b: 0, c: 0 });

/** A stitched seam from a to b: a dark line crossed by short black stitches. */
function seam(R: Rig, a: V, b: V, n = 4) {
  R.groove(a, b, -0.22);
  const ang = angle(a, b);
  for (let i = 0; i <= n; i++) {
    const m: V = [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n];
    R.f.stroke(...toward(m, ang + 90, 1.6), ...toward(m, ang - 90, 1.6), INK, 0, 1);
  }
}

export function brute(P: Pose, cell: Cell = BRUTE_CELL): FormCanvas {
  const f = new FormCanvas(cell.w, cell.h);
  const R = new Rig(f, P, BUILD, cell), J = R.J, k = BUILD.k;
  const F = (x: number, y: number) => R.face(x * 1.12, y * 1.12), K = (x: number, y: number) => R.body(x, y);
  /** A big hand: a slab of a palm, four jointed fingers half closed, a thumb. `r` is the palm's radius. */
  const hand = (h: V, fore: number, r: number, mat: typeof GREY) => {
    f.next();
    R.ball(R.at(h, fore, r * 0.2), r, r * 0.86, mat, fore);
    for (let i = 0; i < 4; i++) {
      const a = R.at(R.at(h, fore + 90, (i - 1.5) * r * 0.46), fore, r * 0.7), m = R.at(a, fore + 6, r * 0.62), t = R.at(m, fore + 62, r * 0.5);
      f.next();
      R.limb(a, m, r * 0.3, r * 0.27, mat);
      R.limb(m, t, r * 0.27, r * 0.22, mat);
      R.dot(R.at(a, fore - 90, r * 0.12), mat, 0.95);
      R.dot(R.at(t, fore + 62, r * 0.14), mat, 1); // a nail
    }
    f.next();
    const th = R.at(h, fore - 80, r * 0.7);
    R.limb(th, R.at(th, fore - 14, r * 0.85), r * 0.32, r * 0.22, mat);
  };
  const leg = (side: 'N' | 'F') => {
    R.leg(side, CLOTH, LEATHER);
    const [hp, kn, ft] = side === 'N' ? [J.hipN, J.kneeN, J.footN] : [J.hipF, J.kneeF, J.footF];
    f.next();
    const pt = R.beside(hp, kn, 0.8, -1); // a patch on the knee, whipped on with thick thread
    R.ball(pt, 2.2, 1.9, SACKING);
    for (let i = 0; i < 6; i++) R.stroke(R.at(pt, i * 60, 1.5), R.at(pt, i * 60, 2.6), INK, 0.5);
    for (let i = 0; i < 4; i++) R.limb(R.beside(kn, ft, 0.42 + i * 0.13, -2.9), R.beside(kn, ft, 0.38 + i * 0.13, 3), 0.75, 0.75, SACKING); // rags bound round the shin
    for (let i = 0; i < 3; i++) R.stroke(R.beside(kn, ft, 0.3, -2 + i * 2), R.beside(kn, ft, 0.46, -2.4 + i * 2.2), CLOTH, 0.4, 2);
    R.ball(R.at(ft, 12, 4), 2, 1.7, IRON); // iron toecap
  };
  // far side: the small pale human arm, the far leg
  R.dim(-0.2, () => {
    leg('F');
    f.next();
    R.muscle(J.shF, J.elF, 2.8, 2.6, 1.9, PINK, 0.4);
    R.muscle(J.elF, J.handF, 1.9, 2.1, 1.4, PINK, 0.35);
    seam(R, R.beside(J.elF, J.handF, 0.7, -1.8), R.beside(J.elF, J.handF, 0.74, 1.8), 3);
    hand(J.handF, P.af2 + P.lean, 2.1, PINK);
  });
  // the electrodes in its back: copper coils wound on rods, glass knobs on the ends, sparking between
  const e1 = K(-6.2, -9.4), e2 = K(-5.6, -3.8);
  const t1 = toward(e1, -150 + P.lean, 7.4 * k), t2 = toward(e2, -165 + P.lean, 7.4 * k);
  for (const [a, t] of [[e1, t1], [e2, t2]] as [V, V][]) {
    f.next();
    R.limb(a, t, 0.7, 0.6, IRON);
    R.limb(R.beside(a, t, 0.02, -1.8), R.beside(a, t, 0.02, 1.8), 1, 1, IRON); // the bolted collar
    for (let i = 0; i < 6; i++) R.limb(R.beside(a, t, 0.22 + i * 0.11, -1), R.beside(a, t, 0.26 + i * 0.11, 1), 0.5, 0.5, COPPER);
    f.next();
    R.ball(t, 1.5, 1.5, SPARK, 0, 0.6);
    R.dot(t, SPARK, 0.4 + P.b * 0.6);
  }
  if (P.b > 0.4) {
    // jagged arcs between the tips, a thick one and a thin one
    for (const [w, amp, phase] of [[2, 3.4, 0], [1, 5, 1]] as [number, number, number][]) {
      let p = t1;
      for (let i = 1; i <= 6; i++) {
        const out = i === 6 ? 0 : ((i + phase) % 2 ? 1 : -1) * amp * (P.b - 0.3) * (0.7 + ((i * 7) % 3) * 0.3);
        const q = R.beside(t1, t2, i / 6, out * 0.7);
        R.stroke(p, q, SPARK, w > 1 ? 1 : 0.6, w);
        p = q;
      }
    }
    for (const t of [t1, t2]) for (let i = 0; i < 3; i++) R.stroke(R.at(t, 140 + i * 60, 1.8), R.at(t, 150 + i * 60, 3 + P.b), SPARK, 0.7);
  }
  // the trunk: a swollen gut, a grey chest grafted onto pink, seams everywhere
  R.torso(PINK);
  f.shade(K(-6, -10), K(-5, -2), 4 * k, -0.18);
  f.next();
  R.ball(K(2.8, -2.8), 6.4 + P.breath * 0.5, 5.8, PINK, P.lean); // the belly
  R.dot(K(6, -2), INK, 0);
  f.shade(K(-1, 1.4), K(6, 1.8), 2 * k, -0.2);
  f.next();
  f.tube([K(-1.4, -13), K(3, -12), K(4.6, -8.6)], 4 * k, 4 * k, GREY); // a grafted slab of grey hide
  R.ball(K(4, -9), 4.6, 3.4, GREY, P.lean + 18);
  f.shade(K(1, -6), K(8, -7), 1.6 * k, -0.24);
  seam(R, K(-4, -6), K(7.6, -5), 7);
  seam(R, K(2, -14), K(3.6, -7), 4);
  seam(R, K(-1.4, -3), K(4.6, 2.4), 4);
  for (const [x, y] of [[-2, -4], [1.4, -1], [5, -3.6], [6, -10]]) R.dot(K(x, y), PINK, 0.1); // pocks
  // staples of iron where the thread would not hold
  for (const [x, y] of [[0, -5.8], [3.2, -5.4], [6.2, -5.2]]) R.stroke(K(x, y - 1.4), K(x, y + 1.4), IRON, 0.9, 1.6);
  // ragged breeches held up with a rope
  f.next();
  R.ball(J.pelvis, BUILD.hipR * 0.95, BUILD.hipR * 0.72, CLOTH, P.lean);
  leg('N');
  R.robe(CLOTH, 5.4, 6.6, 5.6, 5, { rag: 2.4 });
  f.next();
  f.tube([K(-5.8, -0.4), K(0, 0.4), K(6.6, -0.6)], 0.85 * k, 0.85 * k, ROPE);
  for (let i = 0; i < 8; i++) R.groove(K(-5 + i * 1.6, -1), K(-4.2 + i * 1.6, 1), -0.24);
  f.tube(strand(K(4.6, 0), 94 + P.sway * 24, 4, 1.4 * k, 0, 10, P.sway * 0.2), 0.7 * k, 0.5 * k, ROPE);
  // bolts in the neck
  f.next();
  for (const s of [-1, 1]) {
    R.limb(K(-0.4 + s * 2.6, -BUILD.torso - 0.2), K(-0.4 + s * 5, -BUILD.torso - 1), 0.85, 0.85, IRON);
    R.ball(K(-0.4 + s * 5, -BUILD.torso - 1), 1.2, 1.4, IRON, P.lean);
  }
  // the block of masonry it lifts
  if (P.c > 0.5) {
    const mid: V = [(J.handN[0] + J.handF[0]) / 2, Math.min(J.handN[1], J.handF[1]) - 5 * k];
    f.plate([[mid[0] - 8 * k, mid[1] - 5 * k], [mid[0] - 1 * k, mid[1] - 6.4 * k], [mid[0] + 7 * k, mid[1] - 6 * k], [mid[0] + 8.4 * k, mid[1] + 1 * k], [mid[0] + 7.4 * k, mid[1] + 5 * k], [mid[0] - 7 * k, mid[1] + 6 * k], [mid[0] - 8.6 * k, mid[1] + 1 * k]], STONE, 0.9);
    R.stroke([mid[0] - 8 * k, mid[1]], [mid[0] + 8 * k, mid[1] - 1 * k], STONE, 0.05, 1.6);
    for (const [x, d] of [[-3, -5], [3, -5.4], [0, 1], [5, 0.6]]) R.stroke([mid[0] + x * k, mid[1] + d * k], [mid[0] + (x + 0.4) * k, mid[1] + (d + 4) * k], STONE, 0.05, 1.4);
    for (let i = 0; i < 6; i++) R.dot([mid[0] + (-6 + i * 2.4) * k, mid[1] + (((i * 5) % 7) - 3) * k], STONE, i % 2 ? 0.95 : 0.1);
  }
  // the great grey arm: hung with muscle, veined, an iron cuff bolted round it
  f.shade(J.shN, J.elN, 7 * k, -0.22);
  f.shade(J.elN, J.handN, 6 * k, -0.22);
  f.next();
  R.muscle(J.shN, J.elN, 4.6, 4.9, 3.5, GREY, 0.42, -0.4);
  R.muscle(J.elN, J.handN, 3.6, 4.6, 3, GREY, 0.36, 0.3);
  f.shade(R.beside(J.shN, J.elN, 0.2, 1.2), R.beside(J.shN, J.elN, 0.9, 2), 0.9 * k, -0.24);
  f.shade(R.beside(J.elN, J.handN, 0.05, -1), R.beside(J.elN, J.handN, 0.4, 0.8), 0.8 * k, -0.2);
  for (const [t, s] of [[0.3, -1.6], [0.52, -0.4]] as V[]) R.groove(R.beside(J.elN, J.handN, t, s), R.beside(J.elN, J.handN, t + 0.26, s + 1), 0.2); // veins
  hand(J.handN, P.an2 + P.lean, 3.9, GREY);
  f.next();
  R.limb(R.beside(J.elN, J.handN, 0.62, -3), R.beside(J.elN, J.handN, 0.62, 3), 1.7, 1.7, IRON);
  for (const s of [-2.4, 0, 2.4]) R.dot(R.beside(J.elN, J.handN, 0.62, s), IRON, 1);
  seam(R, R.beside(J.shN, J.elN, 0.7, -3.8), R.beside(J.shN, J.elN, 0.78, 3.8), 5);
  f.next();
  R.ball(J.shN, 4.8, 4.2, GREY, P.lean);
  f.shade(R.at(J.shN, 130 + P.lean, 3.6), R.at(J.shN, 50 + P.lean, 3.8), 1.2 * k, -0.18);
  seam(R, R.at(J.shN, 200 + P.lean, 4.8), R.at(J.shN, -20 + P.lean, 4.8), 6);
  const rnd = rng(5);
  for (let i = 0; i < 5; i++) R.dot(R.at(J.shN, rnd() * 360, rnd() * 3.4), GREY, 0.1);
  // the head last: sunk low between the shoulders, thrust forward of them so the face is never hidden
  J.head = R.at(J.head, P.lean + P.head - 10, 3.8);
  f.next();
  R.limb(F(-2.8, 1), F(-0.6, 3), 2.2, 2, PINK); // the thick neck under it
  R.ball(F(-0.2, -0.3), 3.8, 3.6, PINK, P.lean + P.head);
  f.tube([F(-1, 2), F(1.6, 3 + P.mouth * 0.7), F(3.6, 2.4 + P.mouth * 0.9)], 1.9 * k, 1.6 * k, PINK); // a square, underslung jaw
  R.groove(F(0, 3.9), F(3.6, 3.7 + P.mouth * 0.8), -0.25);
  R.ball(F(3.9, 0.6), 0.8, 0.7, PINK); // a broken nose
  R.dot(F(3.9, 1.1), INK, 0);
  R.ball(F(-2, 0.6), 0.8, 1.1, PINK, P.lean + P.head);
  // the skull plate, riveted on; a few hanks of black hair round its edge
  f.next();
  for (let i = 0; i < 5; i++) f.tube(strand(F(-3.6 + i * 0.3, -1.8 + i * 0.2), 120 + i * 6 + P.sway * 26, 3, 1.2 * k, 8, 8, i * 0.2), 0.7 * k, 0.25 * k, INK);
  f.plate([F(-3.6, -1.6), F(-3, -3.8), F(-0.4, -4.4), F(2.4, -3.9), F(3.4, -2.2), F(0, -1.9)], IRON, 1.1);
  for (const [x, y] of [[-2.8, -2.4], [-0.4, -2.7], [2.4, -2.8]]) R.dot(F(x, y), IRON, 1);
  seam(R, F(-2.6, -1), F(-0.6, 2.6), 3);
  // one huge milky eye, a little one, a flat heavy brow
  f.next();
  R.ball(F(1.5, -0.5), 1.5, 1.4, MILK, 0, 0.5);
  f.disc(...F(1.9, -0.4), 0.7 * k, EYE, 0.4);
  R.dot(F(2, -0.4), INK, 0);
  R.stroke(F(0, -1.4), F(2.8, -1.3), INK, 0.4);
  R.dot(F(3.5, -0.3), EYE, 0.8);
  R.dot(F(3.8, -0.3), INK, 0);
  R.limb(F(-0.2, -1.8), F(4, -1.5), 0.7, 0.6, PINK, 0.7);
  // the mouth sewn half shut, pulling at its stitches when it roars
  const gap = Math.max(0, P.mouth);
  f.poly([F(1, 1.7), F(4, 1.6), F(3.8, 2.2 + gap), F(1.2, 2.3 + gap)], INK, 0);
  if (gap > 0.4) for (const x of [1.6, 3]) R.stroke(F(x, 2.2 + gap * 0.7), F(x, 1.8 + gap * 0.6), MILK, 0.9);
  for (let i = 0; i < 4; i++) f.stroke(...F(1.3 + i * 0.75, 1.2), ...F(1.4 + i * 0.75, 2.8 + gap), INK, 0.6, 1);
  return f;
}

const draw = (P: Pose) => brute(P).resolve({ rim: RIM, contour: 0.12 });

// ---------------------------------------------------------------- animations

const spark = (t: number) => ((t * 7.3) % 1 > 0.5 ? 1 : 0.2);
const idle = (t: number): Pose => pose(BASE, { breath: 0.5 + wave(t) * 0.5, oy: wave(t) * 1, b: spark(t), head: -12 + wave(t, 0.3) * 4, an1: 18 + wave(t, 0.1) * 4 });
const walk = (t: number): Pose => {
  const s = wave(t), c = wave(t, 0.25);
  return pose(BASE, { ln1: 94 + s * 20, ln2: 100 + Math.max(0, c) * 22, lf1: 94 - s * 20, lf2: 100 + Math.max(0, -c) * 22, lean: 16 + s * 3, oy: Math.abs(c) * -2, an1: 18 - s * 14, af1: 60 + s * 14, head: -12 - c * 4, b: spark(t) });
};
/** The great fist raised, then driven into the floor. */
const punch = keyed(BASE, [
  [0, {}],
  [0.4, { an1: -130, an2: -100, lean: -4, head: -6, mouth: 1, b: 1, ln1: 104, lf1: 76 }],
  [0.6, { an1: -134, an2: -104, lean: -6, head: -8, mouth: 1, b: 1 }],
  [0.72, { an1: 60, an2: 80, lean: 40, head: 20, ox: 6, ln1: 120, ln2: 100, lf1: 66, lf2: 104, b: 1, oy: 4 }],
  [1, { an1: 62, an2: 82, lean: 38, head: 18, ox: 6, ln1: 118, lf1: 66, b: 0.2, oy: 4 }],
]);
/** It digs its fingers into the floor and heaves a block of masonry over its head. */
const rip = keyed(BASE, [
  [0, {}],
  [0.4, { lean: 50, head: 30, an1: 50, an2: 60, af1: 40, af2: 60, oy: 8, ln1: 70, ln2: 130, lf1: 70, lf2: 130 }],
  [0.55, { lean: 50, head: 30, an1: 50, an2: 60, af1: 40, af2: 60, oy: 8, ln1: 70, ln2: 130, lf1: 70, lf2: 130, c: 1 }],
  [1, { lean: -6, head: -6, an1: -120, an2: -110, af1: -110, af2: -100, c: 1, mouth: 1 }],
]);
const hold = (t: number): Pose => pose(BASE, { lean: -6, head: -6, an1: -120, an2: -110, af1: -110, af2: -100, c: 1, mouth: 1, oy: wave(t) * 0.8, b: spark(t) });
const toss = keyed(pose(BASE, { c: 1 }), [
  [0, { lean: -6, head: -6, an1: -120, an2: -110, af1: -110, af2: -100, c: 1 }],
  [0.3, { lean: -14, head: -10, an1: -150, an2: -150, af1: -140, af2: -140, c: 1 }],
  [0.5, { lean: 20, head: 8, an1: -20, an2: -10, af1: -10, af2: 0, c: 0, ox: 4 }],
  [1, { c: 0 }],
]);
/** The great hand flung out to snatch. */
const grab = keyed(BASE, [
  [0, {}],
  [0.4, { an1: 120, an2: 140, lean: 4, ox: -3 }],
  [0.6, { an1: -6, an2: -10, lean: 30, ox: 8, ln1: 122, ln2: 100, lf1: 60, lf2: 104, mouth: 1 }],
  [1, { an1: -4, an2: -8, lean: 26, ox: 7, ln1: 120, lf1: 62 }],
]);
/** Holding its catch up at arm's length, then smashing it down. */
const lift = (t: number): Pose => pose(BASE, { an1: -80 + wave(t) * 4, an2: -80, lean: -4, head: -10, mouth: 1, b: spark(t), oy: wave(t) * 0.6 });
const slam = keyed(BASE, [
  [0, { an1: -80, an2: -80, lean: -4, head: -10 }],
  [0.3, { an1: -120, an2: -120, lean: -10, head: -12, mouth: 1 }],
  [0.6, { an1: 70, an2: 80, lean: 40, head: 16, ox: 5, oy: 4, b: 1 }],
  [1, { an1: 70, an2: 80, lean: 36, head: 14, ox: 5, oy: 4 }],
]);
/** Staggered when the hero tears free. */
const reel = (t: number): Pose => pose(BASE, { lean: -14 + wave(t) * 4, head: -20, ox: -4, an1: 130, an2: 150, af1: 120, ln1: 84, lf1: 104, mouth: 1, b: spark(t) });

export function buildBruteSheet(): SheetBuilder {
  const C = BRUTE_CELL, b = new SheetBuilder(C.w, C.h, C.ax, C.ay);
  bake(b, 'idle', 8, idle, draw);
  bake(b, 'walk', 8, walk, draw);
  bake(b, 'punch', 12, punch, draw, false);
  bake(b, 'rip', 10, rip, draw, false);
  bake(b, 'hold', 4, hold, draw);
  bake(b, 'toss', 8, toss, draw, false);
  bake(b, 'grab', 8, grab, draw, false);
  bake(b, 'lift', 4, lift, draw);
  bake(b, 'slam', 8, slam, draw, false);
  bake(b, 'reel', 4, reel, draw);
  return b;
}

/** `block` (48x40: the thrown masonry, 4 frames tumbling), `arc` (lightning crawling along the floor, 4 frames, 48 wide). */
export function buildBruteProps(): SheetBuilder {
  const b = new SheetBuilder(48, 40, 24, 20);
  b.add('block', ...[0, 1, 2, 3].map((i) => {
    const f = new FormCanvas(48, 40);
    const a = (i * Math.PI) / 2 + 0.3, c = Math.cos(a), s = Math.sin(a);
    const pt = (x: number, y: number): [number, number] => [24 + x * c - y * s, 20 + x * s + y * c];
    f.poly([pt(-14, -10), pt(13, -11), pt(14, 10), pt(-13, 11)], STONE, (x, y) => 0.6 - (y - 20) * 0.02);
    f.groove(...pt(-13, 0), ...pt(13, -1), -0.3);
    return f.resolve({ rim: RIM });
  }));
  b.add('arc', ...[0, 1, 2, 3].map((i) => {
    const f = new FormCanvas(48, 40);
    const r = rng(i + 3);
    let p: [number, number] = [2, 36];
    while (p[0] < 46) {
      const q: [number, number] = [p[0] + 3 + r() * 3, 36 - r() * (10 + i * 2)];
      f.stroke(p[0], p[1], q[0], q[1], SPARK, 1, 1.4);
      p = q;
    }
    f.disc(24, 37, 3, SPARK, 0.7);
    return f.resolve({ outline: false });
  }));
  return b;
}
