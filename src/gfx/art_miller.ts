// The Gale Miller: a huge flour-pale man in a leather cap and apron, with a great bellows
// strapped to his back, a brass valve on top of it and a horn-mouthed hose in his fists.
// Puppet channels: `a` = the nozzle's angle, `b` = how far the bellows is squeezed shut (0..1).
import { SheetBuilder, PixelCanvas, hex } from './pixel';
import { FormCanvas, made, ramp } from './form';
import { Rig, Build, Cell, Pose, STAND, V, DEG, keyed, bake, wave, pose, bust } from './puppet';

export const MILLER_CELL: Cell = { w: 168, h: 132, ax: 84, ay: 122 };
const BUILD: Build = { k: 1.5, torso: 11.5, hipR: 5.2, chestR: 7, neck: 1.4, headR: 4.2, arm: [9, 9, 3.4, 2.3], leg: [9, 9, 3.3, 2.5], foot: 4.4, shoulder: 1.9, hipW: 1.4 };

const SKIN = ramp('#3a3038', '#6c5c60', '#a08e8a', '#c8b8ac', '#e6dccc', '#f8f4ea');
const APRON = made('cloth', '#3a3428', '#6e6650', '#a49a7c', '#d0c8a8', '#f0ead0');
const SHIRT = made('cloth', '#0e1418', '#1e2a32', '#34464e', '#50666e');
const LEATHER = made('hide', '#180c06', '#38200e', '#5e3a1a', '#86582c', '#ac7c48');
const BRASS = made('metal', '#241206', '#4c2a0c', '#7c4e16', '#aa7a28', '#d4a848', '#f6dc90');
const BELLOW = made('hide', '#1c060a', '#421018', '#6e1c24', '#963434');
const LINEN = made('cloth', '#2a2834', '#524e58', '#827c80', '#b0a8a2', '#d8d0c4', '#f4eee0');
const WHISKER = ramp('#3c2010', '#6e3e1a', '#a4662c', '#d09448', '#eec07a');
const WOOD = made('wood', '#1a0e08', '#3a2212', '#5e3c20', '#825a34', '#a87c4c');
const IRON = made('metal', '#0a0a10', '#22222c', '#42424e', '#6c6c7a', '#a0a0ae');
const GLASS = ramp('#0a2430', '#1c5468', '#4c9cb0', '#c0f0f4');
const DIAL = ramp('#6a5c40', '#c0b48c', '#f4ecd0');
const DARK = ramp('#06040a', '#16101a');
const RIM = hex('#a0c0e0');

const BASE: Pose = pose(STAND, { an1: 50, an2: 0, af1: 70, af2: 10, a: 16, b: 0.3, ln1: 100, lf1: 82 });

export function miller(P: Pose, cell: Cell = MILLER_CELL, k = BUILD.k): { f: FormCanvas; head: V } {
  const f = new FormCanvas(cell.w, cell.h);
  const R = new Rig(f, P, { ...BUILD, k }, cell), J = R.J;
  const F = (x: number, y: number) => R.face(x, y), K = (x: number, y: number) => R.body(x, y);
  /** A bare baker's forearm out of a rolled sleeve, a leather brace at the wrist. */
  const arm = (side: 'N' | 'F') => {
    const [sh, el, h] = side === 'N' ? [J.shN, J.elN, J.handN] : [J.shF, J.elF, J.handF];
    R.arm(side, SKIN, SKIN);
    f.next();
    R.muscle(sh, R.beside(sh, el, 0.72), 3.7, 3.9, 3.4, LINEN, 0.4);
    R.limb(R.beside(sh, el, 0.72, -3), R.beside(sh, el, 0.72, 3), 0.9, 0.9, LINEN); // the roll
    R.groove(R.beside(sh, el, 0.2, -1), R.beside(sh, el, 0.66, -1.6), -0.16);
    R.groove(R.beside(sh, el, 0.3, 1), R.beside(sh, el, 0.68, 1.4), -0.16);
    f.next();
    R.limb(R.beside(el, h, 0.58), R.beside(el, h, 0.88), 3, 2.6, LEATHER, 0.9);
    for (const t of [0.64, 0.8]) R.stroke(R.beside(el, h, t, -2.6), R.beside(el, h, t, 2.4), LEATHER, 0.95);
    R.dot(R.beside(el, h, 0.64, 0), BRASS, 1);
    R.dot(R.beside(el, h, 0.8, 0), BRASS, 1);
  };
  const leg = (side: 'N' | 'F') => {
    R.leg(side, SHIRT, LEATHER);
    const [kn, ft] = side === 'N' ? [J.kneeN, J.footN] : [J.kneeF, J.footF];
    f.next();
    R.limb(R.beside(kn, ft, 0.3, -2.6), R.beside(kn, ft, 0.3, 2.8), 0.9, 0.9, LEATHER); // boot tops
    R.dot(R.at(kn, 0, 2.4), SHIRT, 1);
  };
  R.dim(-0.18, () => {
    leg('F');
    arm('F');
  });
  // the bellows pack: two studded boards, a concertina of leather between, the valve on top
  const shut = P.b * 5, y0 = -15 + shut, y1 = 0.6, n = 6;
  f.next();
  for (let i = 0; i < n; i++) {
    const y = y0 + 1.4 + ((y1 - y0 - 1.6) * i) / (n - 1), bulge = 1.6 + P.b * 0.8;
    f.next();
    R.limb(K(-12.4 - bulge, y), K(-5, y - 0.3), 1.35, 1.35, i % 2 ? BELLOW : LEATHER, 1);
    R.dot(K(-12.6 - bulge, y), BRASS, 0.8);
  }
  for (const y of [y0, y1]) {
    f.plate([K(-15, y - 1.2), K(-4.6, y - 1.6), K(-4.6, y + 0.8), K(-15, y + 1.2)], WOOD, 0.9, BRASS);
    for (let i = 0; i < 4; i++) R.dot(K(-14 + i * 2.8, y - 0.1), BRASS, 1);
  }
  const valve = K(-9.6, y0 - 2.4);
  f.next();
  R.ball(valve, 2.6, 2, BRASS, P.lean);
  R.limb(valve, R.at(valve, -90 + P.lean, 3.2), 0.9, 1.5, BRASS);
  R.limb(R.at(valve, -90 + P.lean, 3.4), R.at(R.at(valve, -90 + P.lean, 3.4), P.lean + 180, 2.6), 0.5, 0.5, IRON); // its lever
  R.ball(R.at(valve, 20, 2.2), 1.1, 1.1, DIAL);
  R.stroke(R.at(valve, 20, 2.2), R.at(R.at(valve, 20, 2.2), -140 + P.b * 200, 0.9), DARK, 0.1);
  // the hose, ribbed, sagging from the pack round to his hands
  const h0 = K(-8, 1.6), h1 = J.handN, low = Math.max(h0[1], h1[1]) + (4 + P.sway) * k, hose: V[] = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10, u = 1 - t;
    hose.push([h0[0] * u * u + 2 * u * t * ((h0[0] + h1[0]) / 2 - 2 * k) + h1[0] * t * t, h0[1] * u * u + 2 * u * t * (low * 2 - (h0[1] + h1[1]) / 2) + h1[1] * t * t]);
  }
  leg('N');
  R.torso(LINEN, SKIN);
  // crossed straps, then the apron, floury and burnt at the hem
  f.next();
  R.limb(K(-4.8, -12), K(5.4, -2.6), 1.05, 1.05, LEATHER);
  R.robe(APRON, 11, 5, 4.6, 4, { x: 1.6, trim: LEATHER, trimAt: 0.95 });
  f.next();
  f.cloth([[K(-1.6, -10.6), K(-3, -5), K(-3.4, 0.4)], [K(2, -10.4), K(2.6, -5), K(2.4, 0.4)], [K(5, -10), K(7.4 + P.breath * 0.4, -5), K(6.6, 0)]], APRON, { folds: 1.6 });
  R.stroke(K(-1.6, -10.8), K(5, -10.2), LEATHER, 0.8, 1.6);
  R.stroke(K(-1.6, -10.8), K(-3, -13), LEATHER, 0.7, 1.6);
  f.next();
  R.limb(K(-5.4, -0.6), K(6.8, -1.2), 1.15, 1.15, LEATHER);
  R.ball(K(4.8, -1.1), 1.5, 1.4, BRASS);
  R.ball(K(4.8, -1.1), 0.7, 0.6, DARK, 0, 0.3);
  f.poly([K(-0.4, 2.4), K(4, 2.2), K(3.8 - P.sway * 0.4, 6), K(-0.2 - P.sway * 0.4, 6)], APRON, 0.85); // a pocket with a chisel in it
  R.stroke(K(-0.4, 2.4), K(4, 2.2), LEATHER, 0.6);
  R.stroke(K(2.6, 3), K(2.8, 0.4), WOOD, 0.8, 1.6);
  f.next();
  f.tube(hose, 1.35 * k, 1.35 * k, LEATHER);
  for (let i = 1; i < 10; i++) R.groove(R.beside(hose[i], hose[i + 1] || hose[i], 0, -1.3), R.beside(hose[i], hose[i + 1] || hose[i], 0, 1.3), i % 2 ? -0.26 : 0.12);
  // head: a slab of a face, flour-white; a moustache like a broom; a leather cap with goggles pushed up
  R.visage(SKIN, { eye: DIAL, dark: DARK, brow: LEATHER, nose: 0.2, jaw: 1.06, angry: 0.4 + P.mouth * 0.6 });
  R.ball(F(4.4, 0.7), 1.2, 1.05, SKIN, 0);
  f.next();
  const jaw = P.mouth * 0.5;
  for (let i = 0; i < 7; i++) R.limb(F(1.2 + i * 0.55, 1.6), F(-0.4 + i * 0.95, 4 + jaw - Math.abs(i - 3) * 0.12 + P.sway * 0.2), 0.75, 0.4, WHISKER, 1, () => (i % 2 ? 0.12 : -0.12));
  if (P.mouth > 0.4) R.ball(F(2.8, 3.6 + jaw), 1, 0.6 + P.mouth * 0.4, DARK, 0, 0.2);
  f.next();
  R.ball(F(-0.8, -2), 4.5, 3.4, LEATHER, P.lean + P.head - 8);
  R.groove(F(-1, -5), F(-1.6, 0.8), -0.24); // seams
  R.groove(F(-0.4, -5), F(-1, 0.8), 0.14);
  R.limb(F(-2.6, -0.6), F(-2.4 - P.sway, 4.2), 1.7, 1, LEATHER); // ear flap and its strap
  R.dot(F(-2.4 - P.sway, 4.6), BRASS, 1);
  f.next();
  R.limb(F(-3.8, -2.6), F(3.4, -2.6), 0.7, 0.7, DARK);
  for (const [x, r] of [[1, 1.7], [3.7, 1.2]] as V[]) {
    f.next();
    R.ball(F(x, -2.9), r, r, BRASS);
    R.ball(F(x, -2.9), r * 0.62, r * 0.62, GLASS, 0, 0.6);
    R.dot(F(x - 0.4, -3.4), GLASS, 1);
  }
  // the nozzle: a brass horn, flaring, a grip under it
  f.next();
  const N = (d: number, s = 0): V => R.at(R.at(J.handN, P.a, d), P.a + 90, s);
  R.limb(N(-2.4), N(3), 1.5, 1.5, BRASS);
  R.limb(N(3), N(7.4), 1.5, 2.3, BRASS);
  R.limb(N(7.4), N(10.4), 2.3, 4, BRASS);
  for (const [d, w] of [[2.6, 1.7], [7.2, 2.4]] as V[]) R.stroke(N(d, -w), N(d, w), IRON, 0.7);
  f.next();
  f.ball(...N(11.2), 1.4 * k, 4.1 * k, BRASS, P.a * DEG, 0.5);
  f.next();
  f.ball(...N(11.6), 0.9 * k, 3 * k, DARK, P.a * DEG, 0.2);
  arm('N');
  return { f, head: J.head };
}

const draw = (P: Pose) => miller(P).f.resolve({ rim: RIM, contour: 0.12 });

const idle = (t: number): Pose => pose(BASE, { breath: 0.5 + wave(t) * 0.5, oy: wave(t) * 0.6, head: wave(t, 0.2) * 2, b: 0.3 + wave(t) * 0.25, a: 16 + wave(t, 0.1) * 3 });
const walk = (t: number): Pose => {
  const s = wave(t), c = wave(t, 0.25);
  return pose(BASE, { ln1: 94 + s * 22, ln2: 100 + s * 14 + Math.max(0, c) * 20, lf1: 92 - s * 22, lf2: 100 - s * 14 + Math.max(0, -c) * 20, lean: 8, oy: Math.abs(c) * -1.5, head: -c * 3, b: 0.3 + c * 0.2, a: 20 + s * 4 });
};
const gust = keyed(BASE, [
  [0, {}],
  [0.35, { a: -2, an1: 30, an2: -4, af1: 40, af2: 4, lean: -10, head: -8, b: 0, ln1: 108, lf1: 74, mouth: 1 }],
  [0.6, { a: 0, an1: 20, an2: 0, af1: 30, af2: 6, lean: 16, head: 6, b: 1, ln1: 118, ln2: 100, lf1: 64, lf2: 100, ox: 3, mouth: 1 }],
  [1, { a: 0, an1: 22, an2: 0, af1: 32, af2: 6, lean: 18, head: 6, b: 1, ln1: 118, ln2: 100, lf1: 64, lf2: 100, ox: 3, mouth: 1 }],
]);
const inhale = (t: number): Pose => pose(BASE, { a: -2, an1: 24, an2: 0, af1: 34, af2: 6, lean: -12 + wave(t) * 2, head: -12, b: 0.1 + wave(t) * 0.1, ln1: 96, lf1: 70, lf2: 96, mouth: 1, breath: 1 });
const heave = keyed(BASE, [
  [0, {}],
  [0.45, { an1: -110, an2: -90, af1: -96, af2: -80, lean: -14, head: -12, ln1: 104, lf1: 78, mouth: 1, a: -80 }],
  [0.65, { an1: -10, an2: 10, af1: -4, af2: 14, lean: 22, head: 8, ln1: 116, lf1: 62, lf2: 102, ox: 4, mouth: 1, a: 30 }],
  [1, { an1: 40, an2: 30, af1: 46, af2: 30, lean: 14 }],
]);
/** Too much pressure: bent over, hands on knees, the valve hissing. */
const vent = (t: number): Pose => pose(BASE, { lean: 42 + wave(t) * 2, head: 22 + wave(t, 0.2) * 3, an1: 76, an2: 96, af1: 70, af2: 96, a: 96, ln1: 108, ln2: 82, lf1: 70, lf2: 100, b: 1 - Math.abs(wave(t * 2)) * 0.2, mouth: 1 });
const stun = (t: number): Pose => pose(BASE, { ln1: 70, ln2: 172, lf1: 40, lf2: 150, lean: 26 + wave(t) * 4, head: 30 + wave(t, 0.2) * 6, an1: 96, an2: 100, af1: 90, af2: 96, a: 100, b: 1, mouth: 1 });
const jump = (t: number): Pose => pose(BASE, { air: 6, ln1: 60 + wave(t) * 6, ln2: 130, lf1: 40, lf2: 120, an1: -100, an2: -80, af1: -80, af2: -100, lean: 10, head: 10, a: -70, b: 0.5, mouth: 1 });

export function buildMillerSheet(): SheetBuilder {
  const C = MILLER_CELL, b = new SheetBuilder(C.w, C.h, C.ax, C.ay);
  bake(b, 'idle', 8, idle, draw);
  bake(b, 'walk', 8, walk, draw);
  bake(b, 'gust', 8, gust, draw, false);
  bake(b, 'inhale', 6, inhale, draw);
  bake(b, 'heave', 8, heave, draw, false);
  bake(b, 'vent', 6, vent, draw);
  bake(b, 'jump', 4, jump, draw);
  bake(b, 'stun', 6, stun, draw);
  return b;
}

export function millerPortrait(angry: boolean): PixelCanvas {
  return bust((cell) => miller(pose(BASE, { mouth: angry ? 1 : 0, head: angry ? -6 : 2, an1: 100, an2: 100, af1: 100, af2: 100, a: 90 }), cell, 3.5), RIM);
}

/** 48x48, centered: `stone` (4, a millstone rolling), `brake` (the sail brake: set, pulled). */
export function buildMillProps(): SheetBuilder {
  const b = new SheetBuilder(48, 48, 24, 24);
  const STONE = made('stone', '#1c1a20', '#3c3a42', '#62606a', '#8c8a92', '#b8b6ba');
  b.add('stone', ...[0, 1, 2, 3].map((i) => {
    const f = new FormCanvas(48, 48), a = (i / 4) * (Math.PI / 4);
    f.ball(24, 24, 13, 13, STONE, 0, 0.5);
    for (let s = 0; s < 8; s++) f.groove(24 + Math.cos(a + s * 0.785) * 4, 24 + Math.sin(a + s * 0.785) * 4, 24 + Math.cos(a + s * 0.785 + 0.3) * 12, 24 + Math.sin(a + s * 0.785 + 0.3) * 12, -0.2);
    f.disc(24, 24, 3, DARK, 0.1);
    return f.resolve({ rim: RIM });
  }));
  b.add('brake', ...[0, 1].map((pulled) => {
    const f = new FormCanvas(48, 48);
    f.limb(18, 44, 30, 44, 3, 3, LEATHER, 0.8);
    f.next();
    f.limb(24, 42, pulled ? 38 : 14, 18, 1.6, 1.3, LEATHER);
    f.ball(pulled ? 38 : 14, 16, 3.4, 3.4, BRASS);
    return f.resolve({ rim: RIM });
  }));
  return b;
}

/** The sails (312x312, centered on the axle): six frames cover a quarter turn, then it repeats. */
export function buildSails(): SheetBuilder {
  const b = new SheetBuilder(312, 312, 156, 156);
  const wood = hex('#3a2616'), woodL = hex('#5e4026'), cloth = hex('#6e664e'), clothD = hex('#4a4434');
  b.add('sails', ...Array.from({ length: 6 }, (_, i) => {
    const p = new PixelCanvas(312, 312);
    for (let s = 0; s < 4; s++) {
      const a = (i / 6) * (Math.PI / 2) + s * (Math.PI / 2), ux = Math.cos(a), uy = Math.sin(a);
      const at = (d: number, side: number): [number, number] => [156 + ux * d - uy * side, 156 + uy * d + ux * side];
      // canvas stretched on one side of the stock, in four panels
      for (let k = 0; k < 4; k++) p.poly([at(34 + k * 25, 2), at(57 + k * 25, 2), at(57 + k * 25, 26), at(34 + k * 25, 26)], k % 2 ? cloth : clothD);
      for (let k = 0; k <= 4; k++) p.line(...at(34 + k * 25, 0), ...at(34 + k * 25, 26), wood);
      p.line(...at(34, 26), ...at(134, 26), wood);
      p.line(...at(8, 0), ...at(136, 0), woodL, 3);
    }
    p.circle(156, 156, 10, wood);
    p.circle(156, 156, 5, woodL);
    return p;
  }));
  return b;
}
