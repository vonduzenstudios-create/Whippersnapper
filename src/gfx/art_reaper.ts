// The Harvest Reaper: a scarecrow in a ragged coat and a wide hat, a stitched sack for a face,
// straw at every cuff, a lantern at his belt and a scythe as long as he is tall.
// Puppet channels: `a` = the scythe's angle, `b` = how hot his eyes and lantern burn (0..1).
import { SheetBuilder, PixelCanvas, hex } from './pixel';
import { FormCanvas, made, ramp, strand } from './form';
import { Rig, Build, Cell, Pose, STAND, V, DEG, keyed, bake, wave, pose, bust } from './puppet';

export const REAPER_CELL: Cell = { w: 200, h: 150, ax: 100, ay: 138 };
const BUILD: Build = { k: 1.5, torso: 12, hipR: 3.6, chestR: 5, neck: 2, headR: 4.2, arm: [10, 10, 1.9, 1.4], leg: [10.5, 10.5, 2.3, 1.6], foot: 3.6, shoulder: 1.6, hipW: 1 };

const SACK = made('cloth', '#22160e', '#48321c', '#785a30', '#a6844a', '#ccb074', '#ecd8a0');
const COAT = made('cloth', '#07060c', '#120f1c', '#201b2e', '#322a42', '#4a3e58', '#6a5a74');
const LINING = made('cloth', '#1c0408', '#3e0a10', '#66141a', '#8e2824');
const TROUS = made('cloth', '#0e0a08', '#201814', '#382a20', '#52402e', '#6c563e');
const RUST = ramp('#2c0c06', '#6a2410', '#a8481c', '#d88038');
const IRON = made('metal', '#08080e', '#1a1a24', '#343442', '#5a5a6c', '#8c8ca0');
const STRAW = ramp('#5a3c08', '#9a7010', '#d0a428', '#f4d858');
const BLADE = made('metal', '#14161e', '#343a4c', '#6a7488', '#aab4c4', '#eef2f8');
const WOOD = made('wood', '#1a0e08', '#3a2212', '#5e3c20', '#825a34');
const EMBER = ramp('#7a1c08', '#f06010', '#ffc040', '#fff8c0');
const DARK = ramp('#040206', '#120a10');
const RIM = hex('#d05a40');

const BASE: Pose = pose(STAND, { an1: 60, an2: 0, af1: 30, af2: -30, a: -74, b: 0.5 });

export function reaper(P: Pose, cell: Cell = REAPER_CELL, k = BUILD.k): { f: FormCanvas; head: V } {
  const f = new FormCanvas(cell.w, cell.h);
  const R = new Rig(f, P, { ...BUILD, k }, cell), J = R.J;
  const F = (x: number, y: number) => R.face(x, y), K = (x: number, y: number) => R.body(x, y);
  /** Straw bursting out of a cuff: stiff stalks at odd angles, a few bent. */
  const tuft = (p: V, ang: number, n = 6, long = 1) => {
    f.next();
    for (let i = 0; i < n; i++) {
      const a = ang + (i - (n - 1) / 2) * 17 + P.sway * 10, l = (2.6 + ((i * 7) % 4) * 0.7) * long, m = R.at(p, a, l * 0.6);
      R.stroke(p, m, STRAW, 0.35 + ((i * 3) % 4) * 0.16);
      R.stroke(m, R.at(m, a + (i % 2 ? 24 : -14), l * 0.5), STRAW, 0.6 + (i % 3) * 0.18);
    }
  };
  /** A coat sleeve on a stick of an arm: patched, frayed open at the wrist, a hand of twigs. */
  const arm = (side: 'N' | 'F') => {
    const [sh, el, h, fore] = side === 'N' ? [J.shN, J.elN, J.handN, P.an2 + P.lean] : [J.shF, J.elF, J.handF, P.af2 + P.lean];
    f.shade(sh, el, 4 * k, -0.18);
    f.next();
    for (let i = 0; i < 4; i++) {
      const a = fore - 34 + i * 22, m = R.at(h, a, 1.9);
      R.limb(h, m, 0.5, 0.42, WOOD);
      R.limb(m, R.at(m, a + 26, 1.7), 0.4, 0.2, WOOD);
    }
    tuft(R.beside(el, h, 0.9), fore, 6);
    f.next();
    R.limb(sh, el, 2.2, 1.8, COAT);
    R.limb(el, R.beside(el, h, 0.84), 1.8, 2.5, COAT, 0.9);
    for (const s of [-1.6, 0, 1.6]) R.stroke(R.beside(el, h, 0.8, s), R.beside(el, h, 0.98, s * 1.2), COAT, 0.4 + s * 0.1, 1.6); // frayed
    R.groove(R.beside(el, h, 0.02, -1.8), R.beside(el, h, 0.12, 1.2), -0.2);
    f.next();
    const pt = R.beside(sh, el, 0.72); // an elbow patch in sacking, big stitches round it
    R.ball(pt, 1.3, 1.1, SACK, fore);
    for (const a of [30, 120, 210, 300]) R.stroke(R.at(pt, a, 0.9), R.at(pt, a, 1.9), STRAW, 0.7);
  };
  const leg = (side: 'N' | 'F') => {
    R.leg(side, TROUS, COAT);
    const [kn, ft] = side === 'N' ? [J.kneeN, J.footN] : [J.kneeF, J.footF];
    tuft(R.beside(kn, ft, 0.86), 95, 5, 0.7);
    f.next();
    R.limb(R.beside(kn, ft, 0.8, -1.8), R.beside(kn, ft, 0.8, 1.8), 0.5, 0.5, STRAW); // tied at the ankle with twine
  };
  R.dim(-0.18, () => {
    leg('F');
    arm('F');
  });
  // the coat: a torn skirt of it trailing behind, lined in old blood red
  R.robe(COAT, 15, 7.2, 4, 6, { rag: 4, lining: LINING, x: -1.2 });
  leg('N');
  R.torso(COAT, SACK);
  // the coat's front, open over a sacking chest with the straw coming out of it
  f.next();
  f.poly([K(1, -11.5), K(4.6, -11), K(4.2, -4), K(3.4, 0), K(1.6, 0)], SACK, (x, y) => 0.5 + ((x * 3 + y) % 4) * 0.06);
  for (let i = 0; i < 4; i++) R.stroke(K(2 + (i % 2) * 0.4, -9.4 + i * 2.4), K(3.8, -9.8 + i * 2.4), DARK, 0.4);
  tuft(K(3.4, -3), 10, 5, 0.8);
  f.next();
  f.poly([K(-0.6, -12.4), K(2.4, -11.6), K(2.2, -7), K(1.4, 0), K(-0.4, 0.6)], COAT, 0.62); // lapels
  R.stroke(K(2.4, -11.4), K(1.6, -0.6), COAT, 0.95);
  f.next();
  R.limb(K(-4, -1.4), K(4.4, -1.8), 0.9, 0.9, STRAW);
  for (let i = 0; i < 6; i++) R.groove(K(-3.6 + i * 1.5, -2.3), K(-3 + i * 1.5, -0.8), -0.25); // a rope for a belt
  f.tube(strand(K(3.4, -1), 96 + P.sway * 26, 4, 1.6 * k, 0, 10, P.sway * 0.2), 0.55 * k, 0.4 * k, STRAW);
  // shreds of a cape over the shoulders
  f.next();
  const cape: V[][] = [];
  for (let i = 0; i <= 8; i++) {
    const u = i / 8, root = K(-3.4 + u * 6.6, -12.6 - Math.sin(u * 3.14) * 1), len = 5.4 + (i % 2) * 3 - u * 1.5;
    cape.push([root, R.at(root, 130 - u * 70 + P.lean + P.sway * 18, len * 0.5), R.at(R.at(root, 130 - u * 70 + P.lean + P.sway * 18, len * 0.5), 100 - u * 20 + P.sway * 40, len * 0.6)]);
  }
  f.cloth(cape, COAT, { folds: 5, lining: LINING });
  // the lantern at his hip: an iron cage with the fire in it
  const lan = K(4 - P.sway * 1.4, 4);
  R.stroke(K(3.4, -1.4), [lan[0], lan[1] - 2.6 * k], WOOD, 0.5);
  f.next();
  R.ball(lan, 1.9, 2.4, EMBER, 0, 0.4);
  f.disc(lan[0], lan[1] + 0.4 * k, (0.8 + P.b * 0.5) * k, EMBER, 0.6 + P.b * 0.4);
  f.next();
  for (const s of [-1.9, 0, 1.9]) R.stroke([lan[0] + s * k, lan[1] - 2 * k], [lan[0] + s * k * 0.9, lan[1] + 2 * k], IRON, 0.5);
  R.limb([lan[0] - 1.8 * k, lan[1] - 2.4 * k], [lan[0] + 1.8 * k, lan[1] - 2.4 * k], 0.6, 0.6, IRON);
  R.limb([lan[0] - 1.8 * k, lan[1] + 2.4 * k], [lan[0] + 1.8 * k, lan[1] + 2.4 * k], 0.6, 0.6, IRON);
  // the head: a sack tied at the neck, lumpy, with a face burnt into it
  tuft(F(-0.4, 4.6), 100, 7, 1);
  f.next();
  R.ball(F(-0.2, -0.2), 4.4, 4.3, SACK, P.lean + P.head);
  R.limb(F(0.8, 1.2), F(1.6, 3.2 + P.mouth * 0.6), 3, 2.1, SACK);
  R.groove(F(-3.4, -2), F(-1.8, 3.6), -0.18);
  R.groove(F(-2.4, -2), F(-1, 3.6), 0.1);
  R.stroke(F(-0.8, -3.6), F(-1.6, 3), DARK, 0.4); // the seam down his cheek
  for (let i = 0; i < 4; i++) R.stroke(F(-2 , -2.4 + i * 1.5), F(-0.4, -2 + i * 1.5), STRAW, 0.5);
  f.next();
  // eyes: slashes burnt through, slanted, with embers behind; a mouth of ragged teeth
  f.poly([F(0.2, -1.6), F(2.1, -0.6), F(1.8, 0.6), F(0.6, 0.2)], DARK, 0.15);
  f.poly([F(2.9, -0.5), F(4.2, -1.3), F(4, 0.2), F(3, 0.5)], DARK, 0.15);
  f.disc(...F(1.3, -0.3), 0.55 * k, EMBER, 0.2 + P.b * 0.75);
  R.dot(F(3.5, -0.3), EMBER, 0.15 + P.b * 0.8);
  const m = 0.6 + Math.max(0, P.mouth) * 1.5;
  f.poly([F(0, 1.2), F(1.4, 1.9), F(2.8, 1.7), F(4.2, 1), F(3.6, 1.8 + m), F(1.6, 2.2 + m)], DARK, 0.1);
  if (P.mouth > 0.4) R.stroke(F(1.4, 2.4 + m * 0.4), F(3.4, 2 + m * 0.4), EMBER, 0.3 + P.b * 0.3);
  for (let i = 0; i < 4; i++) R.stroke(F(0.8 + i * 0.9, 1.4), F(0.9 + i * 0.9, 2.2 + m * 0.5), SACK, 0.85);
  // the hat: a wide brim that droops, a tall crooked crown with a fold in it
  tuft(F(-2.8, -2.4), 160, 5, 1.1);
  f.next();
  const brim = P.sway * 1.2;
  f.tube([F(-8.6, -0.4 + brim), F(-5.4, -2.3), F(0, -3.2), F(5.4, -3), F(8.8, -1 - brim * 0.5)], 0.9 * k, 0.7 * k, COAT);
  f.tube([F(-6.4, -2.2), F(0, -3.6), F(6, -3)], 1.3 * k, 1.1 * k, COAT);
  f.next();
  const bendy = strand(F(-0.2, -3.6), -96 + P.lean + P.head, 6, 1.8 * k, -58 - P.sway * 22, 0);
  f.tube(bendy, 3.7 * k, 0.5 * k, COAT);
  R.groove(R.at(bendy[2], 20, 2.8), R.at(bendy[2], 170, 2.8), -0.24);
  R.groove(R.at(bendy[3], 0, 2.2), R.at(bendy[3], 150, 2.2), 0.14);
  f.next();
  R.limb(F(-3.8, -4.4), F(3.6, -4.8), 0.75, 0.75, RUST); // a band, and a crow's feather in it
  f.tube([F(-2.4, -4.6), F(-4.4 - P.sway, -7), F(-5.4 - P.sway * 2, -10)], 0.9 * k, 0.2 * k, DARK);
  // the scythe: a long bent snath with two grips, a blade that curves down and back
  f.next();
  const ux = Math.cos(P.a * DEG), uy = Math.sin(P.a * DEG), o = J.handN;
  const al = (d: number, side = 0): V => [o[0] + (ux * d - uy * side) * k, o[1] + (uy * d + ux * side) * k];
  f.tube([al(-15, 0.6), al(-8, -0.3), al(4, 0), al(16, 0.6), al(31, -0.6)], 0.85 * k, 0.8 * k, WOOD);
  for (const d of [-6, 8]) R.limb(al(d), al(d + 1, -2.4), 0.6, 0.55, WOOD);
  for (let i = 0; i < 3; i++) R.stroke(al(26 + i * 1.6, -1), al(26.6 + i * 1.6, 1), RUST, 0.7);
  f.next();
  // the blade's back is black iron, its belly ground bright
  const spine: V[] = [al(31.6, -1), al(32.4, 3.4), al(30.6, 9), al(26.6, 14.6), al(20.4, 19), al(12, 21.6), al(5, 21.4)];
  const edge: V[] = [al(5, 21.4), al(12, 19.6), al(18.8, 16.2), al(24, 11.6), al(27.4, 6.4), al(28.6, 1)];
  f.poly([...spine, ...edge], BLADE, (x, y) => { // how far across the blade from the spine, by distance from a circle round its middle
    const px = ((x - o[0]) * ux + (y - o[1]) * uy) / k - 10, py = ((x - o[0]) * -uy + (y - o[1]) * ux) / k + 1;
    return 0.98 - (Math.hypot(px, py) - 17) * 0.14;
  });
  for (let i = 0; i + 1 < edge.length; i++) R.stroke(edge[i], edge[i + 1], BLADE, 1);
  for (let i = 0; i + 1 < spine.length; i++) R.stroke(spine[i], spine[i + 1], BLADE, 0.16);
  for (const d of [0.3, 0.55]) R.groove(al(30 - d * 8, 6 + d * 12), al(28 - d * 8, 4 + d * 12), -0.24); // nicks
  R.ball(al(30.4, 0), 1.6, 1.5, IRON);
  arm('N');
  return { f, head: J.head };
}

const draw = (P: Pose) => reaper(P).f.resolve({ rim: RIM, contour: 0.12 });

const idle = (t: number): Pose => pose(BASE, { breath: 0.5 + wave(t) * 0.5, oy: wave(t) * 0.6, head: wave(t, 0.2) * 3, a: -74 + wave(t, 0.1) * 2, sway: wave(t, 0.3) * 0.5, b: 0.5 + wave(t * 2) * 0.2 });
const walk = (t: number): Pose => {
  const s = wave(t), c = wave(t, 0.25);
  return pose(BASE, { ln1: 92 + s * 26, ln2: 100 + s * 16 + Math.max(0, c) * 22, lf1: 92 - s * 26, lf2: 100 - s * 16 + Math.max(0, -c) * 22, lean: 9, oy: Math.abs(c) * -1.4, head: 6 - c * 3, an1: 64 - s * 5, a: -66 + s * 4, b: 0.7 });
};
/** Lost her: the scythe on his shoulder, the head swinging slowly from side to side. */
const search = (t: number): Pose => pose(BASE, { an1: -30, an2: -100, af1: 96, af2: 80, a: -160, lean: 6 + wave(t) * 3, head: wave(t) * 20, ln1: 98, lf1: 82, oy: wave(t * 2) * 0.5, b: 0.3 + Math.max(0, wave(t)) * 0.3 });
const reap = keyed(BASE, [
  [0, {}],
  [0.3, { an1: -150, an2: -120, af1: -120, af2: -90, a: -200, lean: -12, head: -8, ln1: 106, lf1: 76, mouth: 1, b: 1 }],
  [0.5, { an1: -156, an2: -126, af1: -124, af2: -94, a: -208, lean: -14, head: -10, ln1: 108, lf1: 74, mouth: 1, b: 1 }],
  [0.68, { an1: 10, an2: 20, af1: 4, af2: 14, a: 30, lean: 24, head: 10, ln1: 116, ln2: 98, lf1: 60, lf2: 102, ox: 6, mouth: 1, b: 1 }],
  [0.82, { an1: 60, an2: 96, af1: 50, af2: 80, a: 110, lean: 20, head: 8, ln1: 114, ln2: 98, lf1: 62, lf2: 102, ox: 6, mouth: 1, b: 0.8 }],
  [1, {}],
]);
const hurl = keyed(BASE, [
  [0, {}],
  [0.4, { af1: 200, af2: 240, lean: -12, head: -6, an1: 70, an2: 20, mouth: 1, b: 1 }],
  [0.6, { af1: -10, af2: -4, lean: 18, head: 6, an1: 80, an2: 40, ox: 3, mouth: 1, b: 1 }],
  [1, { af1: 0, af2: 6, lean: 12, an1: 76, an2: 30 }],
]);
const whirl = (t: number): Pose => pose(BASE, { an1: wave(t) > 0 ? 0 : 180, an2: wave(t) > 0 ? 0 : 180, af1: wave(t) > 0 ? 180 : 0, af2: wave(t) > 0 ? 180 : 0, a: wave(t) > 0 ? 6 : 174, lean: wave(t, 0.25) * 10, head: wave(t) * 12, ln1: 100, lf1: 80, oy: -1, mouth: 1, b: 1, sway: wave(t) * 1.2 });
const stun = (t: number): Pose => pose(BASE, { lean: -14 + wave(t) * 5, head: -22 + wave(t, 0.2) * 8, an1: -40 + wave(t) * 30, an2: -80, af1: 150 - wave(t) * 30, af2: 120, a: 100, ln1: 104 + wave(t) * 6, lf1: 76 - wave(t) * 6, ox: wave(t) * 2, mouth: 1, b: 0.15 });

export function buildReaperSheet(): SheetBuilder {
  const C = REAPER_CELL, b = new SheetBuilder(C.w, C.h, C.ax, C.ay);
  bake(b, 'idle', 8, idle, draw);
  bake(b, 'walk', 8, walk, draw);
  bake(b, 'search', 8, search, draw);
  bake(b, 'reap', 12, reap, draw, false);
  bake(b, 'hurl', 8, hurl, draw, false);
  bake(b, 'whirl', 6, whirl, draw);
  bake(b, 'stun', 6, stun, draw);
  return b;
}

export function reaperPortrait(angry: boolean): PixelCanvas {
  return bust((cell) => reaper(pose(BASE, { mouth: angry ? 1 : 0, head: angry ? -6 : 4, b: angry ? 1 : 0.4, an1: 100, an2: 100, af1: 100, af2: 100, a: 80 }), cell, 3.5), RIM);
}

/** 24x56, anchored bottom middle: `tall` (6 frames of wheat swaying) and `stub`. */
export function buildFieldProps(): SheetBuilder {
  const b = new SheetBuilder(24, 56, 12, 56);
  const stalks = (bend: number, cut: boolean) => {
    const p = new PixelCanvas(24, 56);
    for (let i = 0; i < 7; i++) {
      const x = 2 + i * 3.2, h = cut ? 5 + (i % 3) * 2 : 34 + ((i * 7) % 9);
      const tipX = x + bend * (cut ? 0 : 5 + (i % 3)) + ((i % 2) - 0.5) * 2;
      p.line(x, 56, tipX, 56 - h, hex(i % 2 ? '#7a5a10' : '#a07c18'));
      if (!cut) {
        p.line(tipX, 56 - h, tipX + bend * 1.5, 56 - h - 8, hex(i % 2 ? '#d0a428' : '#e8c444'), 2);
        p.set(tipX + bend * 1.5, 56 - h - 9, hex('#f4d858'));
      }
    }
    return p;
  };
  b.add('tall', ...Array.from({ length: 6 }, (_, i) => stalks(Math.sin((i / 6) * Math.PI * 2), false)));
  b.add('stub', stalks(0, true));
  return b;
}

/** His thrown sickle (24x24, centered): four quarter turns. */
export function buildSickle(): SheetBuilder {
  const b = new SheetBuilder(24, 24, 12, 12);
  b.add('sickle', ...[0, 1, 2, 3].map((q) => {
    const p = new PixelCanvas(24, 24), a = (q * Math.PI) / 2, cx = 12, cy = 12;
    for (let s = 0; s <= 20; s++) {
      const t = a + (s / 20) * Math.PI * 1.25;
      p.circle(cx + Math.cos(t) * 8, cy + Math.sin(t) * 8, 1.4 - s * 0.03, hex(s % 4 < 2 ? '#aab4c4' : '#eef2f8'));
    }
    p.line(cx + Math.cos(a) * 8, cy + Math.sin(a) * 8, cx + Math.cos(a - 0.5) * 3, cy + Math.sin(a - 0.5) * 3, hex('#825a34'), 2);
    p.outline(hex('#14161e'));
    return p;
  }));
  return b;
}

/** The harvest moon (112x112, centered): huge, low and red. */
export function buildMoon(): SheetBuilder {
  const b = new SheetBuilder(112, 112, 56, 56), p = new PixelCanvas(112, 112);
  const RED = ['#2a080e', '#4e1014', '#7c1c1a', '#a42c22', '#c4442e', '#dc6440', '#ee8c5c'].map((c) => hex(c));
  const craters = [[40, 40, 9], [66, 52, 12], [48, 74, 7], [78, 30, 5], [30, 62, 5], [70, 78, 6], [54, 24, 4], [86, 58, 4], [36, 84, 3], [58, 40, 3]];
  const seas = [[44, 54, 20], [70, 40, 15], [62, 70, 17], [34, 34, 10]];
  for (let y = 0; y < 112; y++)
    for (let x = 0; x < 112; x++) {
      const d = Math.hypot(x - 56, y - 56);
      if (d > 54) continue;
      const z = Math.sqrt(1 - (d / 55) ** 2);
      let l = 0.2 + 0.62 * (z * 0.62 - (x - 56) / 200 - (y - 56) / 170 + 0.16);
      for (const [cx, cy, r] of seas) l -= 0.13 * Math.max(0, 1 - (Math.hypot(x - cx, y - cy) + Math.sin(x * 0.5) * 2 + Math.cos(y * 0.43) * 2) / r) ** 0.5;
      for (const [cx, cy, r] of craters) {
        const q = Math.hypot(x - cx, y - cy) / r;
        if (q < 1) l += -0.1 + (q > 0.72 ? ((x - cx + y - cy) / r) * 0.12 : ((cx - x + cy - y) / r) * 0.05);
      }
      const v = l * 9.6 + ((x + y) % 2) * 0.3; // a touch of dither between the bands
      p.set(x, y, RED[Math.max(0, Math.min(6, Math.floor(v)))]);
    }
  b.add('moon', p);
  return b;
}
