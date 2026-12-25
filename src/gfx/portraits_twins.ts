// Vesna and Anzel, painted large for the dialogue box (0.37.0). Same clothes and colors as
// their sprites (art_hunter.ts): silver hair under a red band, a gold scarf, her crimson
// riding coat with a steel pauldron, his slate-blue greatcoat with a shoulder cape.
// They are twins: one face (face.ts), hers drawn fine and his harder.
import { hex } from './pixel';
import { Ramp, V, ramp } from './form';
import { Painter, smoothstep } from './painter';
import { Features, MOODS, dome, features, head, lock, neck } from './face';

const SKIN = ramp('#4a2036', '#7e3e48', '#b46a5e', '#dc9a80', '#f4c4a4', '#ffe2c8', '#fff4e2');
const HAIR = ramp('#2a2648', '#4c4a78', '#7a7aa8', '#a8a8d0', '#d0d0ea', '#eeeefc', '#ffffff');
const BAND = ramp('#3e0818', '#7a1228', '#b4243a', '#e04a50', '#ff8a7c');
const SCARF = ramp('#4a1c12', '#8a4414', '#c47a1c', '#eaa834', '#fcd464', '#fff2a8');
const GOLD = ramp('#4a2410', '#94601c', '#d8a038', '#ffdc80', '#fffbdc');
const STEEL = ramp('#10142a', '#28324e', '#4c5a7a', '#7e8eac', '#b4c4d8', '#e4f0fc', '#ffffff');
const SHIRT = ramp('#4a4060', '#86789a', '#beb4c4', '#e8e2e2', '#fffaf2');

const HER_COAT = ramp('#1c0416', '#400a20', '#6e142c', '#9e2636', '#cc4a48', '#ee8068', '#ffb494');
const HIS_COAT = ramp('#0a0c22', '#142040', '#223a68', '#38588e', '#5c84b8', '#90b6dc', '#c8e2f4');

const VESNA: Features = {
  skin: SKIN, brow: ramp('#4a4468', '#6e6890', '#a09cc0'), hard: 0,
  iris: ramp('#3c0420', '#840c30', '#d02848', '#ff6c70', '#ffb8a0'),
  lip: ramp('#5c1430', '#9c2c48', '#d05a68', '#f09890', '#ffd0bc'),
  shadow: 0.25, blush: ramp('#f08a80'),
};
const ANZEL: Features = {
  skin: ramp('#44202e', '#743e42', '#a86656', '#d09276', '#ecbc98', '#fcdcbe', '#fff2de'),
  brow: ramp('#38345a', '#5e5a84', '#8c88b0'), hard: 1,
  iris: ramp('#0c1848', '#1c3e94', '#3a7ae0', '#74b8ff', '#c8ecff'),
  lip: ramp('#5a2434', '#8e4a4c', '#bc7a6c', '#dca48c', '#f4c8ac'),
};

// ---------------------------------------------------------------- clothes

/** The gold scarf wound round the neck: a thick roll standing up under the chin, a fold over it. */
function scarf(p: Painter) {
  const fold = (x: number, y: number) => Math.sin(x * 0.55 + y * 0.9) * 0.07;
  p.group(() => {
    p.fill([[31, 70], [36, 63], [46, 66.5], [58, 66.5], [66, 62.5], [70, 68], [66, 77], [54, 82], [40, 80]], SCARF, (x, y) => 0.52 + (x - 50) * 0.011 - smoothstep(68, 82, y) * 0.26 + fold(x, y));
    p.crease([[35, 66], [46, 71.5], [58, 71], [67.6, 65.6]], 1.8, -0.26);
    p.crease([[34, 71], [46, 76.4], [58, 75.6], [68, 69.4]], 1.5, -0.2);
    p.crease([[37, 64.6], [47, 68.4], [58, 68.2], [66, 64]], 1.3, 0.22);
    p.crease([[35, 69], [47, 74], [58, 73.4], [67, 68]], 1.1, 0.16);
  }, { dx: -1, dy: 3, blur: 4, dark: 0.34 });
}
/** Where the scarf is pinned: a gold chain link, the hunters' badge, and the ends hanging from it. */
function scarfEnds(p: Painter, long: number) {
  p.group(() => {
    const fringe = (x: number, y: number) => 0.56 + Math.sin(x * 1.5) * 0.12 - smoothstep(76, 96, y) * 0.16;
    p.fill([[55, 77], [61, 76], [66.6, 86], [68 + long, 97], [68 + long, 97], [59, 98], [59, 98], [57.4, 87]], SCARF, fringe);
    p.crease([[59, 79], [61.6, 88], [62.6, 97]], 1.2, -0.24);
  }, { dx: -1.4, dy: 1.5, blur: 3, dark: 0.3 });
  p.group(() => {
    p.ellipse(57.6, 77.4, 4, 3.1, GOLD, (x, y) => 0.5 + (x - 57.6) * 0.08 - (y - 77.4) * 0.11, -0.3);
    p.ellipse(57.6, 77.5, 1.9, 1.2, SCARF, 0.12, -0.3);
    p.dotAt(59.6, 75.4, 0.9, GOLD, 1);
  }, { dx: -0.5, dy: 1.2, blur: 1.6, dark: 0.35 });
}

function herClothes(p: Painter) {
  const C = [HER_COAT], cloth = (x: number, y: number) => 0.5 + (x - 50) * 0.006 - smoothstep(76, 98, y) * 0.16;
  // the far shoulder and the coat's body
  p.fill([[60, 74], [72, 76], [84, 81], [90, 90], [92, 100], [92, 100], [40, 100], [40, 100], [44, 76]], HER_COAT, (x, y) => cloth(x, y) - 0.02 - smoothstep(80, 92, x) * 0.1);
  p.shade(80, 82, 10, 6, 0.16, C, 0.4);
  p.crease([[74, 78], [77, 88], [76, 98]], 1.8, -0.22, C);
  p.crease([[82, 84], [81, 92], [83, 99]], 1.4, -0.16, C);
  // the shirt in the coat's open front, laced
  p.fill([[47, 76], [47, 76], [64, 76], [64, 76], [61, 88], [57, 100], [57, 100], [50, 100], [50, 100]], SHIRT, (x, y) => 0.74 - smoothstep(92, 78, y) * 0.34 + (x - 56) * 0.02);
  p.crease([[55.6, 80], [54.6, 90], [54, 99]], 1.2, -0.24, [SHIRT]);
  // lapels edged with gold
  p.group(() => {
    p.fill([[64, 73], [64, 73], [75, 80], [70, 87], [70, 87], [61, 100], [61, 100], [57, 100], [57, 100], [60.6, 88]], HER_COAT, (x, y) => 0.66 - smoothstep(76, 98, y) * 0.16 - (x < 62 ? 0.08 : 0));
    p.strand([[74.6, 80], [70, 87], [65, 93.4], [61, 100]], 1.3, GOLD, (t, u) => 0.6 - t * 0.2 - u * 0.24);
  }, { dx: -1.2, dy: 1.4, blur: 2.4, dark: 0.3 });
  p.group(() => {
    p.fill([[45, 74], [45, 74], [34, 80], [40, 89], [40, 89], [47, 100], [47, 100], [54, 100], [54, 100], [50, 88]], HER_COAT, (_x, y) => 0.6 - smoothstep(76, 98, y) * 0.16);
    p.strand([[34.6, 80], [40, 89], [44, 95], [47.4, 100]], 1.3, GOLD, (t, u) => 0.55 - t * 0.2 + u * 0.2);
  }, { dx: -0.6, dy: 1.6, blur: 2.4, dark: 0.3 });
  // the steel pauldron on her near shoulder: a dome with two plates sliding out under it, gold rimmed
  p.group(() => {
    p.fill([[38, 74], [26, 75], [14, 80], [6, 90], [4, 100], [4, 100], [36, 100], [36, 100], [37, 88]], HER_COAT, 0.3);
    /** One plate: how far down it reaches, and how wide. */
    const plate = (dy: number, out: number, dark: number) => {
      const cx = 23, cy = 88 + dy, rx = 17.6 + out, ry = 17.6;
      const rim: V[] = [[cx - rx + 0.4, cy + 2.6], [cx - rx * 0.6, cy + 6.4], [cx, cy + 7.6], [cx + rx * 0.6, cy + 6], [cx + rx - 0.6, cy + 1.6]];
      p.fill([[cx - rx, cy + 2], [cx - rx, cy + 2], [cx - rx * 0.9, cy - ry * 0.44], [cx - rx * 0.45, cy - ry * 0.86], [cx + rx * 0.1, cy - ry * 0.98], [cx + rx * 0.66, cy - ry * 0.76], [cx + rx, cy + 1], [cx + rx, cy + 1], ...rim.slice(1, 4).reverse()], STEEL, (x, y) => {
        const u = (x - cx) / rx, v = (y - cy) / ry, z = Math.sqrt(Math.max(0, 1 - Math.min(1, u * u + Math.min(0, v) ** 2)));
        const d = u * 0.44 - v * 0.6 + z * 0.5, gleam = Math.exp(-(((d - 0.8) / 0.09) ** 2)) * 0.36, sky = Math.exp(-(((d - 0.42) / 0.1) ** 2)) * 0.14;
        return 0.2 + d * 0.5 + gleam - sky + (u < -0.8 ? 0.16 : 0) - dark;
      });
      p.strand(rim, 1.6, GOLD, (t, u) => 0.36 + t * 0.4 - u * 0.24 - dark);
    };
    plate(11, 0.6, 0.18);
    p.shade(23, 98, 22, 6, -0.3, [STEEL, GOLD]);
    plate(5, 0.3, 0.08);
    p.shade(23, 92, 22, 6, -0.3, [STEEL, GOLD]);
    plate(-1, 0, 0);
    // an engraved line inside the rim, and rivets
    p.crease([[8.6, 86], [14, 90], [23, 91.4], [32, 90], [38, 85.6]], 0.8, -0.3, [STEEL]);
    for (const [x, y] of [[12.6, 85.6], [23, 88], [33.4, 85.4]]) p.shade(x - 0.3, y + 1.2, 1.7, 1.1, -0.34, [STEEL]), p.dotAt(x, y, 0.95, GOLD, 0.85);
  }, { dx: 1, dy: 2, blur: 3, dark: 0.35 });
  scarf(p);
  scarfEnds(p, 2);
}

function hisClothes(p: Painter) {
  const C = [HIS_COAT];
  // the greatcoat, and the shirt at its open front
  p.fill([[30, 74], [70, 74], [82, 79], [88, 90], [89, 100], [89, 100], [10, 100], [10, 100]], HIS_COAT, (x, y) => 0.46 + (x - 50) * 0.005 - smoothstep(78, 98, y) * 0.1);
  p.fill([[48, 76], [48, 76], [64, 76], [64, 76], [61, 90], [58, 100], [58, 100], [51, 100], [51, 100]], SHIRT, (x, y) => 0.66 - smoothstep(92, 78, y) * 0.34 + (x - 56) * 0.02);
  p.crease([[56, 80], [55, 90], [54.4, 99]], 1.2, -0.22, [SHIRT]);
  // the shoulder cape: two broad falls of cloth with a gold edge, buttoned at the throat
  p.group(() => {
    p.fill([[62, 72], [76, 74], [84, 79], [89.6, 89], [91, 101], [91, 101], [70, 101], [70, 101], [64, 88]], HIS_COAT, (x, y) => 0.6 + Math.sin(x * 0.5 - y * 0.12) * 0.09 - smoothstep(80, 91, x) * 0.12 - smoothstep(82, 100, y) * 0.12);
    p.strand([[64, 75], [65.6, 88], [70.4, 101]], 1.4, GOLD, (t, u) => 0.62 - t * 0.2 - u * 0.24);
  }, { dx: -1.4, dy: 2, blur: 3, dark: 0.32 });
  p.group(() => {
    p.fill([[45, 73], [30, 73], [16, 79], [6.6, 89], [3, 101], [3, 101], [44, 101], [44, 101], [47, 88]], HIS_COAT, (x, y) => 0.52 + Math.sin(x * 0.42 + y * 0.1) * 0.1 + smoothstep(6, 26, x) * 0.06 - smoothstep(80, 100, y) * 0.14);
    p.shade(22, 79, 14, 5, 0.18, C, -0.35);
    p.strand([[46.4, 75], [47, 88], [44, 101]], 1.4, GOLD, (t, u) => 0.55 - t * 0.2 - u * 0.2);
    for (const y of [84, 93]) p.ball(41.6 - (y - 84) * 0.1, y, 1.7, 1.7, GOLD), p.shade(41, y + 2, 2.4, 1.2, -0.24, C);
  }, { dx: 1.2, dy: 2, blur: 3, dark: 0.32 });
  // the tall collar standing up behind the scarf
  p.group(() => {
    p.fill([[62, 80], [66, 70], [70, 59], [70, 59], [75.4, 63], [77, 74], [70, 84]], HIS_COAT, (x, y) => 0.58 - (70 - y) * 0.004 - smoothstep(72, 66, x) * 0.2);
    p.strand([[70, 59.4], [75, 63], [76.6, 73.6]], 1.2, GOLD, 0.66);
    p.fill([[40, 81], [33, 72], [28, 57.6], [28, 57.6], [23.4, 63], [22.6, 75], [31, 85]], HIS_COAT, (x) => 0.36 + smoothstep(22, 34, x) * 0.2);
    p.strand([[28, 58], [23.8, 63], [23, 74.6]], 1.2, GOLD, 0.42);
  }, { dx: 0, dy: 2, blur: 3, dark: 0.3 });
  scarf(p);
  scarfEnds(p, 0);
}

// ---------------------------------------------------------------- hair

/** The red band across the brow, and its glint. */
function band(p: Painter, pts: V[]) {
  p.group(() => p.strand(pts, 3.6, BAND, (t, u) => 0.42 + t * 0.2 - u * 0.2 - (Math.abs(u) > 0.7 ? 0.14 : 0) + Math.exp(-(((t - 0.72) / 0.1) ** 2)) * 0.2), { dx: -0.4, dy: 1.6, blur: 2, dark: 0.3 });
}

function vesnaBack(p: Painter) {
  const D = dome(46, 30, 26), tail = (x: number, y: number) => 0.52 + (x - 14) * 0.012 - smoothstep(50, 98, y) * 0.16 + Math.exp(-(((y - 44 + x * 0.3) / 5) ** 2)) * 0.2;
  // the far half of the ponytail, then the mass of it sweeping out behind and down her back
  const T: [V[], number, number][] = [
    [[[24, 24], [13, 28], [9, 46], [12, 64], [6, 82], [9, 98]], 9, 0.2],
    [[[25, 26], [18, 34], [17, 52], [21, 70], [15, 86], [17, 99]], 9, 0.18],
    [[[24, 22], [11, 20], [4, 34], [6, 54], [2, 70], [2, 84]], 7, 0.12],
    [[[25, 23], [14, 24], [10, 42], [14, 60], [8, 76], [10, 92]], 9.5, 0.04],
    [[[25, 25], [17, 30], [15, 46], [19, 62], [14, 78], [18, 92]], 8, 0],
    [[[25, 21], [13, 17], [6, 28], [7, 44], [10, 56], [6, 68]], 7, -0.03],
    [[[26, 23], [17, 22], [10, 34], [11, 50], [15, 62], [12, 72]], 5, -0.08],
    [[[25, 22], [13, 15], [3, 25], [3, 40], [-1, 50]], 3.4, 0.02],
  ];
  T.forEach(([pts, w, dark], i) => lock(p, HAIR, pts, w, i + 40, tail, { dark, root: 0.45 }));
  // the back of the head
  p.fill([[62, 15], [50, 8.4], [38, 10], [28.6, 17], [25, 28], [28, 42], [34, 52], [42, 54], [46, 30]], HAIR, (x, y) => D(x, y) - 0.16 - smoothstep(34, 50, y) * 0.2);
}
function vesnaHair(p: Painter) {
  const D = dome(46, 31, 25);
  // combed back from the brow to the tie
  p.group(() => {
    p.fill([[65.6, 26], [64, 17], [56, 9.4], [45, 7], [34, 10.6], [26.6, 19], [25.4, 27], [31, 34], [38, 36], [50, 30]], HAIR, (x, y) => D(x, y) - 0.1);
    const back: [V[], number][] = [
      [[[63, 24], [50, 24], [37, 27], [26, 25]], 6], [[[64.4, 20], [51, 17], [37, 20], [26, 24]], 6.4], [[[62, 14.6], [50, 11], [36, 14.6], [26, 23]], 6.4],
      [[[56, 10], [45, 8.4], [33.6, 12.4], [25.6, 21.6]], 5], [[[52, 30], [42, 31], [34, 31], [26, 26.6]], 5],
    ];
    back.forEach(([pts, w], i) => lock(p, HAIR, pts, w, i + 7, D, { root: 0.6 }));
  });
  // the tie: the band's knot, with its two ends fluttering
  p.group(() => {
    p.strand([[25, 26], [18, 30], [15, 37], [9, 41]], (t) => 2.4 + t * 1.2, BAND, (t, u) => 0.4 + Math.sin(t * 9) * 0.14 - u * 0.12);
    p.strand([[25, 27], [22, 34], [23, 41], [19, 48]], (t) => 2.2 + t * 1.2, BAND, (t, u) => 0.52 + Math.sin(t * 8 + 1) * 0.14 - u * 0.12);
    p.ball(25.4, 25, 3.1, 4.2, BAND, { base: 0.42, gain: 0.44 });
  }, { dx: -0.5, dy: 1.6, blur: 2, dark: 0.35 });
  band(p, [[27, 25.4], [36, 29.8], [48, 31.4], [58, 30.6], [66.8, 27.6]]);
  // the lock in front of her ear, falling past the jaw onto the scarf
  p.group(() => {
    const L = (x: number, y: number) => 0.56 - smoothstep(34, 78, y) * 0.12 + Math.exp(-(((y - 40) / 5) ** 2)) * 0.22 + (x - 38) * 0.02;
    lock(p, HAIR, [[38, 27], [34.6, 38], [36.8, 52], [33.6, 66], [36.4, 78]], 5.6, 21, L, { dark: 0.12 });
    lock(p, HAIR, [[40.4, 26], [37.8, 38], [39.6, 50], [38.4, 60], [41, 69]], 4.6, 22, L);
    lock(p, HAIR, [[37, 29], [32.4, 42], [32.6, 54], [29.6, 63]], 3, 23, L, { dark: 0.06 });
  }, { dx: 1, dy: 1.4, blur: 2.4, dark: 0.34 });
  // the fringe: swept from a parting over the band, down across the brow
  p.group(() => {
    const F = (x: number, y: number) => D(x, y) + 0.08 + Math.exp(-(((y - 21 + (x - 54) * 0.16) / 2.6) ** 2)) * 0.26 - smoothstep(28, 40, y) * 0.1;
    const tips: [V[], number][] = [
      [[[55, 12], [45, 16.6], [39.8, 25], [38.6, 37]], 6], [[[56, 11.6], [48, 17], [43.4, 25], [41.4, 33.6]], 6],
      [[[57, 11.6], [51.6, 17.6], [48, 25], [47, 31.6]], 5.6], [[[59, 12], [64.4, 17], [67.6, 26], [68.4, 38], [66.6, 48]], 5.2],
      [[[58, 11.8], [55.6, 18], [54.2, 26], [55.4, 36.4]], 5.2], [[[58.6, 12], [62, 18], [64, 25], [64.4, 31.4]], 5],
      [[[58, 12], [58.2, 18], [58.8, 25], [60.4, 31]], 4.4], [[[56.6, 12.6], [50, 19], [46.4, 26], [45.2, 29.6]], 2.6],
    ];
    tips.forEach(([pts, w], i) => lock(p, HAIR, pts, w, i + 60, F, { root: 0.4 }));
  }, { dx: -0.8, dy: 1.8, blur: 2.2, dark: 0.3 });
}

function anzelBack(p: Painter) {
  const D = dome(46, 28, 26);
  p.fill([[60, 13], [48, 8], [36, 10], [27, 18], [25, 30], [28, 44], [34, 54], [42, 54], [46, 30]], HAIR, (x, y) => D(x, y) - 0.14 - smoothstep(32, 50, y) * 0.1);
  // swept back past the ear and off the nape
  const B: [V[], number, number][] = [
    [[[36, 44], [29, 50], [24, 58], [15, 62]], 7, 0.14], [[[34, 38], [26, 44], [19, 52], [9, 54]], 7.4, 0.08], [[[34, 32], [24, 36], [14, 43], [4, 43]], 7.4, 0.03],
    [[[38, 48], [32, 56], [28, 63], [20, 69]], 6, 0.16], [[[33, 27], [21, 28], [12, 33], [2, 31]], 7, 0], [[[34, 42], [28, 46], [24, 51], [17, 53]], 4, 0.02], [[[33, 35], [26, 37], [20, 42], [13, 44]], 3.6, -0.04],
  ];
  B.forEach(([pts, w, dark], i) => lock(p, HAIR, pts, w, i + 80, D, { dark, root: 0.8 }));
}
function anzelHair(p: Painter) {
  const D = dome(46, 30, 26);
  p.group(() => {
    p.fill([[66, 27], [64.6, 18], [57, 11], [45, 8], [34, 11], [27, 19], [26, 28], [32, 38], [37, 44], [39, 32], [52, 29]], HAIR, (x, y) => D(x, y) - 0.14);
    // spikes thrown back from the brow, the front ones last
    const S: [V[], number][] = [
      [[[38, 30], [27, 29], [17, 25], [7, 25]], 7.4], [[[40, 25], [29, 20], [19, 15.6], [8, 16]], 8], [[[46, 22], [35, 15], [25, 10.4], [14, 10]], 8.4],
      [[[52, 20], [43, 13], [34, 8], [24, 5.6]], 8], [[[58, 19], [52, 11.6], [45, 6.6], [35, 3.4]], 7.4], [[[62, 20], [60, 12.4], [55, 7.4], [46.4, 3.6]], 6.6],
      [[[42, 28], [34, 24.6], [26, 20], [18, 20]], 5], [[[50, 24], [42, 17], [34, 13], [25, 13]], 5], [[[57, 22.6], [51, 15.6], [44, 10.6], [35, 9]], 4.6], [[[65, 24], [65, 16], [61.4, 10], [55.6, 7]], 5],
    ];
    S.forEach(([pts, w], i) => lock(p, HAIR, pts, w, i + 90, (x, y) => D(x, y) + 0.04, { root: 0.85 }));
  });
  // short hair in front of the ear
  p.group(() => {
    const L = (_x: number, y: number) => 0.5 - smoothstep(34, 54, y) * 0.16;
    lock(p, HAIR, [[36, 28], [33.6, 38], [36.4, 47], [37.4, 54]], 5.4, 31, L, { dark: 0.1 });
    lock(p, HAIR, [[39, 28], [37.6, 36], [39.6, 43], [39.4, 48.4]], 4, 32, L);
  }, { dx: 1, dy: 1, blur: 2, dark: 0.3 });
  band(p, [[27, 32.4], [36, 32], [48, 31.4], [58, 30], [66.8, 27.4]]);
  p.group(() => {
    p.strand([[27, 32.6], [19, 35], [14, 41], [6, 43]], (t) => 2.4 + t * 1.2, BAND, (t, u) => 0.42 + Math.sin(t * 9) * 0.14 - u * 0.12);
    p.strand([[27, 33], [21, 39], [18, 46], [11, 51]], (t) => 2.2 + t * 1.2, BAND, (t, u) => 0.52 + Math.sin(t * 8 + 1) * 0.14 - u * 0.12);
    p.ball(27.4, 32.4, 2.8, 3.2, BAND, { base: 0.42, gain: 0.44 });
  }, { dx: -0.4, dy: 1.4, blur: 2, dark: 0.3 });
  // short locks falling over the band
  p.group(() => {
    const F = (x: number, y: number) => D(x, y) + 0.1 + Math.exp(-(((y - 21 + (x - 54) * 0.16) / 2.4) ** 2)) * 0.2 - smoothstep(28, 38, y) * 0.08;
    const tips: [V[], number][] = [
      [[[46, 17], [41, 22], [39.4, 29], [41.4, 36]], 5.4], [[[53, 16], [47.4, 21], [45.8, 28], [47.4, 34.4]], 5.6], [[[60, 16], [65.6, 20], [68, 27], [67, 36]], 4.8],
      [[[56, 15.6], [52.6, 21], [52, 28], [54.6, 36.6]], 5], [[[59, 15.6], [59.4, 21], [60, 27], [62.6, 33]], 5], [[[55, 16.4], [49.6, 22], [49, 28], [50.4, 32]], 2.6],
    ];
    tips.forEach(([pts, w], i) => lock(p, HAIR, pts, w, i + 110, F, { root: 0.6 }));
  }, { dx: -0.8, dy: 1.8, blur: 2.2, dark: 0.32 });
}

/** The near ear, half under the hair; hers wears a drop of garnet. */
function ear(p: Painter, F: Features, drop: boolean) {
  p.fill([[38.4, 38.6], [35.4, 37.4], [33.4, 40], [34.4, 45], [37, 49.4], [39.4, 48.6]], F.skin, (x) => 0.46 + (x - 34) * 0.03);
  p.crease([[36.4, 39.4], [35.2, 42], [37, 46]], 0.9, -0.24, [F.skin]);
  if (drop) p.strand([[36.8, 50], [36.8, 52]], 0.7, GOLD, 0.8), p.ball(36.8, 54, 1.4, 1.9, BAND);
}

/** One twin, one face. */
export function twin(who: 'vesna' | 'anzel', face: string, o: { blink?: boolean; talk?: boolean } = {}) {
  const her = who === 'vesna', p = new Painter(96, 96, her ? 6 : 4), F = her ? VESNA : ANZEL;
  (her ? vesnaBack : anzelBack)(p);
  p.group(() => neck(p, F, her ? 0 : 1), { dx: 0, dy: 1, blur: 3, dark: 0.3 });
  (her ? herClothes : hisClothes)(p);
  p.group(() => {
    ear(p, F, her);
    head(p, F);
    features(p, F, MOODS[face] || MOODS.neutral, o);
  }, { dx: -1.5, dy: 3.5, blur: 4, dark: 0.34 });
  (her ? vesnaHair : anzelHair)(p);
  return p.resolve({ rim: her ? hex('#c890e8') : hex('#7ab4f8'), ink: hex('#0c0812') });
}
