// The Headsman: a towering executioner in a black hood. Bare scarred chest, a blood-stiff
// leather apron, a crescent axe, and a gibbet cage swinging on a chain from his other hand.
// Channels: `a` = the axe's angle (degrees on screen, 0 = forward), `b` = how far the cage
// swings off plumb, `c` = 1 once the cage has left his hand (the AI draws it in flight).
import { SheetBuilder } from '../pixel';
import { FormCanvas, made, ramp, strand } from '../form';
import { Rig, Build, Cell, Pose, STAND, V, DEG, keyed, bake, wave, pose } from '../puppet';
import { IRON, STEEL, WOOD, LEATHER, BLOOD, INK, RIM, rng } from './common';

export const HEADSMAN_CELL: Cell = { w: 150, h: 112, ax: 66, ay: 106 };
const BUILD: Build = { k: 1.3, torso: 13, hipR: 5.6, chestR: 8.2, neck: 1.6, headR: 4.6, arm: [8.6, 8.2, 3.3, 2.7], leg: [9, 9, 3.7, 2.9], foot: 4.6, shoulder: 2.2, hipW: 1.4 };

const HOOD = made('cloth', '#08040c', '#160e1c', '#281a32', '#3e2a4a', '#584066', '#7a5c88');
const SKIN = ramp('#241018', '#4a2226', '#783c34', '#a65c46', '#ce8662', '#eab48c', '#fcdcb8');
const APRON = made('hide', '#0e0604', '#24120a', '#402412', '#603c1e', '#84582e', '#aa7c48');
const EMBER = ramp('#601008', '#c03010', '#ff8040', '#ffd0a0');
const SCAR = ramp('#4a1e1a', '#8a4034', '#c87860', '#f0b49c');
const BONEY = made('bone', '#3a3030', '#7a6e60', '#b8aa88', '#e0d6bc');
const CLOTH = made('cloth', '#08070c', '#16141e', '#26232f', '#3a3644', '#524c5c');

const BASE: Pose = pose(STAND, { an1: 64, an2: 4, af1: 84, af2: 34, a: -78, b: 0, c: 0, ln1: 104, lf1: 76 });

/** The gibbet cage, hanging from (x, y) and swung `swing` degrees off plumb. Also used for the thrown cage. */
export function drawCage(f: FormCanvas, x: number, y: number, swing: number, k: number) {
  const u = (swing + 90) * DEG, dx = Math.cos(u), dy = Math.sin(u); // down the cage
  const at = (along: number, side: number): V => [x + (dx * along - dy * side) * k, y + (dy * along + dx * side) * k];
  f.next();
  f.limb(...at(0, 0), ...at(2, 0), 0.6 * k, 0.6 * k, IRON); // the hook
  f.next();
  // bars: a bulb that bellies out, with a ring top and bottom
  for (let i = -2; i <= 2; i++) {
    const s = i * 1.5, belly = i * 0.6;
    f.limb(...at(2.6, s * 0.5), ...at(6, s + belly), 0.45 * k, 0.45 * k, IRON);
    f.limb(...at(6, s + belly), ...at(10, s * 0.8), 0.45 * k, 0.45 * k, IRON);
  }
  f.limb(...at(2.6, -1.6), ...at(2.6, 1.6), 0.7 * k, 0.7 * k, IRON);
  f.limb(...at(6, -4.4), ...at(6, 4.4), 0.55 * k, 0.55 * k, IRON);
  f.limb(...at(10, -3.4), ...at(10, 3.4), 0.8 * k, 0.8 * k, IRON);
  // a skull rattling inside
  f.next();
  f.ball(...at(7.6, 0.6), 1.5 * k, 1.3 * k, ramp('#3a3030', '#7a6e60', '#b8aa88', '#e0d6bc'));
  f.dot(...at(7.4, 1.4), INK, 0);
}

export function headsman(P: Pose, cell: Cell = HEADSMAN_CELL): FormCanvas {
  const f = new FormCanvas(cell.w, cell.h);
  const R = new Rig(f, P, BUILD, cell), J = R.J, k = BUILD.k;
  const rnd = rng(7);
  const F = (x: number, y: number) => R.face(x, y), K = (x: number, y: number) => R.body(x, y);
  /** A bare arm, corded, in a laced leather bracer with iron studs. */
  const arm = (side: 'N' | 'F') => {
    R.arm(side, SKIN, SKIN);
    const [sh, el, h] = side === 'N' ? [J.shN, J.elN, J.handN] : [J.shF, J.elF, J.handF];
    R.groove(R.beside(sh, el, 0.3, 0.4), R.beside(sh, el, 0.85, 0.8), -0.14); // between biceps and triceps
    f.next();
    R.limb(R.beside(el, h, 0.36), R.beside(el, h, 0.88), 3.1, 2.7, LEATHER, 0.9);
    for (const t of [0.44, 0.62, 0.8]) R.groove(R.beside(el, h, t, -2.8), R.beside(el, h, t + 0.05, 2.8), -0.24);
    for (const t of [0.52, 0.72]) R.dot(R.beside(el, h, t, -0.6), IRON, 1);
  };
  const leg = (side: 'N' | 'F') => {
    R.leg(side, CLOTH, LEATHER);
    const [kn, ft] = side === 'N' ? [J.kneeN, J.footN] : [J.kneeF, J.footF];
    f.next();
    R.limb(R.beside(kn, ft, 0.34, -2.8), R.beside(kn, ft, 0.34, 3), 1, 1, LEATHER); // boot tops, and an iron toecap
    R.ball(R.at(ft, 14, 4.2), 1.7, 1.4, IRON);
  };
  R.dim(-0.2, () => {
    leg('F');
    arm('F');
    if (P.c < 0.5) {
      // three links of chain, then the cage
      const top = J.handF, hang = toward2(top, 90 + P.b, 2.5 * k);
      R.stroke(top, hang, IRON, 0.5, 1.5);
      drawCage(f, hang[0], hang[1], P.b, k * 0.8);
    }
  });
  // the body: a heavy bare trunk, the muscle drawn in by its shadows
  R.torso(SKIN);
  R.ball(K(3, -10.4), 4.4, 3, SKIN, P.lean + 12); // the near breast
  R.ball(K(2.2, -4), 5, 4.2, SKIN, P.lean); // the gut
  f.shade(K(-1, -8), K(6, -7.6), 1.6 * k, -0.22);
  f.shade(K(1, -5.4), K(1.4, -0.6), 1 * k, -0.12);
  f.shade(K(-5, -10), K(-4.4, -2), 2 * k, -0.16);
  R.groove(K(3.2, -12.6), K(3.4, -8.6), -0.2);
  // old scars sewn shut
  for (let s = 0; s < 3; s++) {
    const a0 = K(-3 + s * 2.8, -12 + rnd() * 2), a1 = K(-1 + s * 2.6, -6.4 + rnd() * 2);
    R.stroke(a0, a1, SCAR, 0.35);
    for (let i = 1; i < 4; i++) {
      const m = R.beside(a0, a1, i / 4);
      R.stroke([m[0] - 1.4, m[1]], [m[0] + 1.4, m[1]], SCAR, 0.8);
    }
  }
  // crossed harness straps with an iron ring where they meet
  f.next();
  R.limb(K(-5, -12.6), K(6.4, -3), 0.85, 0.85, LEATHER);
  R.limb(K(4.6, -13.4), K(-5, -2.4), 0.85, 0.85, LEATHER);
  R.ball(K(0.4, -8), 1.6, 1.6, IRON);
  R.dot(K(0.4, -8), LEATHER, 0.2);
  leg('N');
  // a butcher's apron over both legs, stained and cut to rags at the hem
  R.robe(APRON, 11.4, 6, BUILD.hipR * 0.9, 5, { rag: 2.4, x: 0.6, lining: CLOTH });
  for (let i = 0; i < 7; i++) {
    const s = K(-3 + rnd() * 8, 2 + rnd() * 8);
    if (!f.filled(...s)) continue;
    f.next();
    R.ball(s, 0.7 + rnd() * 1.4, 0.6 + rnd() * 0.9, BLOOD, 0, 0.4);
    R.stroke(s, [s[0], s[1] + (1 + rnd() * 3) * k], BLOOD, 0.45); // it has run
  }
  // belt, skull buckle and a ring of keys
  f.next();
  R.limb(K(-5.6, -1), K(6, -1.4), 1.4, 1.4, LEATHER);
  R.stroke(K(-5.6, -1.8), K(6, -2.2), LEATHER, 0.95);
  f.next();
  R.ball(K(3.8, -1.4), 1.8, 1.6, BONEY);
  R.dot(K(3.4, -1.6), INK, 0);
  R.dot(K(4.6, -1.6), INK, 0);
  f.next();
  const ring = K(-3.6, 0.2);
  for (let i = 0; i < 12; i++) R.dot(R.at(ring, i * 30, 1.8), IRON, 0.5 + (i % 4) * 0.14);
  for (const [a, l] of [[62, 3.6], [92, 4.4], [122, 3.8]] as V[]) {
    const b0 = R.at(ring, 90, 1.6), b1 = R.at(b0, a - P.sway * 20, l);
    R.stroke(b0, b1, IRON, 0.75);
    R.dot(R.at(b1, a - 90, 0.8), IRON, 0.95);
  }
  // the hood: a peaked cowl, its mantle in dagged points over the shoulders
  const mantle: V[][] = [];
  for (let i = 0; i <= 8; i++) {
    const u = i / 8, root = K(-3 + u * 6.4, -BUILD.torso - 1.2 - Math.sin(u * 3.1) * 0.9), len = 4.2 + (i % 2) * 2.4;
    const a = 146 - u * 84 + P.lean + P.sway * 10;
    mantle.push([root, R.at(root, a, len * 0.5), R.at(R.at(root, a, len * 0.5), 104 - u * 16 + P.sway * 24, len * 0.6)]);
  }
  f.next();
  f.cloth(mantle, HOOD, { folds: 4, lining: INK });
  f.next();
  R.ball(F(-0.2, -0.2), 4.9, 5, HOOD, P.lean + P.head);
  R.limb(F(1.4, 1.6), F(2.6, 4.2 + P.mouth * 0.5), 3.2, 1.9, HOOD); // the jaw pushing at the cloth
  f.tube(strand(F(-1.4, -3.4), -166 + P.lean + P.head, 5, 1.7 * k, -58 - P.sway * 30, 0), 3 * k, 0.4 * k, HOOD); // the peak, slumped back
  R.groove(F(-2.6, -3.4), F(1.6, 4), -0.18);
  R.groove(F(-1.2, -4), F(4.4, -2.4), 0.16);
  R.groove(F(2.2, 1.6), F(4.6, 1.4), -0.22);
  for (let i = 0; i < 4; i++) R.stroke(F(0 + i * 0.3, 0.8 + i), F(0.9 + i * 0.3, 0.6 + i), LEATHER, 0.95); // it has been sewn up
  f.next();
  // eye holes, cut on a slant, a low ember in each
  f.poly([F(1.4, -1.9), F(3.3, -0.9), F(3, 0.5), F(1.6, 0.1)], INK, 0);
  f.poly([F(4, -0.9), F(5, -1.4), F(4.9, 0), F(4.1, 0.3)], INK, 0);
  R.dot(F(2.5, -0.5), EMBER, 0.5 + P.mouth * 0.45);
  R.dot(F(4.5, -0.5), EMBER, 0.4 + P.mouth * 0.45);
  // the axe: haft, a great bearded blade notched by use, back spike
  f.next();
  const ux = Math.cos(P.a * DEG), uy = Math.sin(P.a * DEG);
  const along = (d: number, side = 0): V => [J.handN[0] + (ux * d - uy * side) * k, J.handN[1] + (uy * d + ux * side) * k];
  R.limb(along(-8), along(27), 1, 1, WOOD);
  for (let s = 0; s < 5; s++) R.limb(along(-4 + s * 1.9, -0.9), along(-3.4 + s * 1.9, 0.9), 0.55, 0.55, LEATHER); // the grip's wrapping
  R.limb(along(-8), along(-10), 1.4, 0.4, IRON);
  // the blade's light runs from the dark spine to the bright honed edge
  const o = J.handN, depth = (x: number, y: number) => ((x - o[0]) * -uy + (y - o[1]) * ux) / k;
  const edge: V[] = [along(11.6, 9.6), along(14.4, 11.6), along(18, 12.6), along(21.6, 12.7), along(25.4, 11.8), along(29, 9)];
  f.next();
  f.poly([along(17, 0.8), along(15.6, 4.4), ...edge, along(26, 4.6), along(25, 0.8)], STEEL, (x, y) => { const d = depth(x, y); return d < 7.4 ? 0.16 + d * 0.035 : 0.62 + (d - 7.4) * 0.06; });
  for (let i = 0; i + 1 < edge.length; i++) R.stroke(edge[i], edge[i + 1], STEEL, 1);
  R.dot(along(16.4, 12), INK, 0); // notches
  R.dot(along(23.8, 12.2), INK, 0);
  f.disc(...along(20.8, 3.6), 1.1 * k, INK, 0.1);
  for (const [d, s, l] of [[18, 11.6, 5], [20.4, 12, 7], [23, 11.6, 4]]) R.stroke(along(d, s), along(d - 0.6, s - l), BLOOD, 0.7, 1.4); // runs of it down the steel
  f.poly([along(18.6, -0.8), along(20.4, -6), along(23.6, -0.8)], STEEL, 0.5);
  R.stroke(along(20.4, -6), along(23.6, -1), STEEL, 0.95);
  f.next();
  R.limb(along(17.4, 0), along(24.8, 0), 1.45, 1.45, IRON);
  for (const d of [18.4, 23.8]) R.dot(along(d, 0), IRON, 1);
  // near arm over the haft, an iron-strapped shoulder guard
  arm('N');
  f.next();
  R.ball(J.shN, 3.6, 3.2, SKIN, P.lean);
  R.pauldron(R.at(J.shN, -100 + P.lean, 0.4), 3.5, LEATHER, IRON, 100 + P.lean, 2);
  return f;
}
const toward2 = (p: V, deg: number, len: number): V => [p[0] + Math.cos(deg * DEG) * len, p[1] + Math.sin(deg * DEG) * len];

const draw = (P: Pose) => headsman(P).resolve({ rim: RIM, contour: 0.12 });

// ---------------------------------------------------------------- animations

const idle = (t: number): Pose => pose(BASE, { breath: 0.5 + wave(t) * 0.5, oy: wave(t) * 0.5, b: wave(t, 0.2) * 9, head: wave(t, 0.3) * 2, a: -80 + wave(t, 0.1) * 2, an2: -40 + wave(t, 0.1) * 2 });
const walk = (t: number): Pose => {
  const s = wave(t), c = wave(t, 0.25);
  return pose(BASE, {
    ln1: 92 + s * 22, ln2: 100 + s * 14 + Math.max(0, c) * 22, lf1: 92 - s * 22, lf2: 100 - s * 14 + Math.max(0, -c) * 22,
    lean: 6, oy: Math.abs(c) * -1.4, af1: 92 + s * 10, b: -s * 16, a: -76 + s * 3, head: -c * 2,
  });
};
/** Up, a held breath at the top, and down into the floor. */
const chop = keyed(BASE, [
  [0, {}],
  [0.35, { an1: -112, an2: -100, af1: 110, af2: 96, a: -128, lean: -12, head: -10, ln1: 108, lf1: 72, mouth: 1, b: -10 }],
  [0.6, { an1: -118, an2: -106, af1: 114, af2: 100, a: -136, lean: -14, head: -12, ln1: 110, lf1: 70, mouth: 1, b: -14 }],
  [0.74, { an1: 34, an2: 30, af1: 70, af2: 80, a: 30, lean: 30, head: 14, ln1: 116, ln2: 98, lf1: 60, lf2: 102, ox: 5, mouth: 1, b: 26 }],
  [1, { an1: 36, an2: 32, af1: 74, af2: 84, a: 32, lean: 28, head: 12, ln1: 116, ln2: 98, lf1: 60, lf2: 102, ox: 5, b: 8 }],
]);
/** The blade bit deep: he hauls at it. */
const stuck = (t: number): Pose => pose(BASE, { an1: 36 - wave(t) * 6, an2: 32, af1: 74 - wave(t) * 6, af2: 84, a: 32, lean: 24 - wave(t) * 8, head: 8 + wave(t, 0.2) * 8, ln1: 112, ln2: 98, lf1: 64, lf2: 102 + wave(t) * 4, ox: 5 - wave(t) * 2.5, b: wave(t, 0.1) * 14, mouth: 0.5 + wave(t) * 0.5 });
const yank = keyed(BASE, [
  [0, { an1: 36, an2: 32, af1: 74, af2: 84, a: 32, lean: 20, ln1: 112, lf1: 64, ox: 4 }],
  [0.4, { an1: 100, an2: 20, af1: 104, af2: 30, a: -10, lean: -16, head: -8, ln1: 100, lf1: 84, ox: -3, mouth: 1, b: -20 }],
  [1, {}],
]);
/** The cage swung back low, then hurled forward on its chain. */
const hurl = keyed(BASE, [
  [0, {}],
  [0.4, { af1: 150, af2: 160, lean: -8, ox: -3, b: 40, ln1: 108, lf1: 72, head: -4 }],
  [0.62, { af1: -20, af2: -30, lean: 18, ox: 4, b: -40, ln1: 110, lf1: 66, mouth: 1, c: 1 }],
  [1, { af1: 0, af2: -6, lean: 14, ox: 4, ln1: 108, lf1: 68, c: 1 }],
]);
/** Hauling the chain back hand over hand. */
const reel = (t: number): Pose => pose(BASE, { c: 1, lean: -10 + wave(t) * 4, ox: -2, af1: 60 + wave(t) * 40, af2: 20 + wave(t) * 30, an1: 70, ln1: 96, lf1: 82, head: -4, mouth: 0.6 });
/** Shoulder down, charging. */
const barge = (t: number): Pose => {
  const s = wave(t), c = wave(t, 0.25);
  return pose(BASE, {
    ln1: 86 + s * 34, ln2: 104 + s * 18 + Math.max(0, c) * 30, lf1: 86 - s * 34, lf2: 104 - s * 18 + Math.max(0, -c) * 30,
    lean: 26, head: 10, oy: Math.abs(c) * -2, an1: 110, an2: 60, a: -150, af1: 40, af2: 60, b: 30, ox: 3, mouth: 1,
  });
};

export function buildHeadsmanSheet(): SheetBuilder {
  const C = HEADSMAN_CELL, b = new SheetBuilder(C.w, C.h, C.ax, C.ay);
  bake(b, 'idle', 8, idle, draw);
  bake(b, 'walk', 8, walk, draw);
  bake(b, 'chop', 12, chop, draw, false);
  bake(b, 'stuck', 6, stuck, draw);
  bake(b, 'yank', 6, yank, draw, false);
  bake(b, 'hurl', 10, hurl, draw, false);
  bake(b, 'reel', 6, reel, draw);
  bake(b, 'barge', 6, barge, draw);
  return b;
}

/** 40x40, centered: `cage` (4 frames of the thrown cage tumbling). */
export function buildHeadsmanProps(): SheetBuilder {
  const b = new SheetBuilder(40, 40, 20, 20);
  b.add('cage', ...[-30, -10, 10, 30].map((sw) => {
    const f = new FormCanvas(40, 40);
    drawCage(f, 20, 6, sw, 2);
    return f.resolve({ rim: RIM });
  }));
  return b;
}
