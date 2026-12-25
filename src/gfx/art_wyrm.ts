// The Ossuary Wyrm: a serpent fused from the bones of the forgotten dead, burning inside.
// Form shaded since 0.21.0; remade in 0.35.0 with real bone, a crown of horns and the dead in it.
//
// The Wyrm was always a puppet: a skull and a chain of vertebrae that the boss strings along
// its path. But its pieces used to be one drawing each, turned by the GPU, which smears the
// pixels and turns the shading with them (lit from below when it swims upside down).
// Now every piece is drawn again for each of 32 headings, so the pixels stay crisp and the
// light always falls from the same side of the screen. The boss just picks the frame nearest
// to a piece's heading (`wyrmDir`), and never rotates or scales a sprite.
import { SheetBuilder } from './pixel';
import { FormCanvas, made, ramp, turned, V } from './form';

/** How many headings each piece is drawn for. */
export const WYRM_DIRS = 32;
/** The frame number (0..WYRM_DIRS-1) for a heading in radians (0 = right, clockwise on screen). */
export const wyrmDir = (a: number) => ((Math.round((a / (Math.PI * 2)) * WYRM_DIRS) % WYRM_DIRS) + WYRM_DIRS) % WYRM_DIRS;
/** The vertebrae get smaller down the body: these are the sizes they are drawn at. */
export const WYRM_SIZES = [1, 0.86, 0.72, 0.58];
/** How far the jaw hangs open in each `jaw<n>` animation. */
const JAWS = [0, 0.35, 0.7, 1.1];

// old bone: warm ivory in the light, falling to a bruised violet-brown
const BONE = made('bone', '#1c1018', '#3e2a32', '#69503f', '#97805e', '#c4b088', '#e6dab4', '#fdf8e4');
const DEAD = made('bone', '#20161c', '#48383a', '#786454', '#a89474', '#d2c29c', '#f2e8cc'); // the people it is made of: a shade greyer
const HORN = made('bone', '#120a10', '#2a1c20', '#483830', '#6e5a44', '#9a8460', '#c8b488');
const TOOTH = ramp('#5a4030', '#a88c60', '#e8dcb4', '#fffdf0');
const MAW = ramp('#0a0206', '#26060a', '#540e10', '#8a2014'); // inside the mouth and the sockets
const FIRE = ramp('#7a1004', '#d83408', '#ff7a18', '#ffc048', '#fff6c0'); // the pyre that never went out
const SINEW = ramp('#1a060a', '#40101a', '#6e2428', '#98443c'); // what still holds the jaw on

const SKULL = 136; // the skull's cell
const BODY = 80; // a vertebra's cell
type Tools = ReturnType<typeof turned>;

/** A curved length of bone through `pts`, tapering from r0 to r1. */
function curve(d: Tools, pts: V[], r0: number, r1: number, mat = BONE) {
  const n = pts.length - 1;
  for (let i = 0; i < n; i++) d.limb(pts[i], pts[i + 1], r0 + ((r1 - r0) * i) / n, r0 + ((r1 - r0) * (i + 1)) / n, mat);
}
/** A tooth: a cone from the gum to its point, bright down the middle. */
function tooth(d: Tools, root: V, tip: V, r: number) {
  d.limb(root, tip, r, 0.35, TOOTH, 0.9, (t) => 0.12 + t * 0.1);
}

/**
 * The skull, side on: a crown of four horns, a long hooked snout, a gape of fangs, and the
 * pyre it was made in still burning behind the bone, so it shows at every opening.
 */
function skull(a: number, open: number): FormCanvas {
  const f = new FormCanvas(SKULL, SKULL);
  const d = turned(f, SKULL / 2, SKULL / 2, a, true, 1.12);
  // far side, in shadow: both horns, a cheek spike
  f.bias = -0.2;
  curve(d, [[-8, -9], [-18, -19], [-30, -22], [-41, -17], [-47, -8]], 3.6, 0.6, HORN);
  f.next();
  curve(d, [[-14, 1], [-26, 3], [-36, 10]], 2.6, 0.5, HORN);
  f.bias = 0;
  // the lower jaw swings from a hinge behind the eye
  const ja = open * 0.52, jc = Math.cos(ja), js = Math.sin(ja);
  const J = (x: number, y: number): V => [-11 + x * jc - y * js, 5 + x * js + y * jc]; // jaw space: origin at the hinge
  if (open > 0.2) {
    // the throat, lit from far down, and the sinews that stretch across the gape
    f.next();
    f.poly([[-6, 3], [30, 4], J(38, 1), J(6, 3)].map((p) => d.T(...(p as V))), MAW, (x, y) => {
      const [hx, hy] = d.T(-2, 8);
      return 0.72 - Math.hypot(x - hx, y - hy) * 0.026;
    });
    f.next();
    d.ball(0, 6 + open * 2.6, 3 + open * 3, 1.4 + open * 2.4, FIRE, 0.5);
    for (const [x0, x1] of [[2, 11], [6, 16]]) d.stroke([x0, 5], J(x1, 1), SINEW, 0.75, 1.6);
  }
  // far row of teeth, dim, then the mandible with its high hinge blade and a chin spur
  f.next();
  f.bias = -0.3;
  for (let i = 0; i < 5; i++) tooth(d, J(15 + i * 4.6, 0), J(15.6 + i * 4.6, -4), 1.1);
  f.next();
  f.bias = -0.12;
  curve(d, [J(-1, -4), J(3, 2), J(12, 5), J(26, 3.4), J(39, 2.2)], 4, 2.3);
  d.limb(J(38, 2.4), J(42, -1.4), 2, 0.8, BONE); // the hooked tip
  f.bias = 0;
  d.groove(J(8, 2.4), J(34, 1.6), 0.14);
  d.groove(J(6, 6.4), J(28, 4.8), -0.2);
  f.next();
  d.limb(J(27, 5), J(22, 11), 1.8, 0.4, HORN);
  d.limb(J(16, 7), J(9, 12), 1.8, 0.4, HORN);
  f.next();
  for (let i = 0; i < 6; i++) {
    const x = 13 + i * 4.5, big = i === 5 ? 9 : i === 2 ? 6 : 4;
    tooth(d, J(x, 1.4), J(x - 0.6, 1 - big), i === 5 ? 1.9 : 1.4);
  }
  // the cranium: a low dome, a thick cheek arch, a long snout with a humped, hooked end
  f.next();
  f.bias = -0.08;
  d.ball(-9, -4, 13, 10.4, BONE);
  curve(d, [[-2, -4], [12, -2.4], [23, -1.4], [31, -0.4]], 8.4, 4.4);
  d.ball(27, -3, 6, 4.2, BONE); // the nasal hump
  d.limb([32, 0], [36.5, 6], 3.6, 1, BONE); // the beak
  f.next();
  curve(d, [[-19, 1], [-12, 6], [-2, 5.6], [10, 3.6]], 3, 2); // cheek arch
  f.bias = 0;
  // openings in the bone, each with the fire showing deep inside
  const pit = (x: number, y: number, rx: number, ry: number, heat: number) => {
    f.next();
    d.ball(x, y, rx, ry, MAW, 0.4);
    if (heat) {
      f.next();
      d.ball(x + 0.3, y + 0.7, rx * 0.5, ry * 0.4, FIRE, 0.2);
      for (let i = -1; i <= 1; i++) d.dot(x + 0.3 + i, y + 0.7, FIRE, heat + (i ? 0 : 0.25));
    }
  };
  pit(-11, 0.6, 3.8, 2.4, 0.12); // the temple
  pit(14.6, -0.8, 3.6, 2, 0.12); // before the eye
  pit(28.6, -3, 2, 1.3, 0); // nostril
  // sutures and old damage
  d.groove([-20, -8], [-14, -6], -0.24);
  d.groove([-14, -6], [-15, -1], -0.24);
  d.groove([-14, -6], [-8, -8], -0.2);
  d.groove([8, -6], [12, -4], -0.24);
  d.groove([19, -5], [21.5, -1.4], -0.24);
  d.groove([21.5, -1.4], [20, 2], -0.24);
  d.groove([7, -7.4], [23, -5], 0.16); // the ridge of the snout catches the light
  d.groove([4, 2.6], [30, 3], -0.14); // the gum line
  // upper teeth: uneven, two great fangs
  f.next();
  for (let i = 0; i < 8; i++) {
    const x = 5 + i * 3.8, big = i === 6 ? 11 : i === 3 ? 7 : 3.4 + (i % 2) * 1.4;
    tooth(d, [x, 3.6], [x + (i === 6 ? -0.6 : 0.6), 3.6 + big], i === 6 ? 2.1 : i === 3 ? 1.7 : 1.3);
  }
  // spurs down the ridge of the snout
  f.next();
  for (let i = 0; i < 3; i++) d.limb([12.5 + i * 6.4, -7 + i * 0.8], [8 + i * 6.4, -13 + i * 2.2], 2, 0.4, HORN);
  // the eye: a deep socket, the pyre in it, a slit of white heat; the brow hangs over it
  f.next();
  d.ball(2.6, -2.8, 6, 4.8, MAW, 0.4);
  f.next();
  d.ball(3.4, -2, 3.4, 2.8, FIRE, 0.35);
  f.next();
  d.ball(3.8, -2, 1.7, 1.7, FIRE, 0.1);
  d.dot(4, -2.2, FIRE, 1);
  d.dot(5, -2, FIRE, 1);
  f.next();
  curve(d, [[-8, -9.4], [0, -8.4], [9.6, -4.4]], 3.4, 1.5); // brow
  d.groove([-6, -11], [6, -7.6], 0.16);
  d.limb([-3, -9.6], [-6, -14.6], 1.9, 0.4, HORN);
  // the near crown: a cheek horn, then the great horn sweeping back, ringed with growth
  f.next();
  curve(d, [[-16, 3], [-27, 7], [-36, 15]], 3.2, 0.5, HORN);
  for (let i = 0; i < 3; i++) d.groove([-20 - i * 4, 1.4 + i * 1.8], [-21.6 - i * 4, 7.6 + i * 1.8], -0.26);
  f.next();
  d.limb([-20, -4], [-29, -6], 2.4, 0.4, BONE); // spurs at the back of the skull
  f.next();
  const horn: V[] = [[-6, -10], [-14, -21], [-26, -27.5], [-38, -26.5], [-48, -19], [-52, -11]];
  [6.2, 5.2, 4, 2.7, 1.5, 0.5].forEach((r, i, w) => i && d.limb(horn[i - 1], horn[i], w[i - 1], r, HORN));
  // growth rings, crowded at the root, each with a lit lip
  for (let i = 0; i < 9; i++) {
    const t = 0.25 + (i / 9) ** 1.25 * 3.6, j = Math.floor(t), u = t - j, p = horn[j], q = horn[j + 1], r = 6.2 - t * 1.25;
    const x = p[0] + (q[0] - p[0]) * u, y = p[1] + (q[1] - p[1]) * u, l = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / l, uy = (q[1] - p[1]) / l;
    const across = (o: number, bow: number, side: number): V => [x + ux * (o + bow) - uy * r * side, y + uy * (o + bow) + ux * r * side];
    for (const [o, dl] of [[0, -0.26], [1.1, 0.12]]) {
      d.groove(across(o, 0, -1), across(o, 1.4, 0), dl);
      d.groove(across(o, 1.4, 0), across(o, 0, 1), dl);
    }
  }
  f.next();
  d.ball(-4.6, -8.4, 6.6, 3.2, BONE); // the boss it grows from
  return f;
}

/** One of the forgotten dead, grown into the wyrm: a human skull seen face on, `r` its radius, chin toward +y. */
function deadSkull(f: FormCanvas, d: Tools, x: number, y: number, r: number) {
  f.next();
  d.ball(x, y, r, r, DEAD);
  d.limb([x - r * 0.2, y + r * 0.95], [x + r * 0.2, y + r * 0.95], r * 0.5, r * 0.5, DEAD); // the jaw
  f.next();
  const lit = f.bias;
  f.bias = lit - 0.5;
  for (const s of [-1, 1]) d.ball(x + s * r * 0.42, y + r * 0.22, r * 0.34, r * 0.38, MAW, 0.3);
  f.bias = lit;
  d.dot(x, y + r * 0.72, MAW, 0.1);
  for (const s of [-1, 0, 1]) d.groove([x + s * r * 0.3, y + r * 1.05], [x + s * r * 0.3, y + r * 1.4], -0.34); // teeth
  d.groove([x - r * 0.5, y - r * 0.7], [x - r * 0.1, y - r * 0.2], -0.26); // a crack in the crown
}

/**
 * A vertebra, seen flat like a snake's skeleton: a waisted spool of bone with a keel along it,
 * ember light in the gap to the next, and on each side either a pair of long ribs swept back
 * (`rib`) or a short wing of bone with one of the dead grown into it.
 */
function vertebra(a: number, rib: boolean, size: number): FormCanvas {
  const f = new FormCanvas(BODY, BODY);
  const d = turned(f, BODY / 2, BODY / 2, a, false, size);
  for (const s of [-1, 1]) {
    f.bias = -0.1;
    if (rib) {
      // a thin rib behind, a heavy one before it, both hooked like sickles
      f.next();
      f.bias = -0.24;
      curve(d, [[-4, s * 6], [-8, s * 14], [-15, s * 20], [-23, s * 21.5]], 2.4, 0.5);
      f.next();
      f.bias = -0.04;
      curve(d, [[4, s * 6], [3, s * 15], [-3, s * 23.5], [-12, s * 29], [-22, s * 30]], 3.6, 0.6);
      d.groove([3, s * 9], [2, s * 15], 0.12);
      d.groove([2, s * 15], [-3, s * 22], 0.12);
      d.groove([4.4, s * 11], [2.4, s * 15], -0.24);
    } else {
      f.next();
      curve(d, [[3, s * 5], [0, s * 13], [-9, s * 19]], 3.6, 0.6);
      f.next();
      d.limb([-4, s * 5], [-12, s * 9], 1.8, 0.4, BONE);
    }
  }
  // embers between this bone and its neighbors
  f.next();
  f.bias = 0;
  d.limb([-11, 0], [11, 0], 4.6, 4.6, MAW, 0.6);
  f.next();
  for (const x of [-10, 10]) d.ball(x, 0, 2.2, 3, FIRE, 0.3);
  // the spool: two flared cups and a narrow waist
  f.next();
  f.bias = -0.2;
  for (const s of [-1, 1]) d.ball(s * 6.8, 0, 3.6, 9, BONE);
  f.next();
  f.bias = -0.1;
  d.ball(0, 0, 7.6, 7.4, BONE);
  for (const x of [4.8, -4.8]) d.groove([x, -7], [x, 7], -0.24);
  d.dot(1.4, 4.6, MAW, 0.4); // where the marrow's vessels ran
  d.dot(-1.6, -4.8, MAW, 0.4);
  if (!rib) deadSkull(f, d, 0, 9, 6.2);
  // the spine's keel, raked back over the next bone
  f.next();
  f.bias = -0.08;
  curve(d, [[6, 0], [-3, 0], [-14, 0]], 3.4, 0.5);
  d.groove([4, -1.6], [-6, -1], -0.14);
  d.groove([4, 1.6], [-6, 1], -0.14);
  f.bias = 0;
  return f;
}

/** The tail's last bone: a long barbed blade, notched like an old saw. */
function tail(a: number): FormCanvas {
  const f = new FormCanvas(BODY, BODY);
  const d = turned(f, BODY / 2, BODY / 2, a, false);
  // the body is ahead of it, so the blade points back along -x
  for (const s of [-1, 1]) {
    f.next();
    f.bias = -0.1;
    curve(d, [[5, s * 3], [-2, s * 10], [-13, s * 13]], 2.6, 0.4);
    f.next();
    curve(d, [[-7, s * 2], [-15, s * 6], [-22, s * 6.6]], 1.9, 0.4);
  }
  f.next();
  f.bias = -0.2;
  d.ball(8, 0, 3, 6.4, BONE);
  f.next();
  f.bias = -0.08;
  d.ball(4, 0, 5.4, 5.4, BONE);
  curve(d, [[4, 0], [-14, 0], [-34, 0]], 4.6, 0.5);
  f.bias = 0;
  d.groove([4, 0], [-30, 0], 0.18);
  d.groove([0, 2], [-22, 1.4], -0.16);
  d.groove([0, -2], [-22, -1.4], -0.16);
  return f;
}

const headings = (draw: (a: number) => FormCanvas) => Array.from({ length: WYRM_DIRS }, (_, i) => draw((i / WYRM_DIRS) * Math.PI * 2).resolve());

/** The skull: `jaw0`..`jaw3` (shut to wide), each WYRM_DIRS headings. `skull` is the four jaws facing right. */
export function buildWyrmSheet(): SheetBuilder {
  const b = new SheetBuilder(SKULL, SKULL, SKULL / 2, SKULL / 2);
  JAWS.forEach((open, j) => b.add('jaw' + j, ...headings((a) => skull(a, open))));
  b.anims.skull = JAWS.map((_, j) => b.anims['jaw' + j][0]);
  return b;
}

/** The body: `rib<size>` and `plain<size>` for each of WYRM_SIZES, and `tail`, each WYRM_DIRS headings. */
export function buildWyrmBodySheet(): SheetBuilder {
  const b = new SheetBuilder(BODY, BODY, BODY / 2, BODY / 2);
  WYRM_SIZES.forEach((size, k) => {
    b.add('rib' + k, ...headings((a) => vertebra(a, true, size)));
    b.add('plain' + k, ...headings((a) => vertebra(a, false, size)));
  });
  b.add('tail', ...headings(tail));
  return b;
}
