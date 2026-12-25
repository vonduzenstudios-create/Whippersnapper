// The Hollow Colossus as a walking knight (0.27.0, the Foundry trial fight; remade in 0.36.0):
// a jointed puppet in the Bell-Mother's style. Hips, a leaning torso, a helm, a sword arm and a
// shield arm of two bones each, legs solved from where the feet stand. `knight()` draws one
// pose; every animation is a pose computed from a clock.
//   Armored: black steel edged in brass, a death's head for a visor, a torn war-cloak, and a
//     furnace burning behind a little rose window in his chest.
//   `bare`: the plate is gone and what wore it shows. A cage of iron bands round a furnace
//     fire, charred limbs that crack over embers, a crown and a sword of flame.
// Everything faces right.
import { SheetBuilder, hex } from './pixel';
import { FormCanvas, made, ramp, Ramp, strand, V } from './form';
import { cracks, FIRE, flames } from './fire';
import { hash2 } from '../core/util';

/** Wide and tall enough for the whole sword wherever he swings it. */
export const IK_CELL = { w: 336, h: 288, ax: 168, ay: 282 };
const GY = IK_CELL.ay;
const DEG = Math.PI / 180, TAU = Math.PI * 2;

// the same steel, brass and cloth as the giant he is in the Foundry's depths (art_colossus.ts)
const STEEL = made('metal', '#08080f', '#141623', '#242838', '#383f54', '#566079', '#828da8', '#ccd8ea');
const DARK = made('metal', '#06060c', '#11121c', '#1f2230', '#323748', '#4c5468', '#76809a');
const MAIL = made('scales', '#07070d', '#14151f', '#252834', '#3c4152', '#5c6276');
const BRASS = made('metal', '#241008', '#4e2a10', '#84521c', '#b8822e', '#e4b850', '#fff0a8');
const CLOTH = made('cloth', '#160409', '#340a12', '#58121c', '#7e1c26', '#a43434', '#cc5c4c');
const MANE = ramp('#1c0408', '#420c14', '#701620', '#a0282a', '#cc4a3a', '#ec8860');
const LINING = ramp('#0a0408', '#1a0a10', '#2c1218', '#401c22');
const BLADE = made('metal', '#141a28', '#303a50', '#5a6a86', '#8c9cb6', '#c0cee0', '#ffffff');
const CHAR = made('hide', '#050408', '#0f0c12', '#1c181e', '#2e282e', '#453c40', '#62565a');
const SOOT = ramp('#040306', '#0e0a10', '#1c1418', '#2c2226');
const GRIP = made('wood', '#180a08', '#341810', '#54281a', '#7a4028');

export interface Pose {
  ox: number;
  oy: number;
  lean: number;
  footN: V;
  footF: V;
  /** Sword arm and shield arm: upper arm and forearm, screen angles in degrees (0 = ahead, 90 = down). */
  armN: V;
  armF: V;
  /** The blade's angle from his fist. */
  sw: number;
  head: number;
  /** How far cloth and plume hang off true (-1..1), and the flicker of the fire (0..1). */
  sway: number;
  flick: number;
  /** The far hand is on the hilt too (the shield hangs at his back). */
  grip?: boolean;
}

const at = (p: V, a: number, len: number): V => [p[0] + Math.cos(a * DEG) * len, p[1] + Math.sin(a * DEG) * len];
const mixn = (a: number, b: number, t: number) => a + (b - a) * t;
const mixv = (a: V, b: V, t: number): V => [mixn(a[0], b[0], t), mixn(a[1], b[1], t)];
const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
function knee(hip: V, foot: V, l1: number, l2: number): V {
  const dx = foot[0] - hip[0], dy = foot[1] - hip[1];
  const d = Math.min(l1 + l2 - 0.5, Math.max(6, Math.hypot(dx, dy)));
  const a = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const base = Math.atan2(dy, dx);
  return [hip[0] + Math.cos(base - a) * l1, hip[1] + Math.sin(base - a) * l1];
}

export function knight(P: Pose, bare: boolean): FormCanvas {
  const f = new FormCanvas(IK_CELL.w, IK_CELL.h);
  f.clipY = GY + 2;
  const hip: V = [IK_CELL.ax + P.ox, GY - 68 + P.oy];
  const ln = P.lean * DEG, cl = Math.cos(ln), sl = Math.sin(ln);
  const B = (x: number, y: number): V => [hip[0] + x * cl - y * sl, hip[1] + x * sl + y * cl];
  const limb = (a: V, b: V, r0: number, r1: number, r: Ramp, flat = 1, tone?: (t: number) => number) => f.limb(a[0], a[1], b[0], b[1], r0, r1, r, flat, tone);
  const line = (a: V, b: V, r: Ramp, lit: number, thick = 1) => f.stroke(a[0], a[1], b[0], b[1], r, lit, thick);
  const cut = (a: V, b: V, d: number) => f.groove(a[0], a[1], b[0], b[1], d);
  /** The point `t` of the way from a to b, `off` pixels to the side (+ = clockwise of the way it runs). */
  const by = (a: V, b: V, t: number, off = 0): V => {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    return [a[0] + dx * t - (dy / l) * off, a[1] + dy * t + (dx / l) * off];
  };
  const PL = bare ? CHAR : STEEL, TRIM = bare ? DARK : BRASS;
  const fl = P.flick, blow = 10 + P.sway * 30;
  const fire = (a: V, b: V, n: number, len: number, wide: number, seed: number) => flames(f, a, b, n, len, wide, { clock: fl, back: blow, seed });
  /** A rim round a limb at `t`: a raised band of trim, dark under it. */
  const rim = (a: V, b: V, t: number, r: number, thick = 2) => {
    cut(by(a, b, t + 0.04, -r), by(a, b, t + 0.04, r), -0.3);
    line(by(a, b, t, -r), by(a, b, t, r), TRIM, 0.66, thick);
    f.dot(...by(a, b, t, r * 0.5), TRIM, 0.98);
  };
  /** Furnace light leaking from a joint. */
  const leak = (a: V, b: V, heat = 0.5) => {
    line(a, b, SOOT, 0.2, 2.6);
    line(a, b, FIRE, heat + fl * 0.12);
    f.dot((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, FIRE, 0.86);
  };
  const rivet = (p: V) => {
    f.dot(p[0], p[1], TRIM, 0.98);
    f.dot(p[0] + 1, p[1] + 1, SOOT, 0.3);
  };

  const leg = (h: V, foot: V, dim: number) => {
    const ft: V = [IK_CELL.ax + foot[0], GY - 9 - foot[1]], kn = knee(h, ft, 35, 32);
    if (!dim) f.shade(h, kn, 17, -0.2);
    f.bias = dim;
    f.next();
    limb(h, kn, 11.5, 9, bare ? CHAR : MAIL);
    limb(kn, ft, 8.6, 6.8, bare ? CHAR : MAIL);
    // sabaton: a sole, a heel, lames lapping over the instep to a point
    f.next();
    limb([ft[0] - 6, ft[1] + 5], [ft[0] + 14, ft[1] + 6], 4.6, 3.4, PL);
    limb([ft[0] + 12, ft[1] + 5.6], [ft[0] + 23, ft[1] + 7.4], 3.8, 0.8, PL);
    for (let k = 3; k >= 0; k--) {
      f.next();
      f.ball(ft[0] + k * 4.4, ft[1] + 1 + k * 1.5, 7.4 - k * 0.7, 6.8 - k * 0.9, PL, 0.25);
      cut([ft[0] + k * 4.4 + 4, ft[1] - 5 + k * 2.2], [ft[0] + k * 4.4 + 6.4, ft[1] + 5], -0.2);
    }
    cut([ft[0] - 9, ft[1] + 8], [ft[0] + 18, ft[1] + 9], -0.3);
    // cuisse: swelling over the thigh, two lames at the bottom
    f.next();
    const c1 = by(h, kn, 0.3, -1);
    limb(h, c1, 13, 13.8, PL);
    limb(c1, by(h, kn, 0.78), 13.8, 11, PL);
    cut(by(h, kn, 0.08, -5), by(h, kn, 0.74, -4), 0.16); // the ridge down the front
    cut(by(h, kn, 0.08, -3.4), by(h, kn, 0.74, -2.6), -0.18);
    for (const t of [0.56, 0.68]) {
      cut(by(h, kn, t, -12), by(h, kn, t, 12), -0.3);
      cut(by(h, kn, t + 0.035, -12), by(h, kn, t + 0.035, 12), 0.14);
    }
    if (!bare) rim(h, kn, 0.8, 10);
    // greave: a calf behind the shin, a sharp keel in front, flared over the foot
    f.next();
    const g0 = by(kn, ft, 0.18), g1 = by(kn, ft, 0.42, 1.6), g2 = by(kn, ft, 0.88);
    limb(g0, g1, 9.4, 10.6, PL);
    limb(g1, g2, 10.6, 8.2, PL);
    cut(by(kn, ft, 0.2, -5.4), by(kn, ft, 0.86, -4), 0.2);
    cut(by(kn, ft, 0.2, -3.6), by(kn, ft, 0.86, -2.4), -0.2);
    cut(by(kn, ft, 0.3, 4), by(kn, ft, 0.8, 3.4), -0.14);
    if (!bare) rim(kn, ft, 0.92, 8.4);
    else cracks(f, ...by(h, kn, 0.45), 14, 15, dim ? 4 : 2, 1), cracks(f, ...by(kn, ft, 0.5), 11, 14, dim ? 6 : 5, 0.9);
    // poleyn: a dome, a wing guarding the back of the knee, a spike
    f.next();
    leak(by(h, kn, 0.93, -8), by(h, kn, 0.93, 8), 0.42);
    const back = Math.atan2(ft[1] - h[1], ft[0] - h[0]) / DEG + 90;
    f.next();
    f.poly([at(kn, back - 50, 7), at(kn, back - 24, 17), at(kn, back, 13), at(kn, back + 24, 17), at(kn, back + 50, 7)], TRIM, (x, y) => 0.5 - (y - kn[1]) * 0.03);
    f.next();
    f.ball(kn[0] + 1, kn[1], 10.4, 9.8, bare ? DARK : STEEL);
    f.next();
    limb(at(kn, back + 180, 5), at(kn, back + 176, 14.6), 3.6, 0.5, TRIM);
    line(at(kn, back + 100, 9), at(kn, back + 180, 8.4), TRIM, 0.8, 1.6);
    line(at(kn, back + 180, 8.4), at(kn, back + 260, 9), TRIM, 0.6, 1.6);
    if (bare) f.next(), f.disc(kn[0], kn[1], 2.6, FIRE, 0.6 + fl * 0.3);
    f.bias = 0;
  };

  /** An arm in plate, without its hand. Returns where the hand is. */
  const arm = (sh: V, a: V, dim: number, el = at(sh, a[0], 31), hand = at(el, a[1], 29)): V => {
    if (!dim) f.shade(sh, el, 14, -0.2), f.shade(el, hand, 13, -0.2);
    f.bias = dim;
    f.next();
    limb(sh, el, 9.6, 7.6, bare ? CHAR : MAIL);
    limb(el, hand, 7.6, 6.6, bare ? CHAR : MAIL);
    f.next();
    limb(sh, by(sh, el, 0.74), 11.4, 9.4, PL); // rerebrace
    cut(by(sh, el, 0.1, -4), by(sh, el, 0.7, -3.4), 0.16);
    if (!bare) rim(sh, el, 0.77, 9);
    f.next();
    limb(by(el, hand, 0.2), by(el, hand, 0.66), 9.6, 8.2, PL); // vambrace
    cut(by(el, hand, 0.22, -3.6), by(el, hand, 0.62, -3), 0.16);
    cut(by(el, hand, 0.22, -2), by(el, hand, 0.62, -1.6), -0.18);
    if (bare) cracks(f, ...by(sh, el, 0.5), 11, 13, dim ? 3 : 7, 1), cracks(f, ...by(el, hand, 0.5), 11, 11, dim ? 8 : 9, 1);
    // couter: a dome with a spike off the point of the elbow
    f.next();
    leak(by(sh, el, 0.9, -7), by(sh, el, 0.9, 7), 0.42);
    f.next();
    const out = (a[0] + a[1]) / 2 + (Math.sin((a[1] - a[0]) * DEG) > 0 ? -90 : 90);
    limb(at(el, out, 4), at(el, out, 17), 4.2, 0.5, TRIM);
    f.next();
    f.ball(el[0], el[1], 9.4, 9, bare ? DARK : STEEL);
    line(at(el, out + 90, 8), at(el, out, 7), TRIM, 0.72, 1.6);
    line(at(el, out, 7), at(el, out - 90, 8), TRIM, 0.6, 1.6);
    // the gauntlet's cuff, flared like a bell
    f.next();
    limb(by(el, hand, 0.62), by(el, hand, 0.94), 11.8, 8.4, PL);
    for (const o of [-6, 0, 6]) cut(by(el, hand, 0.56, o), by(el, hand, 0.92, o * 0.8), o ? -0.16 : 0.12);
    if (!bare) rim(el, hand, 0.58, 11);
    f.bias = 0;
    return hand;
  };
  /** An iron fist at `h` closed round something that runs along `axis` degrees: four plated fingers over it, a thumb. */
  const fist = (h: V, axis: number, dim: number) => {
    f.bias = dim;
    f.next();
    f.ball(h[0], h[1], 10, 9, PL, axis * DEG);
    for (let i = 3; i >= 0; i--) {
      const c = at(h, axis, (i - 1.5) * 4.7);
      f.next();
      limb(at(c, axis + 90, 6), at(c, axis - 90, 5.6), 3.2, 3, PL);
      cut(at(c, axis - 90, 0.6), at(c, axis - 90, 3), -0.26); // the joint
      f.next();
      f.ball(...at(c, axis + 90, 6.4), 2.7, 2.7, TRIM); // a knuckle stud
    }
    if (bare) f.next(), line(at(h, axis, -7), at(h, axis, 7), FIRE, 0.4 + fl * 0.2);
    f.bias = 0;
  };
  /** Five lames of pauldron stepping down the arm, the top one crowned with spikes. */
  const pauldron = (sh: V, a: number, dim: number, size = 1) => {
    const deg = a * 0.45 + (90 + P.lean) * 0.55, top = at(sh, deg + 180, 5);
    f.bias = dim;
    f.next();
    for (const [o, l, r] of [[-12, 13, 3.4], [-4, 18, 4], [5, 14, 3.4]]) { // spikes, drawn first so the dome holds their roots
      const q = at(at(top, deg + 180, 8 * size), deg - 90, o * size);
      limb(q, at(q, deg + 180 - o * 1.6, l * size), r * size, 0.5, bare ? DARK : BRASS);
    }
    for (let k = 4; k >= 0; k--) {
      const c = at(top, deg, k * 5.6 * size), w = (19 - k * 1.5) * size;
      f.next();
      f.ball(c[0], c[1], w, w * 0.72, bare ? DARK : STEEL, (deg - 90) * DEG);
      const e = [-1, -0.5, 0, 0.5, 1].map((u) => at(at(c, deg - 90, u * w * 0.94), deg, w * 0.7 * Math.sqrt(1 - u * u * 0.86)));
      for (let i = 0; i < 4; i++) line(e[i], e[i + 1], TRIM, 0.76 - i * 0.1, k ? 1 : 2);
    }
    // the dome is fluted like a shell, from its crown to the rim
    for (const o of [-12, -7, -2, 3, 8, 13]) {
      const u = at(at(top, deg + 180, 10 * size), deg - 90, o * 0.45 * size), v = at(at(top, deg, 9 * size), deg - 90, o * size);
      cut(u, v, -0.2);
      cut([u[0] + 1, u[1]], [v[0] + 1, v[1]], 0.12);
    }
    f.next();
    for (const o of [-10, 0, 10]) rivet(at(at(top, deg, 7), deg - 90, o * size));
    f.bias = 0;
  };

  const shF = B(17, -52), shN = B(-11, -50);

  // ── behind everything: a war-cloak torn to ribbons, or the last smoking shreds of it
  f.clipY = GY + 1;
  f.next();
  f.bias = -0.08;
  f.cloth(Array.from({ length: 9 }, (_, i) => {
    const u = i / 8, rag = 0.74 + hash2(i, 4) * 0.3 + (i % 2) * 0.1;
    return strand(B(4 - u * 28, -61 + u * 9), 94 + u * 16 + P.lean * 0.35 + P.sway * 26 * (0.6 + u), 9, ((bare ? 58 : 112) * rag) / 9, -P.sway * 24, 9, fl + u * 0.4);
  }), bare ? SOOT : CLOTH, { folds: 8, lining: bare ? SOOT : LINING, trim: bare ? FIRE : BRASS, trimAt: bare ? 0.95 : 0.97 });
  f.bias = 0;
  f.clipY = GY + 2;

  // ── far side: the shield arm, the shield (or the shield slung at his back), the far leg
  const gripEl = at(shN, P.armN[0], 31), gripHand = at(gripEl, P.armN[1], 21);
  const handF = P.grip ? gripHand : at(at(shF, P.armF[0], 31), P.armF[1], 29);
  {
    // a kite shield, its face toward us: riveted steel, a brass rim, the furnace sun he was made to guard
    const c: V = P.grip ? B(-20, -32) : at(handF, P.armF[1] - 30, 6), a = (P.grip ? 80 : P.armF[1] + 75) * DEG + (P.grip ? ln : 0);
    const S = (x: number, y: number): V => [c[0] + x * Math.cos(a) - y * Math.sin(a), c[1] + x * Math.sin(a) + y * Math.cos(a)];
    const edge: V[] = [[-34, -14], [-37, 0], [-34, 14], [-20, 20], [2, 20], [24, 12], [46, 0], [24, -12], [2, -20], [-20, -20]];
    if (!P.grip) arm(shF, P.armF, -0.2), pauldron(shF, P.armF[0], -0.2, 0.86);
    f.bias = P.grip ? -0.28 : -0.04;
    f.plate(edge.map(([x, y]) => S(x, y)), bare ? DARK : STEEL, 1, TRIM);
    edge.forEach((p, i) => line(S(p[0] * 0.98, p[1] * 0.96), S(edge[(i + 1) % 10][0] * 0.98, edge[(i + 1) % 10][1] * 0.96), TRIM, 0.62, 3));
    f.plate(edge.map(([x, y]) => S(x * 0.76, y * 0.7)), bare ? SOOT : CLOTH, 0.9);
    // the sun: a boss, and rays hammered out from it
    f.next();
    for (let k = 0; k < 12; k++) {
      const q = (k / 12) * TAU, r = k % 2 ? 11 : 16;
      const e = S(-7 + Math.cos(q) * r, Math.sin(q) * r * 0.78);
      limb(S(-7 + Math.cos(q) * 6, Math.sin(q) * 5), e, 1.9, 0.4, bare ? FIRE : BRASS);
    }
    f.next();
    f.ball(...S(-7, 0), 7.4, 7.4, bare ? DARK : BRASS);
    f.next();
    f.ball(...S(-7, 0), 3.6, 3.6, bare ? FIRE : STEEL);
    line(S(12, 0), S(34, 0), TRIM, 0.7, 1.6);
    f.next();
    for (const [x, y] of [[-32, 0], [-28, -15], [-28, 15], [0, -17.6], [0, 17.6], [22, -9.8], [22, 9.8]]) rivet(S(x, y));
    // what has been tried against it
    for (const [x0, y0, x1, y1] of [[-26, -6, -12, -13], [6, 4, 18, 11], [-20, 9, -14, 15]]) cut(S(x0, y0), S(x1, y1), -0.4), cut(S(x0 + 1, y0 + 1), S(x1 + 1, y1 + 1), 0.24);
    if (bare) cracks(f, ...S(2, 0), 30, 30, 12, 1);
    f.bias = 0;
  }
  if (P.grip) arm(shF, P.armF, -0.2, by(shF, gripHand, 0.5, -9), gripHand), pauldron(shF, P.armN[0], -0.2, 0.86);
  leg(B(9, 0), P.footF, -0.2);

  // ── the tabard down the front, a sun in brass thread at its hem (it burns away with the plate)
  if (!bare) {
    f.next();
    f.cloth(Array.from({ length: 6 }, (_, i) => {
      const u = i / 5, rag = 0.84 + hash2(i, 8) * 0.22 + (i % 2) * 0.1;
      return strand(B(-7 + u * 22, 1), 92 + P.sway * 16 + (0.5 - u) * 16 + P.lean * 0.2, 6, (44 * rag) / 6, -P.sway * 12, 8, fl + u * 0.3);
    }), CLOTH, { folds: 5, lining: LINING, trim: BRASS, trimAt: 0.93 });
  }

  // ── torso
  if (bare) {
    // the fire that wore the armor: a furnace heart, in a cage of the suit's iron bands
    const c = B(3, -36);
    fire(B(-16, -52), B(20, -55), 7, 34, 7, 10);
    f.next();
    f.ball(c[0], c[1], 23, 25, FIRE, ln, 0.75);
    f.next();
    f.ball(c[0] + 1, c[1] + 2, 15 + fl, 17, FIRE, ln, 0.35);
    f.next();
    f.disc(c[0] + 2, c[1] + 3, 8 + Math.sin(fl * TAU) * 1.6, FIRE, 0.99);
    // the spine and the bands, bent where the plates tore off them
    f.next();
    const spine = [-60, -48, -36, -24, -10].map((y, i) => B(-17 + (i % 2), y));
    f.tube(spine, 4.4, 5, DARK);
    for (let k = 0; k < 5; k++) {
      const y = -56 + k * 10.6, w = [18, 25, 27, 25, 19][k];
      f.next();
      f.tube([B(-18, y + 3), B(-4, y - 1.6), B(w * 0.62, y - 1), B(w, y + 3.4)], 3.3, 2.5, DARK);
      cut(B(-14, y), B(w * 0.8, y - 1.6), 0.18);
    }
    f.next();
    f.tube([B(16, -61), B(24, -48), B(25, -30), B(18, -10)], 2.7, 2.7, DARK); // the breastbone
    for (let k = 0; k < 4; k++) rivet(B(24 - Math.abs(k - 1.5), -49 + k * 11));
    f.next();
    { const q = B(1, -5); f.ball(q[0], q[1], 19, 12, CHAR, ln); cracks(f, q[0], q[1], 18, 11, 14, 1.1); }
  } else {
    // a mail skirt, then lames round the waist with fire between them
    f.next();
    { const c = B(1, -4); f.ball(c[0], c[1], 20, 13, MAIL, ln); }
    for (let k = 2; k >= 0; k--) {
      const y = -20 + k * 6.4, w = k * 0.8;
      f.plate([B(-20 - w, y), B(22 + w, y - 1), B(23.4 + w, y + 6), B(2, y + 9), B(-21 - w, y + 7)], DARK, 1);
      leak(B(-15 - w, y + 0.6), B(18 + w, y - 0.4), 0.3);
    }
    // the breastplate, keeled and fluted, with a rolled brass edge at the neck and arms
    f.plate([B(-21, -53), B(-9, -61), B(8, -63), B(20, -56), B(28, -42), B(28, -28), B(21, -15), B(4, -9), B(-16, -13), B(-25, -26), B(-26, -42)], STEEL, 1.08);
    for (let k = 0; k < 4; k++) {
      cut(B(-6 - k * 4.4, -15 - k * 1.4), B(-10 - k * 3.4, -52 + k * 4), -0.2);
      cut(B(-4.8 - k * 4.4, -15 - k * 1.4), B(-8.8 - k * 3.4, -52 + k * 4), 0.14);
    }
    cut(B(24.4, -45), B(24, -22), 0.2);
    line(B(-9, -59), B(9, -61), BRASS, 0.8, 2.4);
    line(B(9, -61), B(20, -54), BRASS, 0.8, 2.4);
    line(B(-23, -25), B(-15, -14), BRASS, 0.5, 2);
    line(B(-15, -14), B(4, -10), BRASS, 0.62, 2);
    line(B(4, -10), B(20, -16), BRASS, 0.7, 2);
    // the furnace door over his heart: a rose window in brass, coals behind it
    const c = B(10, -35), r = 11.4;
    f.next();
    f.ball(c[0], c[1], r, r, BRASS, 0, 0.8);
    f.next();
    f.disc(c[0], c[1], r - 2.6, FIRE, 0.28);
    f.disc(c[0], c[1] + 1, r - 5, FIRE, 0.56 + fl * 0.14);
    f.disc(c[0], c[1] + 2, r - 8, FIRE, 0.95);
    f.next();
    for (let k = 0; k < 8; k++) {
      const q = (k / 8) * TAU + 0.39 + ln;
      line([c[0] + Math.cos(q) * 2.6, c[1] + Math.sin(q) * 2.6], [c[0] + Math.cos(q) * (r - 1.6), c[1] + Math.sin(q) * (r - 1.6)], DARK, 0.62, 1.3);
    }
    f.ball(c[0], c[1], 2.6, 2.6, BRASS);
    f.next();
    for (let k = 0; k < 8; k++) { const q = (k / 8) * TAU + ln; f.dot(c[0] + Math.cos(q) * (r - 1), c[1] + Math.sin(q) * (r - 1), BRASS, 0.98); }
    for (const [x, y] of [[-12, -55], [22, -48], [-20, -36], [23, -24], [-10, -14]]) rivet(B(x, y));
    // the belt, buckled with a skull
    f.next();
    limb(B(-20, -1), B(22, -3), 3.4, 3.4, BRASS);
    cut(B(-19, 0), B(21, -2), -0.2);
    f.next();
    const k = B(9, -1);
    f.ball(k[0], k[1], 6, 5.4, BRASS);
    f.ball(k[0] + 0.6, k[1] + 5, 3.6, 2.6, BRASS);
    f.next();
    for (const d of [-2.4, 2.8]) f.disc(k[0] + d, k[1] + 0.6, 1.3, SOOT, 0.2), f.dot(k[0] + d, k[1] + 0.6, FIRE, 0.7);
  }

  // ── near leg, and the tassets hinged over its thigh
  leg(B(-9, 0), P.footN, 0);
  if (!bare) {
    const sw = P.sway * 5, lift = Math.max(0, 74 - Math.atan2(GY - 9 - P.footN[1] - hip[1], IK_CELL.ax + P.footN[0] - hip[0]) / DEG) * 0.12;
    for (const [x0, x1, y1] of [[-24, -11, 21], [-11, 3, 25]]) {
      f.plate([B(x0, 1), B(x1, 0), B(x1 + 1 - sw + lift, y1 - 6), B((x0 + x1) / 2 - sw + lift, y1), B(x0 - 1 - sw + lift, y1 - 7)], STEEL, 1, BRASS);
      cut(B((x0 + x1) / 2, 3), B((x0 + x1) / 2 - sw + lift, y1 - 3), 0.18);
      f.next();
      rivet(B(x0 + 3, 4)), rivet(B(x1 - 3, 4));
    }
  }

  // ── gorget: two rings of plate the helm turns in
  if (bare) fire(B(-6, -58), B(12, -61), 4, 26, 6, 21);
  f.next();
  limb(B(-8, -58), B(13, -60.6), 6, 5.4, bare ? DARK : STEEL);
  f.next();
  limb(B(-5, -63), B(12, -65), 4.6, 4.2, DARK);
  if (!bare) line(B(-10, -61), B(14, -64), BRASS, 0.74, 2);

  // ── the helm: a death's head worked in steel, great ringed horns, a mane of red horsehair
  const hc = B(6, -76), hr = P.head * DEG + ln, ch = Math.cos(hr), sh2 = Math.sin(hr);
  const H = (x: number, y: number): V => [hc[0] + x * ch - y * sh2, hc[1] + x * sh2 + y * ch];
  const horn = (x: number, y: number) => {
    f.next();
    const pts: V[] = [[0, 0], [-9, -5], [-17, -13], [-20, -23], [-17, -33], [-10, -41]].map(([u, v]) => H(x + u, y + v));
    [6, 5.6, 4.8, 3.6, 2.2, 0.5].forEach((r, i, w) => i && limb(pts[i - 1], pts[i], w[i - 1], r, DARK));
    for (let i = 1; i < 5; i++) for (const o of [0, 0.5]) {
      const q = by(pts[i], pts[i + 1], o), r = 6 - i * 0.9;
      cut(by(q, pts[i + 1], 0, -r), by(q, pts[i + 1], 0.02, r), -0.24);
      cut(by(q, pts[i + 1], 0.1, -r), by(q, pts[i + 1], 0.12, r), 0.14);
    }
    f.next();
    limb(H(x - 5, y - 8), H(x - 8, y + 2), 2.6, 2.6, TRIM); // a collar where it leaves the helm
  };
  f.bias = -0.18;
  horn(4, -9);
  f.bias = 0;
  if (bare) fire(H(-11, -8), H(12, -11), 8, 40, 7, 30);
  else for (let k = 8; k >= 0; k--) {
    f.next();
    const l = strand(H(9 - k * 2.6, -14 + Math.abs(k - 4) * 0.5), -84 - k * 8 + P.lean + P.head - P.sway * 16, 9, 5.8 - k * 0.24, -92 + k * 5 - P.sway * 34, 9, fl + k * 0.09);
    f.tube(l, 3.6, 0.6, MANE);
    for (let i = 1; i < 7; i++) cut(l[i], l[i + 1], k % 2 ? 0.16 : -0.14);
  }
  const FACE = bare ? DARK : STEEL;
  f.next();
  f.ball(hc[0] - 1, hc[1], 14, 15, FACE, hr);
  // the tail of the helm, in lames down his nape
  for (let k = 0; k < 3; k++) f.next(), limb(H(-12 - k * 1.4, 4 + k * 4), H(-1, 7 + k * 3.4), 3.6, 3.4, FACE), f.stroke(...H(-14 - k * 1.4, 6 + k * 4), ...H(-3, 9.6 + k * 3.4), TRIM, 0.6);
  // the comb the horsehair stands in
  f.next();
  f.tube([H(-13, -9), H(-4, -16), H(6, -16), H(14, -9)], 2.6, 1.8, TRIM);
  cut(H(-9, -4), H(-6, -13), 0.14);
  // the visor: cheek, snout and chin in one beaked sheet
  f.plate([H(-3, -6), H(8, -8), H(16, -4), H(19, 3), H(15, 14), H(6, 18), H(-2, 13), H(-5, 3)], FACE, 1.06, TRIM);
  f.next();
  f.poly([H(0, -4.6), H(17, -5), H(17.6, 1), H(11, 2.6), H(8, 0.6), H(3, 2.6), H(-1.4, 0)], SOOT, 0.3); // the pits of its eyes
  f.next();
  f.poly([H(2, -2.4), H(8.4, -0.8), H(5.4, 1.4), H(2.6, 1)], FIRE, 0.34);
  f.stroke(...H(3, -0.8), ...H(6.8, 0), FIRE, 0.72 + fl * 0.2, 2);
  f.dot(...H(5.6, -0.2), FIRE, 1), f.dot(...H(6.6, 0), FIRE, 1);
  f.stroke(...H(12.4, -0.8), ...H(15.6, -1.6), FIRE, 0.7 + fl * 0.2, 1.8);
  f.next();
  limb(H(-2, -6.4), H(9.6, -2.6), 2.2, 1.6, TRIM); // a brow of brass, drawn down
  limb(H(10.6, -2.8), H(17.6, -5.8), 1.5, 1.4, TRIM);
  f.poly([H(10, 1.4), H(12.4, 5.4), H(8.4, 5.4)], SOOT, 0.2); // the nose
  // breaths cut like bared teeth, lit from inside
  for (let k = 0; k < 6; k++) {
    const x = 2 + k * 2.7, y = 8 + Math.sin(k * 0.9) * 0.6;
    f.stroke(...H(x, y), ...H(x - 0.4, y + 5.4 - k * 0.3), SOOT, 0.2, 1.8);
    f.dot(...H(x - 0.2, y + 3.6), FIRE, 0.78), f.dot(...H(x, y + 1.8), FIRE, 0.45 + fl * 0.2);
  }
  rivet(H(-2.4, 7)), rivet(H(-1, 11));
  if (bare) cracks(f, ...H(0, 2), 15, 15, 17, 0.9);
  horn(-3, -8);

  // ── the sword arm, the sword, the fists that hold it
  const handN = arm(shN, P.armN, 0);
  if (bare) fire(at(shN, 205, 13), at(shN, -25, 13), 5, 40, 6.4, 50);
  pauldron(shN, P.armN[0], 0);
  {
    const a = P.sw, S = (d: number, o = 0): V => at(at(handN, a, d), a + 90, o);
    // pommel, a leather grip wound with wire, a cross like two talons
    f.next();
    limb(S(-22), S(9), 3.2, 3.2, GRIP);
    for (let k = 0; k < 6; k++) cut(S(-19 + k * 4.4, -3), S(-17 + k * 4.4, 3), 0.3);
    f.next();
    f.ball(...S(-24), 5.4, 5.4, TRIM);
    f.next();
    f.disc(...S(-24), 2.2, FIRE, 0.7 + fl * 0.2);
    // the blade: a deep fuller with letters burning in it, two bright honed edges, notches
    const L = 104, W = 7.6;
    f.next();
    const lit = (x: number, y: number) => {
      const o = -(x - handN[0]) * Math.sin(a * DEG) + (y - handN[1]) * Math.cos(a * DEG); // which side of the middle
      const up = Math.cos(a * DEG) >= 0 ? o < 0 : o > 0, q = Math.abs(o) / W;
      return (up ? 0.72 : 0.36) + (q > 0.72 ? 0.26 : 0) + Math.sin((x + y) * 0.13) * 0.03;
    };
    if (bare) {
      f.poly([S(12, -5.4), S(90, -4), S(L), S(90, 4), S(12, 5.4)], SOOT, 0.6);
      for (const o of [-3.4, 3.4]) flames(f, S(15, o), S(90, o * 0.5), 9, 17, 4.6, { clock: fl, seed: 74 + o, back: blow });
      f.next();
      limb(S(12), S(L - 2), 5.4, 0.8, FIRE, 0.8, () => 0.06);
      line(S(14), S(90), FIRE, 0.99, 2.4);
    } else {
      f.poly([S(12, -W), S(40, -W * 0.86), S(43, -W * 0.6), S(46, -W * 0.86), S(88, -W * 0.78), S(L), S(88, W * 0.78), S(70, W * 0.82), S(67, W * 0.56), S(65, W * 0.84), S(12, W)], BLADE, lit);
      line(S(16), S(80), BLADE, 0.14, 2.6);
      line(S(16, -1.6), S(80, -1.4), BLADE, 0.62);
      for (let k = 0; k < 9; k++) {
        const d = 20 + k * 6;
        line(S(d, -1), S(d + (k % 3) - 1, 1.2), FIRE, 0.62 + fl * 0.2);
        if (k % 2) f.dot(...S(d + 2, k % 4 === 1 ? -1 : 1), FIRE, 0.7);
      }
    }
    f.next();
    for (const o of [-1, 1]) f.tube([S(10), S(9, o * 9), S(12, o * 17), S(18, o * 21)], 4.2, 0.8, TRIM);
    f.next();
    f.ball(...S(10), 5, 5.4, TRIM);
    f.dot(...S(10), FIRE, 0.95);
    if (P.grip) fist(S(-13), a, -0.12);
  }
  fist(handN, P.sw, 0);
  if (!P.grip) fist(handF, P.armF[1] + 90, -0.16);
  return f;
}

// ---------------------------------------------------------------- the poses

const REST: Pose = { ox: 0, oy: 0, lean: 4, footN: [-17, 0], footF: [19, 0], armN: [112, 40], armF: [62, 8], sw: 40, head: 0, sway: 0, flick: 0 };
const w = (t: number, d = 0) => Math.sin((t - d) * TAU);

/** [name, frames, loops?, pose at t]. One-shots run 0 to 1 once. */
const ANIMS: [string, number, boolean, (t: number) => Pose][] = [
  ['idle', 6, true, (t) => ({ ...REST, oy: w(t) * 1.2, lean: 4 + w(t, 0.1) * 0.8, armN: [112 + w(t, 0.2) * 2, 40 + w(t, 0.3) * 2], armF: [62, 8 + w(t, 0.25) * 3], head: w(t, 0.15) * 2, sway: w(t, 0.3) * 0.4, flick: t })],
  ['walk', 8, true, (t) => {
    const c = Math.cos(t * TAU), s = Math.sin(t * TAU);
    return { ...REST, oy: 1 - Math.abs(c) * 3, lean: 8, footN: [-4 + c * 24, Math.max(0, s) * 11], footF: [8 - c * 24, Math.max(0, -s) * 11], armN: [110 - c * 10, 42 - c * 8], armF: [62 + c * 6, 8 + c * 8], sw: 40 - c * 6, head: w(t * 2, 0.1) * 1.5, sway: s, flick: t };
  }],
  // a low sweep along the floor: the blade goes back, then scythes round at knee height
  ['sweep', 8, false, (t) => {
    const back = ease(t / 0.36), k = ease((t - 0.42) / 0.2);
    return { ...REST, oy: mixn(back * 6, 20, k), lean: mixn(mixn(4, -4, back), 30, k), footN: [-24, 0], footF: [24 + k * 6, 0], armN: mixv(mixv([112, 40], [150, 170], back), [66, 40], k), armF: [80, 40], sw: mixn(mixn(40, 176, back), 8 - (t - 0.62) * 60 * (t > 0.62 ? 1 : 0), k), head: mixn(0, 10, k), sway: -k, flick: t };
  }],
  // the cleave: both hands on the hilt, up over his head, a held breath, then straight down
  ['cleave', 8, false, (t) => {
    const up = ease(t / 0.42), down = ease((t - 0.52) / 0.12);
    return { ...REST, oy: mixn(-3 * up, 16, down), lean: mixn(mixn(4, -12, up), 32, down), footN: [-22, 0], footF: [24, 0], armN: mixv(mixv([112, 40], [-70, -96], up), [50, 40], down), armF: [60, 20], sw: mixn(mixn(40, -118, up), 36, down), head: mixn(-8 * up, 12, down), sway: down ? -1 : up * 0.5, flick: t, grip: true };
  }],
  ['wedged', 4, true, (t) => ({ ...REST, oy: 16 + w(t) * 2, lean: 32 + w(t) * 3, footN: [-26, 0], footF: [20, 0], armN: [50 + w(t) * 2, 40], armF: [60, 20], sw: 36, head: 12 + w(t, 0.2) * 5, sway: w(t) * 0.5, flick: t, grip: true })],
  // behind the shield, set to run
  ['brace', 2, true, (t) => ({ ...REST, oy: 12 + w(t), lean: 16, footN: [-26, 0], footF: [16, 0], armN: [130, 150], armF: [20, -50], sw: 170, head: 6, flick: t })],
  ['bash', 4, true, (t) => {
    const c = Math.cos(t * TAU), s = Math.sin(t * TAU);
    return { ...REST, oy: 8 - Math.abs(c) * 3, lean: 22, footN: [-8 + c * 26, Math.max(0, s) * 12], footF: [8 - c * 26, Math.max(0, -s) * 12], armN: [130, 150], armF: [16, -54], sw: 168, head: 8, sway: 1, flick: t };
  }],
  // the stamp: a knee comes up to his chest, and the foot goes through the floor
  ['stomp', 6, false, (t) => {
    const up = ease(t / 0.45), down = ease((t - 0.52) / 0.1);
    return { ...REST, oy: mixn(-2 * up, 8, down), lean: mixn(mixn(4, -8, up), 14, down), footN: [mixn(-17, 14, up), mixn(44 * up, 0, down)], footF: [10, 0], armN: [112 + up * 20, 40 + up * 70], sw: 40 + up * 68, armF: [62, 8 - up * 30], head: -6 * up, sway: down ? -1 : 0, flick: t };
  }],
  // dragging the point along the floor toward her, throwing sparks
  ['scrape', 4, false, (t) => { const k = ease(t); return { ...REST, oy: 10, lean: mixn(10, 28, k), footN: [-24, 0], footF: [24, 0], armN: mixv([150, 150], [40, 30], k), armF: [70, 30], sw: mixn(120, 30, k), head: 8, sway: -k, flick: t }; }],
  // down on one knee, leaning on the blade
  ['kneel', 4, true, (t) => ({ ...REST, oy: 36 + w(t), lean: 20 + w(t) * 2, footN: [-46, 0], footF: [20, 0], armN: [70, 60], armF: [96, 92], sw: 84, head: 22 + w(t, 0.2) * 4, sway: w(t) * 0.4, flick: t })],
  ['roar', 4, true, (t) => ({ ...REST, oy: -2, lean: -10 + w(t), footN: [-24, 0], footF: [24, 0], armN: [-36, -66 + w(t) * 3], armF: [150, 190], sw: -78 + w(t) * 3, head: -18 + w(t) * 2, sway: w(t), flick: t })],
  // a rising cut that throws a wave of fire along the floor (the second half)
  ['wave', 6, false, (t) => { const back = ease(t / 0.4), k = ease((t - 0.45) / 0.2); return { ...REST, oy: mixn(10 * back, 0, k), lean: mixn(mixn(4, 20, back), -8, k), footN: [-22, 0], footF: [24, 0], armN: mixv(mixv([112, 40], [130, 110], back), [-30, -50], k), armF: [70, 30], sw: mixn(mixn(40, 110, back), -60, k), head: mixn(6, -10, k), sway: k, flick: t }; }],
];

const RIM = hex('#ff8a40'); // forge light behind him

export function buildIronKnightSheet(): SheetBuilder {
  const b = new SheetBuilder(IK_CELL.w, IK_CELL.h, IK_CELL.ax, IK_CELL.ay);
  for (const bare of [false, true])
    for (const [name, n, loop, pose] of ANIMS)
      b.add((bare ? 'bare_' : '') + name, ...Array.from({ length: n }, (_, i) => knight(pose(loop ? i / n : i / (n - 1)), bare).resolve({ rim: RIM, contour: 0.12 })));
  return b;
}

// ---------------------------------------------------------------- the Foundry's props

export const FP_CELL = { w: 112, h: 96, ax: 56, ay: 95 };

/** The Foundry's machinery (112x96, anchored bottom middle). */
export function buildFoundrySheet(): SheetBuilder {
  const b = new SheetBuilder(FP_CELL.w, FP_CELL.h, FP_CELL.ax, FP_CELL.ay);
  const cx = FP_CELL.ax, by = FP_CELL.ay;
  const mk = (draw: (f: FormCanvas) => void) => {
    const f = new FormCanvas(FP_CELL.w, FP_CELL.h);
    draw(f);
    return f.resolve({ rim: RIM });
  };
  // the crane's ladle on its trolley: brim-full of slag (0), or poured out (1)
  const ladle = (full: boolean) => mk((f) => {
    f.limb(cx - 30, by - 90, cx + 30, by - 90, 4, 4, DARK, 0.9); // trolley
    for (const x of [-22, 22]) f.ball(cx + x, by - 92, 5, 5, STEEL);
    for (const x of [-20, 20]) f.stroke(cx + x, by - 86, cx + x * 1.1, by - 52, STEEL, 0.5, 2); // chains
    f.next();
    f.poly([[cx - 26, by - 54], [cx + 26, by - 54], [cx + 19, by - 16], [cx - 19, by - 16]], DARK, (x, y) => 0.3 + (x - cx) * 0.008 - (y - by + 30) * 0.004);
    f.stroke(cx - 27, by - 54, cx + 27, by - 54, STEEL, 0.6, 3);
    f.stroke(cx - 22, by - 34, cx + 22, by - 34, STEEL, 0.5, 2);
    if (full) {
      f.next();
      f.stroke(cx - 22, by - 56, cx + 22, by - 56, FIRE, 0.75, 3);
      for (const x of [-12, 4, 16]) f.disc(cx + x, by - 58, 3, FIRE, 0.9);
    }
    // the tip chain and its ring, hanging under the bowl
    f.next();
    f.stroke(cx, by - 16, cx, by - 5, STEEL, 0.6, 2);
    f.ball(cx, by - 3, 3.5, 3.5, BRASS);
  });
  b.add('ladle', ladle(true), ladle(false));
  // the quench trough: a long stone basin of black water
  b.add('trough', mk((f) => {
    f.poly([[cx - 54, by - 20], [cx + 54, by - 20], [cx + 50, by], [cx - 50, by]], STEEL, (x, y) => 0.3 + (by - y) * 0.012);
    f.next();
    f.poly([[cx - 49, by - 20], [cx + 49, by - 20], [cx + 49, by - 15], [cx - 49, by - 15]], ramp('#06141c', '#0e2c3a', '#2a6a80', '#8ad0e0'), (x) => 0.3 + Math.sin(x * 0.4) * 0.25);
    for (let k = 0; k < 6; k++) f.groove(cx - 44 + k * 18, by - 13, cx - 46 + k * 18, by - 1, -0.2);
  }));
  // an iron grate let into the floor (one length of it)
  b.add('grate', mk((f) => {
    f.poly([[cx - 56, by - 7], [cx + 56, by - 7], [cx + 56, by], [cx - 56, by]], DARK, 0.45);
    for (let k = 0; k < 14; k++) f.stroke(cx - 52 + k * 8, by - 6, cx - 52 + k * 8, by - 1, SOOT, 0.1, 3);
    f.stroke(cx - 56, by - 7, cx + 56, by - 7, STEEL, 0.7);
  }));
  // the molten channel: a gutter of slag crossing the floor
  b.add('channel', mk((f) => {
    f.poly([[cx - 36, by - 8], [cx + 36, by - 8], [cx + 32, by], [cx - 32, by]], DARK, 0.3);
    f.next();
    f.poly([[cx - 31, by - 7], [cx + 31, by - 7], [cx + 29, by - 2], [cx - 29, by - 2]], FIRE, (x) => 0.55 + Math.sin(x * 0.5) * 0.25);
  }), mk((f) => {
    f.poly([[cx - 36, by - 8], [cx + 36, by - 8], [cx + 32, by], [cx - 32, by]], DARK, 0.3);
    f.next();
    f.poly([[cx - 31, by - 7], [cx + 31, by - 7], [cx + 29, by - 2], [cx - 29, by - 2]], FIRE, (x) => 0.6 + Math.cos(x * 0.5) * 0.25);
  }));
  return b;
}
