// The Ferryman: the boatman of the castle's drowned undercroft. Tall and gaunt in a rotted
// grey-green robe and deep hood, two coins where his eyes should be, grey hands all knuckle. He
// carries a long punt-oar with a lantern of cold green flame hanging from its top, and a purse.
// Channels: `a` = the oar's angle (toward its blade end), `b` = the lantern's swing on its chain
// (degrees), `c` = a coin glinting in his palm (0..1), `d` = which hand holds the oar (0 near .. 1 far).
import { SheetBuilder } from '../pixel';
import { FormCanvas, made, ramp, strand } from '../form';
import { Rig, Build, Cell, Pose, STAND, V, DEG, keyed, bake, wave, pose } from '../puppet';
import { IRON, WOOD, LEATHER, GOLD, BONE, INK, RIM, toward, lerpV } from './common';

export const FERRYMAN_CELL: Cell = { w: 200, h: 150, ax: 92, ay: 142 };
const BUILD: Build = { k: 1.35, torso: 14, hipR: 3.4, chestR: 4.4, neck: 2, headR: 3.4, arm: [10, 9.6, 1.8, 1.4], leg: [11, 11, 2, 1.6], foot: 3.4, shoulder: 1.4, hipW: 1 };

const ROBE = made('cloth', '#050908', '#0c1816', '#162a26', '#223e38', '#345850', '#50786c', '#7a9c88');
const SKIN = ramp('#1c2224', '#3c4844', '#647064', '#929a84', '#c4c8a8');
const DAMP = made('cloth', '#030506', '#080f0e', '#101c1a', '#1c2e2a', '#2c443e');
const WEED = ramp('#0c2010', '#1e4420', '#3c7034', '#6ca04c');
const ROPE = ramp('#241a10', '#544024', '#86683c', '#b8965c');
const FLAME = ramp('#0a3a20', '#1a8a40', '#50e070', '#b0ffb0', '#f0fff0');

const BASE: Pose = pose(STAND, { lean: 6, head: 6, an1: 40, an2: -30, af1: 60, af2: -10, a: 82, b: 0, c: 0, d: 0, ln1: 96, lf1: 84 });

/** A little lantern of cold green flame (also used, without its cage, for the flames he leaves). */
function lantern(f: FormCanvas, p: V, k: number) {
  f.next();
  f.ball(p[0], p[1] + 0.2 * k, 2.4 * k, 2.9 * k, FLAME, 0, 0.35); // the cold flame
  f.ball(p[0], p[1] + 0.8 * k, 1.2 * k, 1.5 * k, FLAME, 0, 0.2);
  f.dot(p[0], p[1] + 0.8 * k, FLAME, 1);
  f.next();
  f.limb(p[0] - 2.6 * k, p[1] - 3.4 * k, p[0] + 2.6 * k, p[1] - 3.4 * k, 0.7 * k, 0.7 * k, IRON); // cap
  f.limb(p[0] - 2.2 * k, p[1] + 3.2 * k, p[0] + 2.2 * k, p[1] + 3.2 * k, 0.6 * k, 0.6 * k, IRON); // base
  for (const s of [-1, 1]) f.stroke(p[0] + s * 2.4 * k, p[1] - 3.4 * k, p[0] + s * 2.2 * k, p[1] + 3.2 * k, IRON, 0.5, 1); // bars
}

export function ferryman(P: Pose, cell: Cell = FERRYMAN_CELL): FormCanvas {
  const f = new FormCanvas(cell.w, cell.h);
  const R = new Rig(f, P, BUILD, cell), J = R.J, k = BUILD.k;
  // the oar's line through the hand that holds it
  const grip = lerpV(J.handN, J.handF, P.d);
  const ux = Math.cos(P.a * DEG), uy = Math.sin(P.a * DEG);
  const along = (d: number, side = 0): V => [grip[0] + (ux * d - uy * side) * k, grip[1] + (uy * d + ux * side) * k];
  const top = along(-24), blade = along(30);
  const F = (x: number, y: number) => R.face(x * 1.12, y * 1.12), K = (x: number, y: number) => R.body(x, y);
  /** Long fingers of bone, hardly any skin on them, closed round whatever he holds. */
  const bones = (h: V, fore: number, curl = 60) => {
    f.next();
    R.ball(h, 1.3, 1.1, SKIN, fore);
    for (let i = 0; i < 4; i++) {
      const a = fore - 36 + i * 22, m = R.at(h, a, 2.3), t = R.at(m, a + curl, 1.8);
      R.limb(h, m, 0.5, 0.45, SKIN);
      R.limb(m, t, 0.45, 0.25, SKIN);
      R.dot(m, SKIN, 0.95);
    }
  };
  const arm = (side: 'N' | 'F') => {
    const [h, fore] = side === 'N' ? [J.handN, P.an2 + P.lean] : [J.handF, P.af2 + P.lean];
    R.sleeve(side, ROBE, SKIN, 3.6, { dark: INK, trim: DAMP });
    bones(h, fore, side === 'N' && P.c > 0.3 ? 14 : 60);
  };
  R.dim(-0.2, () => arm('F'));
  // the lantern hangs from the oar's hook on a short chain, swinging
  const lant = toward(top, 90 + P.b, 5 * k);
  for (let i = 0; i < 4; i++) R.dot(R.beside(top, lant, i / 4), IRON, i % 2 ? 0.5 : 0.95);
  lantern(f, lant, k);
  // the oar: a pale weathered shaft, a broad split blade with weed caught on it, iron at the grip
  f.next();
  R.limb(top, along(22), 0.85, 0.8, WOOD);
  f.tube([toward(top, P.a, 0), toward(top, P.a + 180, 2 * k), toward(toward(top, P.a + 180, 2.6 * k), P.a + 110, 2 * k)], 0.6 * k, 0.4 * k, IRON); // the hook
  f.next();
  f.poly([along(20, -0.9), along(23, -2.4), along(31, -3.4), along(35.4, -1.6), along(33.6, 0), along(35.6, 1.8), along(31, 3.4), along(23, 2.4), along(20, 0.9)], WOOD, (x, y) => 0.5 - (((x - grip[0]) * -uy + (y - grip[1]) * ux) / k) * 0.09);
  R.stroke(along(20, 0), along(33, 0), WOOD, 0.95);
  for (const s of [-1.6, 1.6]) R.groove(along(24, s), along(32, s * 1.2), -0.2);
  for (const d of [21.6, -1.4, 0, 1.4, -21]) R.limb(along(d, -1), along(d, 1), 0.55, 0.55, IRON);
  for (let i = 0; i < 3; i++) f.tube(strand(along(26 + i * 2.6, i % 2 ? 2 : -2), 92 + P.sway * 40 + i * 6, 4, 1.4 * k, 0, 20, P.sway * 0.2 + i * 0.3), 0.55 * k, 0.25 * k, WEED);
  // the robe to the floor, soaked black at the bottom, rotted into strips
  R.robe(DAMP, 22, 8.6, 3.4, 7, { rag: 5, x: -0.8 });
  R.robe(ROBE, 21, 7.6, BUILD.hipR, 6, { rag: 3.6, trim: DAMP, trimAt: 0.74, lining: INK });
  R.torso(ROBE);
  for (let i = 0; i < 4; i++) f.tube(strand(K(-3 + i * 2.2, 8 + ((i * 5) % 4) * 2), 92 + P.sway * 20, 4, 1.4 * k, 0, 16, i * 0.27 + P.sway * 0.2), 0.5 * k, 0.2 * k, WEED); // river weed
  // a rope belt knotted at the hip, a net of drowned coins and a purse
  f.next();
  f.tube([K(-3.8, -0.8), K(0, -0.2), K(4.2, -1.2)], 0.75 * k, 0.75 * k, ROPE);
  for (let i = 0; i < 6; i++) R.groove(K(-3.4 + i * 1.3, -1.4), K(-2.8 + i * 1.3, 0.4), -0.24);
  f.tube(strand(K(2.4, -0.6), 96 + P.sway * 24, 5, 1.5 * k, 0, 10, P.sway * 0.2), 0.5 * k, 0.4 * k, ROPE);
  f.next();
  const purse = K(3.4, 2);
  R.ball(purse, 1.9, 2.1, LEATHER);
  R.limb(R.at(purse, -90, 1.6), R.at(purse, -90, 2.4), 0.8, 1.2, LEATHER);
  R.stroke(R.at(purse, -140, 1.7), R.at(purse, -40, 1.7), GOLD, 0.7);
  R.dot(R.at(purse, 90, 1), GOLD, 0.95);
  R.dot(R.at(purse, 40, 1.4), GOLD, 0.8);
  // a mantle over his narrow shoulders, dagged at the edge
  f.next();
  const mantle: V[][] = [];
  for (let i = 0; i <= 8; i++) {
    const u = (i / 8) * 2 - 1, len = 6 + (i % 2) * 2.4;
    mantle.push([K(u * 2.4, -BUILD.torso - 1 + Math.abs(u)), K(u * 4.8, -BUILD.torso + len * 0.45), K(u * 5.6 - P.sway * 1.6, -BUILD.torso + len)]);
  }
  f.cloth(mantle, ROBE, { folds: 4, lining: INK, trim: DAMP, trimAt: 0.86 });
  // the hood: deep, its mouth black, a jaw of bone in it and two coins where the eyes are
  f.next();
  const point = strand(F(-2.6, -2.8), 176 + P.lean + P.head - P.sway * 20, 6, 1.7 * k, -70, 8, P.sway * 0.2);
  f.tube(point, 2.8 * k, 0.4 * k, ROBE);
  f.next();
  R.ball(F(-0.8, -0.6), 4.5, 4.7, ROBE, P.lean + P.head);
  R.groove(F(-3, -3.6), F(-1.6, 3), -0.2);
  R.groove(F(-2, -4), F(-0.6, 2.8), 0.12);
  f.next();
  R.ball(F(1.7, 0.4), 3, 3.6, INK, P.lean + P.head, 0.2);
  f.next();
  R.ball(F(2, -0.6), 2, 1.9, BONE, P.lean + P.head, 0.9);
  R.dim(-0.3, () => R.ball(F(1.6, -1.4), 2, 1.4, BONE, P.lean + P.head));
  R.limb(F(1.6, 1.8), F(3, 2.4 + P.c * 0.5), 1.2, 0.8, BONE);
  R.stroke(F(1.4, 1.3), F(3.8, 1.3), INK, 0);
  for (let i = 0; i < 3; i++) R.dot(F(2 + i * 0.7, 1.6), BONE, 1);
  R.dot(F(3.2, 0.5), INK, 0);
  for (const [x, r] of [[1.6, 1], [3.5, 0.75]] as V[]) {
    f.next();
    R.ball(F(x, -0.5), r, r, GOLD);
    R.dot(F(x - 0.2, -0.8), GOLD, 1);
  }
  f.next();
  f.tube([F(-1, 4), F(-1.6, 1), F(-1, -2.6), F(1.4, -4.4), F(3.8, -3.6), F(4.6, -1.6)], 1 * k, 0.7 * k, ROBE); // the hood's rolled rim
  // near arm; the open palm with a coin when he tolls
  arm('N');
  if (P.c > 0.05) {
    const coin = R.at(J.handN, P.an2 + P.lean - 70, 2.6);
    f.next();
    R.ball(coin, 1.6, 1.6, GOLD);
    R.ball(coin, 0.9, 0.9, GOLD);
    R.dot(coin, GOLD, 0.4 + P.c * 0.6);
    if (P.c > 0.6) for (let a = 0; a < 360; a += 45) R.stroke(R.at(coin, a, 2.4), R.at(coin, a, a % 90 ? 3.4 : 5), GOLD, 1);
  }
  return f;
}

const draw = (P: Pose) => ferryman(P).resolve({ rim: RIM, contour: 0.12 });

// ---------------------------------------------------------------- animations

/** Leaning on the planted oar, the lantern swaying over his hood. */
const idle = (t: number): Pose => pose(BASE, { breath: 0.5 + wave(t) * 0.5, oy: wave(t) * 0.5, b: wave(t) * 16, head: 6 + wave(t, 0.3) * 3, a: 82 + wave(t, 0.2) * 2 });
/** Punting: he plants the oar ahead, leans on it and pushes himself along. */
const walk = (t: number): Pose => {
  const s = wave(t), c = wave(t, 0.25);
  return pose(BASE, { ln1: 96 + s * 14, ln2: 92 + Math.max(0, c) * 14, lf1: 84 - s * 14, lf2: 92 + Math.max(0, -c) * 14, lean: 10 + s * 4, a: 72 - s * 14, an1: 30 + s * 16, an2: -36 + s * 10, oy: Math.abs(c) * -1, b: -s * 26, head: 4 - c * 2 });
};
/** A wide oar arc: up behind him, over his head and down in front, covering the air above. */
const sweep = keyed(BASE, [
  [0, {}],
  [0.3, { a: -150, an1: -120, an2: -150, af1: -100, af2: -130, d: 0.5, lean: -10, head: -8, b: 40 }],
  [0.5, { a: -90, an1: -110, an2: -100, af1: -90, af2: -90, d: 0.5, lean: -4, head: -6, b: 10 }],
  [0.66, { a: 0, an1: -20, an2: -10, af1: -10, af2: 0, d: 0.5, lean: 18, head: 4, ox: 4, b: -50, ln1: 108, lf1: 70 }],
  [0.8, { a: 30, an1: 10, an2: 20, af1: 20, af2: 30, d: 0.5, lean: 22, head: 6, ox: 5, b: -30, ln1: 108, lf1: 70 }],
  [1, {}],
]);
/** The lantern swung forward on the oar's end: its flames spill out and drift. */
const swing = keyed(BASE, [
  [0, {}],
  [0.3, { a: 50, an1: 60, an2: 20, lean: 0, head: 0, b: -30 }],
  [0.6, { a: 168, an1: -40, an2: -70, lean: 14, head: 2, ox: 3, b: 60 }],
  [0.75, { a: 175, an1: -46, an2: -76, lean: 16, head: 2, ox: 3, b: 40 }],
  [1, {}],
]);
/** The toll: the oar passes to his far hand, and he holds out a palm with a coin in it. */
const toll = (t: number): Pose => pose(BASE, { d: 1, a: 84, af1: 50, af2: -20, an1: -10, an2: -20, lean: 2, head: 8 + wave(t, 0.2) * 2, c: 0.5 + wave(t) * 0.5, b: wave(t) * 8, oy: wave(t) * 0.4 });
/** Struck: rocks back on his heels. */
const hit = keyed(BASE, [
  [0, { lean: -14, head: -12, ox: -3, b: 30, a: 92 }],
  [1, {}],
]);

export function buildFerrymanSheet(): SheetBuilder {
  const C = FERRYMAN_CELL, b = new SheetBuilder(C.w, C.h, C.ax, C.ay);
  bake(b, 'idle', 8, idle, draw);
  bake(b, 'walk', 8, walk, draw);
  bake(b, 'sweep', 14, sweep, draw, false);
  bake(b, 'swing', 12, swing, draw, false);
  bake(b, 'toll', 6, toll, draw);
  bake(b, 'hit', 4, hit, draw, false);
  return b;
}

/** 24x24, centered: `flame` (4 frames, a drifting will-o flame), `coin` (4 frames, spinning). */
export function buildFerrymanProps(): SheetBuilder {
  const b = new SheetBuilder(24, 24, 12, 12);
  b.add('flame', ...[0, 1, 2, 3].map((i) => {
    const f = new FormCanvas(24, 24), w = Math.sin((i / 4) * Math.PI * 2);
    f.ball(12, 13, 5, 5.6, FLAME, 0, 0.3);
    f.limb(12, 12, 12 + w * 2, 3, 3.6, 0.6, FLAME, 0.4);
    f.next();
    f.ball(12, 14, 2.4, 2.8, FLAME, 0, 0.2);
    f.dot(12, 14, FLAME, 1);
    return f.resolve({ rim: RIM, outline: false });
  }));
  b.add('coin', ...[1, 0.6, 0.15, 0.6].map((w) => {
    const f = new FormCanvas(24, 24);
    f.ball(12, 12, 4 * w + 0.6, 4, GOLD);
    if (w > 0.5) f.groove(12 - 2 * w, 12, 12 + 2 * w, 12, -0.2);
    f.dot(12 - w, 11, GOLD, 1);
    return f.resolve({ rim: RIM });
  }));
  return b;
}
