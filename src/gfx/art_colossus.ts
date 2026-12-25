// The Hollow Colossus: a suit of armor five times the height of a man, blackened steel with
// brass trim and furnace light in every seam. The boss stacks its pieces, so each is its own
// drawing (96x96 cells, anchored at the center), seen from the front:
//   torso (3: whole, cracked, burst open)   helm (2: whole, cracked)   fist (2: whole, cracked)
//   legs (2: standing, kneeling)            door (2: the glowing breach in its chest)
//   idle: the whole suit, small, for the bestiary
// The game heats a piece by tinting and glowing it, so there are no separate "hot" frames.
import { PixelCanvas, SheetBuilder, hex } from './pixel';
import { FormCanvas, made, ramp, V } from './form';
import { hash2 } from '../core/util';

const STEEL = made('metal', '#0a0a12', '#191b28', '#2c3042', '#454c62', '#6a7490', '#9aa6c0', '#d8e2f0');
const DARK = made('metal', '#06060c', '#11121c', '#1f2230', '#323748', '#4c5468', '#76809a');
const BRASS = made('metal', '#241008', '#4e2a10', '#84521c', '#b8822e', '#e4b850', '#fff0a8');
const FIRE = ramp('#3a0a04', '#8a2006', '#d85010', '#ff9428', '#ffd468', '#fff8d0');
const SOOT = ramp('#040306', '#0e0a10', '#1c1418');
const CLOTH = made('cloth', '#1a0408', '#3c0a12', '#64121c', '#8e2028', '#b43c38');
const RIM = hex('#ff9a4a'); // the forge behind it

const S = 96;

/** Draw something and its mirror image: `fn` gets a function that flips x for the second go. */
const both = (fn: (m: (x: number) => number, side: number) => void) => { fn((x) => S - x, -1); fn((x) => x, 1); };
const rivets = (f: FormCanvas, pts: V[], mat = STEEL) => { for (const [x, y] of pts) { f.dot(x, y, mat, 0.98); f.dot(x + 1, y + 1, mat, 0.08); } };
/** A joint between plates with the furnace behind it. */
const seam = (f: FormCanvas, a: V, b: V) => {
  f.next();
  f.stroke(a[0], a[1], b[0], b[1], SOOT, 0.4, 3);
  f.stroke(a[0], a[1], b[0], b[1], FIRE, 0.55);
  f.dot((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, FIRE, 0.9);
};
/** A jagged crack with fire in it. */
const crack = (f: FormCanvas, x: number, y: number, len: number, seed: number) => {
  let p: V = [x, y];
  f.next();
  for (let i = 0; i < len; i++) {
    const q: V = [p[0] + (hash2(i, seed) - 0.5) * 8, p[1] + 3.6];
    if (!f.filled(q[0], q[1])) break;
    f.stroke(p[0] + 1, p[1], q[0] + 1, q[1], SOOT, 0.2, 2.4);
    f.stroke(p[0], p[1], q[0], q[1], FIRE, 0.95 - (i / len) * 0.5);
    const side = q[0] + (hash2(i, seed, 3) - 0.5) * 12;
    if (hash2(i, seed, 2) > 0.55 && f.filled(side, q[1] + 3)) f.stroke(q[0], q[1], side, q[1] + 3, FIRE, 0.5);
    p = q;
  }
};

function torso(stage: number): PixelCanvas {
  const f = new FormCanvas(S, S);
  // a torn war-skirt behind the tassets
  f.next();
  f.cloth([24, 32, 40, 48, 56, 64, 72].map((x, i): V[] => [[x, 74], [x + (x - 48) * 0.06, 82], [x + (x - 48) * 0.1, 89 + ((i * 5) % 3) * 2]]), CLOTH, { folds: 7 });
  // tassets: two tiers of plates hung from the belt
  both((m) => {
    f.plate([[m(50), 78], [m(62), 78], [m(61), 93], [m(56), 96], [m(51), 91]], DARK, 0.8, BRASS);
    f.plate([[m(61), 77], [m(77), 75], [m(79), 88], [m(70), 93], [m(62), 90]], STEEL, 0.8, BRASS);
  });
  // the waist: three lames, fire showing between them
  for (let k = 2; k >= 0; k--) {
    const w = 21 + k * 2.6, y = 58 + k * 6;
    f.plate([[48 - w, y], [48 + w, y], [48 + w + 1.4, y + 7], [48, y + 9], [48 - w - 1.4, y + 7]], DARK, 0.95);
    seam(f, [48 - w + 3, y], [48 + w - 3, y]);
  }
  // the breastplate: a keeled chest, fluted like a cathedral pier
  f.plate([[48, 13], [72, 15], [80, 28], [76, 50], [64, 60], [48, 64], [32, 60], [20, 50], [16, 28], [24, 15]], STEEL, 0.95);
  both((m, s) => {
    for (let k = 0; k < 4; k++) {
      f.groove(m(53 + k * 2), 58 - k * 1.5, m(56 + k * 6), 20 + k * 3, s > 0 ? -0.16 : -0.12);
      f.groove(m(54 + k * 2), 58 - k * 1.5, m(57.4 + k * 6), 20 + k * 3, s > 0 ? 0.12 : 0.07);
    }
  });
  f.stroke(48, 15, 48, 28, STEEL, 0.95);
  // brass edging and a row of little arches cut along the neck
  f.stroke(26, 17, 70, 17, BRASS, 0.7, 2);
  for (let k = 0; k < 8; k++) f.dot(29 + k * 5.4, 20, SOOT, 0.2), f.dot(29 + k * 5.4, 21, FIRE, 0.5);
  if (stage < 2) {
    // the furnace door over its heart: a rose window in brass, coals behind it
    f.next();
    f.disc(48, 41, 14, BRASS, 0.3);
    f.ball(48, 41, 13.4, 13.4, BRASS, 0, 0.8);
    f.next();
    f.disc(48, 41, 10.4, FIRE, 0.3);
    f.disc(48, 42, 7.4, FIRE, 0.62);
    f.disc(48, 43, 4, FIRE, 0.95);
    f.next();
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + 0.39;
      f.stroke(48 + Math.cos(a) * 3, 41 + Math.sin(a) * 3, 48 + Math.cos(a) * 11, 41 + Math.sin(a) * 11, DARK, 0.75, 1.5);
      const b = a + 0.39;
      for (const d of [-0.22, 0, 0.22]) f.dot(48 + Math.cos(b + d) * (9.6 - Math.abs(d) * 6), 41 + Math.sin(b + d) * (9.6 - Math.abs(d) * 6), DARK, 0.6);
    }
    f.next();
    f.ball(48, 41, 3, 3, BRASS);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; f.dot(48 + Math.cos(a) * 12.4, 41 + Math.sin(a) * 12.4, BRASS, 0.98); }
  } else {
    // burst open from inside: petals of torn plate bent outward round the furnace
    f.next();
    f.poly([[29, 27], [40, 24], [47, 19], [58, 24], [70, 30], [68, 44], [72, 54], [60, 62], [48, 66], [36, 62], [25, 54], [28, 42]], SOOT, 0.4);
    f.next();
    f.poly([[34, 32], [46, 26], [60, 31], [65, 44], [60, 57], [47, 62], [35, 57], [31, 43]], FIRE, (x, y) => 0.92 - Math.hypot((x - 48) / 17, (y - 48) / 19) * 0.8 + (hash2(x >> 1, y >> 1, 9) - 0.5) * 0.18);
    for (let k = 0; k < 6; k++) f.stroke(32 + k * 6.4, 34, 34 + k * 5.6, 58, DARK, 0.5, 2.2); // the ribs of its frame, across the glow
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2 + 0.2, r0 = 19, len = 9 + hash2(k, 3) * 6, w = 0.24;
      const P = (an: number, r: number): V => [48 + Math.cos(an) * r, 43 + Math.sin(an) * r * 1.08];
      f.plate([P(a - w, r0), P(a, r0 - 5), P(a + w, r0), P(a + 0.1, r0 + len)], STEEL, 0.6);
      f.stroke(...P(a - w, r0), ...P(a, r0 - 5), FIRE, 0.7);
    }
  }
  // gorget: a tall collar the helm sits in
  f.plate([[31, 16], [35, 5], [48, 9], [61, 5], [65, 16], [48, 21]], DARK, 0.9, BRASS);
  // pauldrons: four lames each, the top one spiked and rimmed in brass
  both((m, s) => {
    for (let k = 3; k >= 0; k--) {
      const y = 11 + k * 7.4, x = 71 + k * 1.2;
      f.next();
      f.bias = s < 0 ? -0.06 : 0.02;
      f.ball(m(x + 9), y + 4, 15 - k * 1.5, 9.4 - k * 0.5, k ? STEEL : STEEL);
      f.stroke(m(x - 5 + k), y + 9.4, m(x + 20 - k), y + 9.4 - k * 0.2, k % 2 ? BRASS : DARK, 0.6);
      f.bias = 0;
    }
    f.next();
    for (const [x, y, dx, dy] of [[74, 5, 1, -7], [82, 6, 5, -9], [89, 10, 7, -6]]) f.limb(m(x), y + 3, m(x + dx), y + dy, 3, 0.4, BRASS);
    rivets(f, [[m(72), 12], [m(86), 16], [m(74), 21], [m(88), 24]]);
  });
  rivets(f, [[27, 24], [69, 24], [24, 46], [72, 46], [36, 57], [60, 57]]);
  // the belt, and the skull that buckles it
  f.plate([[23, 74], [73, 74], [74, 80], [48, 83], [22, 80]], BRASS, 0.9);
  f.next();
  f.ball(48, 77, 6, 5.6, BRASS);
  f.ball(48, 81.6, 3.8, 2.8, BRASS);
  for (const x of [45.4, 50.4]) f.disc(x, 77.4, 1.4, SOOT, 0.2), f.dot(x, 77.4, FIRE, 0.8);
  for (const x of [46, 48, 50]) f.dot(x, 82.6, SOOT, 0.3);
  if (stage >= 1) {
    crack(f, 32, 18, 9, 1);
    crack(f, 67, 24, 8, 2);
    crack(f, 57, 58, 5, 7);
  }
  return f.resolve({ rim: RIM, contour: 0.16 });
}

function helm(cracked: boolean): PixelCanvas {
  const f = new FormCanvas(S, S);
  // horns sweeping out and up, ringed with brass where they leave the steel
  both((m, s) => {
    f.next();
    f.bias = s < 0 ? -0.1 : 0;
    const h: V[] = [[64, 34], [74, 33], [83, 28], [88, 19], [88, 9], [84, 1]].map(([x, y]) => [m(x), y]);
    f.tube(h, 6.4, 0.8, STEEL);
    for (let k = 1; k < 5; k++) f.groove(h[k][0] - 4, h[k][1] - 4, h[k][0] + 4, h[k][1] + 4, -0.18);
    f.next();
    f.limb(m(68), 28, m(69), 40, 2.4, 2.4, BRASS);
    f.bias = 0;
  });
  // a plume of fire-red horsehair standing out of the crown
  for (let k = -3; k <= 3; k++) {
    f.next();
    f.tube([[48 + k * 1.4, 22], [48 + k * 3, 10 + Math.abs(k)], [48 + k * 5.6, 4 + Math.abs(k) * 2.4]], 2.6, 0.5, CLOTH);
  }
  // the skull of the helm, keeled, and the cheeks closing under it
  f.plate([[30, 34], [36, 22], [48, 16], [60, 22], [66, 34], [67, 48], [48, 50], [29, 48]], STEEL, 0.95);
  f.stroke(48, 17, 48, 40, STEEL, 0.98, 2);
  for (const d of [-1, 1]) for (let k = 0; k < 2; k++) f.groove(48 + d * (5 + k * 6), 20 + k * 3, 48 + d * (7 + k * 7), 38, -0.18);
  // the face: a death's head worked in the steel. Eye pits with the fire deep in them
  f.next();
  f.poly([[31, 40], [48, 44], [65, 40], [64, 53], [55, 56], [48, 50], [41, 56], [32, 53]], SOOT, 0.35);
  for (const d of [-1, 1]) {
    f.next();
    f.poly([[48 + d * 4, 50], [48 + d * 15, 45], [48 + d * 14, 50], [48 + d * 8, 52]], FIRE, 0.12);
    f.stroke(48 + d * 6, 49.4, 48 + d * 12, 47.6, FIRE, 0.5, 2);
    f.disc(48 + d * 8, 49, 1.4, FIRE, 0.98);
    f.stroke(48 + d * 3, 45.6, 48 + d * 16, 41, BRASS, 0.72, 2.4); // a brow of brass, drawn down
  }
  f.plate([[29, 50], [40, 57], [48, 53], [56, 57], [67, 50], [66, 66], [58, 76], [48, 79], [38, 76], [30, 66]], STEEL, 0.95, BRASS);
  f.next();
  f.poly([[48, 52], [51, 59], [45, 59]], SOOT, 0.3); // the nose
  // breaths like bared teeth, lit from inside
  for (let k = -3; k <= 3; k++) {
    const x = 48 + k * 3.6, y = 65 - Math.abs(k) * 0.7;
    f.stroke(x, y, x, y + 7 - Math.abs(k), SOOT, 0.3, 1.8);
    f.dot(x, y + 5 - Math.abs(k), FIRE, 0.7);
    f.dot(x, y + 3 - Math.abs(k), FIRE, 0.45);
  }
  rivets(f, [[33, 58], [62, 58], [36, 68], [59, 68], [33, 36], [62, 36]], BRASS);
  if (cracked) {
    crack(f, 56, 20, 8, 3);
    crack(f, 37, 54, 5, 4);
  }
  return f.resolve({ rim: RIM, contour: 0.16 });
}

/** A gauntlet reaching right: a flared cuff, the back of the hand, four armored fingers closing. */
function fist(cracked: boolean): PixelCanvas {
  const f = new FormCanvas(S, S);
  f.next();
  f.limb(2, 48, 20, 48, 13, 15, SOOT); // the empty sleeve, black inside
  // the thumb, under everything
  f.next();
  f.limb(44, 68, 60, 77, 7, 6, DARK);
  f.next();
  f.limb(60, 77, 73, 74, 6, 4.4, STEEL);
  // cuff
  f.plate([[5, 24], [24, 30], [24, 68], [5, 74], [9, 49]], STEEL, 0.95, BRASS);
  for (let k = 0; k < 5; k++) f.groove(9, 32 + k * 8.4, 23, 35 + k * 6.6, k % 2 ? -0.14 : 0.1);
  f.plate([[22, 28], [31, 27], [31, 71], [22, 70]], BRASS, 0.95);
  seam(f, [32, 30], [32, 68]);
  // the back of the hand: three lames
  for (let k = 0; k < 3; k++) {
    const x = 33 + k * 10;
    f.plate([[x, 25 + k], [x + 14, 23 + k * 2], [x + 15, 72 - k], [x, 73 - k]], k % 2 ? DARK : STEEL, 0.95);
  }
  // the fingers: two armored joints each, bent, ending in claws
  for (let i = 3; i >= 0; i--) {
    const y = 29.5 + i * 12, bend = 2 + i * 1.2;
    f.next();
    f.bias = -i * 0.03;
    f.limb(62, y, 76, y - 1.4, 6.4, 5.6, STEEL);
    f.next();
    f.limb(77, y - 1, 86, y + bend, 5.4, 4.4, DARK);
    f.limb(87, y + bend, 93, y + bend + 5, 3.4, 0.5, BRASS);
    f.bias = 0;
    f.stroke(76, y - 5, 77, y + 4, FIRE, 0.5); // fire at the joint
    f.next();
    f.ball(62, y, 5.6, 5.2, BRASS); // a spiked knuckle
    f.limb(63, y, 70, y - 2, 2.2, 0.4, BRASS);
  }
  rivets(f, [[36, 30], [36, 67], [46, 30], [46, 67]]);
  if (cracked) {
    crack(f, 42, 25, 11, 5);
    crack(f, 54, 30, 8, 6);
  }
  return f.resolve({ rim: RIM, contour: 0.16 });
}

function legs(kneel: boolean): PixelCanvas {
  const f = new FormCanvas(S, S);
  f.clipY = 94;
  for (const side of [0, 1]) {
    const x = side ? 66 : 30, d = side ? 1 : -1;
    f.bias = side ? 0 : -0.07;
    if (kneel) {
      // down on its shins: thigh forward and foreshortened, the poleyn on the floor in front
      f.next();
      f.limb(x - d * 2, 46, x + 3, 74, 13, 13, DARK);
      f.plate([[x - 11, 40], [x + 10, 40], [x + 14, 66], [x - 10, 68]], STEEL, 0.95, BRASS);
      f.next();
      f.limb(x - 10, 86, x + 14, 88, 9, 8, STEEL);
      f.next();
      f.ball(x + 4, 76, 13, 12, STEEL);
      f.stroke(x - 6, 81, x + 15, 81, BRASS, 0.7, 2);
      f.next();
      f.limb(x + 4, 74, x + 11, 66, 4, 0.5, BRASS);
    } else {
      f.next();
      f.limb(x, 2, x, 36, 13, 10.5, DARK); // mail under the plates
      f.plate([[x - 13, 0], [x + 13, 0], [x + 11, 32], [x, 37], [x - 11, 32]], STEEL, 0.95, BRASS); // cuisse
      for (const k of [-6, 0, 6]) f.groove(x + k, 4, x + k * 0.8, 30, k ? -0.14 : 0.16);
      seam(f, [x - 9, 39], [x + 9, 39]);
      // greave and sabaton: lames over the foot, a pointed toe
      f.next();
      f.limb(x, 52, x + d * 0.6, 82, 11, 9, STEEL);
      f.stroke(x + 1, 54, x + 2, 82, STEEL, 0.95);
      f.groove(x - 6, 54, x - 5, 82, -0.16);
      for (const y of [62, 78]) { f.next(); f.limb(x - 10, y, x + 11, y, 1.8, 1.8, BRASS); }
      for (let k = 0; k < 4; k++) {
        f.next();
        f.ball(x + d * (10 - k * 3.6), 90 + (k < 1 ? 1 : 0), 9.4 - k * 0.2, 6.4 + k * 0.7, k % 2 ? DARK : STEEL);
      }
      // the poleyn: a lion's worth of brass, winged at the side
      f.next();
      f.poly([[x + d * 6, 40], [x + d * 18, 36], [x + d * 14, 46], [x + d * 18, 54], [x + d * 6, 51]], BRASS, 0.45);
      f.next();
      f.ball(x, 45.6, 10.4, 9, STEEL);
      f.stroke(x - 9, 48, x + 9, 48, BRASS, 0.72, 2);
      f.limb(x, 45, x + 1.5, 38, 3, 0.5, BRASS);
    }
    f.bias = 0;
  }
  return f.resolve({ rim: RIM, contour: 0.16 });
}

/** The way in: a breach full of furnace light. */
function door(k: number): PixelCanvas {
  const p = new PixelCanvas(S, S);
  p.ellipse(48, 48, 16 + k, 21 + k, hex('#ff6a18', 70));
  p.ellipse(48, 48, 13 + k, 17 + k, hex('#ff9428', 130));
  p.ellipse(48, 49, 10, 14, hex('#ffd468', 210));
  p.ellipse(48, 51, 6 - k * 0.5, 9, hex('#fff8d0'));
  for (let i = 0; i < 9; i++) p.set(36 + ((i * 7 + k * 5) % 24), 28 + ((i * 11 + k * 9) % 32), hex('#ffe890'));
  return p;
}

/** The whole suit at half size, for the bestiary: every pixel the average of four. */
function whole(): PixelCanvas {
  const out = new PixelCanvas(S, S);
  const put = (src: PixelCanvas, dx: number, dy: number, hang = false, flip = false) => {
    for (let y = 0; y < S / 2; y++) for (let x = 0; x < S / 2; x++) {
      const four = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([i, j]) => {
        const u = flip ? S - 1 - (x * 2 + i) : x * 2 + i, v = y * 2 + j;
        return hang ? src.get(v, S - 1 - u) : src.get(u, v); // `hang` turns a gauntlet to point at the floor
      }).filter((c) => c[3] > 0);
      if (four.length > 1) out.set(dx + x, dy + y, [0, 1, 2, 3].map((i) => (i < 3 ? four.reduce((n, c) => n + c[i], 0) / four.length : 255)) as [number, number, number, number]);
    }
  };
  put(legs(false), 24, 48);
  put(torso(0), 24, 21);
  put(fist(false), 0, 42, true);
  put(fist(false), 48, 42, true, true);
  put(helm(false), 24, -8);
  return out;
}

export function buildColossusSheet(): SheetBuilder {
  const b = new SheetBuilder(S, S, S / 2, S / 2);
  b.add('torso', torso(0), torso(1), torso(2));
  b.add('helm', helm(false), helm(true));
  b.add('fist', fist(false), fist(true));
  b.add('legs', legs(false), legs(true));
  b.add('door', door(0), door(2));
  b.add('idle', whole());
  return b;
}
