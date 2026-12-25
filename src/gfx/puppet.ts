// A jointed puppet for upright figures (0.27.0), built on the form-shading tools in form.ts.
//
// The Bell-Mother's sheet showed the way: don't draw frames, pose a skeleton from a clock and
// let the computer draw every in-between. This file is that idea made reusable:
//   - a `Pose` is a flat list of numbers (joint angles in degrees, a few offsets)
//   - `solve()` turns a pose into joint positions, standing the figure on the floor of its cell
//   - a `Rig` draws limbs, torso and anything else between those joints
//   - `keyed()` blends between key poses, and `bake()` renders an animation into a sheet,
//     adding the lag (`sway`) that makes cloth, hair and chains trail behind the motion
// Each boss's art file supplies the proportions (`Build`), the materials and the drawing order.
import { FormCanvas, Ramp } from './form';
import { PixelCanvas, SheetBuilder, RGBA } from './pixel';

export const DEG = Math.PI / 180;
export const TAU = Math.PI * 2;
export type V = [number, number];
/** Joint angles are degrees on screen for a figure facing right: 0 = forward, 90 = down, -90 = up. */
export type Pose = Record<string, number>;

/** A relaxed standing pose: every animation starts from this and changes what it needs. */
export const STAND: Pose = {
  ox: 0, oy: 0, air: 0, // where the hips sit in the cell (px), and how far the feet are off the floor
  lean: 0, head: 0, mouth: 0, // body pitch (positive = forward), head tilt, jaw 0..1
  an1: 82, an2: 62, af1: 100, af2: 78, // near arm (upper, fore), far arm; measured in the body's frame
  ln1: 100, ln2: 90, lf1: 80, lf2: 92, // near leg (thigh, shin), far leg; measured on screen
  sway: 0, breath: 0, // how far loose things hang off true (-1..1), chest swell 0..1
  a: 0, b: 0, c: 0, // spare channels: each boss says what they mean (a weapon's angle, a glow...)
};

/** A figure's proportions, in units of `k` pixels. */
export interface Build {
  k: number;
  torso: number; // hips to shoulders
  hipR: number;
  chestR: number;
  neck: number;
  headR: number;
  /** [upper length, lower length, radius at the top, radius at the end] */
  arm: [number, number, number, number];
  leg: [number, number, number, number];
  foot: number;
  /** Half the gap between the two shoulders / hips as seen from the side. */
  shoulder: number;
  hipW: number;
}
export interface Cell {
  w: number;
  h: number;
  ax: number;
  ay: number;
}
export interface Joints {
  pelvis: V; chest: V; neck: V; head: V;
  shN: V; elN: V; handN: V; shF: V; elF: V; handF: V;
  hipN: V; kneeN: V; footN: V; hipF: V; kneeF: V; footF: V;
  /** The body's pitch and the head's, in radians. */
  lean: number;
  tilt: number;
}

const dir = (deg: number, len: number): V => [Math.cos(deg * DEG) * len, Math.sin(deg * DEG) * len];
const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1]];

/** Where every joint is for pose P. The lower foot stands on the cell's floor line (unless `air`). */
export function solve(P: Pose, B: Build, cell: Cell): Joints {
  const k = B.k;
  const kneeN = dir(P.ln1, B.leg[0] * k), footN = add(kneeN, dir(P.ln2, B.leg[1] * k));
  const kneeF = dir(P.lf1, B.leg[0] * k), footF = add(kneeF, dir(P.lf2, B.leg[1] * k));
  const drop = Math.max(footN[1], footF[1]);
  const pelvis: V = [cell.ax + P.ox, cell.ay - drop - B.foot * k * 0.5 - P.air + P.oy];
  const lean = P.lean * DEG, c = Math.cos(lean), s = Math.sin(lean);
  const body = (x: number, y: number): V => [pelvis[0] + (x * c - y * s) * k, pelvis[1] + (x * s + y * c) * k];
  const chest = body(0, -B.torso), neck = body(0.3, -B.torso - B.neck);
  const tilt = lean + P.head * DEG;
  const head: V = [neck[0] + (Math.cos(tilt) * 0.25 + Math.sin(tilt) * 0.85) * B.headR * k, neck[1] + (Math.sin(tilt) * 0.25 - Math.cos(tilt) * 0.85) * B.headR * k];
  const hipN: V = [pelvis[0] - B.hipW * k, pelvis[1]], hipF: V = [pelvis[0] + B.hipW * k, pelvis[1]];
  const shN = body(-B.shoulder, 0.6 - B.torso), shF = body(B.shoulder, 0.3 - B.torso);
  const elN = add(shN, dir(P.an1 + P.lean, B.arm[0] * k)), elF = add(shF, dir(P.af1 + P.lean, B.arm[0] * k));
  return {
    pelvis, chest, neck, head, lean, tilt,
    shN, elN, handN: add(elN, dir(P.an2 + P.lean, B.arm[1] * k)),
    shF, elF, handF: add(elF, dir(P.af2 + P.lean, B.arm[1] * k)),
    hipN, kneeN: add(hipN, kneeN), footN: add(hipN, footN),
    hipF, kneeF: add(hipF, kneeF), footF: add(hipF, footF),
  };
}

/** Drawing tools for one pose of one figure. Lengths and radii are in units of `k`. */
export class Rig {
  k: number;
  J: Joints;
  constructor(public f: FormCanvas, public P: Pose, public B: Build, public cell: Cell) {
    this.k = B.k;
    this.J = solve(P, B, cell);
  }
  /** The point `len` units from `p` along screen angle `deg`. */
  at(p: V, deg: number, len: number): V {
    return [p[0] + Math.cos(deg * DEG) * len * this.k, p[1] + Math.sin(deg * DEG) * len * this.k];
  }
  /** A point in the body's frame: origin at the hips, x forward, y down, turned by the lean. */
  body(x: number, y: number): V {
    const c = Math.cos(this.J.lean), s = Math.sin(this.J.lean), p = this.J.pelvis;
    return [p[0] + (x * c - y * s) * this.k, p[1] + (x * s + y * c) * this.k];
  }
  /** A point in the head's frame: origin at the middle of the head, x toward the face. */
  face(x: number, y: number): V {
    const c = Math.cos(this.J.tilt), s = Math.sin(this.J.tilt), p = this.J.head;
    return [p[0] + (x * c - y * s) * this.k, p[1] + (x * s + y * c) * this.k];
  }
  limb(a: V, b: V, r0: number, r1: number, r: Ramp, flat = 1, tone?: (t: number) => number) {
    this.f.limb(a[0], a[1], b[0], b[1], r0 * this.k, r1 * this.k, r, flat, tone);
  }
  ball(p: V, rx: number, ry: number, r: Ramp, rotDeg = 0, flat = 1) {
    this.f.ball(p[0], p[1], rx * this.k, ry * this.k, r, rotDeg * DEG, flat);
  }
  stroke(a: V, b: V, r: Ramp, lit: number, thick = 1) {
    this.f.stroke(a[0], a[1], b[0], b[1], r, lit, thick);
  }
  groove(a: V, b: V, d: number) {
    this.f.groove(a[0], a[1], b[0], b[1], d);
  }
  dot(p: V, r: Ramp, lit: number) {
    this.f.dot(p[0], p[1], r, lit);
  }
  /** Draw `fn` dimmer (a far-side limb) or brighter. */
  dim(by: number, fn: () => void) {
    this.f.bias += by;
    fn();
    this.f.bias -= by;
  }
  /** The point a fraction `t` of the way from a to b, moved `off` units to the side (+ = clockwise of the way it runs). */
  beside(a: V, b: V, t: number, off = 0): V {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    return [a[0] + dx * t - (dy / l) * off * this.k, a[1] + dy * t + (dx / l) * off * this.k];
  }
  /** A length of limb with a muscle in it: r0 at the start, swelling to `mid` at `t`, tapering to r1. */
  muscle(a: V, b: V, r0: number, mid: number, r1: number, mat: Ramp, t = 0.35, off = 0) {
    const m = this.beside(a, b, t, off);
    this.limb(a, m, r0, mid, mat);
    this.limb(m, b, mid, r1, mat);
  }
  /** Where a leg's joints are, and which way its foot points. */
  private legOf(side: 'N' | 'F') {
    const J = this.J, near = side === 'N';
    const hip = near ? J.hipN : J.hipF, knee = near ? J.kneeN : J.kneeF, foot = near ? J.footN : J.footF, shin = near ? this.P.ln2 : this.P.lf2;
    const grounded = foot[1] >= this.cell.ay - this.B.foot * this.k - 1.5 && !this.P.air;
    return { hip, knee, foot, point: grounded ? 0 : shin - 62 };
  }
  private armOf(side: 'N' | 'F') {
    const J = this.J, near = side === 'N';
    return { sh: near ? J.shN : J.shF, el: near ? J.elN : J.elF, hand: near ? J.handN : J.handF, fore: (near ? this.P.an2 : this.P.af2) + this.P.lean };
  }
  /** A boot: heel, instep, a rounded toe, and a dark sole under it all. */
  shoe(foot: V, point: number, mat: Ramp) {
    const r = this.B.leg[3], len = this.B.foot;
    const heel = this.at(this.at(foot, point + 180, r * 0.45), point + 90, r * 0.35), toe = this.at(this.at(foot, point, len), point + 90, r * 0.5);
    this.limb(foot, heel, r * 1.12, r * 0.85, mat);
    this.limb(foot, toe, r * 1.1, r * 0.66, mat);
    this.groove(this.at(heel, point + 90, r * 0.75), this.at(toe, point + 90, r * 0.55), -0.3);
    this.groove(this.at(foot, point + 200, r), this.at(foot, point - 20, r * 1.05), -0.16); // where the shaft creases
  }
  /** A hand at `h` with the forearm coming in along `fore`: a palm, four knuckles, a thumb across them. */
  fist(h: V, fore: number, mat: Ramp, r = this.B.arm[3] * 1.2) {
    const p = this.at(h, fore, r * 0.35);
    this.ball(p, r * 1.08, r * 0.98, mat, fore);
    if (r * this.k < 2) return;
    for (let i = -1; i <= 1; i++) this.groove(this.at(this.at(p, fore + 90, i * r * 0.5), fore, r * 0.15), this.at(this.at(p, fore + 90, i * r * 0.5), fore, r * 1.05), -0.2);
    const th = this.at(p, fore - 90, r * 0.75);
    this.limb(th, this.at(th, fore + 25, r * 0.9), r * 0.38, r * 0.3, mat);
  }
  /** A leg: a thigh, a calf that swells behind the shin, a boot. `joint` draws a ball at the knee (a doll's leg). */
  leg(side: 'N' | 'F', mat: Ramp, shoe: Ramp, joint?: Ramp) {
    const { hip, knee, foot, point } = this.legOf(side), [, , r0, r1] = this.B.leg, rk = (r0 + r1) / 2;
    if (side === 'N') this.f.shade(hip, knee, (r0 + 1.6) * this.k, -0.16);
    this.f.next();
    this.muscle(hip, knee, r0, r0 * 1.05, rk * 0.92, mat, 0.3, -0.25);
    this.muscle(knee, foot, rk * 0.92, rk * 1.04, r1 * 0.86, mat, 0.3, r1 * 0.35);
    if (joint) this.ball(knee, r0 * 0.8, r0 * 0.8, joint);
    else this.groove(this.beside(knee, foot, 0.04, -rk * 0.7), this.beside(knee, foot, 0.12, rk * 0.5), -0.14);
    this.f.next();
    this.shoe(foot, point, shoe);
  }
  /** An arm: shoulder, upper arm, a forearm that swells below the elbow, a hand. `joint` draws a ball at the elbow. */
  arm(side: 'N' | 'F', mat: Ramp, hand: Ramp, joint?: Ramp) {
    const { sh, el, hand: h, fore } = this.armOf(side), [, , r0, r1] = this.B.arm, re = (r0 + r1) / 2;
    if (side === 'N') this.f.shade(sh, el, (r0 + 1.6) * this.k, -0.18), this.f.shade(el, h, (r1 + 1.6) * this.k, -0.18);
    this.f.next();
    this.muscle(sh, el, r0 * 1.06, r0 * 1.04, re * 0.9, mat, 0.4);
    this.muscle(el, h, re * 0.9, re * 1.04, r1 * 0.84, mat, 0.32);
    if (joint) this.ball(el, r0 * 0.75, r0 * 0.75, joint);
    else this.groove(this.beside(el, h, 0.02, -re * 0.8), this.beside(el, h, 0.08, re * 0.5), -0.16);
    this.f.next();
    this.fist(h, fore, hand);
  }
  /** A leg in plate: cuisse, a winged knee cop, a greave with a ridge down it, a jointed iron shoe. */
  plateLeg(side: 'N' | 'F', steel: Ramp, trim: Ramp = steel, under: Ramp = steel) {
    const { hip, knee, foot, point } = this.legOf(side), [, , r0, r1] = this.B.leg, rk = (r0 + r1) / 2, k = this.k;
    if (side === 'N') this.f.shade(hip, knee, (r0 + 1.6) * k, -0.16);
    this.f.next();
    this.limb(hip, knee, r0 * 0.9, rk * 0.8, under); // mail at the back of the joint
    this.f.next();
    this.muscle(hip, this.beside(hip, knee, 0.8), r0, r0 * 1.05, rk, steel, 0.35, -0.2);
    this.stroke(this.beside(hip, knee, 0.82, -rk), this.beside(hip, knee, 0.82, rk), trim, 0.72);
    this.f.next();
    // greave, flaring at the ankle
    this.muscle(this.beside(knee, foot, 0.16), this.beside(knee, foot, 0.9), rk * 0.95, rk * 1.08, r1 * 0.95, steel, 0.3, r1 * 0.3);
    this.groove(this.beside(knee, foot, 0.24, -r1 * 0.35), this.beside(knee, foot, 0.86, -r1 * 0.35), 0.2);
    this.stroke(this.beside(knee, foot, 0.92, -r1), this.beside(knee, foot, 0.92, r1), trim, 0.7);
    this.f.next();
    // the shoe: lames over the instep, a point
    const toe = this.at(this.at(foot, point, this.B.foot * 1.12), point + 90, r1 * 0.5), heel = this.at(this.at(foot, point + 180, r1 * 0.5), point + 90, r1 * 0.3);
    this.limb(foot, heel, r1, r1 * 0.8, steel);
    this.limb(foot, toe, r1 * 1.1, r1 * 0.38, steel);
    for (let i = 1; i < 4; i++) this.groove(this.beside(foot, toe, i * 0.24, -r1), this.beside(foot, toe, i * 0.24 + 0.08, r1), -0.24);
    this.f.next();
    const kn = this.at(knee, (side === 'N' ? this.P.ln1 : this.P.lf1) - 90, r0 * 0.18);
    this.ball(kn, r0 * 0.86, r0 * 0.8, steel);
    this.limb(kn, this.at(kn, (side === 'N' ? this.P.ln2 : this.P.lf2) + 80, r0 * 0.95), r0 * 0.6, r0 * 0.24, steel); // the wing that guards the back of the knee
    this.dot(kn, trim, 0.95);
  }
  /** An arm in plate: a rerebrace, an elbow cop, a flared vambrace, a gauntlet. */
  plateArm(side: 'N' | 'F', steel: Ramp, trim: Ramp = steel, under: Ramp = steel) {
    const { sh, el, hand: h, fore } = this.armOf(side), [, , r0, r1] = this.B.arm, re = (r0 + r1) / 2, k = this.k;
    if (side === 'N') this.f.shade(sh, el, (r0 + 1.6) * k, -0.18), this.f.shade(el, h, (r1 + 1.6) * k, -0.18);
    this.f.next();
    this.limb(sh, el, r0 * 0.85, re * 0.8, under);
    this.f.next();
    this.limb(sh, this.beside(sh, el, 0.74), r0 * 1.02, re, steel);
    this.stroke(this.beside(sh, el, 0.76, -re), this.beside(sh, el, 0.76, re), trim, 0.7);
    this.f.next();
    this.limb(this.beside(el, h, 0.2), this.beside(el, h, 0.68), re * 0.92, r1 * 0.95, steel);
    this.groove(this.beside(el, h, 0.24, -r1 * 0.3), this.beside(el, h, 0.64, -r1 * 0.3), 0.18);
    this.f.next();
    this.ball(el, r0 * 0.9, r0 * 0.84, steel);
    this.limb(el, this.at(el, fore + 150, r0 * 1.05), r0 * 0.55, r0 * 0.16, steel); // its point
    this.dot(el, trim, 0.95);
    this.f.next();
    this.limb(this.beside(el, h, 0.68), this.beside(el, h, 0.98), r1 * 1.4, r1 * 0.9, steel); // the gauntlet's cuff
    this.stroke(this.beside(el, h, 0.66, -r1 * 1.3), this.beside(el, h, 0.66, r1 * 1.3), trim, 0.8);
    this.f.next();
    this.fist(h, fore, steel, r1 * 1.25);
  }
  /** Overlapping lames on a shoulder, `n` of them, the top one a dome with a trimmed rim. */
  pauldron(p: V, r: number, steel: Ramp, trim: Ramp = steel, deg = 90 + this.P.lean, n = 3) {
    for (let i = n - 1; i >= 0; i--) {
      const c = this.at(p, deg, i * r * 0.42), w = r * (1 - i * 0.1);
      this.f.next();
      this.ball(c, w, w * 0.78, steel, deg - 90);
      const e0 = this.at(this.at(c, deg, w * 0.62), deg - 90, w * 0.62), e1 = this.at(this.at(c, deg, w * 0.62), deg + 90, w * 0.62), mid = this.at(c, deg, w * 0.78);
      this.stroke(e0, mid, trim, 0.78);
      this.stroke(mid, e1, trim, 0.5);
    }
  }
  /**
   * A human head, three quarters on, drawn from the bones out: skull, cheek, jaw, nose, ear,
   * brow, eyes, mouth. Small sprites get the few pixels that count; a portrait-sized one (big
   * `k`) gets lids, irises, nostrils and lips as well.
   */
  visage(skin: Ramp, o: { eye: Ramp; dark: Ramp; brow?: Ramp; lips?: Ramp; nose?: number; jaw?: number; gaunt?: number; shut?: boolean; glow?: boolean; angry?: number; ear?: boolean }) {
    const f = this.f, h = this.B.headR, big = this.k * h > 9, P = this.P, open = Math.max(0, P.mouth), tilt = P.lean + P.head;
    const F = (x: number, y: number) => this.face(x * h, y * h);
    const jaw = o.jaw ?? 1, gaunt = o.gaunt ?? 0, nose = o.nose ?? 0.12, angry = o.angry ?? open;
    f.next();
    this.ball(F(-0.08, -0.12), h * 0.98, h * 0.94, skin, tilt);
    this.limb(F(0.12, 0.28), F(0.5, 0.74 * jaw + open * 0.16), h * 0.62, h * 0.32, skin); // jaw, down to the chin
    this.ball(F(0.42, 0.18), h * 0.46, h * 0.36, skin, tilt); // cheekbone
    if (gaunt) this.groove(F(0.2, 0.36), F(0.44, 0.7), -0.2 * gaunt), this.groove(F(0.26, 0.34), F(0.5, 0.66), -0.12 * gaunt);
    if (o.ear !== false) {
      this.ball(F(-0.28, 0.08), h * 0.17, h * 0.27, skin, tilt);
      if (big) this.groove(F(-0.3, -0.04), F(-0.26, 0.2), -0.25);
    }
    // the sockets sit in the shadow of the brow
    this.groove(F(0.28, -0.12), F(0.66, -0.1), -0.22);
    this.groove(F(0.8, -0.1), F(0.96, -0.08), -0.2);
    this.limb(F(0.78, -0.12), F(0.9 + nose, 0.24), h * 0.12, h * (0.13 + nose * 0.4), skin); // the nose
    this.dot(F(0.88 + nose, 0.2), skin, 0.95);
    if (big) this.groove(F(0.8, 0.36), F(0.92 + nose * 0.5, 0.36), -0.32);
    for (const [x, w] of [[0.46, 0.2], [0.93, 0.1]] as V[]) {
      if (o.shut) this.stroke(F(x - w, 0), F(x + w, 0.03), o.dark, 0.3);
      else if (big) {
        this.limb(F(x - w, 0.0), F(x + w * 0.8, 0.0), h * 0.09, h * 0.09, skin, 0.4, () => 0.3);
        f.disc(...F(x + w * 0.2, 0), h * 0.1 * this.k, o.eye, o.glow ? 0.95 : 0.5);
        if (!o.glow) this.dot(F(x + w * 0.25, 0), o.dark, 0);
        this.dot(F(x + w * 0.45, -0.05), o.eye, 1);
        this.stroke(F(x - w * 1.1, -0.06), F(x + w, -0.1 + angry * 0.05), o.dark, 0.2, 1.4);
      } else {
        this.dot(F(x, -0.02), o.glow ? o.eye : o.dark, o.glow ? 0.95 : 0.1);
        if (w > 0.15) this.dot(F(x - 0.2, -0.02), o.glow ? o.eye : skin, o.glow ? 0.5 : 0.95);
      }
      const b = o.brow ?? o.dark;
      this.stroke(F(x - w * 1.3, -0.26 - angry * 0.06), F(x + w * 1.1, -0.26 + angry * 0.1), b, 0.45, big ? 2 : 1);
    }
    const my = 0.55 * jaw;
    if (open > 0.35) {
      f.next();
      this.limb(F(0.56, my), F(0.84, my), h * (big ? 0.06 + open * 0.13 : 0.14), h * (big ? 0.05 + open * 0.1 : 0.12), o.dark, 1, () => -0.6);
      if (big) this.stroke(F(0.54, my - open * 0.08), F(0.88, my - open * 0.08), skin, 1, 1);
    } else {
      this.stroke(F(0.52, my), F(0.88, my - 0.02), o.lips ?? o.dark, o.lips ? 0.55 : 0.3);
      if (big) this.stroke(F(0.56, my + 0.09), F(0.84, my + 0.08), o.lips ?? skin, 0.8);
    }
  }
  /** The trunk: hips, a waist, the ribcage, the neck. */
  torso(mat: Ramp, neckMat: Ramp = mat) {
    const B = this.B, J = this.J;
    this.f.next();
    this.ball(J.pelvis, B.hipR, B.hipR * 0.8, mat, this.P.lean);
    this.limb(J.pelvis, J.chest, B.hipR * 0.82, B.chestR * 0.9, mat);
    this.ball(this.body(0.2, -B.torso + 0.6), B.chestR + this.P.breath * 0.35, B.chestR * 0.95, mat, this.P.lean);
    this.limb(J.chest, J.neck, B.chestR * 0.36, B.chestR * 0.32, neckMat);
  }
  /**
   * A skirt, robe or coat tail: cloth from the waist to a hem `len` units down, `wide` across
   * at the hem, its folds swung by the pose's sway. Hides whatever legs are under it. `rag`
   * tears the hem into points that many units long; `x` slides it along the waist.
   */
  robe(mat: Ramp, len: number, wide: number, top = this.B.hipR, folds = 5, o: { trim?: Ramp; lining?: Ramp; rag?: number; x?: number; trimAt?: number } = {}) {
    const p = this.J.pelvis, sway = this.P.sway, n = o.rag ? folds * 2 : folds + 1, x = o.x ?? 0;
    const strands: V[][] = [];
    for (let i = 0; i <= n; i++) {
      const u = (i / n) * 2 - 1, st: V[] = [], floor = this.cell.ay - 1;
      const drop = len - (o.rag ? (i % 2) * o.rag * (0.6 + ((i * 7) % 5) * 0.16) : Math.abs(u) * 0.5);
      for (let j = 0; j <= 5; j++) {
        const t = j / 5, spread = t ** 0.8;
        const px = p[0] + (x + u * (top + (wide - top) * spread) - sway * t * t * (2.2 + Math.abs(u) * 1.2) + Math.sin(i * 2.1 + t * 2 + sway) * 0.25 * t) * this.k;
        st.push([px, Math.min(floor, p[1] + (drop * t - 0.8 * (1 - t)) * this.k)]);
      }
      strands.push(st);
    }
    this.f.shade([p[0] - wide * 0.5 * this.k, p[1] + len * 0.6 * this.k], [p[0] + wide * 0.5 * this.k, p[1] + len * 0.6 * this.k], wide * this.k, -0.1);
    this.f.next();
    this.f.cloth(strands, mat, { folds: folds * 0.8, trim: o.trim, trimAt: o.trimAt ?? 0.93, lining: o.lining, phase: sway * 0.8 });
  }
  /**
   * A wide sleeve on an arm: close at the shoulder, opening to a mouth `open` units across that
   * hangs under the wrist, dark inside, with a hand coming out of it.
   */
  sleeve(side: 'N' | 'F', mat: Ramp, hand: Ramp, open: number, o: { trim?: Ramp; dark?: Ramp } = {}) {
    const { sh, el, hand: h, fore } = this.armOf(side), r0 = this.B.arm[2], sway = this.P.sway;
    if (side === 'N') this.f.shade(sh, el, (r0 + 2) * this.k, -0.18), this.f.shade(el, h, (r0 + 2.4) * this.k, -0.16);
    // what hangs: from the elbow to a point under the wrist, always downward whatever the arm does
    const hang = this.at(this.beside(el, h, 0.8), 90 + sway * 22, open * 1.5), lip = this.beside(el, h, 0.9);
    this.f.next();
    this.f.cloth([[el, this.beside(el, hang, 0.6), hang], [this.beside(el, h, 0.45), this.beside(this.beside(el, h, 0.45), this.beside(hang, h, 0.3), 0.6), this.beside(hang, h, 0.3)], [lip, lip, lip]], o.dark ?? mat, { folds: 1 });
    this.f.next();
    this.fist(h, fore, hand);
    this.f.next();
    this.limb(sh, el, r0 * 1.12, r0 * 1.16, mat);
    this.limb(el, this.beside(el, h, 0.86), r0 * 1.16, open * 0.6, mat, 0.9);
    this.limb(this.beside(el, h, 0.5), this.beside(el, hang, 0.86), r0 * 0.9, 0.7, mat, 0.8);
    const a = this.beside(el, h, 0.9, -open * 0.55), b = this.beside(el, h, 0.9, open * 0.5);
    if (o.trim) {
      this.stroke(a, b, o.trim, 0.8, 1.6);
      this.stroke(b, hang, o.trim, 0.6, 1.6);
    }
    this.groove(this.beside(sh, el, 0.95, -r0), this.beside(el, h, 0.25, r0 * 0.4), -0.18);
    this.groove(this.beside(sh, el, 0.8, -r0 * 0.6), this.beside(el, h, 0.12, r0 * 0.7), -0.12);
  }
}

// ---------------------------------------------------------------- animation

const smooth = (t: number) => t * t * (3 - 2 * t);
export const wave = (t: number, late = 0) => Math.sin((t - late) * TAU);
export const pose = (base: Pose, o: Partial<Pose>): Pose => ({ ...base, ...o }) as Pose;

/**
 * An animation from key poses: `[time 0..1, what differs from base]`, eased from one to the next.
 * Before the first key and after the last it holds them.
 */
export function keyed(base: Pose, ks: [number, Partial<Pose>][]): (t: number) => Pose {
  const full = ks.map(([t, o]) => [t, pose(base, o)] as [number, Pose]);
  return (t) => {
    if (t <= full[0][0]) return { ...full[0][1] };
    for (let i = 1; i < full.length; i++) {
      if (t > full[i][0]) continue;
      const [t0, a] = full[i - 1], [t1, b] = full[i];
      const u = smooth((t - t0) / (t1 - t0 || 1));
      const out: Pose = {};
      for (const key of Object.keys(a)) out[key] = a[key] + (b[key] - a[key]) * u;
      return out;
    }
    return { ...full[full.length - 1][1] };
  };
}

/**
 * Render `n` frames of an animation into a sheet. A looping one covers t = 0..1 without
 * repeating its first frame; a one-shot runs from 0 to 1 inclusive. Loose things lag: each
 * frame's `sway` gets a push from how the body moved since a moment before.
 */
export function bake(b: SheetBuilder, name: string, n: number, fn: (t: number) => Pose, draw: (P: Pose) => PixelCanvas, loop = true) {
  const frames: PixelCanvas[] = [];
  for (let i = 0; i < n; i++) {
    const t = loop ? i / n : n === 1 ? 0 : i / (n - 1);
    const P = fn(t), before = fn(loop ? (t + 0.92) % 1 : Math.max(0, t - 0.08));
    const moved = (key: string) => (before[key] || 0) - (P[key] || 0); // a beast's pose has no `lean`, only a `pitch`
    const push = moved('ox') * 0.22 + (moved('lean') + moved('pitch')) * 0.05 - moved('air') * 0.08;
    P.sway = Math.max(-1.4, Math.min(1.4, (P.sway || 0) + push));
    frames.push(draw(P));
  }
  return b.add(name, ...frames);
}

/** A 64x64 dialogue portrait: the figure drawn large (in a 280px scratch cell), cut out round its head. */
export function bust(render: (cell: Cell) => { f: FormCanvas; head: V }, rim?: RGBA, dy = 2): PixelCanvas {
  const { f, head } = render({ w: 280, h: 280, ax: 130, ay: 270 });
  const big = f.resolve({ rim }), out = new PixelCanvas(64, 64);
  const x0 = Math.round(head[0]) - 30, y0 = Math.round(head[1]) - 30 + dy;
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) out.set(x, y, big.get(x0 + x, y0 + y));
  return out;
}
