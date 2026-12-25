// Ysolde, the Stone Bride, as a jointed puppet (0.27.0, the Sunken Rotunda trial fight), in
// the Bell-Mother's style. A woman's body on a serpent's: the tail is a chain of segments laid
// along a curve that a clock bends, seven asps for hair that each sway on their own, two thin
// arms, a tattered bridal bodice and (until she tears it) a veil. `bride()` draws one pose;
// every animation is a pose computed from a clock. With `stone` every material is the same
// grey rock. Everything faces right.
import { SheetBuilder, hex } from './pixel';
import { FormCanvas, made, ramp, Ramp, strand, V } from './form';
import { hash2 } from '../core/util';

export const SB_CELL = { w: 200, h: 164, ax: 96, ay: 160 };
const GY = SB_CELL.ay;
const DEG = Math.PI / 180, TAU = Math.PI * 2;

const SCALE = made('scales', '#041416', '#0a2a2c', '#134840', '#246c54', '#4a9870', '#86c890', '#c8f0b8');
const BELLY = ramp('#3a2c20', '#6a5434', '#a08850', '#d0ba7c', '#f0e4b4', '#fffbe0');
const SKIN = ramp('#24303c', '#465a64', '#74908e', '#a4beb0', '#cfe2d0', '#f2fbea');
const DRESS = made('cloth', '#2c2638', '#565066', '#8c869a', '#beb8c2', '#e6e2e2', '#ffffff');
const VEIL = ramp('#4a4a66', '#74769a', '#a4a8c4', '#d0d4e6', '#f2f5fc');
const ASP = made('scales', '#04120e', '#0c2a22', '#1a4c36', '#347a50', '#6cb070', '#b0e098');
const GOLD = ramp('#4a2c08', '#96641c', '#d8a63c', '#ffe890');
const LACE = ramp('#3a0a1c', '#7a1c34', '#b84458', '#f0909a');
const EYE = ramp('#b07010', '#ffd030', '#fffac0');
const MAW = ramp('#14040a', '#4a0c18', '#8a1c2a');
const STONE = made('stone', '#1a1e22', '#343a3e', '#565e5e', '#7e8682', '#aab2aa', '#d8ded4');

export interface Pose {
  /** How high she rears on her coils, her body's pitch, her head's tilt. */
  rear: number;
  lean: number;
  head: number;
  /** Arms: upper arm and forearm, screen angles in degrees (0 = ahead, 90 = down). */
  armN: V;
  armF: V;
  /** The tail's clock (0..1, it undulates), and how far it is whipped round in front of her (0..1). */
  tail: number;
  lash: number;
  /** The asps: their clock, and how far they stand out from her head (0 hanging .. 1 all straining forward). */
  hair: number;
  flare: number;
  /** Eyes: 0 shut/veiled, 1 open, 2 the gaze (blazing). Mouth 0..1. */
  eyes: number;
  mouth: number;
  /** Cracks in the stone (0..2), when she is drawn as stone. */
  cracks?: number;
  /** The tail's end jammed into a step (0..1): it kinks up and strains. */
  jam?: number;
}

const at = (p: V, a: number, len: number): V => [p[0] + Math.cos(a * DEG) * len, p[1] + Math.sin(a * DEG) * len];
const mixn = (a: number, b: number, t: number) => a + (b - a) * t;
const mixv = (a: V, b: V, t: number): V => [mixn(a[0], b[0], t), mixn(a[1], b[1], t)];
const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/**
 * Her face, drawn by hand, looking right and a little toward us: high cheeks, hollow eyes, red
 * lips; and the same with the jaw unhinged, all fangs.
 */
const FACE = [
  '..23333443..',
  '.2334444443.',
  '.23445555443',
  '123445555544',
  '123344555444',
  '123kkk45kkk.',
  '12kEeE35EeE.',
  '123222352223',
  '123444454443',
  '.12344455443',
  '.1233443324.',
  '..123444443.',
  '..122lLLl3..',
  '...122ll33..',
  '....12333...',
  '.....1222...',
];
const HISS = [
  '..23333443..',
  '.2334444443.',
  '.23445555443',
  '123445555544',
  '12kk44554kk.',
  '1223kk45kk3.',
  '12kEeE35EeE.',
  '123222352223',
  '122344454432',
  '.1233433243.',
  '.12lLLLLLl..',
  '..1ltmmtml..',
  '..1lmmmmml..',
  '..1lmmmmml..',
  '..12ltmtl...',
  '...122ll2...',
  '....1222....',
];

export function bride(P: Pose, veil: boolean, stone = false): FormCanvas {
  const f = new FormCanvas(SB_CELL.w, SB_CELL.h);
  const R = (r: Ramp) => (stone ? STONE : r);
  const cx = SB_CELL.ax;
  const limb = (a: V, b: V, r0: number, r1: number, r: Ramp, flat = 1, tone?: (t: number) => number) => f.limb(a[0], a[1], b[0], b[1], r0, r1, R(r), flat, tone);
  const tw = (d = 0) => Math.sin((P.tail - d) * TAU), hw = (d = 0) => Math.sin((P.hair - d) * TAU);

  // ── the tail: sixteen segments from under her, back along the floor in a slow S with one
  // raised loop; whipped (`lash`), it straightens and swings round in front of her
  const N = 16;
  const seg = (i: number): V => {
    const u = i / (N - 1);
    const back: V = [cx - 8 - u * 74 + Math.sin(u * 5 + P.tail * TAU) * 4, GY - 9 - Math.sin(Math.min(1, u * 2.2) * Math.PI) * 15 * (1 - u * 0.4) - Math.max(0, tw(u)) * 3 * u];
    const jam = P.jam || 0, kink = Math.max(0, (u - 0.62) / 0.38); // the last third bends up into the stone
    const front: V = [cx + 12 + u * 84 - kink * kink * 14 * jam, GY - 8 - Math.sin(u * Math.PI) * 9 * (1 - P.lash) - (1 - u) * 6 - kink * kink * 26 * jam + Math.sin(u * 9 + P.tail * TAU) * 2.5 * jam * (1 - kink)];
    return mixv(back, front, P.lash);
  };
  for (let i = N - 1; i > 0; i--) {
    const a = seg(i), b = seg(i - 1), r0 = 2 + (1 - i / N) * 12, r1 = 2 + (1 - (i - 1) / N) * 12;
    f.next();
    limb(a, b, r0, r1, SCALE, 1, () => (i % 2 ? 0.03 : -0.06) - P.lash * 0.14);
    // the pale belly along the underside, gold bands, dark saddles along the back
    if (r0 > 4) limb([a[0], a[1] + r0 * 0.62], [b[0], b[1] + r1 * 0.62], r0 * 0.3, r1 * 0.3, BELLY, 0.7);
    if (i % 5 === 2) f.stroke(a[0] - 1, a[1] - r0 * 0.9, a[0] + 1, a[1] + r0 * 0.5, R(GOLD), 0.62, 2);
    else if (i % 2 === 0) f.shade([a[0], a[1] - r0 * 0.6], [a[0] + 1, a[1] - r0 * 0.2], r0 * 0.4, -0.28);
  }
  // the rattle of bone rings at the tip
  { const t = seg(N - 1), t2 = seg(N - 2); f.next(); limb(t, [t[0] * 2 - t2[0], t[1] * 2 - t2[1]], 2.6, 1, GOLD); }

  // ── the column of her body rising off the coils
  const base: V = [cx - 2, GY - 12];
  const waist: V = [cx + 3 + P.lean * 0.3, GY - 56 - P.rear];
  const ln = P.lean * DEG, cl = Math.cos(ln), sl = Math.sin(ln);
  const B = (x: number, y: number): V => [waist[0] + x * cl - y * sl, waist[1] + x * sl + y * cl]; // torso space: origin at the waist
  // the column: a slow S up from the coils, swelling to a hip just under the bodice
  const col: V[] = Array.from({ length: 10 }, (_, k) => {
    const u = k / 9, p = mixv(base, waist, u);
    return [p[0] + Math.sin(u * Math.PI * 1.7 + 0.3) * 7 * (1 - u * u) + tw(u * 0.4) * u * (1 - u) * 3, p[1]];
  });
  const wide = (u: number) => 14 - u * 6.4 + Math.sin(u * Math.PI) * 0.6 + Math.max(0, u - 0.7) * 7;
  f.next();
  for (let k = 0; k < 9; k++) limb(col[k], col[k + 1], wide(k / 9), wide((k + 1) / 9), SCALE);
  for (let k = 0; k < 9; k++) {
    // belly plates down the front, each one overlapping the next, and saddles down the back
    const p = col[k], q = col[k + 1], w0 = wide(k / 9);
    for (const u of [0.1, 0.6]) {
      const c = mixv(p, q, u);
      f.next();
      limb([c[0] + w0 * 0.28, c[1] + 0.6], [c[0] + w0 * 0.86, c[1] - 1.2], 2.3, 1.6, BELLY);
    }
    if (k % 2) f.shade([p[0] - w0 * 0.95, p[1]], [p[0] - w0 * 0.3, p[1] - 1], 3.6, -0.3);
  }

  const arm = (sh: V, a: V, dim: number) => {
    const el = at(sh, a[0], 17), hand = at(el, a[1], 16);
    f.next();
    f.bias = dim;
    limb(sh, el, 3.3, 2.3, SKIN);
    limb(el, mixv(el, hand, 0.35), 2.3, 2.6, SKIN);
    limb(mixv(el, hand, 0.35), hand, 2.6, 1.6, SKIN);
    f.ball(hand[0], hand[1], 2.3, 2.3, R(SKIN));
    // long fingers ending in red nails
    for (const [off, l] of [[-34, 4.5], [-12, 6], [10, 6], [34, 4.5]]) {
      const k = at(hand, a[1] + off, l), tip = at(k, a[1] + off * 0.4 + 14, 2.5);
      f.stroke(hand[0], hand[1], k[0], k[1], R(SKIN), 0.8 + dim);
      f.stroke(k[0], k[1], tip[0], tip[1], R(LACE), 0.6 + dim);
    }
    // what is left of a lace sleeve, hanging from the upper arm
    f.next();
    const s0 = mixv(sh, el, 0.15), s1 = mixv(sh, el, 0.75);
    f.cloth([strand(at(s0, a[0] + 90, 3), 90, 3, 3 + tw(0.1), -10, 14, P.tail), strand(at(mixv(s0, s1, 0.5), a[0] + 90, 2), 92, 3, 5, -8, 16, P.tail + 0.1), strand(s1, 94, 3, 3.6, -6, 18, P.tail + 0.2)], R(DRESS), { folds: 2 });
    f.next();
    // a gold bangle
    const w = mixv(el, hand, 0.7);
    f.stroke(...at(w, a[1] + 90, 3), ...at(w, a[1] - 90, 3), R(GOLD), 0.7 + dim, 2);
    f.bias = 0;
  };
  arm(B(7, -30), P.armF, -0.16);

  // ── the veil down her back (the first half of the fight), or its torn ends
  const hc = B(5, -44), hr = P.head * DEG + ln, ch = Math.cos(hr), sh = Math.sin(hr);
  const H = (x: number, y: number): V => [hc[0] + x * ch - y * sh, hc[1] + x * sh + y * ch];
  if (veil) {
    // a long train of worn silk: strands pinned along the back of the circlet, stirred by the asps
    f.next();
    const pins: V[] = [H(-1, -8), H(-5, -6), H(-7, -2), H(-6.5, 3)];
    f.cloth(pins.map((p, k) => strand(p, 118 - k * 7 + P.lean * 0.4, 8, 9.4 - k * 0.7, -34 + k * 6, 10, P.hair - k * 0.12)), R(VEIL), { folds: 4, trim: R(DRESS), trimAt: 0.93, phase: P.hair * 1.5 });
  } else {
    for (let k = 0; k < 4; k++) {
      f.next();
      f.tube(strand(H(-5 - k * 0.7, -6 + k * 2.4), 150 - k * 8, 6, 3 + (k % 2), -40, 24, P.hair - k * 0.17), 2, 0.6, R(VEIL), 0.6);
    }
  }

  // ── torso: a narrow waist, a boned bridal bodice gone grey, bare shoulders
  f.next();
  limb(B(0.5, 1), B(1, -10), 8, 6.4, DRESS);
  limb(B(1, -10), B(1.5, -22), 6.4, 8.6, DRESS);
  { const c = B(3, -22); f.ball(c[0], c[1], 8.4, 6, R(DRESS), ln - 0.1); }
  for (const x of [-5, -1.5, 5.5]) f.groove(...B(x * 1.2, -26), ...B(x, -10), -0.12), f.groove(...B(x, -10), ...B(x * 1.2, 0), -0.12); // the boning
  for (let k = 0; k < 6; k++) f.dot(...B(3.2, -20 + k * 3.4), R(LACE), 0.7), f.dot(...B(1.4 + (k % 2) * 3.4, -18.4 + k * 3.4), R(LACE), 0.4); // red lacing down the front
  f.stroke(...B(-6.5, -26.5), ...B(10, -26), R(DRESS), 0.98); // a frill along the top
  for (let k = 0; k < 6; k++) f.dot(...B(-6 + k * 3.2, -27.4), R(DRESS), 0.86);
  // the wedding skirt: rags of it hung from a gold girdle, split in front, trailing behind
  f.next();
  f.cloth([-7.5, -5, -2.5, 0].map((x, k) => strand(B(x, 0), 112 - k * 7, 6, 7.4 - k * 1.1, 10, 12, P.tail - k * 0.1)), R(DRESS), { folds: 3, trim: R(VEIL), trimAt: 0.88, phase: P.tail });
  f.next();
  f.cloth([4, 6.5, 8.5].map((x, k) => strand(B(x, 0), 86 - k * 5, 5, 3.4 + k * 0.9, 14, 12, P.tail + 0.2 - k * 0.1)), R(DRESS), { folds: 2, trim: R(VEIL), trimAt: 0.86 });
  f.next();
  limb(B(-6.4, 0), B(8, -0.6), 1.5, 1.5, GOLD);
  f.dot(...B(3.4, -0.4), R(LACE), 0.9);
  f.next();
  limb(B(-5, -30), B(7.5, -30.4), 3.4, 3, SKIN); // shoulders
  { const c = B(2.6, -28.4); f.ball(c[0], c[1], 7, 3.4, R(SKIN), ln); }
  limb(B(2.6, -31), B(4, -39), 2.6, 2.3, SKIN); // a long neck
  f.groove(...B(-1, -30), ...B(2.4, -28.6), -0.14); // collarbones
  f.groove(...B(4, -28.6), ...B(7, -30), -0.14);
  f.stroke(...B(0.4, -33), ...B(5.6, -33.6), R(GOLD), 0.7); // a choker and its stone
  f.dot(...B(3.6, -32), R(LACE), 0.8);

  // ── the asps: far ones first. Each is two bones and a wedge of a head, and sways on its own clock
  const asp = (k: number, dim: number) => {
    const root = H(-6 + k * 1.6, -6 - Math.sin((k / 6) * Math.PI) * 3);
    const out = -150 + k * 22; // where it points at rest: fanned over the back of her head
    const a0 = mixn(out + hw(k * 0.13) * 16, -30 + (k - 3) * 16 + hw(k * 0.13) * 8, P.flare);
    // the neck of the snake: a wave running up it, its end lifting to look ahead
    const len = 3.6 + (k % 3) * 0.5, wig = 26 * (1 - P.flare * 0.5);
    const pts = strand(root, a0, 6, len, (k < 4 ? 50 : 20) * (1 - P.flare), wig, P.hair - k * 0.13);
    const n = pts.length - 1, d = Math.atan2(pts[n][1] - pts[n - 1][1], pts[n][0] - pts[n - 1][0]) * 0.5; // the head levels off toward its prey
    f.next();
    f.bias = dim;
    f.tube(pts, 2.5, 1.7, R(ASP));
    for (let j = 1; j < n; j += 2) f.groove(pts[j][0], pts[j][1] - 1.6, pts[j][0], pts[j][1] - 0.6, -0.2);
    // a wedge of a head, a slit of an eye, and now and then the tongue
    const hd: V = [pts[n][0] + Math.cos(d) * 1.6, pts[n][1] + Math.sin(d) * 1.6];
    f.next();
    f.ball(hd[0], hd[1], 3.4, 2.1, R(ASP), d);
    f.ball(hd[0] - Math.cos(d) * 1.4, hd[1] - Math.sin(d) * 1.4, 2.2, 2.5, R(ASP), d);
    f.dot(hd[0] + 0.6, hd[1] - 0.8, R(EYE), 0.95);
    if (P.flare > 0.6 && !stone) {
      f.stroke(hd[0] + 2, hd[1] + 1, hd[0] + 3.4, hd[1] + 2, LACE, 0.7); // mouths open
      f.dot(hd[0] + 3, hd[1], R(DRESS), 0.95);
    } else if (hw(k * 0.29) > 0.5) f.stroke(hd[0] + 3.4, hd[1] + 0.4, hd[0] + 5.6, hd[1] + 1, R(LACE), 0.7);
    f.bias = 0;
  };
  for (const k of [1, 3, 5]) asp(k, -0.18);

  // ── head: a narrow face, heavy lids, a circlet. The gaze fills her eyes with gold
  f.next();
  f.ball(...H(-2, -1), 6.4, 7, R(ASP), hr); // the nest the asps grow from
  const S = R(SKIN), lid = stone ? 0.2 : 0.05;
  const eye: [Ramp, number] = P.eyes >= 2 && !stone ? [EYE, 1] : P.eyes >= 1 ? [R(EYE), 0.6] : [S, 0.2];
  f.stamp(P.mouth > 0.3 ? HISS : FACE, {
    '1': [S, 0.12], '2': [S, 0.3], '3': [S, 0.5], '4': [S, 0.7], '5': [S, 0.92],
    k: [R(MAW), lid], e: eye, E: P.eyes >= 2 && !stone ? [EYE, 1] : [R(MAW), lid], l: [R(LACE), 0.35], L: [R(LACE), 0.65],
    m: [R(MAW), 0.3], t: [R(DRESS), 0.98],
  }, ...H(1.6, 0.4), 6, 8, hr);
  if (P.eyes >= 2 && !stone) f.stroke(...H(6, -1), ...H(9, -1.4), EYE, 0.8); // light spilling from them
  f.stroke(...H(-5, -5.4), ...H(7, -6.4), R(GOLD), 0.7, 2); // circlet
  f.stroke(...H(1, -8), ...H(1.6, -6), R(GOLD), 0.9);
  f.stroke(...H(4.6, -8.6), ...H(4.6, -6), R(GOLD), 0.9);
  f.dot(...H(3, -6.6), R(LACE), 0.95);
  if (veil && P.eyes < 2 && !stone) {
    // the first half: a scrap of lace hangs from the circlet over her eyes (she lifts it to gaze)
    for (let k = 0; k < 5; k++) for (let j = 0; j < 4; j++) if ((k + j) % 2) f.dot(...H(-1.6 + k * 2.1, -4 + j * 1.7), VEIL, 0.5 + (j === 3 ? 0.3 : 0));
  }
  for (const k of [0, 2, 4, 6]) asp(k, 0);

  // ── near arm, in front of everything
  arm(B(-4, -30), P.armN, 0);

  if (stone) for (let k = 0; k < (P.cracks || 0) * 5; k++) {
    // the stone crumbling: cracks run through her
    const p: V = [cx - 14 + hash2(k, 7) * 36, GY - 110 + hash2(k, 8) * 96];
    const q = at(p, hash2(k, 9) * 360, 8 + hash2(k, 10) * 10), r = at(q, hash2(k, 11) * 360, 7);
    f.groove(p[0], p[1], q[0], q[1], -0.4);
    f.groove(q[0], q[1], r[0], r[1], -0.4);
  }
  return f;
}

// ---------------------------------------------------------------- the poses

const REST: Pose = { rear: 0, lean: 2, head: 0, armN: [78, 40], armF: [70, 30], tail: 0, lash: 0, hair: 0, flare: 0, eyes: 1, mouth: 0 };
const w = (t: number, d = 0) => Math.sin((t - d) * TAU);

/** [name, frames, loops?, pose at t]. One-shots run 0 to 1 once. */
const ANIMS: [string, number, boolean, (t: number) => Pose][] = [
  ['idle', 8, true, (t) => ({ ...REST, rear: w(t) * 2, lean: 2 + w(t, 0.1) * 1.5, head: w(t, 0.2) * 3, armN: [78 + w(t, 0.2) * 4, 40 + w(t, 0.3) * 8], armF: [70 + w(t, 0.25) * 4, 30 + w(t, 0.35) * 8], tail: t, hair: t })],
  ['slither', 8, true, (t) => ({ ...REST, rear: -3 + w(t * 2) * 1.5, lean: 12 + w(t) * 2, head: -6, armN: [40 + w(t) * 10, 10 + w(t, 0.1) * 10], armF: [30 - w(t) * 10, -4 - w(t, 0.1) * 10], tail: t * 2, hair: t, flare: 0.25 })],
  // the tell before the gaze: she rears and hides her face in her hands, the asps rising
  ['cover', 4, true, (t) => ({ ...REST, rear: 10 + w(t), lean: -6, head: 14, armN: [-30, -112 + w(t) * 4], armF: [-16, -100 - w(t) * 4], tail: t, hair: t * 2, flare: 0.4 + w(t) * 0.1, eyes: 0 })],
  // the gaze: arms flung wide, every asp straining forward
  ['gaze', 4, true, (t) => ({ ...REST, rear: 14 + w(t), lean: 4, head: -4 + w(t), armN: [150, 190 + w(t) * 5], armF: [-40, -70 - w(t) * 5], tail: t, hair: t * 2, flare: 1, eyes: 2, mouth: 1 })],
  // the tail: she coils back, then it comes round along the floor like a whip
  ['lash', 8, false, (t) => { const back = ease(t / 0.4), k = ease((t - 0.45) / 0.16); return { ...REST, rear: mixn(back * 8, 2, k), lean: mixn(mixn(2, -12, back), 16, k), head: mixn(0, 8, k), armN: mixv([78, 40], [130, 150], back), armF: [60 - k * 40, 20 - k * 40], tail: t, lash: k, hair: t, flare: back * 0.5, mouth: back }; }],
  // venom: her head goes back, then the asps all spit at once
  ['spit', 4, false, (t) => { const k = ease(t); return { ...REST, rear: 6, lean: mixn(-10, 12, k), head: mixn(-16, 8, k), armN: [110, 130], armF: [100, 120], tail: t * 0.5, hair: t, flare: mixn(0.2, 1, k), mouth: 1 }; }],
  // the second half's spiral: arms up, turning her head as the asps spray
  ['cast', 6, true, (t) => ({ ...REST, rear: 12 + w(t), lean: w(t) * 4, head: w(t, 0.1) * 12, armN: [-110 + w(t) * 6, -70], armF: [-70 - w(t) * 6, -100], tail: t, hair: t * 2, flare: 0.7 + w(t * 2) * 0.3, mouth: 1 })],
  // her tail is caught fast in front of her: she hauls back on it
  ['stuck', 4, true, (t) => ({ ...REST, rear: 2 + w(t) * 2, lean: -14 + w(t) * 4, head: 10 + w(t, 0.2) * 6, armN: [60, 30 + w(t) * 10], armF: [50, 10 - w(t) * 10], tail: t, lash: 1, jam: 1, hair: t * 2, flare: 0.3, mouth: 0.8 })],
];
const STONED: Pose = { ...REST, rear: 14, lean: 4, head: -4, armN: [150, 190], armF: [-40, -70], flare: 1, eyes: 0, mouth: 1 };

const RIM = hex('#ffd880'); // the gold light of the court behind her

export function buildStoneBrideSheet(): SheetBuilder {
  const b = new SheetBuilder(SB_CELL.w, SB_CELL.h, SB_CELL.ax, SB_CELL.ay);
  for (const veil of [true, false])
    for (const [name, n, loop, pose] of ANIMS)
      b.add((veil ? '' : 'torn_') + name, ...Array.from({ length: n }, (_, i) => bride(pose(loop ? i / n : i / (n - 1)), veil).resolve({ rim: RIM, contour: 0.14 })));
  // turned to stone by her own gaze, crumbling a little more each time
  b.add('stone', ...[0, 1, 2].map((c) => bride({ ...STONED, cracks: c }, false, true).resolve({ contour: 0.1 })));
  return b;
}

/**
 * The Serpent Temple's Ysolde (game/boss_gorgon.ts): the same puppet under the names that
 * fight uses. `whip` runs once with the tail's blow; `stone` is whole, cracked, crumbling.
 */
export function buildGorgonSheet(): SheetBuilder {
  const b = new SheetBuilder(SB_CELL.w, SB_CELL.h, SB_CELL.ax, SB_CELL.ay);
  for (const [name, from] of [['idle', 'idle'], ['charge', 'cover'], ['beam', 'gaze'], ['whip', 'lash']]) {
    const [, n, loop, pose] = ANIMS.find((a) => a[0] === from)!;
    b.add(name, ...Array.from({ length: n }, (_, i) => bride(pose(loop ? i / n : i / (n - 1)), true).resolve({ rim: RIM, contour: 0.14 })));
  }
  b.add('stone', ...[0, 1, 2].map((c) => bride({ ...STONED, cracks: c }, false, true).resolve({ contour: 0.1 })));
  return b;
}

// ---------------------------------------------------------------- the Rotunda's props

export const RT_CELL = { w: 64, h: 96, ax: 32, ay: 95 };

/** The Rotunda's props (64x96, anchored bottom middle). */
export function buildRotundaSheet(): SheetBuilder {
  const b = new SheetBuilder(RT_CELL.w, RT_CELL.h, RT_CELL.ax, RT_CELL.ay);
  const cx = RT_CELL.ax, by = RT_CELL.ay;
  const BRONZE = ramp('#2a1608', '#5e3a12', '#a06c26', '#d8a850', '#fff2b4', '#ffffff');
  const DULL = ramp('#141a16', '#2c3a30', '#4a6050', '#6e8872');
  const MARBLE = ramp('#2a2e30', '#4e5654', '#7c8680', '#aab4aa', '#d6dcd0');
  const mk = (draw: (f: FormCanvas) => void) => {
    const f = new FormCanvas(RT_CELL.w, RT_CELL.h);
    draw(f);
    return f.resolve({ rim: RIM });
  };
  // a bronze mirror disc on its bracket (the disc's middle is 30 px above the anchor):
  // 0 turned away (its green back), 1 edge-on (turning), 2 its bright face, 3 its face blackened
  const disc = (st: number) => mk((f) => {
    f.limb(cx, by, cx, by - 12, 3, 3, MARBLE); // the bracket
    f.limb(cx - 8, by - 12, cx + 8, by - 12, 2.4, 2.4, BRONZE);
    f.next();
    const cy = by - 30;
    if (st === 1) f.ball(cx, cy, 4, 17, BRONZE);
    else {
      f.ball(cx, cy, 17, 17, st === 2 ? BRONZE : DULL, 0, st === 2 ? 0.5 : 0.8);
      f.next();
      if (st === 2) {
        f.disc(cx, cy, 12, BRONZE, 0.78);
        f.disc(cx - 3, cy - 3, 5, BRONZE, 1);
        for (let k = 0; k < 8; k++) { const a = k * 45; f.dot(...at([cx, cy], a, 15), BRONZE, 0.3); }
      } else if (st === 3) {
        f.disc(cx, cy, 12, DULL, 0.05);
        f.groove(cx - 8, cy - 6, cx + 6, cy + 8, 0.3);
      } else for (let k = 0; k < 3; k++) f.groove(cx - 12 + k * 4, cy - 10, cx - 4 + k * 6, cy + 12, -0.2);
    }
  });
  b.add('disc', disc(0), disc(1), disc(2), disc(3));
  // one drum of a fluted marble column (it stacks)
  b.add('pillar', mk((f) => {
    f.limb(cx, by + 4, cx, by - 100, 13, 13, MARBLE, 0.9);
    for (const x of [-8, -3, 2, 7]) f.groove(cx + x, by - 96, cx + x, by, x < 0 ? -0.14 : 0.12);
    f.groove(cx - 13, by - 48, cx + 13, by - 48, -0.2);
  }));
  // the floor turning to stone: cracks spreading (0), then a bed of stone thorns (1)
  b.add('thorns', mk((f) => {
    for (let k = 0; k < 7; k++) {
      const x = cx - 28 + k * 9 + hash2(k, 3) * 4;
      f.stroke(x, by, x + (hash2(k, 4) - 0.5) * 10, by - 4 - hash2(k, 5) * 4, MARBLE, 0.7, 1.6);
    }
  }), mk((f) => {
    for (let k = 0; k < 8; k++) {
      const x = cx - 28 + k * 8 + hash2(k, 3) * 3, h = 10 + hash2(k, 6) * 12;
      f.next();
      f.limb(x, by, x + (hash2(k, 4) - 0.5) * 8, by - h, 4, 0.5, MARBLE, 0.9);
    }
  }));
  return b;
}
