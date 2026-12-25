// The castle's creatures, redrawn with form shading (0.24.0): wild dogs, harpies, bell
// wraiths, frost crawlers, the Hookjaw, the Devourer, the mire eel and the Gloomcaster here;
// the ooze, grub, moth, Gravehand, tome, chair and spider in art_beasts2.ts.
//
// Each keeps its old cell, anchor, animation names and design. What the game plays as a loop
// (a run, a flap, a crawl) has twice the frames it had: `SheetBuilder.smooth` records that,
// and Sprite.anim() plays those twice as fast, so no enemy's timing changed. What the game
// picks by number (a wind-up, a bite) has the same frames as before.
// Everything faces right; sprites are mirrored in game.
import { SheetBuilder, PixelCanvas } from './pixel';
import { FormCanvas, made, ramp, Ramp, strand, V } from './form';

export * from './art_beasts2';

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;
/** `n` frames of a loop: draw(t) for t = 0, 1/n, ... */
const cycle = (n: number, draw: (t: number) => PixelCanvas) => Array.from({ length: n }, (_, i) => draw(i / n));
/** The light a round body of radius R centered on (cx, cy) gets at a pixel: for flat shapes that should look round. */
const round = (cx: number, cy: number, R: number) => (x: number, y: number) => {
  const nx = (x - cx) / R, ny = (y - cy) / R, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
  return 0.5 + 0.5 * (nx * 0.5 - ny * 0.65 + nz * 0.57);
};

const BONE = ramp('#2c2030', '#5e4a4c', '#94806c', '#c6b492', '#e8dcb8', '#fffbe6');
const IRON = made('metal', '#0c0e1c', '#242a3c', '#444c62', '#76819a', '#b4c0d4', '#f0f6ff');
const DARK = ramp('#0a0408', '#1c0a10', '#4a0a10'); // mouths, sockets
const EYE_R = ramp('#901010', '#ff3030', '#ffb0a0');
const EYE_Y = ramp('#a07010', '#ffd040', '#fff4b0');
const BRONZE = ramp('#2e1c0c', '#6a4a20', '#b08840', '#dcb860', '#fff0b0');

// ---------------------------------------------------------------- shared: a four-legged beast

/** Two-bone IK: the middle joint of a limb from (rx, ry) to (fx, fy). `bend` +1 or -1 picks which way it folds. */
function knee(rx: number, ry: number, fx: number, fy: number, l1: number, l2: number, bend: number): V {
  const dx = fx - rx, dy = fy - ry;
  const d = Math.max(Math.abs(l1 - l2) + 0.01, Math.min(l1 + l2 - 0.01, Math.hypot(dx, dy)));
  const a = Math.atan2(dy, dx) + Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)))) * bend;
  return [rx + Math.cos(a) * l1, ry + Math.sin(a) * l1];
}

// ---------------------------------------------------------------- wild dog

const DOG_FUR = made('fur', '#140c14', '#2c1e24', '#4a3634', '#6e5446', '#987a5c', '#c4a880');
const DOG_RAW = ramp('#2c0610', '#641420', '#a03028', '#d06848');

// its head, drawn by hand: a-f fur, g eye, n nose, t teeth, x the dark of its mouth, r gums
const DOG_HEAD = {
  shut: ['...f...........', '..ede.d........', '..cdeed........', '.bdeefee.......', 'bcdeegxeee.....', 'abcdeexeeefee..', 'abccdeeddddexn.', '.abcctxtxtxtx..', '..abbcccbcbb...', '...aabbbbb.....'],
  open: ['...f...........', '..ede.d........', '..cdeed...eee..', '.bdeefeeeeefexn', 'bcdeegxeeddeex.', 'abcdeexdrtxtxt.', 'abccdxrrxx.....', '.abccxrrr.t....', '..abccrrrtxt...', '...aabcccbcb...', '.....aabbbb....'],
};
interface DogPose {
  body: V; // the middle of the chest
  arch: number; // px the spine bows up in the middle (- sags)
  tip: number; // px the hips sit below the shoulders
  feet: [V, V, V, V]; // hind far, hind near, fore far, fore near: [forward of its hip, off the ground]
  head: V;
  open: boolean;
  tail: number; // degrees above straight back
}

export function buildDogSheet(): SheetBuilder {
  const b = new SheetBuilder(60, 40, 30, 23);
  const G = 34; // the ground
  const draw = (q: DogPose, t = 0) => {
    const f = new FormCanvas(60, 40);
    f.clipY = G;
    const [cx, cy] = q.body, hip: V = [cx - 15, cy - 0.5 + q.tip], loin: V = [cx - 8, cy - 1.4 + q.tip * 0.5 - q.arch];
    const leg = (i: number, x: number, y: number, dim: number) => {
      const hind = i < 2, fx = x + q.feet[i][0], fy = G - 1 - q.feet[i][1];
      f.bias = dim;
      f.next();
      if (hind) {
        // haunch, a stifle pointing forward, a hock pointing back
        const hock: V = [fx - 2.6, fy - 4.6], st = knee(x, y, hock[0], hock[1], 5.4, 5.6, -1);
        f.limb(x, y, ...st, 3.1, 1.9, DOG_FUR);
        f.limb(...st, ...hock, 1.7, 1, DOG_FUR);
        f.limb(...hock, fx, fy, 1, 0.9, DOG_FUR);
      } else {
        const el = knee(x, y, fx, fy - 1, 5.6, 6.6, 1);
        f.limb(x, y, ...el, 2.4, 1.5, DOG_FUR);
        f.limb(...el, fx, fy - 0.6, 1.4, 0.9, DOG_FUR);
      }
      f.limb(fx - 0.4, fy, fx + 2, fy + 0.2, 1.1, 0.9, DOG_FUR);
      f.dot(fx + 3, fy + 0.6, BONE, 0.85 + dim);
      f.dot(fx + 1.6, fy + 1, BONE, 0.6 + dim);
      f.bias = 0;
    };
    leg(0, hip[0] + 2, hip[1] + 1, -0.24);
    leg(2, cx + 1.4, cy + 1.6, -0.24);
    // the tail: a ragged brush
    f.next();
    f.tube(strand([hip[0] - 1, hip[1] - 1.4], 180 + q.tail, 6, 2.1, -20, 26, t), 1.5, 0.7, DOG_FUR);
    // the trunk: haunch, a loin sucked in with hunger, the deep barrel of the ribs
    f.next();
    f.ball(hip[0] + 1.4, hip[1] + 0.4, 4.6, 4.1, DOG_FUR);
    f.limb(...hip, ...loin, 3.6, 3, DOG_FUR);
    f.limb(...loin, cx - 2, cy, 3, 4.8, DOG_FUR);
    f.ball(cx - 0.8, cy + 0.4, 5.6, 5.4, DOG_FUR);
    for (let k = 0; k < 4; k++) f.groove(cx - 6 + k * 2, cy - 1 + (k === 0 ? 1 : 0), cx - 5.4 + k * 2, cy + 4 - Math.abs(k - 2) * 0.6, -0.26);
    // a patch of mange, raw underneath
    f.dot(hip[0] + 2, hip[1] - 1, DOG_RAW, 0.5);
    f.dot(hip[0] + 3, hip[1] - 1, DOG_RAW, 0.8);
    f.dot(hip[0] + 3, hip[1], DOG_RAW, 0.4);
    leg(1, hip[0] + 1.2, hip[1] + 1.6, 0);
    leg(3, cx + 0.4, cy + 2.2, 0);
    // neck, with its hackles up along it and down the spine
    const [hx, hy] = q.head;
    f.next();
    f.limb(cx + 0.5, cy - 1, hx - 1.5, hy + 0.6, 4.2, 3, DOG_FUR);
    for (let k = 0; k < 7; k++) {
      const u = k / 6, x = cx - 8 + (hx + 5 - cx) * u, y = cy - 4.6 - q.arch * (1 - u) + (hy - cy + 1.6) * u * u;
      f.stroke(x, y + 1, x - 2.2, y - 1.8 - Math.sin(u * Math.PI) * 1.6, DOG_FUR, k % 2 ? 0.75 : 0.4);
    }
    f.next();
    const key: Record<string, [Ramp, number]> = { g: [EYE_R, 0.6], n: [DARK, 0], x: [DARK, 0.2], t: [BONE, 0.95], r: [DOG_RAW, 0.6] };
    'abcdef'.split('').forEach((c, i) => (key[c] = [DOG_FUR, (i + 0.5) / 6]));
    f.stamp(q.open ? DOG_HEAD.open : DOG_HEAD.shut, key, hx, hy, 4, 5);
    if (q.open && (t * 12) % 4 < 2) f.stroke(hx + 6, hy + 4, hx + 6, hy + 5 + (t * 12) % 4, SPIT, 0.6);
    return f.resolve({ contour: 0.2 });
  };
  const pose = (o: Partial<DogPose>): DogPose => ({ body: [35, 21], arch: 0, tip: 0.6, feet: [[2, 0], [0, 0], [1, 0], [-1, 0]], head: [44, 16], open: false, tail: 12, ...o });
  // a gallop: hind feet land one after the other and drive, then the fore feet, the spine
  // bowing as they gather under it and stretching out flat as it flies
  b.smooth('run', 3, ...cycle(12, (t) => {
    const a = t * TAU, gather = Math.cos(a);
    const foot = (ph: number, reach: number): V => {
      const u = a + ph * TAU;
      return [Math.sin(u) * reach, Math.max(0, Math.cos(u)) * 5];
    };
    return draw(pose({
      body: [35, 20.6 - Math.sin(a + 0.6) * 1.3], arch: gather * 1.7, tip: Math.sin(a) * 1.4 + 0.4,
      feet: [foot(0.02, 8), foot(0.14, 8), foot(0.5, 7.5), foot(0.62, 7.5)], head: [45 + Math.sin(a) * 0.8, 16.4 + Math.cos(a - 0.8) * 1.4], open: true, tail: 22 + gather * 16,
    }), t);
  }));
  b.add('stand', draw(pose({ feet: [[3, 0], [-1, 0], [2, 0], [-1, 0]], tail: -40 })));
  b.add('crouch', draw(pose({ body: [34, 26], tip: -2.6, arch: -0.4, feet: [[4, 0], [1, 0], [4, 0], [1, 0]], head: [44, 23], open: true, tail: 40 }), 0.3));
  b.add('leap', draw(pose({ body: [36, 18], tip: 2.6, arch: -0.8, feet: [[-9, 3], [-7, 1], [9, 11], [10, 8]], head: [46, 13], open: true, tail: 8 }), 0.6));
  return b;
}
const SPIT = ramp('#6a8a90', '#c8e0e0');

// ---------------------------------------------------------------- harpy

const H_SKIN = ramp('#4a3050', '#86607a', '#c49a9c', '#eccab8', '#fff0e0');
const H_WING = ramp('#100a24', '#221640', '#3a2660', '#5c3f86', '#8a66ac', '#bc9cd0');
const H_HAIR = ramp('#4a4468', '#8a84ac', '#c8c4dc', '#f8f6ff');
const TALON = ramp('#3a2010', '#7a5020', '#c09038', '#f0d080');
const HARPY_FACE = ['.hhhhh..', 'hhhhhhh.', 'hhkcddh.', 'hkbcxgd.', 'hkbccdde', '.kbccdd.', '..bcxxt.', '..abxxt.', '...bcc..'];

/** A winged woman gone feral: `flap` -1 (wings down) .. 1 (up), `late` the same beat a moment before. */
function harpy(f: FormCanvas, cx: number, cy: number, flap: number, late: number, dive: boolean, t: number) {
  const lean = dive ? 0.75 : 0.22, s = Math.sin(lean), c = Math.cos(lean);
  /** A point on her body: px down the spine from the shoulders, px forward of it. */
  const at = (d: number, w: number): V => [cx - s * d + c * w, cy - 6 + c * d + s * w];
  /** A wing: shoulder, elbow, wrist, and flight feathers fanned from the hand and hung from the forearm. */
  const wing = (dir: number, dim: number) => {
    const up = dive ? 0.55 : flap, tipUp = dive ? 0.25 : late;
    const ang = (deg: number, len: number, p: V): V => [p[0] + dir * Math.cos(deg * DEG) * len, p[1] - Math.sin(deg * DEG) * len];
    const S = at(1, dir * 1.4), E = ang(dive ? 60 : 26 + up * 44, 8.5, S), W = ang(dive ? 20 : 4 + up * 40, 9.5, E);
    const base = dive ? -22 : tipUp * 34 - 12;
    f.bias = dim;
    // primaries off the hand, longest in the middle; then secondaries back along the arm
    for (let k = 0; k < 7; k++) {
      const a = base - 74 + k * 14.5, len = 11 + Math.sin(((k + 1) / 7) * Math.PI * 0.8) * 4.5, p = ang(a, len, W), m = ang(a + 5, len * 0.55, W);
      f.next();
      f.limb(...W, ...m, 1.2, 1.6, H_WING, 0.8, (u) => -0.2 + u * 0.1);
      f.limb(...m, ...p, 1.6, 0.7, H_WING, 0.8, (u) => -0.08 + u * 0.32);
      f.groove(...W, ...p, -0.1);
    }
    for (let k = 0; k < 6; k++) {
      const u = k / 6, p: V = u < 0.5 ? [S[0] + (E[0] - S[0]) * u * 2, S[1] + (E[1] - S[1]) * u * 2] : [E[0] + (W[0] - E[0]) * (u * 2 - 1), E[1] + (W[1] - E[1]) * (u * 2 - 1)];
      const q = ang(base - 84 + u * 10 - (1 - u) * 16, 8 + u * 3.5, p);
      f.next();
      f.limb(...p, ...q, 1.5, 1.4, H_WING, 0.8, (v) => -0.2 + v * 0.26);
    }
    // the arm, clothed in small feathers, and the claw at its wrist
    f.next();
    f.limb(...S, ...E, 2, 1.7, H_WING);
    f.limb(...E, ...W, 1.8, 1.3, H_WING);
    f.stroke(...E, ...W, H_WING, 0.95);
    f.dot(W[0] + dir, W[1] - 1.6, TALON, 0.8);
    f.bias = 0;
  };
  wing(1, -0.2);
  wing(-1, 0);
  // the fan of her tail
  for (let k = 0; k < 4; k++) {
    const p = at(13, -1.4), a = (104 + k * 14 + (dive ? 40 : Math.sin(t * TAU + k) * 5)) * DEG;
    f.next();
    f.limb(...p, p[0] + Math.cos(a) * 10, p[1] + Math.sin(a) * 10, 1, 1.5, H_WING, 0.8, (u) => -0.24 + u * 0.3);
  }
  // legs: feathered thighs, bare scaled shanks and great hooked feet that clutch and open
  for (const [w, dim, ph] of [[1.6, -0.22, 0.4], [-0.6, 0, 0]]) {
    const sw = dive ? -1 : Math.sin(t * TAU - 1.2 - ph), hip = at(12, w), kn: V = [hip[0] + 2.6 + sw, hip[1] + 4.2], an: V = [kn[0] - 1.6 + sw * 1.6, kn[1] + 5];
    f.bias = dim;
    f.next();
    f.limb(...hip, ...kn, 2.7, 1.6, H_WING);
    f.next();
    f.limb(...kn, ...an, 1, 0.9, TALON);
    const grip = dive ? 1 : 0.5 - sw * 0.4;
    for (const [dx, dy, l] of [[3 + grip, 1.6, 0.9], [1.6, 3, 0.7], [-2.4, 1.8, 0.45]]) {
      f.stroke(...an, an[0] + dx, an[1] + dy, TALON, l);
      f.dot(an[0] + dx, an[1] + dy + 1, BONE, 0.9);
    }
  }
  f.bias = 0;
  // her body: starved ribs and belly, feathers creeping up from the hips and over the breast
  f.next();
  f.limb(...at(11, 0), ...at(6, 0.2), 2.8, 2.1, H_SKIN);
  f.limb(...at(6, 0.2), ...at(1.5, 0), 2.1, 2.9, H_SKIN);
  for (let k = 0; k < 2; k++) f.groove(...at(5 + k * 1.8, 0.4), ...at(4.4 + k * 1.8, 2.8), -0.2);
  f.next();
  f.ball(...at(12, 0), 3.7, 2.6, H_WING);
  for (let k = 0; k < 4; k++) f.stroke(...at(10.6, -2.6 + k * 1.7), ...at(9 - (k % 2), -2.8 + k * 1.8), H_WING, 0.5 + k * 0.1);
  f.next();
  f.ball(...at(3.4, 1.7), 1.9, 1.5, H_WING); // a ruff of down across her chest
  f.next();
  f.limb(...at(1, 0), ...at(-2.4, 0.8), 1.2, 1.1, H_SKIN); // throat
  // hair, streaming off behind; then the face, screaming
  const h = at(-4, dive ? 2.6 : 1.2);
  f.next();
  for (let k = 0; k < 3; k++) f.tube(strand([h[0] - 1.6, h[1] - 2 + k * 1.6], (dive ? 205 : 158) - k * 16 + flap * 12, 5, 2.4 - k * 0.3, 26, 24, t + k * 0.2), 1.6, 0.4, H_HAIR);
  f.next();
  const key: Record<string, [Ramp, number]> = { h: [H_HAIR, 0.7], k: [H_HAIR, 0.3], x: [DARK, 0], g: [EYE_Y, 0.7], t: [BONE, 0.95] };
  'abcde'.split('').forEach((ch, i) => (key[ch] = [H_SKIN, (i + 0.5) / 5]));
  f.stamp(HARPY_FACE, key, h[0], h[1], 4, 5, dive ? 0.35 : 0);
}

export function buildHarpySheet(): SheetBuilder {
  const b = new SheetBuilder(76, 72, 38, 38);
  const draw = (flap: number, late: number, t: number, dive = false) => {
    const f = new FormCanvas(76, 72);
    harpy(f, 39, 38 - (dive ? 0 : flap * 1.5), flap, late, dive, t);
    return f.resolve({ contour: 0.18 });
  };
  b.smooth('fly', 3, ...cycle(12, (t) => {
    const beat = (u: number) => Math.cos(u * TAU + 0.45 * Math.sin(u * TAU)); // down hard, up slow
    return draw(0.12 + 0.88 * beat(t), beat(t - 0.12), t);
  }));
  b.add('dive', draw(0, 0, 0.3, true));
  return b;
}

// ---------------------------------------------------------------- bell wraith

const ROBE = ramp('#08061a', '#161230', '#28224c', '#423a6c', '#665e92', '#9890bc');
const COLD = ramp('#3a90b0', '#a8f0ff', '#ffffff');
const WRAITH_SKULL = ['.bccc.', 'bccddc', 'bxxcxd', 'agxcgx', '.bcxd.', '.txtxt', '..xxx.', '..txt.'];

export function buildWraithSheet(): SheetBuilder {
  const b = new SheetBuilder(56, 64, 28, 34);
  /** `t`: where it is in its loop; `ring`: 0 bell lowered, 1 and 2 raised and swinging each way. */
  const draw = (t: number, ring: number) => {
    const f = new FormCanvas(56, 64);
    const cx = 26, top = 18, a = t * TAU;
    // the far side of the robe, hollow, its lining catching a cold light from inside
    const hem = (i: number, n: number, spread: number, len: number, late: number) => {
      const u = i / (n - 1) * 2 - 1;
      return strand([cx + u * 4.4, top + 8], 92 - u * spread, 7, len * (0.86 + 0.14 * Math.sin(i * 2.4)), 8 * u, 15, t + i * 0.13 + late);
    };
    f.next();
    f.bias = -0.26;
    f.cloth([0, 1, 2, 3, 4].map((i) => hem(i, 5, 17, 4.8, 0.4)), ROBE, { folds: 4 });
    f.bias = 0;
    // tatters, longer than the rest, trailing off into nothing
    for (let k = 0; k < 5; k++) {
      f.next();
      f.tube(strand([cx - 7 + k * 3.4, top + 27], 98 - k * 4, 5, 2.3 + (k % 2) * 0.8, 20, 34, t + k * 0.21), 1.9, 0.3, ROBE, 0.7);
    }
    f.next();
    f.cloth([0, 1, 2, 3, 4, 5].map((i) => hem(i, 6, 15, 4.2, 0)), ROBE, { folds: 5 });
    // shoulders and a mantle over them
    f.next();
    f.ball(cx + 0.4, top + 7.4, 6.6, 4.4, ROBE);
    for (let k = 0; k < 5; k++) f.stroke(cx - 5 + k * 2.6, top + 10, cx - 5.6 + k * 2.8, top + 12.6 + (k % 2) * 1.4, ROBE, 0.35 + k * 0.1);
    // a chain about its neck, with a dead key on it
    for (let k = 0; k < 6; k++) f.dot(cx - 2.4 + k * 1.5, top + 8 + Math.sin((k / 5) * Math.PI) * 3, IRON, k % 2 ? 0.95 : 0.6);
    // the cowl, and the skull that looks out of it
    f.next();
    f.tube([[cx - 1, top - 4], [cx - 4.6, top - 4.4 + Math.sin(a) * 0.5], [cx - 7.6, top - 1.6 + Math.sin(a - 0.7)]], 3, 0.7, ROBE);
    f.ball(cx + 1, top + 0.4, 5.8, 6.2, ROBE);
    f.next();
    f.poly([[cx, top - 3], [cx + 4, top - 4.4], [cx + 6.6, top - 1.6], [cx + 6.4, top + 3.4], [cx + 3.6, top + 6.4], [cx + 0.2, top + 4]], DARK, 0);
    f.stamp(WRAITH_SKULL, { a: [BONE, 0.1], b: [BONE, 0.25], c: [BONE, 0.45], d: [BONE, 0.65], x: [DARK, 0], g: [COLD, 0.6], t: [BONE, 0.7] }, cx + 3, top + 1, 2, 3);
    // the arm: a sleeve hanging open, a hand of bone, and the bell it tolls
    const lift = ring ? -9 : Math.sin(a) * 0.8, H: V = [cx + 13, top + 13 + lift], sw = (ring === 1 ? 26 : ring === 2 ? -26 : Math.sin(a - 0.8) * 7) * DEG;
    const sh: V = [cx + 3.6, top + 8], el: V = [cx + 8, top + 12 + lift * 0.4];
    f.next();
    f.cloth([[sh, el, H], [[sh[0] - 1, sh[1] + 3], [el[0] - 1, el[1] + 5], [H[0] - 3 + Math.sin(a), H[1] + 7.6]]], ROBE, { folds: 1.5 });
    f.next();
    f.limb(...el, H[0], H[1], 0.9, 0.8, BONE);
    // it hangs from the hand by its yoke and swings about it
    const B = (x: number, y: number): V => [H[0] + 1 + x * Math.cos(sw) - y * Math.sin(sw), H[1] + x * Math.sin(sw) + y * Math.cos(sw)];
    f.next();
    f.disc(...B(0.6, 13), 1.4, BRONZE, 0.55); // clapper
    f.next();
    f.stroke(...B(0, 0), ...B(0, 3.4), IRON, 0.8);
    f.poly([B(-2, 3.4), B(2, 3.4), B(3.4, 6), B(3.8, 9), B(5.4, 11.6), B(-5.4, 11.6), B(-3.8, 9), B(-3.4, 6)], BRONZE, (x, y) => {
      const u = ((x - H[0] - 1) * Math.cos(sw) + (y - H[1]) * Math.sin(sw)) / 5;
      return 0.42 + u * 0.34 + (u > 0.24 && u < 0.5 ? 0.3 : 0);
    });
    f.stroke(...B(-5, 11.4), ...B(5, 11.4), BRONZE, 0.3);
    f.stroke(...B(-3.6, 8.4), ...B(3.6, 8.4), BRONZE, 0.2);
    f.next();
    for (const k of [0, 1, 2]) f.stroke(H[0] + k, H[1] - 1, H[0] + k + 0.4, H[1] + 1.2, BONE, 0.9 - k * 0.15);
    const p = f.resolve({ contour: 0.14, rim: COLD[1] });
    // cold sparks drifting up off it
    for (let k = 0; k < 4; k++) {
      const u = (t + k / 4) % 1;
      p.set(cx - 10 + ((k * 7) % 20) + Math.sin(u * 6 + k) * 2, top + 40 - u * 30, u < 0.6 ? COLD[1] : COLD[0]);
    }
    return p;
  };
  b.smooth('float', 3, ...cycle(12, (t) => draw(t, 0)));
  b.add('ring', draw(0, 1), draw(0.25, 2));
  return b;
}

// ---------------------------------------------------------------- frost crawler

const SLUG = made('hide', '#0a1236', '#163064', '#2a5c96', '#4c92c4', '#8cccec', '#dcf6ff');
const SLUG_FOOT = ramp('#2e5a7c', '#7eb4d4', '#cdeaf8'); // the pale skirt it glides on
const ICE = ramp('#2a4c94', '#4c8cd0', '#86ccf4', '#ccf2ff', '#ffffff');
const EYE_C = ramp('#20a0b0', '#60ffff', '#e0ffff');

/**
 * The Frost Crawler: a slug of living meltwater (0.24.2; it used to be a six-legged beetle).
 * It moves the way a slug does: it stretches out along the surface, then draws its tail up
 * behind it, a swell running down its body from tail to head. Instead of spikes it carries a
 * crest of ice that has half melted and flows: tendrils that curl back, sway and bead at the
 * tips. Two eye stalks feel ahead of it. The surface it clings to is row 20 of the cell.
 */
export function buildCrawlerSheet(): SheetBuilder {
  const b = new SheetBuilder(32, 22, 16, 11);
  /** A tendril of the crest from (x, y), `len` long, leaning back and swaying by `sway`. */
  const tendril = (f: FormCanvas, x: number, y: number, len: number, sway: number) => {
    // it rises, leans back, then curls over like the lip of a wave, a bead hanging from the lip
    const mx = x - 1 + sway * 1, my = y - len * 0.6;
    const tx = mx - 2.2 + sway * 1.6, ty = my - len * 0.3;
    const bx = tx - 1.6 + sway * 0.6, by = ty + 1.3;
    f.next();
    f.limb(x, y, mx, my, 1.9, 1.3, ICE, 0.9, (u) => -0.4 + u * 0.22); // dark where it joins the body
    f.limb(mx, my, tx, ty, 1.3, 0.9, ICE, 1, () => -0.1);
    f.limb(tx, ty, bx, by, 0.9, 0.7, ICE);
    f.ball(bx, by + 0.6, 1, 1.1, ICE);
  };
  const draw = (ph: number) => {
    const f = new FormCanvas(32, 22);
    f.clipY = 20;
    const s = Math.sin(ph), stretch = 1 + 0.15 * s; // long while it surges, bunched while it gathers
    const x0 = 15 - 11 * stretch, x1 = 15 + 8.5 * stretch, n = 16;
    const pts: [number, number, number][] = [];
    for (let k = 0; k <= n; k++) {
      const u = k / n;
      // a teardrop: a thin tail, a hump behind the middle, a blunt head; a swell rides along it
      const swell = 0.5 + 0.5 * Math.sin(u * 6.5 - ph);
      const r = ((1 + 4.6 * Math.pow(Math.sin(Math.min(1, u * 1.08) * Math.PI * 0.86 + 0.16), 0.9)) * (0.86 + 0.24 * swell)) / Math.sqrt(stretch);
      pts.push([x0 + (x1 - x0) * u, 20 - r * 0.72, r]);
    }
    // the foot: a pale frill along the floor that ripples as it glides
    for (let k = 0; k <= n; k += 2) f.ball(pts[k][0], 19.4, pts[k][2] * 0.45 + 1.6 + Math.sin(k * 1.3 - ph * 2) * 0.5, 1.2, SLUG_FOOT);
    // the body, wet and banded
    f.next();
    for (const [x, y, r] of pts) f.ball(x, y, r, r, SLUG);
    for (let k = 3; k < n - 2; k += 3) f.groove(pts[k][0], pts[k][1] - pts[k][2] * 0.5, pts[k][0] - 0.6, 19, -0.14);
    for (let k = 4; k < n - 3; k += 4) f.dot(pts[k][0] + 1, pts[k][1] - pts[k][2] * 0.55, SLUG, 0.99); // the shine on it
    // head: two eye stalks swaying ahead, two short feelers under them
    const [hx, hy] = pts[n];
    f.next();
    for (const [dx, lift, late, dim] of [[0.5, 6.4, 0.8, -0.2], [2.6, 5.6, 0, 0]]) {
      const sw = Math.sin(ph - late) * 1.2;
      f.bias = dim;
      f.limb(hx + dx * 0.4, hy - 1, hx + dx + 1.6 + sw, hy - lift, 0.9, 0.6, SLUG);
      f.bias = 0;
      f.dot(hx + dx + 1.8 + sw, hy - lift - 0.6, EYE_C, dim ? 0.6 : 0.95);
    }
    f.stroke(hx + 2, hy + 1.6, hx + 4 + Math.sin(ph) * 0.6, hy + 2.6, SLUG, 0.7);
    // the crest: half-melted ice flowing off its back
    for (let k = 0; k < 5; k++) {
      const [x, y, r] = pts[3 + k * 2];
      tendril(f, x, y - r * 0.7, 3.6 + (k % 2) * 1.6 + Math.sin(ph + k) * 0.5, Math.sin(ph - k * 1.1));
    }
    // meltwater running down its flank
    f.dot(pts[6][0] + 1, pts[6][1] + 1 + ((ph / (Math.PI * 2)) * 4) % 4, ICE, 0.9);
    return f.resolve({ contour: 0.14 });
  };
  // dropping from a ceiling: drawn up into a ball, the crest streaming above it
  const curled = () => {
    const f = new FormCanvas(32, 22);
    f.ball(15, 13, 7.4, 6.2, SLUG);
    f.groove(11, 10, 18, 17, -0.14);
    f.dot(13, 10, SLUG, 0.99);
    f.next();
    f.ball(20, 15, 3, 2.8, SLUG);
    f.dot(21, 14, EYE_C, 0.95);
    for (let k = 0; k < 5; k++) tendril(f, 10 + k * 2.4, 9 - Math.sin((k / 4) * Math.PI) * 2, 3.4 + (k % 2) * 1.4, 0.4 - k * 0.2);
    return f.resolve({ contour: 0.14 });
  };
  b.smooth('crawl', 3, ...cycle(12, (t) => draw(t * TAU)));
  b.add('drop', curled());
  return b;
}

// ================================================================ experimental enemies (0.4.0)
// Hookjaw, Mire Eel, Gloomcaster, Rot Ooze, Grave Grub, Gravehand. AI in game/enemies_extra.ts.

// ---------------------------------------------------------------- hookjaw

interface HookjawPose {
  step: number; // -1..1 stride
  arm: 'down' | 'wind' | 'throw'; // the hook arm (front)
  cleaver: 0 | 1 | 2; // 0 lowered, 1 raised, 2 chopped down in front
}
const HJ_SKIN = made('hide', '#1a1428', '#34303e', '#565a56', '#808a70', '#acb48c', '#dce0b8'); // drowned-grey flesh
const SACK = made('cloth', '#2a1a1c', '#523a2c', '#80623e', '#ac8c58', '#d4b880', '#f2deb0'); // the stitched hood
const LEATHER = made('hide', '#140810', '#2e161a', '#502c24', '#784834', '#a06c4a');
const BLOOD = ramp('#3a0614', '#7e1020', '#c02c2c');

// a stitched sack (a-f, s its stitches) with one eyehole, over a jaw of bare bone (1-4)
const HJ_HEAD = [
  '...bcdd......',
  '..bcdeee.....',
  '.abdsdeee....',
  '.abcsdeeee...',
  '.absssdxxe..4',
  'aabcsdxxge.34',
  'aabssscxdd.3.',
  '.abcscdsdc34.',
  'ssabcbbcs.34.',
  '.ssxtx4x4x34.',
  '..1xrxrxx234.',
  '..112323334..',
  '...1122233...',
];
/**
 * The Hookjaw (redesigned in 0.24.1): a gaunt butcher, bent double under his own shoulders.
 * A stitched sack hides his head, all but the jaw: a great underslung jawbone with two tusks
 * that hook up past where his eyes should be. Long arms, a bloodied apron, a cleaver in the
 * back hand and a chained meat hook in the front one.
 */
export function buildHookjawSheet(): SheetBuilder {
  const b = new SheetBuilder(44, 42, 20, 22);
  const draw = (q: HookjawPose) => {
    const f = new FormCanvas(44, 42);
    const gx = 20, ground = 40;
    f.clipY = 40;
    /** A two-part limb from `a` through joint `j` to `e`. */
    const bent = (a: V, j: V, e: V, r: number, ramp2: Ramp = HJ_SKIN) => {
      f.limb(a[0], a[1], j[0], j[1], r, r * 0.85, HJ_SKIN);
      f.limb(j[0], j[1], e[0], e[1], r * 0.85, r * 0.75, ramp2);
    };
    // legs: bent at the knee, lifting as he steps, in heavy boots
    const leg = (hipX: number, st: number, dim: number) => {
      const foot: V = [hipX + st * 4 - 0.5, ground - 1.6 - Math.max(0, st) * 1.2];
      const k = knee(hipX, 29, foot[0], foot[1], 6.2, 6.2, -1);
      f.bias = dim;
      f.next();
      bent([hipX, 29], k, foot, 2);
      f.next();
      f.limb(foot[0] - 1.6, foot[1] + 0.6, foot[0] + 3, foot[1] + 0.6, 1.4, 1.2, LEATHER);
      f.limb(k[0] * 0.3 + foot[0] * 0.7, k[1] * 0.3 + foot[1] * 0.7, foot[0], foot[1], 1.9, 1.7, LEATHER); // the boot's shaft
      f.bias = 0;
    };
    leg(gx - 2.5, -q.step, -0.24);
    // cleaver arm (behind): the hand is where the old sprite had it, so the chop still lands
    const cl = q.cleaver;
    const hand: V = cl === 0 ? [gx - 7, 28] : cl === 1 ? [gx - 9, 6] : [gx + 13, 26];
    const elbow: V = cl === 0 ? [gx - 8, 22] : cl === 1 ? [gx - 10, 13] : [gx + 5, 23];
    f.bias = -0.2;
    f.next();
    bent([gx - 2, 16], elbow, hand, 1.7, SACK); // forearm wrapped in rags
    f.bias = 0;
    f.next();
    // the cleaver: a broad nicked blade with a bright edge
    const dir: V = cl === 0 ? [0.1, 1] : cl === 1 ? [0.35, -0.94] : [1, 0.12], nrm: V = [-dir[1], dir[0]];
    const at = (k: number, w: number): V => [hand[0] + dir[0] * k + nrm[0] * w, hand[1] + dir[1] * k + nrm[1] * w];
    f.poly([at(2, -1), at(11, -1.5), at(11, 4.5), at(3, 4)], IRON, (x, y) => {
      const w = (x - hand[0]) * nrm[0] + (y - hand[1]) * nrm[1];
      return w > 3 ? 0.95 : 0.42 + w * 0.06;
    });
    f.dot(...at(9, 0.5), IRON, 0.1); // the hole to hang it by
    f.dot(...at(7, 3), BLOOD, 0.5);
    f.dot(...at(8, 4), BLOOD, 0.8);
    // torso: narrow hips, a rack of ribs, shoulders humped up above the head
    f.next();
    f.limb(gx, 28, gx + 1.5, 19, 3.4, 4.8, HJ_SKIN);
    f.ball(gx + 1, 15.5, 6.4, 4.6, HJ_SKIN);
    for (let k = 0; k < 3; k++) f.groove(gx + 1, 19 + k * 2, gx + 5, 18.4 + k * 2, -0.26);
    for (const [x, y] of [[-4, 12], [-2, 11], [0.5, 10.8]]) f.ball(gx + x, y, 1.5, 1.3, HJ_SKIN); // the knobs of his spine
    f.groove(gx - 3, 13.4, gx + 4, 12.6, 0.14);
    // a butcher's apron, stained, hung from a strap over one shoulder
    f.next();
    f.poly([[gx - 3.4, 23], [gx + 5.4, 22.4], [gx + 6.4, 34], [gx - 3, 34.6]], LEATHER, (x, y) => 0.5 + (x - gx) * 0.035 - (y - 23) * 0.015);
    f.stroke(gx - 3.4, 23, gx + 5.4, 22.4, LEATHER, 0.85);
    f.stroke(gx + 3, 22.6, gx - 1, 13, LEATHER, 0.5);
    for (const [x, y] of [[gx + 2, 27], [gx + 3, 28], [gx + 2, 29], [gx - 1, 31], [gx + 4, 32]]) f.dot(x, y, BLOOD, 0.5);
    leg(gx + 2.5, q.step, 0);
    // the head, thrust forward and low: a stitched sack with one eyehole
    const hx = gx + 8.5, hy = 12.5;
    f.next();
    f.limb(gx + 4, 14, hx - 2, hy + 1, 2.6, 2.4, HJ_SKIN); // neck
    f.next();
    {
      const key: Record<string, [Ramp, number]> = { x: [DARK, 0], g: [EYE_Y, 0.7], s: [LEATHER, 0.1], r: [BLOOD, 0.5], t: [BONE, 0.9], '1': [BONE, 0.2], '2': [BONE, 0.45], '3': [BONE, 0.7], '4': [BONE, 0.95] };
      'abcdef'.split('').forEach((c, i) => (key[c] = [SACK, (i + 0.5) / 6]));
      f.stamp(HJ_HEAD, key, hx, hy, 5, 6);
    }
    // a loop of chain over the shoulder
    for (let k = 0; k < 6; k++) f.dot(gx - 5 + k * 2, 13 + Math.abs(k - 2.5) * 1.5, IRON, k % 2 ? 0.9 : 0.6);
    // hook arm (front), ending where the chain is thrown from
    f.next();
    if (q.arm === 'down') {
      bent([gx + 4, 15], [gx + 5.4, 21], [gx + 8, 25], 1.9, SACK);
      f.stroke(gx + 8, 25, gx + 9, 31, IRON, 0.4); // the hook hanging on a short chain
      f.stroke(gx + 9, 31, gx + 12, 32, IRON, 0.8, 1.5);
      f.stroke(gx + 12, 32, gx + 13, 29, IRON, 0.8, 1.5);
    } else if (q.arm === 'wind') {
      bent([gx + 4, 15], [gx + 1, 9], [gx - 4, 8], 1.9, SACK);
      f.stroke(gx - 4, 8, gx - 12, 4, IRON, 0.4); // chain whirled over the head
      f.stroke(gx - 12, 4, gx - 15, 1, IRON, 0.8, 1.5);
      f.stroke(gx - 15, 1, gx - 13, -1, IRON, 0.8, 1.5);
    } else bent([gx + 4, 15], [gx + 9, 16.5], [gx + 15, 15], 1.9, SACK);
    return f.resolve({ contour: 0.2 });
  };
  b.smooth('walk', 3, ...cycle(12, (t) => draw({ step: Math.sin(t * TAU), arm: 'down', cleaver: 0 })));
  b.add('wind', draw({ step: 0, arm: 'wind', cleaver: 0 }));
  b.add('throw', draw({ step: 0.5, arm: 'throw', cleaver: 0 }));
  b.add('chop', draw({ step: 0, arm: 'down', cleaver: 1 }), draw({ step: 1, arm: 'down', cleaver: 2 }));
  return b;
}

// ---------------------------------------------------------------- devourer

interface DevourerPose {
  step: number; // -1..1 stride
  /**
   * Tentacles: undefined = walking on them; 'coil' = drawn in tight under it (the whirl's
   * warning); a number = whirling round, flung out flat, turned by that many radians.
   */
  whirl?: 'coil' | number;
  /** How far the body's two halves gape (radians, 0 = shut). */
  open: number;
  /** The whole body tipped forward (+) or back (-), radians. A bite pitches it mouth-down. */
  pitch?: number;
  /** Where the body's hinge (the back of the mouth) sits, if not the standing spot. */
  hinge?: V;
  /** The barbed tongue (its "hook") curled out of its mouth, getting ready to lash. */
  tongueOut?: boolean;
  /** Phase (0..1) of the ripple running down every tentacle as it walks. */
  slither?: number;
  /** Phase (0..1) of its front tentacles thrashing in the air (while it has her in its jaws). */
  flail?: number;
}

/** The Devourer's cell is this much wider on each side than its body needs, to hold the whirl. */
const DEV_PAD = 26;

const DEV_R = 14; // the body's radius: the whole body is the mouth
const D_SKIN = ramp('#180a28', '#34184a', '#5a2e6c', '#84508c', '#b27eaa', '#dcb4c8');
const D_BELLY = ramp('#341830', '#603448', '#985e60', '#c89480', '#eccaa6');
const D_LEG = ramp('#160824', '#321642', '#582c64', '#865088', '#b684a8');
const GUM = ramp('#4a0c18', '#8a1c2c', '#b83a48');
const MOUTH = ramp('#14020e', '#3a0818', '#6a1424');
const TONGUE = ramp('#7a2030', '#c04050', '#e4788a');
const SUCKER = ramp('#98607a', '#ecb8b4');
const EYE_O = ramp('#a03010', '#ff5a30', '#ffc0a0');

/**
 * The Devourer: nothing but a great round mouth on tentacles. Up close it spins and lashes
 * its tentacles out flat, far past its body (`whirl`). Its "hook" is its long barbed tongue
 * (the HookChain, drawn as tongue). The top and bottom halves of its body are its jaws, hinged
 * at the back. Its `bite` frames tip the whole body forward, mouth down, over the spot where
 * the hero's head is when she's held BITE_DX (16 px) in front of it, and are drawn over her.
 * AI in game/enemies_extra.ts.
 */
export function buildDevourerSheet(): SheetBuilder {
  const b = new SheetBuilder(64 + DEV_PAD * 2, 58, 28 + DEV_PAD, 34); // feet 22: the ground is row 56
  const draw = (q: DevourerPose) => {
    const f = new FormCanvas(64 + DEV_PAD * 2, 58);
    const gx = 26 + DEV_PAD, G = 56, R = DEV_R;
    const pitch = q.pitch || 0;
    const [hx, hy] = q.hinge ? [q.hinge[0] + DEV_PAD, q.hinge[1]] : [gx - 12, 30]; // hinges are given in the old 64-wide cell
    /** A point given in the body's own frame (x forward from the hinge, y down), turned by `a`. */
    const at = (lx: number, ly: number, a: number): V => [hx + lx * Math.cos(a) - ly * Math.sin(a), hy + lx * Math.sin(a) + ly * Math.cos(a)];
    const upA = pitch - q.open, lowA = pitch + q.open;
    /** One half of the round body (a half disk on the hinge line). */
    const half = (upper: boolean, a: number) => {
      const pts: V[] = [];
      for (let k = 0; k <= 16; k++) {
        const th = (upper ? Math.PI : 0) + (k / 16) * Math.PI;
        pts.push(at(R + R * Math.cos(th), R * Math.sin(th), a));
      }
      return pts;
    };
    /** A tapering tentacle through `pts`. */
    const tentacle = (pts: V[], w0: number, r: Ramp, dim: number, suckers: boolean) => {
      const n = pts.length - 1;
      f.bias = dim;
      f.next();
      for (let i = 1; i <= n; i++) f.limb(...pts[i - 1], ...pts[i], Math.max(0.5, (w0 / 2) * (1 - (i - 1) / (n + 4))), Math.max(0.5, (w0 / 2) * (1 - i / (n + 4))), r);
      f.bias = 0;
      if (suckers) for (let i = 2; i < n - 1; i += 2) f.dot(pts[i][0], pts[i][1] + 1, SUCKER, 0.8);
    };
    const center = at(R, 0, pitch); // middle of the body, for the legs and arms
    // tentacle legs: a row of them along its underside, each a tapering S-curve that bows
    // out past the body, comes back in and curls its tip against the floor. They turn with
    // the body, so when it tips forward to bite they sprout from its back, behind her, and
    // reach down to the floor. `step` sways them, back to front. Coiled, they're drawn in
    // under it; whirling, only the back row stands and the front row is flung out (`flung`).
    const LEGS = 8;
    const whirling = typeof q.whirl === 'number';
    const spread = q.whirl === 'coil' ? 16 : whirling ? 26 : 40; // how far apart the feet stand
    for (const back of [true, false]) {
      if (!back && whirling) continue;
      for (let k = back ? 1 : 0; k < LEGS; k += 2) {
        const u = k / (LEGS - 1); // 0 = rear leg .. 1 = front leg
        const lx = R + (u - 0.5) * R * 1.4;
        const hip = at(lx, Math.sqrt(R * R - (lx - R) ** 2) * 0.75, pitch);
        const sway = Math.sin(u * Math.PI * 2 + q.step * Math.PI);
        const out = u < 0.5 ? -1 : 1;
        const foot: V = [gx + 2 + (u - 0.5) * spread + sway * 2.5, G - 1];
        // control points: bow outward and up first, then sweep back down to the foot
        const c1: V = [hip[0] + out * ((q.whirl === 'coil' ? 2 : 6) + Math.abs(u - 0.5) * 10) + sway * 2, hip[1] - 2];
        const c2: V = [foot[0] - out * 5 - sway * 3, foot[1] - 9];
        const n = 14, pts: V[] = [];
        for (let i = 0; i <= n; i++) {
          const t = i / n, v = 1 - t;
          // a ripple runs down each tentacle from the hip to the tip, each one out of step
          // with its neighbors, strongest in the middle of its length
          const rip = q.slither === undefined ? 0 : Math.sin(t * 7 - q.slither * TAU + k * 1.9) * 2.2 * Math.sin(t * Math.PI * 0.9);
          pts.push([
            v * v * v * hip[0] + 3 * v * v * t * c1[0] + 3 * v * t * t * c2[0] + t * t * t * foot[0] + rip,
            v * v * v * hip[1] + 3 * v * v * t * c1[1] + 3 * v * t * t * c2[1] + t * t * t * foot[1] + rip * 0.25,
          ]);
        }
        pts.push([foot[0] + out * 2.5, foot[1] - 2]); // the tip curls up and outward off the floor
        if (q.flail !== undefined && !back) {
          // feeding: this one lets go of the floor and thrashes in the air, coiling and
          // snapping straight, each out of time with the others
          const w = q.flail * TAU + k * 2.1, reachOut = 15 + Math.sin(w) * 5;
          const up = -0.9 + Math.sin(w + 1) * 0.9; // from straight out to reaching overhead
          const aim = out > 0 ? up : Math.PI - up;
          pts.length = 0;
          for (let i = 0; i <= 12; i++) {
            const t = i / 12, curl = Math.sin(w + t * 4) * 1.4 * t; // the curl travels out to the tip
            const ang = aim + curl;
            const prev: V = i ? pts[i - 1] : hip;
            pts.push(i ? [prev[0] + Math.cos(ang) * (reachOut / 12) * 1.6, prev[1] + Math.sin(ang) * (reachOut / 12) * 1.6] : hip);
          }
        }
        tentacle(pts, back ? 2.6 : 3, D_LEG, back ? -0.26 : 0, !back);
      }
    }
    /**
     * Whirling: six tentacles flung out flat as it spins, seen side-on. Each one's angle round
     * the spin sets how far it reaches left or right (cos) and whether it's on the near side
     * of the body (sin > 0, drawn over it) or the far side (drawn behind, darker). Each
     * trails a bend against the spin.
     */
    const flung = (near: boolean) => {
      if (!whirling) return;
      for (let i = 0; i < 6; i++) {
        const a = (q.whirl as number) + (i * Math.PI) / 3;
        if (Math.sin(a) > 0 !== near) continue;
        const y0 = center[1] + 5 + ((i % 3) - 1) * 3;
        const root: V = [center[0] + Math.cos(a) * R * 0.5, y0];
        const tip: V = [center[0] + Math.cos(a) * 50, y0 + 4 + ((i % 2) * 2 - 1) * 3]; // flung far out past the body
        const bend = Math.sin(a) * 11; // trailing against the spin
        const mid: V = [(root[0] + tip[0]) / 2, (root[1] + tip[1]) / 2 - bend];
        const n = 16, pts: V[] = [];
        for (let j = 0; j <= n; j++) {
          const t = j / n, v = 1 - t;
          pts.push([v * v * root[0] + 2 * v * t * mid[0] + t * t * tip[0], v * v * root[1] + 2 * v * t * mid[1] + t * t * tip[1]]);
        }
        pts.push([tip[0] + Math.cos(a) * 2.5, tip[1] - 3 * Math.sin(a) - 1]); // the tip whips round
        tentacle(pts, 5, D_LEG, near ? 0 : -0.26, near);
      }
    };
    flung(false);
    // the inside of the mouth, between the halves
    if (q.open > 0.02) {
      f.next();
      f.poly([at(-1, 0, pitch), at(2 * R + 1, 0, upA), at(2 * R + 1, 0, lowA)], MOUTH, 0.6);
      if (q.open > 0.3) f.limb(...at(3, 1, pitch), ...at(2 * R - 5, 1, lowA - 0.15), 1.4, 1, TONGUE);
    }
    if (q.tongueOut) {
      // the tongue curled out past its teeth and up over its head, barb first
      const pts: V[] = [at(4, 1, pitch), at(2 * R + 4, 2, pitch), at(2 * R + 8, -4, pitch), at(2 * R + 4, -12, pitch), at(2 * R - 4, -R - 4, pitch)];
      f.next();
      for (let k = 1; k < pts.length; k++) f.limb(...pts[k - 1], ...pts[k], 1.6 - k * 0.15, 1.5 - k * 0.15, TONGUE);
      const tip = pts[pts.length - 1];
      f.poly([[tip[0] - 3, tip[1] + 1], [tip[0] - 1, tip[1] - 4], [tip[0] + 2, tip[1] + 1]], BONE, 0.9); // the barb
    }
    // the lower jaw: a pale, scarred belly. The upper: the hide, a ridge of bony knobs, the eyes.
    // Both are halves of one ball, so they are lit as one.
    const lit = round(center[0], center[1], R);
    f.next();
    f.poly(half(false, lowA), D_BELLY, lit);
    for (let k = 0; k < 3; k++) f.groove(...at(R - 6 + k * 4, 5, lowA), ...at(R - 4 + k * 4, 10, lowA), -0.2); // old scars
    f.stroke(...at(1, 0.6, lowA), ...at(2 * R - 1, 0.6, lowA), GUM, 0.5, 1.4);
    for (let k = 3; k < 2 * R - 1; k += 3) f.limb(...at(k, -0.2, lowA), ...at(k + 0.8, k % 2 ? -4.6 : -3.4, lowA), 1, 0.2, BONE); // teeth point up
    f.next();
    f.poly(half(true, upA), D_SKIN, lit);
    // the hide: creases that follow the curve of it, warts, and veins swelling under the skin
    for (let k = 0; k < 3; k++)
      for (let j = 0; j < 14; j++) {
        const th = (r: number, u: number) => at(R + r * Math.cos(Math.PI * (1 + u)), r * Math.sin(Math.PI * (1 + u)), upA);
        const r0 = R - 3 - k * 3.4, u0 = 0.1 + (j / 14) * 0.8, wob = Math.sin(j * 1.9 + k * 2) * 0.7;
        if ((j + k * 2) % 5) f.groove(...th(r0 + wob, u0), ...th(r0 + wob, u0 + 0.04), -0.13);
      }
    for (const [lx, ly] of [[6, -6], [10, -10], [14, -5], [17, -11], [9, -3], [20, -7]]) {
      f.next();
      f.ball(...at(lx, ly, upA), 1.5, 1.3, D_SKIN);
    }
    f.next();
    for (let k = 2; k < 15; k += 3) {
      const th = Math.PI + (k / 16) * Math.PI;
      const [x, y] = at(R + (R - 3) * Math.cos(th), (R - 3) * Math.sin(th), upA);
      f.groove(x, y, x, y, 0.2);
      f.groove(x, y + 1, x, y + 1, -0.16);
    }
    f.stroke(...at(1, -0.6, upA), ...at(2 * R - 1, -0.6, upA), GUM, 0.5, 1.4);
    for (let k = 2; k < 2 * R - 1; k += 3) f.limb(...at(k, 0.2, upA), ...at(k + 0.8, k % 2 ? 4.8 : 3.4, upA), 1, 0.2, BONE); // teeth point down
    // a cluster of eyes of all sizes, each in a socket of its own
    for (const [ex, ey, er] of [[2 * R - 7.5, -6, 2.5], [2 * R - 12.5, -9, 1.7], [2 * R - 4, -2.8, 1.2], [2 * R - 13, -4.6, 1.1], [2 * R - 7, -10.4, 1]]) {
      const [x, y] = at(ex, ey, upA);
      f.next();
      f.disc(x, y, er + 0.9, D_SKIN, 0.1);
      f.next();
      f.disc(x, y, er, EYE_O, 0.6);
      f.dot(x - 0.4, y - er * 0.5, EYE_O, 0.95);
      if (er > 1.5) f.stroke(x + 0.4, y - 1, x + 0.4, y + 1, DARK, 0);
    }
    flung(true);
    return f.resolve({ contour: 0.16 });
  };
  b.smooth('walk', 3, ...cycle(12, (t) => draw({ step: Math.sin(t * TAU), open: 0.05 + 0.02 * Math.sin(t * TAU * 2), slither: t })));
  // rears back with its tongue curled out, then lashes it (the tongue itself is the HookChain)
  b.add('wind', draw({ step: 0, open: 0.35, pitch: -0.2, hinge: [13, 31], tongueOut: true }));
  b.add('throw', draw({ step: 0.5, open: 0.45, pitch: 0.1 }));
  // the whirl: tentacles drawn in tight (the warning), then flung out flat as it spins
  b.add('coil', draw({ step: 0, open: 0.1, whirl: 'coil', hinge: [14, 33] }));
  b.add('whirl', ...[0, 1, 2, 3].map((k) => draw({ step: 0, open: 0.2, whirl: (k * Math.PI) / 6, hinge: [14, 27] })));
  // waiting for her: the whole body gapes open
  b.add('jaws', draw({ step: 0.5, open: 0.75, pitch: 0.15 }));
  // tipped forward and mouth down over her head, its front tentacles thrashing: four frames
  // of chewing (a crack open), then four clamped shut (Devourer.special picks the half)
  const biteHinge: V = [31, 7];
  b.add('bite',
    ...cycle(4, (t) => draw({ step: 0.5, open: 0.18, pitch: 1.05, hinge: biteHinge, flail: t })),
    ...cycle(4, (t) => draw({ step: 0.5, open: 0.04, pitch: 1.05, hinge: biteHinge, flail: t })));
  b.add('reel', draw({ step: -1, open: 0.5, pitch: -0.35, hinge: [12, 30] }));
  return b;
}

// ---------------------------------------------------------------- mire eel

const EEL = made('scales', '#0a1a1e', '#16342e', '#2c5640', '#4e7c4a', '#84a85c', '#c4d888');
const EEL_BELLY = ramp('#6a5a50', '#b0a078', '#e6dca8', '#fffbd8');
const EEL_FIN = ramp('#3a0c24', '#74203a', '#b84848', '#f08a5c');
const LURE = ramp('#1a7a70', '#60ffd0', '#e8fff0');

/** A thing of the mire: a serpent's body, a torn sail down its back, an angler's jaw and its light. */
export function buildEelSheet(): SheetBuilder {
  const b = new SheetBuilder(68, 40, 34, 20);
  const draw = (t: number, bite: number) => {
    const f = new FormCanvas(68, 40);
    const cy = 20, n = 26, ph = t * TAU;
    const pts: [number, number, number][] = [];
    for (let k = 0; k <= n; k++) {
      const u = k / n; // 0 tail .. 1 head
      pts.push([6 + u * 42, cy + Math.sin(u * 7.5 - ph) * 4.6 * (1 - u * 0.75), 0.9 + Math.sin(Math.min(1, u * 1.1) * Math.PI * 0.72) * 3.9]);
    }
    // the sail: spines with skin stretched between them, rippling a beat behind the body
    f.next();
    f.cloth(pts.filter((_, k) => k % 2 === 0 && k > 1).map(([x, y, r], i): V[] => {
      const h = 3 + Math.sin((i / 11) * Math.PI) * 4.4;
      return [[x, y - r * 0.6], [x - 1.4, y - r - h * 0.5], [x - 3.4 - Math.sin(ph - i * 0.7), y - r - h + (i % 2) * 1.8]];
    }), EEL_FIN, { folds: 11 });
    // the tail's fluke
    f.next();
    f.poly([[pts[2][0], pts[2][1]], [1, pts[0][1] - 6], [4, pts[0][1]], [0, pts[0][1] + 5.4]], EEL_FIN, 0.5);
    f.next();
    for (let k = 1; k <= n; k++) f.limb(pts[k - 1][0], pts[k - 1][1], pts[k][0], pts[k][1], pts[k - 1][2], pts[k][2], EEL);
    for (let k = 3; k <= n; k += 3) f.groove(pts[k][0], pts[k][1] - pts[k][2], pts[k][0] - 1.4, pts[k][1] + pts[k][2] * 0.3, -0.2); // bands
    f.next();
    for (let k = 4; k <= n; k++) {
      const [x0, y0, r0] = pts[k - 1], [x1, y1, r1] = pts[k];
      f.limb(x0, y0 + r0 * 0.66, x1, y1 + r1 * 0.66, r0 * 0.34, r1 * 0.34, EEL_BELLY, 0.6, () => (k % 2 ? -0.12 : 0));
    }
    // a pectoral fin, sculling
    f.next();
    const [qx, qy] = pts[21], sc = Math.sin(ph) * 1.6;
    f.poly([[qx, qy + 1], [qx - 5, qy + 5.6 + sc], [qx - 7.4, qy + 4 + sc], [qx - 3, qy + 0.4]], EEL_FIN, 0.7);
    // the head: a heavy underjaw with needle teeth standing up out of it
    const [hx, hy] = pts[n], open = 1.2 + bite * 5;
    f.next();
    f.poly([[hx, hy - 1], [hx + 10, hy - 1 - bite * 2], [hx + 11, hy + 1.4 + open], [hx, hy + 2.6]], DARK, 0.5);
    f.next();
    f.limb(hx - 3, hy + 2.4, hx + 10.4, hy + 2.4 + open, 2.4, 1.5, EEL_BELLY);
    f.limb(hx - 3, hy + 3.4, hx + 9, hy + 3.6 + open, 2, 0.9, EEL);
    f.next();
    f.ball(hx - 0.5, hy - 1, 5, 4.4, EEL);
    f.limb(hx, hy - 1.6, hx + 9.4, hy - 1.4 - bite * 2, 3.2, 1.5, EEL);
    for (let k = 0; k < 5; k++) {
      f.stroke(hx + 1.6 + k * 2, hy + 1.4 + open * (k / 5), hx + 2 + k * 2, hy - 1 + open * (k / 5) - (k % 2) * 1.4, BONE, 0.95);
      if (k < 4) f.stroke(hx + 2.4 + k * 2, hy + 0.6 - bite * k * 0.4, hx + 2.6 + k * 2, hy + 2 - bite * k * 0.4, BONE, 0.75);
    }
    for (let k = 0; k < 3; k++) f.stroke(hx - 4.4 - k * 1.5, hy - 2.4, hx - 4 - k * 1.5, hy + 1.6, EEL_FIN, k % 2 ? 0.8 : 0.4); // gills
    f.next();
    f.disc(hx + 2.4, hy - 3, 1.7, BONE, 0.98); // a milky blind eye
    f.dot(hx + 3, hy - 3, BONE, 0.55);
    // the light it carries on a stalk
    f.next();
    const lx = hx + 9 + Math.sin(ph) * 1.2, ly = hy - 10 + Math.cos(ph) * 0.8;
    f.tube([[hx - 1, hy - 5], [hx + 1.6, hy - 9.6], [hx + 6, hy - 12], [lx, ly]], 0.7, 0.4, EEL);
    f.next();
    f.disc(lx, ly + 1, 1.7, LURE, 0.5);
    f.dot(lx, ly + 1, LURE, 0.95);
    return f.resolve({ contour: 0.14 });
  };
  b.smooth('swim', 3, ...cycle(12, (t) => draw(t, 0)));
  b.add('bite', draw(0.12, 1));
  return b;
}

// ---------------------------------------------------------------- gloomcaster

const C_ROBE = ramp('#0a041a', '#1c0e34', '#341c54', '#54307a', '#7e52a0', '#b086c4');
const C_SKIN = ramp('#5a4a50', '#a8a098', '#d0c8c0');
const HEX = ramp('#5a1a8a', '#c060ff', '#f0c8ff', '#ffffff'); // its magic
const WOOD = made('wood', '#1e0e10', '#48281e', '#74482c', '#a47244', '#d0a468');
const GILT = ramp('#6a3c10', '#c08a30', '#ffdc78', '#fffbd8');

const GOAT = ['.cdd..', 'bcddd.', 'bxxcxd', 'bxgcgd', '.bccd.', '..bcd.', '..bccd', '...xx.'];
/**
 * The Gloomcaster (0.24.2): a thin figure in a narrow gown that widens only at the hem, where
 * it breaks into points hung with beaded tassels. A peaked hood, a short pointed mantle,
 * sleeves that trail to a point, a sash with long ends: everything on it hangs and sways.
 */
export function buildCasterSheet(): SheetBuilder {
  const b = new SheetBuilder(40, 52, 18, 30);
  /** `t`: where it is in its loop (0..1): the hem and tassels sway, the orb pulses, sparks drift round it. */
  const draw = (t: number, cast: boolean) => {
    const f = new FormCanvas(40, 52);
    const cx = 17, top = 13, ground = 48, a = t * TAU;
    const pulse = 0.5 - 0.5 * Math.cos(a);
    const wave = (k: number) => Math.sin(a - k * 0.9);
    /** A flat pointed strip of cloth. */
    const pennant = (pts: V[], lit: number) => f.poly(pts, C_ROBE, lit);
    // the staff: gnarled wood bound in gilt, its head a claw of two horns cradling the orb,
    // a charm swinging from it on a thread
    const sx = cx + 10, sy = cast ? top + 5 : top + 9, oy = sy - 4;
    f.limb(sx + 0.6, sy + 2, sx - 0.4, sy + 14, 0.9, 1, WOOD);
    f.limb(sx - 0.4, sy + 14, sx - 1, ground - 1, 1, 0.7, WOOD);
    f.dot(sx, sy + 8, GILT, 0.6);
    f.dot(sx - 1, sy + 8, GILT, 0.95);
    f.dot(sx, sy + 20, GILT, 0.6);
    f.next();
    f.limb(sx, sy + 1, sx - 3.4, sy - 2, 1, 0.8, WOOD);
    f.limb(sx - 3.4, sy - 2, sx - 2.4, sy - 6.4, 0.8, 0.3, WOOD);
    f.limb(sx, sy + 1, sx + 3.2, sy - 2.4, 1, 0.8, WOOD);
    f.limb(sx + 3.2, sy - 2.4, sx + 2, sy - 6.6, 0.8, 0.3, WOOD);
    f.stroke(sx + 2.6, sy - 0.6, sx + 3.2 + Math.sin(a) * 0.8, sy + 3, GILT, 0.3);
    f.dot(sx + 3.2 + Math.sin(a) * 0.8, sy + 4, HEX, 0.6);
    f.next();
    f.disc(sx, oy, (cast ? 3 : 2.2) + pulse * 0.7, HEX, 0.3);
    f.disc(sx, oy, (cast ? 1.9 : 1.2) + pulse * 0.5, HEX, 0.6);
    f.dot(sx, oy, HEX, 0.99);
    // the sash's long ends, trailing behind
    f.next();
    f.limb(cx - 2, top + 18, cx - 5.6 + wave(1) * 1.2, top + 25, 0.8, 0.6, GILT);
    f.limb(cx - 5.6 + wave(1) * 1.2, top + 25, cx - 7.4 + wave(2) * 2, top + 31, 0.6, 0.3, GILT);
    f.limb(cx - 1.4, top + 18, cx - 3.4 + wave(0) * 1, top + 27, 0.7, 0.3, GILT);
    // the gown: narrow all the way down, widening only at the hem, which breaks into points
    const hem: V[] = [];
    for (let k = 0; k <= 8; k++) hem.push([cx - 8 + k * 2.3 + wave(k) * 1.2, ground - 4 - (k % 2 ? 0 : 3) - Math.max(0, wave(k)) * 1.4]);
    const waistY = top + 17, span = ground - waistY;
    f.next();
    f.poly([[cx - 2.6, waistY], [cx + 3, waistY], ...hem.slice().reverse()], C_ROBE, (x, y) => {
      const d = (y - waistY) / span, u = (x - cx) / (3 + d * 7); // -1..1 across the cloth at this height
      return 0.46 + u * 0.2 + Math.sin(u * 6 + a * 0.5) * 0.13 * d; // folds that deepen toward the hem
    });
    for (let k = 1; k <= 7; k += 2) f.groove(cx - 1.6 + k * 0.5, waistY + 3, hem[k][0], hem[k][1] - 1, -0.16);
    // a beaded tassel hangs from each point of the hem and swings behind it
    for (let k = 1; k <= 7; k += 2) {
      const [x, y] = hem[k], sw = wave(k + 1.5) * 1.6;
      f.stroke(x, y, x + sw * 0.5, y + 2, GILT, 0.5);
      f.stroke(x + sw * 0.5, y + 2, x + sw, y + 3.6, GILT, 0.3);
      f.dot(x + sw, y + 4.4, HEX, cast ? 0.9 : 0.6);
    }
    // a thin body, the sash knotted at its waist, a stitched sigil on its chest
    f.next();
    f.limb(cx + 0.4, top + 9.5, cx + 0.2, waistY + 0.6, 2.8, 2.7, C_ROBE);
    f.stroke(cx - 2.6, waistY, cx + 3, waistY - 0.4, GILT, 0.6);
    f.dot(cx + 1, top + 13, HEX, cast ? 0.9 : 0.4);
    f.dot(cx, top + 14, HEX, cast ? 0.6 : 0.3);
    f.dot(cx + 2, top + 14, HEX, cast ? 0.6 : 0.3);
    // a short mantle over the shoulders, cut in points
    f.next();
    pennant([[cx - 3.6, top + 8], [cx + 4.4, top + 8], [cx + 5.4, top + 12], [cx + 3, top + 10.8], [cx + 1.6, top + 13.4], [cx, top + 11], [cx - 1.8, top + 13.2], [cx - 2.8, top + 10.8], [cx - 4.8, top + 12.4]], 0.68);
    // a peaked hood, its long tip falling down the back, and a pale hollow-eyed face in it
    f.next();
    f.limb(cx - 1.4, top + 1.4, cx - 6.2 + wave(0) * 0.8, top + 3.4, 2, 0.6, C_ROBE);
    f.limb(cx - 6.2 + wave(0) * 0.8, top + 3.4, cx - 7.8 + wave(1) * 1.4, top + 8, 0.6, 0.2, C_ROBE);
    f.ball(cx + 1, top + 4.2, 4.6, 4.8, C_ROBE);
    f.dot(cx - 7.8 + wave(1) * 1.4, top + 9, HEX, 0.6); // a bead on the hood's tip
    // the face of a goat's skull worn as a mask, deep in the hood
    f.next();
    f.poly([[cx, top + 1.6], [cx + 5, top + 1], [cx + 6.6, top + 4], [cx + 4, top + 9.4], [cx + 0.6, top + 7]], DARK, 0);
    f.stamp(GOAT, { b: [C_SKIN, 0.2], c: [C_SKIN, 0.5], d: [C_SKIN, 0.95], x: [DARK, 0], g: [HEX, cast ? 0.95 : 0.6] }, cx + 3, top + 5, 2, 3);
    // thin arms in sleeves that trail to a point: one on the staff, the other raised when casting
    f.next();
    f.limb(cx + 2, top + 10, sx, sy + 4, 1.2, 1, C_ROBE);
    pennant([[cx + 5, top + 10.6 + (sy + 4 - top - 10) * 0.4], [sx - 0.4, sy + 5], [sx - 3 + wave(2), sy + 12]], 0.4);
    f.ball(sx, sy + 4, 1.3, 1.3, C_SKIN);
    f.next();
    if (cast) {
      f.limb(cx - 1, top + 10, cx - 6, top + 3, 1.2, 1, C_ROBE);
      pennant([[cx - 2.4, top + 9.4], [cx - 5.6, top + 4.4], [cx - 8.4 + wave(3), top + 11]], 0.36);
      f.ball(cx - 6.4, top + 1, 1.4, 1.4, C_SKIN);
      f.disc(cx - 6.4, top - 1.6, 2.2 + pulse * 0.6, HEX, 0.35);
      f.dot(cx - 6.4, top - 1.6, HEX, 0.8);
    } else {
      f.limb(cx - 1, top + 10, cx - 3, top + 17.4, 1.2, 1, C_ROBE);
      pennant([[cx - 2.4, top + 13], [cx - 2.4, top + 18], [cx - 5 + wave(3), top + 23]], 0.36);
    }
    const p = f.resolve({ contour: 0.14 });
    // sparks: motes circling the orb and drifting up off the gown, each twinkling in its turn
    // (drawn after the outline, so they are bare points of light)
    const spark = (x: number, y: number, ph: number) => {
      const tw = Math.sin(a * 2 + ph);
      if (tw < -0.3) return;
      x = Math.round(x);
      y = Math.round(y);
      p.set(x, y, tw > 0.5 ? HEX[3] : HEX[2]);
      if (tw > 0.6) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) p.set(x + dx, y + dy, HEX[1]);
    };
    const n = cast ? 7 : 4;
    for (let k = 0; k < n; k++) {
      const o = a + (k / n) * TAU, r = (cast ? 6.5 : 5) + (k % 2) * 2;
      spark(sx + Math.cos(o) * r, oy + Math.sin(o) * r * 0.8, k * 1.7);
    }
    for (let k = 0; k < (cast ? 6 : 3); k++) {
      const rise = (t + k / 3) % 1;
      spark(cx - 8 + ((k * 7.3) % 18) + Math.sin(a + k) * 1.5, ground - 6 - rise * 22, k * 2.3 + 1);
    }
    return p;
  };
  b.smooth('idle', 6, ...cycle(12, (t) => draw(t, false)));
  b.smooth('cast', 6, ...cycle(12, (t) => draw(t, true)));
  return b;
}
