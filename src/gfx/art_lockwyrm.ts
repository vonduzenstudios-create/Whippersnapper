// The Sump Leviathan, redrawn with form shading (0.27.0, the Sunken Lock trial fight).
//
// Like the Wyrm it is a puppet the boss strings along its own path: a head, a chain of body
// segments and a tail fin. And like the Wyrm's, every piece is drawn again for each of 16
// headings, so nothing is rotated at run time and the light always falls from the same side.
// The segments also come in two fin beats, so the fins ripple down its length as it swims.
import { SheetBuilder, hex } from './pixel';
import { FormCanvas, made, ramp, Ramp, turned, V } from './form';

export const LW_DIRS = 16;
/** The frame number (0..LW_DIRS-1) for a heading in radians (0 = right, clockwise on screen). */
export const lwDir = (a: number) => ((Math.round((a / (Math.PI * 2)) * LW_DIRS) % LW_DIRS) + LW_DIRS) % LW_DIRS;
/** Segment sizes down the body ('seg0' is the thickest). */
export const LW_SIZES = [1, 0.84, 0.64];
const JAWS = [0, 0.5, 1];

const HIDE = made('hide', '#030a14', '#081a2c', '#0f3048', '#1a4c66', '#2f7488', '#62a8a8', '#b0dcd0');
const BELLY = made('hide', '#2a3440', '#52625e', '#869680', '#bcc8a4', '#e4ecd0', '#fcfff0');
const PLATE = made('metal', '#05070c', '#121824', '#242f3c', '#3e4e5c', '#667c8a', '#a4bcc4');
const FIN = ramp('#082028', '#0e3c48', '#1a6470', '#38989a', '#74ccc0', '#c4f4e4');
const MAW = ramp('#0c0208', '#30060e', '#641220', '#a02c34', '#d8605a');
const TOOTH = ramp('#5a5648', '#a09a80', '#dcd8bc', '#fffff0');
const EYE = ramp('#5a7078', '#a8c0c4', '#e8f8f4', '#ffffff'); // blind, milk-white
const SCAR = ramp('#4a1a24', '#8a4048', '#c88880');
const LAMP = ramp('#0a5a6a', '#28c0c8', '#a0fff0', '#ffffff'); // the cold lights along its side
const SHELL = ramp('#4a4a44', '#827e6c', '#b8b498', '#e4e0c4'); // barnacles
const IRON = made('metal', '#0c0c12', '#22242c', '#424654', '#6c7282', '#a4acba', '#dce4ec');
const RUST = ramp('#3a1408', '#7a2c10', '#c0541c', '#f09040'); // the pawl's catch, so it reads against the iron
const GOLD = ramp('#4a2808', '#8a5814', '#d0962c', '#f8d470', '#fffbd0');
const WOOD = made('wood', '#160c08', '#301e10', '#50351e', '#785634', '#a08050');

const HEAD = 112, SEG = 64;
type Piece = ReturnType<typeof turned>;

/** A webbed fin: rays fanned from `root` to each of `tips`, with torn skin stretched between them. */
function web(f: FormCanvas, d: Piece, roots: V[], tips: V[], lit = 0.5, mat: Ramp = FIN) {
  const T = (p: V) => d.T(...p), n = tips.length;
  f.next();
  for (let i = 0; i + 1 < n; i++) {
    // the skin sags between two rays, so the edge is scalloped
    const a = tips[i], b = tips[i + 1], ra = roots[Math.min(i, roots.length - 1)], rb = roots[Math.min(i + 1, roots.length - 1)];
    const m: V = [(a[0] + b[0]) * 0.4 + (ra[0] + rb[0]) * 0.1, (a[1] + b[1]) * 0.4 + (ra[1] + rb[1]) * 0.1];
    const o = T(ra), far = Math.hypot(...(([x, y]) => [x - o[0], y - o[1]] as V)(T(a))) || 1;
    f.poly([T(ra), T(a), T(m), T(b), T(rb)], mat, (x, y) => lit - 0.18 + 0.36 * (Math.hypot(x - o[0], y - o[1]) / far) + (i % 2 ? 0.05 : -0.04));
  }
  for (let i = 0; i < n; i++) {
    const r = roots[Math.min(i, roots.length - 1)];
    f.next();
    f.stroke(...T(r), ...T(tips[i]), mat, lit + 0.34, 1.4);
  }
}
const barnacles = (d: Piece, at: V[]) => { for (const [x, y] of at) { d.ball(x, y, 1.9, 1.7, SHELL); d.dot(x, y, SHELL, 0); } };

/** The head, side on: an armored brow, a blind scarred eye, a jaw of long needle teeth, frills and barbels. */
function head(a: number, open: number, k = 1): FormCanvas {
  const W = Math.round(HEAD * k), f = new FormCanvas(W, W);
  const d = turned(f, W / 2, W / 2, a, true, k);
  const ja = open * 0.62, jc = Math.cos(ja), js = Math.sin(ja);
  const J = (x: number, y: number): V => [-12 + x * jc - y * js, 5 + x * js + y * jc]; // jaw space: the hinge is behind the eye
  /** A row of teeth: long, uneven, hooked back; every one starts in the gum. */
  const teeth = (at: (x: number, y: number) => V, x0: number, n: number, up: number, seed: number) => {
    for (let i = 0; i < n; i++) {
      const x = x0 + i * 4, len = 4.5 + ((i * 7 + seed) % 5) * 1.3 + (i > n - 3 ? 2 : 0);
      f.next();
      d.limb(at(x, 0), at(x - 1.6, up * len), 1.3, 0.3, TOOTH);
    }
  };
  // the frill behind the cheek, spread wide when it gapes
  const fr = 1 + open * 0.35;
  f.bias = -0.1;
  web(f, d, [[-14, -6], [-16, -1], [-16, 4], [-14, 8]], [[-26, -24 * fr], [-37, -14 * fr], [-42, -1], [-38, 13 * fr], [-27, 23 * fr]], 0.42);
  // the crest along the skull
  web(f, d, [[8, -12], [0, -14], [-8, -14], [-16, -12]], [[2, -22], [-9, -28], [-21, -27], [-31, -20]], 0.5);
  f.bias = 0;
  if (open > 0.2) {
    // the throat, and a tongue lying in it
    f.next();
    f.poly([d.T(-8, 2), d.T(38, 2), d.T(...J(42, 2)), d.T(...J(2, 4))], MAW, (x, y) => 0.16 + Math.hypot(x - d.T(-8, 4)[0], y - d.T(-8, 4)[1]) * 0.011);
    f.next();
    d.limb(J(6, 0), J(28, -3 - open * 3), 3.4, 1.6, MAW);
  }
  // lower jaw, its lip turned out over the gum
  f.next();
  f.bias = -0.08;
  d.limb(J(-2, 3), J(20, 7), 9, 6.5, BELLY);
  d.limb(J(20, 7), J(43, 3.4), 6.5, 3.2, BELLY);
  d.ball(...J(2, 3), 9, 8, HIDE);
  f.bias = 0;
  d.stroke(J(8, 1), J(45, 0), MAW, 0.75, 1.6);
  for (let i = 0; i < 4; i++) d.groove(J(10 + i * 7, 5), J(12 + i * 7, 11), -0.14);
  teeth(J, 11, 9, -1, 1);
  // barbels from the chin, each with a light at its end
  for (const [x, l] of [[30, 17], [37, 13], [24, 11]]) {
    const p = J(x, 8), q: V = [p[0] - 6, p[1] + l * 0.6], e: V = [p[0] - 15, p[1] + l];
    d.limb(p, q, 1.1, 0.8, FIN);
    d.limb(q, e, 0.8, 0.5, FIN);
    d.dot(...e, LAMP, 0.95);
  }
  // skull and long snout
  f.next();
  d.ball(-9, -3, 17, 14.5, HIDE);
  d.limb([-2, -5], [28, -4], 11.5, 6.8, HIDE);
  d.limb([28, -4], [43, -2.4], 6.8, 4, HIDE);
  d.ball(42, -4, 4, 3.6, HIDE); // the hooked tip
  d.stroke([5, 3.4], [44, 1.8], MAW, 0.6, 1.4); // the gum
  teeth((x, y) => [x, 2.6 + y], 9, 9, 1, 3);
  d.groove([6, 1], [40, 0], 0.2); // the lip over it
  // gill slits, breathing red
  for (let i = 0; i < 4; i++) {
    d.stroke([-14 - i * 3.6, -4 + i * 0.6], [-17 - i * 3.6, 7 - i * 0.4], MAW, 0.35 + open * 0.3, 1.5);
    d.groove([-12.4 - i * 3.6, -4], [-15.4 - i * 3.6, 7], 0.16);
  }
  // armor: iron-hard brow plates lapping back over the skull, a ridge of spikes on them
  for (let i = 3; i >= 0; i--) {
    f.next();
    d.ball(13 - i * 10, -9.4 - Math.sin(i * 1.1) * 2, 8.4, 5.2, PLATE);
    d.groove([7 - i * 10, -6.4], [19 - i * 10, -6.4], -0.22);
    if (i) d.limb([12 - i * 10, -13], [4 - i * 11, -20 - (i % 2) * 3], 2.6, 0.3, PLATE);
  }
  f.next();
  d.limb([22, -9], [40, -6.6], 3, 1.6, PLATE); // down the snout
  barnacles(d, [[-19, -11], [-15, -9], [-4, -12], [26, -10]]);
  // the eye: blind, in a deep socket, an old harpooner's scar through it
  f.next();
  d.ball(9, -4, 5, 4.4, HIDE);
  f.shade(d.T(9, -4), d.T(9.5, -4), 5.6 * k, -0.45);
  f.next();
  d.ball(9.4, -4, 3.3, 3, EYE);
  d.dot(10.4, -5, EYE, 1);
  d.stroke([2, -12], [15, 4.4], SCAR, 0.6, 1.2);
  d.stroke([5, -13], [10, -6.6], SCAR, 0.9);
  d.dot(39.6, -5, HIDE, 0);
  d.dot(37.6, -5.4, HIDE, 0); // nostrils
  for (let i = 0; i < 3; i++) d.dot(-4 + i * 6, 2.4 + (i % 2), LAMP, 0.7);
  return f;
}

/** A body segment: a thick ring of hide, a pale ribbed belly, a webbed spine and side fins that beat. */
function segment(a: number, size: number, beat: number, plated: boolean, k = 1): FormCanvas {
  const W = Math.round(SEG * k), f = new FormCanvas(W, W);
  const d = turned(f, W / 2, W / 2, a, true, size * k);
  const fl = beat ? 1 : -1;
  web(f, d, [[9, -12], [2, -13], [-6, -12], [-12, -10]], [[2, -24 - fl], [-8, -29 - fl * 2], [-18, -26 - fl * 2], [-25, -17 - fl * 2]], 0.5);
  f.next();
  d.ball(0, 0, 18, 15.5, HIDE);
  f.next();
  d.ball(1, 8.4, 14, 6.8, BELLY, 0.8);
  for (const x of [-10, -5, 0, 5, 10]) d.groove([x, 4], [x + 1.4, 15], -0.2);
  d.groove([-15, 3], [15, 3], -0.16);
  if (plated) {
    // the armor carries on down its back, crusted with shells
    for (const x of [-9, 1]) {
      f.next();
      d.ball(x + 2, -9.6, 9, 5.4, PLATE);
      d.groove([x - 5, -6], [x + 9, -6.4], -0.22);
    }
    d.limb([0, -13], [-7, -20], 2.4, 0.3, PLATE);
    barnacles(d, [[-8, -9], [-4, -7], [6, -11]]);
  }
  for (let i = 0; i < 3; i++) d.dot(-9 + i * 9, 0.6, LAMP, i % 2 === beat ? 0.95 : 0.45); // lights run down its side
  web(f, d, [[6, 5], [3, 6], [-1, 7]], [[-5, 14 + fl * 6], [-13, 19 + fl * 6], [-19, 15 + fl * 5], [-20, 9 + fl * 4]], 0.56);
  return f;
}

function tail(a: number, beat: number, k = 1): FormCanvas {
  const W = Math.round(SEG * k), f = new FormCanvas(W, W);
  const d = turned(f, W / 2, W / 2, a, true, k);
  const fl = beat ? 5 : -5;
  const tips = ([[-20, 18], [-15, 27], [-7, 25], [0, 21], [7, 25], [15, 27], [20, 18]] as V[]).map(([y, len]): V => [-len, y + fl * (0.4 + Math.abs(y) / 24)]);
  web(f, d, [[8, -3], [4, -2], [2, -1], [0, 0], [2, 1], [4, 2], [8, 3]], tips, 0.52);
  f.next();
  d.limb([22, 0], [0, 0], 9.6, 3.6, HIDE);
  d.limb([22, 5], [4, 2], 4.6, 1.6, BELLY, 0.7);
  d.limb([20, -6.4], [6, -3], 3, 1.6, PLATE);
  d.dot(12, 0, LAMP, 0.9);
  return f;
}

const RIM = hex('#60e0d0'); // the cistern's cold light

/** `k` scales the whole beast: 1 in the Sunken Lock, more in the open water of the Drowned Deeps. */
export function buildLockWyrmSheet(k = 1): SheetBuilder {
  const W = Math.round(HEAD * k), b = new SheetBuilder(W, W, W / 2, W / 2);
  const each = <T>(fn: (a: number) => T) => Array.from({ length: LW_DIRS }, (_, i) => fn((i / LW_DIRS) * Math.PI * 2));
  JAWS.forEach((open, j) => b.add('jaw' + j, ...each((a) => head(a, open, k).resolve({ rim: RIM, contour: 0.14 }))));
  return b;
}

/** Body pieces (64x64, centered): 'seg0'..'seg2' and 'tail', each LW_DIRS headings x 2 fin beats (frame = heading * 2 + beat); 'harpoon'. */
export function buildLockWyrmBodySheet(k = 1): SheetBuilder {
  const W = Math.round(SEG * k), b = new SheetBuilder(W, W, W / 2, W / 2);
  const each = (fn: (a: number, beat: number) => FormCanvas) => Array.from({ length: LW_DIRS * 2 }, (_, i) => fn((Math.floor(i / 2) / LW_DIRS) * Math.PI * 2, i % 2).resolve({ rim: RIM, contour: 0.14 }));
  LW_SIZES.forEach((s, i) => b.add('seg' + i, ...each((a, beat) => segment(a, s, beat, i === 0, k))));
  b.add('tail', ...each((a, beat) => tail(a, beat, k)));
  // the broken harpoon standing in its back: a shaft, a ring to catch
  const h = new FormCanvas(W, W), o = W / 2;
  h.limb(o - 1, o + 14, o - 3, o + 22, 2.6, 0.5, IRON); // its head, deep in the hide
  h.limb(o, o + 14, o + 2, o - 18, 1.9, 1.7, WOOD);
  for (const y of [8, 4, -8]) h.stroke(o - 2, o + y, o + 3, o + y - 1, IRON, 0.7, 1.4); // iron bands
  h.next();
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2, l = 0.55 - Math.sin(a) * 0.3 + Math.cos(a) * 0.15;
    for (const r of [5, 6, 7]) h.dot(o + 2 + Math.cos(a) * r, o - 24 + Math.sin(a) * r, GOLD, l - (r === 5 ? 0.2 : 0));
  }
  h.stroke(o, o + 6, o - 10, o + 12, WOOD, 0.8);
  h.stroke(o - 10, o + 12, o - 13, o + 20, WOOD, 0.6); // a trailing end of rotten rope
  b.add('harpoon', h.resolve({ rim: RIM }));
  return b;
}

/** The same beast in the Drowned Deeps (game/boss_leviathan.ts), a third bigger; `swim` is for the bestiary. */
const DEEP = 1.35;
export function buildLeviathanSheet(): SheetBuilder {
  const b = buildLockWyrmSheet(DEEP);
  b.anims.swim = ['jaw0', 'jaw1', 'jaw2', 'jaw1'].map((n) => b.anims[n][0]);
  return b;
}
export const buildLeviathanBodySheet = () => buildLockWyrmBodySheet(DEEP);

// ---------------------------------------------------------------- the Lock's props

export const LK_CELL = { w: 80, h: 96, ax: 40, ay: 95 };

/** The Sunken Lock's machinery (80x96, anchored bottom middle). */
export function buildLockPropSheet(): SheetBuilder {
  const b = new SheetBuilder(LK_CELL.w, LK_CELL.h, LK_CELL.ax, LK_CELL.ay);
  const cx = LK_CELL.ax, by = LK_CELL.ay;
  const mk = (draw: (f: FormCanvas) => void) => {
    const f = new FormCanvas(LK_CELL.w, LK_CELL.h);
    draw(f);
    return f.resolve({ rim: RIM });
  };
  // the lock gate: a slab of black oak bound in iron, toothed along its foot
  b.add('gate', mk((f) => {
    f.poly([[cx - 30, by - 92], [cx + 30, by - 92], [cx + 30, by - 8], [cx - 30, by - 8]], WOOD, (x, y) => 0.35 + (x - cx) * 0.004 + Math.sin(x * 0.9) * 0.08 - (y - by + 50) * 0.002);
    for (const y of [86, 52, 18]) { f.next(); f.poly([[cx - 32, by - y - 5], [cx + 32, by - y - 5], [cx + 32, by - y + 3], [cx - 32, by - y + 3]], IRON, 0.5); for (let k = 0; k < 5; k++) f.dot(cx - 26 + k * 13, by - y - 1, IRON, 0.9); }
    f.next();
    for (let k = 0; k < 6; k++) f.limb(cx - 26 + k * 10.4, by - 9, cx - 26 + k * 10.4, by, 4, 0.6, IRON);
  }));
  // the counterweight: a block of iron on a ring
  b.add('weight', mk((f) => {
    f.poly([[cx - 22, by - 44], [cx + 22, by - 44], [cx + 26, by], [cx - 26, by]], IRON, (x, y) => 0.3 + (x - cx) * 0.006 - (y - by + 20) * 0.004);
    f.next();
    for (const y of [36, 10]) f.poly([[cx - 26, by - y - 3], [cx + 26, by - y - 3], [cx + 26, by - y + 2], [cx - 26, by - y + 2]], IRON, 0.62);
    for (let k = 0; k < 4; k++) f.limb(cx - 18 + k * 12, by, cx - 18 + k * 12, by + 0.5, 4, 3, IRON);
    for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; f.dot(cx + Math.cos(a) * 6, by - 52 + Math.sin(a) * 6, IRON, 0.7); }
  }));
  // a winch pawl: a ratchet wheel and its catch, set (0) or knocked out (1)
  const pawl = (out: boolean) => mk((f) => {
    f.ball(cx, by - 14, 12, 12, IRON, 0, 0.6);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; f.limb(cx + Math.cos(a) * 10, by - 14 + Math.sin(a) * 10, cx + Math.cos(a + 0.3) * 15, by - 14 + Math.sin(a + 0.3) * 15, 2.4, 0.6, IRON); }
    f.next();
    f.disc(cx, by - 14, 3, WOOD, 0.4);
    f.limb(cx + 14, by - 30, out ? cx + 26 : cx + 8, out ? by - 20 : by - 22, 2.6, 2, RUST);
  });
  b.add('pawl', pawl(false), pawl(true));
  return b;
}
