// The rest of the talking cast with human faces, painted for the dialogue box (0.37.0):
// Pell the ghost scholar, the Bell-Mother, Ysolde the Stone Bride, and the Head Archivist,
// who has only a skull. The faces come from face.ts; each one's hair, dress and trappings
// are drawn here, matched to their sprites.
import { PixelCanvas, hex } from './pixel';
import { Ramp, V, made, ramp } from './form';
import { Painter, curve, noise, smoothstep } from './painter';
import { Features, MOODS, dome, features, head, lock, neck } from './face';

export interface Wink { blink?: boolean; talk?: boolean }
const INK = hex('#0c0812');
const GOLD = ramp('#4a2410', '#94601c', '#d8a038', '#ffdc80', '#fffbdc');
const TEETH = ramp('#6a5a5c', '#c8bcae', '#f6efdc', '#ffffff');

/** A pointed plume from `a` to `b`: a shaft of light down the middle, notched along its edges. */
export function plume(p: Painter, r: Ramp, pts: V[], w: number, seed: number, dark = 0, tip?: Ramp) {
  const shape = (t: number) => w * (t < 0.45 ? 0.5 + 0.5 * Math.sin((t / 0.45) * Math.PI * 0.5) : 1 - ((t - 0.45) / 0.55) ** 1.8) * (noise(Math.floor(t * 9) + seed * 13) > 0.8 ? 0.8 : 1);
  const lit = (t: number, u: number) => 0.4 + u * 0.14 + t * 0.14 - dark + (Math.abs(u) < 0.16 ? 0.24 : 0) - (Math.sin(t * w * 5 + Math.abs(u) * 5) > 0.5 ? 0.1 : 0);
  p.strand(pts, shape, r, lit);
  if (tip) {
    const c = curve(pts), end = c.slice(Math.floor(c.length * 0.76));
    p.strand(end, (t) => shape(0.76 + t * 0.24), tip, (t, u) => lit(0.76 + t * 0.24, u) + 0.1);
  }
}

// ---------------------------------------------------------------- Pell

const P_HAIR = ramp('#0a0e20', '#161e38', '#263458', '#3c5080', '#6480b0', '#a0c0e0');
const P_ROBE = ramp('#0a1024', '#16203e', '#28365e', '#40528a', '#647cb4', '#9ab4dc');
const P_LINEN = ramp('#5a7098', '#94acc8', '#c8dcec', '#f0faff', '#ffffff');
const PELL: Features = {
  skin: ramp('#304468', '#5872a0', '#86a4c8', '#b2cee4', '#d6eaf6', '#f0fbff', '#ffffff'),
  brow: ramp('#121a34', '#22305a', '#3c5080'), hard: 0.25,
  iris: ramp('#0c3440', '#1c7080', '#48c0c8', '#a0f4ec', '#e8fffa'),
  white: ramp('#6078a0', '#b0c8e0', '#ecf8ff', '#ffffff'),
  lip: ramp('#344870', '#5a78a4', '#88a8cc', '#b4d0e8', '#dceefa'),
};
/** A round lens in a thin gold rim, with the light sliding across it. */
function lens(p: Painter, cx: number, cy: number, rx: number, ry: number, rim: Ramp, w = 1) {
  const ring = Array.from({ length: 13 }, (_, i): V => [cx + Math.cos((i / 12) * Math.PI * 2) * rx, cy + Math.sin((i / 12) * Math.PI * 2) * ry]);
  p.strand(ring, w, rim, (_t, _u, x, y) => 0.5 + ((x - cx) / rx) * 0.24 - ((y - cy) / ry) * 0.3);
}
export function pell(face: string, o: Wink): PixelCanvas {
  const p = new Painter(96, 96, 2);
  // the robe, a stole over it, the scholar's white bands at the throat
  p.fill([[30, 73], [66, 73], [80, 78], [88, 90], [90, 101], [90, 101], [8, 101], [8, 101], [11, 88], [20, 78]], P_ROBE, (x, y) => 0.48 + (x - 50) * 0.005 + Math.sin(x * 0.45) * 0.08 - smoothstep(76, 98, y) * 0.12);
  p.shade(24, 80, 12, 6, 0.16, [P_ROBE], -0.4);
  p.crease([[26, 82], [30, 92], [28, 100]], 2, -0.2, [P_ROBE]);
  p.crease([[78, 82], [76, 92], [78, 100]], 2, -0.2, [P_ROBE]);
  p.group(() => neck(p, PELL, 0.2), { dx: 0, dy: 1, blur: 3, dark: 0.3 });
  for (const s of [-1, 1])
    p.group(() => {
      const X = (x: number) => 53 + s * x;
      p.fill([[X(4), 70], [X(12), 66], [X(19), 74], [X(16), 88], [X(14), 101], [X(14), 101], [X(3), 101], [X(3), 101], [X(6), 86]], P_ROBE, (x, y) => 0.62 + (x - 53) * 0.008 - smoothstep(76, 100, y) * 0.16);
      p.strand([[X(4), 71], [X(6.4), 86], [X(3), 101]], 1.2, GOLD, 0.5 + s * 0.1);
      p.poly([[X(9.5), 86], [X(11), 88.6], [X(9.5), 91.2], [X(8), 88.6]], GOLD, 0.6);
    }, { dx: 0, dy: 1.6, blur: 2.4, dark: 0.3 });
  p.group(() => {
    p.fill([[45, 71], [61, 70], [63, 75], [54, 78], [44, 76]], P_LINEN, (x, y) => 0.6 + (x - 53) * 0.012 - (y - 73) * 0.03);
    for (const [a, b, c] of [[49, 45.6, 52.6], [57.6, 54, 61]]) p.fill([[a, 75], [a, 75], [b, 90], [b, 90], [c, 91], [c, 91], [a + 3, 75], [a + 3, 75]], P_LINEN, (x, y) => 0.72 - (y - 75) * 0.012 + Math.sin(x) * 0.05);
  }, { dx: -0.6, dy: 1.6, blur: 2, dark: 0.34 });
  for (const [x, y, r] of [[56.8, 84, 0.9], [59, 87.4, 0.6], [28, 88, 1], [33, 93, 0.7], [72, 86, 0.9], [76, 90, 0.6]]) p.dotAt(x, y, r, P_HAIR, 0.1); // ink, everywhere
  // the head, his untidy hair behind and before it
  const D = dome(47, 29, 26);
  p.fill([[62, 14], [48, 7], [34, 11], [26, 22], [26, 38], [32, 50], [40, 52], [46, 30]], P_HAIR, (x, y) => D(x, y) - 0.2);
  p.group(() => {
    p.fill([[38.4, 38.6], [35.4, 37.4], [33.4, 40], [34.4, 45], [37, 49.4], [39.4, 48.6]], PELL.skin, (x) => 0.46 + (x - 34) * 0.03);
    head(p, PELL);
    features(p, PELL, MOODS[face] || MOODS.neutral, o);
  }, { dx: -1.5, dy: 3.5, blur: 4, dark: 0.3 });
  p.group(() => {
    p.fill([[66, 27], [65, 17], [57, 9], [46, 6.4], [34, 10], [27, 18], [25.6, 30], [31, 40], [37, 42], [40, 31], [52, 26]], P_HAIR, (x, y) => D(x, y) - 0.12);
    const L: [V[], number][] = [
      [[[50, 12], [38, 14], [29, 22], [24, 33], [27, 42]], 8], [[[48, 10], [36, 10], [27, 16], [21, 24]], 7], [[[52, 11], [42, 16], [34, 26], [33, 38], [36, 48]], 7], [[[54, 9], [44, 5.6], [36, 5.6], [29, 9]], 6],
      [[[56, 10], [62, 8], [68, 13], [70, 21]], 6], [[[54, 11], [47, 18], [41, 26], [41, 36]], 7], [[[56, 11], [64, 16], [68, 25], [67, 37]], 6.4], [[[55, 11], [51, 18], [47, 25], [48, 33.6]], 6.6],
      [[[57, 11], [61, 18], [63, 25], [61.6, 32]], 6], [[[56, 11], [56, 19], [53.4, 27], [57, 38]], 5.6], [[[44, 13], [34, 18], [28, 27], [29, 36]], 3], [[[56, 9.6], [50, 4.6], [47, 3.6], [43, 4.4]], 3.4],
    ];
    L.forEach(([pts, w], i) => lock(p, P_HAIR, pts, w, i + 5, (x, y) => D(x, y) + 0.04, { root: 0.5 }));
  }, { dx: -0.8, dy: 2, blur: 2.4, dark: 0.26 });
  // the spectacles, sitting low, one lens catching the light
  p.group(() => {
    lens(p, 48.4, 42, 6.6, 6, GOLD);
    lens(p, 62.6, 42, 4.9, 6, GOLD);
    p.strand([[55, 41.4], [56.4, 40.4], [57.8, 41.4]], 1, GOLD, 0.7);
    p.strand([[41.8, 41.4], [37.6, 40.4], [35, 41]], 1, GOLD, 0.4);
  }, { dx: -0.4, dy: 1.2, blur: 1.4, dark: 0.16 });
  p.within([PELL.skin, PELL.white!, PELL.iris], () => {
    p.strand([[44, 45.4], [46.6, 38.4]], 0.9, P_LINEN, 1);
    p.strand([[60.4, 45.8], [62.2, 38.6]], 0.7, P_LINEN, 1);
  });
  // a quill behind his ear
  p.group(() => {
    p.strand([[38, 44], [30, 30], [20, 12]], 1.1, P_LINEN, 0.5);
    plume(p, P_LINEN, [[33, 35], [25, 23], [19, 9], [20, 3]], 7.4, 3, -0.1);
  }, { dx: 0.8, dy: 1.6, blur: 2, dark: 0.28 });
  const out = p.resolve({ rim: hex('#8ff4ff'), ink: hex('#0a1230') });
  // a ghost: a little see-through, and gone below the chest
  out.map((c, x, y) => {
    const a = Math.min(0.93, (95 - y) / 22 + 0.06 + Math.sin(x * 0.4 + 1) * 0.05);
    return [c[0], c[1], c[2], Math.max(0, Math.round(a * 16) / 16) * 255];
  });
  return out;
}

// ---------------------------------------------------------------- the Bell-Mother

const B_FEATHER = ramp('#120a20', '#241638', '#3e2a5a', '#5e4684', '#8a70b4', '#c0a8e0');
const B_ASH = ramp('#3a3450', '#6a6284', '#a49cba', '#dcd6e8', '#ffffff');
const BRONZE = ramp('#2c1410', '#5e301a', '#9c5c28', '#d09044', '#f4c878', '#fff4c8');
const BELLMOTHER: Features = {
  skin: ramp('#3c2450', '#6a4c80', '#9c7cac', '#c8acd0', '#e6d2e6', '#f8ecf6', '#ffffff'),
  brow: ramp('#1a0e2a', '#30204a', '#5e4684'), hard: 0.05,
  iris: ramp('#6a2808', '#c07010', '#f8c028', '#fff080', '#ffffe0'),
  white: ramp('#4a2c20', '#a87830', '#e8c860', '#fff4b8'),
  lip: ramp('#280c30', '#4c1a4c', '#7c3468', '#b05c88', '#dc94b0'),
  slit: true, fangs: true, shadow: 0.9, gaunt: 0.6,
};
export function bellmother(face: string, o: Wink): PixelCanvas {
  const p = new Painter(96, 96, 2);
  // the crest: long plumes standing up and back behind her head, ash at their tips
  for (const [ring, len, dark] of [[0, 47, 0.16], [1, 38, 0.02]])
    for (let i = 0; i < 8 - ring; i++) {
      const a = Math.PI * (1.06 - ((i + ring * 0.5) / 8) * 0.66), L = len * (0.92 + noise(i + ring * 9) * 0.14);
      const x = 45 + Math.cos(a) * 10, y = 30 - Math.sin(a) * 8, ex = 47 + Math.cos(a) * L, ey = 36 - Math.sin(a) * L * 0.78;
      plume(p, B_FEATHER, [[x, y], [(x + ex) / 2, (y + ey) / 2 - 3], [ex, Math.max(1.4, ey)]], 8, i + ring * 20, dark, B_ASH);
    }
  // feathered shoulders, row over row
  p.fill([[34, 74], [66, 74], [84, 82], [92, 101], [92, 101], [4, 101], [4, 101], [14, 82]], B_FEATHER, 0.2);
  p.group(() => neck(p, BELLMOTHER, -0.4), { dx: 0, dy: 1, blur: 3, dark: 0.3 });
  for (let row = 0; row < 4; row++)
    p.group(() => {
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
        const u = (i + (row % 2) * 0.5) / 4.6, x = 52 + s * (42 - row * 3 - u * 30), y = 98 - row * 8 - Math.sin(Math.min(1, u * 1.1) * Math.PI * 0.5) * 9;
        plume(p, B_FEATHER, [[x - s * 5, y - 9], [x - s * 0.6, y - 1], [x + s * 2.4, y + 9]], 8.6, i + row * 7 + s, 0.16 - row * 0.07 - (s > 0 ? 0.06 : -0.02), row === 1 && i % 2 ? B_ASH : undefined);
      }
    }, { dx: -0.8, dy: 2.6, blur: 2, dark: 0.42 });
  // the bell on its chain
  p.group(() => {
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) p.ball(54 + s * (12.4 - i * 1.7), 70 + i * 2.1 + (s < 0 ? 0.4 : 0), 1.3, 1.1, BRONZE);
    p.ellipse(54, 96, 2, 2.4, BRONZE, 0.3);
    p.fill([[51.4, 82], [56.6, 82], [59, 85], [60, 91], [63, 95.4], [63, 95.4], [45, 95.4], [45, 95.4], [48, 91], [49, 85]], BRONZE, (x) => 0.5 + (x - 54) * 0.03 + Math.exp(-(((x - 57) / 1.2) ** 2)) * 0.34 - smoothstep(50, 46, x) * 0.1);
    p.strand([[46, 94.2], [54, 95.2], [62.4, 94.2]], 1.6, BRONZE, (t) => 0.4 + t * 0.4);
    p.crease([[49, 86.6], [54, 87.4], [59, 86.6]], 0.8, -0.3, [BRONZE]);
    p.ball(54, 81, 2.2, 1.8, BRONZE);
  }, { dx: -1, dy: 1.6, blur: 2.4, dark: 0.34 });
  const D = dome(47, 30, 25);
  p.fill([[62, 15], [48, 9], [35, 12], [27, 22], [27, 38], [30, 52], [38, 56], [46, 30]], B_FEATHER, (x, y) => D(x, y) - 0.26);
  p.group(() => {
    head(p, BELLMOTHER);
    features(p, BELLMOTHER, face === 'smile' ? { ...MOODS.smile, mouth: 'smile', inner: 1.4, outer: -1.2, open: 0.74 } : face === 'angry' ? MOODS.angry : { ...MOODS.neutral, open: 0.78, inner: 0.9, outer: -1.2 }, o);
    // marks painted under her eyes
    for (const [x, y] of [[46, 46.4], [62.4, 46.4]]) p.strand([[x, y], [x + 0.4, y + 5]], (t) => 1.5 * (1 - t * 0.8), B_FEATHER, 0.35);
  }, { dx: -1.5, dy: 3.5, blur: 4, dark: 0.3 });
  // hair and small feathers sleeked back from a widow's peak, long locks beside the face
  p.group(() => {
    const H: [V[], number][] = [
      [[[56, 25], [44, 20], [33, 24], [25, 34]], 8], [[[40, 28], [33, 36], [34, 52], [28, 68]], 7.4], [[[37, 30], [30, 42], [30, 58], [23, 72]], 6], [[[56.6, 26], [47, 14], [36, 15], [27, 24]], 8.6], [[[57, 26], [52, 10], [42, 8.6], [33, 14]], 7.6],
      [[[57.4, 27], [60, 12], [54, 8], [48, 8]], 6], [[[57.4, 27], [64, 16], [67.6, 24], [68, 36]], 6], [[[66.6, 24], [70, 36], [68, 48], [71, 60]], 4.4], [[[56.6, 28], [47, 25], [41, 31], [39.4, 42]], 5],
    ];
    H.forEach(([pts, w], i) => lock(p, B_FEATHER, pts, w, i + 3, (x, y) => D(x, y) - 0.02 - smoothstep(40, 70, y) * 0.08, { root: 0.4 }));
    for (let i = 0; i < 5; i++) plume(p, B_FEATHER, [[41 - i * 2.6, 27 + i], [36 - i * 3, 21 + i * 2], [29 - i * 3.4, 19 + i * 4]], 4.6, i + 50, 0, i % 2 ? undefined : B_ASH);
  }, { dx: -0.8, dy: 2, blur: 2.4, dark: 0.3 });
  p.group(() => p.poly([[57.2, 27.4], [59.2, 30.4], [57.4, 34], [55.4, 30.4]], BRONZE, (x) => 0.5 + (x - 57) * 0.16), { dx: 0, dy: 1, blur: 1.4, dark: 0.3 });
  return p.resolve({ rim: hex('#d8a8ff'), ink: INK });
}

// ---------------------------------------------------------------- Ysolde

const ASP = ramp('#04201c', '#0c4030', '#1e6c3c', '#469a44', '#90cc58', '#e0f49c');
const ASP_BELLY = ramp('#6a4c20', '#bc9044', '#f0d480', '#fffbd0');
const VEIL = ramp('#3c3452', '#6e6484', '#a69cb4', '#d8d2dc', '#f8f6f4', '#ffffff');
const EMBER = ramp('#a03008', '#ffb020', '#fff8c0');
const TONGUE = ramp('#5a0818', '#c02038', '#ff6a6a');
const YSOLDE: Features = {
  skin: ramp('#1c3a3a', '#3c645a', '#6c947e', '#9cc0a0', '#c8e0bc', '#e8f6d8', '#fcfff0'),
  brow: ramp('#0a2420', '#1c4a38', '#3a7450'), hard: 0,
  iris: ramp('#7a3404', '#d88c10', '#ffd83c', '#fff8a0', '#ffffff'),
  white: ramp('#3a5a30', '#90a850', '#dce888', '#ffffd0'),
  lip: ramp('#4a0418', '#90102c', '#cc2c44', '#f06c70', '#ffb8a8'),
  slit: true, fangs: true, shadow: 0.7, gaunt: 0.35,
};
/** One asp of her hair: a banded body along a curve, a head at its end looking along it. */
function asp(p: Painter, pts: V[], w: number, seed: number, dark: number, open: boolean) {
  const n = pts.length, e = pts[n - 1], b = pts[n - 2], a = Math.atan2(e[1] - b[1], e[0] - b[0]), c = Math.cos(a), s = Math.sin(a) , up = c < 0 ? -1 : 1;
  const T = (x: number, y: number): V => [e[0] + (x * c - y * s * up) * (w / 6), e[1] + (x * s + y * c * up) * (w / 6)];
  p.group(() => {
    p.strand(pts, (t) => w * (0.72 + 0.42 * Math.sin(Math.min(1, t * 1.05) * Math.PI * 0.8)), ASP, (t, u) => {
      const band = Math.sin(t * 34 + seed) > 0.45 ? -0.2 : 0, scale = Math.sin(t * 90 + Math.round(u * 3) * 2.1) > 0.4 ? 0.07 : -0.03;
      return 0.52 + u * 0.24 * up - u * u * 0.16 + band + scale - dark;
    });
    if (open) {
      p.fill([T(2, 1.4), T(2, 1.4), T(9, 3), T(9, 3), T(8, 6.4), T(2, 4.4)], ASP, 0.36 - dark);
      p.fill([T(2, 0.6), T(9.4, 0), T(8.4, 5), T(2, 3.4)], TONGUE, 0.2);
      for (const y of [7.4, 5.6]) p.poly([T(y, 0.6), T(y + 1.4, 0.6), T(y + 0.9, 3.4)], TEETH, 0.95);
    } else p.strand([T(8, 1.4), T(12, 2), T(14.4, 0.6)], 0.7, TONGUE, 0.6), p.strand([T(12, 2), T(14.4, 3.2)], 0.6, TONGUE, 0.6);
    p.fill([T(-3, -2.6), T(2, -4), T(6.4, -2.8), T(10.4, -0.6), T(10, 1.4), T(4, 2.4), T(-3, 2.6)], ASP, (x, y) => 0.6 - dark + ((x - e[0]) * 0.5 - (y - e[1]) * 0.7) * 0.05);
    p.dotAt(...T(4.4, -1.2), Math.max(0.8, w * 0.16), EMBER, 0.7);
    p.dotAt(...T(4.7, -1.2), Math.max(0.4, w * 0.06), ASP, 0);
  }, { dx: -0.6, dy: 1.6, blur: 2, dark: 0.32 });
}
export function gorgon(face: string, o: Wink): PixelCanvas {
  const p = new Painter(96, 96, 2), angry = face === 'angry';
  // the wedding veil down her back, and the bodice
  p.fill([[60, 18], [44, 12], [30, 18], [20, 36], [15, 62], [6, 84], [4, 101], [4, 101], [44, 101], [44, 101], [40, 50]], VEIL, (x, y) => 0.36 + Math.sin(x * 0.7 + y * 0.09) * 0.12 - smoothstep(40, 90, y) * 0.06 + (x < 20 ? 0.12 : 0));
  p.fill([[36, 74], [64, 73], [78, 79], [86, 92], [87, 101], [87, 101], [20, 101], [20, 101], [22, 84]], YSOLDE.skin, (x, y) => 0.6 + (x - 50) * 0.005 - smoothstep(80, 101, y) * 0.14);
  p.shade(74, 82, 9, 5, 0.14, [YSOLDE.skin], 0.5);
  p.shade(30, 82, 9, 5, 0.12, [YSOLDE.skin], -0.5);
  p.crease([[38, 81], [48, 79.6], [54, 82]], 1.4, -0.14, [YSOLDE.skin]); // collarbones
  p.crease([[58, 82], [66, 79], [76, 80]], 1.4, -0.14, [YSOLDE.skin]);
  for (const [x, y] of [[27, 87], [31, 85], [80, 87], [76, 85], [29, 90]]) p.shade(x, y, 2, 1.4, -0.18, [YSOLDE.skin]); // scales coming up through it
  p.group(() => {
    p.fill([[18, 101], [24, 90], [38, 92], [52, 96], [66, 91], [82, 88], [88, 101], [88, 101]], VEIL, (x, y) => 0.72 + Math.sin(x * 0.9) * 0.1 - (y - 88) * 0.012);
    for (let i = 0; i < 9; i++) p.ball(24.6 + i * 7.2, 91.6 + Math.sin(i * 0.8) * 2.6, 2.6, 2.2, VEIL, { base: 0.6 }); // a frill of old lace
  }, { dx: -0.4, dy: -1, blur: 2, dark: 0.2 });
  p.group(() => neck(p, YSOLDE, -0.5), { dx: 0, dy: 1, blur: 3, dark: 0.2 });
  p.group(() => {
    p.strand([[42.6, 70], [50, 75], [58, 74.6], [62.6, 69]], 2.4, GOLD, (t, u) => 0.4 + t * 0.3 - u * 0.24);
    p.ball(55, 77.6, 2.1, 2.8, TONGUE, { base: 0.5 });
  }, { dx: -0.4, dy: 1.6, blur: 2, dark: 0.3 });
  // the asps behind her head
  const o1 = angry ? 1 : 0;
  asp(p, [[38, 26], [24, 26], [14, 38], [10, 52], [14, 60]], 6, 1, 0.16, false);
  asp(p, [[36, 22], [24, 12], [12, 14], [6, 26], [8, 33]], 6.6, 2, 0.12, !!o1);
  asp(p, [[42, 18], [32, 4.6], [20, 5], [16, 2 + 6]], 6.2, 3, 0.1, false);
  asp(p, [[62, 20], [72, 8], [82, 12], [86, 20]], 6.2, 4, 0.12, !!o1);
  asp(p, [[36, 34], [26, 44], [27, 58], [20, 68], [22, 75]], 6, 5, 0.1, !!o1);
  p.fill([[62, 14], [48, 9], [36, 13], [29, 24], [31, 40], [38, 46], [46, 30]], ASP, 0.16);
  p.group(() => {
    head(p, YSOLDE);
    for (const [x, y] of [[41.6, 46], [43.4, 49.6], [40.8, 51], [64.6, 47.6], [63.6, 51.4], [44, 53.6]]) p.shade(x, y, 1.7, 1.2, -0.16, [YSOLDE.skin]); // scales on the cheek
    features(p, YSOLDE, angry ? { ...MOODS.angry, open: 1.02 } : { ...MOODS.neutral, open: 0.74, inner: 0.4, outer: -0.6 }, o);
    if (angry) for (const [x, y] of [[48.2, 41], [62.1, 41]]) p.tint(x, y + 1, 9, 7, ramp('#fff060'), 0.24, [YSOLDE.skin]);
  }, { dx: -1.5, dy: 3.5, blur: 4, dark: 0.3 });
  // a gold band on her brow, and the asps rising in front of it
  p.group(() => {
    p.strand([[36, 30], [47, 30.6], [58, 29.6], [67, 26.6]], 3.8, GOLD, (t, u) => 0.42 + t * 0.2 - u * 0.24 + Math.exp(-(((t - 0.7) / 0.08) ** 2)) * 0.3);
    p.poly([[58.4, 25], [61, 29], [58.6, 33.6], [56, 29.4]], TONGUE, (x, y) => 0.55 + (x - 58) * 0.12 - (y - 29) * 0.06);
  }, { dx: -0.4, dy: 1.6, blur: 2, dark: 0.3 });
  asp(p, [[44, 24], [33, 19], [24, 25], [18, 25], [15, 21]], 6.4, 6, 0.02, false);
  asp(p, [[50, 22], [45, 9], [36, 9.6], [30, 14]], 6.6, 7, 0, !!o1);
  asp(p, [[64, 25], [71, 20], [74, 28], [80, 31]], 5.8, 8, 0.02, false);
  asp(p, [[56, 22], [57, 10], [65, 6], [72, 9]], 6.6, 9, -0.04, !!o1);
  asp(p, [[38, 28], [32, 38], [36, 50], [31, 60], [33, 66]], 6, 10, 0, false);
  return p.resolve({ rim: hex('#a8f0c0'), ink: hex('#04100e') });
}

// ---------------------------------------------------------------- the Head Archivist

export const BONE = made('bone', '#2c1c24', '#5c4444', '#94785c', '#c8ae84', '#ead8ac', '#fcf4d8');
const HOLE = ramp('#0c0610', '#221018', '#402428');
const BEARD = ramp('#4a4258', '#867c90', '#beb6c0', '#e8e4e4', '#ffffff');
const VELVET = ramp('#1c0410', '#400a1e', '#6c1630', '#982a42', '#c8505c', '#f08c84');
const SOUL = ramp('#0c4a78', '#28a8d8', '#80f0ff', '#f0ffff');
export function archivist(face: string, o: Wink): PixelCanvas {
  const p = new Painter(96, 96), angry = face === 'angry', gape = angry !== !!o.talk ? 4 : 0;
  // robe, with broad gold-edged facings
  p.fill([[30, 74], [70, 74], [86, 80], [92, 92], [93, 101], [93, 101], [3, 101], [3, 101], [6, 90], [16, 79]], VELVET, (x, y) => 0.46 + Math.sin(x * 0.42 + y * 0.05) * 0.1 - smoothstep(80, 101, y) * 0.1);
  p.shade(20, 82, 13, 6, 0.18, [VELVET], -0.4);
  p.shade(82, 83, 10, 6, 0.16, [VELVET], 0.4);
  for (const s of [-1, 1]) p.group(() => {
    p.fill([[52 + s * 12, 72], [52 + s * 22, 78], [52 + s * 26, 90], [52 + s * 25, 101], [52 + s * 25, 101], [52 + s * 10, 101], [52 + s * 10, 101]], VELVET, (_x, y) => 0.62 + s * 0.05 - (y - 74) * 0.006);
    p.strand([[52 + s * 22, 78.6], [52 + s * 26, 90], [52 + s * 25, 101]], 1.6, GOLD, (t, u) => 0.6 - u * 0.2 - t * 0.1);
  }, { dx: 0, dy: 2, blur: 3, dark: 0.3 });
  // the skull
  p.group(() => {
    p.fill([[48, 70 + gape], [38, 60 + gape], [40, 52], [62, 52], [65, 58 + gape], [62, 68 + gape], [55, 71 + gape]], BONE, (x, y) => 0.4 + (x - 52) * 0.012 - (y - 60) * 0.008); // the jaw
    p.fill([[43, 57], [65, 56], [64, 60 + gape], [45, 61 + gape]], HOLE, 0.1);
    for (let i = 0; i < 7; i++) p.fill([[47 + i * 2.5, 59 + gape], [49.2 + i * 2.5, 59 + gape], [49 + i * 2.5, 63 + gape], [47.2 + i * 2.5, 63 + gape]], TEETH, 0.7 + (i % 3) * 0.05);
    p.fill([[31, 32], [35, 18], [50, 12], [63, 16], [69, 28], [68, 36.6], [66.2, 42], [68, 47], [65.6, 51.4], [64, 58], [47, 58.6], [44.6, 53.6], [38.4, 51.4], [38.4, 45.6], [33.4, 41]], BONE, (x, y) => 0.66 + (x - 52) * 0.008 - smoothstep(48, 34, x) * 0.22 - smoothstep(46, 60, y) * 0.14);
    p.shade(47, 49, 6, 3, 0.14, [BONE], 0.2); // cheekbones
    p.shade(65, 48.4, 3, 3, 0.12, [BONE]);
    p.fill([[41, 51], [47, 53], [46.4, 57], [42.6, 55.6]], HOLE, 0.3); // the hollow of the cheek
    for (const [x, y, rx, ry] of [[49, 40.4, 5.8, 5.4], [62.6, 40.4, 4, 5.2]]) {
      p.shade(x, y, rx + 2.4, ry + 2.6, -0.26, [BONE]);
      p.ellipse(x, y, rx, ry, HOLE, (_x, py) => 0.05 + smoothstep(y, y + ry, py) * 0.5);
      if (o.blink) continue;
      const r = angry ? 2.7 : 1.9;
      p.ellipse(x + 0.8, y, r, r, SOUL, (px, py) => 1 - Math.hypot(px - x - 0.8, py - y) / r * 0.7);
      p.tint(x + 0.8, y, r + 4, r + 4, ramp('#40c8f0'), angry ? 0.6 : 0.4);
    }
    p.fill([[57.6, 45.6], [60.4, 48.6], [59.6, 51], [57.8, 49.8], [55.8, 51], [55.6, 48.6]], HOLE, 0.1); // the nose
    for (let i = 0; i < 8; i++) p.fill([[46.6 + i * 2.3, 54.6], [48.6 + i * 2.3, 54.6], [48.4 + i * 2.3, 59], [46.8 + i * 2.3, 59]], TEETH, 0.82 - (i % 3) * 0.07);
    p.crease([[46, 54.6], [55, 55.4], [64, 54]], 0.9, -0.2, [BONE]);
    p.crease([[43, 20], [45, 25], [42.6, 28], [44.6, 32]], 0.8, -0.36, [BONE]); // an old crack
    p.crease([[54, 34.4], [48, angry ? 32 : 34], [42, angry ? 31.6 : 35.4]], 1.8, 0.2, [BONE]);
  }, { dx: -1, dy: 3, blur: 4, dark: 0.34 });
  // a judge's beard of white wool, falling from the jaw
  p.group(() => {
    for (let k = 0; k < 3; k++) for (let i = 0; i < 9 - k; i++) {
      const u = (i + k * 0.5) / 8, x = 38.6 + u * 28, y = 53 + gape + k * 3 + Math.sin(u * Math.PI) ** 0.7 * 11.4;
      lock(p, BEARD, [[x, y], [x + (u - 0.5) * 9, y + 10], [x + (u - 0.5) * 7 + Math.sin(i * 2 + k) * 2, y + 22], [x + (u - 0.5) * 4 + Math.sin(i * 1.7) * 3, y + 33 - k * 2]], 6, i + k * 11, (_x, py) => 0.62 + u * 0.12 - smoothstep(66, 100, py) * 0.14 + k * 0.04, { root: 0.6 });
    }
  }, { dx: -0.6, dy: 2, blur: 3, dark: 0.34 });
  // spectacles on a skull
  p.group(() => {
    lens(p, 49, 40.6, 7.4, 7, GOLD, 1.3);
    lens(p, 63, 40.6, 5.2, 7, GOLD, 1.3);
    p.strand([[56, 40], [57.2, 38.8], [58.2, 40]], 1.2, GOLD, 0.8);
    p.strand([[41.8, 39.6], [36, 37]], 1.2, GOLD, 0.4);
  }, { dx: -0.6, dy: 1.4, blur: 1.6, dark: 0.26 });
  // the mortarboard, its tassel swinging
  p.group(() => {
    p.fill([[34, 30], [35, 19], [50, 16], [66, 18], [68.6, 28], [68.6, 28], [52, 26], [34, 31]], VELVET, (x) => 0.32 + (x - 50) * 0.01);
    p.strand([[34.4, 29.6], [44, 27], [56, 26], [68.4, 27.4]], 2, GOLD, (t, u) => 0.4 + t * 0.3 - u * 0.2);
  }, { dx: -0.4, dy: 2.4, blur: 3, dark: 0.36 });
  p.group(() => {
    p.poly([[10, 15], [44, 21], [88, 13], [88, 15.6], [44, 24], [10, 17.6]], GOLD, (x) => 0.3 + x * 0.005);
    p.poly([[10, 15], [54, 5], [88, 13], [44, 21]], VELVET, (x, y) => 0.56 + (x - 50) * 0.004 - (y - 12) * 0.02);
    p.ball(49, 12.6, 2.4, 1.6, GOLD);
    p.strand([[49, 12.6], [64, 13.4], [79, 14.6], [80, 22]], 1.2, GOLD, 0.7);
    p.ball(80, 24, 2.2, 2.2, GOLD);
    p.fill([[78, 25.4], [82, 25.4], [84, 39], [84, 39], [76.6, 39], [76.6, 39]], GOLD, (x, y) => 0.62 + Math.sin(x * 2.6) * 0.2 - (y - 26) * 0.012);
  }, { dx: -0.4, dy: 3, blur: 3, dark: 0.3 });
  return p.resolve({ rim: hex('#f0b0a0'), ink: INK });
}
