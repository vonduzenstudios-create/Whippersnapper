// Lady Marrow: a life-size porcelain dancer on strings, ball joints at knee and elbow, a
// cracked cheek, a bladed fan in each hand. And the white-gloved hands of whoever works her.
// Puppet channels: `a` = how far the fans are open (0..1), `b` = how far the skirt flares (0..1).
import { SheetBuilder, PixelCanvas, hex } from './pixel';
import { FormCanvas, Ramp, made, ramp, strand } from './form';
import { Rig, Build, Cell, Pose, STAND, V, keyed, bake, wave, pose, bust } from './puppet';

export const MARIONETTE_CELL: Cell = { w: 168, h: 156, ax: 84, ay: 144 };
const BUILD: Build = { k: 1.4, torso: 10, hipR: 3, chestR: 3.8, neck: 2.6, headR: 4.3, arm: [8, 8, 1.5, 1.1], leg: [10.5, 10.5, 2, 1.3], foot: 3.4, shoulder: 1.1, hipW: 0.8 };

const PORCELAIN = ramp('#3c3454', '#6e6484', '#a094ac', '#ccc0c8', '#ece2dc', '#fffaf2');
const DRESS = made('cloth', '#1c0818', '#3c1028', '#641a3a', '#8e2c4c', '#b84e64', '#dc8a8c');
const LACE = ramp('#5a5068', '#9a90a0', '#cec6cc', '#f0eae8');
const HAIR = ramp('#08060e', '#14101e', '#241c34', '#3c3052');
const JOINT = ramp('#2a1a10', '#5a3a1c', '#8c6430', '#bc9450');
const BLADE = made('metal', '#20243a', '#4a5474', '#8c98b4', '#d8e0f0');
const RED = ramp('#4a0a14', '#9a1826', '#d83a3a');
const INK = ramp('#08040c', '#1c1420');
const RIM = hex('#b89ae0');

const BASE: Pose = pose(STAND, { an1: 120, an2: 70, af1: 60, af2: 20, ln1: 96, ln2: 92, lf1: 86, lf2: 92, air: 3 });

export function marionette(P: Pose, cell: Cell = MARIONETTE_CELL, k = BUILD.k): { f: FormCanvas; head: V } {
  const f = new FormCanvas(cell.w, cell.h);
  const R = new Rig(f, P, { ...BUILD, k }, cell), J = R.J;
  const F = (x: number, y: number) => R.face(x, y), K = (x: number, y: number) => R.body(x, y);
  /** A fan of blades in a hand, opening round the direction the forearm points: leaves, a gilt rib to each, honed tips. */
  const fan = (hand: V, fore: number) => {
    const spread = 5 + P.a * 16, n = 6;
    f.next();
    for (let i = 0; i < n; i++) {
      const a = fore + P.lean + (i - (n - 1) / 2) * spread, w = spread * 0.62;
      f.poly([hand, R.at(hand, a - w, 7.4), R.at(hand, a, 9), R.at(hand, a + w, 7.4)], BLADE, 0.34 + (i % 2) * 0.2);
      R.stroke(R.at(hand, a - w, 7.6), R.at(hand, a, 9.2), BLADE, 1);
      R.stroke(R.at(hand, a, 9.2), R.at(hand, a + w, 7.6), BLADE, 0.8);
      R.stroke(hand, R.at(hand, a, 6.4), JOINT, 0.75);
    }
    R.ball(hand, 1.1, 1.1, JOINT);
  };
  /** A doll's limb: two turned pieces of porcelain with a dark gap and a brass ball between them, and a painted band. */
  const pieces = (a: V, b: V, c: V, r0: number, r1: number) => {
    const m = (r0 + r1) / 2;
    f.next();
    R.ball(b, r0 * 0.7, r0 * 0.7, JOINT);
    f.next();
    R.muscle(a, R.beside(a, b, 0.88), r0, r0 * 1.05, m * 0.8, PORCELAIN, 0.35);
    f.next();
    R.muscle(R.beside(b, c, 0.13), R.beside(b, c, 0.95), m * 0.82, m * 1.02, r1 * 0.8, PORCELAIN, 0.3);
    R.stroke(R.beside(a, b, 0.72, -m), R.beside(a, b, 0.72, m), DRESS, 0.6);
  };
  const leg = (hip: V, knee: V, foot: V, shin: number) => {
    pieces(hip, knee, foot, 2.1, 1.3);
    f.next();
    const toe = R.at(foot, P.air > 0.5 ? shin - 18 : 0, 3.6); // she stands on her points
    R.limb(foot, toe, 1.3, 0.55, RED);
    for (const s of [0.3, 0.62]) R.stroke(R.beside(foot, knee, s * 0.5, -1.4), R.beside(foot, knee, s * 0.5 + 0.1, 1.4), RED, 0.55); // ribbons up the shin
  };
  const armOf = (sh: V, el: V, hand: V) => {
    pieces(sh, el, hand, 1.55, 1.1);
    f.next();
    R.ball(hand, 1.2, 1.1, PORCELAIN);
  };
  R.dim(-0.16, () => {
    leg(J.hipF, J.kneeF, J.footF, P.lf2);
    fan(J.handF, P.af2);
    armOf(J.shF, J.elF, J.handF);
  });
  // two long ribbons from the bow in her hair, trailing behind the motion
  f.next();
  for (const s of [0, 1]) f.tube(strand(F(-4.4, -2), 118 + s * 22 + P.sway * 46, 7, 2 * k, -24, 26, P.head / 40 + s * 0.3 + P.sway * 0.2), 0.95 * k, 0.4 * k, RED);
  // bodice: a stiff corset laced up the front, piped in lace
  R.torso(DRESS, PORCELAIN);
  f.plate([K(-3.4, -9.4), K(3.6, -9.8), K(4.4, -6.6), K(2.9, -0.6), K(-2.7, -0.4), K(-3.8, -5.6)], DRESS, 1.1, LACE);
  R.groove(K(-1.6, -9), K(-1.2, -1), -0.16);
  for (let i = 0; i < 4; i++) {
    R.stroke(K(1.2, -8.4 + i * 2), K(3, -7.4 + i * 2), JOINT, 0.9);
    R.stroke(K(3, -8.4 + i * 2), K(1.2, -7.4 + i * 2), JOINT, 0.6);
  }
  f.next();
  R.limb(J.chest, J.neck, 1.4, 1.2, PORCELAIN);
  R.ball(R.at(J.neck, 90 + P.lean, 0.4), 1.1, 0.9, JOINT); // the joint her head turns on
  f.next();
  for (let i = 0; i < 6; i++) R.ball(K(-2.9 + i * 1.25, -10.2 + Math.sin((i / 5) * 3.14) * 1.1), 0.95, 0.9, LACE); // a ruff
  // the skirt: a tutu, net under silk, lifting and opening as she spins
  const p = J.pelvis, petal = (n: number, len: number, wide: number, mat: Ramp, trim: Ramp) => {
    const st: V[][] = [];
    for (let i = 0; i <= n; i++) {
      const u = (i / n) * 2 - 1, a = 90 - u * (30 + P.b * 54) * wide - P.sway * 10 + P.lean * 0.5, root: V = [p[0] + u * 2.9 * k, p[1] - 1.2 * k];
      const l = len + (i % 2) * 0.9;
      st.push([root, R.at(root, a, l * 0.4), R.at(R.at(root, a, l * 0.7), 90, l * 0.05), R.at(R.at(root, a, l), 90, l * (0.16 - P.b * 0.1))]);
    }
    f.next();
    f.cloth(st, mat, { folds: n * 0.75, trim, trimAt: 0.86, lining: LACE });
  };
  petal(10, 10, 1.15, LACE, LACE);
  leg(J.hipN, J.kneeN, J.footN, P.ln2);
  petal(8, 8.2, 1, DRESS, LACE);
  f.next();
  R.limb(K(-2.8, -0.7), K(3, -0.9), 0.75, 0.75, JOINT); // a gilt girdle
  // the head: hair behind, a painted face, the crack across her cheek with the dark showing through
  f.next();
  R.ball(F(-3.8, -3.4), 2.9, 2.7, HAIR, P.lean + P.head);
  R.ball(F(-4.6, -4.4), 1.5, 1.4, HAIR);
  for (const s of [-1, 1]) R.limb(F(-3.6, -1.4), F(-4.8 + s, -1.4 + s * 1.9), 0.4, 1.1, RED); // the bow
  R.visage(PORCELAIN, { eye: RED, dark: INK, lips: RED, brow: HAIR, nose: 0.03, jaw: 0.94, glow: P.mouth > 0.5, ear: false });
  R.dot(F(1.6, 1.3), RED, 0.55); // painted cheeks
  R.dot(F(3.6, 1.2), RED, 0.5);
  if (k > 2) R.ball(F(1.5, 1.4), 0.7, 0.5, RED, 0, 0.3);
  for (const [a, b] of [[[0.2, -2.6], [0.8, -0.2]], [[0.8, -0.2], [-0.1, 1.2]], [[-0.1, 1.2], [0.6, 3]], [[0.4, 0.6], [1.3, 2.2]]] as [V, V][]) R.stroke(F(...a), F(...b), INK, 0.35);
  // hair: parted, drawn back, a curl by the ear
  f.next();
  R.ball(F(-1.2, -2.5), 3.9, 2.8, HAIR, P.lean + P.head - 16);
  R.limb(F(-0.6, -4), F(3.2, -3), 1.2, 0.6, HAIR);
  R.limb(F(-2, -1.4), F(-1.7, 1.6), 0.9, 0.3, HAIR);
  R.groove(F(-3.8, -3.6), F(0.6, -4.8), 0.2);
  R.groove(F(-3.4, -2.2), F(1.6, -3.8), 0.14);
  f.next();
  for (let i = 0; i < 4; i++) R.dot(F(-2.2 + i * 1.5, -4.2 - Math.sin(i) * 0.5), JOINT, 0.95); // pins
  fan(J.handN, P.an2);
  armOf(J.shN, J.elN, J.handN);
  f.next();
  R.ball(R.at(J.shN, 40, 0.3), 2.4, 2.1, DRESS, P.lean); // a puffed sleeve, gathered in lace
  R.groove(R.at(J.shN, -100, 1.8), R.at(J.shN, 60, 1.8), -0.2);
  R.groove(R.at(J.shN, -50, 1.8), R.at(J.shN, 90, 1.8), 0.14);
  R.stroke(R.at(J.shN, P.an1 + P.lean - 50, 2.2), R.at(J.shN, P.an1 + P.lean + 50, 2.2), LACE, 0.85, 1.4);
  return { f, head: J.head };
}

const draw = (P: Pose) => marionette(P).f.resolve({ rim: RIM, contour: 0.1 });

const idle = (t: number): Pose => pose(BASE, { air: 3 + wave(t) * 1.4, head: 6 + wave(t, 0.2) * 5, an1: 120 + wave(t, 0.15) * 6, an2: 74 + wave(t, 0.3) * 8, af2: 20 + wave(t, 0.25) * 8, ln2: 94 + wave(t, 0.3) * 5, lf2: 92 + wave(t, 0.4) * 5, lean: wave(t, 0.1) * 2, a: 0.25, b: 0.1 });
const dance = (t: number): Pose => {
  const s = wave(t);
  return pose(BASE, { air: 2 + Math.abs(s) * 3, ln1: 92 + s * 18, ln2: 96 + s * 10 + Math.max(0, s) * 16, lf1: 90 - s * 18, lf2: 94 - s * 10 + Math.max(0, -s) * 16, an1: -70 + s * 12, an2: -110, af1: -100 - s * 12, af2: -70, head: s * 6, lean: 4 + s * 2, a: 0.6, b: 0.35 + Math.abs(s) * 0.2 });
};
const spin = (t: number): Pose => pose(BASE, { air: 4, an1: 176 + wave(t) * 14, an2: 184 + wave(t, 0.1) * 18, af1: 4 - wave(t) * 14, af2: -4 - wave(t, 0.1) * 18, lf1: 24, lf2: 128, ln1: 92, ln2: 90, head: wave(t) * 10, lean: wave(t, 0.25) * 4, a: 1, b: 1, mouth: 1 });
const rise = keyed(BASE, [
  [0, {}],
  [1, { air: 8, an1: -84, an2: -96, af1: -100, af2: -88, head: -22, lean: -6, ln1: 98, ln2: 96, lf1: 92, lf2: 100, a: 0.2, b: 0, mouth: 1 }],
]);
const kick = keyed(BASE, [
  [0, { air: 8, an1: -84, an2: -96, af1: -100, af2: -88, head: -22, lean: -6 }],
  [1, { air: 6, lean: -34, ln1: 34, ln2: 34, lf1: -8, lf2: 112, an1: 190, an2: 210, af1: 160, af2: 190, head: 26, a: 1, b: 0.8, mouth: 1 }],
]);
const curtsey = keyed(BASE, [
  [0, {}],
  [0.35, { air: 0, lean: 40, head: 22, an1: 150, an2: 176, af1: 30, af2: 8, ln1: 112, ln2: 74, lf1: 62, lf2: 110, a: 0.6, b: 0.5 }],
  [0.6, { air: 0, lean: 44, head: 26, an1: 156, an2: 180, af1: 26, af2: 4, ln1: 114, ln2: 72, lf1: 60, lf2: 112, a: 1, b: 0.5, mouth: 1 }],
  [0.8, { air: 1, lean: 22, head: -4, an1: 8, an2: -2, af1: -6, af2: -12, ln1: 132, ln2: 120, lf1: 58, lf2: 104, ox: 9, a: 1, b: 0.7, mouth: 1 }],
  [1, { air: 1, lean: 20, head: -4, an1: 10, an2: 0, af1: -4, af2: -10, ln1: 130, ln2: 118, lf1: 60, lf2: 104, ox: 9, a: 1, b: 0.6, mouth: 1 }],
]);
const heap = (t: number): Pose => pose(BASE, { air: 0, lean: 52 + wave(t) * 2, head: 38 + wave(t, 0.2) * 4, an1: 100, an2: 60 + wave(t, 0.3) * 4, af1: 84, af2: 30, ln1: 12, ln2: 6, lf1: -4, lf2: 24, a: 0, b: 0.2 });
const held = (t: number): Pose => pose(BASE, { air: 6, an1: -86, an2: -92, af1: -94, af2: -88, head: 20 + wave(t) * 6, lean: wave(t) * 5, ln1: 96 + wave(t, 0.2) * 6, ln2: 100 + wave(t, 0.3) * 8, lf1: 88 + wave(t, 0.25) * 6, lf2: 96 + wave(t, 0.35) * 8, a: 0.3, b: 0.15 });

export function buildMarionetteSheet(): SheetBuilder {
  const C = MARIONETTE_CELL, b = new SheetBuilder(C.w, C.h, C.ax, C.ay);
  bake(b, 'idle', 8, idle, draw);
  bake(b, 'dance', 8, dance, draw);
  bake(b, 'spin', 8, spin, draw);
  bake(b, 'rise', 5, rise, draw, false);
  bake(b, 'kick', 4, kick, draw, false);
  bake(b, 'curtsey', 10, curtsey, draw, false);
  bake(b, 'stun', 6, heap, draw);
  bake(b, 'held', 8, held, draw);
  return b;
}

export function marionettePortrait(angry: boolean): PixelCanvas {
  return bust((cell) => marionette(pose(BASE, { air: 0, mouth: angry ? 1 : 0, head: angry ? -4 : 8, an1: 100, an2: 100, af1: 100, af2: 100, a: 0 }), cell, 3.7), RIM);
}

// ---------------------------------------------------------------- the puppeteer's hands, and the stage

const GLOVE = ramp('#3a3448', '#6c6478', '#a49cac', '#d4ccd4', '#f6f0f0');
const CUFF = ramp('#14060e', '#32101e', '#5a1a30', '#842a44');

/** One gloved hand, fingers down. `curl` 0 = open, 1 = a fist; `spread` fans the fingers; `flat` lays it on the floor. */
function hand(curl: number, spread: number, wig = 0): PixelCanvas {
  const f = new FormCanvas(120, 120);
  f.cloth([[[42, -2], [44, 12], [43, 27]], [[60, -2], [60, 12], [60, 29]], [[78, -2], [76, 12], [77, 27]]], CUFF, { folds: 3 }); // the sleeve, running up out of the cell
  f.next();
  f.limb(47, 25, 73, 25, 4.6, 4.6, GLOVE, 0.8); // the shirt cuff, a gold link in it
  f.ball(60, 25, 2.4, 2.4, JOINT);
  f.next();
  f.limb(60, 30, 60, 38, 11, 15, GLOVE);
  f.ball(60, 46, 21, 18, GLOVE);
  for (let i = 0; i < 3; i++) { // three stitched darts down the back of the glove
    f.groove(47 + i * 12, 34, 45 + i * 14, 57, -0.2);
    f.groove(48 + i * 12, 34, 46 + i * 14, 57, 0.12);
  }
  for (let i = 0; i < 4; i++) {
    const long = [0.86, 1.04, 1, 0.8][i], bx = 43 + i * 11.4, by = 59 + [0, 2, 2, -1][i];
    const deg = 90 - (i - 1.5) * (4 + spread * 8) + Math.sin(wig + i) * 4 * (1 - curl), a = deg * (Math.PI / 180);
    const pts: V[] = [[bx, by]], bend = curl * 58 + Math.sin(wig * 1 + i * 0.8) * 5; // three bones, folding under as it closes
    for (let j = 0; j < 3; j++) {
      const l = [14, 11, 8][j] * long * Math.max(0.24, Math.cos(((bend * j) * Math.PI) / 180) * (1 - curl * 0.35));
      pts.push([pts[j][0] + Math.cos(a) * l, pts[j][1] + Math.sin(a) * l]);
    }
    f.shade(pts[0], pts[3], 7, -0.12);
    f.next();
    f.ball(bx, by, 6, 5.6, GLOVE); // the knuckle
    f.tube(pts, 5.4, 4, GLOVE);
    for (let j = 1; j < 3; j++) f.groove(pts[j][0] - 4, pts[j][1], pts[j][0] + 4, pts[j][1], -0.16);
    f.groove(pts[0][0] - 1, pts[0][1] + 3, pts[2][0] - 1, pts[2][1], 0.1);
  }
  // the thumb comes across the palm as the hand closes
  const ta = (152 - curl * 84) * (Math.PI / 180), t1: V = [41, 47], t2: V = [41 + Math.cos(ta) * 11, 47 + Math.sin(ta) * 11 + curl * 6], t3: V = [t2[0] + Math.cos(ta - 0.35) * 9, t2[1] + Math.sin(ta - 0.35) * 9];
  f.shade(t1, t3, 8, -0.14);
  f.next();
  f.ball(43, 47, 7.4, 8, GLOVE);
  f.tube([t1, t2, t3], 6, 4, GLOVE);
  f.groove(t2[0] - 2, t2[1] - 4, t2[0] + 2, t2[1] + 4, -0.16);
  return f.resolve({ rim: RIM, contour: 0.12 });
}

/** 120x120, centered on the palm: `open` (8, fingers idling), `fist` (2), `grip` (2, holding her strings). */
export function buildHandSheet(): SheetBuilder {
  const b = new SheetBuilder(120, 120, 60, 46);
  b.add('open', ...Array.from({ length: 8 }, (_, i) => hand(0.08, 0.7, (i / 8) * Math.PI * 2)));
  b.add('fist', hand(0.85, 0), hand(1, 0));
  b.add('grip', hand(0.6, 0.2, 0), hand(0.66, 0.2, 2));
  return b;
}

/** 48x56, centered: `bag` (a sandbag on its rope), and 96x224 `curtain` is its own sheet. */
export function buildStageProps(): SheetBuilder {
  const b = new SheetBuilder(48, 56, 24, 30);
  const SACK = made('cloth', '#2a2014', '#5a4628', '#8a7040', '#b89c60', '#dcc890');
  const f = new FormCanvas(48, 56);
  f.limb(24, 0, 24, 14, 1.4, 1.4, JOINT);
  f.ball(24, 34, 15, 18, SACK);
  f.limb(15, 16, 33, 16, 3, 3, JOINT, 0.8);
  f.ball(24, 12, 5, 4, SACK);
  for (let i = 0; i < 4; i++) f.groove(13 + i * 6, 24, 15 + i * 6, 48, i % 2 ? -0.14 : 0.1);
  f.plate([[26, 32], [35, 31], [36, 40], [27, 42]], SACK, 0.6); // a patch, tacked on
  for (const [x, y] of [[27, 33], [34, 32], [35, 39], [28, 41]]) f.dot(x, y, JOINT, 0.2);
  f.next();
  for (const y of [15, 17, 19]) f.limb(17, y, 31, y - 0.6, 1.1, 1.1, JOINT, 0.8); // rope wound round the neck
  b.add('bag', f.resolve({ rim: RIM }));
  return b;
}

/** A stage curtain (96x240, anchored top middle), drawn flat: heavy red folds and a gold fringe. */
export function buildCurtain(): SheetBuilder {
  const b = new SheetBuilder(96, 240, 48, 0), p = new PixelCanvas(96, 240);
  const cols = ['#2a0810', '#4a0e1a', '#6e1626', '#8e2030', '#6e1626', '#4a0e1a'];
  for (let x = 0; x < 96; x++) {
    const fold = cols[Math.floor(((x + Math.sin(x * 0.4) * 2) / 8) % cols.length)];
    const len = 214 + Math.sin(x * 0.3) * 6 - Math.abs(x - 48) * 0.3;
    for (let y = 0; y < len; y++) p.set(x, y, hex(fold));
    for (let y = Math.floor(len); y < len + 5; y++) p.set(x, y, hex(x % 3 ? '#c89638' : '#7c4e16'));
  }
  b.add('curtain', p);
  return b;
}
