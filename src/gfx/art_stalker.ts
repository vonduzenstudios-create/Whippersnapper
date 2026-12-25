// The Umbral Stalker: a lank four-legged thing of shadow with a bone mask for a face, ember
// eyes, a mane of smoke and a long whip of a tail. Its own puppet (a quadruped, so not the
// upright Rig): a spine between hips and chest, four legs of two bones, a neck, a jaw.
import { SheetBuilder, PixelCanvas, hex } from './pixel';
import { FormCanvas, made, ramp, strand } from './form';
import { Cell, Pose, V, DEG, keyed, bake, wave, pose, bust } from './puppet';

export const STALKER_CELL: Cell = { w: 184, h: 116, ax: 92, ay: 104 };

const SHADE = made('fur', '#030208', '#0a0616', '#130c26', '#20163a', '#322454', '#4e3e7c', '#7866b0');
const HAZE = ramp('#120c24', '#241a44', '#3c2e6a', '#5e4c98', '#8a78c8');
const BONE = made('bone', '#241a28', '#544852', '#8c7e70', '#c0b294', '#e6dabc', '#fff8e4');
const EMBER = ramp('#8a1c08', '#f06010', '#ffc040', '#fff8c0');
const MAW = ramp('#12040a', '#4a0c18', '#8a1a24');
const RIM = hex('#6a58c0');

/**
 * Angles are degrees on screen (90 = straight down). f = front legs, b = back legs, 1 = upper
 * bone, 2 = lower; N = near side, F = far. `pitch` tips the spine (positive = head down).
 */
const BASE: Pose = {
  ox: 0, oy: 0, air: 0, pitch: 0, neck: -28, head: 10, jaw: 0.1, eye: 0.7,
  fN1: 78, fN2: 100, fF1: 96, fF2: 96, bN1: 112, bN2: 70, bF1: 94, bF2: 74,
  tail: 0, sway: 0, mane: 0.5,
};

export function stalker(P: Pose, cell: Cell = STALKER_CELL, k = 1.5): { f: FormCanvas; head: V } {
  const f = new FormCanvas(cell.w, cell.h);
  const at = (p: V, deg: number, len: number): V => [p[0] + Math.cos(deg * DEG) * len * k, p[1] + Math.sin(deg * DEG) * len * k];
  const UP = 10, LO = 11; // leg bones
  const legEnd = (a1: number, a2: number) => Math.sin(a1 * DEG) * UP + Math.sin(a2 * DEG) * LO;
  // the spine: hips behind, chest ahead, tipped by the pitch; then stand it on its lowest foot
  const half = 12, c = Math.cos(P.pitch * DEG), s = Math.sin(P.pitch * DEG);
  const drop = Math.max(legEnd(P.fN1, P.fN2) + s * half, legEnd(P.fF1, P.fF2) + s * half, legEnd(P.bN1, P.bN2) - s * half, legEnd(P.bF1, P.bF2) - s * half);
  const mid: V = [cell.ax + P.ox, cell.ay - (drop + 2.5) * k - P.air + P.oy];
  const chest: V = [mid[0] + c * half * k, mid[1] + s * half * k], hips: V = [mid[0] - c * half * k, mid[1] - s * half * k];
  const limb = (a: V, b: V, r0: number, r1: number, m = SHADE, flat = 1, tone?: (t: number) => number) => f.limb(a[0], a[1], b[0], b[1], r0 * k, r1 * k, m, flat, tone);
  /** A lean hound's leg: a slab of muscle, a hock, a long wrist, a paw of hooked claws. */
  const leg = (root: V, a1: number, a2: number, thick: number, hind: boolean) => {
    const knee = at(root, a1, UP), foot = at(knee, a2, LO), mid = at(root, a1, UP * 0.4), calf = at(knee, a2, LO * 0.28);
    f.shade(root, knee, (thick + 2.4) * k, -0.18);
    f.next();
    limb(root, mid, thick * 1.05, thick * 1.12);
    limb(mid, knee, thick * 1.12, thick * 0.5);
    if (hind) limb(knee, at(knee, a2 - 180, 2), thick * 0.5, thick * 0.24); // the hock's point
    limb(knee, calf, thick * 0.52, thick * 0.56);
    limb(calf, foot, thick * 0.56, thick * 0.3);
    f.groove(...at(root, a1 - 24, UP * 0.5), ...at(root, a1 - 8, UP * 0.95), 0.12); // a tendon standing out
    f.groove(...at(root, a1 + 26, UP * 0.3), ...at(root, a1 + 8, UP * 0.9), -0.16);
    f.next();
    const toe = at(foot, 6, 3.2);
    limb(foot, toe, 1.5, 1.1);
    for (let i = 0; i < 3; i++) {
      const c: V = [toe[0] - (i * 1.7 - 0.8) * k, toe[1] + 0.2 * k];
      limb(c, [c[0] + 1.2 * k, c[1] - 0.6 * k], 0.8, 0.5);
      f.stroke(c[0] + 1.2 * k, c[1] - 0.6 * k, c[0] + 2.8 * k, c[1] + 1.6 * k, BONE, 0.85);
    }
  };
  /** Smoke standing off a line of the body: licks of it curling away, thin at the tip, paler where they thin out. */
  const smoke = (a: V, b: V, n: number, len: number, deg: number, seed: number) => {
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1 || 1), r = ((i * 37 + seed * 13) % 10) / 10, root: V = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
      const st = strand(root, deg + (r - 0.5) * 34 - P.sway * 34, 5, ((len * (0.6 + r * 0.7) * (0.75 + P.mane * 0.5)) / 5) * k, -30 - r * 30, 26, P.mane * 0.8 + r);
      f.next();
      for (let j = 0; j < 5; j++) f.limb(st[j][0], st[j][1], st[j + 1][0], st[j + 1][1], (1.9 - j * 0.34) * k, (1.56 - j * 0.34) * k, j > 2 ? HAZE : SHADE, 0.8, () => j * 0.06 - 0.12);
    }
  };
  // far legs, dimmer
  f.bias = -0.14;
  leg([hips[0] + 2 * k, hips[1]], P.bF1, P.bF2, 3.2, true);
  leg([chest[0] + 2 * k, chest[1] + k], P.fF1, P.fF2, 2.7, false);
  f.bias = 0;
  // the tail: a whip of vertebrae with a barb on it, each length lagging the one before
  let tp = at(hips, 180 + P.pitch, 4), ta = 196 + P.pitch + P.tail * 20;
  f.next();
  for (let i = 0; i < 9; i++) {
    const nx = at(tp, ta, 4);
    limb(tp, nx, 2 - i * 0.17, 1.8 - i * 0.17);
    if (i % 2) f.dot(...at(tp, ta + 90, 1.4), BONE, 0.6);
    tp = nx;
    ta += -11 + P.tail * 13 + P.sway * 6 * (i + 1) * 0.3;
  }
  f.next();
  f.poly([at(tp, ta - 80, 1.8), at(tp, ta, 5), at(tp, ta + 80, 1.8), at(tp, ta + 180, 1)], BONE, 0.6);
  // trunk: a deep chest, a waist tucked up to nothing, lean hips, the ribs and spine showing
  f.next();
  f.ball(hips[0], hips[1], 6.4 * k, 5.2 * k, SHADE, P.pitch * DEG);
  const waist = at([(hips[0] * 1.3 + chest[0] * 0.7) / 2, (hips[1] * 1.3 + chest[1] * 0.7) / 2], P.pitch - 90, 1.6);
  limb(hips, waist, 4.6, 3.4);
  limb(waist, chest, 3.4, 5.8);
  f.ball(chest[0], chest[1] + k, 7.6 * k, 7.4 * k, SHADE, (P.pitch + 24) * DEG);
  for (let i = 0; i < 5; i++) {
    const x = -5.5 + i * 2.5, a = at(at(chest, P.pitch, x - 3), P.pitch - 90, 3.4), b = at(at(chest, P.pitch, x - 5), P.pitch + 90, 5 - Math.abs(i - 3) * 0.4), m = at(at(chest, P.pitch, x - 2.8), P.pitch + 90, 1.4);
    f.groove(...a, ...m, 0.15);
    f.groove(...m, ...b, 0.13);
    f.groove(a[0] + k, a[1], m[0] + k, m[1], -0.18);
    f.groove(m[0] + k, m[1], b[0] + k, b[1], -0.18);
  }
  for (let i = 0; i < 9; i++) { // knuckles of the spine
    const q = at([hips[0] + (chest[0] - hips[0]) * (i / 8), hips[1] + (chest[1] - hips[1]) * (i / 8)], P.pitch - 90, 4.6 - Math.sin((i / 8) * 3.14) * 0.8);
    f.next();
    f.ball(q[0], q[1], 1.2 * k, 0.9 * k, i % 2 ? SHADE : BONE, P.pitch * DEG);
  }
  // near legs
  leg([hips[0] - k, hips[1] + k], P.bN1, P.bN2, 3.8, true);
  leg([chest[0] - 2 * k, chest[1] + 2 * k], P.fN1, P.fN2, 3.2, false);
  // the mane: smoke pouring off the shoulders and neck
  const nk = at(chest, P.neck + P.pitch, 9), ha = P.head + P.pitch;
  smoke(at(hips, P.pitch - 70, 5), at(chest, P.pitch - 110, 6), 6, 6, -128 + P.pitch, 3);
  f.next();
  limb([chest[0] + 2 * k, chest[1] - 3 * k], nk, 4.6, 3);
  smoke(at(chest, P.pitch - 120, 5), at(nk, ha - 120, 3), 8, 11, -146 + P.pitch * 0.6, 7);
  smoke(at(chest, P.pitch - 30, 5), at(nk, ha + 130, 3), 4, 6, 118 + P.pitch * 0.4, 5);
  // the head: a wolf's long skull worn as a mask over the dark
  const G = (u: number, v: number): V => [nk[0] + (Math.cos(ha * DEG) * u - Math.sin(ha * DEG) * v) * k, nk[1] + (Math.sin(ha * DEG) * u + Math.cos(ha * DEG) * v) * k];
  const ja = (P.jaw * 32 * Math.PI) / 180, W = (u: number, v: number): V => G(-0.6 + Math.cos(ja) * u - Math.sin(ja) * v, 2.6 + Math.sin(ja) * u + Math.cos(ja) * v); // the jaw's own frame, hinged at the back
  // far horn
  f.bias = -0.16;
  f.next();
  f.tube(strand(G(-1, -3.4), ha - 138, 6, 2.2 * k, 60 - P.sway * 10), 1.4 * k, 0.25 * k, BONE);
  f.bias = 0;
  f.next();
  if (P.jaw > 0.2) f.poly([G(0.6, 1), G(11, 1), W(10, 1), W(0, 1)], MAW, 0.35);
  if (P.jaw > 0.4) f.tube([W(2, 0.2), W(5, -0.8), W(8.4, 0.6 - P.jaw)], 1 * k, 0.5 * k, MAW);
  f.next();
  f.tube([W(-1, -1), W(1.4, 1.2), W(6, 1.4), W(10, 0.4)], 1.7 * k, 0.9 * k, BONE);
  for (let i = 0; i < 5; i++) f.stroke(...W(4 + i * 1.5, 0.6), ...W(4.3 + i * 1.5, -0.9 - (i === 4 ? 1.4 : 0)), BONE, 0.95);
  f.next();
  f.ball(...G(0, -0.4), 4.6 * k, 4 * k, BONE, ha * DEG);
  limb(G(1, 0), G(6, 0.4), 3.4, 2.2, BONE);
  limb(G(6, 0.4), G(11.4, 0.6), 2.2, 1.3, BONE);
  f.groove(...G(3.4, -2.2), ...G(10.4, -0.9), 0.14); // the bridge
  f.groove(...G(3, 1.6), ...G(10.6, 1.6), -0.2);
  f.groove(...G(8.8, -0.5), ...G(10.4, 0), -0.4); // nostril
  for (let i = 0; i < 6; i++) {
    const long = i === 4 ? 3.6 : i === 5 ? 1.4 : 1.8;
    const x = 4.4 + i * 1.3;
    f.stroke(...G(x, 1.8), ...G(x + 0.3, 1.8 + long * 0.55), BONE, 1, i === 4 ? 1.6 : 1);
    f.stroke(...G(x + 0.3, 1.8 + long * 0.55), ...G(x + 0.1, 1.8 + long), BONE, 0.8);
  }
  // near horn, ringed; a brow like a shelf; cracks; the eye burning a long way in
  f.next();
  const horn = strand(G(-1.4, -3), ha - 150, 7, 2.3 * k, 74 - P.sway * 14);
  f.tube(horn, 1.7 * k, 0.25 * k, BONE);
  for (let i = 1; i < 5; i++) f.groove(horn[i][0] - k, horn[i][1] - k, horn[i][0] + k, horn[i][1] + k, -0.22);
  f.next();
  f.poly([G(1, -2), G(5.6, -1.4), G(4.6, 1), G(2, 0.8)], MAW, 0.1);
  f.dot(...G(3.2, -0.4), EMBER, 0.3 + P.eye * 0.7);
  f.dot(...G(4.1, -0.3), EMBER, P.eye);
  if (P.eye > 0.6) {
    f.dot(...G(2.3, -0.6), EMBER, 0.2);
    if (P.eye > 0.85) for (let i = 0; i < 3; i++) f.dot(...G(1 - i * 1.6, -1.4 - i * 0.7 - P.sway), EMBER, 0.6 - i * 0.25); // sparks streaming off it
  }
  f.next();
  limb(G(0.4, -2.8), G(5.6, -1.9), 1.2, 0.7, BONE);
  f.stroke(...G(-3, -1.6), ...G(-1.6, 0.4), MAW, 0.2);
  f.stroke(...G(-1.6, 0.4), ...G(-2, 2.4), MAW, 0.2);
  return { f, head: at(nk, ha, 3) };
}

const draw = (P: Pose) => stalker(P).f.resolve({ rim: RIM, contour: 0.14 });

const idle = (t: number): Pose => pose(BASE, { oy: wave(t) * 0.8, head: 10 + wave(t, 0.2) * 5, tail: wave(t, 0.1) * 0.6, mane: 0.5 + wave(t) * 0.3, jaw: 0.1 + Math.max(0, wave(t)) * 0.15, eye: 0.7 + wave(t * 2) * 0.3 });
/** A stalking walk: diagonal pairs, shoulders low, head lower. */
const prowl = (t: number): Pose => {
  const s = wave(t), q = wave(t, 0.25);
  return pose(BASE, {
    pitch: 5 + q * 2, neck: -8, head: 16 + s * 3, oy: Math.abs(q) * -1,
    fN1: 84 + s * 24, fN2: 98 + s * 14 + Math.max(0, q) * 20, fF1: 84 - s * 24, fF2: 98 - s * 14 + Math.max(0, -q) * 20,
    bN1: 108 - s * 20, bN2: 72 - s * 10 - Math.max(0, -q) * 16, bF1: 108 + s * 20, bF2: 72 + s * 10 - Math.max(0, q) * 16,
    tail: s * 0.8, mane: 0.5 + q * 0.4, sway: 0.4, eye: 0.9,
  });
};
/** The tell before a lunge: haunches up, chest to the floor, jaw wide. */
const crouch = keyed(BASE, [
  [0, {}],
  [0.6, { pitch: 20, neck: -4, head: -6, jaw: 1, fN1: 40, fN2: 120, fF1: 52, fF2: 118, bN1: 122, bN2: 62, bF1: 110, bF2: 66, tail: -1, mane: 1, eye: 1, ox: -4 }],
  [1, { pitch: 23, neck: -2, head: -8, jaw: 1, fN1: 36, fN2: 124, fF1: 48, fF2: 122, bN1: 126, bN2: 58, bF1: 114, bF2: 62, tail: -1, mane: 1, eye: 1, ox: -7 }],
]);
const leap = (t: number): Pose => pose(BASE, { air: 6, pitch: -10 + t * 22, neck: -10, head: 4, jaw: 1, fN1: 12 + wave(t) * 4, fN2: 28, fF1: 24, fF2: 40, bN1: 158, bN2: 150, bF1: 148, bF2: 140, tail: 0.6, sway: 1, mane: 1, eye: 1 });
/** Reared on its hind legs, one forepaw coming down. */
const rake = keyed(BASE, [
  [0, {}],
  [0.35, { pitch: -34, neck: -30, head: 34, jaw: 0.8, fN1: -70, fN2: -30, fF1: -20, fF2: 30, bN1: 100, bN2: 84, bF1: 84, bF2: 90, eye: 1, mane: 1 }],
  [0.6, { pitch: -8, neck: -16, head: 20, jaw: 1, fN1: 30, fN2: 60, fF1: -30, fF2: 10, bN1: 108, bN2: 76, bF1: 90, bF2: 84, eye: 1, mane: 1, ox: 4 }],
  [0.8, { pitch: 4, neck: -14, head: 16, jaw: 1, fN1: 70, fN2: 96, fF1: 40, fF2: 70, eye: 1, mane: 0.8, ox: 5 }],
  [1, {}],
]);
/** Caught in the light: flattened, head turned under a foreleg, shaking. */
const stun = (t: number): Pose => pose(BASE, { pitch: 10 + wave(t * 2) * 2, neck: 30, head: 60 + wave(t * 2) * 6, jaw: 0.6, fN1: 20, fN2: 150, fF1: 30, fF2: 140, bN1: 150, bN2: 20, bF1: 140, bF2: 30, tail: -1, mane: 0.1, eye: 0.15, ox: wave(t * 3) * 1.2 });

export function buildStalkerSheet(): SheetBuilder {
  const C = STALKER_CELL, b = new SheetBuilder(C.w, C.h, C.ax, C.ay);
  bake(b, 'idle', 8, idle, draw);
  bake(b, 'prowl', 10, prowl, draw);
  bake(b, 'crouch', 6, crouch, draw, false);
  bake(b, 'leap', 4, leap, draw, false);
  bake(b, 'rake', 10, rake, draw, false);
  bake(b, 'stun', 6, stun, draw);
  return b;
}

export function stalkerPortrait(angry: boolean): PixelCanvas {
  return bust((cell) => stalker(pose(BASE, { jaw: angry ? 1 : 0.15, head: angry ? -4 : 10, eye: 1, mane: 1, ox: -30 }), cell, 3), RIM, 4);
}

/** 40x56, anchored at the lantern's ring: `lit` (4 frames), `dark`. */
export function buildLanternSheet(): SheetBuilder {
  const b = new SheetBuilder(40, 56, 20, 6);
  const IRON = made('metal', '#0c0a12', '#22202c', '#403c4c', '#68647a');
  const lantern = (heat: number) => {
    const f = new FormCanvas(40, 56);
    f.ball(20, 6, 3.4, 3.4, IRON);
    f.poly([[10, 14], [30, 14], [24, 8], [16, 8]], IRON, 0.5);
    f.limb(11, 15, 29, 15, 1.6, 1.6, IRON, 0.8);
    f.next();
    if (heat > 0) {
      f.poly([[12, 17], [28, 17], [26, 40], [14, 40]], EMBER, (_x, y) => heat * (0.35 + (y - 17) * 0.02));
      f.ball(20, 31 - heat * 2, 3.4, 5 + heat * 2, EMBER, 0, 0.3);
    } else f.poly([[12, 17], [28, 17], [26, 40], [14, 40]], SHADE, 0.3);
    f.next();
    for (const x of [12, 20, 28]) f.limb(x, 16, x === 20 ? 20 : x + (x < 20 ? 2 : -2), 41, 0.9, 0.9, IRON, 0.8);
    f.limb(13, 42, 27, 42, 2, 2, IRON, 0.8);
    return f.resolve({ rim: RIM });
  };
  b.add('lit', lantern(0.7), lantern(1), lantern(0.85), lantern(1));
  b.add('dark', lantern(0));
  return b;
}
