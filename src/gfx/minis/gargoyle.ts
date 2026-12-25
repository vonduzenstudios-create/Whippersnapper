// The Rookery Gargoyle: a living rain-spout come down off the cathedral roof. Slate-blue hide,
// bat wings, ram horns, a grimacing spout of a mouth, a long tail with a spade blade. When it
// drops on you it sets hard into pale granite; hit enough, cracks open all over it with ember
// light inside.
// Extra pose channels: `wing` (0 folded .. 1 spread), `tail` (the tail's sweep, degrees),
// `stone` (0 living .. 1 granite). Every animation is baked three times, once per crack level:
// `idle`, `idle_1`, `idle_2`...
import { SheetBuilder } from '../pixel';
import { FormCanvas, Ramp, made, ramp, strand } from '../form';
import { Rig, Build, Cell, Pose, STAND, V, keyed, bake, wave, pose } from '../puppet';
import { BONE, INK, RIM, rng, toward } from './common';

export const GARGOYLE_CELL: Cell = { w: 184, h: 132, ax: 84, ay: 126 };
const BUILD: Build = { k: 1.55, torso: 11, hipR: 4.4, chestR: 7.4, neck: 1.6, headR: 3.8, arm: [7.4, 7, 3, 2.4], leg: [7, 7, 3.6, 2.4], foot: 4.6, shoulder: 2, hipW: 1.4 };

const HIDE = made('hide', '#080c14', '#142030', '#22364a', '#36546a', '#527a8c', '#7ea6b0', '#bcdcd8');
const BELLY = ramp('#141820', '#2c343e', '#4c565c', '#74807e', '#a4aca0');
const WINGM = ramp('#0c0a16', '#1c182c', '#302a46', '#483e60', '#62547a');
const STONE = made('stone', '#2a2620', '#4c463c', '#726a5c', '#9a9280', '#c2baa4', '#e2dccc');
const TONGUE = ramp('#3a1018', '#782430', '#b04850');
const EYE = ramp('#7a3008', '#e08018', '#ffe070');
const EMBER = ramp('#5a1004', '#c04010', '#ff9030', '#ffe0a0');
const MOSS = ramp('#10180a', '#24341a', '#3c5228');

const BASE: Pose = pose(STAND, {
  lean: 22, head: -14, an1: 50, an2: 70, af1: 60, af2: 80, ln1: 44, ln2: 130, lf1: 56, lf2: 136, oy: 3,
  wing: 0, tail: 0, stone: 0,
});

/** Living hide, or granite (`stone` past one half). */
const mat = (P: Pose, live: Ramp) => (P.stone > 0.5 ? STONE : live);

function wingDraw(R: Rig, P: Pose, side: 'N' | 'F') {
  const J = R.J, k = R.k, f = R.f;
  const root = side === 'N' ? R.body(-2.2, -BUILD.torso + 1.6) : R.body(-1.2, -BUILD.torso + 1.2);
  const spread = P.wing;
  // folded, the wing's elbow juts up over the shoulder and the fingers hang down its back like a cloak
  const up = -118 + P.lean * 0.3 - spread * 22 + (side === 'F' ? 16 : 0);
  const elbow = toward(root, up, (10 - spread * 1) * k);
  const wrist = toward(elbow, up + 40 - spread * 60, (4 + spread * 5) * k);
  // finger spokes fanning back from the wrist, the membrane hung between them
  const tips: V[] = [];
  for (let i = 0; i < 4; i++) tips.push(toward(wrist, (-222 - i * 13) * (1 - spread) + (-112 - i * 31) * spread + P.lean * 0.5 - P.sway * 8, (13 + spread * 5 - i * 1.6) * k));
  const m = mat(P, WINGM), bone = mat(P, HIDE);
  f.bias += 0.12; // a little lighter than the hide behind it, so the folded wing reads
  // the membrane: hung in scallops between the fingers, veined, darkest up by the arm
  const panel = (a: V, b: V, i: number) => {
    const mid: V = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], in1 = R.beside(mid, wrist, 0.16);
    f.poly([wrist, a, in1, b], m, (x, y) => 0.24 + Math.min(0.5, Math.hypot(x - wrist[0], y - wrist[1]) / (20 * k)) + ((i + Math.floor((x + y) / 3)) % 2) * 0.04);
    R.groove(R.beside(wrist, mid, 0.2), R.beside(wrist, mid, 0.7), 0.12);
    R.groove(R.beside(wrist, a, 0.5), R.beside(wrist, mid, 0.72), 0.1);
  };
  f.next();
  f.poly([root, elbow, wrist, tips[3], R.body(-4, -2)], m, (x, y) => 0.26 + Math.min(0.3, Math.hypot(x - elbow[0], y - elbow[1]) / (40 * k)));
  for (let i = 0; i < tips.length - 1; i++) panel(tips[i], tips[i + 1], i);
  f.next();
  R.muscle(root, elbow, 1.8, 1.9, 1.1, bone, 0.3);
  R.limb(elbow, wrist, 1.2, 0.95, bone);
  for (const t of tips) {
    const knuck = R.beside(wrist, t, 0.42);
    R.limb(wrist, knuck, 0.75, 0.6, bone);
    R.limb(knuck, t, 0.6, 0.2, bone);
    R.dot(knuck, bone, 0.95);
    R.stroke(t, R.beside(wrist, t, 1.12), BONE, 0.7);
  }
  R.ball(elbow, 1.2, 1.1, bone);
  f.bias -= 0.12;
  f.tube([wrist, toward(wrist, up - 30, 1.8 * k), toward(toward(wrist, up - 30, 1.8 * k), up + 20, 1.6 * k)], 0.6 * k, 0.2 * k, P.stone > 0.5 ? STONE : BONE); // the thumb claw
  void J;
}

export function gargoyle(P: Pose, cracks: number, cell: Cell = GARGOYLE_CELL): FormCanvas {
  const f = new FormCanvas(cell.w, cell.h);
  const R = new Rig(f, P, BUILD, cell), J = R.J, k = BUILD.k;
  const hide = mat(P, HIDE), belly = mat(P, BELLY), claw = P.stone > 0.5 ? STONE : BONE;
  const F = (x: number, y: number) => R.face(x * 1.1, y * 1.1), K = (x: number, y: number) => R.body(x, y);
  /** Three hooked talons off the end of a hand or foot. */
  const talons = (p: V, deg: number, len: number) => {
    f.next();
    for (let i = 0; i < 3; i++) {
      const a = deg - 28 + i * 28, m = R.at(p, a, len);
      R.limb(p, m, 1, 0.75, hide);
      f.tube([m, R.at(m, a + 14, 1), R.at(R.at(m, a + 14, 1), a + 56, 1.3)], 0.6 * k, 0.15 * k, claw);
    }
  };
  const limbs = (side: 'N' | 'F', which: 'leg' | 'arm') => {
    if (which === 'leg') {
      R.leg(side, hide, hide);
      const ft = side === 'N' ? J.footN : J.footF, up = P.air > 2;
      talons(R.at(ft, up ? 40 : 8, BUILD.foot - 1.6), up ? 60 : 6, 2);
      R.stroke(R.at(ft, 170, 1.6), R.at(ft, 150, 3.2), claw, 0.85, 1.4); // the spur at its heel
    } else {
      R.arm(side, hide, hide);
      const [el, h, a] = side === 'N' ? [J.elN, J.handN, P.an2] : [J.elF, J.handF, P.af2];
      R.limb(el, R.at(el, a + P.lean + 160, 3), 1.2, 0.2, claw); // elbow spike
      talons(R.at(h, a + P.lean, 0.8), a + P.lean, 1.8);
    }
  };
  R.dim(-0.22, () => wingDraw(R, P, 'F'));
  // the tail: a long whip ridged with spines, ending in a barbed spade
  // `tail` swings the whole tail up and over; at rest it trails low in a lazy S
  const pts: V[] = [K(-3.6, -0.6)];
  let ta = 160 + P.tail - P.sway * 10;
  for (let i = 0; i < 12; i++) {
    pts.push(toward(pts[i], ta, 1.5 * k));
    ta += (i < 6 ? -4 : 9.4) + P.tail * 0.053;
  }
  f.next();
  f.tube(pts, 1.9 * k, 0.55 * k, hide);
  for (let i = 1; i < 11; i += 2) R.stroke(R.beside(pts[i], pts[i + 1], 0, 1 - i * 0.05), R.beside(pts[i], pts[i + 1], -0.3, 2.4 - i * 0.1), claw, 0.7);
  const tp = pts[12];
  f.plate([toward(tp, ta - 120, 2.6 * k), toward(tp, ta, 5 * k), toward(tp, ta + 120, 2.6 * k), toward(tp, ta + 180, 0.4 * k)], claw, 1);
  R.dim(-0.22, () => {
    limbs('F', 'leg');
    limbs('F', 'arm');
  });
  // body: a barrel of a chest, slabbed belly plates, a ridge of spines
  R.torso(hide);
  f.next();
  f.tube([K(2.4, -11.6), K(3, -7.6), K(2, -3), K(0.6, 0)], 3.4 * k, 2.2 * k, belly);
  for (let i = 0; i < 6; i++) {
    R.groove(K(-0.6 - i * 0.2, -10 + i * 1.9), K(6.4 - i * 0.6, -10.6 + i * 1.9), -0.26);
    R.groove(K(-0.6 - i * 0.2, -9.4 + i * 1.9), K(6.2 - i * 0.6, -10 + i * 1.9), 0.14);
  }
  f.shade(K(-3, -8), K(-2.6, -2), 1.8 * k, -0.16);
  for (let i = 0; i < 5; i++) {
    const q = K(-4.6 - Math.sin(i * 0.8) * 1.4, -1.4 - i * 2.3);
    f.next();
    R.limb(q, R.at(q, 200 + P.lean, 2 + (i === 3 ? 0.8 : 0)), 0.9, 0.15, hide);
  }
  limbs('N', 'leg');
  // the head: ram's horns, a brow like a gutter, bat ears, a spout of a mouth
  R.dim(-0.2, () => {
    f.next();
    f.tube(strand(F(-0.6, -2.6), -118 + P.lean + P.head, 6, 1.4 * k, -80, 0), 1.2 * k, 0.2 * k, claw);
  });
  f.next();
  f.poly([F(-1.4, -1.6), F(-5.4 - P.sway, -4), F(-4.4 - P.sway, -0.6), F(-1.6, 0.8)], hide, 0.62); // near ear
  f.poly([F(-1.8, -1), F(-4.4 - P.sway, -2.8), F(-3.6 - P.sway, -0.8), F(-1.8, 0.2)], belly, 0.3);
  f.next();
  R.ball(F(-0.2, -0.2), 3.9, 3.5, hide, P.lean + P.head);
  f.tube([F(0.4, 0), F(3, 0.2), F(4.8, 0.2)], 2.6 * k, 1.7 * k, hide);
  const jaw = Math.max(0.25, P.mouth);
  f.next();
  f.poly([F(0.8, 1), F(5.6, 0.8), F(5 - jaw * 0.6, 2 + jaw * 2.2), F(1, 2.4 + jaw * 0.6)], INK, 0);
  f.stroke(...F(1.6, 2 + jaw * 0.6), ...F(4, 1.8 + jaw * 1.4), TONGUE, 0.5, 2);
  f.next();
  f.tube([F(0.2, 2.6), F(2.4, 3 + jaw * 1), F(4.8 - jaw * 0.6, 2.2 + jaw * 2.3)], 1.25 * k, 0.85 * k, hide); // jaw
  for (let i = 0; i < 4; i++) R.stroke(F(2 + i * 0.9, 2.2 + jaw * (0.7 + i * 0.4)), F(2 + i * 0.9, 1.3 + jaw * (0.6 + i * 0.4) - (i === 3 ? 0.9 : 0)), claw, 0.9);
  f.next();
  f.tube([F(1, 1), F(3.4, 1), F(5.8, 0.6)], 0.8 * k, 0.8 * k, hide); // the lip, curled off its fangs
  for (let i = 0; i < 4; i++) R.stroke(F(1.8 + i * 1.1, 1.5), F(1.9 + i * 1.1, i === 3 ? 3.4 : 2.3), claw, 1);
  R.ball(F(5.2, -0.6), 1.3, 1, hide, P.lean + P.head); // a flat snub nose
  R.dot(F(5.6, -0.4), INK, 0);
  R.dot(F(4.8, -0.4), INK, 0);
  R.groove(F(2.8, -0.6), F(4.4, 0.2), -0.2);
  f.next();
  f.poly([F(1, -1.8), F(3.6, -0.9), F(3, 0), F(1.4, -0.4)], INK, 0);
  if (P.stone < 0.5) {
    R.dot(F(2, -0.9), EYE, 0.95);
    R.dot(F(2.8, -0.7), EYE, 0.7);
  }
  f.tube([F(-0.6, -2.4), F(1.6, -2.1), F(4, -1.1)], 1 * k, 0.6 * k, hide); // the brow
  f.next();
  const hn = strand(F(-1.2, -2.6), -138 + P.lean + P.head, 8, 1.5 * k, -210, 0);
  f.tube(hn, 1.6 * k, 0.25 * k, claw);
  for (let i = 1; i < 6; i++) R.groove(R.beside(hn[i], hn[i + 1], 0, -1.4), R.beside(hn[i], hn[i + 1], 0, 1.4), -0.24);
  // near arm and wing
  limbs('N', 'arm');
  f.next();
  R.ball(J.shN, 3.4, 3, hide, P.lean);
  R.groove(R.at(J.shN, -140 + P.lean, 2.4), R.at(J.shN, 60 + P.lean, 2.4), -0.14);
  for (const a of [-150, -115, -80]) R.limb(R.at(J.shN, a + P.lean, 2.6), R.at(J.shN, a + P.lean, 4.4), 0.7, 0.15, hide);
  wingDraw(R, P, 'N');
  // moss in the hollows (only while it is living stone)
  const rnd = rng(31);
  if (P.stone < 0.5)
    for (let i = 0; i < 4; i++) {
      const p = R.body(-3 + rnd() * 4, -2 - rnd() * 8);
      if (f.filled(...p)) R.ball(p, 1 + rnd(), 0.6 + rnd() * 0.5, MOSS, 0, 0.4);
    }
  // cracks with ember light in them, more of them the more it has been hurt
  if (cracks > 0) {
    const crk = rng(77);
    const n = cracks === 1 ? 3 : 7;
    for (let c = 0; c < n; c++) {
      let p = R.body(-3 + crk() * 7, -1 - crk() * 11), a = crk() * 360;
      for (let s = 0; s < 6 + cracks * 2; s++) {
        a += (crk() - 0.5) * 70;
        const q = toward(p, a, 1.6);
        if (f.filled(...q)) {
          f.dot(...q, INK, 0);
          if (s % 2 === 0) f.dot(q[0] + 1, q[1], EMBER, 0.55 + cracks * 0.15);
        }
        p = q;
      }
    }
  }
  return f;
}

// ---------------------------------------------------------------- animations

const idle = (t: number): Pose => pose(BASE, { breath: 0.5 + wave(t) * 0.5, oy: 3 + wave(t) * 0.6, head: -14 + wave(t, 0.3) * 3, tail: wave(t, 0.2) * 12, wing: 0.05 + wave(t, 0.1) * 0.05 });
/** Knuckling along, hunched, wings half open for balance. */
const walk = (t: number): Pose => {
  const s = wave(t), c = wave(t, 0.25);
  return pose(BASE, { ln1: 44 + s * 24, ln2: 130 + Math.max(0, c) * 20, lf1: 44 - s * 24, lf2: 130 + Math.max(0, -c) * 20, lean: 30, an1: 20 - s * 30, an2: 50, af1: 20 + s * 30, af2: 50, oy: 3 - Math.abs(c) * 1.6, wing: 0.2, tail: s * 14, head: -20 });
};
const crouch = (t: number): Pose => pose(BASE, { lean: 36, head: -30, oy: 9 + wave(t) * 0.6, ln1: 18, ln2: 158, lf1: 24, lf2: 160, an1: 40, an2: 80, wing: 0.4, tail: 20, mouth: 0.5 });
/** Wings flung up, rising. */
const leap = (t: number): Pose => pose(BASE, { air: 6, lean: 10, head: -10, ln1: 120, ln2: 110, lf1: 110, lf2: 100, an1: -40, an2: -30, af1: -30, af2: -20, wing: 0.8 + wave(t) * 0.2, tail: -40, mouth: 1 });
/** Set into granite, wings wrapped, dropping like a stone. */
const dive = (t: number): Pose => pose(BASE, { air: 6, stone: 1, lean: 40, head: 10, ln1: 30, ln2: 150, lf1: 40, lf2: 154, an1: 100, an2: 140, af1: 100, af2: 140, wing: 0, tail: -20 - wave(t) * 4 });
/** Landed and still stone, sunk into a crouch. */
const stuck = (t: number): Pose => pose(BASE, { stone: 1, lean: 40, head: 16, oy: 9, ln1: 16, ln2: 160, lf1: 22, lf2: 162, an1: 70, an2: 100, af1: 70, af2: 100, wing: 0.1, tail: 10 + wave(t) * 0.5 });
/** Shaking the stone off. */
const wake = keyed(pose(BASE, { stone: 1 }), [
  [0, { lean: 40, head: 16, oy: 9, ln1: 16, ln2: 160, lf1: 22, lf2: 162, an1: 70, an2: 100, af1: 70, af2: 100, wing: 0.1 }],
  [0.45, { lean: 30, head: -30, oy: 6, ln1: 26, lf1: 30, wing: 0.9, mouth: 1, stone: 1 }],
  [0.55, { lean: 30, head: -30, oy: 6, ln1: 26, lf1: 30, wing: 0.9, mouth: 1, stone: 0 }],
  [1, { stone: 0 }],
]);
/** The tail whipped up over its shoulder and stabbed forward. */
const stab = keyed(BASE, [
  [0, {}],
  [0.35, { tail: 70, lean: 26, head: -24, wing: 0.3 }],
  [0.55, { tail: 170, lean: 44, head: -30, ox: 3, mouth: 1, wing: 0.5 }],
  [0.75, { tail: 176, lean: 44, head: -30, ox: 3, mouth: 1, wing: 0.5 }],
  [1, {}],
]);

const ANIMS: [string, number, (t: number) => Pose, boolean][] = [
  ['idle', 6, idle, true], ['walk', 8, walk, true], ['crouch', 2, crouch, true], ['leap', 2, leap, true],
  ['dive', 2, dive, true], ['stuck', 2, stuck, true], ['wake', 6, wake, false], ['stab', 8, stab, false],
];

export function buildGargoyleSheet(): SheetBuilder {
  const C = GARGOYLE_CELL, b = new SheetBuilder(C.w, C.h, C.ax, C.ay);
  for (let cr = 0; cr < 3; cr++)
    for (const [name, n, fn, loop] of ANIMS) {
      const draw = (P: Pose) => gargoyle(P, cr).resolve({ rim: RIM, contour: 0.12 });
      bake(b, cr ? `${name}_${cr}` : name, n, fn, draw, loop);
    }
  return b;
}

/** 20x20: `chip` (a stone flake, 2 frames), `rubble` (a lump knocked loose by its landing). */
export function buildGargoyleProps(): SheetBuilder {
  const b = new SheetBuilder(20, 20, 10, 10);
  b.add('chip', ...[0, 1].map((i) => {
    const f = new FormCanvas(20, 20);
    f.poly(i ? [[5, 8], [14, 5], [15, 12], [8, 15]] : [[6, 6], [13, 7], [12, 14], [5, 12]], STONE, (x, y) => 0.4 + (x - y) * 0.03);
    return f.resolve({ rim: RIM });
  }));
  const f = new FormCanvas(20, 20);
  f.ball(10, 11, 6, 5, STONE, 0.3, 0.8);
  f.groove(6, 10, 13, 13, -0.3);
  b.add('rubble', f.resolve({ rim: RIM }));
  return b;
}
