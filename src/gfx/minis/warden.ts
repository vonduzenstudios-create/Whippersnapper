// The Plague Warden: the castle's last physician. A long beaked mask with round green lenses, a
// wide hat, a tarred oilcloth coat to the floor, a bandolier of green vials. He leans on a
// censer-cane that never stops smoking, and carries a bone saw.
// Channels: `a` = the saw's angle, `b` = how far the censer swings on its chain (degrees),
// `c` = 1 when a vial is in his throwing hand.
import { SheetBuilder } from '../pixel';
import { FormCanvas, made, ramp, strand } from '../form';
import { Rig, Build, Cell, Pose, STAND, V, DEG, keyed, bake, wave, pose } from '../puppet';
import { IRON, STEEL, WOOD, LEATHER, GOLD, BONE, INK, RIM, toward } from './common';

export const WARDEN_CELL: Cell = { w: 150, h: 104, ax: 66, ay: 98 };
const BUILD: Build = { k: 1.3, torso: 12, hipR: 4, chestR: 5.4, neck: 1.8, headR: 3.4, arm: [8, 7.6, 2.2, 1.8], leg: [9.4, 9.2, 2.6, 2], foot: 4, shoulder: 1.6, hipW: 1.1 };

const COAT = made('cloth', '#05080a', '#0e1816', '#1a2a26', '#2a403a', '#425c52', '#668274');
const MASK = ramp('#1a1208', '#3a2814', '#5e4224', '#86603a', '#ac8456', '#d0ae80');
const GLOVE = made('hide', '#160a08', '#341a12', '#5a301e', '#86502e', '#b47c48');
const TROUS = made('cloth', '#0a0a10', '#1a1a24', '#2e2e3a', '#464652');
const HAT = made('hide', '#07060a', '#141218', '#25222a', '#3c3840', '#5a545a');
const MUD = made('cloth', '#0c0a08', '#1e1a12', '#342c1e', '#4c402c');
const GORE = ramp('#3e060a', '#7a1010', '#b02820');
const GLASS = ramp('#0a2a10', '#1a6a20', '#50c040', '#b0ff80', '#f0ffd0');
const SMOKE = ramp('#1a2410', '#34481e', '#587030', '#88a050');

const BASE: Pose = pose(STAND, { lean: 10, head: 4, an1: 60, an2: 10, af1: 40, af2: 70, a: -30, b: 0, c: 0, ln1: 100, lf1: 80 });

/** A stoppered vial of green poison (also the thrown one). */
export function drawVial(f: FormCanvas, x: number, y: number, rot: number, k: number) {
  const u = rot * DEG, at = (d: number): V => [x + Math.cos(u) * d * k, y + Math.sin(u) * d * k];
  f.next();
  f.ball(...at(0), 1.9 * k, 1.9 * k, GLASS);
  f.limb(...at(1.6), ...at(3), 0.8 * k, 0.7 * k, GLASS);
  f.limb(...at(3), ...at(3.8), 0.9 * k, 0.9 * k, WOOD);
  f.dot(x - 0.6 * k, y - 0.6 * k, GLASS, 1);
}

export function warden(P: Pose, cell: Cell = WARDEN_CELL): FormCanvas {
  const f = new FormCanvas(cell.w, cell.h);
  const R = new Rig(f, P, BUILD, cell), J = R.J, k = BUILD.k;
  const F = (x: number, y: number) => R.face(x, y), K = (x: number, y: number) => R.body(x, y);
  /** A long glove to the elbow, buckled twice, over a coat sleeve. */
  const arm = (side: 'N' | 'F') => {
    R.arm(side, COAT, GLOVE);
    const [el, h] = side === 'N' ? [J.elN, J.handN] : [J.elF, J.handF];
    f.next();
    R.limb(R.beside(el, h, 0.3), R.beside(el, h, 0.9), 2.5, 1.8, GLOVE);
    for (const t of [0.44, 0.68]) {
      R.stroke(R.beside(el, h, t, -2.2), R.beside(el, h, t, 2.2), LEATHER, 0.3, 1.4);
      R.dot(R.beside(el, h, t, -0.4), GOLD, 1);
    }
    R.limb(R.beside(el, h, 0.26, -2.4), R.beside(el, h, 0.26, 2.4), 0.7, 0.7, GLOVE);
  };
  R.dim(-0.18, () => {
    R.leg('F', TROUS, LEATHER);
    arm('F');
  });
  const caneTop = toward(J.handF, -90, 3 * k), caneFoot: V = [J.handF[0] + 3 * k, cell.ay - 1];
  f.next();
  R.limb(caneTop, caneFoot, 0.75, 0.6, WOOD);
  for (const t of [0.3, 0.62, 0.97]) R.limb(R.beside(caneTop, caneFoot, t, -0.7), R.beside(caneTop, caneFoot, t, 0.7), 0.5, 0.5, GOLD);
  // the censer swinging under the cane's crook, a serpent's head of brass; green coals behind its holes
  const crook = toward(caneTop, 0, 2.8 * k);
  f.next();
  f.tube([caneTop, toward(caneTop, -70, 1.6 * k), toward(crook, -100, 1.4 * k), crook], 0.75 * k, 0.6 * k, GOLD);
  const cen = toward(crook, 90 + P.b, 3.8 * k);
  R.stroke(crook, cen, IRON, 0.7, 1);
  f.next();
  R.ball(cen, 2.3, 2, GOLD, P.b);
  R.limb(R.at(cen, -90 + P.b, 1.8), R.at(cen, -90 + P.b, 2.8), 1.2, 0.4, GOLD);
  R.limb(R.at(cen, 180 + P.b, 2.1), R.at(cen, P.b, 2.1), 0.45, 0.45, GOLD);
  for (let i = -1; i <= 1; i++) R.dot(R.at(R.at(cen, P.b, i * 1.2), 90 + P.b, 0.9), GLASS, 0.75 + (i ? 0 : 0.25));
  // fumes coming off it, thinning as they climb
  f.next();
  const fume = strand(R.at(cen, -90, 2.6), -96 - P.sway * 30, 6, 1.7 * k, -26, 30, P.b / 40 + P.breath * 0.3);
  for (let i = 0; i < 6; i += 1) R.dot(R.beside(fume[i], fume[i + 1], 0.5, (i % 2 ? 0.6 : -0.6)), SMOKE, 0.9 - i * 0.12);
  // the long coat: legs only show at the slit
  R.leg('N', TROUS, LEATHER);
  R.torso(COAT);
  R.robe(COAT, 16, 7, BUILD.hipR, 5, { rag: 1.4, lining: SMOKE, trim: MUD, trimAt: 0.88 });
  R.stroke(K(1.6, 0), K(2.4 - P.sway * 2, 14), COAT, 0.05);
  for (let i = 0; i < 4; i++) R.dot(K(2.6 - P.sway * i * 0.4, 1 + i * 2.6), GOLD, 0.8);
  // a cape in two layers over the shoulders
  for (const [len, w] of [[8.4, 6.4], [5.2, 5.4]] as V[]) {
    f.next();
    const st: V[][] = [];
    for (let i = 0; i <= 5; i++) {
      const u = (i / 5) * 2 - 1, root = K(u * 2.8 + 0.4, -BUILD.torso - 0.8 + Math.abs(u) * 0.8);
      st.push([root, K(u * w * 0.86, -BUILD.torso + len * 0.45), K(u * w - P.sway * 1.6, -BUILD.torso + len - Math.abs(u) * 0.8)]);
    }
    f.cloth(st, COAT, { folds: 3.4, trim: LEATHER, trimAt: 0.9 });
  }
  // belt, pouch, and a bandolier of glowing vials
  f.next();
  R.limb(K(-4, -0.8), K(4.4, -1.1), 1, 1, LEATHER);
  R.ball(K(3, -1), 1.1, 1.1, GOLD);
  f.plate([K(-3.8, 0), K(-0.8, 0), K(-0.8, 3.2), K(-3.6, 3.2)], LEATHER, 1);
  R.dot(K(-2.2, 1.4), GOLD, 1);
  f.next();
  R.limb(K(-3.4, -BUILD.torso + 1), K(4.4, -2), 0.95, 0.95, LEATHER);
  for (let i = 0; i < 4; i++) {
    const p = K(-1.9 + i * 1.75, -BUILD.torso + 2.6 + i * 2.3);
    f.next();
    R.limb(R.at(p, -80 + P.lean, 1.3), R.at(p, 100 + P.lean, 1), 0.85, 0.95, GLASS);
    R.dot(R.at(p, -80 + P.lean, 2), WOOD, 0.9);
    R.dot(R.at(p, -30, 0.5), GLASS, 1);
  }
  // the head: a cowl, the beaked mask, round lenses, and the hat
  f.next();
  R.ball(F(-0.4, 0.2), 3.9, 4.2, COAT, P.lean + P.head);
  R.limb(F(-1, 3), K(0, -BUILD.torso), 3, 3.4, COAT);
  f.next();
  R.ball(F(1.6, 0.2), 2.8, 3.1, MASK, P.lean + P.head);
  // the beak: long, hooked, in stitched halves, brass at the tip, two breathing slits
  f.next();
  f.tube([F(2.6, 0.9), F(5, 1.4), F(7.6, 3), F(9.6, 5.4)], 2.1 * k, 0.4 * k, MASK);
  f.tube([F(8, 3.4), F(9.4, 5), F(9.8, 6)], 0.9 * k, 0.35 * k, GOLD);
  R.groove(F(3, 0), F(7.6, 2), 0.2);
  R.stroke(F(3, 1.9), F(8.4, 4.4), INK, 0.4);
  for (let i = 0; i < 5; i++) R.stroke(F(3.6 + i * 1, 1.6 + i * 0.4), F(3.4 + i * 1, 2.7 + i * 0.4), LEATHER, 0.2);
  R.dot(F(6.2, 1.8), INK, 0);
  R.dot(F(7, 2.3), INK, 0);
  R.stroke(F(-2, 0.4), F(1.4, 0.2), LEATHER, 0.35, 1.4); // the strap round the back
  // lenses ringed in brass
  for (const [x, y, r] of [[2.4, -0.7, 1.5], [4.3, -0.4, 1]] as [number, number, number][]) {
    f.next();
    R.ball(F(x, y), r, r, GOLD);
    f.next();
    f.disc(...F(x, y), r * 0.62 * k, GLASS, 0.55 + P.mouth * 0.3);
    R.dot(F(x - 0.4, y - 0.4), GLASS, 1);
  }
  // the hat: a wide brim, bent, and a flat crown with a buckled band
  f.next();
  f.tube([F(-6.6, -1.6 + P.sway * 0.4), F(-3.4, -3), F(1, -3.2), F(4.6, -2.6), F(7.4, -1.6)], 0.8 * k, 0.65 * k, HAT);
  f.next();
  f.plate([F(-2.8, -3), F(-2.4, -7.6), F(0.4, -8.4), F(3, -7.4), F(3.8, -2.9)], HAT, 1.2);
  R.stroke(F(-2.4, -7.6), F(3, -7.4), HAT, 1);
  f.next();
  R.limb(F(-3, -3.6), F(3.8, -3.4), 0.65, 0.65, LEATHER);
  R.ball(F(1.6, -3.6), 0.9, 0.9, GOLD);
  R.dot(F(1.6, -3.6), HAT, 0.1);
  // the bone saw: a long toothed blade under an iron spine
  f.next();
  const ux = Math.cos(P.a * DEG), uy = Math.sin(P.a * DEG);
  const along = (d: number, side = 0): V => [J.handN[0] + (ux * d - uy * side) * k, J.handN[1] + (uy * d + ux * side) * k];
  R.limb(along(-3), along(1.4), 1, 0.85, WOOD);
  R.limb(along(1.4, -1.6), along(1.4, 2.4), 0.6, 0.6, GOLD);
  f.poly([along(1.6, -1.6), along(15, -1), along(15.6, 1.8), along(1.6, 2.6)], STEEL, (x, y) => 0.42 + (((x - J.handN[0]) * -uy + (y - J.handN[1]) * ux) / k) * 0.12);
  for (let i = 0; i < 9; i++) f.poly([along(2.2 + i * 1.48, 2.3), along(3 + i * 1.48, 3.9), along(3.6 + i * 1.48, 2.2)], STEEL, i % 2 ? 0.95 : 0.75);
  f.next();
  R.limb(along(1.4, -1.7), along(15.2, -1.2), 0.6, 0.55, IRON);
  for (const [d, l] of [[6, 1.6], [9.4, 2.4], [12.6, 1.8]]) R.stroke(along(d, 2.6), along(d - 0.4, 2.6 - l), GORE, 0.6, 1.4);
  if (P.c > 0.5) drawVial(f, ...along(-0.4, -2.4), P.a - 90, k * 0.8);
  arm('N');
  return f;
}

const draw = (P: Pose) => warden(P).resolve({ rim: RIM, contour: 0.12 });

// ---------------------------------------------------------------- animations

const idle = (t: number): Pose => pose(BASE, { breath: 0.5 + wave(t) * 0.5, oy: wave(t) * 0.4, b: wave(t) * 14, head: 4 + wave(t, 0.3) * 3, a: -30 + wave(t, 0.2) * 3 });
/** A limp: the cane takes his weight every other step. */
const walk = (t: number): Pose => {
  const s = wave(t), c = wave(t, 0.25);
  return pose(BASE, { ln1: 94 + s * 18, ln2: 100 + Math.max(0, c) * 18, lf1: 94 - s * 18, lf2: 100 + Math.max(0, -c) * 18, lean: 12 + Math.max(0, s) * 6, oy: Math.abs(c) * -1 + Math.max(0, -s) * 1.2, b: -s * 22, head: 4 - c * 2 });
};
/** A vial from the bandolier, lobbed overhand. */
const lob = keyed(BASE, [
  [0, {}],
  [0.25, { an1: -60, an2: -150, a: -170, c: 1, lean: 2, head: -6 }],
  [0.5, { an1: -140, an2: -160, a: -200, c: 1, lean: -6, head: -10, ln1: 108, lf1: 72 }],
  [0.68, { an1: -20, an2: 0, a: 20, c: 0, lean: 16, head: 4, ox: 2, ln1: 104, lf1: 76 }],
  [1, {}],
]);
/** Three quick cuts with the bone saw, stepping in. */
const saw = keyed(BASE, [
  [0, {}],
  [0.15, { an1: -90, an2: -60, a: -60, lean: 4 }],
  [0.3, { an1: 30, an2: 30, a: 40, lean: 20, ox: 3 }],
  [0.45, { an1: -60, an2: -30, a: -40, lean: 14, ox: 4 }],
  [0.6, { an1: 40, an2: 40, a: 30, lean: 24, ox: 6 }],
  [0.75, { an1: -20, an2: 20, a: -10, lean: 22, ox: 7 }],
  [0.88, { an1: 10, an2: -6, a: -8, lean: 26, ox: 9, ln1: 112, lf1: 70 }],
  [1, {}],
]);
/** He raises the censer-cane and swings it hard: the choking cloud pours out. */
const vent = (t: number): Pose => pose(BASE, { af1: -90, af2: -110, b: wave(t) * 60, lean: -6, head: -10, oy: wave(t) * 0.5, an1: 80, an2: 30 });

export function buildWardenSheet(): SheetBuilder {
  const C = WARDEN_CELL, b = new SheetBuilder(C.w, C.h, C.ax, C.ay);
  bake(b, 'idle', 8, idle, draw);
  bake(b, 'walk', 8, walk, draw);
  bake(b, 'lob', 10, lob, draw, false);
  bake(b, 'saw', 14, saw, draw, false);
  bake(b, 'vent', 6, vent, draw);
  return b;
}

/** 24x24: `vial` (4 frames tumbling), `puddle` (3 frames of a bubbling green pool, 32 wide drawn in the middle). */
export function buildWardenProps(): SheetBuilder {
  const b = new SheetBuilder(32, 24, 16, 12);
  b.add('vial', ...[0, 90, 180, 270].map((r) => {
    const f = new FormCanvas(32, 24);
    drawVial(f, 16, 12, r, 1.6);
    return f.resolve({ rim: RIM });
  }));
  b.add('puddle', ...[0, 1, 2].map((i) => {
    const f = new FormCanvas(32, 24);
    f.ball(16, 20, 14, 3, GLASS, 0, 0.3);
    f.ball(16, 20, 10, 2, SMOKE, 0, 0.3);
    for (let j = 0; j < 3; j++) f.ball(8 + j * 8 + ((i + j) % 2) * 2, 18 - ((i + j) % 3), 1.4, 1.4, GLASS);
    return f.resolve({ rim: RIM, outline: false });
  }));
  return b;
}
