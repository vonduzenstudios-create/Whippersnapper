// The Rose Abbess: a tall nun in a habit the green-black of old leaves, a white wimple, a
// crown of thorns, roses opening on her shoulders, roots where her feet should be, and in
// place of one hand a long thorned briar she uses as a whip.
// Puppet channels: `a` = the briar's angle, `b` = how far it is thrown out (0 coiled .. 1 straight),
// `c` = how far her roses are open (0..1).
import { SheetBuilder, PixelCanvas, hex } from './pixel';
import { FormCanvas, made, ramp, strand } from './form';
import { Rig, Build, Cell, Pose, STAND, V, keyed, bake, wave, pose, bust } from './puppet';

export const ABBESS_CELL: Cell = { w: 236, h: 156, ax: 92, ay: 146 };
const BUILD: Build = { k: 1.5, torso: 12, hipR: 3.8, chestR: 4.6, neck: 2.2, headR: 3.9, arm: [9, 9, 2.3, 1.4], leg: [10, 10, 2, 1.6], foot: 3, shoulder: 1.4, hipW: 1 };

const HABIT = made('cloth', '#030808', '#081614', '#102a24', '#1a4238', '#2a6050', '#4c8a70');
const LINEN = ramp('#4a4858', '#8a8894', '#bebcc0', '#e2e0dc', '#fafaf4');
const SKIN = ramp('#2c3430', '#566058', '#869080', '#b0b8a4', '#d4d8c4');
const THORN = made('wood', '#100c06', '#2a2010', '#4a3a1c', '#6c582c', '#8e7a44');
const ROSE = ramp('#2c0410', '#5e0a1c', '#9a142a', '#cc3040', '#ec6c6c', '#fcb0a8');
const LEAF = ramp('#08180c', '#16341a', '#2c5a28', '#50843a', '#86b058');
const GOLD = made('metal', '#2e1a08', '#644014', '#a07428', '#d0a84c', '#f4e098');
const UNDER = made('cloth', '#18040c', '#380a18', '#601426', '#8c2434', '#b84448');
const PANEL = made('cloth', '#060a0a', '#0e1614', '#182420', '#26382e', '#3a5042');
const DARK = ramp('#040406', '#101014');
const RIM = hex('#c06080');

const BASE: Pose = pose(STAND, { an1: 70, an2: 40, af1: 100, af2: 74, a: 70, b: 0.15, c: 0.4 });

export function abbess(P: Pose, cell: Cell = ABBESS_CELL, k = BUILD.k): { f: FormCanvas; head: V } {
  const f = new FormCanvas(cell.w, cell.h);
  const R = new Rig(f, P, { ...BUILD, k }, cell), J = R.J;
  const F = (x: number, y: number) => R.face(x, y), K = (x: number, y: number) => R.body(x, y);
  /** A rose: rings of petals, the outer ones curling open, round a dark heart. Small ones are buds. */
  const rose = (p: V, size: number, face = -60) => {
    f.next();
    if (size > 1.2) for (const a of [150, 30]) f.poly([p, R.at(p, face + a - 22, size * 1.3), R.at(p, face + a, size * 1.9), R.at(p, face + a + 22, size * 1.3)], LEAF, 0.5 + (a > 90 ? 0 : 0.2));
    f.next();
    for (let i = 0; i < 5; i++) R.ball(R.at(p, face + i * 72, size * 0.62), size * 0.62, size * 0.56, ROSE, face + i * 72);
    f.next();
    for (let i = 0; i < 3; i++) R.ball(R.at(p, face + 36 + i * 120, size * 0.3), size * 0.42, size * 0.36, ROSE, face + i * 120);
    R.dot(p, ROSE, 0.05);
    if (size * k > 2.6) {
      R.stroke(R.at(p, face + 60, size * 0.3), R.at(p, face - 60, size * 0.3), ROSE, 0.15);
      R.dot(R.at(p, face, size * 0.5), ROSE, 1);
    }
  };
  /** A length of briar: a woody stem with hooked thorns down both sides and a leaf or two. */
  const briar = (pts: V[], r0: number, r1: number, leaves = 0) => {
    f.next();
    f.tube(pts, r0 * k, r1 * k, THORN);
    for (let i = 0; i + 1 < pts.length; i++) {
      const s = i % 2 ? 1 : -1, r = r0 + ((r1 - r0) * i) / pts.length, q = R.beside(pts[i], pts[i + 1], 0.5, s * r * 0.8);
      R.stroke(q, R.beside(pts[i], pts[i + 1], 0.86, s * (r + 1.5)), THORN, 0.95);
      R.dot(q, THORN, 0.8);
      if (i < leaves) {
        const a = Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]) / (Math.PI / 180) - s * 60;
        f.poly([pts[i], R.at(pts[i], a - 26, 1.8), R.at(pts[i], a, 3.2), R.at(pts[i], a + 26, 1.8)], LEAF, 0.6);
      }
    }
  };
  R.dim(-0.18, () => R.sleeve('F', HABIT, SKIN, 3.9, { trim: GOLD, dark: DARK }));
  // roots: they spread across the floor where the habit ends, and writhe with her
  for (let i = 0; i < 8; i++) {
    const u = i / 7 - 0.5, from: V = [J.pelvis[0] + u * 10 * k, cell.ay - 6 * k], w = Math.sin(P.sway * 2 + i * 1.7);
    const pts: V[] = [from];
    for (let j = 1; j <= 5; j++) pts.push([from[0] + u * (4 + j * 5) * k + w * j * 0.5 * k, Math.min(cell.ay - 1, cell.ay - (6 - j * 1.4 + Math.sin(j * 1.9 + i + w) * 1.5) * k)]);
    briar(pts, 1.7, 0.4);
  }
  // the habit: leaf-green black, opening down the front on a crimson lining, thorns stitched at the hem
  R.robe(UNDER, 20, 6, 3.6, 6, { x: 1.8 });
  R.robe(HABIT, 20.6, 8.2, 4.2, 7, { trim: GOLD, trimAt: 0.95, lining: UNDER, x: -1, rag: 1.4 });
  R.torso(HABIT, SKIN);
  // the scapular: a long panel front and centre, a rose window of thorns worked on it
  const drift = P.sway * 2;
  f.next();
  f.cloth([[K(-0.8, -11), K(-0.6, -5), K(-0.4 - drift * 0.4, 4), K(0 - drift, 12)], [K(3.8, -11), K(4.6, -5), K(4.4 - drift * 0.4, 4), K(5 - drift, 11.4)]], PANEL, { folds: 1.4, trim: GOLD, trimAt: 0.93 });
  for (let i = 0; i < 4; i++) {
    const c = K(1.9 - drift * i * 0.14, -4 + i * 4);
    R.stroke(R.at(c, 40, 1), R.at(c, 220, 1), GOLD, 0.85);
    R.stroke(R.at(c, 130, 1), R.at(c, -50, 1), GOLD, 0.6);
  }
  // a cord of briar for a girdle, a rosary of hips hanging from it
  briar([K(-4, -0.8), K(-2, -0.2), K(0.4, -1), K(2.6, -0.4), K(4.6, -1.2)], 0.75, 0.65);
  const beads = strand(K(-2.6, -0.4), 96 + P.sway * 30, 7, 1.25 * k, 0, 8, P.sway * 0.2);
  for (const b of beads) R.ball(b, 0.7, 0.7, ROSE);
  // the wimple and the veil: black outside, bone-white against her face
  f.next();
  const veil: V[][] = [];
  for (let i = 0; i <= 5; i++) {
    const u = i / 5, top = F(-0.6 - u * 3.6, -4.8 + u * 2.4);
    veil.push(strand(top, 98 + u * 26 + P.sway * 34, 6, (2.1 + u * 0.4) * k, 14, 7, P.sway * 0.2 + u * 0.2));
  }
  f.cloth(veil.reverse(), HABIT, { folds: 3, lining: UNDER, trim: GOLD, trimAt: 0.94 });
  f.next();
  R.ball(F(-0.5, -0.4), 4.5, 4.7, LINEN, P.lean + P.head);
  f.cloth([[F(-3, 1.6), K(-3.8, -11.4), K(-3, -9)], [F(-0.4, 4), K(0.4, -10.4), K(0.6, -7.6)], [F(3, 3.8), K(3.8, -10.8), K(3.6, -8.8)]], LINEN, { folds: 2 });
  // her face: grey-green, still, beautiful; her eyes open red when she is angry
  R.visage(SKIN, { eye: ROSE, dark: DARK, lips: ROSE, brow: THORN, nose: 0.05, gaunt: 0.5, jaw: 0.95, ear: false, shut: P.mouth <= 0.5, glow: P.mouth > 0.5 });
  for (let i = 0; i < 3; i++) R.dot(F(1.6 + (i % 2) * 0.3, 0.9 + i * 0.8), ROSE, 0.35 - i * 0.08); // she weeps sap
  f.next();
  f.tube([F(2.6, -3.7), F(0, -3.8), F(-2.4, -2.6), F(-3.2, 0), F(-2.4, 2.8), F(-0.2, 4)], 0.95 * k, 0.8 * k, LINEN); // the wimple's rolled edge
  // the crown: a double hoop of thorns, gilded, spikes standing out of it
  for (const [y, bias] of [[-4.6, 0], [-3.6, 0.1]] as V[]) {
    f.bias += bias;
    f.next();
    f.tube([F(-4.4, y + 1), F(-2, y - 0.2), F(1, y - 0.3), F(4, y + 0.7)], 0.7 * k, 0.6 * k, THORN);
    f.bias -= bias;
  }
  for (let i = 0; i < 8; i++) {
    const q = F(-4.2 + i * 1.2, -4.8 - Math.sin((i / 7) * 3.1) * 0.8);
    R.limb(q, R.at(q, -128 + i * 11 + P.lean + P.head, i % 2 ? 2 : 3.6), 0.55, 0.12, i % 2 ? THORN : GOLD);
  }
  // near arm: a wide sleeve, and out of it the briar
  R.sleeve('N', HABIT, SKIN, 4.2, { trim: GOLD, dark: DARK });
  const curl = (1 - P.b) * 26, seg = 3.5 + P.b * 3, lash: V[] = [J.handN];
  let ang = P.a + P.lean;
  for (let i = 0; i < 12; i++) {
    lash.push(R.at(lash[i], ang + Math.sin(i * 1.3 + P.sway) * 6 * (1 - P.b * 0.6), seg));
    ang += curl * (i % 4 > 1 ? 0.7 : 1) + P.sway * 3;
  }
  briar(lash, 1.5, 0.45, 6);
  rose(lash[12], 1.4 + P.c * 0.7, ang);
  rose(lash[6], 0.8 + P.c * 0.5, ang + 80);
  // roses on her shoulders and at her breast
  briar([R.at(J.shF, -90, 1.6), R.at(J.shN, -80, 2.6), R.at(J.shN, 160, 2.6)], 0.8, 0.6);
  rose(R.at(J.shF, -70, 2.6), 1.1 + P.c * 1, -40);
  rose(R.at(J.shN, 170, 2.4), 1 + P.c * 0.9, 160);
  rose(R.at(J.shN, -140, 2.2), 1.3 + P.c * 0.9);
  return { f, head: J.head };
}

const draw = (P: Pose) => abbess(P).f.resolve({ rim: RIM, contour: 0.1 });

const idle = (t: number): Pose => pose(BASE, { breath: 0.5 + wave(t) * 0.5, oy: wave(t) * 0.6, head: wave(t, 0.2) * 3, a: 70 + wave(t, 0.1) * 6, b: 0.15 + wave(t, 0.3) * 0.06, c: 0.4 + wave(t) * 0.1, sway: wave(t, 0.3) * 0.5 });
const walk = (t: number): Pose => pose(BASE, { lean: 6 + wave(t) * 2, oy: Math.abs(wave(t)) * -1.6, head: -2 + wave(t, 0.2) * 3, a: 60 + wave(t) * 8, b: 0.2, c: 0.6, sway: wave(t * 2) * 0.9, mouth: 1 });
const lash = keyed(BASE, [
  [0, {}],
  [0.3, { an1: -150, an2: -170, a: -160, b: 0.5, lean: -12, head: -8, mouth: 1, c: 0.8 }],
  [0.5, { an1: -156, an2: -178, a: -170, b: 0.6, lean: -14, head: -10, mouth: 1, c: 0.8 }],
  [0.62, { an1: -10, an2: 0, a: 2, b: 1, lean: 18, head: 6, mouth: 1, c: 1, ox: 3 }],
  [0.8, { an1: 0, an2: 6, a: 6, b: 1, lean: 16, head: 6, mouth: 1, c: 1, ox: 3 }],
  [1, {}],
]);
const cast = (t: number): Pose => pose(BASE, { lean: -6 + wave(t) * 1.5, head: -14 + wave(t, 0.2) * 3, an1: -40 + wave(t) * 5, an2: -70, af1: -130 + wave(t) * 5, af2: -100, a: -80 + wave(t, 0.2) * 14, b: 0.5, c: 1, mouth: 1, oy: wave(t) * 1.2, sway: wave(t, 0.3) * 0.8 });
/** Cut off from her roots: bowed over, the roses shut, the briar slack on the floor. */
const stun = (t: number): Pose => pose(BASE, { lean: 40 + wave(t) * 3, head: 30 + wave(t, 0.2) * 4, an1: 88, an2: 92, af1: 84, af2: 90, a: 60, b: 0.9, c: 0, oy: 2, sway: -0.5 });

export function buildAbbessSheet(): SheetBuilder {
  const C = ABBESS_CELL, b = new SheetBuilder(C.w, C.h, C.ax, C.ay);
  bake(b, 'idle', 8, idle, draw);
  bake(b, 'walk', 8, walk, draw);
  bake(b, 'lash', 12, lash, draw, false);
  bake(b, 'cast', 8, cast, draw);
  bake(b, 'stun', 6, stun, draw);
  return b;
}

export function abbessPortrait(angry: boolean): PixelCanvas {
  return bust((cell) => abbess(pose(BASE, { mouth: angry ? 1 : 0, head: angry ? -6 : 4, c: angry ? 0.4 : 0.1, an1: 100, an2: 100, af1: 100, af2: 100, a: 100, b: 0.1 }), cell, 3.6), RIM);
}

/** 48x56, centered: `heart` (2, beating), `dead`, `wall` (2, a column of briar), `curtain` (whole, burnt), `patch` (thorns on the floor). */
export function buildGlasshouseProps(): SheetBuilder {
  const b = new SheetBuilder(48, 56, 24, 28);
  const heart = (beat: number, dead = false) => {
    const f = new FormCanvas(48, 56), m = dead ? THORN : ROSE, r = 8 + beat;
    for (const [dx, dy] of [[-12, -10], [12, -11], [-10, 12], [11, 12]]) f.limb(24, 28, 24 + dx, 28 + dy, 2, 0.6, THORN); // roots holding it
    f.next();
    f.ball(20, 26, r * 0.72, r * 0.8, m);
    f.ball(28, 26, r * 0.72, r * 0.8, m);
    f.limb(24, 28, 24, 37 + beat, r * 0.66, 1, m);
    f.next();
    f.tube([[22, 19], [21, 15], [23, 12]], 2, 1.3, m); // the vessels cut short, and veins over it
    f.tube([[27, 19], [29, 14]], 1.7, 1.2, m);
    for (const [x0, y0, x1, y1] of [[23, 20, 20, 28], [20, 28, 23, 35], [27, 21, 29, 29], [20, 27, 15, 29]]) f.groove(x0, y0, x1, y1, dead ? -0.3 : -0.24);
    if (!dead) f.groove(17, 22, 19, 20, 0.3);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) f.stroke(24 + s * (9 + i * 2), 24 + i * 6, 24 + s * (13 + i), 22 + i * 7, THORN, 0.8); // thorns round it
    if (dead) for (const x of [19, 27]) f.groove(x, 20, x + 2, 36, -0.3);
    return f.resolve({ rim: RIM });
  };
  b.add('heart', heart(0), heart(1.6));
  b.add('dead', heart(-1.5, true));
  const briar = (shift: number, burnt = false) => {
    const f = new FormCanvas(48, 56), m = burnt ? DARK : THORN;
    for (let i = 0; i < 4; i++) {
      const x = 8 + i * 10.5;
      f.next();
      for (let y = 0; y < 56; y += 14) {
        const x0 = x + Math.sin((y + shift * 9 + i * 20) * 0.11) * 5, x1 = x + Math.sin((y + 14 + shift * 9 + i * 20) * 0.11) * 5;
        if (burnt && (y + i * 14) % 28) continue;
        f.limb(x0, y, x1, y + 14, 3, 3, m);
        f.stroke(x0, y + 4, x0 + (i % 2 ? 6 : -6), y + 1, m, 0.8);
        f.stroke(x1, y + 11, x1 + (i % 2 ? -6 : 6), y + 8, m, 0.8);
      }
    }
    if (!burnt) for (const [x, y] of [[12, 12], [34, 30], [20, 46]]) {
      f.next();
      f.ball(x + shift, y, 3.4, 3.4, ROSE);
    }
    return f.resolve({ rim: RIM });
  };
  b.add('wall', briar(0), briar(1));
  b.add('curtain', briar(0.5), briar(0.5, true));
  const patch = new FormCanvas(48, 56);
  for (let i = 0; i < 7; i++) {
    patch.next();
    patch.limb(6 + i * 6, 54, 4 + i * 6 + (i % 3) * 3, 40 - (i % 2) * 5, 2, 0.3, THORN);
  }
  b.add('patch', patch.resolve({ rim: RIM }));
  return b;
}
