// Things in the boss arenas that the fights are played with, form shaded. Two sheets: the small
// props (48x48 cells anchored at the center) and the tall ones (56x96, bottom middle).
import { PixelCanvas, SheetBuilder, hex } from './pixel';
import { FormCanvas, made, ramp, Ramp, V } from './form';
import { hash2 } from '../core/util';

const IRON = made('metal', '#0c0c14', '#20222e', '#3a3e50', '#5c6278', '#8c94aa', '#c8d0e0');
const RUST = made('metal', '#1e0c08', '#421c10', '#74351a', '#a85c2c', '#d08c4c');
const BRASS = made('metal', '#241008', '#523010', '#8a5c1e', '#c09236', '#ecc464', '#fff4bc');
const SILVER = made('metal', '#1a1c2a', '#40455a', '#747c94', '#aab2c6', '#dce4f0', '#ffffff');
const VERDI = made('metal', '#081c1a', '#164038', '#2e6c5c', '#549a80', '#8cccaa', '#d0f4d8');
const WOOD = made('wood', '#140a06', '#30190c', '#523016', '#7a4c26', '#a4703c');
const HIDE = made('hide', '#1a0806', '#3c1610', '#6a2c1e', '#96482e', '#c07048');
const FIRE = ramp('#3a0a04', '#8a2006', '#d85010', '#ff9428', '#ffd468', '#fff8d0');
const GEM = ramp('#20104a', '#442a8c', '#7450cc', '#a884f4', '#d8c4ff', '#ffffff');
const ICE = ramp('#1e4a80', '#4a86bc', '#8cc4ec', '#d0f0ff', '#ffffff');
const MARBLE = made('stone', '#24282a', '#434a48', '#68706c', '#949c94', '#bec6ba', '#e6ece0');
const TAU = Math.PI * 2;
const at = (x: number, y: number, a: number, r: number): V => [x + Math.cos(a) * r, y + Math.sin(a) * r];

/** A ring of metal, round enough to catch the light on its upper right. */
function ring(f: FormCanvas, x: number, y: number, r: number, thick: number, mat: Ramp) {
  const n = Math.ceil(r * 5);
  for (let i = 0; i < n; i++) f.limb(...at(x, y, (i / n) * TAU, r), ...at(x, y, ((i + 1) / n) * TAU, r), thick, thick, mat);
}

/**
 *   wheel (4)     a sluice wheel, turning                  rack (2)     a rack of iron spikes, whole and broken
 *   bellows (2)   up, and squashed flat                    anvil        the forge's anvil
 *   bell (3)      a small bell in three metals             bellLit (3)  the same, ringing
 *   anchor (2)    a chain anchor ring, whole and snapped   crystal (3)  a crystal growth, budding to full
 *   mark (2)      a glowing spot on the floor              vent (2)     a floor vent, cold and about to blow
 *   crack (3)     cracks over an ice slab, 1 and 2, and a snow shadow where the beast will land
 */
export function buildPropSheet(): SheetBuilder {
  const b = new SheetBuilder(48, 48, 24, 24);
  const mk = (draw: (f: FormCanvas) => void) => {
    const f = new FormCanvas(48, 48);
    draw(f);
    return f.resolve({ contour: 0.14 });
  };
  const wheel = (rot: number) => mk((f) => {
    for (let k = 0; k < 6; k++) {
      const a = rot + (k * TAU) / 6;
      f.next();
      f.limb(24, 24, ...at(24, 24, a, 16), 1.8, 1.4, IRON);
      f.next();
      f.limb(...at(24, 24, a, 16), ...at(24, 24, a, 21.6), 1.4, 1.9, BRASS); // the handles
    }
    f.next();
    ring(f, 24, 24, 15, 2.2, IRON);
    for (let k = 0; k < 6; k++) f.dot(...at(24, 24, rot + ((k + 0.5) * TAU) / 6, 15), RUST, 0.8);
    f.next();
    f.ball(24, 24, 5.6, 5.6, BRASS);
    f.next();
    f.ball(24, 24, 2.4, 2.4, RUST);
  });
  const rack = (broken: boolean) => mk((f) => {
    f.next();
    f.limb(6, 1, 6, 47, 4, 4, IRON);
    for (const y of [3, 24, 45]) { f.next(); f.limb(2, y, 10, y, 1.8, 1.8, RUST); }
    for (let i = 0; i < 5; i++) {
      const y = 6 + i * 9, snapped = broken && i % 2 === 0;
      f.next();
      f.ball(11, y, 3.6, 3.8, RUST);
      f.limb(12, y, snapped ? 18 : 44, snapped ? y + 1 : y - 0.5, 3, snapped ? 2 : 0.3, IRON);
      if (snapped) f.dot(19, y, IRON, 0.98), f.dot(18, y + 2, IRON, 0.8);
      else f.groove(20, y, 40, y - 0.4, 0.16), f.stroke(16, y + 2, 24, y + 1.6, RUST, 0.5);
    }
  });
  const bellows = (down: boolean) => mk((f) => {
    const top = down ? 31 : 13, n = 5;
    f.next();
    f.limb(43, 42, 47, 42, 2.8, 2, IRON); // the nozzle
    // the pleated hide, each fold bulging out and pinched between
    for (let i = n - 1; i >= 0; i--) {
      const y = top + 5 + ((41 - top - 5) * (i + 0.5)) / n, r = ((41 - top) / n) * 0.62;
      f.next();
      f.limb(8, y, 40, y, r, r, HIDE);
    }
    f.next();
    f.limb(6, 43.6, 42, 43.6, 2.6, 2.6, WOOD);
    f.next();
    f.limb(6, top + 2, 42, top + 2, 2.8, 2.8, WOOD);
    for (const x of [8, 24, 40]) f.dot(x, top + 2, BRASS, 0.95), f.dot(x, 43, BRASS, 0.8);
    f.next();
    f.limb(19, top - 2, 29, top - 2, 1.6, 1.6, BRASS);
  });
  const anvil = () => mk((f) => {
    f.next();
    f.limb(6, 45, 30, 45, 2.6, 2.6, WOOD);
    f.plate([[10, 43], [14, 31], [25, 31], [29, 43]], IRON, 0.9);
    f.next();
    f.limb(13, 24, 25, 24, 5, 5, IRON);
    f.next();
    f.limb(30, 17.6, 46, 15, 4.6, 0.6, IRON); // the horn
    f.plate([[3, 13], [33, 13], [32, 22], [6, 22]], IRON, 0.9);
    f.stroke(4, 13, 33, 13, IRON, 0.98, 2); // a face hammered bright
    f.groove(9, 17, 26, 17, 0.12);
    for (const [x, y] of [[10, 13], [19, 13], [24, 13]]) f.dot(x, y, IRON, 0.5); // dents
  });
  const bell = (k: number, lit: boolean) => {
    const M = [BRASS, SILVER, VERDI][k], tilt = lit ? 2.4 : 0;
    const p = mk((f) => {
      f.stroke(24, 0, 24, 9, WOOD, 0.6, 1.6);
      f.next();
      ring(f, 24, 10, 2.6, 1.1, M);
      f.next();
      f.limb(24 - tilt, 33, 24 - tilt * 1.6, 40, 1.4, 2.6, IRON); // the clapper
      f.next();
      f.ball(24, 18, 8, 6.4, M);
      f.limb(24, 18, 24 + tilt * 0.3, 27, 8, 9.6, M);
      f.limb(15 + tilt * 0.4, 32.6, 33 + tilt * 0.4, 32.6, 2.6, 2.6, M); // the flared lip
      f.groove(16, 20, 32, 20, -0.24);
      f.groove(16, 21, 32, 21, 0.16);
      f.groove(14, 29, 34, 29, -0.24);
      for (let i = 0; i < 4; i++) f.dot(17.6 + i * 4.4, 25, M, 0.98); // a band of little stars
    });
    if (lit) {
      p.map((c) => [Math.min(255, c[0] * 1.35 + 24), Math.min(255, c[1] * 1.35 + 24), Math.min(255, c[2] * 1.35 + 24), c[3]]);
      for (const d of [-1, 1]) for (let i = 0; i < 3; i++) for (let j = -5 + i; j <= 5 - i; j++) p.set(24 + d * (15 + i * 3.4 - Math.abs(j) * 0.34), 27 + j * 1.6, hex('#fff8d8', 230 - i * 60)); // rings of sound
    }
    return p;
  };
  const anchor = (snapped: boolean) => mk((f) => {
    if (!snapped) for (let i = 0; i < 4; i++) {
      f.next();
      if (i % 2) f.limb(24, 1 + i * 4, 24, 4 + i * 4, 1.1, 1.1, IRON);
      else ring(f, 24, 2 + i * 4.4, 2.4, 1, IRON);
    } else {
      f.next();
      f.limb(23, 13, 20, 9, 1.4, 0.8, RUST);
    }
    f.plate([[14, 16], [34, 16], [36, 24], [34, 32], [14, 32], [12, 24]], IRON, 0.9);
    for (const [x, y] of [[16, 18], [32, 18], [16, 30], [32, 30]]) f.dot(x, y, RUST, 0.95);
    f.next();
    ring(f, 24, 24, 6, 1.8, BRASS);
    if (snapped) { f.next(); f.stroke(27, 17, 23, 31, FIRE, 0.8); f.stroke(23, 31, 25, 33, FIRE, 0.5); }
  });
  const crystal = (stage: number) => mk((f) => {
    const h = [11, 25, 42][stage];
    for (const [x, k, lean] of [[14, 0.62, -0.34], [35, 0.72, 0.3], [19, 0.8, -0.14], [30, 0.5, 0.2], [24, 1, 0.04]] as [number, number, number][]) {
      const H = h * k, w = 2 + H * 0.11, tip: V = [x + lean * H, 47 - H], neck = (s: number): V => [x + lean * H * 0.76 + s * w, 47 - H * 0.76];
      f.next();
      f.poly([[x - w * 0.8, 48], neck(-1), tip, neck(0.2), [x + w * 0.2, 48]], GEM, (_, y) => 0.18 + (47 - y) / (H * 3.4)); // the face in shade
      f.poly([[x + w * 0.1, 48], neck(0.15), tip, neck(1), [x + w * 0.8, 48]], GEM, (_, y) => 0.42 + (47 - y) / (H * 2.6));
      f.stroke(x + w * 0.1, 47, ...neck(0.15), GEM, 0.85);
      f.stroke(...neck(0.15), ...tip, GEM, 0.98);
    }
  });
  const mark = (i: number) => {
    const p = b.canvas();
    p.ellipse(24, 42, 16 + i * 3, 5 + i, hex('#8a5cf0', 70));
    p.ellipse(24, 42, 12 + i * 3, 3.4 + i, hex('#c8a8ff', 120));
    p.ellipse(24, 42, 7 + i * 2, 1.8, hex('#ffffff', 210));
    for (let k = -3; k <= 3; k++) for (let j = 0; j < 12 + i * 5 - Math.abs(k) * 2; j++) p.set(24 + k * 4 + k * j * 0.06, 40 - j, hex('#d8c0ff', 170 - j * 9));
    return p;
  };
  const vent = (hot: boolean) => {
    const p = mk((f) => {
      f.plate([[5, 39], [43, 39], [45, 47], [3, 47]], IRON, 0.9);
      f.next();
      for (let x = 9; x < 40; x += 6) f.stroke(x, 41, x, 45, hot ? FIRE : FIRE, hot ? 0.8 : 0.1, 2.6), hot && f.dot(x, 44, FIRE, 0.98);
      f.dot(5, 45, RUST, 0.9), f.dot(43, 45, RUST, 0.9);
    });
    if (hot) for (let k = 0; k < 22; k++) p.set(8 + hash2(k, 1) * 32, 38 - hash2(k, 2) * 12, hex('#ffb040', 90 + hash2(k, 3) * 150));
    return p;
  };
  const crackIce = (stage: number) => {
    const p = b.canvas();
    if (stage === 2) {
      p.ellipse(24, 40, 20, 5, hex('#102040', 90)); // the shadow of something about to land
      p.ellipse(24, 40, 14, 3, hex('#081020', 130));
      return p;
    }
    const f = new FormCanvas(48, 48);
    // one star of a break, its arms forking; the second blow doubles it
    for (let k = 0; k < 5 + stage * 5; k++) {
      let q: V = [24 + (hash2(k, stage) - 0.5) * 6, 34], a = 0.2 + (k / (4 + stage * 5)) * 2.7;
      for (let i = 0; i < 3 + stage; i++) {
        const n = at(...q, a + (hash2(k, i, 5) - 0.5) * 0.9, 5 + stage);
        if (n[1] > 47) break;
        f.stroke(q[0], q[1] + 1, n[0], n[1] + 1, ICE, 0.1);
        f.stroke(...q, ...n, ICE, 0.98 - i * 0.14);
        q = n;
      }
    }
    return f.resolve({ outline: false });
  };
  b.add('wheel', wheel(0), wheel(0.26), wheel(0.52), wheel(0.78));
  b.add('rack', rack(false), rack(true));
  b.add('bellows', bellows(false), bellows(true));
  b.add('anvil', anvil());
  b.add('bell', bell(0, false), bell(1, false), bell(2, false));
  b.add('bellLit', bell(0, true), bell(1, true), bell(2, true));
  b.add('anchor', anchor(false), anchor(true));
  b.add('crystal', crystal(0), crystal(1), crystal(2));
  b.add('mark', mark(0), mark(1));
  b.add('vent', vent(false), vent(true));
  b.add('crack', crackIce(0), crackIce(1), crackIce(2));
  return b;
}

/**
 * Tall props, 56x96 cells anchored at the bottom middle.
 *   statue (3)   one of Ysolde's petrified suitors: whole, cracked, rubble
 *   mirror (3)   a standing mirror: clear, cracked, shattered (the game draws what's in the glass)
 *   core (4)     the Colossus's furnace heart, pulsing, with the stubs of its chains
 */
export function buildTallPropSheet(): SheetBuilder {
  const b = new SheetBuilder(56, 96, 28, 95);
  const plinth = (f: FormCanvas) => {
    f.plate([[12, 86], [44, 86], [45, 95], [11, 95]], MARBLE, 0.8);
    f.next();
    f.limb(11, 84, 45, 84, 2.6, 2.6, MARBLE);
    f.groove(16, 90, 40, 90, -0.2);
  };
  const fissure = (f: FormCanvas, x: number, y: number, n: number, seed: number) => {
    for (let i = 0; i < n; i++) {
      const nx = x + (hash2(i, seed) - 0.5) * 8, ny = y + 4;
      if (!f.filled(nx, ny)) return;
      f.groove(x, y, nx, ny, -0.55);
      f.groove(x + 1, y, nx + 1, ny, 0.14);
      x = nx;
      y = ny;
    }
  };
  const statue = (stage: number) => {
    const f = new FormCanvas(56, 96);
    plinth(f);
    if (stage === 2) {
      // a heap of pieces, his head lying on its side on top
      for (let i = 0; i < 12; i++) {
        f.next();
        const x = 13 + hash2(i, 1, 51) * 30, y = 82 - hash2(i, 2, 51) * 9 * (1 - Math.abs(x - 28) / 22), r = 3 + hash2(i, 3, 51) * 3.4;
        f.ball(x, y, r * 1.2, r, MARBLE, hash2(i, 4, 51) * 3);
      }
      f.next();
      f.ball(33, 71, 6.6, 5.4, MARBLE, 0.3);
      f.dot(36, 70, MARBLE, 0.05), f.dot(36, 73, MARBLE, 0.05), f.groove(30, 67, 34, 66, -0.3);
      f.next();
      f.limb(14, 80, 22, 72, 2.6, 2, MARBLE); // an arm, still reaching
      return f.resolve({ contour: 0.16 });
    }
    // a nobleman caught mid-step, one arm thrown up across his eyes
    f.next();
    f.bias = -0.12;
    f.cloth([[16, 30, -4], [22, 29, -3], [28, 29, -1]].map(([x, y, d]): V[] => [0, 1, 2, 3, 4].map((k): V => [x + d * k * 0.9, y + k * 11])), MARBLE, { folds: 3 }); // a cloak behind him
    f.limb(33, 58, 37, 81, 4.4, 3.2, MARBLE);
    f.limb(37, 81, 41, 82, 3, 2.4, MARBLE);
    f.bias = 0;
    f.next();
    f.limb(23, 58, 20, 81, 4.8, 3.4, MARBLE);
    f.limb(20, 81, 25, 82, 3.2, 2.6, MARBLE);
    f.groove(16, 71, 25, 71, -0.24); // boot tops
    f.groove(32, 71, 40, 71, -0.24);
    f.next(); // doublet and its skirts
    f.limb(28, 36, 28, 54, 9.4, 7.4, MARBLE);
    f.next();
    f.cloth([18, 22, 26, 30, 34, 38].map((x): V[] => [0, 1, 2, 3].map((k): V => [x + (x - 28) * 0.13 * k, 52 + k * 5.4])), MARBLE, { folds: 5 });
    f.groove(28, 30, 28, 52, -0.24);
    for (let k = 0; k < 5; k++) f.dot(30, 33 + k * 4, MARBLE, 0.95);
    f.next();
    f.limb(19, 53, 37, 52, 1.7, 1.7, MARBLE);
    f.next();
    f.limb(28, 29, 28, 24, 3, 2.8, MARBLE);
    f.next(); // a ruff
    f.limb(22, 28.6, 34, 28.6, 2.4, 2.4, MARBLE);
    for (let k = 0; k < 6; k++) f.groove(22 + k * 2.4, 27, 22 + k * 2.4, 31, -0.26);
    f.next(); // head: mouth open, eyes about to be covered
    f.ball(29, 18, 6.6, 7.6, MARBLE);
    f.dot(33, 21, MARBLE, 0.1), f.dot(34, 21, MARBLE, 0.1), f.dot(33, 22, MARBLE, 0.05), f.dot(36, 18, MARBLE, 0.9);
    f.next();
    f.pelt([25, 11], [22, 20], 5, 4, MARBLE, { len: 5, fall: 0.8, seed: 8, gap: 3 }); // his hair
    f.ball(28, 11, 6.4, 3.6, MARBLE);
    if (stage === 0) {
      f.next();
      f.limb(19, 35, 12, 47, 4, 3.2, MARBLE);
      f.next();
      f.limb(12, 47, 13, 57, 3, 2.2, MARBLE);
      f.ball(13.4, 59, 2.6, 2.8, MARBLE);
    } else { f.next(); f.limb(19, 35, 16, 40, 4, 3.4, MARBLE); } // the lowered arm has broken off
    f.next();
    f.limb(37, 35, 45, 25, 4, 3.4, MARBLE);
    f.next();
    f.limb(45, 25, 33, 16, 3.2, 2.4, MARBLE);
    f.ball(31, 15, 2.8, 2.4, MARBLE);
    if (stage === 1) for (let k = 0; k < 5; k++) fissure(f, 19 + k * 5, 14 + ((k * 13) % 40), 8, 53 + k);
    return f.resolve({ contour: 0.16 });
  };
  const mirror = (stage: number) => {
    const f = new FormCanvas(56, 96);
    const GILT = made('metal', '#180c38', '#36206c', '#5e3ea8', '#8e6cd8', '#c4a8ff', '#f4e8ff');
    // the frame: two pillars on a foot, a pointed arch, thorns climbing it, a stone at the crown
    f.next();
    f.limb(5, 93, 51, 93, 2.8, 2.8, GILT);
    for (const s of [-1, 1]) {
      const x = 28 + s * 19.4;
      f.next();
      f.limb(x, 90, x, 28, 2.9, 2.7, GILT);
      for (const y of [84, 58, 32]) { f.next(); f.limb(x - 3, y, x + 3, y, 1.8, 1.8, BRASS); }
      f.next();
      f.tube([[x, 28], [28 + s * 17, 20], [28 + s * 10, 12], [28, 5]], 2.7, 2.4, GILT);
      for (let k = 0; k < 5; k++) { f.next(); f.limb(x + s * 2, 76 - k * 11, x + s * 5.6, 72 - k * 11, 1.4, 0.3, GILT); }
      f.next();
      f.limb(28 + s * 13, 14, 28 + s * 19, 8, 1.8, 0.3, GILT);
    }
    f.next();
    f.ball(28, 6, 4.4, 4.6, GEM);
    f.dot(29, 4, GEM, 1);
    f.next();
    f.limb(28, 2.6, 28, 0, 1.4, 0.4, GILT);
    const p = f.resolve({ contour: 0.14 });
    // the glass: hollow, so the game can draw a figure behind it; a faint slanting sheen
    const inside = (x: number, y: number) => p.alpha(x, y) === 0 && x > 9 && x < 47 && y > 8 && y < 90 && (y > 27 || Math.abs(x - 28) < (y - 7) * 0.95);
    if (stage < 2) for (let y = 8; y < 90; y++) for (let x = 10; x < 47; x++) if (inside(x, y) && (x + y) % 26 < 4 && (x + y) % 52 < 30) p.set(x, y, hex('#d0e4ff', (x + y) % 26 < 2 ? 80 : 45));
    if (stage >= 1) for (const [dx, dy] of [[-13, -20], [13, -14], [-11, 24], [12, 31], [2, -30], [-15, 4], [15, 6]]) for (let t = 0; t < 1; t += 0.02) {
      const x = Math.round(28 + dx * t + Math.sin(t * 9 + dx) * 1.2), y = Math.round(44 + dy * t);
      if (inside(x, y)) p.set(x, y, hex('#ffffff', 235));
    }
    if (stage === 2) for (let y = 8; y < 90; y++) for (let x = 10; x < 47; x++) {
      // shattered: dark shards still hanging at the edges, nothing in the middle
      const shard = hash2(Math.floor((x + y * 0.6) / 6), Math.floor((y - x * 0.5) / 9), 55);
      if (inside(x, y) && shard < 0.62) p.set(x, y, shard < 0.1 ? hex('#8c74c8') : shard < 0.2 ? hex('#4a3680') : hex('#140c28'));
    }
    return p;
  };
  const core = (i: number) => {
    const f = new FormCanvas(56, 96);
    const t = i / 4, r = 19 + Math.sin(t * TAU) * 1.2, y0 = 62;
    // the heart itself: a ball of fire, darker veins turning over its face
    f.poly(Array.from({ length: 28 }, (_, k) => at(28, y0, (k / 28) * TAU, r)), FIRE, (x, y) => {
      const d = Math.hypot(x - 28, y - y0) / r, a = Math.atan2(y - y0, x - 28);
      return 1.02 - d * 0.62 + Math.sin(a * 5 + d * 7 - t * TAU) * 0.13 * d + (hash2(x >> 1, y >> 1, i) - 0.5) * 0.12;
    });
    // a cage of iron round it: hoops bowed out, two crowns, a hook for the chain
    for (const k of [-0.86, -0.32, 0.32, 0.86]) {
      f.next();
      f.tube(Array.from({ length: 9 }, (_, j): V => { const a = -Math.PI / 2 + (j / 8) * Math.PI; return [28 + Math.cos(a) * k * (r + 4), y0 + Math.sin(a) * (r + 3)]; }), 1.7, 1.7, IRON);
      f.next();
      f.ball(28 + k * (r + 4), y0, 2.2, 2.2, BRASS);
    }
    for (const s of [-1, 1]) {
      f.next();
      f.ball(28, y0 + s * (r + 1.6), 10.4, 3.8, IRON);
      f.next();
      f.ball(28, y0 + s * (r + 4), 4.6, 2.6, BRASS);
    }
    f.next();
    ring(f, 28, y0 - r - 9, 3.4, 1.4, BRASS);
    for (const s of [-1, 1]) { f.next(); f.limb(28 + s * 9, y0 - r, 28 + s * 15, y0 - r - 7, 2, 1.4, IRON); f.dot(28 + s * 15, y0 - r - 8, FIRE, 0.7); } // stubs of its chains
    return f.resolve({ contour: 0.16, rim: hex('#ff9a4a') });
  };
  b.add('statue', statue(0), statue(1), statue(2));
  b.add('mirror', mirror(0), mirror(1), mirror(2));
  b.add('core', core(0), core(1), core(2), core(3));
  return b;
}
