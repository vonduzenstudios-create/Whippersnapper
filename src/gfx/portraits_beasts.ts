// The monsters that talk, painted for the dialogue box (0.37.0): the Ossuary Wyrm, Gnarlfang,
// the Sump Leviathan, the Hollow Colossus and Old Rimehide, matched to their sprites. Each
// takes `angry`, which opens its jaws or stokes its fire.
import { PixelCanvas, hex } from './pixel';
import { Ramp, V, ramp } from './form';
import { Painter, curve, noise, smoothstep } from './painter';
import { lock } from './face';
import { BONE, Wink } from './portraits_cast';

const INK = hex('#0c0812');
const HOLE = ramp('#0c0610', '#2a0c18', '#5a1420');
const FANG = ramp('#5a4044', '#b89c80', '#f0e2bc', '#fffdf0');
const EMBER = ramp('#7a1008', '#e84010', '#ffa028', '#ffec80', '#ffffff');
const GUM = ramp('#2a0412', '#5e0c20', '#9c2030', '#d8504c', '#ff9080');
const GOLD = ramp('#4a2410', '#94601c', '#d8a038', '#ffdc80', '#fffbdc');

/** Teeth set along a jawline: `len` long, leaning by `lean`, uneven like real ones. `down` is the way they point. */
function teeth(p: Painter, line: V[], n: number, len: number, down: 1 | -1, lean = 0.2, wide = 3) {
  const c = curve(line);
  for (let i = 0; i < n; i++) {
    const [x, y] = c[Math.round(((i + 0.5) / n) * (c.length - 1))], L = len * (0.62 + noise(i * 3.1 + n) * 0.55) * (i % 3 === 1 ? 1.25 : 1), w = wide * (0.75 + noise(i + 4) * 0.35);
    p.fill([[x - w / 2, y - down], [x - w / 2, y - down], [x + w / 2, y - down], [x + w / 2, y - down], [x + w * 0.24 + lean * L * 0.5, y + down * L * 0.6], [x + lean * L, y + down * L], [x + lean * L, y + down * L], [x - w * 0.26 + lean * L * 0.4, y + down * L * 0.5]], FANG, (px, py) => (Math.abs(py - y) < len * 0.2 ? 0.46 : 0.78) + (px - x) * 0.1);
  }
}
/** An eye that burns: a slit coal in a dark socket, its light spilling on what is round it. */
function coal(p: Painter, x: number, y: number, r: number, glow: number, slit = true) {
  p.ellipse(x, y, r, r * 0.9, EMBER, (px, py) => 0.95 - (Math.hypot(px - x, py - y) / r) * 0.6);
  if (slit) p.ellipse(x + r * 0.1, y, r * 0.2, r * 0.78, HOLE, 0);
  p.dotAt(x + r * 0.4, y - r * 0.4, Math.max(0.5, r * 0.18), EMBER, 1);
  p.tint(x, y, r * 3.4, r * 3, ramp('#ff5a18'), glow);
}

// ---------------------------------------------------------------- the Ossuary Wyrm

export function wyrm(face: string, o: Wink): PixelCanvas {
  const p = new Painter(96, 96), open = (face === 'angry') !== !!o.talk ? 11 : 2;
  const bone = (base: number) => (x: number, y: number) => base + (x - 50) * 0.004 - (y - 44) * 0.008;
  // its spine, coming up from below
  for (let i = 5; i >= 0; i--) {
    const x = 28 - i * 2.4 + Math.sin(i) * 2, y = 60 + i * 9;
    p.group(() => {
      p.fill([[x - 4, y - 5], [x - 4, y - 5], [x - 20, y - 12], [x - 20, y - 12], [x - 13, y + 1], [x - 5, y + 4]], BONE, 0.42); // the spike off its back
      p.ball(x, y, 11, 6.4, BONE, { base: 0.42, gain: 0.34 });
      p.crease([[x - 9, y + 2], [x, y + 4.4], [x + 9, y + 1]], 1.4, -0.24, [BONE]);
      p.fill([[x + 6, y - 2], [x + 6, y - 2], [x + 19, y + 3], [x + 24, y + 12], [x + 24, y + 12], [x + 15, y + 7], [x + 5, y + 4]], BONE, (px) => 0.5 - (px - x) * 0.008); // a rib
    }, { dx: -0.6, dy: 2, blur: 2.4, dark: 0.36 });
  }
  // the horns, the far one darker
  const horn = (pts: V[], w: number, dark: number) => p.group(() => p.strand(pts, (t) => w * (1 - t * 0.93) ** 0.8, BONE, (t, u) => 0.56 - dark + u * 0.22 - t * 0.1 + (Math.sin(t * 46) > 0.3 ? 0.06 : -0.08) - (Math.abs(u) > 0.8 ? 0.12 : 0)), { dx: 0, dy: 2, blur: 3, dark: 0.3 });
  horn([[48, 25], [36, 14], [22, 9], [10, 12]], 9, 0.2);
  // the lower jaw, hinged behind the eye
  p.group(() => {
    const T = (x: number, y: number): V => [x, y + open * ((x - 30) / 50)];
    p.fill([T(30, 52), T(42, 57), T(60, 60), T(78, 60), T(88, 57), T(88, 57), T(90, 63), T(80, 68), T(60, 69), T(42, 67), T(30, 61)], BONE, (x, y) => 0.5 + (x - 50) * 0.003 - (y - 60 - open * ((x - 30) / 50)) * 0.022);
    p.crease([T(36, 61), T(56, 65), T(80, 64)], 1.6, -0.18, [BONE]);
    teeth(p, [T(48, 59), T(62, 61.4), T(76, 61), T(87, 58.4)], 9, 6.4, -1, 0.14, 3.2);
  }, { dx: 0, dy: 2, blur: 3, dark: 0.3 });
  // the skull
  p.group(() => {
    p.fill([[24, 46], [27, 33], [36, 24], [48, 22], [57, 27], [68, 34], [80, 38], [90, 43], [93, 49], [91, 55], [84, 57], [70, 56], [56, 57], [46, 56], [38, 60], [28, 57]], BONE, bone(0.62));
    p.shade(46, 27, 12, 5, 0.18, [BONE], 0.1);
    p.shade(74, 39, 15, 4, 0.18, [BONE], 0.32); // light down the snout
    p.crease([[52, 50], [66, 51], [82, 51.6]], 3, -0.16, [BONE]);
    p.crease([[60, 32], [63, 40], [72, 43], [84, 45]], 1.4, -0.26, [BONE]);
    p.crease([[30, 36], [38, 33], [44, 28]], 1.2, -0.24, [BONE]);
    p.crease([[70, 37], [73, 41], [71, 46]], 0.8, -0.34, [BONE]); // old breaks
    p.crease([[73, 41], [77, 43]], 0.8, -0.3, [BONE]);
    // the opening behind the cheekbone, the nostril
    p.fill([[29, 47], [36, 44], [40, 49], [37, 55], [30, 54]], HOLE, (x) => 0.02 + (x - 28) * 0.02);
    p.fill([[80, 43], [86.4, 45.4], [87, 48.4], [81.6, 47]], HOLE, 0.05);
    p.crease([[38, 43.6], [44, 50], [58, 52]], 1.8, 0.22, [BONE]); // the cheekbone itself
    // the brow over the socket
    p.shade(50, 41, 11, 9, -0.26, [BONE]);
    p.fill([[42, 41], [46, 36], [54, 36], [60, 41], [56, 46.6], [47, 47]], HOLE, 0.05);
    coal(p, 52, 41.6, face === 'angry' ? 3.9 : 3.2, face === 'angry' ? 0.6 : 0.42);
    p.strand([[40, 39.4], [47, 33.6], [56, 34.6], [63, 41]], 3, BONE, (t, u) => 0.8 - t * 0.2 + u * 0.16);
    teeth(p, [[50, 56], [62, 56], [76, 56.6], [90, 55]], 11, 7.4, 1, 0.1, 3.4);
  }, { dx: -1, dy: 3, blur: 4, dark: 0.42 });
  for (const [x, y, ex, ey] of [[30, 40, 14, 40], [28, 48, 12, 53], [34, 31, 21, 25]]) p.group(() => p.fill([[x, y - 2.6], [x, y - 2.6], [ex, ey], [ex, ey], [x - 1, y + 3]], BONE, (_x, py) => 0.56 - (py - y) * 0.08), { dx: 0, dy: 1.4, blur: 2, dark: 0.3 }); // spines at the jaw
  horn([[42, 29], [30, 19], [15, 17], [2, 24]], 10.6, 0);
  return p.resolve({ rim: hex('#ff9a70'), ink: INK });
}

// ---------------------------------------------------------------- Gnarlfang

const FLESH = ramp('#22040e', '#4c0c18', '#841c22', '#b83c34', '#de6c50', '#fca880', '#ffdcb4');
const IRON = ramp('#0e101c', '#262a3c', '#484e64', '#767e96', '#aab4c8', '#e4ecf8');
const MANE = ramp('#0e060c', '#24101a', '#442030', '#6c3a44', '#a06a66');

export function hound(face: string, o: Wink): PixelCanvas {
  const p = new Painter(96, 96), open = (face === 'angry') !== !!o.talk ? 1 : 0.24;
  /** One flayed head, looking right. `k` = its size, `blind` = the one whose eyes were put out. */
  const headAt = (ox: number, oy: number, k: number, dark: number, blind: boolean) => {
    const T = (x: number, y: number): V => [ox + x * k, oy + y * k], M = (pts: V[]) => pts.map(([x, y]) => T(x, y));
    const jaw = (x: number, y: number): V => T(x, y + open * 13 * Math.max(0, (x + 6) / 34)), F = [FLESH];
    p.group(() => {
      // ears, laid back
      for (const [dx, d] of [[5, 0.16], [0, 0]]) {
        p.fill(M([[-10 + dx, -10], [-10 + dx, -10], [-19 + dx, -20], [-30 + dx, -23], [-30 + dx, -23], [-24 + dx, -11], [-15 + dx, -4]]), FLESH, 0.44 - dark - d);
        p.crease(M([[-13 + dx, -9], [-20 + dx, -16], [-27 + dx, -21]]), 1.8 * k, -0.24, F);
      }
      // lower jaw and the mouth behind it
      p.fill([T(-8, 4), T(20, 2), T(29, 4), jaw(27, 6), jaw(6, 9), T(-6, 12)], GUM, (_x, y) => 0.12 + (y - oy) * 0.006);
      p.fill([T(-14, 6), jaw(0, 9.6), jaw(16, 9.4), jaw(27, 7), jaw(29, 9), jaw(26, 13.6), jaw(12, 17), jaw(-4, 17), T(-16, 13)], FLESH, (x, y) => 0.4 - dark + (x - ox) * 0.003 - (y - oy - 10 * k) * 0.006);
      p.strand([jaw(2, 10), jaw(14, 10), jaw(27, 7.6)], 1.8 * k, GUM, 0.62);
      teeth(p, [jaw(3, 9), jaw(14, 9), jaw(26, 7)], 7, 6 * k, -1, 0.1, 3 * k);
      if (open > 0.6) p.strand([T(-2, 9), jaw(10, 6), jaw(20, 4), jaw(25, 6)], (t) => k * (6 - t * 2.6), GUM, (_t, u) => 0.8 + u * 0.14); // tongue
      // skull and muzzle
      p.fill(M([[-20, 2], [-19, -8], [-11, -14], [-1, -14.6], [7, -9], [18, -6], [28, -5.6], [32, -2], [31, 3], [24, 5.6], [12, 6], [2, 8], [-4, 13], [-14, 14]]), FLESH, (x, y) => 0.58 - dark + (x - ox) * 0.003 - (y - oy) * 0.012);
      // the bare muscle: cords running from the temple to the jaw and down the muzzle
      for (let i = 0; i < 6; i++) p.crease(M([[-17 + i * 3, -9 - i * 0.7], [-13 + i * 2.7, 0], [-13 + i * 2.4, 11 - i * 0.6]]), 1.1 * k, i % 2 ? 0.16 : -0.2, F);
      for (let i = 0; i < 4; i++) p.crease(M([[4, -6 + i * 3], [15, -3.4 + i * 2.2], [27, -3 + i * 2]]), 0.9 * k, i % 2 ? 0.14 : -0.2, F);
      for (let i = 0; i < 4; i++) p.crease(M([[12 + i * 4, -7], [13.6 + i * 4, -3.6]]), 0.9 * k, -0.26 * open - 0.06, F); // the snarl wrinkling it
      p.shade(...T(18, -5.6), 12 * k, 3 * k, 0.2, F, 0.12);
      p.shade(...T(-6, -12), 9 * k, 4 * k, 0.16, F);
      p.fill(M([[27.4, -6.4], [32.4, -5], [33, -1], [29, -0.6]]), MANE, (x, y) => 0.2 + (x - ox - 28 * k) * 0.05 - (y - oy + 4 * k) * 0.06); // nose
      p.strand(M([[2, 7], [12, 5.6], [22, 5.4], [30, 3]]), 1.6 * k, GUM, 0.6);
      teeth(p, M([[5, 6], [16, 5.4], [29, 3.4]]), 8, 6.6 * k, 1, 0.06, 3.1 * k);
      // eyes
      p.shade(...T(3, -6), 7 * k, 5.4 * k, -0.3, F);
      if (blind) {
        p.strand(M([[-3, -7], [3, -4.6], [8, -5.4]]), 1.8 * k, GUM, 0.2);
        for (let i = 0; i < 4; i++) p.strand(M([[-2 + i * 2.8, -8.4], [-1.4 + i * 2.8, -2.6]]), 0.8 * k, MANE, 0.1); // sewn shut
        p.crease(M([[-5, -14], [2, -6], [5, 3]]), 1.3 * k, 0.3, F); // the scar that did it
      } else {
        p.fill(M([[-2.6, -8], [4, -8.6], [8.6, -4], [2, -3]]), HOLE, 0.05);
        coal(p, ...T(3.6, -5.8), 2.6 * k, 0.4);
      }
      p.strand(M([[-6, -10.6], [2, -10.4], [9.6, -5.4]]), 2.8 * k, FLESH, (t, u) => 0.7 - dark + u * 0.2 - t * 0.1); // a heavy brow
    }, { dx: -1, dy: 3, blur: 4, dark: 0.4 });
  };
  // shoulders: raw muscle, bone spurs, the torn mane between the necks
  p.fill([[0, 101], [3, 74], [14, 60], [32, 54], [52, 60], [62, 74], [70, 101], [70, 101]], FLESH, (x, y) => 0.42 + (x - 30) * 0.004 - (y - 70) * 0.006);
  for (let i = 0; i < 9; i++) p.crease([[6 + i * 6.4, 64 + Math.abs(i - 4) * 3], [10 + i * 6, 82], [8 + i * 7, 100]], 2, i % 2 ? 0.16 : -0.24, [FLESH]);
  for (const [x, y, h] of [[4, 72, 15], [11, 62, 19], [20, 56, 21], [30, 53, 17]]) p.group(() => p.fill([[x - 3.4, y + 3], [x - 3.4, y + 3], [x - h * 0.5, y - h * 0.55], [x - h * 0.42, y - h], [x - h * 0.42, y - h], [x + 1, y - h * 0.4], [x + 3.6, y + 2], [x + 3.6, y + 2]], BONE, (px, py) => 0.6 + (px - x) * 0.04 + (y - py) * 0.006), { dx: 0, dy: 1.6, blur: 2, dark: 0.34 });
  p.strand([[42, 50], [36, 58], [30, 72]], (t) => 17 + t * 8, FLESH, (t, u) => 0.36 + u * 0.16 + Math.sin(u * 9) * 0.07 - t * 0.04); // the far neck
  headAt(47, 25, 0.88, 0.1, true);
  p.group(() => p.strand([[55, 62], [44, 74], [36, 92]], (t) => 22 + t * 12, FLESH, (t, u) => 0.44 + u * 0.18 + Math.sin(u * 10) * 0.08 - t * 0.04), { dx: -1, dy: 2, blur: 3, dark: 0.3 });
  // the iron collar and what is left of its chain
  p.group(() => {
    p.strand([[27, 77], [40, 86], [56, 88], [66, 83]], 8, IRON, (t, u) => 0.4 + t * 0.2 - u * 0.2 + Math.exp(-(((u + 0.3) / 0.16) ** 2)) * 0.24);
    for (const [x, y] of [[33, 82], [44, 87], [56, 88.4]]) p.fill([[x - 2.6, y + 1], [x - 2.6, y + 1], [x + 1, y + 11], [x + 1, y + 11], [x + 2.8, y], [x + 2.8, y]], IRON, (px) => 0.66 + (px - x) * 0.1);
  }, { dx: -0.6, dy: 2, blur: 2.4, dark: 0.4 });
  headAt(59, 57, 1.08, 0, false);
  return p.resolve({ rim: hex('#ff8a50'), ink: INK });
}

// ---------------------------------------------------------------- the Sump Leviathan

const EEL = ramp('#04141e', '#0a2c3a', '#14525e', '#268488', '#4cb4ac', '#90e0cc', '#dcfcec');
const BELLY = ramp('#1c3438', '#48685e', '#84a07e', '#bccca0', '#e6ecc8', '#fffff0');
const FIN = ramp('#04202c', '#0a4a58', '#1a8088', '#48bcb0', '#a0f0d4');
const MILK = ramp('#486a74', '#94b4b4', '#d4e8dc', '#ffffff');

export function leviathan(face: string, o: Wink): PixelCanvas {
  const p = new Painter(96, 96), open = (face === 'angry') !== !!o.talk ? 12 : 3;
  // the crest and cheek fins, webbed between spines
  const fin = (root: V, tips: V[], dark: number) => p.group(() => {
    const pts: V[] = [root, root];
    tips.forEach((t, i) => {
      pts.push(t, t);
      const n = tips[i + 1];
      if (n) pts.push([(t[0] + n[0]) * 0.36 + root[0] * 0.28, (t[1] + n[1]) * 0.36 + root[1] * 0.28]);
    });
    p.fill(pts, FIN, (x, y) => 0.5 - dark + Math.hypot(x - root[0], y - root[1]) * 0.006 + Math.sin(Math.atan2(y - root[1], x - root[0]) * 26) * 0.06);
    for (const t of tips) p.strand([root, t], (k) => 2 * (1 - k * 0.7), FIN, (_k, u) => 0.74 - dark + u * 0.16);
  }, { dx: 0, dy: 2, blur: 3, dark: 0.3 });
  fin([44, 28], [[60, 8], [48, 3], [33, 4], [19, 9], [10, 19]], 0.1);
  p.fill([[0, 101], [0, 46], [12, 30], [30, 26], [46, 40], [50, 70], [48, 101], [48, 101]], EEL, (x, y) => 0.42 + (x - 24) * 0.008 - (y - 56) * 0.004);
  p.fill([[20, 101], [26, 84], [38, 70], [58, 68], [51, 80], [47, 101], [47, 101]], BELLY, (x) => 0.4 + (x - 30) * 0.012);
  for (let i = 0; i < 6; i++) p.crease([[24 + i * 1.6, 98 - i * 5], [36, 96 - i * 5], [50, 90 - i * 4]], 1.2, -0.22, [BELLY]);
  for (let j = 0; j < 9; j++) for (let i = 0; i < 7; i++) p.crease([[2 + i * 6 + (j % 2) * 3, 42 + j * 6.6], [5 + i * 6 + (j % 2) * 3, 45 + j * 6.6], [8 + i * 6 + (j % 2) * 3, 42 + j * 6.6]], 0.9, -0.2, [EEL]); // scales
  fin([30, 58], [[10, 40], [2, 52], [1, 66], [7, 78], [18, 86]], 0);
  // lower jaw, pale, with the mouth behind it
  p.group(() => {
    const T = (x: number, y: number): V => [x, y + open * Math.max(0, (x - 30) / 48)];
    p.fill([[32, 50], [80, 50], [90, 52], T(86, 58), T(58, 62), [34, 64]], GUM, (_x, y) => 0.12 + (y - 50) * 0.018);
    if (open > 6) p.strand([[40, 62], [58, 64], [74, 65]], (t) => 7 - t * 4, GUM, (_t, u) => 0.66 + u * 0.16);
    p.fill([T(28, 58), T(44, 64), T(64, 65), T(80, 61.6), T(89, 57), T(89, 57), T(91, 61.6), T(84, 69), T(66, 74), T(46, 75), T(30, 72)], BELLY, (x, y) => 0.6 + (x - 56) * 0.003 - (y - 64 - open * ((x - 30) / 48)) * 0.024);
    p.strand([T(42, 63), T(64, 65), T(80, 61.6), T(88.6, 57.4)], 2, GUM, 0.55);
    teeth(p, [T(46, 62.6), T(64, 63.8), T(79, 60.4), T(88, 56.6)], 8, 8.4, -1, 0.08, 3.6);
    for (const [x, y, d] of [[70, 73, 0], [62, 75, 3], [78, 69, -2]]) p.strand([T(x, y), T(x + 3, y + 9), T(x - 1 + d, y + 16), T(x + 4 + d, y + 22)], (t) => 1.8 * (1 - t * 0.7), FIN, (t) => 0.5 + t * 0.2); // barbels
  }, { dx: 0, dy: 3, blur: 3, dark: 0.34 });
  // gills, red and torn
  for (let i = 0; i < 4; i++) p.strand([[31 - i * 4.4, 47 + i], [27.6 - i * 4.4, 56 + i], [31 - i * 4.4, 66 - i]], (t) => 2.6 * Math.sin(t * Math.PI) + 0.4, GUM, (_t, u) => 0.36 + u * 0.3);
  // the upper head: long and flat, a heavy ridge over a blind eye
  p.group(() => {
    p.fill([[24, 50], [26, 34], [38, 24], [52, 24], [66, 31], [80, 36], [91, 41], [94.6, 47], [92, 53], [82, 54.6], [66, 55], [50, 57], [38, 61], [28, 60]], EEL, (x, y) => 0.6 + (x - 56) * 0.003 - (y - 40) * 0.012);
    p.fill([[36, 60.6], [50, 55], [66, 52.6], [84, 51.4], [94, 47.6], [92, 53], [82, 54.8], [66, 55.4], [50, 57.4]], BELLY, 0.5);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) p.crease([[30 + i * 7 + (j % 2) * 3.5, 30 + j * 6 + i * 1.2], [33 + i * 7 + (j % 2) * 3.5, 32.6 + j * 6 + i * 1.2], [36 + i * 7 + (j % 2) * 3.5, 30 + j * 6 + i * 1.2]], 0.8, -0.16, [EEL]);
    p.shade(76, 38, 18, 4, 0.22, [EEL], 0.34);
    p.shade(44, 27, 13, 5, 0.18, [EEL]);
    p.fill([[84, 42.4], [89, 43.4], [89.4, 46], [85.4, 45]], HOLE, 0.05);
    p.shade(54, 41, 11, 9, -0.24, [EEL]);
    p.ellipse(54, 41, 6, 5.2, MILK, (x, y) => 0.5 + (x - 54) * 0.05 - (y - 41) * 0.09); // milk-white, no pupil
    p.ellipse(53, 42, 2.4, 2.2, MILK, 0.34);
    p.dotAt(56.6, 38.6, 1.1, MILK, 1);
    p.strand([[44, 39], [51, 34], [59, 35], [66, 41]], 3.4, EEL, (t, u) => 0.7 - t * 0.14 + u * 0.2);
    p.crease([[47, 28], [54, 38], [58, 50]], 1.5, 0.36, [EEL, MILK]); // the harpoon's scar through it
    p.crease([[48.6, 28], [55.6, 38], [59.6, 50]], 0.9, -0.34, [EEL, MILK]);
    p.strand([[40, 60], [52, 56.6], [68, 54.6], [84, 53.6], [92.4, 50.6]], 1.8, GUM, 0.55);
    teeth(p, [[46, 57.4], [60, 55], [76, 54], [91, 51]], 10, 9.4, 1, 0.04, 3.6);
  }, { dx: -1, dy: 3, blur: 4, dark: 0.4 });
  // a broken harpoon still in its crown
  p.group(() => {
    p.strand([[38, 30], [29, 16], [24, 7]], 2.2, BONE, (_t, u) => 0.4 + u * 0.2);
    p.strand([[39.6, 32], [35.6, 25.6]], 3, IRON, (_t, u) => 0.6 + u * 0.3);
  }, { dx: 0.6, dy: 1.6, blur: 2, dark: 0.34 });
  return p.resolve({ rim: hex('#7af0e0'), ink: hex('#040c14') });
}

// ---------------------------------------------------------------- the Hollow Colossus

const PLATE = ramp('#0c0e18', '#1e2232', '#383e54', '#5c647e', '#8a94ae', '#c0cadc', '#f4f8ff');
const HORN = ramp('#1e2230', '#3c4458', '#667088', '#98a4ba', '#d0d8e6', '#ffffff');

export function colossus(face: string, o: Wink): PixelCanvas {
  const p = new Painter(96, 96), angry = face === 'angry', heat = angry !== !!o.talk ? 1 : 0.55;
  const steel = (cx: number, r: number, base: number) => (x: number, y: number) => {
    const u = (x - cx) / r;
    return base + u * 0.2 + Math.exp(-(((u - 0.42) / 0.14) ** 2)) * 0.26 - Math.exp(-(((u + 0.2) / 0.3) ** 2)) * 0.08 + (u < -0.86 ? 0.12 : 0) - (y - 50) * 0.003;
  };
  // pauldrons like towers, spiked and banded in gold
  for (const s of [-1, 1]) p.group(() => {
    const X = (x: number) => 48 + s * x;
    for (const [x, y] of [[24, 62], [33, 64], [41, 71]]) p.fill([[X(x - 3), y + 3], [X(x - 3), y + 3], [X(x + 3), y - 11], [X(x + 3), y - 11], [X(x + 4), y + 4], [X(x + 4), y + 4]], GOLD, (px) => 0.6 + (px - X(x)) * 0.07);
    p.fill([[X(14), 101], [X(14), 80], [X(20), 66], [X(32), 63], [X(43), 71], [X(47), 86], [X(47), 101], [X(47), 101]], PLATE, (x, y) => 0.44 + s * 0.03 + Math.exp(-(((Math.hypot(x - X(26), (y - 92)) - 22) / 3.4) ** 2)) * 0.3 - smoothstep(72, 100, y) * 0.16);
    p.strand([[X(13), 86], [X(24), 80], [X(36), 81], [X(47), 89]], 2.6, GOLD, (_t, u) => 0.55 - u * 0.24);
    for (const [x, y] of [[20, 87.4], [30, 85.6], [40, 89]]) p.ball(X(x), y, 1.5, 1.5, PLATE, { base: 0.6 }), p.shade(X(x), y + 2, 2, 1.4, -0.24, [PLATE]);
  }, { dx: -s * 0.6, dy: 2, blur: 3, dark: 0.34 });
  p.fill([[34, 70], [62, 70], [68, 84], [66, 101], [66, 101], [30, 101], [30, 101], [28, 84]], PLATE, 0.16);
  for (let i = 0; i < 4; i++) p.strand([[31, 78 + i * 6], [48, 82 + i * 6], [65, 78 + i * 6]], 3.6, PLATE, (t, u) => 0.3 + t * 0.2 - u * 0.2); // the gorget
  // horns: a bull's, ringed
  for (const s of [-1, 1]) p.group(() => p.strand([[48 + s * 17, 32], [48 + s * 30, 31], [48 + s * 41, 22], [48 + s * 40, 5]], (t) => 11.4 * (1 - t * 0.94) ** 0.75, HORN, (t, u) => 0.52 - u * s * 0.22 + s * 0.05 + (Math.sin(t * 40) > 0.5 ? -0.12 : 0.03) - t * 0.04), { dx: 0, dy: 2, blur: 3, dark: 0.3 });
  // the helm
  p.group(() => {
    p.fill([[27, 60], [25, 38], [30, 22], [48, 13], [66, 22], [71, 38], [69, 60], [62, 74], [62, 74], [48, 82], [48, 82], [34, 74], [34, 74]], PLATE, steel(48, 23, 0.44));
    // the dark inside, and the fire in it
    p.fill([[29, 41], [44, 46], [48, 45], [52, 46], [67, 41], [67, 41], [66, 50], [54, 54], [48, 52], [42, 54], [30, 50], [30, 50]], HOLE, 0.05);
    for (const s of [-1, 1]) {
      const X = (x: number) => 48 + s * x;
      p.fill([[X(4.6), 49.6], [X(4.6), 49.6], [X(11), 45.6 - heat], [X(17), 43.4 - heat], [X(17), 43.4 - heat], [X(15.4), 48.6], [X(9), 51]], EMBER, (x, y) => 0.3 + heat * 0.55 - Math.hypot((x - X(10.4)) / 7, (y - 47.4) / 3.4) * 0.34);
      p.tint(X(11), 48, 15, 10, ramp('#ff6a18'), 0.24 + heat * 0.34, [PLATE, GOLD]);
      // cheek plates, vented
      for (let i = 0; i < 4; i++) {
        const x = X(5.6 + i * 3.4), y0 = 59 - i * 0.6, y1 = 73 - i * 2.6;
        p.strand([[x, y0], [x - s * 0.6, y1]], 1.7, HOLE, (t) => (heat > 0.8 ? 0.95 - t * 0.6 : 0.2));
        if (angry) p.strand([[x, y0 + 1], [x - s * 0.4, y0 + 8]], 0.8, EMBER, (t) => 0.6 - t * 0.5);
        p.crease([[x + 1.4, y0], [x + 1.2, y1]], 0.8, 0.24, [PLATE]);
      }
      p.strand([[X(1), 45], [X(10), 43], [X(20), 37.6]], 3.8, PLATE, (t, u) => 0.66 + s * 0.05 - u * s * 0.22 - t * 0.04); // an angry brow of steel
      for (const [x, y] of [[20.4, 55], [18.6, 64]]) p.ball(X(x), y, 1.3, 1.3, GOLD);
    }
    p.crease([[48, 54], [48, 80]], 1.2, 0.3, [PLATE]);
    p.fill([[45, 15], [45, 15], [51, 15], [51, 15], [51.6, 44], [48, 55], [48, 55], [44.4, 44]], GOLD, (x, y) => 0.5 + (x - 48) * 0.1 - (y - 34) * 0.005); // the nasal
    p.strand([[26.4, 35], [37, 30.6], [48, 29], [59, 30.6], [69.8, 35]], 3, GOLD, (t, u) => 0.4 + t * 0.3 - u * 0.24);
    for (let i = 0; i < 5; i++) p.dotAt(30.6 + i * 8.7, 32.6 - Math.sin((i / 4) * Math.PI) * 3.2, 0.9, PLATE, 0.2);
    // dents and a crack from an old war
    p.crease([[58, 17], [60, 23], [57.6, 27]], 0.9, -0.4, [PLATE]);
    p.crease([[35, 20], [39, 24]], 1.6, -0.2, [PLATE]);
  }, { dx: 0, dy: 3, blur: 4, dark: 0.44 });
  // a stub of red plume
  p.group(() => { for (let i = 0; i < 5; i++) lock(p, GUM, [[48, 16], [47 - i * 3, 8 - i * 0.6], [43 - i * 5, 5 + i * 1.6]], 4, i, () => 0.62, { root: 0.8 }); });
  return p.resolve({ rim: hex('#9cb4e0'), ink: INK });
}

// ---------------------------------------------------------------- Old Rimehide

const FUR = ramp('#1e2c54', '#40588c', '#6c88bc', '#9cb8e0', '#c8dcf4', '#eaf4ff', '#ffffff');
const HIDE = ramp('#08122e', '#142a5c', '#244a90', '#3e74c0', '#70a8e4', '#b4dcfa');
const RAM = ramp('#241810', '#4c3824', '#7c6040', '#ac8c60', '#d8bc8a', '#f8e8bc');

export function yeti(face: string, o: Wink): PixelCanvas {
  const p = new Painter(96, 96), angry = face === 'angry', open = angry !== !!o.talk ? 1 : 0;
  /** Shaggy tufts: rows of locks laid over each other from the bottom up. */
  const shag = (rows: number, row: (r: number, u: number) => { x: number; y: number; a: number; len: number } | null, n: number, w: number, base: number) => {
    for (let r = 0; r < rows; r++) p.group(() => {
      for (let i = 0; i < n; i++) {
        const q = row(r, (i + (r % 2) * 0.5) / n);
        if (!q) continue;
        const { x, y, len } = q, a = q.a + (noise(i * 3 + r * 17) - 0.5) * 0.5, c = Math.cos(a), s = Math.sin(a);
        lock(p, FUR, [[x, y], [x + c * len * 0.5 - s * 1.4, y + s * len * 0.5 + c * 1.4], [x + c * len, y + s * len]], w, i + r * 31, (px, py) => base + (px - 48) * 0.004 - (py - 50) * 0.003 + r * 0.02, { root: 0.8 });
      }
    }, { dx: -0.4, dy: 2, blur: 2, dark: 0.26 });
  };
  p.fill([[2, 101], [4, 72], [18, 58], [48, 54], [78, 58], [92, 72], [94, 101], [94, 101]], FUR, 0.3);
  shag(7, (r, u) => { const x = 3 + u * 92, y = 96 - r * 8; return y < 52 + ((x - 48) / 46) ** 2 * 18 ? null : { x, y, a: Math.PI / 2 + (x - 48) * 0.012, len: 14 }; }, 13, 8, 0.52);
  // horns: a ram's, curled right round, ridged
  for (const s of [-1, 1]) p.group(() => {
    const X = (x: number) => 48 + s * x;
    p.strand([[X(12), 24], [X(24), 10], [X(39), 13], [X(43), 28], [X(36), 41], [X(26), 38], [X(27), 29]], (t) => 14 * (1 - t * 0.82), RAM, (t, u) => 0.54 - u * s * 0.2 + s * 0.05 + (Math.sin(t * 66) > 0.25 ? 0.07 : -0.13) - u * u * 0.14 - t * 0.06);
  }, { dx: 0, dy: 2, blur: 3, dark: 0.36 });
  // the ruff round his head, then the face, blue and hairless
  p.fill([[48, 12], [66, 18], [74, 36], [70, 58], [58, 74], [48, 78], [38, 74], [26, 58], [22, 36], [30, 18]], FUR, 0.42);
  p.group(() => {
    for (let k = 0; k < 2; k++) for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2 + k * 0.13, rx = 23 - k * 4, ry = 28 - k * 4, x = 48 + Math.cos(a) * rx, y = 44 + Math.sin(a) * ry;
      if (Math.sin(a) < -0.7) continue;
      lock(p, FUR, [[x, y], [x + Math.cos(a) * 5, y + Math.sin(a) * 5 + 2], [x + Math.cos(a) * 9, y + Math.sin(a) * 8 + 7]], 8, i + k * 40, (px, py) => 0.62 + (px - 48) * 0.006 - (py - 44) * 0.003, { root: 0.8 });
    }
  }, { dx: 0, dy: 2, blur: 3, dark: 0.3 });
  p.group(() => {
    p.fill([[30, 34], [38, 25], [48, 24], [58, 25], [66, 34], [67, 46], [62, 58], [55, 66 + open * 3], [48, 68 + open * 3], [41, 66 + open * 3], [34, 58], [29, 46]], HIDE, (x, y) => 0.54 + (x - 48) * 0.009 - (y - 44) * 0.007);
    const H = [HIDE];
    for (const s of [-1, 1]) {
      const X = (x: number) => 48 + s * x;
      p.shade(X(9.4), 41, 8, 5.4, -0.36, H);
      p.fill([[X(4), 42.6], [X(4), 42.6], [X(9), 39.4], [X(15), 38.6], [X(14), 43], [X(9), 44.6]], HOLE, 0.05);
      coal(p, X(9.6), 41.6, angry ? 2.7 : 2.2, angry ? 0.5 : 0.34, false);
      p.shade(X(12), 49.6, 6, 3.6, 0.2, H, s * 0.4); // cheekbones
      p.crease([[X(5), 49], [X(9), 54], [X(9.6), 60]], 1.5, -0.24, H);
      for (let i = 0; i < 3; i++) p.crease([[X(12), 47 + i * 2.6], [X(17), 45.6 + i * 3]], 0.7, -0.2, H);
      // the brow, a shelf of bone with frost on it
      p.strand([[X(1.4), 39.4 + (angry ? 1 : 0)], [X(8), 35.6], [X(17.6), 34]], 5, HIDE, (t, u) => 0.66 + s * 0.06 - u * s * 0.24 - t * 0.06);
      p.strand([[X(4), 34.4], [X(10), 32], [X(17), 31.4]], 2, FUR, 0.9);
    }
    // a broad flat nose
    p.fill([[45, 41], [51, 41], [55, 49], [52, 52], [44, 52], [41, 49]], HIDE, (x, y) => 0.64 + (x - 48) * 0.02 - (y - 46) * 0.016);
    for (const s of [-1, 1]) p.ellipse(48 + s * 3.4, 50.4, 1.9, 1.3, HOLE, 0.05);
    p.crease([[41, 53], [48, 53.6], [55, 53]], 1.2, -0.3, H);
    // the mouth: an underbite with two tusks
    if (open) {
      p.fill([[37, 58], [42, 55], [54, 55], [59, 58], [57, 66], [48, 69], [39, 66]], GUM, (_x, y) => 0.08 + (y - 56) * 0.045);
      p.within([GUM], () => p.ellipse(48, 67, 6, 3.4, GUM, 0.78));
      teeth(p, [[40, 56.4], [48, 55.4], [56, 56.4]], 6, 3.6, 1, 0, 2.6);
    } else p.strand([[37, 60], [43, 58.4], [53, 58.4], [59, 60]], 1.6, HOLE, 0.05);
    for (const s of [-1, 1]) p.fill([[48 + s * 6.4, 62 + open * 4], [48 + s * 6.4, 62 + open * 4], [48 + s * 7.6, 55], [48 + s * 9.4, 51.6], [48 + s * 9.4, 51.6], [48 + s * 11.4, 57], [48 + s * 10.6, 62 + open * 3], [48 + s * 10.6, 62 + open * 3]], FANG, (x) => 0.7 + (x - 48 - s * 9) * 0.09);
    p.strand([[38, 63 + open * 3], [48, 65 + open * 4], [58, 63 + open * 3]], 2, HIDE, 0.74);
  }, { dx: -0.6, dy: 3, blur: 4, dark: 0.36 });
  // forelock and beard, tipped with ice
  p.group(() => {
    for (let i = 0; i < 9; i++) lock(p, FUR, [[48 + (i - 4) * 2.4, 13 + Math.abs(i - 4)], [48 + (i - 4) * 4, 21], [48 + (i - 4) * 4.4 + Math.sin(i * 2) * 1.4, 32 - Math.abs(i - 4) * 0.8]], 6.4, i, (x, y) => 0.74 + (x - 48) * 0.008 - (y - 20) * 0.004, { root: 0.7 });
  }, { dx: -0.4, dy: 2, blur: 2.4, dark: 0.34 });
  p.group(() => {
    for (let i = 0; i < 11; i++) {
      const u = i / 10 - 0.5, y = 70 + open * 3 - Math.abs(u) * 14;
      lock(p, FUR, [[48 + u * 30, y], [48 + u * 33, y + 9], [48 + u * 26 + Math.sin(i * 1.9) * 2, y + 21 - Math.abs(u) * 6]], 6.6, i + 60, (x, py) => 0.72 + (x - 48) * 0.006 - (py - 76) * 0.004, { root: 0.7 });
    }
  }, { dx: -0.4, dy: 2, blur: 2.4, dark: 0.32 });
  return p.resolve({ rim: hex('#a8d8ff'), ink: hex('#0a1024') });
}
