// The Head Archivist at his lectern, and the four figures that step out of his books.
// Both are form shaded; the figures are puppets (see puppet.ts) with a rim of paper white, as
// if cut from the page they were printed on. Everything faces right.
import { PixelCanvas, SheetBuilder, hex } from './pixel';
import { FormCanvas, made, ramp, Ramp, strand, V } from './form';
import { Build, Cell, Pose, Rig, STAND, TAU, pose, wave } from './puppet';

const BONE = made('bone', '#2a1e28', '#5c4a46', '#92806a', '#c4b28e', '#e8dcb8', '#fffbe8');
const ROBE = made('cloth', '#16040e', '#340a1a', '#5a1226', '#821f34', '#ac3c48', '#d87066');
const LINING = made('cloth', '#120a06', '#3a2410', '#6c4818', '#a87a2c', '#dcb050');
const ERMINE = made('fur', '#5a5464', '#8e8a94', '#c2beba', '#e8e4d8', '#ffffff');
const GOLD = made('metal', '#2a1206', '#5e340e', '#9c661c', '#d6a03a', '#f8d878', '#fffbd8');
const WOOD = made('wood', '#120806', '#2a160c', '#482a14', '#6c4422', '#946438', '#be8e58');
const PAPER = ramp('#6a5a40', '#a89470', '#d8c8a0', '#f2e8c8', '#fffdf0');
const INK = ramp('#06040a', '#12101c', '#26243a');
const LENS = ramp('#0a3a58', '#1c86b8', '#7ae4ff', '#f0ffff');
const WAX = ramp('#8a7a5a', '#c8b88e', '#f0e4bc', '#fffbe8');
const FLAME = ramp('#c04010', '#ff9a30', '#ffe080', '#ffffff');

/** His skull: long, jaw set, a scholar's round spectacles over the sockets. L lens, o its gold ring. */
const SKULL = [
  '...cdddeee....',
  '..cdeeeffff...',
  '.bcdeeffffff..',
  '.bcdeefffffe..',
  '.bcddeeeeeee..',
  '.boooodeoooo..',
  '.oxxxxooxxxxo.',
  'aoxLLxodxLLxo.',
  'aoxLLxeexLLxo.',
  'bboxxodxeoxxo.',
  '.bbooocxxdoo..',
  '..bcdddxedde..',
  '..abcddddde...',
  '...atxtxtxt...',
  '...axxxxxxx...',
  '...bxtxtxtx...',
  '...bcdddde....',
  '....abccd.....',
];

interface Scribe {
  t: number; // the clock, 0..1: he breathes, the robe stirs, the candles gutter
  hand: V; // where the quill hand is, from his shoulder
  quill: number; // the quill's angle in degrees (90 = straight up)
  head: number; // tilt in degrees
  lean: number; // px his upper body is off true
  lens: number; // how bright the spectacles burn, 0..1
}
const AR = { w: 104, h: 128, ax: 52, ay: 127 };

function archivist(q: Scribe): PixelCanvas {
  const f = new FormCanvas(AR.w, AR.h);
  const GY = AR.ay - 1, w = (late = 0) => Math.sin((q.t - late) * TAU);
  f.clipY = GY;
  const x = 34, y = w() * 1.1, sx = x + q.lean, sy = 53 + y; // his shoulders

  // the far sleeve: his other hand rests on the ledger's edge
  f.next();
  f.bias = -0.16;
  f.tube([[sx + 6, sy + 2], [sx + 15, sy + 14], [sx + 25, sy + 25]], 4.6, 5.4, ROBE);
  f.next();
  f.tube([[sx + 25, sy + 25], [sx + 31, sy + 26.4]], 1.4, 1, BONE);
  for (let k = 0; k < 3; k++) f.stroke(sx + 30, sy + 25.6 + k, sx + 34, sy + 26 + k * 1.4, BONE, 0.6);
  f.bias = 0;

  // the robe: tall and narrow, pooling and tattered at the hem, its gold lining showing in front
  f.next();
  f.bias = -0.1;
  f.cloth([0, 1, 2].map((k) => strand([sx - 10 + k * 3, sy + 4], 101 - k * 3, 9, 8.6 - (k % 2) * 0.8, 6, 5, q.t - k * 0.1)), ROBE, { folds: 3, lining: LINING });
  f.bias = 0;
  f.next();
  f.cloth([0, 1, 2, 3, 4, 5].map((k) => strand([sx - 9 + k * 4, sy + 2], 96 - k * 2.8, 9, 8.4 - ((k * 3) % 4) * 0.35, 2 - k, 3, q.t - k * 0.09)), ROBE, { folds: 6, lining: LINING, trim: GOLD, trimAt: 0.965, phase: 1 });
  // the front edge folded back: a stripe of gold brocade from neck to hem
  f.next();
  const edge = strand([sx + 6, sy + 4], 87, 9, 8.2, 2, 3, q.t - 0.3);
  f.cloth([edge, edge.map(([a, b]): V => [a + 4, b])], LINING, { folds: 1 });
  for (let k = 1; k < 9; k++) f.dot(edge[k][0] + 2, edge[k][1], GOLD, 0.95), f.dot(edge[k][0] + 1, edge[k][1] + 3, GOLD, 0.7);
  // a girdle, a ring of keys and a little chained book hanging from it
  f.next();
  f.tube([[sx - 11, sy + 27.5], [sx - 5, sy + 30], [sx + 3, sy + 30], [sx + 8, sy + 28]], 1.3, 1.3, GOLD);
  f.next();
  const swing = w(0.2) * 1.4;
  f.stroke(sx - 4, sy + 30, sx - 4 + swing, sy + 40, GOLD, 0.5);
  f.poly([[sx - 9 + swing, sy + 40], [sx - 1 + swing, sy + 40], [sx - 1 + swing, sy + 50], [sx - 9 + swing, sy + 50]], WOOD, 0.55);
  f.stroke(sx - 1 + swing, sy + 41, sx - 1 + swing, sy + 49, PAPER, 0.7);
  f.dot(sx - 5 + swing, sy + 45, GOLD, 0.95);

  // the lectern: a carved gothic stand, two candles, and the ledger lying open on the slope
  f.next();
  f.poly([[54, GY], [59, 116], [87, 116], [93, GY]], WOOD, (px) => 0.3 + (px - 54) * 0.011);
  f.next();
  f.limb(72, 88, 73, 116, 7, 8.4, WOOD);
  for (const k of [-5, -1.6, 1.8, 5]) f.groove(72 + k, 90, 72.6 + k * 1.2, 114, k < 0 ? -0.2 : 0.16);
  f.next();
  f.ball(72.6, 102, 9.4, 4, GOLD);
  f.ball(72.6, 90, 9, 3, GOLD);
  f.next();
  f.poly([[50, 90], [97, 81], [99, 87], [52, 97]], WOOD, 0.62); // the desk
  f.stroke(52, 97, 99, 88, GOLD, 0.6);
  f.next();
  // the pages: two swelling leaves, lines of script, a red ribbon
  f.poly([[53, 87], [60, 82.5], [68, 82], [74, 84], [75, 88], [55, 92]], PAPER, (px) => 0.98 - Math.abs(px - 62) * 0.03);
  f.poly([[74, 84], [81, 78.6], [89, 77], [95, 79], [96, 84], [75, 88]], PAPER, (px) => 0.95 - Math.abs(px - 86) * 0.034);
  for (let k = 0; k < 3; k++) f.stroke(57 + k, 86.6 + k * 1.6, 70, 84.4 + k * 1.6, INK, 0.9), f.stroke(78 + k, 83.6 + k * 1.5, 92, 80.6 + k * 1.5, INK, 0.9);
  f.stroke(75, 88, 77, 97, ROBE, 0.8, 1.4);
  for (const [cx, h, late] of [[53, 8, 0], [96, 6, 0.4]]) {
    f.next();
    f.limb(cx, 91 - (cx > 70 ? 9 : 0), cx, 91 - h - (cx > 70 ? 9 : 0), 2, 1.8, WAX);
    f.stroke(cx - 2, 92 - (cx > 70 ? 9 : 0), cx + 2, 92 - (cx > 70 ? 9 : 0), GOLD, 0.7, 2);
    f.next();
    const top = 89 - h - (cx > 70 ? 9 : 0);
    f.limb(cx, top, cx + w(late) * 0.9, top - 5 - w(late + 0.3), 1.7, 0.3, FLAME, 0.2);
    f.dot(cx, top, FLAME, 0.98);
  }

  // the ermine mantle, its black tails, and the chain of office
  f.next();
  f.limb(sx - 6, sy + 4, sx + 8, sy + 3, 7.4, 7, ERMINE);
  f.pelt([sx - 4, sy - 1], [sx - 4, sy + 9], 8, 10, ERMINE, { len: 6, fall: 0.9, seed: 3 });
  f.pelt([sx + 5, sy - 1], [sx + 6, sy + 8], 7.6, 9, ERMINE, { len: 6, fall: 0.9, seed: 5 });
  f.next();
  for (const [a, b] of [[-14, 6], [-9, 11], [-4, 6], [8, 7], [13, 9], [3, 13], [-12, 15], [10, 14]]) f.stroke(sx + a, sy + b - 3, sx + a, sy + b, INK, 0.6);
  for (let k = 0; k <= 10; k++) {
    const u = k / 10;
    f.dot(sx - 9 + u * 18, sy + 1 + Math.sin(u * Math.PI) * 15, GOLD, k % 2 ? 0.95 : 0.55);
    f.dot(sx - 9 + u * 18, sy + 2 + Math.sin(u * Math.PI) * 15, GOLD, 0.35);
  }
  f.next();
  f.ball(sx, sy + 19, 3.2, 3.6, GOLD);
  f.dot(sx, sy + 19, ROBE, 0.98);

  // the head on its thin neck
  const hx = sx + 4, hy = sy - 17, tilt = q.head * (Math.PI / 180);
  f.next();
  f.limb(sx + 1, sy, hx - 1, hy + 5, 2.2, 2, BONE);
  f.next();
  const key: Record<string, [Ramp, number]> = { x: [INK, 0.2], t: [BONE, 0.98], o: [GOLD, 0.8], L: [LENS, 0.35 + q.lens * 0.64] };
  'abcdef'.split('').forEach((c, i) => (key[c] = [BONE, (i + 0.5) / 6]));
  f.stamp(SKULL, key, hx, hy, 6.5, 8, tilt);
  // wisps of beard still hanging from the jaw
  for (let k = 0; k < 3; k++) {
    f.next();
    f.tube(strand([hx - 1 + k * 2, hy + 9], 94 - k * 6, 5, 3 - k * 0.3, 8, 12, q.t - k * 0.12), 1.4, 0.4, ERMINE, 0.6);
  }
  // the scholar's cap: a skullcap, a wide square board, a gold tassel swinging off its corner
  const c = Math.cos(tilt), s = Math.sin(tilt), H = (a: number, b: number): V => [hx + a * c - b * s, hy + a * s + b * c];
  f.next();
  f.limb(...H(-5, -7.6), ...H(6, -8.4), 3.4, 3.4, ROBE);
  f.stroke(...H(-7, -5.6), ...H(8, -6.6), GOLD, 0.7);
  f.next();
  f.poly([H(-16, -10), H(1, -15), H(17, -12), H(1, -7.6)], ROBE, (px) => 0.4 + (px - hx) * 0.014);
  f.stroke(...H(-16, -10), ...H(1, -7.6), LINING, 0.85);
  f.stroke(...H(1, -7.6), ...H(17, -12), LINING, 0.98);
  f.next();
  const tas = strand(H(16, -12), 92 - q.lean * 3, 4, 3, 0, 16, q.t);
  f.tube(tas, 0.7, 0.7, GOLD);
  f.limb(...tas[4], tas[4][0] + (tas[4][0] - tas[3][0]) * 1.4, tas[4][1] + 4, 1.2, 2, GOLD);

  // the near arm: a wide hanging sleeve, a bony hand, the quill
  const h: V = [sx + q.hand[0], sy + q.hand[1]], sh: V = [sx - 8, sy + 5];
  const el: V = [(sh[0] + h[0]) / 2 - 1, (sh[1] + h[1]) / 2 + 7 + Math.max(0, -q.hand[1]) * 0.1];
  f.shade(sh, el, 10, -0.2);
  f.shade(el, h, 9, -0.14);
  f.next();
  f.bias = -0.2;
  f.tube([sh, el, [el[0] + (h[0] - el[0]) * 0.72, el[1] + (h[1] - el[1]) * 0.72]], 5.6, 4.8, ROBE);
  f.bias = 0;
  f.groove(sh[0] + 1, sh[1] - 2, el[0] - 2, el[1] - 2, 0.14); // folds in the sleeve
  f.groove(sh[0] - 1, sh[1] + 2, el[0] - 3, el[1] + 1, -0.16);
  f.groove(el[0] + 1, el[1] - 4, el[0] + 5, el[1] + 3, -0.16);
  f.next();
  const cuff: V = [el[0] + (h[0] - el[0]) * 0.72, el[1] + (h[1] - el[1]) * 0.72];
  f.cloth([strand([cuff[0] + 3, cuff[1]], 92, 5, 2.4, 6, 10, q.t), strand([cuff[0] - 1, cuff[1] + 1], 95, 5, 4, 4, 10, q.t - 0.1), strand([(el[0] + cuff[0]) / 2, (el[1] + cuff[1]) / 2 + 3], 96, 5, 3.2, 2, 10, q.t - 0.2)], ROBE, { folds: 2, lining: LINING, trim: GOLD, trimAt: 0.88 });
  f.next();
  f.stroke(cuff[0], cuff[1], h[0], h[1], BONE, 0.62, 2.2);
  f.ball(h[0], h[1], 2.2, 2, BONE);
  const a = (-q.quill * Math.PI) / 180, qx = Math.cos(a), qy = Math.sin(a), Q = (l: number, off = 0): V => [h[0] + qx * l - qy * off, h[1] + qy * l + qx * off];
  f.next();
  f.poly([Q(5), Q(9, -3), Q(18, -4.4), Q(27, -1.6), Q(29, 1), Q(20, 2.6), Q(10, 2)], PAPER, (px, py) => 0.62 + (((px + py) | 0) % 3 ? 0.2 : -0.12));
  f.stroke(...Q(-6), ...Q(28), PAPER, 0.98);
  f.stroke(...Q(-7), ...Q(-5), INK, 0.9);
  for (const o of [-1.6, 0.4, 2.2]) f.stroke(h[0], h[1] + o, h[0] + 2.6, h[1] + o * 0.6 + 1.4, BONE, 0.85);

  return f.resolve({ rim: hex('#ffc070'), contour: 0.16 });
}

/**
 * His sheet (104x128, anchored bottom middle):
 *   idle (8)   waiting, the quill hanging     write (8)  the quill scratching across the ledger
 *   point (4)  arm flung up, spectacles ablaze   recoil (2) struck by his own story
 */
export function buildArchivistSheet(): SheetBuilder {
  const b = new SheetBuilder(AR.w, AR.h, AR.ax, AR.ay);
  const loop = (n: number, fn: (t: number) => Scribe) => Array.from({ length: n }, (_, i) => archivist(fn(i / n)));
  const w = (t: number, k = 1) => Math.sin(t * k * TAU);
  b.add('idle', ...loop(8, (t) => ({ t, hand: [22 + w(t), 20 + w(t, 2) * 0.6], quill: 66 + w(t) * 5, head: w(t) * 2, lean: 0, lens: 0.3 })));
  b.add('write', ...loop(8, (t) => ({ t, hand: [24 + t * 12, 25 - t * 2.4 + w(t, 4) * 1.2], quill: 72 + w(t, 4) * 9, head: 8 + w(t) * 2, lean: 1, lens: 0.7 })));
  b.add('point', ...loop(4, (t) => ({ t, hand: [21, -25 + w(t)], quill: 58 + w(t) * 4, head: -6, lean: 1, lens: 1 })));
  b.add('recoil', ...loop(2, (t) => ({ t, hand: [17, -12 - t * 6], quill: 110, head: -20, lean: -6, lens: 0 })));
  return b;
}

// ---------------------------------------------------------------- the storybook figures

const FG: Cell = { w: 88, h: 76, ax: 40, ay: 75 };
const SKIN = ramp('#3a1e1e', '#6e4034', '#a8705a', '#d8a486', '#f4d0b0');
const PALE = ramp('#4a3440', '#8a6a68', '#c49e90', '#ecccb4', '#fff0dc');
const BLADE = made('metal', '#1a2030', '#465068', '#8490a8', '#c4d0e0', '#ffffff');
const BLACK = made('cloth', '#08080e', '#161622', '#2a2a3c', '#46465c', '#6a6a82');
const LEATHER = made('hide', '#160c08', '#321c10', '#54321c', '#7e5230', '#aa7a4c');
const FROCK = made('cloth', '#1c040a', '#460c16', '#7a1822', '#ae2e30', '#dc5c48'); // the captain's
const NIGHT = made('cloth', '#080a18', '#161a34', '#2a3056', '#46507e', '#7480aa'); // the duelist's
const TWEED = made('cloth', '#160e08', '#34241a', '#58422c', '#846848', '#b29470'); // the sleuth's
const BREECH = made('cloth', '#2a2430', '#5a5058', '#8e8480', '#c4bcae', '#f0eadc');
const DEAD = made('hide', '#141c18', '#2c3e30', '#4c6448', '#768c62', '#a4b484', '#d0d8b0'); // the golem
const DEAD2 = made('hide', '#1c1420', '#3e2e40', '#64506a', '#8e7a92', '#b8a6b8'); // ...and the parts from somebody else
const ROSE = ramp('#3a0410', '#8a1024', '#d82c40', '#ff8a80');
const HAIR = made('fur', '#0c0608', '#241210', '#42221a', '#6a3a26');
const EYE = ramp('#a08020', '#ffe860', '#ffffff');

const MAN: Build = { k: 1, torso: 14, hipR: 4, chestR: 5.4, neck: 3, headR: 5.4, arm: [8, 8, 2.4, 1.9], leg: [10, 10, 2.9, 2.2], foot: 4.6, shoulder: 2.6, hipW: 1.4 };
const GIANT: Build = { k: 1, torso: 21, hipR: 6.4, chestR: 9.6, neck: 1, headR: 6, arm: [12, 12, 4.6, 4], leg: [12, 11, 5, 4.4], foot: 6.4, shoulder: 5, hipW: 2.6 };

const HEAD_MAN = ['..cddde...', '.bcdeeee..', '.bcdeeeee.', 'abcddeeee.', 'abcdxxdxx.', '.bcdwxdwx.', '.bcddddeee', '.abcddddd.', '..abcxxd..', '..abcddd..', '...abcc...'];
const HEAD_GOLEM = ['.xxxxxxxxxx.', 'xxxxxxxxxxx.', 'bcdddeeeeed.', 'bsdsdsdsdee.', 'abcdeeeeeef.', 'abxxxxxxxxx.', 'abcxggdxggd.', '.bcdddddeee.', '.bcddcxxdee.', '.abcddddddd.', '.abctxtxtxd.', '..abcddddd..', '...abbccc...'];

function head(r: Rig, rows: string[], skin: Ramp, eye: [Ramp, number]) {
  const key: Record<string, [Ramp, number]> = { x: [INK, 0.4], w: eye, g: [EYE, 0.7], t: [BONE, 0.95], s: [INK, 0.9] };
  'abcdef'.split('').forEach((c, i) => (key[c] = [skin, (i + 0.5) / 6]));
  r.f.next();
  r.f.stamp(rows, key, ...r.J.head, rows[0].length / 2 - 0.5, rows.length / 2, r.J.tilt);
}

type Kind = 'pirate' | 'duelist' | 'golem' | 'sleuth';
function figure(kind: Kind, P: Pose): PixelCanvas {
  const f = new FormCanvas(FG.w, FG.h), golem = kind === 'golem', r = new Rig(f, P, golem ? GIANT : MAN, FG), J = r.J;
  f.clipY = FG.ay - 1;
  const coat = { pirate: FROCK, duelist: NIGHT, golem: DEAD, sleuth: TWEED }[kind];
  const wind = (late: number) => (P.a || 0) - late;
  const skin = golem ? DEAD : kind === 'pirate' ? SKIN : PALE;

  if (kind === 'duelist') {
    // a crimson cape flung out behind
    f.next();
    f.cloth([[-3, -12], [0, -13], [3, -13]].map(([x, y], i) => strand(r.body(x, y), 132 - i * 12 + P.sway * 18, 7, 5.4 - i * 0.5, -20, 14, wind(i * 0.12))), FROCK, { folds: 3, lining: BLACK });
  }
  // the far arm
  r.dim(-0.16, () => {
    r.arm('F', golem ? DEAD2 : coat, skin);
    if (kind === 'pirate') {
      // the hook
      const h = J.handF, a = P.af2 + P.lean;
      f.next();
      r.limb(h, r.at(h, a, 2), 2.4, 1.6, LEATHER);
      f.tube([r.at(h, a, 2), r.at(h, a, 6), r.at(r.at(h, a, 7), a - 70, 3), r.at(r.at(h, a, 4), a - 80, 5)], 0.9, 0.4, BLADE);
    }
    if (kind === 'duelist') {
      const h = J.handF;
      f.next();
      f.stroke(h[0], h[1], h[0] + 1, h[1] + 4, WOOD, 0.6);
      f.ball(h[0], h[1] - 2.4, 2.4, 2.2, ROSE); // the rose
      f.dot(h[0], h[1] - 3, ROSE, 0.2);
    }
    r.leg('F', kind === 'pirate' ? BLACK : kind === 'duelist' ? BREECH : golem ? DEAD2 : BLACK, LEATHER);
  });
  r.leg('N', kind === 'pirate' ? BLACK : kind === 'duelist' ? BREECH : golem ? BLACK : BLACK, LEATHER);
  if (kind === 'duelist' || kind === 'pirate') for (const [k, foot] of [[J.kneeN, J.footN], [J.kneeF, J.footF]]) { f.next(); f.limb(k[0], k[1] + 3, foot[0], foot[1] - 1, 2.8, 2.4, LEATHER); f.stroke(k[0] - 2.6, k[1] + 2, k[0] + 2.6, k[1] + 2, LEATHER, 0.95); } // tall boots

  if (golem) {
    // a trunk sewn from several men: two colors of dead hide, black stitches, rags at the waist
    r.torso(DEAD);
    const c = r.body(3, -14);
    f.next();
    f.ball(c[0], c[1], 7, 7.6, DEAD2);
    for (let k = 0; k < 7; k++) { const a = 1.2 + k * 0.62, p: V = [c[0] + Math.cos(a) * 7, c[1] + Math.sin(a) * 7.6]; f.stroke(p[0] - Math.cos(a) * 1.6, p[1] - Math.sin(a) * 1.6, p[0] + Math.cos(a) * 1.6, p[1] + Math.sin(a) * 1.6, INK, 0.6); }
    f.stroke(...r.body(-6, -19), ...r.body(-3, -4), INK, 0.5);
    for (let k = 0; k < 5; k++) f.stroke(...r.body(-7.4 + k * 0.6, -17 + k * 3), ...r.body(-4 + k * 0.6, -18 + k * 3), INK, 0.6);
    f.next();
    f.cloth([-6, -3, 0, 3, 6].map((x, i) => strand(r.body(x, -1), 94 - i * 2, 4, 3 + (i % 2), 0, 14, wind(i * 0.1))), LEATHER, { folds: 4 });
    f.next();
    r.limb(r.body(-7, -1), r.body(7, -1), 1.4, 1.4, WOOD); // a rope belt
  } else {
    // coat skirts behind, waistcoat, coat front, belt
    r.torso(coat, skin);
    f.next();
    const long = kind === 'sleuth' ? 4.8 : 3.3;
    f.cloth([-4.4, -2, 0.6, 3].map((x, i) => strand(r.body(x, -1), 106 - i * 7 + P.sway * 14, 5, long - i * 0.2, -8, 12, wind(i * 0.1))), coat, { folds: 3, lining: kind === 'pirate' ? LINING : BLACK, trim: kind === 'pirate' ? GOLD : coat, trimAt: 0.9 });
    f.next();
    f.poly([r.body(1.6, -13), r.body(5, -12), r.body(4.6, -1), r.body(2, -1)], kind === 'sleuth' ? NIGHT : PAPER, 0.7);
    for (let k = 0; k < 4; k++) f.dot(...r.body(3.4, -10 + k * 2.6), GOLD, 0.95);
    f.stroke(...r.body(1.4, -13), ...r.body(1.6, -1), kind === 'pirate' ? GOLD : coat, 0.85);
    f.next();
    r.limb(r.body(-4, -0.4), r.body(4.6, -0.8), 1.2, 1.2, LEATHER);
    f.dot(...r.body(3.4, -0.8), GOLD, 0.95);
  }

  // heads and hats
  const F = (x: number, y: number) => r.face(x, y);
  if (kind === 'golem') {
    head(r, HEAD_GOLEM, DEAD, [EYE, 0.7]);
    f.next();
    r.limb(F(-3.4, 5), F(-6.4, 5), 1, 1.5, BLADE); // the bolt through its neck
  } else {
    if (kind === 'pirate') for (let k = 0; k < 4; k++) { f.next(); f.tube(strand(F(-4.4 - k * 0.4, -2 + k), 108 + P.sway * 12, 5, 2.4, 10, 14, wind(k * 0.1)), 1.7, 0.8, HAIR); }
    head(r, HEAD_MAN, skin, [kind === 'sleuth' ? EYE : PAPER, 0.95]);
    f.next();
    if (kind === 'pirate') {
      // an eye patch, a black beard in two plaits, a gold ring, a tricorn with a skull on it
      f.stroke(...F(-4, -3.4), ...F(4.6, 0), INK, 0.6);
      f.disc(...F(3.6, -0.4), 1.5, INK, 0.5);
      f.next();
      f.pelt(F(1.4, 5), F(1.8, 7.4), 2.6, 1.6, HAIR, { len: 4, fall: 0.9, seed: 4, sway: -P.sway * 0.3, gap: 3 });
      f.stroke(...F(1, 3), ...F(4, 3.4), HAIR, 0.95);
      f.dot(...F(-2.6, 2), GOLD, 0.98);
      f.next();
      f.poly([F(-8.4, -6.6), F(-6, -10.6), F(0, -13), F(6, -11), F(10, -7.4), F(6, -4.6), F(0, -4), F(-5, -4.4)], BLACK, (x) => 0.45 + (x - J.head[0]) * 0.03);
      f.stroke(...F(-8.4, -6.6), ...F(0, -4.4), GOLD, 0.6);
      f.stroke(...F(0, -4.4), ...F(10, -7.4), GOLD, 0.95);
      f.disc(...F(2.4, -8.6), 1.6, BONE, 0.95);
      f.dot(...F(2, -8.6), INK, 0.3), f.dot(...F(3.2, -8.6), INK, 0.3), f.stroke(...F(0.4, -6.4), ...F(4.6, -6.8), BONE, 0.8);
    } else if (kind === 'duelist') {
      // a black domino mask, a thin mustache, a wide plumed hat
      f.stroke(...F(-3, -1), ...F(5, -0.6), INK, 0.8, 1.6);
      f.dot(...F(1.6, -0.4), PAPER, 0.98), f.dot(...F(4.6, -0.4), PAPER, 0.98);
      f.stroke(...F(1.6, 2.8), ...F(4.8, 2.6), HAIR, 0.3);
      f.dot(...F(3.4, 5), HAIR, 0.3);
      f.next();
      f.ball(...F(0, -6.4), 4.8, 3.6, BLACK);
      f.next();
      f.tube([F(-9.6, -4), F(-3, -4.6), F(4, -4.8), F(10, -6.6)], 1.5, 1, BLACK);
      f.stroke(...F(-4, -6), ...F(5, -6.4), ROSE, 0.7);
      f.next();
      f.tube(strand(F(3, -7), -150 + P.sway * 14, 6, 3.2, 70, 12, wind(0)), 2, 0.6, ROSE); // the plume
    } else {
      // a deerstalker with its flaps up, a curved pipe
      f.next();
      f.ball(...F(0, -4.6), 5.8, 4, TWEED);
      f.next();
      r.limb(F(-6, -2.6), F(-8.6, -1.4), 1.6, 0.8, TWEED);
      r.limb(F(4.6, -3), F(9, -2), 1.6, 0.8, TWEED);
      for (let k = 0; k < 3; k++) f.groove(...F(-4 + k * 3.4, -8.4), ...F(-3.4 + k * 3.4, -2), -0.2);
      f.next();
      f.tube([F(3.8, 3.4), F(7, 4.6), F(9, 4)], 0.7, 0.9, WOOD);
      r.limb(F(9, 4.4), F(9.2, 2), 1.4, 1.4, WOOD);
      f.dot(...F(9.2, 1), FLAME, 0.7);
    }
  }

  // the near arm and what it holds
  const h = J.handN, wa = P.b;
  if (kind === 'pirate' || kind === 'duelist') {
    const L = kind === 'pirate' ? 21 : 27;
    f.next();
    if (kind === 'pirate') {
      const pts = [0, 7, 14, L].map((l, i): V => r.at(h, wa - i * 5, l));
      f.tube(pts, 1.8, 1.2, BLADE); // a broad curved cutlass
      for (let i = 0; i < 3; i++) f.stroke(...pts[i], ...pts[i + 1], BLADE, 0.98);
      r.limb(pts[3], r.at(pts[3], wa - 24, 3), 1.6, 0.3, BLADE);
      f.next();
      f.tube([r.at(h, wa + 90, 3), r.at(h, wa, 3), r.at(h, wa - 90, 3)], 1.3, 1.3, GOLD);
    } else {
      f.stroke(...h, ...r.at(h, wa, L), BLADE, 0.95, 1.2);
      f.stroke(...h, ...r.at(h, wa, 12), BLADE, 0.98, 1.6);
      f.next();
      f.ball(...r.at(h, wa, 1.6), 2.8, 2.6, GOLD);
    }
  } else if (kind === 'sleuth') {
    f.next();
    const top: V = [h[0], h[1] + 1];
    f.poly([[top[0] - 3, top[1] + 2], [top[0] + 3, top[1] + 2], [top[0] + 3.6, top[1] + 9], [top[0] - 3.4, top[1] + 9]], BLADE, 0.3);
    f.poly([[top[0] - 1.6, top[1] + 3.4], [top[0] + 2.4, top[1] + 3.4], [top[0] + 2.4, top[1] + 8], [top[0] - 1.6, top[1] + 8]], FLAME, 0.85);
    f.stroke(top[0], top[1], top[0], top[1] + 2, BLADE, 0.7);
  }
  r.arm('N', coat, skin);
  if (golem) {
    for (const [p, n] of [[J.handN, 0], [J.handF, 1]] as [V, number][]) {
      r.dim(n ? -0.12 : 0, () => { f.next(); f.ball(p[0], p[1], 5.6, 5.2, n ? DEAD : DEAD2); for (let k = 0; k < 3; k++) f.groove(p[0] - 2 + k * 3, p[1] - 4, p[0] - 1 + k * 3, p[1] + 1, -0.22); });
    }
    f.next();
    for (let k = 0; k < 4; k++) { const a = r.at(J.elN, P.an2 + P.lean + 90, 4 - k * 0.2), b = r.at(J.elN, P.an2 + P.lean - 90, 4); f.stroke(a[0] + (b[0] - a[0]) * (k / 4), a[1] + (b[1] - a[1]) * (k / 4), a[0] + (b[0] - a[0]) * ((k + 0.6) / 4), a[1] + (b[1] - a[1]) * ((k + 0.6) / 4), INK, 0.6); }
  } else {
    f.next(); // a turned-back cuff
    const c = r.at(J.elN, P.an2 + P.lean, 5.6);
    r.limb(c, r.at(c, P.an2 + P.lean, 1.4), 2.7, 2.9, kind === 'pirate' ? GOLD : kind === 'duelist' ? PAPER : TWEED);
  }
  const out = f.resolve({ rim: hex('#fff0cc'), contour: 0.16 });
  if (kind === 'sleuth' && P.c) for (let k = 1; k < 22; k++) for (let j = -k * 0.4; j <= k * 0.4; j++) { // the lantern's beam
    const X = Math.round(h[0] + 3 + k), Y = Math.round(h[1] + 6 + j);
    if (!out.alpha(X, Y)) out.set(X, Y, hex('#ffe080', Math.round(130 - k * 5)));
  }
  return out;
}

/** The figures' sheet: `<name>` (8, walking or standing ready) and `<name>_atk` (4: the blow, then held). */
export function buildFigureSheet(): SheetBuilder {
  const b = new SheetBuilder(FG.w, FG.h, FG.ax, FG.ay);
  const walk = (t: number, reach: number, o: Partial<Pose>): Pose => {
    const c = Math.cos(t * TAU), s = Math.sin(t * TAU);
    return pose(STAND, { ln1: 90 - c * reach, ln2: 90 - c * reach + 14 + Math.max(0, -s) * 40, lf1: 90 + c * reach, lf2: 90 + c * reach + 14 + Math.max(0, s) * 40, lean: 6, sway: 0.4 + wave(t) * 0.2, a: t, ...o });
  };
  const atk = (o: Partial<Pose>) => (i: number) => pose(STAND, { a: i / 4, sway: i ? 0.8 - i * 0.2 : 0.2, ...o, lean: (o.lean || 0) + (i ? 0 : -8) });
  const ANIMS: Record<Kind, [(t: number) => Pose, (i: number) => Pose]> = {
    pirate: [
      (t) => walk(t, 26, { an1: 60 + wave(t) * 14, an2: -8 + wave(t) * 10, af1: 110 - wave(t) * 20, af2: 60, b: -62 + wave(t, 0.1) * 8 }),
      (i) => pose(atk({ ln1: 118, ln2: 112, lf1: 52, lf2: 96, lean: 14, af1: 150, af2: 100 })(i), { an1: [-70, -20, 10, 16][i], an2: [-120, -10, 14, 20][i], b: [-150, -20, 20, 26][i] }),
    ],
    duelist: [
      // en garde: the point weaving
      (t) => pose(STAND, { ln1: 116, ln2: 96, lf1: 58, lf2: 100, oy: 1 + wave(t) * 0.6, lean: -2, an1: 40 + wave(t) * 4, an2: 0 + wave(t, 0.2) * 8, af1: 168, af2: -110 + wave(t) * 5, b: -12 + wave(t, 0.25) * 8, a: t, sway: wave(t) * 0.2 }),
      (i) => pose(atk({ ln1: 138, ln2: 140, lf1: 30, lf2: 94, lean: 20 })(Math.max(1, i)), { an1: [30, 6, 0, 0][i], an2: [-30, 0, 0, 0][i], af1: 196, af2: 186, b: [-6, 0, 0, 1][i] }),
    ],
    golem: [
      (t) => walk(t, 14, { an1: 70 + wave(t) * 10, an2: 40 + wave(t) * 10, af1: 60 - wave(t) * 10, af2: 30, lean: 8 }),
      (i) => pose(atk({ ln1: 112, ln2: 100, lf1: 66, lf2: 100 })(i), { lean: [-8, 16, 26, 26][i], an1: [-80, 0, 50, 54][i], an2: [-100, 20, 80, 84][i], af1: [-66, 8, 44, 48][i], af2: [-86, 24, 70, 74][i], oy: [0, 1, 3, 3][i] }),
    ],
    sleuth: [
      (t) => walk(t, 22, { an1: 40, an2: 4 + wave(t) * 5, af1: 110 - wave(t) * 18, af2: 84 }),
      (i) => pose(atk({ ln1: 108, ln2: 100, lf1: 64, lf2: 96, lean: 8 })(i), { an1: 10, an2: -14, af1: 110, af2: 90, c: 1 }),
    ],
  };
  for (const [k, [go, hit]] of Object.entries(ANIMS) as [Kind, [(t: number) => Pose, (i: number) => Pose]][]) {
    b.add(k, ...Array.from({ length: 8 }, (_, i) => figure(k, go(i / 8))));
    b.add(k + '_atk', ...[0, 1, 2, 3].map((i) => figure(k, hit(i))));
  }
  return b;
}
