// The Powder Baron: a stout old gunner in a brass-buttoned greatcoat and a tricorn, a peg for
// one leg, a bandolier of bombs across his belly and a hand mortar on his shoulder.
// Puppet channels: `a` = the mortar's pitch (degrees), `b` = how brightly its touch-hole glows.
import { SheetBuilder, PixelCanvas, hex } from './pixel';
import { FormCanvas, made, ramp, strand } from './form';
import { Rig, Build, Cell, Pose, STAND, V, DEG, keyed, bake, wave, pose, bust } from './puppet';

export const BARON_CELL: Cell = { w: 160, h: 128, ax: 78, ay: 118 };
const BUILD: Build = { k: 1.5, torso: 10.5, hipR: 5.6, chestR: 6.6, neck: 2.8, headR: 4.4, arm: [7.6, 7.6, 2.7, 1.9], leg: [8, 8.5, 3.2, 2.5], foot: 4.2, shoulder: 1.8, hipW: 1.5 };

const COAT = made('cloth', '#050a14', '#0c182a', '#142c46', '#1f4464', '#34648a', '#5c92b0');
const BRASS = made('metal', '#241206', '#4c2a0c', '#7c4e16', '#aa7a28', '#d4a848', '#f6dc90');
const SKIN = ramp('#3a1818', '#6e3028', '#a05040', '#c87c5c', '#e4a888');
const BEARD = ramp('#34323c', '#66626c', '#9c98a0', '#ccc8cc', '#f0eeee');
const IRON = made('metal', '#08080c', '#18181e', '#2c2c36', '#484856', '#70707e');
const WOOD = made('wood', '#1a0e08', '#3a2212', '#5e3c20', '#825a34');
const RED = ramp('#2c0810', '#5c1018', '#962028', '#c84838');
const LEATHER = made('hide', '#120806', '#2a140c', '#4a2816', '#704224', '#9a6638');
const BREECH = made('cloth', '#1a1610', '#38301e', '#5e5234', '#8a7a50', '#b4a676');
const VEST = made('cloth', '#1e0c08', '#461c10', '#743418', '#a25626', '#cc8440');
const HAT = made('cloth', '#04060c', '#0a101c', '#141e30', '#223248', '#364c66');
const GLOVE = made('hide', '#241a10', '#4c3a22', '#7a6038', '#a88a56', '#d0b680');
const MOUTH = ramp('#040204', '#1a0608', '#4a1014');
const SPARK = ramp('#f06010', '#ffc040', '#fff8c0');
const RIM = hex('#e0a060');

const BASE: Pose = pose(STAND, { an1: 66, an2: -34, af1: 96, af2: 58, a: -20, ln1: 98, lf1: 80, lf2: 90 });

export function baron(P: Pose, cell: Cell = BARON_CELL, k = BUILD.k): { f: FormCanvas; head: V } {
  const f = new FormCanvas(cell.w, cell.h);
  const R = new Rig(f, P, { ...BUILD, k }, cell), J = R.J;
  const F = (x: number, y: number) => R.face(x, y), K = (x: number, y: number) => R.body(x, y);
  /** A greatcoat sleeve with a deep turned-back cuff, red inside, three buttons on it. */
  const arm = (side: 'N' | 'F') => {
    R.arm(side, COAT, GLOVE);
    const [el, h] = side === 'N' ? [J.elN, J.handN] : [J.elF, J.handF];
    f.next();
    R.limb(R.beside(el, h, 0.56), R.beside(el, h, 0.82), 2.2, 2.5, RED, 0.9);
    R.stroke(R.beside(el, h, 0.52, -2.1), R.beside(el, h, 0.52, 2.1), BRASS, 0.85);
    for (const s of [-1.2, 0.4]) R.dot(R.beside(el, h, 0.72, s), BRASS, 1);
  };
  // the far leg is a turned wooden peg below the knee
  R.dim(-0.16, () => {
    const foot: V = [J.footF[0], J.footF[1] + BUILD.foot * 0.5 * k];
    f.next();
    R.muscle(J.hipF, J.kneeF, 3.2, 3.2, 2.4, BREECH);
    f.next();
    R.limb(J.kneeF, R.beside(J.kneeF, foot, 0.3), 2.1, 1.6, LEATHER);
    R.limb(R.beside(J.kneeF, foot, 0.3), foot, 1.4, 0.8, WOOD);
    for (const t of [0.42, 0.6]) R.limb(R.beside(J.kneeF, foot, t, -1), R.beside(J.kneeF, foot, t, 1), 0.7, 0.7, WOOD);
    R.limb(R.beside(J.kneeF, foot, 0.94, -0.6), R.beside(J.kneeF, foot, 0.94, 0.6), 0.6, 0.6, BRASS);
    R.stroke(R.beside(J.kneeF, foot, 0.08, -2), R.beside(J.kneeF, foot, 0.08, 2), BRASS, 0.8);
    arm('F');
  });
  // coat skirts, red-lined, buttoned back
  R.robe(COAT, 10.4, 7.8, 5.4, 5, { trim: BRASS, trimAt: 0.94, lining: RED, x: -1.4 });
  R.leg('N', BREECH, LEATHER);
  f.next();
  R.limb(R.beside(J.kneeN, J.footN, 0.06, -2.4), R.beside(J.kneeN, J.footN, 0.06, 2.6), 1.3, 1.3, LEATHER); // the boot's turned top
  R.stroke(R.beside(J.kneeN, J.footN, 0.18, -2.4), R.beside(J.kneeN, J.footN, 0.18, 2.6), LEATHER, 0.95);
  R.ball(R.at(J.footN, 0, 2.4), 0.9, 0.7, BRASS); // a buckle
  // trunk and a proud belly in a waistcoat, straining at its buttons
  R.torso(COAT, SKIN);
  const br = P.breath * 0.4;
  f.next();
  R.ball(K(2.6, -4), 6 + br, 5.8, VEST, P.lean);
  R.limb(K(2.4, -11), K(3, -5), 3.2, 4.6, VEST);
  for (let i = 0; i < 5; i++) {
    const y = -10.4 + i * 2.3, x = 4.4 + Math.sin((i / 4) * 2.4) * 2 + br * 0.5;
    R.dot(K(x, y), BRASS, 1);
    if (i > 1) R.groove(K(x - 2.6, y + 0.5), K(x - 0.4, y), -0.2);
  }
  // the coat hanging open over it: a broad lapel edged in brass, turned back in red
  f.next();
  f.cloth([[K(-4.4, -12), K(-6.4, -6), K(-5.4, 1)], [K(-1, -12.6), K(-2.6, -6), K(-2.4, 1.2)], [K(2.6, -12.2), K(0.6 - br, -6), K(1 - br, 1)]], COAT, { folds: 2 });
  f.poly([K(1.4, -12.4), K(4, -11.8), K(2.2, -7), K(0.4, -4.4)], RED, 0.6);
  R.stroke(K(4, -11.6), K(0.8, -4.2), BRASS, 0.9);
  R.stroke(K(0.8, -4.2), K(1.2, 1), BRASS, 0.7);
  // the bandolier: a strap of powder charges and three bombs hung on it
  f.next();
  R.limb(K(-4.8, -10.6), K(7, -1.4), 1.15, 1.15, LEATHER);
  R.groove(K(-4.8, -11), K(7, -1.8), 0.16);
  f.next();
  R.limb(K(-5.8, -0.6), K(7.6, -1), 1.2, 1.2, LEATHER);
  R.ball(K(5.6, -1), 1.5, 1.3, BRASS);
  R.dot(K(5.6, -1), LEATHER, 0.1);
  for (let i = 0; i < 3; i++) {
    const c = K(-1.6 + i * 3.2, -6.8 + i * 2.5);
    f.next();
    R.ball(c, 1.75, 1.75, IRON);
    R.limb([c[0], c[1] - 1.6 * k], [c[0], c[1] - 2.2 * k], 0.7, 0.7, BRASS);
    R.dot([c[0] + 0.6 * k, c[1] - 3 * k], SPARK, 0.35 + (i === 1 ? 0.4 : 0));
    R.dot([c[0] + 0.6 * k, c[1] - 0.8 * k], IRON, 1);
  }
  // head: a red weathered face, a patch, side whiskers into a great white beard
  R.visage(SKIN, { eye: SPARK, dark: IRON, brow: BEARD, nose: 0.26, jaw: 0.9, angry: 0.4 + P.mouth * 0.5 });
  R.ball(F(4.5, 0.9), 1.15, 1, SKIN, 0); // a drinker's nose
  R.ball(F(4, -0.4), 0.9, 0.9, IRON); // the patch on the far eye, its strap over the brow
  R.stroke(F(-1.4, -3), F(4, -0.8), IRON, 0.3);
  f.next();
  const jaw = P.mouth * 0.8;
  for (let i = 0; i < 8; i++) {
    const u = i / 7, root = F(-1.4 + u * 4.6, 1 + Math.sin(u * 3.1) * 1.7 + jaw);
    f.tube(strand(root, 104 - u * 34 + P.lean + P.head + P.sway * 14, 4, (1.5 + Math.sin(u * 3.1) * 0.6) * k, 10 - u * 26, 9, P.sway * 0.2 + u * 0.4), 1.3 * k, 0.35 * k, BEARD);
  }
  for (let i = 0; i < 5; i++) R.stroke(F(-0.6 + i * 1.1, 3.4 + jaw), F(0 + i * 1.1 - P.sway, 6.8 + jaw), BEARD, i % 2 ? 0.95 : 0.35);
  if (P.mouth > 0.4) R.ball(F(2.8, 2.6 + jaw * 0.6), 1.1, 0.7 + P.mouth * 0.3, MOUTH);
  f.next();
  f.tube([F(3.6, 1.6), F(1.8, 2), F(0.2, 1.4), F(-0.8, 0.4)], 0.95 * k, 0.35 * k, BEARD); // the moustache, waxed up
  f.tube([F(3.8, 1.6), F(5.4, 1.8), F(6.2, 0.8)], 0.8 * k, 0.3 * k, BEARD);
  // the tricorn: a rolled brim edged in brass, a cockade, a plume
  f.next();
  f.tube(strand(F(-2.6, -5), -150 + P.lean + P.head - P.sway * 20, 6, 1.7 * k, -70, 12, P.sway * 0.2), 1.3 * k, 0.4 * k, RED);
  f.next();
  R.ball(F(-0.2, -3.6), 4.2, 2.8, HAT, P.lean + P.head);
  f.next();
  f.tube([F(-7.6, -4.6 + P.sway * 0.5), F(-4.4, -2.8), F(0.4, -2.4), F(4.6, -3), F(7.8, -5)], 1.25 * k, 0.9 * k, HAT);
  f.next();
  f.tube([F(-7, -5.2), F(-3, -4.4), F(1, -3.9), F(4.6, -4.4), F(7.4, -5.8)], 0.45 * k, 0.45 * k, BRASS);
  R.ball(F(-2, -4), 1.3, 1.3, RED);
  R.dot(F(-2, -4), BRASS, 1);
  // the hand mortar, bedded on his near shoulder: a fat iron barrel hooped in brass
  f.next();
  const seat = R.at(J.shN, 100, 1.4), M = (d: number, s = 0): V => R.at(R.at(seat, P.a, d), P.a + 90, s);
  f.shade(M(-3), M(15), 5.6 * k, -0.16);
  R.limb(M(-5), M(-2), 1.5, 3, WOOD); // the stock behind his shoulder
  R.limb(M(-2.6), M(5), 3.1, 2.8, IRON);
  R.limb(M(5), M(15), 2.8, 3.7, IRON);
  f.next();
  for (const [d, w] of [[-1.4, 3.3], [5, 3.1], [14.6, 4]] as V[]) R.limb(M(d, -w), M(d, w), 0.75, 0.75, BRASS);
  f.next();
  const muz = M(15.4);
  f.ball(muz[0], muz[1], 1.5 * k, 3.3 * k, IRON, P.a * DEG, 0.3);
  f.next();
  f.ball(muz[0], muz[1], 1 * k, 2.5 * k, MOUTH, P.a * DEG, 0.2);
  R.dot(M(-0.6, -3.2), SPARK, 0.2 + P.b * 0.8);
  if (P.b > 0.4) for (let i = 0; i < 3; i++) R.stroke(M(-0.6, -3.6), R.at(M(-0.6, -3.6), P.a - 60 - i * 34, 1.6 + (i % 2)), SPARK, 0.5 + P.b * 0.4);
  arm('N');
  f.next();
  R.ball(R.at(J.shN, 130, 0.8), 2.9, 1.9, COAT, P.lean + 20);
  for (let i = 0; i < 6; i++) R.stroke(R.at(J.shN, 160 - i * 22, 2.4), R.at(R.at(J.shN, 160 - i * 22, 2.4), 92, 1.8), BRASS, i % 2 ? 0.95 : 0.6); // the epaulette's fringe
  return { f, head: J.head };
}

const draw = (P: Pose) => baron(P).f.resolve({ rim: RIM, contour: 0.12 });

const idle = (t: number): Pose => pose(BASE, { breath: 0.5 + wave(t) * 0.5, oy: wave(t) * 0.5, head: wave(t, 0.2) * 3, a: -24 + wave(t, 0.1) * 2, af2: 70 + wave(t, 0.3) * 4 });
/** A hobble: the peg swings stiff, the good leg does the work. */
const walk = (t: number): Pose => {
  const s = wave(t), c = wave(t, 0.25);
  return pose(BASE, { ln1: 94 + s * 22, ln2: 100 + s * 14 + Math.max(0, c) * 20, lf1: 90 - s * 16, lf2: 90 - s * 16, lean: 4 + c * 3, oy: Math.abs(s) * -1.6, head: -c * 4, a: -22 + c * 4, af1: 96 - s * 10 });
};
const toss = keyed(BASE, [
  [0, {}],
  [0.4, { af1: 210, af2: 250, lean: -10, head: -8, mouth: 1 }],
  [0.62, { af1: -40, af2: -30, lean: 12, head: 4, mouth: 1, ox: 2 }],
  [1, { af1: 20, af2: 10, lean: 6 }],
]);
const kick = keyed(BASE, [
  [0, {}],
  [0.4, { ln1: 130, ln2: 150, lean: -8, lf1: 86, lf2: 90, mouth: 1 }],
  [0.65, { ln1: 12, ln2: 6, lean: -16, lf1: 88, lf2: 90, mouth: 1, ox: 2 }],
  [1, {}],
]);
const fire = keyed(BASE, [
  [0, {}],
  [0.5, { a: -4, an1: 60, an2: -24, lean: 8, ln1: 110, lf1: 72, head: 6, b: 1, mouth: 1 }],
  [0.62, { a: -4, an1: 60, an2: -24, lean: 10, ln1: 112, lf1: 70, head: 6, b: 1, mouth: 1 }],
  [0.74, { a: -40, an1: 34, an2: -76, lean: -16, ln1: 96, lf1: 96, head: -10, ox: -6, b: 0, mouth: 1 }],
  [1, {}],
]);
/** Sat down hard, soot-black, the mortar in his lap. */
const stun = (t: number): Pose => pose(BASE, { ln1: 8, ln2: 2, lf1: -6, lf2: 0, lean: -10 + wave(t) * 3, head: 14 + wave(t * 2) * 8, a: 60, an1: 60, an2: 30, af1: 110, af2: 60, mouth: 1 });
const shift = (t: number): Pose => pose(BASE, { af1: -100, af2: -80 + wave(t) * 8, lean: -8 + wave(t * 2) * 3, head: -14, mouth: 1, a: -50, b: 1, oy: Math.abs(wave(t * 2)) * -2 });

export function buildBaronSheet(): SheetBuilder {
  const C = BARON_CELL, b = new SheetBuilder(C.w, C.h, C.ax, C.ay);
  bake(b, 'idle', 8, idle, draw);
  bake(b, 'walk', 8, walk, draw);
  bake(b, 'toss', 8, toss, draw, false);
  bake(b, 'kick', 8, kick, draw, false);
  bake(b, 'fire', 10, fire, draw, false);
  bake(b, 'stun', 6, stun, draw);
  bake(b, 'shift', 6, shift, draw);
  return b;
}

export function baronPortrait(angry: boolean): PixelCanvas {
  return bust((cell) => baron(pose(BASE, { mouth: angry ? 1 : 0, head: angry ? -6 : 2, a: 158, an1: 100, an2: 100, af1: 100, af2: 100 }), cell, 3.4), RIM);
}

/** 48x48, centered: `bomb` (2, the fuse spitting), `keg` (4, rolling), `ball`, `stack` (the powder store), `powder` (a spilled line). */
export function buildBaronProps(): SheetBuilder {
  const b = new SheetBuilder(48, 48, 24, 24);
  b.add('bomb', ...[0, 1].map((i) => {
    const f = new FormCanvas(48, 48);
    f.ball(24, 26, 8, 8, IRON);
    f.limb(24, 18, 24, 15, 2, 2, BRASS, 0.8);
    f.stroke(24, 15, 27, 11, WOOD, 0.6);
    f.dot(27 + i, 10 - i, SPARK, 0.9);
    f.dot(28 - i, 9 + i, SPARK, 0.4);
    return f.resolve({ rim: RIM });
  }));
  b.add('keg', ...[0, 1, 2, 3].map((i) => {
    // seen end-on as it rolls: staves round a head, the bung going round
    const f = new FormCanvas(48, 48), a = (i / 4) * Math.PI * 2;
    f.ball(24, 24, 11.4, 11.4, IRON, 0, 0.7); // the hoop
    f.next();
    f.ball(24, 24, 9.6, 9.6, WOOD, 0, 0.6);
    f.next();
    f.ball(24, 24, 7.6, 7.6, WOOD, 0, 0.35);
    for (let s = 0; s < 4; s++) f.groove(24, 24, 24 + Math.cos(a + s * 1.57) * 8, 24 + Math.sin(a + s * 1.57) * 8, -0.2);
    f.next();
    f.ball(24 + Math.cos(a) * 5, 24 + Math.sin(a) * 5, 1.7, 1.7, IRON);
    f.stroke(24 - Math.cos(a) * 5 - 1.6, 24 - Math.sin(a) * 5, 24 - Math.cos(a) * 5 + 1.6, 24 - Math.sin(a) * 5, RED, 0.8, 2); // a red brand: powder
    return f.resolve({ rim: RIM, ink: hex('#1a0e08') });
  }));
  const ball = new FormCanvas(48, 48);
  ball.ball(24, 24, 5, 5, IRON);
  b.add('ball', ball.resolve({ rim: RIM }));
  const st = new FormCanvas(48, 48);
  for (const [x, y] of [[13, 36], [35, 36], [24, 20]]) {
    st.next();
    st.poly([[x - 7.5, y - 9], [x + 7.5, y - 9], [x + 9.6, y - 1], [x + 7.5, y + 9], [x - 7.5, y + 9], [x - 9.6, y - 1]], WOOD, (px) => 0.3 + ((px - x) / 9) * 0.26 + (Math.abs(px - x) % 4 < 1 ? -0.16 : 0));
    st.next();
    st.ball(x, y - 9, 7.4, 2.2, WOOD, 0, 0.5); // the head
    st.next();
    for (const [dy, w] of [[-6, 8.4], [0, 9.6], [6, 8.4]]) st.limb(x - w, y + dy, x + w, y + dy, 1, 1, IRON, 0.9);
    st.stroke(x - 2, y - 3, x + 2, y - 3, RED, 0.8, 2);
  }
  b.add('stack', st.resolve({ rim: RIM }));
  const pw = new PixelCanvas(48, 48);
  for (let x = 0; x < 48; x++) if ((x * 7) % 5 < 3) pw.set(x, 24 + ((x * 3) % 2), hex(x % 3 ? '#18181e' : '#484856'));
  b.add('powder', pw);
  return b;
}
