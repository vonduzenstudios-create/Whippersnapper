// Gnarlfang, the two-headed hound of the kennels: a form-shaded puppet (0.22.0, remade in 0.36.0).
//   First form ("flayed"): skinned. Raw muscle in bundles you can count the fibres of, tendons
//     over the joints, ribs showing, and what is left of a black pelt hanging off its back.
//     A spiked collar and a snapped chain; one head's eyes were put out long ago.
//   Second form ("cinder"): what rises after you "kill" it. Hide burnt to a black crust that
//     cracks over the fire inside, a mane of flame, horns, a furnace for a ribcage, and a
//     second head that is only a burning skull.
//
// Like the Bell-Mother, it is a skeleton and a `Pose`: hips, a hump of shoulder, four legs
// placed by their feet (two-bone IK finds the knees), two necks, two heads that tilt and gape,
// a tail. The animations at the bottom are poses computed from a clock, so the walk, the
// gallop and the howl have in-betweens, and it breathes while it stands. Everything faces right.
import { SheetBuilder, hex } from './pixel';
import { FormCanvas, made, ramp, Ramp, strand, turned, V } from './form';

const CELL = { w: 200, h: 146, ax: 94, ay: 110 };
const FLOOR = CELL.ay + 28; // the floor line in the cell (Hound.update places the anchor 28 px above its feet)
const DEG = Math.PI / 180, TAU = Math.PI * 2;

const BONE = made('bone', '#22141a', '#4c3a3a', '#806c56', '#b29e78', '#dccda4', '#fbf4dc');
const TOOTH = ramp('#6a4a38', '#b89c70', '#ece0bc', '#fffdf0');
const IRON = made('metal', '#0a0a10', '#1e1e28', '#383846', '#5e5e72', '#9090a4', '#d0d0e0');
const MAW = ramp('#0c0206', '#2a060c', '#5a1018', '#8a2026');
const FIRE = ramp('#5a0c04', '#a82408', '#f05010', '#ff9a24', '#ffd860', '#fffbd8');

interface HeadOpts { blind?: boolean; horns?: boolean; skull?: boolean; collar?: boolean }

interface Style {
  hide: Ramp; // the body: deep shadow to highlight
  fur: Ramp; // the pelt, the ears, the nose
  gum: Ramp;
  sinew: Ramp; // tendons, and the seams between muscles
  eye: Ramp;
  drool: Ramp;
  /** Burnt: a cracked crust over fire, instead of bare muscle. */
  burnt: boolean;
  head1: HeadOpts;
  head2: HeadOpts;
}

interface Pose {
  x: number; y: number; // body offset from standing
  feet: V[]; // [forward, lift] for back far, back near, front far, front near
  head: [number, number, number, number]; // front head: offset from the shoulder, jaw 0..1.3, tilt in degrees (negative = thrown back)
  head2: [number, number, number, number]; // back head
  tail: number;
  breathe: number; // swells the chest
  dizzy?: number; // stars circling its head, at this phase 0..1
  /** How hard the wind of its own running blows fur, flames and drool back (0..1), and the loop's clock (set by `cycle`). */
  wind?: number;
  clock?: number;
  /** Playing dead: the eyes are shut. */
  still?: boolean;
}

type Tools = ReturnType<typeof turned>;
const hash = (x: number, y: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
const lerp = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** A point beside the line a-b: `t` of the way along, `off` to its left as it runs. */
const beside = (a: V, b: V, t: number, off: number): V => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
  return [a[0] + dx * t + (dy / l) * off, a[1] + dy * t - (dx / l) * off];
};

/** Two-bone IK: where the middle joint sits for a limb reaching from (rx,ry) to (fx,fy). bend +1 = joint points back. */
function ik(rx: number, ry: number, fx: number, fy: number, l1: number, l2: number, bend: number) {
  const dx = fx - rx, dy = fy - ry;
  const d = Math.max(Math.abs(l1 - l2) + 0.01, Math.min(l1 + l2 - 0.01, Math.hypot(dx, dy)));
  const a = Math.atan2(dy, dx);
  const off = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const k = a + off * bend;
  const kx = rx + Math.cos(k) * l1, ky = ry + Math.sin(k) * l1;
  // where the foot really ends up if the target was out of reach
  const e = Math.atan2(fy - ky, fx - kx);
  return { kx, ky, fx: kx + Math.cos(e) * l2, fy: ky + Math.sin(e) * l2 };
}

/**
 * A bundle of muscle from a to b: it swells to `mid` a third of the way and tapers into a
 * tendon. Skinned, its fibres show, running the length of it; burnt, it is one smooth mass.
 */
function bundle(d: Tools, st: Style, a: V, b: V, r0: number, mid: number, r1: number, at = 0.36) {
  const m = lerp(a, b, at);
  d.limb(a, m, r0, mid, st.hide);
  d.limb(m, b, mid, r1, st.hide);
  if (st.burnt) return;
  const n = Math.max(1, Math.round(mid / 2.1));
  for (let i = -n; i <= n; i++) {
    const v = (i + 0.3) / (n + 0.6), dl = i % 2 ? -0.15 : 0.09;
    const p = [beside(a, b, 0.04, v * r0 * 0.8), beside(a, b, at * 0.6, v * mid * 0.9), beside(a, b, at + 0.2, v * mid * 0.9), beside(a, b, 0.92, v * r1 * 0.7)];
    for (let k = 0; k < 3; k++) d.groove(p[k], p[k + 1], dl);
  }
}
/** The dark seam between two muscles, with the pale skin that sheathes them catching the light beside it. */
function seam(d: Tools, st: Style, ...pts: V[]) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b] = [pts[i], pts[i + 1]];
    d.groove(a, b, -0.34);
    if (!st.burnt) d.groove([a[0] - 1, a[1]], [b[0] - 1, b[1]], 0.14);
  }
}

/**
 * The crust splitting over the fire: the edges between scattered cells, wherever something is
 * already drawn inside the ellipse. Pinned to its center, so the cracks ride with the body.
 */
function cracks(f: FormCanvas, cx: number, cy: number, rx: number, ry: number, seed: number, heat: number) {
  const C = 7; // a flake of crust, in pixels
  const X = Math.round(cx), Y = Math.round(cy);
  f.next();
  for (let y = -Math.ceil(ry); y <= ry; y++)
    for (let x = -Math.ceil(rx); x <= rx; x++) {
      const q = (x / rx) ** 2 + (y / ry) ** 2;
      if (q > 1 || !f.filled(X + x, Y + y) || !f.filled(X + x - 1, Y + y - 1) || !f.filled(X + x, Y + y + 2)) continue;
      // (the grid is bent, so the flakes are not all one size)
      const u = (x + Math.sin(y * 0.31 + seed) * 2.6) / C + 40 + seed * 9, v = (y + Math.sin(x * 0.23 + seed * 2) * 3) / (C * 1.25) + 40, gu = Math.floor(u), gv = Math.floor(v);
      let d1 = 9, d2 = 9;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const D = Math.hypot(gu + i + hash(gu + i, gv + j) - u, gv + j + hash(gv + j + 7, gu + i) - v);
        if (D < d1) d2 = d1, d1 = D;
        else if (D < d2) d2 = D;
      }
      const gap = d2 - d1, hot = heat * (0.62 + 0.42 * Math.sin(x * 0.21 + seed * 1.7) * Math.cos(y * 0.17 + seed)) * (1.08 - q * 0.8);
      if (gap < 0.05 + hot * 0.12 && hot > 0.3) f.dot(X + x, Y + y, FIRE, Math.min(0.92, hot * 0.75 + (0.1 - gap) * 1.8));
      else if (gap < 0.2) f.groove(X + x, Y + y, X + x, Y + y, -0.2);
      else if (gap < 0.34) f.groove(X + x, Y + y, X + x, Y + y, 0.07); // the lifted lip of a flake
    }
}

/** Tongues of flame along a line, licking up and back; `n` of them, each on its own beat. */
function flames(f: FormCanvas, a: V, b: V, n: number, len: number, wide: number, q: Pose, seed: number) {
  const back = (q.wind || 0) * 46;
  for (let i = 0; i < n; i++) {
    const h = hash(i + seed, seed * 3), p = lerp(a, b, n > 1 ? i / (n - 1) : 0.5), beat = Math.sin(((q.clock || 0) + h) * TAU);
    const l = len * (0.62 + h * 0.5 + beat * 0.16);
    const st = strand(p, -96 - back - h * 22, 5, l / 5, -22 + h * 16, 24, (q.clock || 0) + h);
    f.next();
    for (let j = 0; j < 5; j++) f.limb(...st[j], ...st[j + 1], wide * (1 - j * 0.19), wide * (0.82 - j * 0.19), FIRE, 0.5, () => 0.1 - j * 0.15);
    f.limb(...st[0], ...st[2], wide * 0.5, 0.4, FIRE, 0.3, () => 0.26); // its white heart
  }
}

/**
 * A huge snarling dog head. (cx, cy) is the skull's center on the canvas, r its size in pixels,
 * jaw 0..1.3 how wide it gapes, tilt turns the whole head (negative = muzzle up).
 */
function head(f: FormCanvas, st: Style, cx: number, cy: number, r: number, jaw: number, tilt: number, o: HeadOpts, dim: number, q: Pose) {
  const d = turned(f, cx, cy, tilt * DEG, false, r); // head space is in skull radii
  const skin = o.skull ? BONE : st.hide, P = (u: number, v: number): V => d.T(u, v);
  const hinge: V = [-0.15, 0.42];
  const about = (x: number, y: number, a: number): V => {
    const dx = x - hinge[0], dy = y - hinge[1], c = Math.cos(a), s = Math.sin(a);
    return [hinge[0] + dx * c - dy * s, hinge[1] + dx * s + dy * c];
  };
  const U = (x: number, y: number) => about(x, y, -jaw * 0.2); // on the upper jaw
  const L = (x: number, y: number) => about(x, y, jaw * 0.56); // on the lower jaw
  const tooth = (a: V, b: V, w: number) => d.limb(a, b, w, 0.03, TOOTH, 0.9, () => 0.14);
  const horn = (from: V, lift: number, size: number) => {
    f.next();
    const pts = strand(P(...from), tilt - 122 + lift, 7, r * 0.44 * size, -50 - lift, 0);
    f.tube(pts, r * 0.32 * size, r * 0.03, BONE);
    for (let i = 1; i < 5; i++) {
      const [x, y] = pts[i], a = Math.atan2(pts[i + 1][1] - y, pts[i + 1][0] - x), w = r * 0.34 * size;
      f.groove(x - Math.sin(a) * w, y + Math.cos(a) * w, x + Math.sin(a) * w, y - Math.cos(a) * w, -0.26);
    }
  };
  // far side: an ear or a horn
  f.bias = dim - 0.22;
  if (o.horns) horn([0.1, -0.6], 16, 0.85);
  else {
    f.next();
    f.poly([P(-0.1, -0.7), P(-1, -1.7 - jaw * 0.2), P(-0.7, -0.5)], st.fur, 0.6 + dim);
  }
  f.bias = dim;
  // the gullet, wet and lit from the front, and a long tongue lying in it
  if (jaw > 0.12) {
    f.next();
    f.poly([hinge, U(2.15, 0.42), L(1.95, 0.5), L(0.3, 0.6)].map((p) => P(...(p as V))), MAW, (x, y) => 0.12 + (Math.hypot(x - cx, y - cy) / r) * 0.16);
    if (st.burnt) {
      f.next();
      d.ball(...lerp(U(0.5, 0.4), L(0.5, 0.5), 0.5), 0.42 + jaw * 0.2, 0.12 + jaw * 0.26, FIRE, 0.4);
    } else {
      f.next();
      const tip: V = L(1.9 + jaw * 0.2, 0.5 + jaw * 0.22);
      f.tube([P(...L(0.2, 0.5)), P(...L(1, 0.3)), P(...L(1.55, 0.34)), P(...tip)], r * 0.26, r * 0.13, st.gum);
      d.groove(L(0.5, 0.36), L(1.5, 0.3), -0.2);
    }
  }
  // lower jaw: far teeth, the bone of it, gums, near teeth
  f.next();
  for (let t = 0.75; t < 1.7; t += 0.3) tooth(L(t, 0.52), L(t, 0.26), 0.1);
  f.next();
  f.bias = dim - 0.1;
  f.tube([P(...L(-0.35, 0.3)), P(...L(0.1, 0.74)), P(...L(1.1, 0.74)), P(...L(1.95, 0.6))], r * 0.46, r * 0.23, skin);
  if (!o.skull) for (const v of [0.66, 0.86]) d.groove(L(0.1, v), L(1.5, v - 0.06), v > 0.8 ? -0.18 : 0.1);
  f.bias = dim;
  f.next();
  if (!o.skull) d.stroke(L(0.5, 0.56), L(1.8, 0.46), st.burnt ? MAW : st.gum, 0.55 + dim, 1.4);
  for (let t = 0.7; t < 1.6; t += 0.24) tooth(L(t, 0.54), L(t - 0.02, 0.28), 0.12);
  tooth(L(1.78, 0.54), L(1.7, -0.06), 0.17);
  // the skull and cheek: the great jaw muscle, the muzzle running out of it
  f.next();
  d.ball(-0.05, -0.05, 1.04, 0.92, skin);
  f.tube([P(...U(0.35, -0.1)), P(...U(1.1, 0.02)), P(...U(1.75, 0.06)), P(...U(2.14, 0.1))], r * 0.64, r * 0.36, skin);
  if (!o.skull) {
    f.next();
    d.limb([-0.5, -0.1], [0.22, 0.5], 0.52, 0.4, skin);
    if (!st.burnt) for (let i = 0; i < 5; i++) d.groove([-0.86 + i * 0.24, -0.4 + i * 0.05], [-0.3 + i * 0.2, 0.82 - i * 0.06], i % 2 ? 0.1 : -0.18);
    seam(d, st, [0.2, -0.3], [0.6, 0.12], [0.66, 0.5]);
  } else {
    f.next();
    d.limb([-0.75, 0.3], [0.55, 0.36], 0.2, 0.15, BONE); // cheek arch
    f.next();
    const b0 = f.bias;
    f.bias = -0.5;
    d.ball(-0.4, -0.02, 0.28, 0.16, MAW, 0.3);
    d.ball(...U(1.86, -0.08), 0.16, 0.11, MAW, 0.3);
    f.bias = b0;
    for (const [a, b] of [[[-0.7, -0.7], [-0.3, -0.45]], [[-0.3, -0.45], [-0.42, -0.24]], [[1.0, -0.5], [1.2, -0.1]]] as V[][]) d.stroke(a, b, FIRE, 0.45);
  }
  // the snarl: skin bunched up over the fangs, a lit bridge to the nose
  d.groove(U(0.7, -0.52), U(2.0, -0.2), 0.16);
  if (!o.skull) for (let k = 0; k < 4; k++) {
    d.groove(U(0.86 + k * 0.28, -0.42 + k * 0.07), U(1.06 + k * 0.28, 0.22), -0.2 - jaw * 0.08);
    d.groove(U(0.94 + k * 0.28, -0.42 + k * 0.07), U(1.14 + k * 0.28, 0.22), 0.1);
  }
  f.next();
  if (!o.skull) d.stroke(U(0.55, 0.42), U(2.12, 0.4), st.burnt ? MAW : st.gum, 0.5 + dim, 1.6);
  for (let t = 0.66; t < 1.7; t += 0.22) tooth(U(t, 0.42), U(t + 0.03, 0.66 + (Math.round(t * 50) % 3) * 0.04), 0.12);
  tooth(U(1.32, 0.42), U(1.34, 0.86), 0.15);
  tooth(U(1.88, 0.4), U(1.92, 1.08), 0.19);
  if (!o.skull) {
    f.next();
    d.ball(...U(2.3, -0.08), 0.22, 0.19, st.fur);
    d.dot(...U(2.32, -0.18), IRON, 0.95); // a wet nose
  }
  // the eye: deep in the bone, burning, under a brow like a shelf; or a stitched scar
  f.next();
  if (o.blind) {
    f.poly([U(0.34, -0.42), U(0.95, -0.2), U(0.8, 0.02), U(0.4, -0.06)].map((p) => P(...(p as V))), MAW, 0.5);
    d.stroke(U(0.36, -0.3), U(0.92, -0.08), st.sinew, 0.8);
    for (let i = 0; i < 3; i++) d.stroke(U(0.44 + i * 0.18, -0.42 + i * 0.06), U(0.4 + i * 0.18, 0.02 + i * 0.04), IRON, 0.7);
    d.stroke(U(0.6, 0), U(0.72, 0.4), st.gum, 0.3); // and what still weeps from it
  } else if (q.still) d.stroke(U(0.36, -0.12), U(0.9, 0), MAW, 0.1, 1.4); // shut
  else {
    f.poly([U(0.28, -0.46), U(1.0, -0.2), U(0.82, 0.08), U(0.36, 0.0)].map((p) => P(...(p as V))), MAW, 0.1);
    f.next();
    d.dot(...U(0.5, -0.17), st.eye, 0.2);
    d.dot(...U(0.6, -0.15), st.eye, 0.6);
    d.dot(...U(0.7, -0.12), st.eye, 0.99);
    d.dot(...U(0.6, -0.06), st.eye, 0.4);
    if (o.skull || st.burnt) d.dot(...U(0.42, -0.26), st.eye, 0.1);
  }
  f.next();
  d.limb(U(0.02, -0.62), U(1.04, -0.26), 0.24, 0.1, skin);
  d.groove(U(0.06, -0.8), U(0.9, -0.4), 0.14);
  // near side: a torn ear laid back, or a horn
  if (o.horns) horn([-0.2, -0.62], 0, 1);
  else {
    f.next();
    const lay = jaw * 0.25;
    f.poly([P(0, -0.74), P(-0.42, -1.4 - lay), P(-0.72, -1.22 - lay), P(-1.24, -1.62 - lay), P(-0.84, -0.42)], st.fur, 0.66 + dim);
    f.poly([P(-0.2, -0.78), P(-0.52, -1.14 - lay), P(-1, -1.36 - lay), P(-0.68, -0.62)], st.gum, 0.16 + dim);
  }
  // strings of drool (or slag) from the lower jaw
  if (jaw > 0.3 && !o.skull)
    for (const [t, n, ph] of [[1.62, 0.55 + jaw * 0.35, 0], [1.05, 0.35 + jaw * 0.2, 0.4]]) {
      const p = P(...L(t, 0.86)), s = strand(p, 90 + (q.wind || 0) * 60, 4, (n * r) / 4, 0, 14, (q.clock || 0) + ph);
      f.next();
      for (let i = 0; i < 4; i++) f.stroke(...s[i], ...s[i + 1], st.drool, 0.75 - i * 0.12);
      f.dot(...s[4], st.drool, 0.95);
    }
  f.bias = 0;
}

/** Draw the hound in one pose. */
function hound(st: Style, q: Pose): FormCanvas {
  const f = new FormCanvas(CELL.w, CELL.h);
  f.clipY = FLOOR;
  const wind = q.wind || 0, clock = q.clock || 0;
  // body space: origin on the floor under its middle, y up is negative
  const d = turned(f, CELL.ax, FLOOR, 0, false, 1);
  const T = d.T;
  const S: V = [6 + q.x, -43 + q.y]; // shoulder hump
  const H: V = [-28 + q.x, -36 + q.y * 0.8]; // hips
  const s = (x: number, y: number): V => [S[0] + x, S[1] + y], h = (x: number, y: number): V => [H[0] + x, H[1] + y];
  const sw = q.breathe;

  /** A broad paw at p (the ankle), flat on the floor when `lift` is 0, with four hooked claws. */
  const paw = (p: V, size: number, lift: number) => {
    const droop = Math.min(1, lift / 6) * 50;
    const go = (len: number, off: number): V => [p[0] + Math.cos(droop * DEG) * len - Math.sin(droop * DEG) * off, p[1] + Math.sin(droop * DEG) * len + Math.cos(droop * DEG) * off];
    f.next();
    d.limb(p, go(3.4 * size, 0.6), 3 * size, 2.9 * size, st.hide);
    for (let c = 0; c < 4; c++) {
      const k = go((0.6 + c * 2.1) * size, 1.6 * size), t = go((4 + c * 2.1) * size, 3.4 * size);
      f.next();
      d.ball(k[0], k[1], 1.9 * size, 1.7 * size, st.hide);
      d.limb([k[0] + 1, k[1] - 0.6], t, 1.3, 0.3, TOOTH, 0.9);
    }
  };
  const foreleg = (near: boolean, foot: V) => {
    f.bias = near ? 0 : -0.24;
    const root = s(near ? 7 : 1, 9), j = ik(...root, root[0] + 2 + foot[0], -6 - foot[1], 18, 18, 1);
    const elbow: V = [j.kx, j.ky], wrist: V = [j.fx, j.fy];
    if (near) f.shade(T(...root), T(...elbow), 10, -0.2), f.shade(T(...elbow), T(...wrist), 7, -0.2);
    f.next();
    bundle(d, st, root, elbow, 7.4, 7.2, 4, 0.3);
    d.limb(elbow, beside(root, elbow, 1.12, 1.5), 3.4, 1.4, st.hide); // the point of the elbow
    f.next();
    bundle(d, st, elbow, wrist, 4.2, 5, 2.7, 0.28);
    if (!st.burnt) d.stroke(beside(elbow, wrist, 0.45, -1.4), beside(elbow, wrist, 0.98, -0.8), st.sinew, 0.6 + f.bias); // the tendon that lifts the paw
    seam(d, st, beside(elbow, wrist, 0.1, 1), beside(elbow, wrist, 0.6, 0.6));
    paw(wrist, 1.12, foot[1]);
    if (st.burnt && near) {
      // the shackle that never came off, and its two last links
      f.next();
      d.limb(beside(elbow, wrist, 0.74, -3.4), beside(elbow, wrist, 0.74, 3.4), 1.9, 1.9, IRON);
      const l = strand(T(...beside(elbow, wrist, 0.74, 4.6)), 100 + wind * 60, 3, 3.2, 0, 20, clock);
      for (let k = 0; k < 2; k++) f.next(), f.ball(...lerp(l[k], l[k + 1], 0.5), k ? 1.2 : 1.9, k ? 2 : 1.4, IRON);
    }
    f.bias = 0;
  };
  const hindleg = (near: boolean, foot: V) => {
    f.bias = near ? 0 : -0.24;
    // it stands on its toes: thigh to a knee that points ahead, shin back to a high hock, then down to the paw
    const root = h(near ? 1 : -5, 3), px = root[0] - 4 + foot[0], py = -5.5 - foot[1];
    const hock0: V = [px - 5 - foot[1] * 0.5, py - 9 + foot[1] * 0.2];
    const j = ik(...root, ...hock0, 15, 14, -1), knee: V = [j.kx, j.ky], hock: V = [j.fx, j.fy], ankle: V = [hock[0] + 5, hock[1] + 9];
    if (near) f.shade(T(...root), T(...knee), 12, -0.2);
    f.next();
    d.limb(hock, ankle, 2.7, 2.5, st.hide);
    f.next();
    bundle(d, st, knee, hock, 4.2, 4.4, 2, 0.3);
    d.limb(hock, [hock[0] - 2.4, hock[1] - 2.4], 2, 1, st.hide); // the hock's point, and the tendon strung to it
    if (!st.burnt) d.stroke(beside(knee, hock, 0.4, -3), [hock[0] - 2, hock[1] - 2], st.sinew, 0.62 + f.bias);
    f.next();
    d.ball(root[0] - 1, root[1] - 3, 9.6, 11, st.hide);
    bundle(d, st, [root[0] - 2, root[1] - 5], knee, 8.6, 8.4, 4.2, 0.4);
    seam(d, st, [root[0] + 5, root[1] - 9], beside(root, knee, 0.4, 4), beside(root, knee, 0.95, 2));
    paw(ankle, 1, foot[1]);
    f.bias = 0;
  };
  const neck = (hx: number, hy: number, back: boolean) => {
    const a = back ? s(0, -11) : s(9, -2), b: V = [hx - 3, hy + 1];
    f.next();
    f.bias = back ? -0.2 : 0;
    bundle(d, st, a, b, back ? 9.4 : 12, back ? 8.4 : 10, back ? 6.6 : 8.4, 0.3);
    if (st.burnt) cracks(f, ...T(...lerp(a, b, 0.55)), 11, 8, back ? 5 : 6, back ? 0.8 : 1);
    f.bias = 0;
  };

  // ── far side and the back head
  hindleg(false, q.feet[0]);
  foreleg(false, q.feet[2]);

  // ── tail: a skinned whip with thorns of bone along it; burnt, bare vertebrae and an ember barb
  {
    const p = strand(T(...h(-10, -6)), 188 + q.tail * 5, 8, 4.2, 40 - q.tail * 4, 10, clock);
    f.next();
    if (!st.burnt) {
      f.tube(p, 3.6, 0.8, st.hide);
      for (let i = 1; i < 8; i++) {
        const a = Math.atan2(p[i + 1]?.[1] - p[i][1] || 0, p[i + 1]?.[0] - p[i][0] || -1);
        f.groove(p[i][0], p[i][1] - 3, p[i][0], p[i][1] + 3, -0.16);
        if (i % 2) f.next(), f.limb(...p[i], p[i][0] + Math.sin(a) * -4.4, p[i][1] + Math.cos(a) * 4.4 - 1, 1.2, 0.3, BONE);
      }
    } else {
      for (let i = 0; i < 8; i++) {
        f.next();
        f.ball(...p[i], 3 - i * 0.22, 2.7 - i * 0.2, BONE);
        f.next();
        f.dot((p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2, FIRE, 0.7);
        f.limb(p[i][0], p[i][1] - 1, p[i][0] - 2, p[i][1] - 5 + i * 0.3, 1, 0.3, BONE);
      }
      flames(f, p[8], p[8], 1, 13, 2.6, q, 71);
    }
  }
  const h2 = s(q.head2[0], q.head2[1]);
  neck(h2[0], h2[1], true);
  if (st.burnt) flames(f, T(h2[0] - 14, h2[1] + 6), T(h2[0] - 5, h2[1] - 5), 4, 19, 3.6, q, 31);
  else f.bias = -0.16, f.pelt(T(...s(-3, -15)), T(h2[0] - 5, h2[1] - 3), 7, 6, st.fur, { len: 7, fall: 0.25, sway: -0.7 - wind, seed: 5 }), f.bias = 0;
  head(f, st, ...T(...h2), 9.6, q.head2[2], q.head2[3], st.head2, -0.12, q);

  // ── the trunk: gaunt loins, a barrel of ribs, an enormous hump of shoulder
  f.next();
  d.ball(...h(-1, 0), 14, 12.6, st.hide);
  d.limb(h(2, 1), s(-8, 4), 10.4, 14.6, st.hide);
  d.ball(...s(-4, 2), 18 + sw * 0.6, 17 + sw, st.hide);
  // the belly drawn up under the ribs
  seam(d, st, h(8, 8), h(17, 11), s(-6, 17));
  if (!st.burnt) {
    // bare ribs, the meat between them, and the edge of the great muscle of the back over them
    for (let k = 0; k < 5; k++) {
      const x = -8 - k * 4.6;
      f.next();
      const top = s(x + 2, -2 + k * 1.2), mid = s(x - 1, 7 + k * 0.6), low = s(x + 3, 15 - k * 0.9 + sw);
      d.stroke([top[0] + 2, top[1]], [mid[0] + 2, mid[1]], MAW, 0.4, 2);
      d.stroke([mid[0] + 2, mid[1]], [low[0] + 2, low[1]], MAW, 0.4, 2);
      f.next();
      d.limb(top, mid, 1.3, 1.4, BONE);
      d.limb(mid, low, 1.4, 0.9, BONE);
    }
    f.next();
    bundle(d, st, s(-6, -9), h(4, -4), 10, 8.6, 5, 0.3);
    seam(d, st, s(-14, -2), h(12, 1), h(2, 1));
  } else {
    cracks(f, ...T(...s(-14, 0)), 30, 19, 1, 1);
    // the flank has burnt through: a furnace behind bars of bone
    const c = s(-15, 6);
    f.next();
    d.ball(...c, 12.4, 8.6 + sw * 0.4, MAW, 0.4);
    f.next();
    d.ball(c[0], c[1] + 1, 10, 6.4 + sw * 0.6, FIRE, 0.5);
    f.next();
    d.ball(c[0] - 1, c[1] + 2, 5.6, 3.4 + sw * 0.6, FIRE, 0.15);
    for (let k = 0; k < 5; k++) {
      const x = c[0] - 9.6 + k * 4.8, b = 1.5 - Math.abs(k - 2) * 0.8;
      f.next();
      d.limb([x + 1.6, c[1] - 9 - b], [x - 0.6, c[1]], 1.3, 1.4, BONE);
      d.limb([x - 0.6, c[1]], [x + 2, c[1] + 8.6 + b], 1.4, 0.8, BONE);
    }
  }
  // the shoulder: blade, the cap of muscle over it, the breast swelling ahead
  f.next();
  d.ball(...s(9, 7), 11.6 + sw, 13 + sw, st.hide);
  if (!st.burnt) for (let k = 0; k < 5; k++) d.groove(s(16 - k * 1.4, -3 + k), s(5 + k, 10 + k * 2.4), k % 2 ? 0.1 : -0.17);
  f.next();
  bundle(d, st, s(-3, -12), s(7, 11), 11, 14 + sw * 0.4, 7, 0.36);
  f.next();
  bundle(d, st, s(-11, -9), s(2, 5), 7.6, 8.4, 3.4, 0.4);
  seam(d, st, s(-9, 0), s(-1, 6), s(5, 15));
  seam(d, st, s(6, -14), s(13, -4), s(13, 8));
  if (st.burnt) cracks(f, ...T(...s(2, -1)), 18, 20, 3, 1.1);
  else {
    // veins, fat as ropes, over the shoulder and haunch
    for (const pts of [[s(-2, -10), s(3, -5), s(2, 1), s(7, 6)], [s(3, -5), s(9, -3), s(12, 4)], [h(-2, -8), h(4, -5), h(5, 0)]])
      for (let i = 0; i + 1 < pts.length; i++) {
        d.stroke(pts[i], pts[i + 1], VEIN, 0.45);
        d.groove([pts[i][0], pts[i][1] - 1], [pts[i + 1][0], pts[i + 1][1] - 1], 0.16);
      }
  }

  // ── near legs, over the body
  hindleg(true, q.feet[1]);
  if (st.burnt) cracks(f, ...T(...h(1, 2)), 12, 13, 8, 0.95);
  foreleg(true, q.feet[3]);
  if (st.burnt) {
    cracks(f, ...T(...s(8, 14)), 9, 12, 9, 0.95);
  }

  // ── what grows from its back: a rag of black pelt with bone spurs through it, or a mane of fire
  const ridge = (t: number): V => {
    const p = lerp(h(-7, -9), s(2, -17), Math.min(1, t * 1.25));
    return [p[0] + Math.max(0, t - 0.8) * 46, p[1] + Math.max(0, t - 0.8) * 20 - Math.sin(t * Math.PI) * 1.5];
  };
  if (st.burnt) {
    flames(f, T(...ridge(0.06)), T(...ridge(0.5)), 6, 15, 3.8, q, 11);
    flames(f, T(...ridge(0.46)), T(...ridge(0.98)), 7, 29, 5.4, q, 17);
    // what it was put down with the first time: spears and spikes, snapped off in its back
    for (const [t, lean, l] of [[0.1, -30, 11], [0.3, 6, 17], [0.48, -24, 13], [0.66, -4, 21], [0.86, -30, 15]]) {
      const p = T(...ridge(t)), a = (lean - 90) * DEG, tip: V = [p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l];
      f.next();
      f.limb(p[0], p[1] + 4, ...tip, 1.7, 1.3, IRON);
      f.limb(...tip, tip[0] + Math.cos(a + 0.9) * 2.4, tip[1] + Math.sin(a + 0.9) * 2.4, 1.1, 0.4, IRON);
      f.next();
      f.dot(p[0], p[1] + 4, FIRE, 0.95), f.dot(p[0] + 1, p[1] + 5, FIRE, 0.6), f.dot(p[0] - 1, p[1] + 5, FIRE, 0.5);
    }
  } else {
    // bone spurs, no two alike, and the pelt closing round their roots
    for (const [t, l, back] of [[0.02, 6, 0.9], [0.16, 11, 0.7], [0.27, 8, 0.9], [0.4, 15, 0.6], [0.53, 11, 0.8], [0.66, 19, 0.55], [0.79, 13, 0.7], [0.93, 16, 0.9]]) {
      const [x, y] = ridge(t);
      f.next();
      d.limb([x, y + 3], [x - l * back * 0.4, y - l * 0.62], 2.3, 1.3, BONE);
      d.limb([x - l * back * 0.4, y - l * 0.62], [x - l * back, y - l], 1.3, 0.25, BONE);
    }
    f.pelt(T(...h(-9, -8)), T(...h(4, -10)), 5, 5.4, st.fur, { len: 7, fall: 0.7, sway: -0.3 - wind * 0.8, seed: 3 });
    f.pelt(T(...h(9, -12)), T(...s(-14, -14)), 3.4, 3.8, st.fur, { len: 5, fall: 0.6, sway: -0.5 - wind * 0.8, seed: 4 });
    f.pelt(T(...s(-9, -13)), T(...s(8, -11)), 6, 6.6, st.fur, { len: 10, fall: 0.7, sway: -0.45 - wind * 0.8, seed: 7 });
  }

  // ── the front head, the bigger of the two
  const h1 = s(q.head[0], q.head[1]);
  neck(h1[0], h1[1], false);
  if (st.burnt) flames(f, T(...s(8, -13)), T(h1[0] - 7, h1[1] - 8), 5, 17, 4, q, 47);
  else {
    f.pelt(T(...s(8, -8)), T(h1[0] - 7, h1[1] - 3), 8, 7.4, st.fur, { len: 8, fall: 0.35, sway: -0.75 - wind, seed: 9 }); // hackles
    // the spiked collar, and its chain snapped off short
    const c = s(q.head[0] * 0.42 + 3.5, q.head[1] * 0.42 + 1), a = Math.atan2(h1[1] - S[1], h1[0] - S[0]) + Math.PI / 2, u: V = [Math.cos(a), Math.sin(a)];
    f.next();
    d.limb([c[0] - u[0] * 10, c[1] - u[1] * 10], [c[0] + u[0] * 11, c[1] + u[1] * 11], 2.7, 2.7, IRON);
    for (let k = -1; k <= 2; k++) {
      const p: V = [c[0] + u[0] * k * 5.4, c[1] + u[1] * k * 5.4];
      f.next();
      d.limb(p, [p[0] + u[1] * 4.6, p[1] - u[0] * 4.6 + 0.6], 1.7, 0.3, IRON);
    }
    const links = strand(T(c[0] + u[0] * 12, c[1] + u[1] * 12), 96 + wind * 50, 5, 3.4, 0, 16, clock);
    for (let k = 0; k < 5; k++) f.next(), f.ball(...lerp(links[k], links[k + 1], 0.5), k % 2 ? 1.2 : 2.3, k % 2 ? 2.4 : 1.9, IRON), k % 2 || f.dot(...lerp(links[k], links[k + 1], 0.5), MAW, 0);
  }
  head(f, st, ...T(...h1), 11.4, q.head[2], q.head[3], st.head1, 0, q);

  // stars circling its heads while it is dazed
  if (q.dizzy !== undefined) {
    f.next();
    for (let k = 0; k < 4; k++) {
      const a = (q.dizzy + k / 4) * TAU;
      const [x, y] = T(h1[0] + 2 + Math.cos(a) * 14, h1[1] - 19 + Math.sin(a) * 4);
      f.dot(x, y, FIRE, 0.99);
      if (Math.sin(a) > 0) for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) f.dot(x + ox, y + oy, FIRE, 0.7); // bigger in front
    }
  }
  return f;
}

// ---------------------------------------------------------------- the two forms

const VEIN = ramp('#1c0620', '#3a1040', '#5e2458', '#8a4070');

const FLAYED: Style = {
  hide: ramp('#16030a', '#320812', '#540f1a', '#7a1a20', '#9e2c28', '#bc4a3e', '#d87460', '#f0a890'),
  fur: made('fur', '#060408', '#100c12', '#1e181e', '#30282e', '#4a3e42', '#6e5e5e'),
  gum: ramp('#3a0814', '#741828', '#aa3440', '#d8686a', '#f4a8a0'),
  sinew: ramp('#5a2a30', '#94605c', '#c89c8c', '#ecd4c0'),
  eye: ramp('#905c08', '#f0b818', '#fff080', '#ffffff'),
  drool: ramp('#6a7a70', '#a0b4a4', '#dcecdc'),
  burnt: false,
  head1: { collar: true },
  head2: { blind: true },
};

const CINDER: Style = {
  hide: made('hide', '#050305', '#0f0b0e', '#1c161a', '#2e2628', '#463a3a', '#685652', '#907870'),
  fur: ramp('#040304', '#0c0808', '#1c1414', '#2a1e1e'),
  gum: FIRE,
  sinew: FIRE,
  eye: ramp('#a01008', '#ff4018', '#ffb070', '#fff4d8'),
  drool: FIRE,
  burnt: true,
  head1: { horns: true },
  head2: { skull: true, horns: true },
};

// ---------------------------------------------------------------- the animations

const stand = (o: Partial<Pose>): Pose => ({ x: 0, y: 0, feet: [[0, 0], [0, 0], [0, 0], [0, 0]], head: [31, 0, 0.3, 0], head2: [16, -28, 0.2, -8], tail: 3, breathe: 0, ...o });
const mixV = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** A heavy prowl: diagonal pairs of legs, the hump rolling, the heads swinging out of step. */
function walk(t: number): Pose {
  const a = t * TAU, s = Math.sin(a), c = Math.cos(a);
  const foot = (ph: number): V => [7 * Math.sin(a + ph), Math.max(0, Math.cos(a + ph)) * 4];
  const bob = 0.5 - 0.5 * Math.cos(a * 2);
  return stand({
    y: bob,
    feet: [foot(Math.PI), foot(0), foot(0), foot(Math.PI)],
    head: [31, bob + s * 1.5, 0.3 + 0.12 * s, 4 + s * 4],
    head2: [16, -28 - bob - c * 1.5, 0.4 - 0.2 * c, -8 + c * 5],
    tail: 3 + s * 2.5,
    breathe: 0.5 + 0.5 * c,
    wind: 0.15,
  });
}
/** Coiled to spring, growling: low on its haunches, shaking with it. */
function crouch(t: number): Pose {
  const s = Math.sin(t * TAU), q = Math.sin(t * TAU * 2);
  return stand({ y: 7 + s * 0.6, x: -2, feet: [[-6, 0], [-4, 0], [8, 0], [10, 0]], head: [33, 9 + q * 0.6, 0.75 + q * 0.12, 8], head2: [18, -18 + s * 0.8, 0.85 - q * 0.12, 0], tail: -2 + q, breathe: 0.6 + s * 0.6 });
}
/** The charge: a gallop, gathering and stretching. */
function charge(t: number): Pose {
  const u = 0.5 - 0.5 * Math.cos(t * TAU); // 0 = gathered, 1 = stretched
  const A: V[] = [[8, 0], [10, 4], [-6, 3], [-4, 0]], B: V[] = [[-14, 3], [-10, 0], [14, 0], [16, 5]];
  return stand({ x: 2, y: 3 - u * 2.5, feet: A.map((p, i) => mixV(p, B[i], u)), head: [34, 5 - u * 2, 1 + 0.1 * Math.sin(t * TAU * 2), 6 - u * 6], head2: [20, -22 - u * 2, 1.1, -4 - u * 6], tail: 3 + u * 5, breathe: u, wind: 0.8 });
}
/** In the air: every leg flung out, the tail streaming. */
function leap(t: number): Pose {
  const s = Math.sin(t * TAU);
  return stand({ y: -4, feet: [[-16, 8 + s], [-12, 6 - s], [16, 10 - s], [18, 12 + s]], head: [33, -3, 1.1 + s * 0.1, -6], head2: [18, -30, 0.9 - s * 0.1, -14], tail: 7 + s * 2, wind: 0.7 });
}
/** Both heads thrown back, howling: the muzzles point at the sky and the chest heaves. */
function howl(t: number): Pose {
  const s = Math.sin(t * TAU), q = Math.sin(t * TAU * 3);
  return stand({ y: 1, feet: [[-2, 0], [2, 0], [2, 0], [6, 0]], head: [25, -16 - s, 1.1 + q * 0.1, -52 + s * 4], head2: [7, -32 + s, 1.15 - q * 0.1, -60 - s * 4], tail: 8 + s * 2, breathe: 1.4 + s * 0.8 });
}
/** The snap: jaws wide, then shut hard on nothing. */
function bite(t: number): Pose {
  const jaw = t < 0.5 ? 1.3 - t * 0.4 : 1.1 - (t - 0.5) * 2;
  return stand({ x: 3 + t * 2, y: 2, feet: [[-8, 0], [-4, 0], [10, 0], [13, 0]], head: [36 + t * 2, 5, jaw, 4], head2: [16 + t, -26, 0.3 + (1 - t) * 0.6, -6] });
}
/** Dazed against the wall: sagging, the heads rolling, stars round them. */
function stun(t: number): Pose {
  const s = Math.sin(t * TAU), c = Math.cos(t * TAU);
  return stand({ y: 8 + s * 0.7, x: s * 1.2, feet: [[-8, 0], [-12, 0], [10, 0], [6, 0]], head: [28 + c, 12 + s, 0.5, 14 + s * 8], head2: [12 - c, -12 - s, 0.4, 10 - s * 10], tail: -4, breathe: 0.5 + c * 0.5, dizzy: t });
}
/** Collapsed on its side, legs splayed, both heads on the floor: it looks dead. */
const DOWN = stand({ y: 14, x: -2, feet: [[-14, 0], [-18, 0], [16, 0], [20, 0]], head: [30, 17, 0.6, 16], head2: [6, 14, 0.4, 20], tail: -6, still: true });

function houndSheet(st: Style): SheetBuilder {
  const b = new SheetBuilder(CELL.w, CELL.h, CELL.ax, CELL.ay);
  const rim = st.burnt ? hex('#ff7a30') : hex('#8a94d0'); // its own fire, or the moon over the kennels
  const draw = (q: Pose) => hound(st, q).resolve({ rim, contour: 0.12 });
  const cycle = (pose: (t: number) => Pose, n: number) => Array.from({ length: n }, (_, i) => draw({ ...pose(i / n), clock: i / n }));
  b.add('walk', ...cycle(walk, 12));
  b.add('crouch', ...cycle(crouch, 6));
  b.add('charge', ...cycle(charge, 8));
  b.add('leap', ...cycle(leap, 4));
  b.add('howl', ...cycle(howl, 8));
  b.add('bite', ...cycle(bite, 4));
  b.add('stun', ...cycle(stun, 8));
  b.add('down', draw(DOWN));
  return b;
}

export const buildHoundSheet = () => houndSheet(FLAYED);
export const buildCinderHoundSheet = () => houndSheet(CINDER);
