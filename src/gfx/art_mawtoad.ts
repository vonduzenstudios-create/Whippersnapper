// The Mawtoad: a toad the size of a cart, warty olive back, pale belly, a throat sac that
// swells before it strikes, and a mouth that is most of its head. Its own puppet (not the
// upright Rig): body, jaws, throat, an eye, a forearm, a folded hind leg. Bloated, it is a
// ball, drawn again for each heading so its light never turns with it.
import { SheetBuilder, PixelCanvas, hex } from './pixel';
import { FormCanvas, made, ramp } from './form';
import { Cell, Pose, V, DEG, keyed, bake, wave, pose, bust } from './puppet';

export const MAWTOAD_CELL: Cell = { w: 184, h: 132, ax: 88, ay: 120 };

const BACK = made('hide', '#080e0a', '#122014', '#20361c', '#365222', '#54702c', '#7c9240', '#b4bc64');
const BELLY = ramp('#3a3420', '#6a6238', '#9a9258', '#c4bc80', '#e6e0ac', '#f8f4d4');
const MAW = ramp('#1a040a', '#4a0c18', '#8a1a28', '#c0404a');
const WART = ramp('#3a4018', '#6e7430', '#a8a850', '#dcd88c');
const WEB = made('hide', '#10140a', '#2a3012', '#4c4c1c', '#74702e');
const TONGUE = ramp('#3e0c18', '#7c1e30', '#b84456', '#e08088', '#ffc0bc');
const BONE = ramp('#6a6048', '#c0b48c', '#f4ecd0');
const EYE = ramp('#6a3a06', '#c07a10', '#f0b828', '#fff08c');
const INK = ramp('#040604', '#101408');
const RIM = hex('#80c0a0');

const BASE: Pose = { ox: 0, oy: 0, air: 0, squat: 0.2, mouth: 0, throat: 0.3, eye: 1, arm: 78, reach: 0, tongue: 0, tilt: 0 };

export function mawtoad(P: Pose, cell: Cell = MAWTOAD_CELL, k = 1.5): { f: FormCanvas; head: V } {
  const f = new FormCanvas(cell.w, cell.h);
  const floor = cell.ay - P.air;
  const ry = 17 - P.squat * 4, c = Math.cos(P.tilt * DEG), s = Math.sin(P.tilt * DEG);
  const C: V = [cell.ax + P.ox, floor - (ry + 3) * k + P.oy];
  const B = (x: number, y: number): V => [C[0] + (x * c - y * s) * k, C[1] + (x * s + y * c) * k];
  const limb = (a: V, b: V, r0: number, r1: number, m = BACK, flat = 1) => f.limb(a[0], a[1], b[0], b[1], r0 * k, r1 * k, m, flat);
  const ball = (p: V, rx: number, ry2: number, m = BACK, flat = 1) => f.ball(p[0], p[1], rx * k, ry2 * k, m, P.tilt * DEG, flat);
  /** Three webbed fingers, spread flat (or trailing), knobbed at the tips. */
  const webbed = (hand: V, deg: number, len: number, r: number) => {
    const tips = [-24, 2, 26].map((a, i): V => [hand[0] + Math.cos((deg + a) * DEG) * (len - Math.abs(i - 1)) * k, hand[1] + Math.sin((deg + a) * DEG) * len * 0.42 * k]);
    f.next();
    f.poly([hand, tips[0], [(tips[0][0] + tips[1][0]) / 2 - k, (tips[0][1] + tips[1][1]) / 2], tips[1], [(tips[1][0] + tips[2][0]) / 2 - k, (tips[1][1] + tips[2][1]) / 2], tips[2]], WEB, 0.45);
    f.next();
    for (const t of tips) {
      limb(hand, t, r, r * 0.45);
      ball(t, r * 0.66, r * 0.6);
    }
  };
  /** Warts: a pale-tipped lump, its own shadow under it. */
  const wart = (p: V, r: number) => {
    f.shade(p, [p[0], p[1] + r * 0.6 * k], r * 1.5 * k, -0.14);
    f.next();
    ball(p, r, r * 0.85, BACK, 0.9);
    f.dot(p[0] + 0.3 * r * k, p[1] - 0.35 * r * k, WART, 0.9);
    if (r > 1.7) f.dot(p[0], p[1] - 0.35 * r * k, WART, 0.6);
  };
  // far hind leg and forearm, dim
  f.bias = -0.18;
  f.next();
  ball(B(-11, 5), 10, 8);
  webbed([B(-4, 0)[0], floor - 2 * k], 4, 8, 1.4);
  if (P.air <= 2) {
    limb(B(13, 5), [B(17, 5)[0], floor - 2.4 * k], 3.2, 1.8);
    webbed([B(17, 5)[0], floor - 2 * k], 4, 7, 1.2);
  }
  f.bias = 0;
  // the body: a heavy hump, dark mottling, a pale stripe down the side
  f.next();
  ball(B(-3, 0), 24, ry);
  ball(B(-9, -3 + P.squat * 2), 15, ry * 0.9);
  for (let i = 0; i < 9; i++) { // mottling: blotches, sunk into the skin
    const a = i * 2.4, r = 6 + ((i * 5) % 4) * 4, q = B(-5 + Math.cos(a) * r * 1.2, -4 + Math.sin(a) * r * 0.62 * (ry / 17));
    f.shade([q[0] - 2 * k, q[1]], [q[0] + (1 + (i % 3)) * k, q[1] + k], (1.8 + (i % 3) * 0.7) * k, -0.2);
  }
  f.tube([B(6, -9 + P.squat * 2), B(-4, -8 + P.squat * 2.4), B(-14, -4 + P.squat * 2), B(-22, 3)], 0.8 * k, 0.4 * k, WART); // the ridge of a gland
  for (const [wx, wy, wr] of [[-14, -11, 2.2], [-7, -14, 2.6], [1, -13.4, 1.9], [-19, -5, 1.9], [-10, -6, 1.5], [-3, -10, 1.6], [-22, 0, 1.4], [-16, -1.6, 1.2], [-5, -3, 1.3]]) wart(B(wx, wy * (ry / 17) + P.squat * 1.4), wr);
  // the belly: pale, loose, folded where it meets the floor
  f.next();
  ball(B(3, ry * 0.5), 18, ry * 0.52, BELLY);
  for (let i = 0; i < 4; i++) f.groove(...B(-9 + i * 2, ry * (0.36 + i * 0.15)), ...B(16 - i, ry * (0.4 + i * 0.15)), -0.13);
  // the near hind leg: a great folded thigh, barred, or flung out straight behind in a leap
  const hip = B(-13, 5), knee: V = [hip[0] - (6 + P.reach * 12) * k, hip[1] + (6 - P.reach * 4) * k];
  f.shade(hip, hip, 13 * k, -0.2);
  f.next();
  ball(hip, 11.4 - P.reach * 3, 8.8 - P.reach * 2);
  limb(hip, knee, 7 - P.reach * 2, 4.4);
  for (let i = 0; i < 3; i++) {
    const x = -4 + i * 4;
    f.shade([hip[0] + x * k, hip[1] - 7 * k], [hip[0] + (x - 2) * k, hip[1] + 1 * k], 1.5 * k, -0.2);
  }
  wart([hip[0] + 5 * k, hip[1] - 2 * k], 1.4);
  wart([hip[0] - 2 * k, hip[1] - 4 * k], 1.1);
  const foot: V = P.reach > 0.5 ? [knee[0] - 12 * k, knee[1] + 4 * k] : [hip[0] - 1 * k, floor - 2.2 * k];
  f.next();
  limb(knee, foot, 4.2, 2);
  webbed(foot, P.reach > 0.5 ? 176 : 4, 11, 1.6);
  // throat sac: a tight pale drum with veins in it when it fills
  const sac = B(17, 7 + P.throat * 2), sr = 6 + P.throat * 6;
  f.next();
  ball(sac, sr, 5 + P.throat * 5, BELLY);
  if (P.throat > 0.5) {
    f.next();
    ball([sac[0] + sr * 0.35 * k, sac[1] - sr * 0.2 * k], sr * 0.45, sr * 0.35, BELLY, 0.3);
    for (const a of [20, 50, 80, 110]) f.groove(...B(17 + Math.cos(a * DEG) * 2, 7 + P.throat * 2 + Math.sin(a * DEG) * 2), ...B(17 + Math.cos(a * DEG) * sr * 0.85, 7 + P.throat * 2 + Math.sin(a * DEG) * sr * 0.7), -0.16);
  } else for (let i = 0; i < 3; i++) f.groove(...B(12, 5 + i * 2), ...B(22 - i, 6 + i * 2), -0.16);
  // the mouth: wet red inside, ribbed, a tongue lying in it, small teeth like a saw
  const gape = P.mouth * 8, up = -3 - gape * 0.5, dn = 5 + gape;
  if (P.mouth > 0.15) {
    f.next();
    f.poly([B(7, -1), B(29, up + 2), B(28, dn - 1), B(9, 4)], MAW, (x, y) => 0.12 + Math.max(0, (y - B(18, 0)[1]) * 0.02) + (x - C[0]) * 0.004);
    for (let i = 0; i < 3; i++) f.groove(...B(12 + i * 4, up * 0.6 + 1), ...B(13 + i * 4, dn * 0.6), -0.1);
    f.next();
    if (P.tongue > 0) {
      f.tube([B(12, 3 + gape * 0.5), B(20, 4 + gape * 0.8), B(24 + P.tongue * 5, 6 + gape + P.tongue * 3), B(26 + P.tongue * 7, 8 + gape + P.tongue * 5)], 2.6 * k, 3.2 * k, TONGUE);
      f.groove(...B(14, 3 + gape * 0.5), ...B(26 + P.tongue * 6, 7 + gape + P.tongue * 4), -0.2);
    } else f.tube([B(11, 3 + gape * 0.5), B(17, 1 + gape * 0.55), B(24, 3 + gape * 0.8)], 2.4 * k, 2 * k, TONGUE);
  }
  // jaws: a wide pale lower lip, a blunt warty snout
  f.next();
  limb(B(8, 5), B(27, dn + 0.5), 6, 3.2, BELLY);
  f.tube([B(9, 1.4), B(19, 2 + gape * 0.5), B(28.4, dn - 1.4)], 1.1 * k, 1 * k, BACK); // the lip
  if (P.mouth > 0.4) for (let i = 0; i < 7; i++) f.stroke(...B(15 + i * 2, 1.4 + gape * (0.35 + i * 0.085)), ...B(15.4 + i * 2, -0.2 + gape * (0.33 + i * 0.083)), BONE, 0.9);
  f.next();
  limb(B(5, -6), B(29, up), 9.8, 4.4, BACK);
  ball(B(28.4, up + 0.6), 4.2, 4, BACK);
  f.tube([B(8, 2.6), B(19, up * 0.5 + 3.2), B(29.6, up + 3.6)], 1.2 * k, 0.9 * k, BACK);
  f.groove(...B(9, 3.4), ...B(30, up + 4.4), -0.3); // the lip line
  if (P.mouth > 0.4) for (let i = 0; i < 8; i++) f.stroke(...B(13 + i * 2.1, 3 - gape * i * 0.06), ...B(13.3 + i * 2.1, 5 - gape * i * 0.06), BONE, 0.95);
  f.next();
  limb(B(29, up - 3.4), B(30.6, up - 2.6), 1.4, 1, BACK); // nostril
  f.dot(...B(31, up - 2.6), INK, 0.1);
  f.dot(...B(30.4, up - 2.8), INK, 0.1);
  for (const [x, y, r] of [[13, -9, 1.5], [18, -6.4, 1.2], [23, -5.4, 1], [15, -2, 1.1], [21, -1, 0.9]]) wart(B(x, y - gape * 0.5 * ((x - 6) / 23)), r);
  // the parotid gland behind the eye, swollen with poison
  f.next();
  ball(B(1, -9 + P.squat * 3), 5.4, 3, BACK);
  for (let i = 0; i < 4; i++) f.dot(...B(-2 + i * 2, -9.6 + (i % 2) + P.squat * 3), INK, 0.6);
  // the eye: a dome on top of the head, a gold iris, a slit
  const eye = B(11, -15 + P.squat * 3);
  f.shade(eye, eye, 7 * k, -0.16);
  f.next();
  ball(eye, 5.6, 5.2);
  f.next();
  if (P.eye > 0.3) {
    f.ball(eye[0] + k, eye[1] + 0.2 * k, 3.9 * k, 3.7 * k, INK, 0, 0.2);
    f.next();
    f.ball(eye[0] + 1.1 * k, eye[1] + 0.2 * k, 3.2 * k, 3 * k, EYE, 0, 0.7);
    for (let i = 0; i < 8; i++) f.stroke(eye[0] + 1.1 * k + Math.cos(i * 0.785) * 1.5 * k, eye[1] + Math.sin(i * 0.785) * 1.2 * k, eye[0] + 1.1 * k + Math.cos(i * 0.785) * 2.8 * k, eye[1] + Math.sin(i * 0.785) * 2.6 * k, EYE, i % 2 ? 0.2 : 0.6); // the iris is rayed
    f.next();
    f.ball(eye[0] + 1.2 * k, eye[1] + 0.2 * k, 2.6 * k, 0.75 * k, INK, 0, 0.1);
    f.dot(eye[0], eye[1] - 1.6 * k, EYE, 1);
    f.dot(eye[0] + 1, eye[1] - 1.6 * k, EYE, 1);
    f.next();
    f.tube([[eye[0] - 3.6 * k, eye[1] - 1.4 * k], [eye[0], eye[1] - 3.6 * k], [eye[0] + 4.4 * k, eye[1] - 2.2 * k]], 1 * k, 0.8 * k, BACK); // a heavy lid
  } else {
    f.tube([[eye[0] - 3.6 * k, eye[1] + 0.6 * k], [eye[0] + 0.4 * k, eye[1] + 1.8 * k], [eye[0] + 4.4 * k, eye[1] + 0.4 * k]], 0.9 * k, 0.7 * k, BACK);
    f.groove(eye[0] - 3 * k, eye[1] + 1.6 * k, eye[0] + 4 * k, eye[1] + 1.6 * k, -0.4);
  }
  // near forearm: elbow out, hand flat on the ground (or reaching in a leap)
  const sh = B(13, 7), el: V = [sh[0] + Math.cos(P.arm * DEG) * 8 * k, sh[1] + Math.sin(P.arm * DEG) * 8 * k];
  const hand: V = P.air > 2 ? [el[0] + 8 * k, el[1] + 2 * k] : [el[0] + 3 * k, floor - 2.2 * k];
  f.shade(sh, el, 6 * k, -0.2);
  f.next();
  limb(sh, el, 4.6, 3.6);
  limb(el, hand, 3.4, 1.9);
  f.shade([el[0] - 3 * k, el[1] - k], [el[0] + 3 * k, el[1] - 2 * k], 1.3 * k, -0.18);
  wart([sh[0] + k, sh[1] + 2 * k], 1.2);
  webbed(hand, 4, 8, 1.4);
  return { f, head: B(16, -6) };
}

/** Bloated into a ball and rolling: `roll` degrees round. */
function ballForm(roll: number): PixelCanvas {
  const C = MAWTOAD_CELL, f = new FormCanvas(C.w, C.h), R = 44, cx = C.ax, cy = C.ay - R - 2;
  const at = (deg: number, r: number): V => [cx + Math.cos((deg + roll) * DEG) * r, cy + Math.sin((deg + roll) * DEG) * r];
  // four useless limbs sticking out
  for (const a of [70, 110, 200, 240]) {
    const p = at(a, R + 3);
    f.ball(p[0], p[1], 7, 7, BACK);
  }
  f.next();
  f.ball(cx, cy, R, R, BACK, 0, 0.95);
  for (let i = 0; i < 12; i++) { // skin stretched tight: mottling, and veins standing out
    const p = at(120 + ((i * 47) % 200), 12 + ((i * 11) % 28));
    f.shade(p, [p[0] + 3, p[1] + 1], 3 + (i % 3) * 1.6, -0.18);
  }
  for (const [a, r, wr] of [[150, 30, 4], [190, 22, 3], [230, 34, 3.4], [270, 26, 2.6], [120, 36, 2.4]]) {
    f.next();
    f.ball(...at(a, r), wr, wr, BACK, 0, 0.9);
    f.dot(at(a, r)[0] + 1, at(a, r)[1] - 1, WART, 0.9);
  }
  f.next();
  const belly = at(60, 16);
  f.ball(belly[0], belly[1], 27, 27, BELLY, 0, 0.6);
  for (let i = 0; i < 5; i++) f.groove(...at(20 + i * 18, 14), ...at(24 + i * 15, 38), -0.14);
  // a mouth pressed shut by the pressure, cheeks puffed, both eyes bulging
  f.next();
  for (let i = 0; i < 9; i++) f.limb(...at(-34 + i * 7, 38), ...at(-27 + i * 7, 38), 1.6, 1.6, MAW, 0.6);
  for (const a of [-52, -74]) {
    const e = at(a, 36);
    f.next();
    f.ball(e[0], e[1], 7, 7, BACK);
    f.next();
    f.ball(e[0], e[1], 4.8, 4.8, EYE, 0, 0.8);
    f.dot(e[0], e[1], INK, 0.1);
    f.dot(e[0] + 1, e[1], INK, 0.1);
  }
  return f.resolve({ rim: RIM, contour: 0.12 });
}

const draw = (P: Pose) => mawtoad(P).f.resolve({ rim: RIM, contour: 0.14 });

const idle = (t: number): Pose => pose(BASE, { throat: 0.35 + wave(t) * 0.3, oy: wave(t) * 0.5, eye: t > 0.8 && t < 0.9 ? 0 : 1, squat: 0.2 + wave(t, 0.1) * 0.06 });
/** The tell before the tongue: it sinks, the sac fills, the mouth comes open. */
const tell = keyed(BASE, [
  [0, {}],
  [0.6, { squat: 0.7, throat: 1, mouth: 0.25, tilt: -4 }],
  [1, { squat: 0.6, throat: 0.9, mouth: 1, tilt: -7, ox: 2 }],
]);
const lash = (t: number): Pose => pose(BASE, { squat: 0.4, throat: 0.1, mouth: 1, tilt: -6 + wave(t) * 1.5, ox: 4 });
const crouch = keyed(BASE, [[0, {}], [1, { squat: 1, throat: 0.6, tilt: 8, arm: 60 }]]);
const leap = (t: number): Pose => pose(BASE, { air: 6, squat: 0, reach: 1, tilt: -22 + t * 44, arm: 20, mouth: 0.3, throat: 0.2 });
const spit = keyed(BASE, [
  [0, {}],
  [0.4, { throat: 1, squat: 0.5, tilt: -10, mouth: 0.1 }],
  [0.6, { throat: 0, squat: 0.2, tilt: -14, mouth: 1, ox: 3 }],
  [1, {}],
]);
/** Emptied out: flat on its belly, one eye shut, the tongue on the floor. */
const stun = (t: number): Pose => pose(BASE, { squat: 1, throat: 0.05 + Math.abs(wave(t)) * 0.2, mouth: 0.5, tongue: 1, eye: 0, tilt: 5, oy: 1.5 });
const swell = keyed(BASE, [
  [0, {}],
  [0.5, { throat: 1, squat: 0, mouth: 0, oy: -3 }],
  [1, { throat: 1, squat: -0.6, mouth: 0, oy: -8, tilt: -6 }],
]);

export function buildMawtoadSheet(): SheetBuilder {
  const C = MAWTOAD_CELL, b = new SheetBuilder(C.w, C.h, C.ax, C.ay);
  bake(b, 'idle', 10, idle, draw);
  bake(b, 'tell', 6, tell, draw, false);
  bake(b, 'lash', 2, lash, draw);
  bake(b, 'crouch', 4, crouch, draw, false);
  bake(b, 'leap', 4, leap, draw, false);
  bake(b, 'spit', 8, spit, draw, false);
  bake(b, 'swell', 6, swell, draw, false);
  b.add('ball', ...Array.from({ length: 16 }, (_, i) => ballForm((i / 16) * 360)));
  bake(b, 'stun', 6, stun, draw);
  return b;
}

export function mawtoadPortrait(angry: boolean): PixelCanvas {
  return bust((cell) => mawtoad(pose(BASE, { mouth: angry ? 1 : 0, throat: angry ? 1 : 0.4, ox: -22 }), cell, 2.4), RIM, 6);
}

/** 48x80, anchored bottom middle: `pod` (2, a gas pod swaying on its reed), `reed` (bare), `fallen` (the pod on the mud), `stump` (thorns). */
export function buildBogProps(): SheetBuilder {
  const b = new SheetBuilder(48, 80, 24, 80);
  const REED = ramp('#141c0c', '#2c3c14', '#4a5c20', '#6c8030'), POD = ramp('#3a1c40', '#6c3478', '#a05cb0', '#d498dc', '#f4d0f4');
  const THORN = made('wood', '#140c08', '#30201a', '#503830', '#74584a');
  const reed = (f: FormCanvas, bend: number) => {
    f.limb(24, 80, 24 + bend, 30, 1.6, 1.2, REED);
    f.limb(24 + bend, 30, 30 + bend * 2, 14, 1.2, 0.9, REED);
    for (const y of [64, 48]) f.limb(24, y, 13 - (y % 3), y - 12, 1, 0.4, REED);
    return [30 + bend * 2, 14] as V;
  };
  b.add('pod', ...[-1, 1].map((bend) => {
    const f = new FormCanvas(48, 80), tip = reed(f, bend);
    f.next();
    f.ball(tip[0] + 1, tip[1] + 9, 7, 8.5, POD);
    f.groove(tip[0] - 2, tip[1] + 3, tip[0] - 3, tip[1] + 15, -0.16);
    f.groove(tip[0] + 3, tip[1] + 3, tip[0] + 4, tip[1] + 15, 0.14);
    return f.resolve({ rim: RIM });
  }));
  const bare = new FormCanvas(48, 80);
  reed(bare, 0);
  b.add('reed', bare.resolve({ rim: RIM }));
  const fallen = new FormCanvas(48, 80);
  fallen.ball(24, 72, 8.5, 7, POD);
  fallen.groove(20, 67, 19, 77, -0.16);
  fallen.groove(28, 67, 29, 77, 0.14);
  b.add('fallen', fallen.resolve({ rim: RIM }));
  const st = new FormCanvas(48, 80);
  st.limb(24, 80, 24, 56, 9, 7, THORN);
  for (const [x, y, a] of [[16, 58, -130], [32, 58, -50], [24, 50, -90], [12, 68, -165], [36, 68, -15], [20, 52, -110], [29, 52, -70]]) {
    st.next();
    st.limb(x, y, x + Math.cos(a * DEG) * 13, y + Math.sin(a * DEG) * 13, 2, 0.3, THORN);
  }
  b.add('stump', st.resolve({ rim: RIM }));
  return b;
}
