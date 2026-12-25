// The twin hunters, Vesna and Anzel (redrawn from scratch in 0.33.0).
// Both sheets have the same animation names and frames, so the game treats them alike.
//
// How a frame is made:
//   1. a `HunterPose` gives the joint angles, computed from a clock, so there are in-betweens
//   2. `solve` turns it into joints: long-legged figures, a little over their 36 px hitbox
//   3. everything loose (hair, scarf, coat tails) is a chain of points that is *simulated*
//      from frame to frame: gravity, the wind of their own movement, and the body in the way.
//      A loop is run a few times over before it is drawn, so its last frame flows into its first
//   4. `draw` paints them with form shading; the heads are small pictures drawn by hand,
//      because at this size every pixel of a face matters
// They are twins, and dressed apart (`Look`): Vesna in a crimson riding coat cut high in front,
// a steel pauldron, thigh boots and a long silver ponytail; Anzel in a slate-blue greatcoat with
// a shoulder cape, tall collar, swept-back hair and a scarf that streams out behind him.
// The anchor and the feet line are the old ones, so hitboxes and the whip's hand point
// (`meta.hand`) work as before. Everything faces right.
import { SheetBuilder } from './pixel';
import { FormCanvas, made, ramp, Ramp, turned, V } from './form';
import { Pose, HERO_W, HERO_H, HERO_AX, HERO_AY, HERO_FEET, ATTACK_DIRS } from './art_chars';

const DEG = Math.PI / 180;
const TAU = Math.PI * 2;

// Each material, deep shadow to highlight: shadows lean toward violet, highlights toward warm.
const SKIN = ramp('#5a2c3a', '#96524c', '#c98468', '#efb594', '#ffe0c4');
const HAIR = ramp('#3a3656', '#686690', '#a09fc4', '#d2d2ea', '#f4f4ff', '#ffffff');
const SCARF = ramp('#5a2410', '#965016', '#d08a22', '#f4be44', '#ffe88c');
const GLOVE = ramp('#1c1018', '#3a2220', '#5e3a28', '#8a5c38', '#b88a58');
const BAND = ramp('#4e0a20', '#8a162c', '#c42c3c', '#f05e5c');
const GOLD = ramp('#5a3012', '#a06a20', '#e0ac40', '#ffe08a', '#fffbdc');
const STEEL = ramp('#141a2c', '#2c3650', '#505e7c', '#8090ac', '#b8c6da', '#f0f8ff');
const INK = ramp('#120a16', '#2a1828');
const SHIRT = ramp('#3e3650', '#7a7088', '#b8aeb8', '#e8e0dc');

/** What sets one twin apart from the other. Heights are shared, so the hitbox fits both. */
interface Look {
  her: boolean;
  coat: Ramp;
  lining: Ramp;
  pants: Ramp;
  boot: Ramp;
  iris: Ramp;
}
const ANZEL: Look = {
  her: false,
  coat: ramp('#0c1028', '#172244', '#243a68', '#38588e', '#5c84b8', '#98bce0'),
  lining: ramp('#240c18', '#481426', '#701e30', '#9a3040'),
  pants: ramp('#14101e', '#241e30', '#3a3246', '#564c60'),
  boot: ramp('#180c10', '#321a18', '#543020', '#7c4e30', '#a87848'),
  iris: ramp('#2858b8', '#58a8f8'),
};
const VESNA: Look = {
  her: true,
  coat: ramp('#240618', '#480c22', '#76162c', '#a82a38', '#d65450', '#f69a80'),
  lining: ramp('#14101e', '#241c32', '#3c3048', '#5a4a62'),
  pants: ramp('#4a3a50', '#84707c', '#b8a49c', '#e2d2bc', '#fbf2dc'),
  boot: ramp('#0e0a14', '#1e1622', '#342630', '#523c42', '#806058'),
  iris: ramp('#a01838', '#f04858'),
};

// their build, in pixels
const THIGH = 7.9, SHIN = 7.9, TORSO = 10.6, UPPER = 5.7, FORE = 5.7;

type Face = 'calm' | 'blink' | 'fierce' | 'hurt';
export interface HunterPose extends Pose {
  /** Turn the whole figure about their middle (radians): the somersault. */
  spin?: number;
  face?: Face;
  /** Tilts the head (degrees, + looks down). */
  nod?: number;
  /** The whip is in the hand (and not coiled at the belt). */
  armed?: boolean;
}

// ---------------------------------------------------------------- the skeleton

const dirv = (a: number): V => [Math.sin(a * DEG), Math.cos(a * DEG)]; // 0 = straight down, + = forward
const add = (p: V, d: V, k = 1): V => [p[0] + d[0] * k, p[1] + d[1] * k];

interface Leg { hip: V; knee: V; foot: V; shin: V }
interface Arm { sh: V; el: V; hand: V; fore: V }
interface Body {
  hip: V; up: V; n: V; sh: V; head: V; tilt: number;
  legN: Leg; legF: Leg; armN: Arm; armF: Arm;
}
function solve(q: HunterPose): Body {
  // the poses give the hip's height for the old, shorter legs: lift it by what the legs gained
  // where they are straight, and by nothing where they are folded right up
  const reach = (l: [number, number]) => dirv(l[0])[1] * THIGH + dirv(l[0] - l[1])[1] * SHIN;
  const old = (l: [number, number]) => (dirv(l[0])[1] + dirv(l[0] - l[1])[1]) * 7;
  const gain = Math.max(0, Math.max(reach(q.fl), reach(q.bl)) - Math.max(old(q.fl), old(q.bl)));
  const hip: V = [q.hx + HERO_AX - 24, q.hy + HERO_AY - 28 - gain]; // (the poses are written for the old 48 px cell)
  const up: V = [Math.sin(q.lean * DEG), -Math.cos(q.lean * DEG)], n: V = [Math.cos(q.lean * DEG), Math.sin(q.lean * DEG)];
  const sh = add(hip, up, TORSO);
  const leg = (l: [number, number], off: number): Leg => {
    const h = add(hip, n, off), k = add(h, dirv(l[0]), THIGH), shin = dirv(l[0] - l[1]);
    return { hip: h, knee: k, foot: add(k, shin, SHIN), shin };
  };
  const arm = (a: [number, number], off: number): Arm => {
    const s = add(add(sh, n, off), up, -1.2), e = add(s, dirv(a[0]), UPPER), fore = dirv(a[0] + a[1]);
    return { sh: s, el: e, hand: add(e, fore, FORE), fore };
  };
  const tilt = (Math.abs(q.lean) > 45 ? q.lean : q.lean * 0.45) + (q.nod || 0);
  const nk = add(sh, up, 1.4);
  const head: V = [nk[0] + Math.sin(tilt * DEG) * 4.6 + 0.4, nk[1] - Math.cos(tilt * DEG) * 4.6 + (q.headDy || 0)];
  return { hip, up, n, sh, head, tilt: tilt * DEG, legN: leg(q.fl, 0.9), legF: leg(q.bl, -0.9), armN: arm(q.fa, -0.4), armF: arm(q.ba, 0.8) };
}

// ---------------------------------------------------------------- loose things

/** A hanging chain of points: `len` between each, how hard gravity pulls and how much the air grips. */
interface Strand {
  pin: (b: Body) => V;
  /** Which way it leaves the pin (it is stiff there). */
  out: (b: Body) => V;
  n: number;
  len: number;
  fall: number;
  drag: number;
  /** 'coat' is pushed back by a trailing leg; 'back' only stays out of the body. */
  kind: 'coat' | 'back';
  pts: V[];
  vel: V[];
}
const headPt = (b: Body, x: number, y: number): V => {
  const c = Math.cos(b.tilt), s = Math.sin(b.tilt);
  return [b.head[0] + x * c - y * s, b.head[1] + x * s + y * c];
};
const bodyPt = (b: Body, fwd: number, up: number): V => add(add(b.hip, b.n, fwd), b.up, up);

/** Everything on a twin that flows. */
type Flow = Record<'scarfA' | 'scarfB' | 'hairA' | 'hairB' | 'nearF' | 'nearM' | 'nearB' | 'farF' | 'farB' | 'capeA' | 'capeB', Strand>;
function makeFlow(L: Look): Flow {
  const s = (pin: Strand['pin'], out: Strand['out'], n: number, len: number, fall: number, drag: number, kind: Strand['kind'] = 'back'): Strand => ({ pin, out, n, len, fall, drag, kind, pts: [], vel: [] });
  const back = (k: number) => (b: Body): V => [-b.n[0] * k - b.up[0] * (1 - k), -b.n[1] * k - b.up[1] * (1 - k)];
  const nape = (b: Body) => bodyPt(b, -1.8, TORSO + 1.2);
  const tail = L.her ? 9 : 11.5; // how long the coat is
  return {
    scarfA: s(nape, back(0.8), L.her ? 4 : 7, 2.3, 0.05, 0.2),
    scarfB: s((b) => bodyPt(b, -1.6, TORSO + 0.2), back(0.6), L.her ? 3 : 5, 2.2, 0.07, 0.16),
    hairA: s((b) => headPt(b, -3.6, L.her ? -2.4 : -0.6), (b) => headPtDir(b, -0.8, L.her ? 0.3 : 0.5), L.her ? 9 : 3, L.her ? 2.1 : 1.6, 0.085, 0.12),
    hairB: s((b) => headPt(b, -3.2, L.her ? -1.4 : 1.4), (b) => headPtDir(b, -0.6, 0.7), L.her ? 7 : 2, L.her ? 2 : 1.6, 0.1, 0.1),
    nearF: s((b) => bodyPt(b, L.her ? 1.4 : 0.6, 0.6), back(0.25), 4, (L.her ? 5.6 : tail) / 4, 0.12, 0.1, 'coat'),
    nearM: s((b) => bodyPt(b, -1, 0.6), back(0.4), 4, (L.her ? 7.6 : tail + 0.5) / 4, 0.11, 0.11, 'coat'),
    nearB: s((b) => bodyPt(b, -2.6, 0.6), back(0.55), 4, tail / 4, 0.1, 0.13, 'coat'),
    farF: s((b) => bodyPt(b, 1.8, 0.4), back(0.2), 4, (L.her ? 5 : tail) / 4, 0.12, 0.1, 'coat'),
    farB: s((b) => bodyPt(b, -1.8, 0.4), back(0.5), 4, (tail + 0.8) / 4, 0.095, 0.14, 'coat'),
    capeA: s((b) => bodyPt(b, 0.8, TORSO - 0.2), back(0.15), 3, 1.7, 0.12, 0.08),
    capeB: s((b) => bodyPt(b, -2.4, TORSO - 0.4), back(0.5), 3, 2.1, 0.1, 0.12),
  };
}
const headPtDir = (b: Body, x: number, y: number): V => {
  const c = Math.cos(b.tilt), s = Math.sin(b.tilt);
  return [x * c - y * s, x * s + y * c];
};
const all = (F: Flow) => Object.values(F) as Strand[];

/** Move the loose things on by `ticks`, with the body at `b` and the air moving at `wind` (px a tick). */
function flowStep(F: Flow, b: Body, wind: V, clock: number, ticks: number) {
  const steps = Math.max(1, Math.round(ticks));
  for (let s = 0; s < steps; s++)
    all(F).forEach((st, si) => {
      const pin = st.pin(b), out = st.out(b);
      if (!st.pts.length)
        for (let i = 0; i <= st.n; i++) {
          st.pts.push([pin[0] + out[0] * i * st.len, pin[1] + out[1] * i * st.len]);
          st.vel.push([0, 0]);
        }
      const gust = Math.hypot(...wind) * 0.6 + 0.12, prev = st.pts.map((p): V => [p[0], p[1]]);
      for (let i = 1; i <= st.n; i++) {
        const v = st.vel[i], fl = Math.sin(clock * TAU * 2 - i * 0.9 + si * 1.3) * gust;
        // the air drags it along, and flutters it across the way it is blowing
        const wl = Math.hypot(...wind) || 1, wx = wind[0] - (wind[1] / wl) * fl, wy = wind[1] + (wind[0] / wl) * fl;
        v[0] += (wx - v[0]) * st.drag;
        v[1] += (wy - v[1]) * st.drag + st.fall;
        st.pts[i] = [st.pts[i][0] + v[0], st.pts[i][1] + v[1]];
      }
      for (let it = 0; it < 5; it++) {
        st.pts[0] = pin;
        for (let i = 1; i <= st.n; i++) {
          const a = st.pts[i - 1], p = st.pts[i];
          if (i === 1) {
            // stiff where it is sewn on
            p[0] += (pin[0] + out[0] * st.len - p[0]) * 0.25;
            p[1] += (pin[1] + out[1] * st.len - p[1]) * 0.25;
          }
          let dx = p[0] - a[0], dy = p[1] - a[1];
          const d = Math.hypot(dx, dy) || 1e-4, k = (d - st.len) / d;
          const w = i === 1 ? 0 : 0.5;
          p[0] -= dx * k * (1 - w);
          p[1] -= dy * k * (1 - w);
          a[0] += dx * k * w;
          a[1] += dy * k * w;
          // out of the body: behind the line of the spine
          const rx = p[0] - b.hip[0], ry = p[1] - b.hip[1];
          const fwd = rx * b.n[0] + ry * b.n[1], up = rx * b.up[0] + ry * b.up[1];
          const lim = st.kind === 'coat' ? 2.2 : -2.2;
          if (up > 0 && up < TORSO + 1 && fwd > lim) {
            p[0] -= b.n[0] * (fwd - lim);
            p[1] -= b.n[1] * (fwd - lim);
          }
          if (st.kind === 'coat')
            for (const L of [b.legN, b.legF]) {
              // a leg swinging back carries the coat with it
              const down = L.knee[1] - L.hip[1];
              if (down < 2 || p[1] < L.hip[1] || p[1] > L.knee[1] + 2) continue;
              const x = L.hip[0] + ((L.knee[0] - L.hip[0]) * (p[1] - L.hip[1])) / down + (st === F.nearB || st === F.farB ? -2.4 : 1.2);
              if (p[0] > x) p[0] += (x - p[0]) * 0.6;
            }
          if (p[1] > HERO_FEET - 1) p[1] = HERO_FEET - 1;
        }
      }
      for (let i = 0; i <= st.n; i++) st.vel[i] = [(st.pts[i][0] - prev[i][0]) * 0.96, (st.pts[i][1] - prev[i][1]) * 0.96];
    });
}

// ---------------------------------------------------------------- the heads
// h-m hair dark to bright, s-w skin dark to bright, R r red band, E eye, I iris, B brow, L lips

const HER_HEAD = [
  '...ijkkj....',
  '..jkllmlkj..',
  '.ijlmklkmlj.',
  'rRjkkjklkll.',
  '.jRRRjjkjlk.',
  '.hijjRRRjkj.',
  '.hiijtvBBv..',
  '.ihijsvEIv..',
  '..iihtuvvw..',
  '..hih.tuu...',
  '...i...t....',
];
const HIS_HEAD = [
  '..j..kj.k...',
  '.ijkjlkklj..',
  'ijklkjlmlkj.',
  '.ijkjiklkjl.',
  'hijRjjkjikj.',
  '.iiRRRRRRRr.',
  '.hiihtuBBv..',
  '..hitsvEIv..',
  '..hhstuvvw..',
  '...hsstuu...',
  '.....ttu....',
];
const headKey = (L: Look, face: Face): Record<string, [Ramp, number]> => ({
  h: [HAIR, 0.05], i: [HAIR, 0.25], j: [HAIR, 0.42], k: [HAIR, 0.6], l: [HAIR, 0.78], m: [HAIR, 0.95],
  s: [SKIN, 0.25], t: [SKIN, 0.42], u: [SKIN, 0.62], v: [SKIN, 0.7], w: [SKIN, 0.95],
  r: [BAND, 0.3], R: [BAND, 0.65],
  B: face === 'fierce' || face === 'hurt' ? [INK, 0.7] : L.her ? [SKIN, 0.3] : [HAIR, 0.05],
  E: face === 'blink' || face === 'hurt' ? [SKIN, 0.3] : [INK, 0.2],
  I: face === 'blink' || face === 'hurt' ? [SKIN, 0.1] : [L.iris, 0.7],
});

// ---------------------------------------------------------------- drawing

/** Draw one of the twins in one pose, with the loose things where the simulation left them. */
function draw(q: HunterPose, b: Body, F: Flow, L: Look): { f: FormCanvas; hand: V } {
  const f = new FormCanvas(HERO_W, HERO_H);
  if (q.spin === undefined) f.clipY = HERO_FEET - 2; // the outline lies on the floor line itself
  // everything is drawn through `d`, so a spin turns the whole figure about its middle
  const PX = HERO_AX, PY = HERO_AY - (q.spin === undefined ? 1 : 5), d = turned(f, PX, PY, q.spin || 0, false);
  const C = (p: V): V => [p[0] - PX, p[1] - PY];
  const W = (p: V): V => d.T(...C(p));
  const limb = (a: V, c: V, r0: number, r1: number, r: Ramp, flat = 1) => d.limb(C(a), C(c), r0, r1, r, flat);
  const ball = (p: V, rx: number, ry: number, r: Ramp, flat = 1) => d.ball(p[0] - PX, p[1] - PY, rx, ry, r, flat);
  const stroke = (a: V, c: V, r: Ramp, lit: number, thick = 1) => d.stroke(C(a), C(c), r, lit, thick);
  const dot = (p: V, r: Ramp, lit: number) => d.dot(p[0] - PX, p[1] - PY, r, lit);
  const groove = (a: V, c: V, by: number) => d.groove(C(a), C(c), by);
  const cloth = (st: Strand[], r: Ramp, o: Parameters<FormCanvas['cloth']>[2]) => f.cloth(st.map((s) => s.pts.map(W)), r, o);
  const { hip, up, n, sh } = b;

  const leg = (l: Leg, dim: number) => {
    const { knee: k, shin: s } = l, foot: V = [l.foot[0], Math.min(l.foot[1], HERO_FEET - 1.6)], th = add(l.hip, [k[0] - l.hip[0], k[1] - l.hip[1]], 0.72);
    const ankle = add(foot, s, -1.6), calf = add(k, s, SHIN * 0.34), back: V = [-s[1], s[0]];
    f.bias = dim;
    f.next();
    limb(l.hip, k, L.her ? 2.15 : 2.1, 1.55, L.pants);
    f.next();
    if (L.her) {
      // boots over the knee, a pale cuff at the thigh
      limb(th, k, 2.05, 1.6, L.boot);
      limb(k, calf, 1.6, 1.65, L.boot);
      limb(calf, ankle, 1.65, 1.05, L.boot);
      groove(add(th, back, 2), add(th, back, -2), 0.3);
    } else {
      limb(k, add(k, s, 1.6), 1.6, 1.6, L.pants);
      const top = add(k, s, 1.7);
      limb(top, calf, 2, 1.85, L.boot);
      limb(calf, ankle, 1.85, 1.2, L.boot);
      stroke(add(top, back, 1.8), add(top, back, -1.8), GOLD, 0.35);
    }
    // the foot points where the shin's front faces, a heel under it
    limb(ankle, add(foot, back, 0.4), 1.15, 1, L.boot);
    limb(add(foot, s, -0.7), add(add(foot, back, -3), s, -0.4), 1.15, 0.8, L.boot);
    f.bias = 0;
  };
  const arm = (a: Arm, dim: number): V => {
    const cuff = add(a.el, a.fore, FORE * 0.42), wrist = add(a.el, a.fore, FORE * 0.8), side: V = [-a.fore[1], a.fore[0]];
    f.bias = dim;
    f.next();
    limb(a.sh, a.el, L.her ? 1.75 : 2, L.her ? 1.35 : 1.6, L.coat);
    limb(a.el, cuff, L.her ? 1.35 : 1.6, L.her ? 1.5 : 1.9, L.coat);
    // a leather bracer over the sleeve, a brass edge where they meet
    f.next();
    limb(cuff, wrist, 1.35, 1.2, GLOVE);
    stroke(add(cuff, side, 1.3), add(cuff, side, -1.3), GOLD, 0.62);
    ball(a.hand, 1.55, 1.5, GLOVE);
    f.bias = 0;
    return W(a.hand);
  };

  // ── the far side: arm, the coat's far tail with its lining showing, leg
  arm(b.armF, -0.26);
  f.next();
  f.bias = -0.22;
  cloth([F.farB, F.farF], L.coat, { folds: 1.5, lining: L.lining });
  f.bias = 0;
  leg(b.legF, -0.24);

  // ── what streams from the neck and head
  f.next();
  f.bias = -0.14;
  f.tube(F.scarfB.pts.map(W), 1.4, 0.8, SCARF, 0.8);
  f.next();
  f.bias = 0.02;
  f.tube(F.scarfA.pts.map(W), 1.7, 1, SCARF, 0.85);
  f.bias = 0;

  // ── the near leg, then the trunk
  leg(b.legN, 0);
  f.next();
  f.bias = -0.05;
  const waist = add(hip, up, 3.4), chest = add(sh, up, -2.6);
  ball(add(hip, up, 0.6), L.her ? 2.9 : 2.7, 2.2, L.coat);
  limb(waist, chest, L.her ? 2.2 : 2.8, L.her ? 3 : 3.5, L.coat);
  limb(add(hip, up, 1), waist, L.her ? 2.6 : 2.8, L.her ? 2.2 : 2.8, L.coat);
  if (L.her) ball(add(add(sh, up, -3.4), n, 1.3), 2.1, 1.9, L.coat);
  f.bias = 0;
  // the coat's open front: a pale shirt and a gold-edged lapel
  const lap0 = add(add(sh, up, -0.6), n, 1.6), lap1 = add(add(waist, up, 0.4), n, L.her ? 1.5 : 1.9);
  stroke(add(lap0, n, 1), add(lap1, n, 0.8), SHIRT, 0.8);
  stroke(lap0, lap1, GOLD, 0.5);
  // the belt, buckle, and the whip coiled on it when it isn't in the hand
  const b0 = add(add(hip, up, 1.9), n, -2.7), b1 = add(add(hip, up, 1.7), n, 2.7);
  stroke(b0, b1, INK, 0.9, 1.9);
  dot(add(b1, n, -0.8), GOLD, 0.9);
  dot(add(b1, n, -1.8), GOLD, 0.5);

  // ── the coat's near tail, over the thigh it hangs behind
  f.next();
  cloth([F.nearB, F.nearM, F.nearF], L.coat, { folds: 2, lining: L.lining, trim: GOLD, trimAt: L.her ? 0.93 : 0.95 });
  if (!q.armed) {
    const c = add(add(hip, up, -0.6), n, -0.9);
    f.next();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      dot([c[0] + Math.cos(a) * 1.7, c[1] + Math.sin(a) * 2], STEEL, i % 2 ? 0.45 : 0.85);
    }
  }

  // ── the head: the hair behind it, then the picture of the face
  f.next();
  f.bias = -0.2;
  limb(add(sh, up, 0.4), add(sh, up, 2.6), 1.4, 1.3, SKIN);
  f.bias = 0;
  if (L.her) {
    // a long ponytail in two locks, thick in the middle and drawn to a point
    const lock = (s: Strand, w: number) => {
      const p = s.pts.map(W);
      for (let i = 0; i < p.length - 1; i++) {
        const r = (t: number) => w * (0.62 + 0.5 * Math.sin(Math.min(1, t * 1.5) * 2.2)) * (t > 0.55 ? 1 - (t - 0.55) * 1.9 : 1);
        f.limb(...p[i], ...p[i + 1], Math.max(0.4, r(i / s.n)), Math.max(0.35, r((i + 1) / s.n)), HAIR, 1);
      }
    };
    f.next();
    f.bias = -0.16;
    lock(F.hairB, 1.5);
    f.next();
    f.bias = 0;
    lock(F.hairA, 1.85);
    // strands along it
    const p = F.hairA.pts.map(W);
    for (let i = 1; i < 6; i++) f.groove(...p[i], ...p[i + 1], i % 2 ? -0.16 : 0.12);
  } else {
    f.next();
    f.tube(F.hairB.pts.map(W), 1.3, 0.4, HAIR);
    f.tube(F.hairA.pts.map(W), 1.6, 0.4, HAIR);
  }
  f.next();
  const hp = W(b.head);
  f.stamp(L.her ? HER_HEAD : HIS_HEAD, headKey(L, q.face || 'calm'), hp[0], hp[1], 6, 6, b.tilt + (q.spin || 0));
  if (q.face === 'fierce' || q.face === 'hurt') dot(headPt(b, 3, 3), INK, 0.5); // teeth bared

  // ── the scarf round the neck, standing up under the chin like a collar
  f.next();
  const c = add(add(sh, up, 1), n, 0.4);
  ball(c, 3.2, 1.7, SCARF);
  groove(add(c, n, -2.4), add(add(c, n, 2.4), up, -0.8), -0.24);
  // ── his short cape over the shoulders
  if (!L.her) {
    f.next();
    cloth([F.capeB, F.capeA], L.coat, { folds: 1.4, lining: L.lining, trim: GOLD, trimAt: 0.86 });
  }

  // ── the near arm on top: the whip hand, and on hers a steel pauldron
  const hand = arm(b.armN, 0.02);
  if (L.her) {
    f.next();
    ball(add(b.armN.sh, up, 0.5), 2.4, 1.9, STEEL);
    dot(add(add(b.armN.sh, up, -0.9), n, 0.4), GOLD, 0.7);
  } else {
    f.next();
    ball(add(b.armN.sh, up, 0.6), 2.2, 1.6, L.coat);
    dot(add(b.armN.sh, up, 0.2), GOLD, 0.7);
  }
  return { f, hand };
}

// ---------------------------------------------------------------- the animations

const STAND = (o: Partial<HunterPose> = {}): HunterPose => ({
  hx: 24, hy: 32, lean: 1, fl: [10, 6], bl: [-8, 3], fa: [6, 24], ba: [-10, 22], ...o,
});
const mixN = (a: number, b: number, t: number) => a + (b - a) * t;
const mixV = (a: V, b: V, t: number): V => [mixN(a[0], b[0], t), mixN(a[1], b[1], t)];
function between(a: HunterPose, b: HunterPose, t: number): HunterPose {
  return {
    ...b,
    hx: mixN(a.hx, b.hx, t), hy: mixN(a.hy, b.hy, t), lean: mixN(a.lean, b.lean, t), nod: mixN(a.nod || 0, b.nod || 0, t),
    fl: mixV(a.fl, b.fl, t), bl: mixV(a.bl, b.bl, t), fa: mixV(a.fa, b.fa, t), ba: mixV(a.ba, b.ba, t),
  };
}
const smooth = (t: number) => t * t * (3 - 2 * t);
/** Poses at moments 0..1, eased from one to the next. */
const keyed = (ks: [number, HunterPose][]) => (t: number): HunterPose => {
  for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) return between(ks[i - 1][1], ks[i][1], smooth(Math.max(0, (t - ks[i - 1][0]) / (ks[i][0] - ks[i - 1][0]))));
  return ks[ks.length - 1][1];
};

/** Standing: two slow breaths, the weight settling, a blink. */
const idle = (her: boolean) => (t: number): HunterPose => {
  const br = 0.5 - 0.5 * Math.cos(t * TAU * 2);
  return STAND({
    hy: 32 + br * 0.6, lean: 1 - br * 1.5, fl: [17, 10 + br * 4], bl: [-13, 4 + br * 4],
    // she waits with a hand on her hip, he with his by the whip on his belt
    fa: her ? [-44 - br * 3, 84] : [-14 + br * 4, 34], ba: her ? [16 + br * 3, 14] : [22 + br * 3, 40],
    nod: br * 2, face: t > 0.8 && t < 0.87 ? 'blink' : 'calm',
  });
};
function walk(t: number): HunterPose {
  const a = t * TAU, s = Math.sin(a), c = Math.cos(a);
  return STAND({
    hy: 32 + s * s * 0.9, lean: 5 + Math.cos(a * 2) * 0.8, nod: -2,
    fl: [27 * s + 1, 6 + 32 * Math.max(0, c) ** 1.3], bl: [-27 * s + 1, 6 + 32 * Math.max(0, -c) ** 1.3],
    fa: [-24 * s + 4, 26 - 8 * s], ba: [24 * s - 4, 26 + 8 * s],
  });
}
/** The sprint: leaning hard into it, knees driving high, arms pumping, everything streaming behind. */
function sprint(t: number): HunterPose {
  const a = t * TAU, s = Math.sin(a), c = Math.cos(a);
  return STAND({
    hy: 31.6 + 0.9 * Math.cos(a * 2), lean: 20, nod: -8, face: 'fierce',
    fl: [42 * s + 8, 12 + 62 * Math.max(0, c)], bl: [-42 * s + 8, 12 + 62 * Math.max(0, -c)],
    fa: [-50 * s + 4, 74], ba: [50 * s - 4, 74],
  });
}
// the jump, by how fast they are rising: the push-off, a knee driving up, then over the top
const jump = keyed([
  [0, STAND({ hy: 30, lean: 8, fl: [30, 24], bl: [-24, 14], fa: [40, 50], ba: [-40, 30], nod: -8 })],
  [0.45, STAND({ hy: 30, lean: 5, fl: [66, 88], bl: [-14, 22], fa: [70, 46], ba: [-52, 34], nod: -8 })],
  [1, STAND({ hy: 30, lean: 0, fl: [48, 74], bl: [2, 48], fa: [92, 26], ba: [-74, 24] })],
]);
function fall(t: number): HunterPose {
  const s = Math.sin(t * TAU);
  return STAND({ hy: 30, lean: 4, nod: 6, fl: [28, 40 + s * 4], bl: [-18, 26 - s * 4], fa: [112 + s * 7, 24], ba: [-112 - s * 7, 26] });
}
function crouch(t: number): HunterPose {
  const br = 0.5 - 0.5 * Math.cos(t * TAU);
  return STAND({ hy: 37.4 + br * 0.4, lean: 16, nod: -8, fl: [76, 84], bl: [6, 94], fa: [44 + br * 3, 34], ba: [-14, 30] });
}
// landing: deep in the knees, then up
const land = keyed([
  [0, STAND({ hy: 36, lean: 18, fl: [56, 80], bl: [-4, 70], fa: [40, 34], ba: [-40, 24], nod: -4 })],
  [1, STAND({ hy: 33, lean: 5, fl: [20, 22], bl: [-8, 16], fa: [16, 26], ba: [-14, 20] })],
]);
const dash = keyed([
  [0, STAND({ hy: 33.5, lean: -14, fl: [44, 30], bl: [-14, 40], fa: [50, 40], ba: [-30, 40], nod: 10, face: 'fierce' })],
  [0.5, STAND({ hy: 33, lean: -18, fl: [40, 10], bl: [-26, 24], fa: [62, 24], ba: [-50, 20], nod: 12, face: 'fierce' })],
  [1, STAND({ hy: 33.4, lean: -6, fl: [26, 20], bl: [-18, 20], fa: [30, 30], ba: [-24, 24], nod: 4 })],
]);
const hurt = keyed([
  [0, STAND({ hy: 31, lean: -30, fl: [44, 40], bl: [0, 36], fa: [130, 30], ba: [-120, 30], nod: -14, face: 'hurt' })],
  [1, STAND({ hy: 31, lean: -20, fl: [34, 46], bl: [-12, 34], fa: [96, 40], ba: [-100, 30], nod: 14, face: 'hurt' })],
]);
function hang(t: number): HunterPose {
  const s = Math.sin(t * TAU);
  return STAND({ hy: 34, lean: s * 1.5, nod: -12, fa: [176, 0], ba: [168, 8], fl: [12 + s * 4, 24], bl: [-8 + s * 4, 30], armed: true });
}
function victory(t: number): HunterPose {
  const s = Math.sin(t * TAU);
  return STAND({ fa: [168 + s * 2, 0], ba: [-34, 80], lean: -5, nod: -8, fl: [16, 4], bl: [-14, 4] });
}
/** The slide: leaning far back, front leg shot out along the ground, everything streaming. */
function slide(t: number): HunterPose {
  const s = Math.sin(t * TAU);
  return STAND({ hx: 25, hy: 42, lean: -58, nod: 34, fl: [87 + s, 3], bl: [52, 112], fa: [70, 40], ba: [-88, 12], face: 'fierce' });
}
/** The double jump's somersault: knees tucked, turning once. */
function tuck(t: number): HunterPose {
  return STAND({ hy: 31, lean: 34, nod: 24, fl: [112, 138], bl: [92, 128], fa: [70, 60], ba: [54, 74], spin: t * TAU });
}
/** Falling dead: to the knees, then over onto the back. */
const die = keyed([
  [0, STAND({ hx: 24, hy: 34, lean: -16, fl: [40, 70], bl: [-10, 80], fa: [40, 30], ba: [-50, 20], face: 'hurt', nod: 20 })],
  [0.45, STAND({ hx: 26, hy: 39, lean: -40, fl: [70, 60], bl: [40, 100], fa: [20, 20], ba: [-70, 10], face: 'blink', nod: 10 })],
  [1, { hx: 28, hy: 43, lean: -86, fl: [90, 5], bl: [78, 22], fa: [-60, 10], ba: [-100, 0], face: 'blink' }],
]);

/** How the loose things are driven while an animation plays. */
interface Air {
  /** The air rushing past, in px a tick: minus the hero's own movement. A function of the clock for one that changes. */
  wind?: V | ((t: number) => V);
  /** Ticks each frame is on screen for. */
  ticks?: number;
  /** A one-shot: play it once, starting from this pose (or its own first) at rest in `from` wind. */
  once?: boolean;
  before?: HunterPose;
  beforeWind?: V;
}

function hunterSheet(look: Look): SheetBuilder {
  const b = new SheetBuilder(HERO_W, HERO_H, HERO_AX, HERO_AY);
  const add = (name: string, n: number, pose: (t: number) => HunterPose, air: Air = {}) => {
    const F = makeFlow(look), ticks = air.ticks ?? 3;
    const windAt = (t: number): V => (typeof air.wind === 'function' ? air.wind(t) : air.wind || [-0.15, 0]);
    const T = (i: number) => (air.once ? (n === 1 ? 1 : i / (n - 1)) : i / n);
    const run = (i: number) => {
      const q = pose(T(i)), body = solve(q);
      flowStep(F, body, windAt(T(i)), i / n, ticks);
      return { q, body };
    };
    if (air.once) {
      const rest = solve(air.before || pose(0));
      for (let i = 0; i < 24; i++) flowStep(F, rest, air.beforeWind || air.before ? air.beforeWind || [-0.1, 0] : windAt(0), i / 24, 3);
    } else for (let i = 0; i < Math.max(n * 3, 48); i++) run(i % n);
    const drawn = Array.from({ length: n }, (_, i) => {
      const { q, body } = run(i);
      return draw(q, body, F, look);
    });
    const idx = b.add(name, ...drawn.map((o) => o.f.resolve({ contour: 0.24 })));
    idx.forEach((id, k) => (b.meta[id] = { hand: [drawn[k].hand[0] - HERO_AX, drawn[k].hand[1] - HERO_AY] }));
  };

  add('idle', 20, idle(look.her), { ticks: 8, wind: [-0.22, 0] });
  add('walk', 16, walk, { ticks: 3, wind: [-1.3, 0] });
  add('sprint', 16, sprint, { ticks: 2, wind: [-3, 0.1] });
  add('jump', 6, jump, { once: true, ticks: 3, wind: (t) => [-0.8, 4 - t * 4], before: STAND(), beforeWind: [-0.4, 0] });
  add('fall', 8, fall, { ticks: 3, wind: [-1.1, -1.5] });
  add('crouch', 8, crouch, { ticks: 7, wind: [-0.2, 0] });
  add('land', 5, land, { once: true, ticks: 1, wind: (t) => [-0.2, -3 + t * 3], before: fall(0), beforeWind: [-1.1, -1.5] });
  add('dash', 6, dash, { once: true, ticks: 3, wind: (t) => [2.6 - t * 1.6, 0], before: STAND() });
  add('hurt', 4, hurt, { once: true, ticks: 5, wind: [1.6, -0.4], before: STAND() });
  add('dead', 8, die, { once: true, ticks: 5, wind: [0.5, -0.3], before: hurt(1) });
  // tripped by a Gravehand: pitching forward with arms flung out, then flat on the face
  add('trip', 2, (t) => (t < 0.5
    ? STAND({ hy: 33, lean: 50, fl: [-10, 20], bl: [-45, 30], fa: [120, 10], ba: [100, 10], nod: -20, face: 'hurt' })
    : { hx: 19, hy: 43, lean: 87, fl: [-91, 6], bl: [-82, 16], fa: [140, 20], ba: [110, 20], face: 'blink' }), { once: true, ticks: 10, wind: [-0.8, 0] });
  // two frames drawing the arm back, then letting fly and following through
  add('throw', 5, keyed([
    [0, STAND({ lean: -4, fa: [-110, 60], ba: [30, 20], fl: [20, 10], bl: [-20, 10], face: 'fierce' })],
    [0.25, STAND({ lean: -9, fa: [-150, 50], ba: [44, 16], fl: [24, 14], bl: [-18, 16], face: 'fierce' })],
    [0.5, STAND({ lean: 14, fa: [100, 0], ba: [-40, 24], fl: [30, 18], bl: [-26, 8], face: 'fierce' })],
    [1, STAND({ lean: 9, fa: [52, 10], ba: [-24, 24], fl: [24, 14], bl: [-20, 8] })],
  ]), { once: true, ticks: 4, wind: [-0.6, 0] });
  add('hang', 8, hang, { ticks: 5, wind: [-0.1, 0.3] });
  add('swingF', 1, () => STAND({ hy: 34, lean: 14, nod: -14, fa: [168, 0], ba: [160, 8], fl: [44, 34], bl: [20, 44], armed: true }), { wind: [-2.4, 0.4] });
  add('swingB', 1, () => STAND({ hy: 34, lean: -14, nod: -4, fa: [-176, 0], ba: [-168, 8], fl: [-16, 14], bl: [-32, 24], armed: true }), { wind: [2, 0.4] });
  add('victory', 8, victory, { ticks: 7, wind: [-1, 0] });
  add('slide', 6, slide, { ticks: 2, wind: [-1.7, 0] });
  add('tuck', 12, tuck, { ticks: 2, wind: (t) => [-Math.cos(t * TAU) * 1.6, Math.sin(t * TAU) * 1.6] });
  // easter egg: bent over and straining, a startled hop, then fanning the air behind
  const toot = [
    STAND({ hy: 35, lean: 34, fl: [34, 40], bl: [-24, 30], fa: [70, 50], ba: [40, 60], face: 'hurt' }),
    STAND({ hy: 31, lean: -14, fl: [24, 46], bl: [-28, 36], fa: [155, 30], ba: [-150, 30], headDy: -1 }),
    STAND({ lean: 4, fa: [130, 120], ba: [-70, 50], face: 'blink' }),
    STAND({ lean: 4, fa: [130, 120], ba: [-35, 80], face: 'blink' }),
  ];
  add('toot', 4, (t) => toot[Math.round(t * 3)], { once: true, ticks: 8, wind: [0.8, -0.2] });

  // The whip: for each stance and direction, a wind-up (`_0`: the arm drawn back behind the
  // head, the body coiling after it) and the stroke (`_1`: the whole body thrown behind it, an
  // overshoot, then settling).
  const stances: Record<string, Partial<HunterPose>> = {
    stand: { hy: 33, fl: [24, 12], bl: [-22, 10] },
    crouch: { hy: 37.4, fl: [76, 84], bl: [6, 94] },
    air: { hy: 30, fl: [48, 78], bl: [-10, 56] },
  };
  for (const st of Object.keys(stances)) {
    ATTACK_DIRS.forEach((a, dir) => {
      const low = st === 'crouch', S = stances[st], armed = true;
      const leanS = low ? 22 : dir === 2 ? -6 : dir === 4 || dir === 3 ? 18 : 13;
      const rest = STAND({ ...S, lean: low ? 16 : 2, armed });
      const coil = STAND({ ...S, lean: low ? 6 : -15, nod: low ? 0 : 10, fa: [-138, 58], ba: [36, 30], armed, face: 'fierce' });
      if (st === 'stand') coil.fl = [16, 8], coil.bl = [-14, 22]; // the weight goes onto the back foot
      const hit = STAND({ ...S, lean: leanS, nod: dir === 2 ? -16 : dir === 1 ? -10 : -4, fa: [a, 0], ba: [-46, 28], armed, face: 'fierce' });
      if (st === 'stand') hit.fl = [34, 26], hit.bl = [-30, 8]; // and drives off it into a lunge
      const wind = keyed([[0, between(rest, coil, 0.45)], [1, coil]]);
      add(`atk_${st}_${dir}_0`, 3, wind, { once: true, ticks: 2, wind: [0.4, 0], before: rest });
      const stroke = keyed([
        [0, { ...hit, lean: leanS + 6, fa: [a + 7, 0], ba: [-62, 30] }],
        [0.4, hit],
        [1, { ...hit, lean: leanS - 4, fa: [a - 3, 6], ba: [-34, 24], ...(st === 'stand' ? { fl: [28, 18] as [number, number], bl: [-25, 9] as [number, number] } : {}) }],
      ]);
      add(`atk_${st}_${dir}_1`, 5, stroke, { once: true, ticks: 2, wind: (t) => [-2.6 + t * 2, 0.1], before: coil, beforeWind: [0.4, 0] });
    });
  }
  return b;
}

export const buildAnzelSheet = () => hunterSheet(ANZEL);
export const buildVesnaSheet = () => hunterSheet(VESNA);
