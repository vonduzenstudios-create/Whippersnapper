// The Pendulum Castellan: a clockwork knight in blued steel and brass. A dial ticks in his
// chest, a winding key turns in his back, and he carries a halberd taller than he is.
// A puppet (see puppet.ts): channel `a` is the halberd's angle, `b` the key's turn (degrees),
// `c` the chest dial's hands.
import { SheetBuilder, PixelCanvas, hex } from './pixel';
import { FormCanvas, made, ramp, strand } from './form';
import { Rig, Build, Cell, Pose, STAND, V, DEG, keyed, bake, wave, pose, bust } from './puppet';

export const CASTELLAN_CELL: Cell = { w: 184, h: 140, ax: 84, ay: 128 };
const BUILD: Build = { k: 1.5, torso: 12, hipR: 4.6, chestR: 6.2, neck: 2, headR: 4.4, arm: [8.5, 8, 2.6, 2], leg: [9.5, 9.5, 3.2, 2.4], foot: 4.2, shoulder: 1.6, hipW: 1.2 };

const STEEL = made('metal', '#080a18', '#121a34', '#1e2c52', '#304876', '#4c6c9c', '#7c9cc4', '#c4dcf0');
const MAIL = made('metal', '#06080e', '#12161f', '#232a36', '#3c4654', '#5e6a78');
const BRASS = made('metal', '#241206', '#4c2a0c', '#7c4e16', '#aa7a28', '#d4a848', '#f6dc90');
const WOOD = made('wood', '#1c0e08', '#3c2010', '#5e3a1c', '#84582c');
const DIAL = ramp('#4a4438', '#8c8468', '#c8c0a0', '#f2ecd4');
const RED = ramp('#2c0810', '#5c1018', '#962028', '#c84838');
const GLOW = ramp('#a04808', '#ffa020', '#fff0a0');
const INK = ramp('#06040a', '#14101c');
const RIM = hex('#7aa0e8');

const BASE: Pose = pose(STAND, { an1: 58, an2: 4, af1: 40, af2: -20, a: -82 });

/** Draw him in pose P. Returns the canvas and where his head is (for the portrait). */
export function castellan(P: Pose, cell: Cell = CASTELLAN_CELL, k = BUILD.k): { f: FormCanvas; head: V } {
  const f = new FormCanvas(cell.w, cell.h);
  const R = new Rig(f, P, { ...BUILD, k }, cell), J = R.J;
  const K = (x: number, y: number): V => R.body(x, y);
  /** A sheet of his armor: points in the body's frame. */
  const plate = (pts: V[], mat = STEEL, edge = BRASS, bulge = 0.9) => f.plate(pts.map(([x, y]) => K(x, y)), mat, bulge, edge);
  R.dim(-0.2, () => {
    R.plateLeg('F', STEEL, BRASS, MAIL);
    R.plateArm('F', STEEL, BRASS, MAIL);
    R.pauldron(J.shF, 3.4, STEEL, BRASS);
  });
  // the winding key in his back: a stem and two pierced brass loops that narrow as it turns edge-on
  f.next();
  const stem = K(-5, -8), tip = K(-9.8, -8.4), wide = Math.abs(Math.cos(P.b * DEG)) * 3.8 + 0.7;
  R.limb(stem, tip, 1.3, 0.9, BRASS);
  R.ball(K(-6.2, -8.1), 1.1, 2.2, BRASS, P.lean);
  for (const s of [-1, 1]) {
    const c = K(-10.4, -8.4 + s * 3.7);
    f.next();
    R.ball(c, wide, 3.5, BRASS, P.lean + 90);
    f.next();
    if (wide > 1.4) R.ball(c, wide * 0.5, 1.9, INK, P.lean + 90, 0.3);
  }
  R.ball(tip, 1.2, 1.5, BRASS, P.lean);
  // mail skirt, then the waist in lames, then the breastplate with a keel down the front
  R.robe(MAIL, 6.4, 5.8, 4.4, 5, { rag: 1 });
  R.torso(MAIL, MAIL);
  for (let i = 0; i < 3; i++) plate([[-4.6 - i * 0.1, -4.6 + i * 1.7], [4.6 + i * 0.3, -4.9 + i * 1.7], [5 + i * 0.3, -2.9 + i * 1.7], [-4.9 - i * 0.1, -2.6 + i * 1.7]]);
  const swell = P.breath * 0.4;
  plate([[-5.8, -12.6], [-2, -14], [3.2, -13.8], [6.6 + swell, -11], [7.4 + swell, -7.6], [5.4, -4.2], [-4.6, -4], [-6.4, -8]], STEEL, BRASS, 1.05);
  R.groove(K(-3.8, -11.8), K(-3.4, -5), -0.14);
  R.groove(K(5.8, -11), K(5, -4.8), 0.16);
  // the sash, knotted at the hip
  f.next();
  R.limb(K(-4.8, -0.9), K(5.4, -1.4), 1.2, 1.3, RED);
  f.cloth([strand(K(-3.8, -0.6), 100 + P.sway * 40, 4, 2.6 * k, 10, 8, P.c / 360), strand(K(-1.4, -0.6), 92 + P.sway * 36, 4, 3 * k, 10, 8, P.c / 360)], RED, { folds: 1, trim: BRASS, trimAt: 0.88 });
  R.ball(K(-2.6, -0.9), 1.6, 1.4, RED);
  // the dial: a brass bezel, an ivory face, twelve marks, two hands
  f.next();
  const dial = K(1.8, -8.6), rim = 3.9;
  R.ball(dial, rim, rim, BRASS);
  f.disc(dial[0], dial[1], (rim - 0.9) * k, DIAL, 0.85);
  f.next();
  f.disc(dial[0], dial[1], (rim - 1.3) * k, DIAL, 0.62);
  for (let i = 0; i < 12; i += k > 2 ? 1 : 3) R.dot(R.at(dial, i * 30, rim - 1.35), INK, 0.3);
  for (const [ang, len] of [[P.c, 2.2], [P.c * 12, 1.6]]) R.stroke(dial, R.at(dial, ang - 90, len), INK, 0.1);
  R.dot(dial, RED, 0.9);
  // tassets: two hinged plates over the near thigh
  R.plateLeg('N', STEEL, BRASS, MAIL);
  const sw = P.sway;
  plate([[-4.8, 0.2], [-0.4, 0], [-0.4 - sw, 6], [-3 - sw, 7.4], [-5.6 - sw, 5.6]]);
  plate([[0.2, 0], [5.2, -0.4], [6 - sw, 5], [3.4 - sw, 6.8], [0.4 - sw, 5.8]]);
  // the gorget and the helm: a sallet with a long tail, a beaked visor, furnace light in the slit
  f.next();
  R.limb(K(-2.2, -13.4), K(3, -13.8), 1.9, 1.9, STEEL);
  R.stroke(K(-3.6, -13), K(4.6, -13.6), BRASS, 0.85);
  f.next();
  const plume = R.face(-1.4, -5);
  for (let i = 4; i >= 0; i--) f.tube(strand([plume[0] + i * 0.7 * k, plume[1] + i * 0.1 * k], -128 + i * 12, 6, 1.5 * k, -95 - i * 6 - P.sway * 30, 9, P.b / 360 + i * 0.1), 1.2 * k, 0.4 * k, RED);
  f.next();
  R.ball(R.face(-0.4, -0.8), 4.5, 4.7, STEEL, P.lean + P.head);
  R.limb(R.face(-2.4, 1.6), R.face(-5.8, 3), 2.4, 0.5, STEEL); // the tail, over his nape
  R.stroke(R.face(-6, 3.4), R.face(-1.4, 4), BRASS, 0.7);
  f.next();
  R.limb(R.face(-4, -3), R.face(1.6, -5.2), 0.6, 0.9, BRASS); // the comb
  R.limb(R.face(1.6, -5.2), R.face(3.4, -3.6), 0.9, 0.5, BRASS);
  R.groove(R.face(-2.6, -3.6), R.face(-1.4, 2.4), 0.12);
  f.plate([R.face(-0.6, -2), R.face(3.6, -2.4), R.face(4.4, -0.8), R.face(-0.4, 0.2)], STEEL, 1, BRASS);
  f.next();
  R.limb(R.face(0.4, 0.4), R.face(4.8, 0.1), 0.75, 0.75, INK); // the slit
  for (const [x, l] of [[1.6, 0.4], [2.6, 0.7], [3.6, 0.95], [4.4, 0.7]]) R.dot(R.face(x, 0.25), GLOW, l + P.mouth * 0.3);
  const drop = Math.max(0, P.mouth) * 0.8;
  f.plate([R.face(-0.4, 1), R.face(4.8, 0.8 + drop), R.face(6.4, 2.6 + drop), R.face(3, 5 + drop), R.face(-0.6, 4)], STEEL, 1.1, BRASS);
  for (let i = 0; i < 3; i++) R.stroke(R.face(2 + i * 1.1, 2.2 + drop), R.face(1.9 + i * 1.1, 3.6 + drop - i * 0.2), drop > 0.3 ? GLOW : INK, drop > 0.3 ? 0.4 : 0.1);
  R.ball(R.face(-0.4, 0.8), 0.9, 0.9, BRASS); // the visor's hinge
  // the halberd: shaft bound in brass, axe blade, spike and back-hook
  f.next();
  const ux = Math.cos(P.a * DEG), uy = Math.sin(P.a * DEG);
  const along = (d: number, side = 0): V => [J.handN[0] + (ux * d - uy * side) * k, J.handN[1] + (uy * d + ux * side) * k];
  R.limb(along(-18), along(28), 0.85, 0.85, WOOD);
  for (const d of [-14, 6, 14]) R.limb(along(d, -0.8), along(d, 0.8), 0.5, 0.5, BRASS);
  R.limb(along(-17), along(-20), 1.2, 0.3, BRASS);
  // the blade: dark at the socket, a bevel, and a bright honed crescent
  const o = J.handN, out = (x: number, y: number) => ((x - o[0]) * -uy + (y - o[1]) * ux) / k;
  f.next();
  f.poly([along(26.6, 1), along(25, 5), along(24.4, 10.4), along(28, 9.8), along(32, 10.4), along(36.6, 12), along(35.4, 6), along(33.6, 1)], STEEL, (x, y) => 0.24 + Math.max(0, out(x, y)) * 0.035);
  R.stroke(along(24.4, 10.6), along(28, 10.2), STEEL, 1);
  R.stroke(along(28, 10.2), along(32, 10.8), STEEL, 1);
  R.stroke(along(32, 10.8), along(36.6, 12.2), STEEL, 1);
  R.groove(along(26.4, 7.4), along(34.6, 7.8), 0.16);
  f.disc(...along(30.2, 4.2), 1.1 * k, INK, 0.2); // pierced
  f.poly([along(28, -1), along(27.4, -4.4), along(24.6, -7.6), along(30.4, -5.6), along(32.4, -1)], STEEL, (x, y) => 0.3 - out(x, y) * 0.05);
  f.next();
  f.poly([along(32, -1.3), along(44, 0), along(32, 1.3)], STEEL, (x, y) => (out(x, y) < 0 ? 0.92 : 0.4));
  R.limb(along(25, 0), along(33.4, 0), 1.3, 1.3, BRASS);
  // near arm over the shaft, under three lames of pauldron
  R.plateArm('N', STEEL, BRASS, MAIL);
  R.pauldron(R.at(J.shN, -90 + P.lean, 0.8), 4.5, STEEL, BRASS);
  return { f, head: J.head };
}

const draw = (P: Pose) => castellan(P).f.resolve({ rim: RIM, contour: 0.12 });

// ---------------------------------------------------------------- animations

const idle = (t: number): Pose => pose(BASE, { breath: 0.5 + wave(t) * 0.5, oy: wave(t) * 0.6, an2: 4 + wave(t, 0.1) * 3, head: wave(t, 0.2) * 2, b: t * 360, c: t * 30, a: -82 + wave(t, 0.15) * 1.5 });
const walk = (t: number): Pose => {
  const s = wave(t), c = wave(t, 0.25);
  return pose(BASE, {
    ln1: 92 + s * 24, ln2: 100 + s * 16 + Math.max(0, c) * 24, lf1: 92 - s * 24, lf2: 100 - s * 16 + Math.max(0, -c) * 24,
    lean: 5, oy: Math.abs(c) * -1.2, an1: 62 - s * 6, af1: 44 + s * 8, a: -74 + s * 3, b: t * 720, c: t * 60, head: -c * 2,
  });
};
const chop = keyed(BASE, [
  [0, {}],
  [0.3, { an1: -118, an2: -84, af1: -100, af2: -70, a: -128, lean: -10, head: -8, ln1: 106, lf1: 76, mouth: 1 }],
  [0.55, { an1: -124, an2: -92, af1: -104, af2: -76, a: -140, lean: -13, head: -10, ln1: 108, lf1: 74, mouth: 1 }],
  [0.72, { an1: 26, an2: 30, af1: 18, af2: 20, a: 40, lean: 26, head: 12, ln1: 112, ln2: 96, lf1: 62, lf2: 100, ox: 5, mouth: 1 }],
  [1, { an1: 30, an2: 34, af1: 22, af2: 24, a: 42, lean: 24, head: 10, ln1: 112, ln2: 96, lf1: 62, lf2: 100, ox: 5 }],
]);
const stuck = (t: number): Pose => pose(BASE, { an1: 30 - wave(t) * 6, an2: 34, af1: 22, af2: 24, a: 42, lean: 20 - wave(t) * 7, head: 6 + wave(t, 0.2) * 8, ln1: 112, ln2: 96, lf1: 64, lf2: 100 + wave(t) * 4, ox: 5 - wave(t) * 2, b: t * 90 });
const sweep = keyed(BASE, [
  [0, {}],
  [0.3, { an1: 150, an2: 168, af1: 130, af2: 150, a: 172, lean: -6, head: 6, ln1: 104, lf1: 78, mouth: 1 }],
  [0.45, { an1: 154, an2: 172, af1: 134, af2: 154, a: 178, lean: -8, head: 8, ln1: 106, lf1: 76, mouth: 1 }],
  [0.7, { an1: 24, an2: 12, af1: 10, af2: 0, a: 12, lean: 16, head: -4, ln1: 110, lf1: 66, lf2: 100, ox: 4, mouth: 1 }],
  [1, { an1: -30, an2: -50, af1: -40, af2: -60, a: -48, lean: 6, head: -6, ln1: 104, lf1: 74 }],
]);
const thrust = keyed(BASE, [
  [0, {}],
  [0.4, { an1: 160, an2: 190, af1: 60, af2: 10, a: 2, lean: -10, ox: -5, ln1: 112, ln2: 100, lf1: 70, mouth: 1 }],
  [0.6, { an1: 8, an2: 2, af1: 20, af2: 4, a: 2, lean: 22, ox: 8, ln1: 122, ln2: 104, lf1: 56, lf2: 104, mouth: 1 }],
  [1, { an1: 10, an2: 4, af1: 22, af2: 6, a: 3, lean: 20, ox: 8, ln1: 120, ln2: 104, lf1: 58, lf2: 104 }],
]);
const stun = (t: number): Pose => pose(BASE, { lean: 34 + wave(t) * 2, head: 34 + wave(t, 0.2) * 3, an1: 96 + wave(t, 0.3) * 4, an2: 100, af1: 92, af2: 96, a: 64, ln1: 76, ln2: 118, lf1: 64, lf2: 112, c: 200, mouth: -1 });
const shift = (t: number): Pose => pose(BASE, { an1: -96, an2: -84 + wave(t) * 4, af1: -70, af2: -96, a: -90, lean: -8, head: -14, b: t * 1440, c: t * 720, mouth: 1, breath: 1, oy: wave(t) * 1 });

export function buildCastellanSheet(): SheetBuilder {
  const C = CASTELLAN_CELL, b = new SheetBuilder(C.w, C.h, C.ax, C.ay);
  bake(b, 'idle', 8, idle, draw);
  bake(b, 'walk', 8, walk, draw);
  bake(b, 'chop', 10, chop, draw, false);
  bake(b, 'stuck', 6, stuck, draw);
  bake(b, 'sweep', 10, sweep, draw, false);
  bake(b, 'thrust', 8, thrust, draw, false);
  bake(b, 'stun', 6, stun, draw);
  bake(b, 'shift', 6, shift, draw);
  return b;
}

export function castellanPortrait(angry: boolean): PixelCanvas {
  return bust((cell) => castellan(pose(BASE, { mouth: angry ? 1 : 0, head: angry ? -6 : 0, an1: 100, an2: 100, a: 96, b: 30, c: angry ? 140 : 20 }), cell, 3.6), RIM);
}

// ---------------------------------------------------------------- the clock tower's props

/** 64x64, centered: `gear` (8 frames, one tooth of turn), `bob` (the pendulum's weight and blade), `face` is separate. */
export function buildCastellanProps(): SheetBuilder {
  const b = new SheetBuilder(64, 64, 32, 32);
  const TEETH = 12;
  b.add('gear', ...Array.from({ length: 8 }, (_, i) => {
    const f = new FormCanvas(64, 64), turn = ((i / 8) * 360) / TEETH;
    for (let t = 0; t < TEETH; t++) { // teeth, square cut
      const a = (turn + (t * 360) / TEETH) * DEG, c = Math.cos(a), s = Math.sin(a);
      const at = (r: number, w: number): V => [32 + c * r - s * w, 32 + s * r + c * w];
      f.plate([at(20, -4.2), at(29, -3), at(29, 3), at(20, 4.2)], BRASS, 0.7);
    }
    f.next();
    f.ball(32, 32, 24, 24, BRASS, 0, 0.62);
    f.next();
    f.ball(32, 32, 18.5, 18.5, INK, 0, 0.2); // the open middle, crossed by spokes
    for (let s = 0; s < 5; s++) {
      const a = (turn * 2.4 + s * 72) * DEG, b = a + 0.2;
      f.next();
      f.limb(32 + Math.cos(a) * 4, 32 + Math.sin(a) * 4, 32 + Math.cos(b) * 20, 32 + Math.sin(b) * 20, 2.6, 3.6, BRASS, 0.9);
    }
    f.next();
    f.ball(32, 32, 8, 8, STEEL);
    f.next();
    f.ball(32, 32, 3.4, 3.4, BRASS);
    for (let s = 0; s < 12; s++) f.dot(32 + Math.cos(s * 0.524 + turn * DEG) * 21.4, 32 + Math.sin(s * 0.524 + turn * DEG) * 21.4, INK, 0.6); // rivets
    return f.resolve({ rim: RIM });
  }));
  const f = new FormCanvas(64, 64);
  // the blade under the weight: dark at the socket, a bright crescent of an edge
  f.poly([[6, 32], [58, 32], [52, 46], [42, 56], [32, 60], [22, 56], [12, 46]], STEEL, (x, y) => { const d = Math.hypot(x - 32, (y - 26) * 0.95); return d > 29 ? 0.95 : 0.18 + d * 0.014; });
  f.next();
  f.ball(32, 26, 17, 17, BRASS, 0, 0.8);
  for (let i = 0; i < 16; i++) f.dot(32 + Math.cos(i * 0.393) * 14.6, 26 + Math.sin(i * 0.393) * 14.6, INK, 0.7);
  f.next();
  f.ball(32, 26, 11, 11, STEEL, 0, 0.7);
  for (let i = 0; i < 8; i++) f.stroke(32 + Math.cos(i * 0.785) * 5, 26 + Math.sin(i * 0.785) * 5, 32 + Math.cos(i * 0.785) * 9, 26 + Math.sin(i * 0.785) * 9, BRASS, 0.8);
  f.next();
  f.ball(32, 26, 4, 4, BRASS);
  f.dot(32, 26, GLOW, 0.9);
  b.add('bob', f.resolve({ rim: RIM }));
  return b;
}

/** The great clock face behind the arena (160x160, centered), drawn flat and dim so it sits back. */
export function buildClockFace(): SheetBuilder {
  const b = new SheetBuilder(160, 160, 80, 80), p = new PixelCanvas(160, 160);
  p.circle(80, 80, 78, hex('#1a1626'));
  p.circle(80, 80, 72, hex('#2c2638'));
  p.circle(80, 80, 66, hex('#3a3444'));
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * TAU_, big = i % 5 === 0;
    p.line(80 + Math.cos(a) * (big ? 52 : 60), 80 + Math.sin(a) * (big ? 52 : 60), 80 + Math.cos(a) * 64, 80 + Math.sin(a) * 64, hex(big ? '#8a7a50' : '#5a5060'), big ? 3 : 1);
  }
  p.circle(80, 80, 6, hex('#8a7a50'));
  b.add('face', p);
  return b;
}
const TAU_ = Math.PI * 2;
