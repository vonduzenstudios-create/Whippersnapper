// The Moonrot Lycan: a mangy grey werewolf, hunched, on wolf's legs (it stands on its toes, the
// heel raised high). Torn iron shackles on both wrists; from the near one trails a length of
// chain it swings like a flail. Bald patches of raw skin show through the fur.
// Channels: `a` = the chain's angle (degrees on screen), `b` = how far it is paid out (0..1),
// `c` = 1 while it runs on all fours (the front paws reach the floor).
import { SheetBuilder } from '../pixel';
import { FormCanvas, made, ramp, strand } from '../form';
import { Rig, Build, Cell, Pose, STAND, V, DEG, keyed, bake, wave, pose } from '../puppet';
import { IRON, BONE, INK, RIM, rng, toward } from './common';

export const LYCAN_CELL: Cell = { w: 196, h: 124, ax: 92, ay: 118 };
const BUILD: Build = { k: 1.6, torso: 12, hipR: 4.4, chestR: 7.2, neck: 3.2, headR: 3.9, arm: [9, 8.6, 2.9, 2.0], leg: [7.4, 7.8, 3.6, 2.0], foot: 5.6, shoulder: 2, hipW: 1.2 };

const FUR = made('fur', '#0c0c16', '#1a1a28', '#2c2c40', '#44465c', '#646880', '#9096ac', '#ccd2e0');
const PALE = made('fur', '#26242e', '#4c4850', '#7a7270', '#a89c90', '#d0c4b0', '#f0e8d4');
const MANGE = ramp('#3a1a1e', '#682e30', '#925650', '#b8806e');
const EYE = ramp('#806010', '#e0c020', '#fff8a0');
const HAND = made('hide', '#0a080c', '#1c181e', '#342c34', '#52464e', '#746670');
const TONGUE = ramp('#4a1018', '#8a2c34', '#c85a5c', '#f0a09c');
const MAW = ramp('#0c0206', '#2a060c', '#5a1018', '#8a2a30');

const BASE: Pose = pose(STAND, { lean: 34, head: -30, an1: 30, an2: 66, af1: 44, af2: 80, ln1: 58, ln2: 122, lf1: 70, lf2: 128, a: 100, b: 0, c: 0 });

/** A wolf's leg: thigh, shin, then the raised heel (the hock) down to a clawed paw on the floor. */
function wolfLeg(R: Rig, side: 'N' | 'F', P: Pose) {
  const J = R.J, k = R.k;
  const hip = side === 'N' ? J.hipN : J.hipF, knee = side === 'N' ? J.kneeN : J.kneeF, hock = side === 'N' ? J.footN : J.footF, f = R.f;
  const floor = R.cell.ay - 1, up = P.air > 2;
  const paw: V = up ? toward(hock, (side === 'N' ? P.ln2 : P.lf2) - 40, 5 * k) : [hock[0] + 2.4 * k, floor - 1.6 * k];
  f.shade(hip, knee, 6 * k, -0.2);
  f.next();
  R.muscle(knee, hock, 2.6, 2.8, 1.3, FUR, 0.3, 0.5);
  R.limb(hock, R.at(hock, (side === 'N' ? P.ln2 : P.lf2) + 40, 1), 1.3, 0.8, FUR); // the point of the hock
  R.limb(hock, paw, 1.5, 1.3, FUR);
  f.pelt(hip, knee, 4.4 * k, 2.8 * k, FUR, { len: 2.3 * k, fall: 0.35, sway: -0.3 - P.sway * 0.3, seed: side === 'N' ? 3 : 4, gap: 3 });
  const fw = up ? (side === 'N' ? P.ln2 : P.lf2) - 30 : 0;
  f.next();
  R.limb(paw, toward(paw, fw, 2.8 * k), 1.7, 1.3, FUR);
  for (let i = 0; i < 3; i++) {
    const t = toward(toward(paw, fw, (1.6 + i * 0.9) * k), fw + 90, 0.5 * k);
    R.stroke(t, toward(t, fw + 24, 2 * k), BONE, 0.9);
  }
}

/** The wrist chain: oval links following a sagging arc from the hand. */
function chain(f: FormCanvas, from: V, deg: number, len: number, sag: number) {
  let p = from, a = deg;
  const n = Math.max(2, Math.round(len / 2.6));
  for (let i = 0; i < n; i++) {
    a += sag;
    const q = toward(p, a, 2.6);
    f.next();
    f.ball((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 1.9, i % 2 ? 0.8 : 1.2, IRON, a * DEG, 0.7);
    if (i % 2 === 0) f.dot((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, INK, 0);
    p = q;
  }
  return p;
}

export function lycan(P: Pose, cell: Cell = LYCAN_CELL): FormCanvas {
  const f = new FormCanvas(cell.w, cell.h);
  const R = new Rig(f, P, BUILD, cell), J = R.J, k = BUILD.k;
  const rnd = rng(11);
  const F = (x: number, y: number) => R.face(x * 1.15, y * 1.15), K = (x: number, y: number) => R.body(x, y), fur = { sway: -0.35 - P.sway * 0.5 };
  // the tail, bushy and low, swinging behind
  const tail = strand(K(-3.4, -0.6), 150 + P.lean * 0.2 - P.sway * 14, 6, 2.1 * k, -78 - P.sway * 24, 0);
  for (let i = 0; i < 6; i += 2) f.pelt(tail[i], tail[i + 2] ?? tail[6], [2, 3, 2.6][i / 2] * k, [3, 2.6, 0.8][i / 2] * k, FUR, { len: 4 * k, fall: 0.12, seed: 20 + i, gap: 3, sway: -0.2 });
  /** An arm to the knuckles: fur to the wrist, a broken shackle, long black fingers that end in claws. */
  const arm = (side: 'N' | 'F') => {
    const [sh, el, h, fore] = side === 'N' ? [J.shN, J.elN, J.handN, P.an2 + P.lean] : [J.shF, J.elF, J.handF, P.af2 + P.lean];
    f.shade(sh, el, 5 * k, -0.2);
    f.next();
    for (let i = 0; i < 4; i++) {
      const a = fore - 34 + i * 22, m = R.at(h, a, 2.2), t = R.at(m, a + 30, 1.6);
      R.limb(h, m, 0.9, 0.7, HAND);
      R.limb(m, t, 0.7, 0.45, HAND);
      R.stroke(t, R.at(t, a + 52, 2.2), BONE, 0.9);
    }
    R.ball(h, 1.9, 1.7, HAND, fore);
    f.pelt(el, R.beside(el, h, 0.84), 2.5 * k, 1.7 * k, FUR, { len: 1.9 * k, fall: 0.25, seed: side === 'N' ? 7 : 8, gap: 3, ...fur });
    f.pelt(sh, el, 3.6 * k, 2.4 * k, FUR, { len: 2.2 * k, fall: 0.3, seed: side === 'N' ? 5 : 6, gap: 3, ...fur });
    f.next();
    R.limb(R.beside(el, h, 0.86, -1.7), R.beside(el, h, 0.86, 1.7), 1.05, 1.05, IRON);
    R.dot(R.beside(el, h, 0.86, -0.4), IRON, 1);
  };
  R.dim(-0.2, () => {
    wolfLeg(R, 'F', P);
    arm('F');
    chain(f, R.at(J.handF, P.af2 + P.lean, -1), 100 - P.sway * 20, 7, 4);
  });
  // the body: a deep chest over a narrow waist, ribs showing where it has gone bald
  R.torso(FUR);
  f.next();
  R.limb(K(1.4, -7), K(1.6, -1.2), 3.6, 2.4, MANGE);
  for (let i = 0; i < 5; i++) {
    R.groove(K(-1.6, -7.4 + i * 1.5), K(4.8 - i * 0.4, -6.6 + i * 1.4), 0.16);
    R.groove(K(-1.6, -6.7 + i * 1.5), K(4.8 - i * 0.4, -5.9 + i * 1.4), -0.24);
  }
  f.pelt(K(-2.6, -1), K(-2.6, -8), 2.6 * k, 4.6 * k, FUR, { len: 2.8 * k, fall: 0.6, seed: 11, gap: 3.4, ...fur });
  wolfLeg(R, 'N', P);
  f.pelt(K(1.6, -7.6), K(2, -11.4), 3.6 * k, 4.4 * k, PALE, { len: 3 * k, fall: 0.9, seed: 12, gap: 3, sway: -0.15 - P.sway * 0.3 }); // the paler ruff on its chest
  arm('N');
  // the mane: long hackles along the hunched back, standing up when it snarls
  f.pelt(K(-3.8, -6), J.neck, 4.4 * k, 3.6 * k, FUR, { len: (3.8 + P.mouth * 1.6) * k, fall: 0.35 - P.mouth * 0.25, seed: 13, gap: 3, sway: -0.9 - P.sway * 0.5 });
  // the head: far ear, a skull, a long muzzle wrinkled back off its teeth, a jaw that drops
  f.pelt(J.neck, F(-1.6, 0.6), 3.8 * k, 3.2 * k, FUR, { len: 2.6 * k, fall: 0.5, seed: 14, gap: 3, sway: -0.5 - P.sway * 0.4 });
  const jaw = P.mouth, ear = -132 - jaw * 26 - P.sway * 10 + P.lean + P.head;
  R.dim(-0.2, () => f.poly([F(-0.2, -2.6), R.at(F(-0.8, -2.8), ear + 16, 4.4), F(-2.2, -2)], FUR, 0.5));
  f.next();
  if (jaw > 0.1) {
    f.poly([F(0.4, 0.4), F(7.6, 0.6), F(6.8, 1.4 + jaw * 3), F(0.8, 2.2 + jaw * 0.6)], MAW, 0.3);
    f.tube([F(1.6, 1.6 + jaw * 0.4), F(4, 1 + jaw * 1.6), F(6.2, 1 + jaw * 2.4)], 0.9 * k, 0.5 * k, TONGUE);
  }
  f.next();
  f.tube([F(-0.4, 1.4), F(2.4, 2.4 + jaw * 0.9), F(6.6, 1.7 + jaw * 3)], 1.5 * k, 0.75 * k, FUR); // lower jaw
  for (let i = 0; i < 4; i++) R.stroke(F(3 + i, 1.7 + jaw * (0.9 + i * 0.55)), F(3 + i, 0.9 + jaw * (0.8 + i * 0.55) - (i === 3 ? 1 : 0)), BONE, 0.95);
  f.next();
  R.ball(F(-0.4, -0.4), 3.6, 3.2, FUR, P.lean + P.head);
  f.tube([F(0.8, -0.7), F(4, -0.3), F(7.4, 0.2)], 2.3 * k, 1.1 * k, FUR);
  f.next();
  f.tube([F(2.2, -1.6), F(5, -1.2), F(7.2, -0.7)], 0.8 * k, 0.6 * k, PALE); // the bridge of the muzzle
  R.limb(F(7.4, -0.5), F(8.1, -0.2), 0.85, 0.7, INK);
  R.dot(F(7.8, -0.9), PALE, 1);
  for (let i = 0; i < 3; i++) R.groove(F(3 + i, -1.2), F(3.4 + i, 0.6), -0.24 - jaw * 0.1); // the snarl
  R.stroke(F(1.2, 1), F(7.4, 1.1), MAW, 0.3);
  for (let i = 0; i < 6; i++) R.stroke(F(2.4 + i * 0.9, 1.1), F(2.5 + i * 0.9, i === 4 ? 3.2 : 1.9), BONE, i === 4 ? 1 : 0.85);
  f.next();
  f.poly([F(1.2, -1.7), F(3.4, -0.9), F(1.8, -0.3)], INK, 0); // the eye, deep under a scowl
  R.dot(F(2, -0.9), EYE, 0.95);
  R.dot(F(2.7, -0.8), EYE, 0.6);
  R.limb(F(0.2, -2.4), F(3.6, -1.4), 0.8, 0.5, FUR);
  // near ear, torn, dark inside
  f.next();
  const e0 = F(-1.4, -2.6), e1 = R.at(e0, ear, 5);
  f.poly([F(0.4, -2.8), e1, F(-2.8, -1.6)], FUR, 0.66);
  f.poly([F(-0.4, -2.6), R.at(e0, ear, 3.8), F(-1.8, -2)], MAW, 0.5);
  f.pelt(F(-1, 0.6), F(-2.2, 2.4), 2 * k, 2 * k, PALE, { len: 2.4 * k, fall: 0.5, seed: 15, gap: 3, sway: -0.6 - P.sway * 0.4 }); // cheek ruff
  // the flail chain from its near wrist
  chain(f, R.at(J.handN, P.an2 + P.lean, -1), P.a, 6 + P.b * 40, P.b > 0.5 ? 1.5 - P.sway * 2 : 7);
  return f;
}

const draw = (P: Pose) => lycan(P).resolve({ rim: RIM, contour: 0.1 });

// ---------------------------------------------------------------- animations

const idle = (t: number): Pose => pose(BASE, { breath: 0.5 + wave(t) * 0.5, oy: wave(t) * 0.8, lean: 34 + wave(t) * 2, head: -30 + wave(t, 0.3) * 4, an1: 30 + wave(t, 0.1) * 4, a: 100 + wave(t, 0.2) * 10, mouth: 0.2 + wave(t, 0.4) * 0.15 });
/** Upright prowl on its toes. */
const prowl = (t: number): Pose => {
  const s = wave(t), c = wave(t, 0.25);
  return pose(BASE, { ln1: 58 + s * 22, ln2: 122 + Math.max(0, c) * 22, lf1: 58 - s * 22, lf2: 122 + Math.max(0, -c) * 22, oy: Math.abs(c) * -1.4, an1: 30 - s * 20, af1: 44 + s * 20, head: -30 - c * 3, a: 100 - s * 20, mouth: 0.3 });
};
/** On all fours: the gallop, front paws on the floor in turn. */
const run = (t: number): Pose => {
  const s = wave(t), c = wave(t, 0.25);
  return pose(BASE, {
    lean: 66 + c * 6, head: -60 - c * 6, oy: 4 - Math.abs(c) * 3, ox: 2,
    ln1: 40 + s * 40, ln2: 120 + s * 10, lf1: 44 + s * 36, lf2: 126 + s * 10,
    an1: -20 - s * 44, an2: 10 - s * 30, af1: -10 - s * 40, af2: 20 - s * 30, c: 1, a: 160, mouth: 0.6,
  });
};
/** Sinks down, ready to spring. */
const crouch = (t: number): Pose => pose(BASE, { lean: 50, head: -46, oy: 6 + wave(t) * 0.6, ln1: 24, ln2: 150, lf1: 30, lf2: 156, an1: 10, an2: 40, af1: 20, af2: 50, mouth: 0.6, a: 140 });
/** In the air, stretched out, claws forward. */
const leap = (t: number): Pose => pose(BASE, { air: 8, lean: 58, head: -50, ln1: 120, ln2: 150, lf1: 110, lf2: 140, an1: -60 + wave(t) * 6, an2: -50, af1: -50, af2: -40, mouth: 1, a: 190, oy: -2 });
/** Two rakes, high then low. */
const rake = keyed(BASE, [
  [0, {}],
  [0.15, { an1: -130, an2: -110, lean: 22, head: -20, mouth: 1, ln1: 50, lf1: 80 }],
  [0.3, { an1: 20, an2: 50, lean: 44, head: -40, ox: 4, mouth: 1, ln1: 70, lf1: 60 }],
  [0.5, { af1: -120, af2: -100, an1: 60, an2: 90, lean: 30, head: -30, mouth: 1 }],
  [0.68, { af1: 30, af2: 60, an1: 70, an2: 90, lean: 48, head: -44, ox: 6, mouth: 1, ln1: 74, lf1: 58 }],
  [1, {}],
]);
/** The chain whipped overhead and down in front. */
const lash = keyed(BASE, [
  [0, { b: 0 }],
  [0.3, { an1: -150, an2: -150, a: -140, b: 0.6, lean: 18, head: -20, ox: -2 }],
  [0.45, { an1: -110, an2: -100, a: -80, b: 1, lean: 24, head: -24 }],
  [0.62, { an1: 10, an2: 20, a: 6, b: 1, lean: 44, head: -40, ox: 4, mouth: 1 }],
  [0.8, { an1: 20, an2: 30, a: 30, b: 0.9, lean: 42, head: -38, ox: 4, mouth: 1 }],
  [1, { b: 0 }],
]);
/** Clinging to a wall for a heartbeat before it kicks off (it faces away from the wall). */
const wall = (t: number): Pose => pose(BASE, { air: 10, lean: -10, head: -6, ln1: 170, ln2: 120, lf1: 180, lf2: 130, an1: -40, an2: -20, af1: -60, af2: -40, mouth: 0.8 + wave(t) * 0.2, a: 130 });
const land = keyed(BASE, [
  [0, { lean: 54, head: -48, oy: 7, ln1: 22, ln2: 152, lf1: 28, lf2: 156, an1: 0, an2: 30 }],
  [1, {}],
]);

export function buildLycanSheet(): SheetBuilder {
  const C = LYCAN_CELL, b = new SheetBuilder(C.w, C.h, C.ax, C.ay);
  bake(b, 'idle', 8, idle, draw);
  bake(b, 'prowl', 8, prowl, draw);
  bake(b, 'run', 8, run, draw);
  bake(b, 'crouch', 2, crouch, draw);
  bake(b, 'leap', 2, leap, draw);
  bake(b, 'rake', 12, rake, draw, false);
  bake(b, 'lash', 12, lash, draw, false);
  bake(b, 'wall', 2, wall, draw);
  bake(b, 'land', 4, land, draw, false);
  return b;
}

/** 24x24: `link` (one loose chain link, for the shackle bits it sheds). */
export function buildLycanProps(): SheetBuilder {
  const b = new SheetBuilder(24, 24, 12, 12);
  const f = new FormCanvas(24, 24);
  f.ball(12, 12, 5, 3, IRON, 0.4, 0.7);
  f.dot(12, 12, INK, 0);
  b.add('link', f.resolve({ rim: RIM }));
  return b;
}
