// The Antlered Ghoul: something that starved in the castle's game larder and kept going. Grey-white
// skin over every rib, arms far too long with hooked black claws, and for a face the skull of a
// stag, antlers and all: black eye pits with a pinprick of light in each, and a jaw that unhinges.
// Channels: `mouth` = the jaw (0 shut .. 1 unhinged), `a` = how far the claws are hooked (0 open .. 1 curled).
import { SheetBuilder } from '../pixel';
import { FormCanvas, made, ramp, strand } from '../form';
import { Rig, Build, Cell, Pose, STAND, V, keyed, bake, wave, pose } from '../puppet';
import { BONE, INK, RIM } from './common';

export const GHOUL_CELL: Cell = { w: 210, h: 156, ax: 94, ay: 148 };
const BUILD: Build = { k: 1.8, torso: 12, hipR: 3.2, chestR: 4.8, neck: 2.4, headR: 3, arm: [11, 11, 2, 1.4], leg: [9, 10, 2.4, 1.6], foot: 3.6, shoulder: 1.6, hipW: 1 };

const SKIN = made('hide', '#0c0a12', '#1e1a28', '#383240', '#585058', '#807670', '#aca08c', '#d8ccac');
const CLAW = ramp('#040306', '#120e16', '#2a222c', '#5a4e58');
const HAIR = made('fur', '#060408', '#110d16', '#201a28', '#362c3e', '#524658');
const MOSS = ramp('#141c10', '#2c3a1c', '#4c5e2c', '#768648');
const EYE = ramp('#7a1010', '#ff6040', '#fff0d0');

const BASE: Pose = pose(STAND, { lean: 38, head: -30, an1: 40, an2: 30, af1: 50, af2: 40, ln1: 70, ln2: 120, lf1: 60, lf2: 115, mouth: 0, a: 0.6 });

export function ghoul(P: Pose, cell: Cell = GHOUL_CELL): FormCanvas {
  const f = new FormCanvas(cell.w, cell.h);
  const R = new Rig(f, P, BUILD, cell), J = R.J;
  const k = BUILD.k, F = (x: number, y: number) => R.face(x * 1.15, y * 1.15), K = (x: number, y: number) => R.body(x, y);
  /** A long-fingered claw: four thin fingers, knuckled, black to the second joint and hooked. */
  const claw = (hand: V, dirDeg: number) => {
    f.next();
    R.ball(hand, 1.5, 1.2, SKIN, dirDeg);
    for (let i = 0; i < 4; i++) {
      const a = dirDeg - 34 + i * 21, long = 3 + (i === 1 || i === 2 ? 0.7 : 0);
      const m = R.at(hand, a, long), n = R.at(m, a + 30 * P.a + 12, 2), t = R.at(n, a + 62 * P.a + 24, 2.6);
      R.limb(hand, m, 0.62, 0.5, SKIN);
      R.limb(m, n, 0.52, 0.42, CLAW);
      f.tube([n, R.beside(n, t, 0.6, -0.4), t], 0.46 * k, 0.12 * k, CLAW);
      R.dot(m, SKIN, 0.95);
      R.stroke(n, R.beside(n, t, 0.5, -0.4), CLAW, 1);
    }
  };
  /** An arm that is all sinew: two cords over a bone, a knot at the elbow, hair hanging off it. */
  const arm = (side: 'N' | 'F') => {
    const [sh, el, h, fore] = side === 'N' ? [J.shN, J.elN, J.handN, P.an2 + P.lean] : [J.shF, J.elF, J.handF, P.af2 + P.lean];
    f.shade(sh, el, 4 * k, -0.22);
    f.shade(el, h, 3.4 * k, -0.22);
    f.next();
    R.muscle(sh, el, 2.2, 1.9, 1, SKIN, 0.3);
    R.muscle(el, h, 1.2, 1.7, 0.8, SKIN, 0.24, 0.3);
    R.limb(el, R.at(el, fore + 150, 1.6), 1.1, 0.3, SKIN); // the elbow's point
    for (const s of [-0.4, 0.7]) {
      R.groove(R.beside(sh, el, 0.18, s), R.beside(sh, el, 0.9, s * 0.4), s < 0 ? 0.16 : -0.24);
      R.groove(R.beside(el, h, 0.12, s), R.beside(el, h, 0.92, s * 0.4), s < 0 ? 0.16 : -0.24);
    }
    for (let i = 0; i < 5; i++) { // a fringe of dead hair under the forearm
      const q = R.beside(el, h, 0.08 + i * 0.13, 0.9);
      R.stroke(q, R.at(q, 96 + P.sway * 30 + (i % 3) * 8, 1.8 + (i % 2) * 1.2), HAIR, 0.5 + (i % 2) * 0.2);
    }
    claw(h, fore);
  };
  /** A deer's hind leg, starved: a wasted thigh, a high hock, a split hoof. */
  const leg = (side: 'N' | 'F') => {
    const [hp, kn, ft, shin] = side === 'N' ? [J.hipN, J.kneeN, J.footN, P.ln2] : [J.hipF, J.kneeF, J.footF, P.lf2];
    const up = P.air > 2, hoof: V = up ? R.at(ft, shin - 40, 3.4) : [ft[0] + 2.2 * k, cell.ay - 1.4 * k];
    f.shade(hp, kn, 4.4 * k, -0.2);
    f.next();
    R.muscle(kn, ft, 1.5, 1.7, 0.9, SKIN, 0.24, 0.4);
    R.limb(ft, R.at(ft, shin + 30, 1.2), 1, 0.4, SKIN);
    R.limb(ft, hoof, 1, 0.9, SKIN);
    f.pelt(hp, R.beside(hp, kn, 0.9), 3 * k, 1.7 * k, HAIR, { len: 2.4 * k, fall: 0.4, seed: side === 'N' ? 2 : 3, gap: 3, sway: -0.3 - P.sway * 0.3 });
    f.next();
    const d = up ? shin - 30 : 0;
    for (const s of [0, 1]) R.limb(R.at(hoof, d + 90, 0.2), R.at(R.at(hoof, d, 2.4 - s * 1.4), d + 90, 0.6), 1, 0.5, CLAW);
    R.dot(R.at(hoof, d, 1.4), CLAW, 1);
  };
  R.dim(-0.22, () => {
    leg('F');
    arm('F');
  });
  leg('N');
  // the trunk: a cage of ribs with the skin sucked in between, a belly gone to nothing
  f.next();
  R.ball(J.pelvis, 3.4, 2.4, SKIN, P.lean + 20);
  R.limb(K(-0.6, -1), K(-0.4, -6), 1.9, 2.6, SKIN);
  R.ball(K(0.4, -BUILD.torso + 2.6), 5 + P.breath * 0.4, 5.4, SKIN, P.lean - 14);
  R.limb(J.chest, J.neck, 1.9, 1.4, SKIN);
  for (let i = 0; i < 6; i++) {
    const y = -BUILD.torso - 0.4 + i * 1.6, w = 5 - Math.abs(i - 2.4) * 0.6;
    const pts: V[] = [K(-w + 0.8, y - 0.6), K(-1, y + 0.8), K(w - 1.4, y + 1.6), K(w - 0.2, y + 0.8)];
    for (let j = 0; j < 3; j++) {
      R.groove(pts[j], pts[j + 1], 0.2);
      R.groove([pts[j][0], pts[j][1] + 1.2 * k * 0.6], [pts[j + 1][0], pts[j + 1][1] + 1.2 * k * 0.6], -0.36);
    }
  }
  f.shade(K(0.4, -3.4), K(2.6, -2.6), 1.6 * k, -0.3); // the hollow under them
  R.groove(K(-3, -0.4), K(1.6, 0.8), 0.24); // hip bone
  for (let i = 0; i < 7; i++) { // the spine
    const q = K(-1.8 - Math.sin(i * 0.46) * 2.8, -0.6 - i * 1.9);
    f.next();
    R.limb(q, R.at(q, 200 + P.lean, 1.5), 0.85, 0.25, i % 2 ? SKIN : BONE);
  }
  // a ruff of black hair over the shoulders and up the neck
  f.pelt(K(-3, -8), J.neck, 3 * k, 2.6 * k, HAIR, { len: (4.6 + P.mouth) * k, fall: 0.5 - P.mouth * 0.2, seed: 8, gap: 3, sway: -0.8 - P.sway * 0.6 });
  // antlers: two branching racks swept back from the brow, hung with moss
  const rack = (root: V, lift: number) => {
    const beam = strand(root, -156 + lift + P.lean * 0.4, 8, 2 * k, 62, 0);
    f.next();
    f.tube(beam, 1 * k, 0.3 * k, BONE);
    for (let i = 1; i < 8; i++) {
      if (i % 2 === 0 && i < 7) continue;
      const tine = strand(beam[i], -78 + i * 5 + lift + P.lean * 0.4, 3, (1.7 - i * 0.12) * k, 26, 0);
      f.tube(tine, 0.62 * k, 0.15 * k, BONE);
    }
    for (const i of [3, 6]) f.tube(strand(beam[i], 92 + P.sway * 40, 3, 1.4 * k, 0, 18, P.sway * 0.2 + i), 0.45 * k, 0.2 * k, MOSS);
  };
  R.dim(-0.22, () => rack(F(0.2, -2.2), 20));
  // the head: a stag's skull, long in the nose, teeth no stag ever had
  const jaw = Math.max(0, P.mouth);
  f.next();
  if (jaw > 0.1) f.poly([F(0.4, 1), F(6.4, 1.8), F(5.4 - jaw * 1.6, 2.8 + jaw * 4.4), F(0.6, 2.8)], INK, 0);
  f.next();
  f.tube([F(-0.4, 1.8), F(2.4 - jaw * 0.6, 3 + jaw * 2.4), F(5.4 - jaw * 1.6, 2.9 + jaw * 4.4)], 1.1 * k, 0.6 * k, BONE);
  for (let i = 0; i < 4; i++) {
    const q = F(2 + i * 0.9 - jaw * (0.4 + i * 0.3), 2.5 + jaw * (2 + i * 0.75));
    R.stroke(q, [q[0] + 0.3 * k, q[1] - (1 + (i % 2) * 0.7) * k], BONE, 0.95);
  }
  f.next();
  R.ball(F(-0.2, -0.4), 2.9, 2.6, BONE, P.lean + P.head);
  f.tube([F(0.6, -0.2), F(3.4, 0.7), F(6.6, 1.7)], 2.1 * k, 1 * k, BONE);
  R.groove(F(1.4, -1.6), F(6.4, 0.7), 0.18);
  R.groove(F(1.6, 1), F(6, 2.2), -0.24);
  R.stroke(F(5, 1), F(6.6, 1.6), INK, 0.1, 1.6); // the long nostril
  R.stroke(F(-1.6, -2), F(-0.4, 0.6), INK, 0.5); // a crack
  for (let i = 0; i < 6; i++) R.stroke(F(1.8 + i * 0.85, 1.7 + i * 0.16), F(1.9 + i * 0.85, 2.7 + i * 0.16 + (i % 3 === 1 ? 0.9 : 0)), BONE, 1);
  f.next();
  f.poly([F(0.2, -1.2), F(2.2, -0.7), F(2, 0.7), F(0.6, 0.6)], INK, 0); // the eye pit, a coal in it
  R.dot(F(1.3, -0.1), EYE, 1);
  R.dot(F(1.8, 0), EYE, 0.6);
  R.dot(F(0.8, -0.2), EYE, 0.1);
  R.limb(F(0, -1.6), F(2.6, -0.9), 0.6, 0.4, BONE);
  rack(F(-1, -2.2), 0);
  arm('N');
  return f;
}

const draw = (P: Pose) => ghoul(P).resolve({ rim: RIM, contour: 0.12 });

// ---------------------------------------------------------------- animations

/** Hunched, breathing, the head twitching in little jerks. */
const idle = (t: number): Pose => {
  const jerk = Math.round(wave(t * 3) * 2) * 3;
  return pose(BASE, { breath: 0.5 + wave(t) * 0.5, oy: wave(t) * 0.6, head: -30 + jerk, an2: 30 + wave(t, 0.2) * 6, af2: 40 - wave(t, 0.3) * 6, a: 0.6 + wave(t) * 0.2 });
};
/** Low on all fours, scuttling: long arms reach and pull like a second pair of legs. */
const skitter = (t: number): Pose => {
  const s = wave(t), c = wave(t, 0.25);
  return pose(BASE, { lean: 66, head: -60, oy: Math.abs(c) * -1.6, an1: 22 + s * 26, an2: 30 + Math.max(0, c) * 20, af1: 22 - s * 26, af2: 30 + Math.max(0, -c) * 20, ln1: 60 - s * 20, ln2: 120, lf1: 60 + s * 20, lf2: 120, a: 0.9 });
};
/** Coiled to spring: everything folded tight. */
const crouch = (t: number): Pose => pose(BASE, { lean: 58, head: -50, oy: wave(t) * -0.6, an1: 20, an2: -40, af1: 30, af2: -30, ln1: 40, ln2: 140, lf1: 30, lf2: 140, a: 1 });
/** In the air, stretched out, claws first. */
const leap = (t: number): Pose => pose(BASE, { lean: 30, head: -24, air: 10, an1: -30 + wave(t) * 6, an2: -20, af1: -20, af2: -10, ln1: 140, ln2: 110, lf1: 130, lf2: 100, a: 0.2, mouth: 0.6 });
/** Three slashes, stepping in with each. */
const rake = keyed(BASE, [
  [0, {}],
  [0.12, { an1: -90, an2: -70, lean: 22, a: 0.2 }],
  [0.26, { an1: 60, an2: 70, lean: 44, ox: 4, a: 1 }],
  [0.4, { af1: -80, af2: -60, an1: 50, lean: 30, ox: 5, a: 0.2 }],
  [0.54, { af1: 70, af2: 80, an1: 40, lean: 48, ox: 9, a: 1 }],
  [0.68, { an1: -100, an2: -80, af1: 60, lean: 26, ox: 10, a: 0.2, mouth: 0.4 }],
  [0.82, { an1: 70, an2: 80, af1: 60, lean: 52, ox: 14, a: 1, mouth: 0.8 }],
  [1, {}],
]);
/** It rears up to its full height, arms flung wide, and the jaw drops open. */
const scream = (t: number): Pose => pose(BASE, { lean: -4 + wave(t * 3) * 1.5, head: -40 + wave(t * 4) * 3, an1: -60 + wave(t * 2) * 6, an2: -80, af1: -40, af2: -60, ln1: 96, ln2: 92, lf1: 82, lf2: 94, mouth: 1, a: 0, oy: wave(t * 4) * 0.6 });
/** Landing: it takes the drop all the way down, then rises. */
const land = keyed(BASE, [
  [0, { lean: 62, head: -54, ln1: 36, ln2: 144, lf1: 28, lf2: 144, an1: 10, an2: -40, af1: 20, af2: -30, a: 1 }],
  [1, {}],
]);

export function buildGhoulSheet(): SheetBuilder {
  const C = GHOUL_CELL, b = new SheetBuilder(C.w, C.h, C.ax, C.ay);
  bake(b, 'idle', 8, idle, draw);
  bake(b, 'skitter', 8, skitter, draw);
  bake(b, 'crouch', 4, crouch, draw);
  bake(b, 'leap', 4, leap, draw);
  bake(b, 'rake', 16, rake, draw, false);
  bake(b, 'scream', 6, scream, draw);
  bake(b, 'land', 5, land, draw, false);
  return b;
}

/** 32x32: `ring` (3 frames, a shock ring for the scream). */
export function buildGhoulProps(): SheetBuilder {
  const b = new SheetBuilder(32, 32, 16, 16);
  b.add('ring', ...[6, 10, 14].map((r) => {
    const f = new FormCanvas(32, 32);
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2, a2 = ((i + 0.6) / 24) * Math.PI * 2;
      f.stroke(16 + Math.cos(a) * r, 16 + Math.sin(a) * r, 16 + Math.cos(a2) * r, 16 + Math.sin(a2) * r, SKIN, 0.95, 1);
    }
    return f.resolve({ outline: false });
  }));
  return b;
}
