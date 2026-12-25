// The Bell-Mother, a jointed puppet (0.20.0, remade in 0.38.0): a harpy queen in the rags of a
// bell-ringer's habit, a halo of feathers behind a bronze circlet, the great wings of a night
// bird, a girdle of hand bells, and the cut ropes of her tower still knotted at her wrists.
//
// She is not drawn frame by frame. She has a skeleton (spine, neck, two arms, two bird legs,
// and two wings of three bones each) and a `Pose` that says where every joint is. `harpy()`
// draws one pose with the form-shading tools in form.ts; the animations at the bottom are
// just poses computed from a clock, so a wing beat can have as many in-betweens as we like
// and everything that hangs off her (hair, rags, ropes, legs, feather tips) lags behind the motion.
// Everything faces right.
import { SheetBuilder, hex } from './pixel';
import { FormCanvas, made, ramp, Ramp, strand } from './form';
import { hash2 } from '../core/util';

export const BM_CELL = { w: 248, h: 200, ax: 124, ay: 104 };
const DEG = Math.PI / 180;
/** Her body is drawn in small units; this is how many pixels one of them is. */
const K = 1.42;
type V = [number, number];

// Each material, deep shadow to highlight. Shadows lean toward violet, lights toward warm.
const SKIN = ramp('#38254a', '#5e4672', '#8a7094', '#b498b8', '#d6bfd2', '#efe0e8', '#fffaf6');
const PLUME = ramp('#080512', '#120c22', '#1f1636', '#30244e', '#46376c', '#63548e', '#8b7db4'); // body feathers
const FLIGHT = ramp('#080612', '#110d22', '#1c1838', '#2a2852', '#3d416f', '#5a6590', '#8696b8'); // wing feathers, blue-black
const ASH = ramp('#2c2638', '#4e465e', '#7c7290', '#aba2b4', '#d6ccd4', '#f4ecec'); // the pale tips of her feathers
const HAIR = ramp('#0a0614', '#180f28', '#2a1c42', '#44306a', '#684e94', '#9880c0');
const RAG = made('cloth', '#12060f', '#28101f', '#451b31', '#672c44', '#8c4358', '#b46a74'); // the habit, wine-dark
const LINING = ramp('#0c0510', '#1a0c1a', '#2c1628', '#40223a');
const SCALE = made('scales', '#241814', '#4a3522', '#7c6034', '#ac8c4c', '#d8bc78', '#f4e4b0'); // shins and toes
const BONE = ramp('#3a3040', '#6e6470', '#a8a090', '#d8d0b8', '#fbf8ec'); // claws and talons
const BRONZE = made('metal', '#200e08', '#4a260e', '#7e4a18', '#b27c2c', '#e0b452', '#fff2b4');
const ROPE = ramp('#3a2a1c', '#6a5030', '#9c7e4c', '#ccb07c');
const BLOOD = ramp('#2c060c', '#5c0e16', '#96202a');
const DARK = ramp('#08040a', '#1a0a14', '#5a1626', '#a83440'); // eye socket, lips, mouth
const GOLD = ramp('#8a4c08', '#f0b020', '#fff08a', '#ffffff'); // her eyes

/**
 * Her face, drawn by hand three quarters on, one letter a pixel (see FormCanvas.stamp):
 * a-e skin from shadow to light, k lash and brow, m eye shadow, g/G gold, l/L lips, t fang.
 */
const FACE = {
  calm: [
    '...ddeeedd...',
    '..ddeeeeeed..',
    '.cddeeeeeeed.',
    '.cdkkddeedkk.',
    '.cckkkkdekkkk',
    '.ccmkgGkdkgGm',
    '.ccdmgkmdmkgm',
    '.bccdmmdedmm.',
    '.bccddddeedd.',
    '..bccddddecd.',
    '..bbcddcbbd..',
    '...bcclLLLd..',
    '...bbcdlldc..',
    '....bbcddc...',
    '......bcc....',
  ],
  cry: [
    '...ddeeedd...',
    '..ddeeeeeed..',
    '.ckkdeeeeekk.',
    '.cdkkkddekkk.',
    '.ccmmkkdekkmm',
    '.ccmgGGkdkGGm',
    '.ccdmkkmdmkkm',
    '.bccdmddedmd.',
    '.bccddddeedd.',
    '..bcclLLLLld.',
    '..bbcltkktl..',
    '..bbclkkkkl..',
    '...bclkkkkl..',
    '...bbcltkl...',
    '....bbclld...',
    '.....bbcc....',
  ],
  shut: [
    '...ddeeedd...',
    '..ddeeeeeed..',
    '.cddeeeeeeed.',
    '.cdkddeeeedk.',
    '.ccdkkdedekk.',
    '.ccdddddddddd',
    '.ccmkkkddkkkm',
    '.bccdmmdedmm.',
    '.bccddddeedd.',
    '..bccddddecd.',
    '..bbcddcbbd..',
    '...bclLLLLd..',
    '...bclkkklc..',
    '....bblllc...',
    '......bcc....',
  ],
};
const FACE_KEY: Record<string, [Ramp, number]> = {
  a: [SKIN, 0.2], b: [SKIN, 0.36], c: [SKIN, 0.52], d: [SKIN, 0.68], e: [SKIN, 0.82],
  k: [DARK, 0.1], m: [HAIR, 0.55], g: [GOLD, 0.4], G: [GOLD, 0.7], l: [DARK, 0.6], L: [DARK, 0.9], t: [BONE, 0.99],
};

interface Wing {
  /** +1 reaches to screen right, -1 to screen left. */
  dir: number;
  /** Bone angles in degrees from the horizontal, pointing outward: upper arm, forearm, hand. Negative is up. */
  a1: number;
  a2: number;
  a3: number;
  /** How far the feathers are blown off their rest angle (degrees; positive = dragged upward). */
  bend: number;
}

export interface Pose {
  near: Wing;
  far: Wing;
  /** Body pitch in degrees (positive leans her forward) and where her chest sits in the cell. */
  lean: number;
  ox: number;
  oy: number;
  /** Arm angles in the body's frame, degrees: 0 = straight ahead, 90 = down. [upper arm, forearm]. */
  armN: [number, number];
  armF: [number, number];
  /** Legs: thigh and shin angles (same convention), and how open the talons are (0 curled, 1 spread). */
  legs: [number, number];
  toes: number;
  /** Head tilt in degrees (negative = thrown back), jaw 0..1, eyes open. */
  head: number;
  mouth: number;
  eyes: boolean;
  /** Chest swell 0..1 and how far hair, tail and bell hang off true (-1..1). */
  breath: number;
  sway: number;
  /** The way loose cloth and rope stream, in screen degrees (90 = hangs down). */
  wind?: number;
  /** The loop's clock, for the ripple in hair and rags (set by `cycle`). */
  clock?: number;
  /** Nothing is drawn below this cell row (the floor she lies on). */
  floor?: number;
}

const lerp = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/**
 * One feather: a blade from `base`, `len` long, bowed by `bow` degrees, darker at the root,
 * its quill catching the light, its tip pale as ash (`tip` = how much of it). Some are notched.
 */
function feather(f: FormCanvas, base: V, ang: number, len: number, wide: number, r: Ramp, tip = 0.14, bow = 0, seed = 0) {
  const b = (bow * DEG) / 2, mid: V = [base[0] + Math.cos(ang - b * 0.4) * len * 0.55, base[1] + Math.sin(ang - b * 0.4) * len * 0.55];
  const end: V = [mid[0] + Math.cos(ang + b) * len * 0.45, mid[1] + Math.sin(ang + b) * len * 0.45];
  f.next();
  f.limb(base[0], base[1], mid[0], mid[1], wide * 0.6, wide * 1.04, r, 0.6, (t) => -0.44 + t * 0.2);
  f.limb(mid[0], mid[1], end[0], end[1], wide * 1.04, wide * 0.62, r, 0.6, (t) => -0.24 + t * 0.12);
  if (tip > 0) {
    const from = lerp(mid, end, Math.max(0, 1 - tip * 2.2));
    f.limb(from[0], from[1], end[0], end[1], wide * 0.94, wide * 0.6, ASH, 0.6, (t) => -0.34 + t * 0.16);
  }
  f.groove(base[0], base[1], mid[0], mid[1], 0.16); // the quill
  f.groove(mid[0], mid[1], end[0], end[1], 0.16);
  if (len > 12 && seed > 0.45) {
    // a split in the vane
    const at = lerp(mid, end, seed * 0.7), px = -Math.sin(ang) * wide, py = Math.cos(ang) * wide;
    f.groove(at[0], at[1], at[0] + px * 1.2, at[1] + py * 1.2, -0.34);
  }
}

/**
 * A wing: three bones from the shoulder, flight feathers hanging from them (short at the body,
 * longest on the hand, their tips spread like fingers), three rows of coverts over their roots,
 * then the arm of the wing itself.
 */
function wing(f: FormCanvas, root: V, w: Wing, size: number, seed: number) {
  const seg = (p: V, a: number, len: number): V => [p[0] + w.dir * Math.cos(a * DEG) * len * size, p[1] + Math.sin(a * DEG) * len * size];
  const E = seg(root, w.a1, 16), W = seg(E, w.a2, 17), T = seg(W, w.a3, 14);
  // a feather's direction: `off` degrees round from its bone toward the trailing edge
  const dir = (bone: number, off: number, along: number) => {
    const a = (bone + off - w.bend * (0.35 + 0.65 * along)) * DEG;
    return Math.atan2(Math.sin(a), w.dir * Math.cos(a));
  };
  interface F { base: V; ang: number; len: number; wide: number; along: number; rnd: number }
  const flight: F[] = [], coverts: F[] = [];
  const row = (a: V, b: V, bone: number, n: number, off0: number, off1: number, len0: number, len1: number, at0: number, at1: number) => {
    for (let k = 0; k < n; k++) {
      const s = (k + 0.5) / n, along = at0 + (at1 - at0) * s;
      const ragged = hash2(k, n, seed);
      if (ragged < 0.06 && along < 0.9) continue; // a feather long since lost
      const base = lerp(a, b, s), ang = dir(bone, off0 + (off1 - off0) * s, along);
      const len = (len0 + (len1 - len0) * Math.sin(s * Math.PI * 0.5)) * (0.88 + hash2(k, seed, n) * 0.2) * size;
      flight.push({ base, ang, len, wide: (2.4 + along * 0.7) * size, along, rnd: ragged });
      coverts.push({ base, ang, len: len * 0.46, wide: 2.3 * size, along, rnd: ragged });
    }
  };
  row(root, E, w.a1, 5, 112, 100, 13, 19, 0, 0.25); // tertials, at the body
  row(E, W, w.a2, 8, 98, 82, 20, 26, 0.25, 0.6); // secondaries
  row(W, T, w.a3, 9, 76, 8, 28, 40, 0.6, 1); // primaries, fanning round to the tip
  // outermost first, so each feather tucks under its inner neighbor
  for (let i = flight.length - 1; i >= 0; i--) {
    const q = flight[i];
    feather(f, q.base, q.ang, q.len, q.wide, FLIGHT, 0.1 + q.along * 0.1, w.dir * (10 - w.bend * 0.7) * (0.4 + q.along), q.rnd);
  }
  // the arm of the wing: feathered, thick at the shoulder, a bone claw at the wrist
  f.next();
  const dark = () => -0.14;
  f.limb(root[0], root[1], E[0], E[1], 4.6 * size, 3.6 * size, PLUME, 1, dark);
  f.limb(E[0], E[1], W[0], W[1], 3.6 * size, 2.7 * size, PLUME, 1, dark);
  f.limb(W[0], W[1], T[0], T[1], 2.7 * size, 1.2 * size, PLUME, 1, dark);
  // rows of coverts lap over the roots of the flight feathers, lighter toward the leading edge
  for (const [part, lift, tip, mat] of [[1, -0.02, 0.1, FLIGHT], [0.66, 0.1, 0, PLUME], [0.36, 0.22, 0, PLUME]] as [number, number, number, Ramp][])
    for (let i = coverts.length - 1; i >= 0; i--) {
      const q = coverts[i], off = part < 0.9 && i % 2 ? 0.8 : 0;
      f.bias += lift;
      feather(f, [q.base[0], q.base[1] + off], q.ang, q.len * part, q.wide, mat, tip, w.dir * 8);
      f.bias -= lift;
    }
  // the leading edge, scaled with tiny feathers, and the claw
  f.next();
  f.limb(root[0], root[1] - 1, E[0], E[1], 2.6 * size, 1.9 * size, PLUME);
  f.limb(E[0], E[1], W[0], W[1], 1.9 * size, 1.5 * size, PLUME);
  f.limb(W[0], W[1], T[0], T[1], 1.5 * size, 0.7 * size, PLUME);
  const c1 = seg(W, w.a2 - 62, 5), c2 = seg(c1, w.a2 - 10, 3.4);
  f.next();
  f.limb(W[0], W[1], c1[0], c1[1], 1.5, 1.1, BONE);
  f.limb(c1[0], c1[1], c2[0], c2[1], 1.1, 0.3, BONE);
}

/** A bronze bell hanging from `p`, `r` its mouth's half width, swung by `a` radians. */
function bell(f: FormCanvas, p: V, r: number, a: number) {
  const at = (x: number, y: number): V => [p[0] + (x * Math.cos(a) - y * Math.sin(a)) * r, p[1] + (x * Math.sin(a) + y * Math.cos(a)) * r];
  f.next();
  f.ball(...at(0, 2.5), r * 0.3, r * 0.34, BRONZE); // clapper
  f.next();
  f.limb(...at(0, 0.7), ...at(0, 1.5), r * 0.6, r * 0.74, BRONZE);
  f.limb(...at(-0.62, 2.05), ...at(0.62, 2.05), r * 0.36, r * 0.36, BRONZE); // the lip
  if (r > 2) {
    f.groove(...at(-0.9, 1.72), ...at(0.9, 1.72), -0.3);
    f.groove(...at(-0.7, 0.8), ...at(0.7, 0.8), -0.2);
  }
  f.ball(...at(0, 0.05), r * 0.26, r * 0.26, BRONZE); // the loop it hangs by
}

/** Draw her in one pose. */
export function harpy(P: Pose): FormCanvas {
  const f = new FormCanvas(BM_CELL.w, BM_CELL.h);
  if (P.floor !== undefined) f.clipY = P.floor;
  const lean = P.lean * DEG, cl = Math.cos(lean), sl = Math.sin(lean);
  // body space (origin mid-chest, x forward, y down) to the cell
  const B = (x: number, y: number): V => [BM_CELL.ax + P.ox + (x * cl - y * sl) * K, BM_CELL.ay + P.oy + (x * sl + y * cl) * K];
  // a point `len` from `p` along a body-space angle (degrees)
  const reach = (p: V, a: number, len: number): V => [p[0] + Math.cos(a * DEG + lean) * len * K, p[1] + Math.sin(a * DEG + lean) * len * K];
  const limb = (a: V, b: V, r0: number, r1: number, r: Ramp, flat = 1) => f.limb(a[0], a[1], b[0], b[1], r0 * K, r1 * K, r, flat);
  const ball = (x: number, y: number, rx: number, ry: number, r: Ramp, flat = 1) => {
    const c = B(x, y);
    f.ball(c[0], c[1], rx * K, ry * K, r, lean, flat);
  };
  const sway = P.sway, swell = P.breath, clock = P.clock || 0;
  const wind = P.wind ?? 90 + P.lean * 0.4 + sway * 16; // which way loose things stream

  // ── wings, behind everything: the far one first and dimmer
  f.bias = -0.16;
  wing(f, B(4, -11), P.far, 1.06, 11);
  f.bias = 0;
  wing(f, B(-4.5, -10.5), P.near, 1.16, 5);

  // ── tail: a fan of long feathers behind her hips
  for (let k = 0; k < 7; k++) {
    const a = (108 + k * 9 + sway * 9) * DEG + lean;
    feather(f, B(-3, 8), a, (20 + (k % 2) * 3 + (k === 3 ? 4 : 0)) * K, 2.9, FLIGHT, 0.16, -10 - sway * 14, hash2(k, 3));
  }

  // ── a leg: plumed thigh, bare scaled shin, four hooked toes
  const leg = (hip: V, dim: number, fwd: number) => {
    const hock = reach(hip, P.legs[0] - fwd, 12), ankle = reach(hock, P.legs[1] - fwd * 0.5, 11);
    f.bias = dim;
    f.next();
    limb(hock, ankle, 1.9, 1.5, SCALE);
    const spur = reach(lerp(hock, ankle, 0.72), P.legs[1] + 110, 3);
    f.stroke(...lerp(hock, ankle, 0.72), ...spur, BONE, 0.8 + dim);
    const open = P.toes;
    for (const [off, len] of [[165, 3.6], [-36, 6], [0, 7], [36, 6]] as V[]) {
      const a = P.legs[1] - 55 + off * (0.5 + open * 0.5);
      const knuckle = reach(ankle, a, len * 0.55), toe = reach(knuckle, a + 24 - open * 14, len * 0.5), tip = reach(toe, a + 78 - open * 30, 3.4);
      f.next();
      limb(ankle, knuckle, 1.05, 0.95, SCALE);
      limb(knuckle, toe, 0.95, 0.75, SCALE);
      limb(toe, tip, 0.8, 0.2, BONE);
    }
    // the thigh over it, clothed in feathers down to a ragged cuff at the hock
    for (let k = 0; k < 4; k++) feather(f, lerp(hip, hock, 0.78), (P.legs[0] - fwd - 30 + k * 20) * DEG + lean, 5.4 * K, 1.7, PLUME, 0, 0);
    f.next();
    f.bias = dim - 0.12;
    limb(hip, hock, 5, 2.6, PLUME);
    f.bias = dim;
    for (let k = 0; k < 6; k++) {
      const q = lerp(hip, hock, 0.18 + k * 0.13), off = ((k % 3) - 1) * 2.6;
      const e: V = [q[0] + off + Math.cos((P.legs[0] - fwd) * DEG + lean) * 5, q[1] + Math.sin((P.legs[0] - fwd) * DEG + lean) * 5];
      f.groove(q[0] + off, q[1], e[0], e[1], k % 2 ? 0.2 : -0.18);
    }
    f.bias = 0;
  };
  // ── an arm: gaunt and long, a bell rope knotted at the wrist, a hand of hooked claws
  const arm = (sh: V, a: [number, number], dim: number, side: number) => {
    const el = reach(sh, a[0], 9.6), hand = reach(el, a[1], 9.6), wrist = lerp(el, hand, 0.84);
    f.bias = dim;
    // the rope's loose end, frayed and dark with old blood
    const rope = strand(wrist, wind + side * 8, 7, 3.4 * K, -sway * 20, 16, clock + side * 0.3);
    f.next();
    for (let i = 0; i < 7; i++) {
      f.stroke(...rope[i], ...rope[i + 1], i > 4 ? BLOOD : ROPE, 0.55, 2);
      f.dot(rope[i][0], rope[i][1], i > 4 ? BLOOD : ROPE, i % 2 ? 0.9 : 0.1); // its twist
    }
    for (const o of [-1.6, 0, 1.6]) f.stroke(...rope[7], rope[7][0] + o + Math.cos(wind * DEG) * 3, rope[7][1] + Math.sin(wind * DEG) * 3, BLOOD, 0.7);
    if (dim === 0) f.shade(sh, el, 4.6, -0.2), f.shade(el, hand, 4, -0.2);
    f.next();
    limb(sh, lerp(sh, el, 0.4), 2.3, 2.1, SKIN);
    limb(lerp(sh, el, 0.4), el, 2.1, 1.5, SKIN);
    limb(el, lerp(el, hand, 0.3), 1.5, 1.8, SKIN);
    limb(lerp(el, hand, 0.3), hand, 1.8, 1.1, SKIN);
    f.groove(...lerp(el, hand, 0.15), ...lerp(el, hand, 0.8), -0.12);
    // fingers: two joints each, ending in talons
    for (const off of [-40, -14, 12, 38]) {
      const m = reach(hand, a[1] + off, 2.8), e = reach(m, a[1] + off * 0.6 + 14, 2), t = reach(e, a[1] + off * 0.4 + 36, 2.4);
      f.next();
      limb(hand, m, 0.85, 0.62, SKIN);
      limb(m, e, 0.62, 0.55, SKIN);
      limb(e, t, 0.6, 0.15, BONE);
    }
    f.next();
    f.ball(hand[0], hand[1], 1.6 * K, 1.5 * K, SKIN);
    f.next();
    const n: V = [-(hand[1] - el[1]), hand[0] - el[0]], l = Math.hypot(...n) || 1;
    for (const t of [0.72, 0.84]) { // two turns of the knot
      const q = lerp(el, hand, t);
      f.limb(q[0] - (n[0] / l) * 2.2, q[1] - (n[1] / l) * 2.2, q[0] + (n[0] / l) * 2.2, q[1] + (n[1] / l) * 2.2, 1.1, 1.1, ROPE);
    }
    f.bias = 0;
  };
  /** A panel of her habit hanging from the waist between body-space x0 and x1, torn to points at the hem. */
  const panel = (x0: number, x1: number, y: number, len: number, n: number, spread: number, seed: number, dim: number) => {
    f.bias = dim;
    f.next();
    const strands = Array.from({ length: n }, (_, i) => {
      const u = i / (n - 1), rag = 0.6 + hash2(i, seed) * 0.45 + (i % 2) * 0.28;
      return strand(B(x0 + (x1 - x0) * u, y), wind + (0.5 - u) * spread, 6, (len * rag * K) / 6, -sway * 16, 12, clock + u * 0.35 + seed * 0.1);
    });
    f.cloth(strands, RAG, { folds: n * 0.8, lining: LINING, phase: seed });
    f.bias = 0;
  };

  leg(B(3, 9), -0.2, 10);
  arm(B(5, -11), P.armF, -0.14, 1);
  panel(-6.4, 5, 7, 24, 7, 30, 3, -0.2); // the back of the skirt

  // ── hair down her back: long locks that ripple behind the motion
  const tilt = P.head * DEG, ct = Math.cos(tilt), st = Math.sin(tilt);
  const H = (x: number, y: number): V => B(3 + x * ct - y * st, -18.5 + x * st + y * ct); // head space: origin at the neck
  const hrot = lean + tilt;
  for (let k = 0; k < 7; k++) {
    const l = strand(H(-3.4 + (k % 3) * 0.8, -7 + k * 0.7), wind + 34 - k * 5 + sway * 10, 8, (3.3 - (k % 3) * 0.4) * K, -14 - sway * 26, 13, clock + k * 0.13);
    f.next();
    f.tube(l, 2.5, 0.5, HAIR);
    for (let i = 1; i < 6; i++) f.groove(...l[i], ...l[i + 1], k % 2 ? 0.16 : 0.08);
  }

  // ── torso: ribcage, a narrow waist, the swell of the belly
  f.next();
  ball(1, -7, 6 + swell * 0.6, 7.2, SKIN);
  limb(B(0.6, -3), B(0.2, 6), 4.5, 5, SKIN);
  limb(B(1.5, -13), B(3, -18.5), 2.1, 1.8, SKIN); // neck
  f.groove(...B(-2, -12), ...B(3, -12.6), 0.16); // collarbones, the hollow of the throat
  f.groove(...B(4, -12.6), ...B(6.5, -11.8), 0.16);
  f.groove(...B(2.2, -13.4), ...B(3.4, -17), -0.2);
  f.groove(...B(3.4, -13.6), ...B(3.8, -15.5), -0.2);
  for (let k = 0; k < 4; k++) f.groove(...B(0.6, -1 + k * 1.5), ...B(4.8 - k * 0.2, -1.8 + k * 1.5), k % 2 ? 0.1 : -0.18); // ribs
  f.groove(...B(2.6, 2.4), ...B(2.4, 6), -0.16);

  // ── a bodice of small feathers over her breast, ragged along its lower edge
  f.next();
  f.bias = -0.1;
  ball(5.6, -6.6 - swell * 0.5, 3.2, 3.4, PLUME);
  ball(2.2, -6 - swell * 0.5, 4 + swell * 0.4, 3.8, PLUME);
  ball(-2.6, -6.5, 3.4, 4.4, PLUME);
  f.bias = 0;
  for (let r = 1; r >= 0; r--)
    for (let k = 0; k < 7; k++) {
      const b = B(-4.6 + k * 1.9 + r * 0.7, -5.4 - r * 2.6 + r * 0.4);
      f.bias = r * 0.08 - (k % 2) * 0.1;
      feather(f, b, 92 * DEG + lean + (k - 3) * 0.07, (r ? 3 : 4.4) * K, 1.5, PLUME, r ? 0 : 0.12);
    }
  f.bias = 0;

  // ── hips and the front of the habit, split so the near leg strides out of it
  f.next();
  ball(-0.2, 8.4, 6.4, 4.4, RAG);
  panel(1.8, 6.2, 8, 11, 4, 26, 5, -0.04);
  leg(B(-1.8, 9.5), 0, 0);
  panel(-6.8, -1.6, 7.4, 15, 5, 30, 8, 0.04);
  // the girdle: a rope, and hand bells taken from the ringers
  f.next();
  limb(B(-6.2, 6.2), B(0, 7.8), 0.9, 0.9, ROPE);
  limb(B(0, 7.8), B(6, 6.4), 0.9, 0.9, ROPE);
  for (let k = 0; k < 6; k++) f.dot(...B(-5.6 + k * 2.2, 6.5 + Math.sin((k / 5) * 3.14) * 1.2), ROPE, 0.1);
  for (const [x, y, r] of [[-4.6, 7.4, 1.8], [-0.8, 8.6, 2.1], [3.6, 7.8, 1.8]]) bell(f, B(x, y), r, (90 - wind) * DEG * 0.7 + Math.sin((clock + x * 0.1) * Math.PI * 2) * 0.24);

  // ── the bronze bell on a chain at her throat
  f.next();
  const hang = B(3.2 + sway * 1.1, -10.6);
  for (const [x, y] of [[-0.4, -13.4], [5.4, -13.2]]) {
    const a = B(x, y);
    f.stroke(...a, ...hang, BRONZE, 0.3);
    for (let i = 0; i < 3; i++) f.dot(...lerp(a, hang, i / 3), BRONZE, 0.95);
  }
  bell(f, hang, 3.2, (90 - wind) * DEG * 0.5);

  // ── head: it turns about the top of the neck. First the halo of feathers behind it
  for (let k = 0; k < 9; k++) {
    const a = (-176 + k * 15 + sway * 6) * DEG + hrot, mid = 1 - Math.abs(k - 4.4) / 6;
    feather(f, H(-0.8, -6.4), a, (11 + mid * 8 + (k % 2) * 2.4) * K, 2.1, k % 2 ? FLIGHT : PLUME, 0.13, (k - 4) * 4, hash2(k, 9));
  }
  f.next();
  { const c = H(-0.8, -5.8); f.ball(c[0], c[1], 5.6 * K, 5.4 * K, HAIR, hrot); } // the mass of her hair
  for (let k = 0; k < 4; k++) f.groove(...H(-0.4 - k * 1.3, -11 + k * 0.7), ...H(-3 - k * 0.9, -4 + k), k % 2 ? -0.16 : 0.16);
  f.stamp(P.mouth > 0.45 ? FACE.cry : P.eyes ? FACE.calm : FACE.shut, FACE_KEY, ...H(2.3, -4.8), 6, 7, hrot);
  if (!P.eyes && P.mouth > 0.45) { // screaming with her eyes shut
    f.next();
    for (const [x0, x1] of [[0.4, 2.6], [4.4, 6]]) f.stroke(...H(x0, -6), ...H(x1, -5.8), SKIN, 0.6, 2), f.stroke(...H(x0, -5.4), ...H(x1, -5), DARK, 0.1);
  }
  // hair parted over the brow, a lock falling past her cheek
  f.next();
  f.tube([H(2.2, -10.6), H(-0.6, -9.4), H(-2.4, -5.6), H(-2.2 - sway * 0.5, 0.4)], 1.9, 0.7, HAIR);
  f.groove(...H(0, -9.4), ...H(-1.8, -5.6), 0.2);
  f.next();
  f.tube([H(2.2, -10.8), H(5, -10), H(6.6, -7.4)], 1.7, 0.5, HAIR);
  f.groove(...H(2.8, -10.8), ...H(5.4, -9.4), 0.2);
  // the circlet: bronze, with three points like the crowns that bells hang from
  f.next();
  limb(H(-3, -9.6), H(2.4, -9.7), 0.75, 0.75, BRONZE);
  limb(H(2.4, -9.7), H(6.2, -8.6), 0.75, 0.6, BRONZE);
  for (const [x, y, l] of [[-0.8, -10, 2.8], [2.4, -10.2, 4], [5, -9.4, 2.8]]) limb(H(x, y), H(x + 0.2, y - l), 0.85, 0.2, BRONZE);
  f.next();
  f.dot(...H(2.4, -9.8), BLOOD, 0.95);
  f.dot(...H(3, -9.8), BLOOD, 0.7);

  // ── near arm, and a mantle of feathers on her near shoulder
  arm(B(-4, -11), P.armN, 0, -1);
  for (const [r, len] of [[1, 7], [0, 4.6]])
    for (let k = 0; k < 6; k++) feather(f, B(-7 + k * 1.3, -12.4 + r * 0.8), (118 - k * 9 + sway * 6) * DEG + lean, (len - Math.abs(k - 2.5) * 0.6) * K, 1.6, r ? FLIGHT : PLUME, r ? 0.16 : 0, 0);
  f.next();
  ball(-4.4, -12.4, 3.6, 2.4, PLUME);
  return f;
}

// ---------------------------------------------------------------- the animations

const TAU = Math.PI * 2;

/** The wing beat at phase t (0..1): a hard stroke down with the wing spread, then it folds at the wrist and lifts. */
function beat(t: number, dir: number, high = 0, reach = 1): Wing {
  const stroke = Math.cos(t * TAU); // 1 = raised, -1 = down
  const vel = Math.sin(t * TAU); // > 0 on the way down
  const down = Math.max(0, vel), fold = Math.max(0, -vel);
  const a1 = -8 - high - stroke * 46 * reach;
  const a2 = a1 - down * 14 + fold * 38;
  const a3 = a2 - down * 14 + fold * 26;
  return { dir, a1, a2, a3, bend: vel * 13 };
}

/** Hovering: the wing beat, with her body riding it and everything loose trailing behind. */
function flyPose(t: number): Pose {
  const late = (d: number) => Math.sin((t - d) * TAU);
  return {
    near: beat(t, -1),
    far: beat(t - 0.04, 1),
    lean: 6 + late(0.1) * 2,
    ox: 0,
    oy: Math.cos((t - 0.1) * TAU) * 2.5,
    armN: [118 + late(0.2) * 5, 74 + late(0.3) * 8],
    armF: [18 + late(0.2) * 4, -48 + late(0.3) * 7],
    legs: [62 + late(0.25) * 7, 122 + late(0.35) * 9],
    toes: 0.35,
    head: late(0.15) * 3,
    mouth: 0,
    eyes: true,
    breath: 0.5 + late(0.5) * 0.5,
    sway: late(0.3),
  };
}

/** Singing, casting, tolling: arms flung up, head back, mouth wide, a higher and shallower beat. */
function castPose(t: number): Pose {
  const late = (d: number) => Math.sin((t - d) * TAU);
  return {
    near: beat(t, -1, 22, 0.6),
    far: beat(t - 0.04, 1, 22, 0.6),
    lean: -6 + late(0.1) * 1.5,
    ox: 0,
    oy: Math.cos((t - 0.1) * TAU) * 1.5,
    armN: [-132 + late(0.2) * 4, -84 + late(0.3) * 6],
    armF: [-42 + late(0.2) * 4, -76 + late(0.3) * 6],
    legs: [80 + late(0.25) * 5, 104 + late(0.35) * 7],
    toes: 0.8,
    head: -16 + late(0.2) * 3,
    mouth: 0.8 + late(0) * 0.2,
    eyes: true,
    breath: 0.5 + late(0) * 0.5,
    sway: late(0.3) * 0.7,
  };
}

/** The swoop: flat out, wings swept back and shivering in the wind, claws leading. */
function divePose(t: number): Pose {
  const shiver = Math.sin(t * TAU);
  return {
    near: { dir: -1, a1: -28 + shiver * 3, a2: -12 + shiver * 4, a3: -2 + shiver * 5, bend: 10 + shiver * 6 },
    far: { dir: -1, a1: -62 - shiver * 3, a2: -44 - shiver * 4, a3: -30 - shiver * 5, bend: 10 - shiver * 6 },
    lean: 60,
    ox: 0,
    oy: 0,
    armN: [-28, -52 + shiver * 4],
    armF: [-46, -68 - shiver * 4],
    legs: [96, 78 + shiver * 4],
    toes: 1,
    head: -44,
    mouth: 1,
    eyes: true,
    breath: 0.5,
    sway: 0.5 + shiver * 0.2,
    wind: 186 + shiver * 4,
  };
}

/** Her voice broken, falling: wings torn upward by the air, limbs loose. */
function fallPose(t: number): Pose {
  const shiver = Math.sin(t * TAU);
  return {
    near: { dir: -1, a1: -62 + shiver * 4, a2: -76 + shiver * 6, a3: -84 + shiver * 8, bend: -14 },
    far: { dir: 1, a1: -58 - shiver * 4, a2: -74 - shiver * 6, a3: -86 - shiver * 8, bend: -14 },
    lean: -24,
    ox: 0,
    oy: 0,
    armN: [-150 + shiver * 6, -110],
    armF: [-60 - shiver * 6, -88],
    legs: [40, 96 + shiver * 6],
    toes: 1,
    head: 14,
    mouth: 1,
    eyes: false,
    breath: 0.5,
    sway: -0.6,
    wind: -158 + shiver * 6,
  };
}

/** Stunned: slumped on the floor (22 px under her center), wings spilled out either side, heaving for breath. */
function stunPose(t: number): Pose {
  const b = Math.sin(t * TAU);
  return {
    near: { dir: -1, a1: 14 - b * 2, a2: 30 - b * 2, a3: 4, bend: -20 },
    far: { dir: 1, a1: 10 - b * 2, a2: 32 - b * 2, a3: 4, bend: -20 },
    lean: 26 + b * 2,
    ox: -2,
    oy: 5 + b * 0.8,
    armN: [100, 62],
    armF: [70, 96],
    legs: [8, 172],
    toes: 0.2,
    head: 30 - b * 3,
    mouth: 0.5 + b * 0.3,
    eyes: false,
    breath: 0.5 + b * 0.5,
    sway: 0.2,
    floor: BM_CELL.ay + 21,
  };
}

const RIM = hex('#8aa0e0'); // moonlight from behind

export function buildBellMotherSheet(): SheetBuilder {
  const b = new SheetBuilder(BM_CELL.w, BM_CELL.h, BM_CELL.ax, BM_CELL.ay);
  const cycle = (pose: (t: number) => Pose, n: number) => Array.from({ length: n }, (_, i) => harpy({ ...pose(i / n), clock: i / n }).resolve({ rim: RIM, contour: 0.1 }));
  b.add('fly', ...cycle(flyPose, 12));
  b.add('cast', ...cycle(castPose, 12));
  b.add('dive', ...cycle(divePose, 4));
  b.add('fall', ...cycle(fallPose, 4));
  b.add('stunned', ...cycle(stunPose, 8));
  return b;
}
