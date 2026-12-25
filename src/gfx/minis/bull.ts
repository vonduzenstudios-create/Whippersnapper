// The Ossified Bull: a minotaur put together from the bones of a cathedral's crypt and bound with
// iron bands. Its ribcage is open, and a coal of a heart smoulders inside. A bull's skull with
// sweeping horns and an iron ring through the nose; hooves of black horn; a maul with a femur
// for a haft and an iron reliquary for a head.
// Channels: `a` = the maul's angle, `b` = the heart's glow (0..1).
import { SheetBuilder } from '../pixel';
import { FormCanvas, made, ramp, strand } from '../form';
import { Rig, Build, Cell, Pose, STAND, V, DEG, keyed, bake, wave, pose } from '../puppet';
import { IRON, GOLD, INK, RIM, toward } from './common';

export const BULL_CELL: Cell = { w: 250, h: 170, ax: 112, ay: 164 };
const BUILD: Build = { k: 2.05, torso: 12, hipR: 4.6, chestR: 8.4, neck: 2, headR: 4, arm: [8, 7.6, 3.8, 3], leg: [7.4, 7.4, 4, 2.4], foot: 5, shoulder: 2.6, hipW: 1.5 };

const BONE = made('bone', '#241a18', '#4e4038', '#7c6c58', '#a8987a', '#cfc2a2', '#efe6cc');
const OLD = made('bone', '#1e1612', '#3e3026', '#62503c', '#8a7454', '#ae9870'); // yellowed, deeper bone
const HORN = made('bone', '#0a0808', '#1e1a18', '#38302a', '#584a3c', '#7a6850');
const HORNB = made('bone', '#1c1412', '#40302a', '#6e5644', '#9c8262', '#c8b088', '#ecdcb8');
const HAIR = made('fur', '#060408', '#120e14', '#221a22', '#382c34');
const RAG = made('cloth', '#14040a', '#300a14', '#521420', '#782228', '#9c3a34');
const PIT = ramp('#060304', '#160806', '#2a0e08');
const COAL = ramp('#4a0c04', '#a02808', '#ff6a10', '#ffc040', '#fff0b0');

const BASE: Pose = pose(STAND, { lean: 12, head: 10, an1: 96, an2: -64, af1: 70, af2: 60, ln1: 60, ln2: 118, lf1: 74, lf2: 124, a: -124, b: 0.5 });

/** A bone limb: a shaft with knobbed ends, bound by an iron band. */
function boneLimb(R: Rig, a: V, b: V, r0: number, r1: number, mat = BONE) {
  const f = R.f, k = R.k;
  f.shade(a, b, (r0 + 1.4) * k, -0.2);
  // two thick bones side by side, each knuckled at both ends, sinew still wound round the middle
  for (const s of [0.36, -0.36]) {
    f.next();
    R.muscle(R.beside(a, b, 0.05, s * r0), R.beside(a, b, 0.95, s * r1), r0 * 0.62, r0 * 0.42, r1 * 0.62, mat, 0.45);
    R.ball(R.beside(a, b, 0.02, s * r0 * 1.25), r0 * 0.68, r0 * 0.62, mat);
    R.ball(R.beside(a, b, 0.98, s * r1 * 1.25), r1 * 0.72, r1 * 0.66, mat);
    R.groove(R.beside(a, b, 0.2, s * r0), R.beside(a, b, 0.7, s * r0), 0.14);
  }
  f.next();
  R.limb(R.beside(a, b, 0.44, -r0 * 0.72), R.beside(a, b, 0.44, r0 * 0.72), r0 * 0.3, r0 * 0.3, IRON);
  R.limb(R.beside(a, b, 0.6, -r0 * 0.68), R.beside(a, b, 0.6, r0 * 0.68), r0 * 0.3, r0 * 0.3, IRON);
  R.dot(R.beside(a, b, 0.44, -r0 * 0.2), GOLD, 0.95);
  R.dot(R.beside(a, b, 0.6, -r0 * 0.2), GOLD, 0.95);
}

function bullLeg(R: Rig, side: 'N' | 'F', P: Pose) {
  const J = R.J, k = R.k;
  const hip = side === 'N' ? J.hipN : J.hipF, knee = side === 'N' ? J.kneeN : J.kneeF, hock = side === 'N' ? J.footN : J.footF;
  const up = P.air > 2, shin = side === 'N' ? P.ln2 : P.lf2;
  const hoof: V = up ? toward(hock, shin - 30, 4 * k) : [hock[0] + 1.4 * k, R.cell.ay - 2.6 * k];
  boneLimb(R, hip, knee, 3.4, 2.6, OLD);
  boneLimb(R, knee, hock, 2.4, 1.8);
  R.f.next();
  R.limb(hock, hoof, 1.8, 1.6, BONE);
  // a split hoof of black horn
  R.f.next();
  const toe = toward(hoof, up ? shin - 20 : 0, 2.6 * k);
  R.f.poly([toward(hoof, -60, 1.6 * k), toward(toe, -40, 1.2 * k), [toe[0], toe[1] + 2.2 * k], [hoof[0] - 1.8 * k, hoof[1] + 2.4 * k]], HORN, 0.45);
  R.groove(toward(hoof, 10, 1.4 * k), toward(toe, 70, 2 * k), -0.3);
}

export function bull(P: Pose, cell: Cell = BULL_CELL): FormCanvas {
  const f = new FormCanvas(cell.w, cell.h);
  const R = new Rig(f, P, BUILD, cell), J = R.J, k = BUILD.k;
  const F = (x: number, y: number) => R.face(x, y), K = (x: number, y: number) => R.body(x, y);
  // a tail of vertebrae, a hank of black hair still on the end
  const tail = strand(K(-4, -0.4), 150 - P.sway * 20, 8, 1.8 * k, -62 - P.sway * 40, 5, P.b);
  for (let i = 1; i < 8; i++) {
    f.next();
    R.ball(tail[i], 1.3 - i * 0.1, 1 - i * 0.07, BONE);
    R.dot(R.at(tail[i], 180, 1.1 - i * 0.08), BONE, 0.95);
  }
  f.pelt(tail[7], tail[8], 1.2 * k, 0.8 * k, HAIR, { len: 4 * k, fall: 0.5, seed: 3, gap: 2 });
  const hand = (h: V, fore: number) => {
    f.next();
    R.ball(h, 2.3, 2.1, OLD, fore);
    for (let i = 0; i < 4; i++) {
      const a = fore - 50 + i * 30, m = R.at(h, a, 2.4), t = R.at(m, a + 60, 1.7);
      R.limb(R.at(h, a, 1.2), m, 0.75, 0.6, BONE);
      R.limb(m, t, 0.6, 0.42, BONE);
      R.dot(m, BONE, 1);
    }
  };
  R.dim(-0.2, () => {
    bullLeg(R, 'F', P);
    boneLimb(R, J.shF, J.elF, 3, 2.4, OLD);
    boneLimb(R, J.elF, J.handF, 2.4, 2);
    hand(J.handF, P.af2 + P.lean);
  });
  // the pelvis: a broad bone basin with two holes through it, a rag of a caparison hanging behind
  R.robe(RAG, 9, 6.4, 4.8, 5, { rag: 3, trim: GOLD, trimAt: 0.9, x: -0.6 });
  f.next();
  R.ball(J.pelvis, 5.2, 3.4, OLD, P.lean);
  R.ball(K(-2, 0.4), 1.3, 1, PIT, P.lean, 0.3);
  R.ball(K(2.2, 0.2), 1.3, 1, PIT, P.lean, 0.3);
  R.groove(K(-4.6, -1.6), K(4.6, -1.8), 0.2);
  // the spine: knuckled vertebrae up the back, each with its spur
  for (let i = 0; i < 7; i++) {
    const v = K(-3.6 - Math.sin(i * 0.5) * 0.8, -1.4 - i * 1.75);
    f.next();
    R.limb(v, R.at(v, 196 + P.lean, 2.6 + (i > 3 ? 1.4 : 0)), 0.9, 0.25, BONE);
    R.ball(v, 1.6, 1.1, BONE, P.lean);
  }
  // the open ribcage: black inside, a furnace of a heart, ribs arched over it with the light on them
  const cc = K(0.8, -7.4), glow = 0.55 + P.b * 0.45;
  f.next();
  R.ball(cc, 6.6, 6.8, PIT, P.lean, 0.3);
  f.next();
  f.disc(cc[0], cc[1], (4 + P.b) * k, COAL, 0.12);
  f.disc(cc[0], cc[1], (3 + P.b * 0.7) * k, COAL, 0.3);
  f.next();
  R.ball(cc, 2.2 + P.b * 0.4, 2.6 + P.b * 0.4, COAL, -20, 0.5);
  f.disc(cc[0] - 0.4 * k, cc[1] - 0.4 * k, (0.9 + P.b * 0.5) * k, COAL, glow);
  for (let i = 0; i < 4; i++) R.stroke(R.at(cc, -110 + i * 24, 2.6), R.at(cc, -104 + i * 26 + P.sway * 20, 4 + (i % 2) * 1.6 + P.b), COAL, 0.5 + (i % 2) * 0.2); // it licks up
  for (let i = 0; i < 6; i++) {
    const y = -12.6 + i * 1.95, w = 1 - Math.abs(i - 2) * 0.07;
    f.next();
    f.tube([K(-3.8, y), K(-1.4, y - 1.5), K(1.6, y - 1.1), K(4.4 * w, y + 0.6), K(4.8 * w - (i > 3 ? 1.4 : 0), y + 2.2)], 0.72 * k, 0.5 * k, BONE);
    R.groove(K(-1, y - 0.7), K(4 * w, y + 1.1), -0.2); // black on the underside
    R.dot(K(1.4, y - 0.4), COAL, 0.3 + P.b * 0.4);
    R.dot(K(2.4, y), COAL, 0.2 + P.b * 0.4);
  }
  f.next();
  f.tube([K(4.6, -12.6), K(5.4, -8.6), K(4.8, -4.2)], 1 * k, 0.55 * k, OLD); // the breastbone
  // a gilt reliquary collar strapped over the shoulders
  f.next();
  f.tube([K(-4, -12.6), K(-0.6, -14), K(3, -13.8), K(5, -12.6)], 1.3 * k, 1.1 * k, IRON);
  for (let i = 0; i < 5; i++) R.dot(K(-3 + i * 1.8, -13.2 - Math.sin((i / 4) * 3.1) * 0.8), GOLD, 1);
  R.ball(K(3.6, -11.8), 2, 1.9, GOLD);
  R.dot(K(3.6, -11.8), COAL, 0.6);
  bullLeg(R, 'N', P);
  // the neck: bones, and what is left of a black mane
  f.next();
  R.limb(J.neck, J.head, 3, 2.6, OLD);
  f.pelt(K(-2, -12.6), F(-2.2, -1), 3.2 * k, 2.4 * k, HAIR, { len: 5.4 * k, fall: 0.6, seed: 9, gap: 3, sway: -0.7 - P.sway * 0.6 });
  /** A horn: out, forward and up, ringed at the root and dark at the tip. */
  const horn = (root: V, a: number, len: number, r: number) => {
    const st = strand(root, a + P.lean + P.head, 8, len * k, 196, 0);
    f.next();
    f.tube(st.slice(0, 7), r * k, r * 0.34 * k, HORNB);
    f.tube(st.slice(6), r * 0.36 * k, 0.15 * k, HORN);
    for (let i = 1; i < 4; i++) R.groove(R.beside(st[i], st[i + 1], 0, -r), R.beside(st[i], st[i + 1], 0, r), -0.24);
    R.limb(R.beside(st[0], st[1], 0.6, -r * 0.9), R.beside(st[0], st[1], 0.6, r * 0.9), 0.5, 0.5, GOLD);
  };
  R.dim(-0.18, () => horn(F(-0.4, -2.8), -150, 1.55, 1.5));
  // the skull: broad, long in the nose, the bone cracked and gilded where it has been mended
  f.next();
  R.ball(J.head, 4.3, 3.8, BONE, P.lean + P.head);
  f.tube([F(0.6, -0.6), F(3.2, 1.2), F(5.4, 3.6)], 3.2 * k, 2 * k, BONE);
  R.ball(F(-0.6, -2.8), 3.2, 1.7, OLD, P.lean + P.head);
  R.groove(F(1.6, -2.4), F(5.6, 2), 0.16);
  R.groove(F(0.8, 1.6), F(3.6, 4.4), -0.2);
  R.stroke(F(0.4, -3), F(1.4, -1.6), GOLD, 0.85);
  R.stroke(F(1.4, -1.6), F(1, -0.6), GOLD, 0.7);
  f.next();
  f.tube([F(-0.8, 2.4), F(1.6, 4 + P.mouth * 0.8), F(4 - P.mouth * 0.6, 5.4 + P.mouth * 2)], 1.5 * k, 1 * k, OLD); // the jaw drops when it bellows
  for (let i = 0; i < 4; i++) R.stroke(F(1.6 + i * 0.8, 2.6 + i * 0.6), F(1.4 + i * 0.8, 3.7 + i * 0.6), BONE, 1); // molars
  if (P.mouth > 0.4) R.dot(F(2.6, 4.6 + P.mouth), COAL, 0.6);
  f.next();
  R.ball(F(1.7, -0.7), 1.5, 1.2, PIT, 24 + P.lean + P.head, 0.3);
  f.disc(...F(1.9, -0.6), 0.75 * k, COAL, 0.3 + P.b * 0.2);
  R.dot(F(2, -0.6), COAL, 0.95);
  R.limb(F(0, -2.2), F(3, -1.5), 0.75, 0.5, BONE); // brow
  R.ball(F(5, 2.9), 0.8, 0.6, PIT, 40, 0.2); // nostril
  // the ring through its nose
  for (let i = 0; i < 14; i++) R.dot(R.at(F(5.6, 5.2), i * 26, 1.5), IRON, 0.5 + ((i + 3) % 7) * 0.08);
  horn(F(-0.4, -2.9), -166, 1.95, 1.75);
  // the maul: a femur for a haft, an iron reliquary for a head, its little window lit
  f.next();
  const ux = Math.cos(P.a * DEG), uy = Math.sin(P.a * DEG), o = J.handN;
  const along = (d: number, side = 0): V => [o[0] + (ux * d - uy * side) * k, o[1] + (uy * d + ux * side) * k];
  R.muscle(along(-5), along(17), 1.4, 0.95, 1.2, BONE, 0.4);
  for (const s of [-1, 1]) R.ball(along(-5.4, s * 1.1), 1.4, 1.2, BONE);
  for (const d of [-1.6, 0, 1.6]) R.limb(along(d, -1), along(d + 0.4, 1), 0.5, 0.5, RAG);
  f.plate([along(16, -5.6), along(24.6, -5.6), along(24.6, 5.6), along(16, 5.6)], IRON, 1, GOLD);
  for (const s of [-5.8, 5.8]) f.plate([along(17, s), along(18.6, s * 1.42), along(22, s * 1.42), along(23.6, s)], IRON, 1, IRON); // the striking faces
  f.next();
  R.ball(along(20.3, 0), 2.6, 2.6, GOLD);
  f.next();
  R.ball(along(20.3, 0), 1.7, 1.7, PIT, 0, 0.3);
  f.disc(...along(20.3, 0), 1.1 * k, COAL, 0.4 + P.b * 0.5);
  R.stroke(along(18.6, 0), along(22, 0), GOLD, 0.6);
  R.stroke(along(20.3, -1.7), along(20.3, 1.7), GOLD, 0.6);
  for (const s of [-4.4, 4.4]) for (const d of [17.2, 23.4]) {
    R.ball(along(d, s), 0.55, 0.55, GOLD);
  }
  // the near arm, a shoulder blade for a pauldron
  boneLimb(R, J.shN, J.elN, 3.2, 2.6, OLD);
  boneLimb(R, J.elN, J.handN, 2.6, 2.1);
  hand(J.handN, P.an2 + P.lean);
  f.plate([R.at(J.shN, -160 + P.lean, 5), R.at(J.shN, -110 + P.lean, 4.6), R.at(J.shN, -30 + P.lean, 4.2), R.at(J.shN, 40 + P.lean, 3.6), R.at(J.shN, 130 + P.lean, 4)], BONE, 1.1);
  R.groove(R.at(J.shN, -150 + P.lean, 4), R.at(J.shN, 30 + P.lean, 2.8), 0.2);
  R.groove(R.at(J.shN, -166 + P.lean, 3.4), R.at(J.shN, 50 + P.lean, 2.6), -0.2);
  R.limb(R.at(J.shN, -120 + P.lean, 3.4), R.at(J.shN, -140 + P.lean, 7.4), 1.1, 0.25, HORNB);
  return f;
}

const draw = (P: Pose) => bull(P).resolve({ rim: RIM, contour: 0.12 });

// ---------------------------------------------------------------- animations

const idle = (t: number): Pose => pose(BASE, { breath: 0.5 + wave(t) * 0.5, oy: wave(t) * 0.7, b: 0.5 + wave(t) * 0.5, head: 10 + wave(t, 0.2) * 3, a: -124 + wave(t, 0.1) * 3 });
const walk = (t: number): Pose => {
  const s = wave(t), c = wave(t, 0.25);
  return pose(BASE, { ln1: 60 + s * 22, ln2: 118 + Math.max(0, c) * 20, lf1: 60 - s * 22, lf2: 118 + Math.max(0, -c) * 20, lean: 14, oy: Math.abs(c) * -1.6, head: 10 - c * 3, af1: 70 + s * 12, a: -120 + s * 4, b: 0.5 + c * 0.4 });
};
/** Head down, scraping a hoof back along the floor. */
const paw = (t: number): Pose => {
  const s = wave(t);
  return pose(BASE, { lean: 30, head: 30, ln1: 70 + s * 30, ln2: 130 + Math.max(0, s) * 20, lf1: 64, lf2: 120, an1: 80, an2: 60, a: 160, af1: 80, af2: 70, mouth: 0.4, b: 0.7 + s * 0.3, oy: 1 });
};
/** The charge: horns low, maul trailing. */
const charge = (t: number): Pose => {
  const s = wave(t), c = wave(t, 0.25);
  return pose(BASE, {
    lean: 38, head: 34, ln1: 44 + s * 40, ln2: 120 + Math.max(0, c) * 30, lf1: 44 - s * 40, lf2: 120 + Math.max(0, -c) * 30,
    oy: Math.abs(c) * -2.4, an1: 100, an2: 120, a: 150, af1: 40 - s * 30, af2: 30, mouth: 0.8, b: 1,
  });
};
/** Dazed after hitting a wall: it reels, its skull hangs. */
const crash = (t: number): Pose => pose(BASE, { lean: -10 + wave(t) * 6, head: 34 + wave(t, 0.25) * 10, ox: -3, an1: 110, an2: 120, a: 100, af1: 100, af2: 110, ln1: 50, lf1: 90, lf2: 110, mouth: 0.6, b: 0.1 });
/** The maul overhead, then down on the floor in front of it. */
const slam = keyed(BASE, [
  [0, {}],
  [0.35, { an1: -100, an2: -100, af1: -90, af2: -90, a: -110, lean: -12, head: -10, mouth: 1, ln1: 66, lf1: 80, b: 0.8 }],
  [0.6, { an1: -108, an2: -108, af1: -96, af2: -98, a: -118, lean: -14, head: -12, mouth: 1, ln1: 68, lf1: 82, b: 1 }],
  [0.74, { an1: 36, an2: 20, af1: 40, af2: 30, a: 22, lean: 34, head: 20, ox: 4, mouth: 1, ln1: 50, ln2: 130, lf1: 80, lf2: 120, b: 1 }],
  [1, { an1: 38, an2: 22, af1: 42, af2: 32, a: 24, lean: 32, head: 18, ox: 4, ln1: 52, ln2: 128, lf1: 78, b: 0.6 }],
]);
/** A sudden toss of the head: the horns sweep up through whatever is in front of it. */
const toss = keyed(BASE, [
  [0, {}],
  [0.35, { lean: 34, head: 40, ln1: 50, lf1: 80, oy: 2, mouth: 0.3 }],
  [0.6, { lean: -8, head: -40, ln1: 70, lf1: 66, oy: -2, mouth: 1, an1: 20, a: -100 }],
  [1, {}],
]);

export function buildBullSheet(): SheetBuilder {
  const C = BULL_CELL, b = new SheetBuilder(C.w, C.h, C.ax, C.ay);
  bake(b, 'idle', 8, idle, draw);
  bake(b, 'walk', 8, walk, draw);
  bake(b, 'paw', 6, paw, draw);
  bake(b, 'charge', 6, charge, draw);
  bake(b, 'crash', 6, crash, draw);
  bake(b, 'slam', 12, slam, draw, false);
  bake(b, 'toss', 8, toss, draw, false);
  return b;
}

/** 24x24: `shard` (4 frames of a spinning bone splinter, thrown up out of the floor). */
export function buildBullProps(): SheetBuilder {
  const b = new SheetBuilder(24, 24, 12, 12);
  b.add('shard', ...[0, 45, 90, 135].map((a) => {
    const f = new FormCanvas(24, 24);
    const p = toward([12, 12], a, 6), q = toward([12, 12], a + 180, 6);
    f.limb(p[0], p[1], q[0], q[1], 2.2, 0.6, BONE);
    f.ball(p[0], p[1], 2.4, 2, BONE);
    return f.resolve({ rim: RIM });
  }));
  return b;
}
