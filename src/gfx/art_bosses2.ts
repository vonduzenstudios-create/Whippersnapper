// The 0.19.0 redraw of the six newer bosses, and the props their fights use. Each sheet is
// drawn as flat shapes first, then `relief()` gives every form a lit top-left edge, a shaded
// bottom-right edge and a little grain, so the big sprites don't read as flat cut-outs.
// Everything faces right.
import { PixelCanvas, SheetBuilder, hex, RGBA, shade, mix } from './pixel';
import { hash2 } from '../core/util';

const INK = hex('#0a0810');
const WHITE = hex('#f6f2e6');

/** A limb or body drawn as a line that changes thickness from r0 to r1. */
function taper(p: PixelCanvas, x0: number, y0: number, x1: number, y1: number, r0: number, r1: number, c: RGBA) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)) + 1;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    p.circle(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r0 + (r1 - r0) * t, c);
  }
}

/**
 * Shade a flat drawing: pixels on an upper or left edge catch the light, pixels on a lower or
 * right edge fall into shadow (two pixels deep), and everything gets a faint grain. Colors
 * named in `keep` (eyes, glows) are left alone. Then a dark outline.
 */
function relief(p: PixelCanvas, strength = 1, keep: RGBA[] = [], seed = 1) {
  const src = p.clone();
  const solid = (x: number, y: number) => src.alpha(x, y) > 200;
  const kept = (c: RGBA) => keep.some((k) => k[0] === c[0] && k[1] === c[1] && k[2] === c[2]);
  p.map((c, x, y) => {
    if (c[3] < 200 || kept(c)) return c;
    let f = 1;
    if (!solid(x, y - 1) || !solid(x - 1, y)) f += 0.3 * strength;
    else if (!solid(x, y - 2) || !solid(x - 2, y)) f += 0.14 * strength;
    if (!solid(x, y + 1) || !solid(x + 1, y)) f -= 0.3 * strength;
    else if (!solid(x, y + 2) || !solid(x + 2, y)) f -= 0.16 * strength;
    f += (hash2(x, y, seed) - 0.5) * 0.1 * strength;
    return shade(c, f);
  });
  p.outline(INK);
}

// ---------------------------------------------------------------- props

/**
 * Things in the boss arenas that the fights are played with. 48x48 cells anchored at the center.
 *   wheel (4)     a sluice wheel, turning                  rack (2)     a rack of iron spikes, whole and broken
 *   bellows (2)   up, and squashed flat                    anvil        the forge's anvil
 *   bell (3)      a small bell in three metals             bellLit (3)  the same, ringing
 *   anchor (2)    a chain anchor ring, whole and snapped   crystal (3)  a crystal growth, budding to full
 *   mark (2)      a glowing spot on the floor              vent (2)     a floor vent, cold and about to blow
 *   crack (3)     cracks over an ice slab, 1 and 2, and a snow shadow where the beast will land
 */
export function buildPropSheet(): SheetBuilder {
  const b = new SheetBuilder(48, 48, 24, 24);
  const iron = hex('#5a5e6c'), ironD = hex('#2a2c38'), ironL = hex('#9aa0b4'), rust = hex('#8a4a2a'), brass = hex('#c09848'), wood = hex('#6a4426');
  const wheel = (rot: number) => {
    const p = b.canvas();
    p.circle(24, 24, 20, ironD);
    p.circle(24, 24, 17, iron);
    for (let y = 8; y < 41; y++) for (let x = 8; x < 41; x++) if (Math.hypot(x - 24, y - 24) < 13) p.clear(x, y);
    for (let k = 0; k < 6; k++) {
      const a = rot + (k * Math.PI) / 3;
      p.line(24, 24, 24 + Math.cos(a) * 16, 24 + Math.sin(a) * 16, iron, 3);
      p.circle(24 + Math.cos(a) * 20, 24 + Math.sin(a) * 20, 2.6, brass); // handles
    }
    p.circle(24, 24, 5, brass);
    p.circle(24, 24, 2, ironD);
    relief(p, 1, [], 41);
    return p;
  };
  const rack = (broken: boolean) => {
    const p = b.canvas();
    p.rect(2, 2, 8, 44, ironD);
    p.rect(4, 2, 3, 44, iron);
    for (let i = 0; i < 5; i++) {
      const y = 6 + i * 9;
      if (broken && i % 2 === 0) {
        p.poly([[10, y - 2], [18, y], [10, y + 3]], rust);
        continue;
      }
      p.poly([[10, y - 3], [44, y], [10, y + 3]], ironL);
      p.line(10, y + 2, 40, y + 1, iron);
      p.line(10, y, 20, y, rust);
    }
    relief(p, 0.8, [], 42);
    return p;
  };
  const bellows = (down: boolean) => {
    const p = b.canvas();
    const top = down ? 30 : 14;
    p.poly([[4, 42], [44, 42], [40, 46], [8, 46]], wood); // base board
    p.poly([[6, top], [42, top], [44, top + 5], [4, top + 5]], wood); // top board
    for (let y = top + 5; y < 42; y += 4) {
      p.poly([[6, y], [42, y], [44, y + 2], [4, y + 2]], hex('#7a3a2a'));
      p.line(4, y + 2, 44, y + 2, hex('#3a1a14'));
    }
    p.rect(20, top - 3, 8, 3, brass);
    p.poly([[44, 38], [48, 36], [48, 44], [44, 42]], iron); // nozzle
    relief(p, 0.8, [], 43);
    return p;
  };
  const anvil = () => {
    const p = b.canvas();
    p.poly([[2, 14], [40, 12], [46, 18], [30, 22], [8, 22]], ironL); // face and horn
    p.poly([[8, 22], [30, 22], [26, 32], [12, 32]], iron);
    p.poly([[6, 46], [10, 32], [28, 32], [32, 46]], ironD);
    p.rect(4, 44, 30, 3, wood);
    relief(p, 1, [], 44);
    return p;
  };
  const bell = (k: number, lit: boolean) => {
    const p = b.canvas();
    const c = [hex('#c0903c'), hex('#b8bcc8'), hex('#5aa08c')][k];
    p.line(24, 0, 24, 12, hex('#6a5a40'), 2); // rope
    p.poly([[16, 12], [32, 12], [38, 34], [10, 34]], c);
    p.ellipse(24, 34, 15, 4, shade(c, 0.7));
    p.rect(14, 14, 20, 2, shade(c, 1.3));
    p.circle(24, 40, 3, shade(c, 0.6)); // clapper
    relief(p, 1, [], 45 + k);
    if (lit) {
      p.map((col) => shade(col, 1.5));
      for (const d of [-1, 1]) for (let i = 0; i < 3; i++) p.line(24 + d * (18 + i * 3), 18 + i * 2, 24 + d * (19 + i * 3), 30 - i * 2, WHITE);
    }
    return p;
  };
  const anchor = (snapped: boolean) => {
    const p = b.canvas();
    p.rect(18, 18, 12, 12, ironD);
    p.circle(24, 24, 7, brass);
    for (let y = 18; y < 31; y++) for (let x = 18; x < 31; x++) if (Math.hypot(x - 24, y - 24) < 4) p.clear(x, y);
    if (!snapped) for (let i = 0; i < 4; i++) p.circle(24, 6 + i * 5 - 4, 2.4, iron);
    else p.poly([[20, 28], [28, 28], [24, 36]], rust);
    relief(p, 0.8, [], 48);
    return p;
  };
  const crystal = (stage: number) => {
    const p = b.canvas();
    const c = hex('#b89cff'), cl = hex('#eee4ff'), cd = hex('#5a3ea8');
    const h = [10, 24, 40][stage];
    for (const [x, k] of [[24, 1], [14, 0.6], [34, 0.7], [19, 0.4], [30, 0.45]] as [number, number][]) {
      const top = 47 - h * k;
      p.poly([[x - 4, 47], [x, top], [x + 4, 47]], c);
      p.poly([[x - 4, 47], [x, top], [x - 1, 47]], cd);
      p.line(x + 1, top + 3, x + 2, 44, cl);
    }
    p.outline(hex('#1a1040'));
    return p;
  };
  const mark = (i: number) => {
    const p = b.canvas();
    p.ellipse(24, 42, 14 + i * 3, 4 + i, hex('#c8a8ff', 120));
    p.ellipse(24, 42, 8 + i * 2, 2, hex('#ffffff', 200));
    for (let k = -2; k <= 2; k++) p.line(24 + k * 5, 40, 24 + k * 6, 30 - i * 4 - Math.abs(k) * 2, hex('#d8c0ff', 110));
    return p;
  };
  const vent = (hot: boolean) => {
    const p = b.canvas();
    p.rect(6, 40, 36, 6, ironD);
    for (let x = 10; x < 40; x += 6) p.rect(x, 41, 3, 4, hot ? hex('#ffb040') : hex('#3a1408'));
    if (hot) for (let x = 12; x < 38; x += 5) p.line(x, 38, x + (hash2(x, 1) - 0.5) * 4, 30, hex('#ff8a20', 160));
    return p;
  };
  const crackIce = (stage: number) => {
    const p = b.canvas();
    if (stage === 2) {
      p.ellipse(24, 40, 20, 5, hex('#102040', 120)); // the shadow of something about to land
      return p;
    }
    const c = hex('#e8f6ff'), d = hex('#3a6a98');
    for (let k = 0; k <= stage * 2; k++) {
      let x = 6 + k * 12 + hash2(k, stage) * 6, y = 34;
      for (let i = 0; i < 4; i++) {
        const nx = x + (hash2(k, i, 5) - 0.5) * 10, ny = y + 3.5;
        p.line(x, y, nx, ny, d);
        p.line(x + 1, y, nx + 1, ny, c);
        x = nx;
        y = ny;
      }
    }
    return p;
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
  const st = hex('#8a9088'), stD = hex('#4e544e'), stL = hex('#c0c6bc');
  const statue = (stage: number) => {
    const p = b.canvas();
    if (stage === 2) {
      // rubble: the plinth and a heap of pieces
      p.rect(12, 84, 32, 11, stD);
      for (let i = 0; i < 9; i++) p.circle(14 + hash2(i, 1, 51) * 28, 80 - hash2(i, 2, 51) * 10, 3 + hash2(i, 3, 51) * 3, i % 2 ? st : stD);
      p.ellipse(34, 76, 5, 6, stL); // a head on its side
      relief(p, 1, [], 52);
      return p;
    }
    // a nobleman caught mid-step, one arm thrown up across his eyes
    p.rect(12, 84, 32, 11, stD);
    p.rect(10, 82, 36, 4, st);
    taper(p, 22, 60, 20, 82, 5, 4, st);
    taper(p, 34, 60, 37, 82, 5, 4, st);
    p.poly([[16, 34], [40, 34], [42, 64], [14, 64]], st); // coat
    p.poly([[16, 34], [24, 34], [22, 64], [14, 64]], stD);
    p.poly([[14, 60], [42, 60], [46, 72], [10, 72]], st); // coat skirts
    taper(p, 18, 38, 10, 54, 4, 3, stD);
    taper(p, 38, 36, 44, 24, 4, 3, st);
    taper(p, 44, 24, 32, 16, 3, 3, st); // the arm across the face
    p.ellipse(28, 22, 7, 8, stL);
    p.poly([[20, 18], [36, 16], [34, 11], [22, 12]], stD); // hair
    p.rect(20, 46, 16, 2, stD);
    if (stage === 1) {
      for (let k = 0; k < 4; k++) {
        let x = 16 + k * 7, y = 18 + k * 9;
        for (let i = 0; i < 7; i++) {
          const nx = x + (hash2(k, i, 53) - 0.5) * 7, ny = y + 4;
          if (p.alpha(Math.round(nx), Math.round(ny)) > 0) p.line(x, y, nx, ny, hex('#1c201c'));
          x = nx;
          y = ny;
        }
      }
      for (let y = 30; y < 44; y++) for (let x = 6; x < 14; x++) p.clear(x, y + 14); // the lowered arm has broken off
    }
    relief(p, 1, [], 54);
    return p;
  };
  const mirror = (stage: number) => {
    const p = b.canvas();
    const fr = hex('#8a6ad0'), frD = hex('#3a2a70'), frL = hex('#d8c4ff'), glass = hex('#b8dcff', 70);
    p.poly([[6, 95], [6, 20], [28, 2], [50, 20], [50, 95]], frD);
    p.poly([[9, 92], [9, 22], [28, 6], [47, 22], [47, 92]], fr);
    // the glass: hollow, so the game can draw a figure behind it; a faint sheen
    for (let y = 12; y < 89; y++) for (let x = 13; x < 44; x++) {
      const inside = y > 26 ? true : Math.abs(x - 28) < (y - 10) * 0.95;
      if (inside) {
        p.clear(x, y);
        if (stage < 2 && (x + y) % 23 < 3) p.set(x, y, glass);
      }
    }
    p.circle(28, 8, 4, frL);
    p.rect(4, 90, 48, 5, frD);
    for (const y of [36, 60, 80]) {
      p.set(8, y, frL);
      p.set(48, y, frL);
    }
    if (stage >= 1) {
      const c = hex('#ffffff');
      for (const [x, y, dx, dy] of [[28, 44, -12, -22], [28, 44, 13, -16], [28, 44, -10, 24], [28, 44, 12, 30], [28, 44, 2, -30]]) p.line(x, y, x + dx, y + dy, c);
      if (stage === 2) for (let i = 0; i < 14; i++) p.poly([[16 + hash2(i, 1, 55) * 22, 20 + hash2(i, 2, 55) * 60], [20 + hash2(i, 3, 55) * 22, 24 + hash2(i, 4, 55) * 60], [14 + hash2(i, 5, 55) * 26, 30 + hash2(i, 6, 55) * 56]], hex('#1a1030'));
    }
    p.outline(INK);
    return p;
  };
  const core = (i: number) => {
    const p = b.canvas();
    const fire = hex('#ff8a20'), fireL = hex('#fff0a0'), cage = hex('#3a3440');
    const r = 20 + (i % 2);
    p.circle(28, 62, r + 3, hex('#7a1c08'));
    p.circle(28, 62, r - 2, fire);
    p.circle(28, 62, r - 9, fireL);
    for (let k = 0; k < 8; k++) {
      const a = k * 0.785 + i * 0.4;
      p.line(28 + Math.cos(a) * 8, 62 + Math.sin(a) * 8, 28 + Math.cos(a) * (r - 3), 62 + Math.sin(a) * (r - 3), hex('#ffb040'));
    }
    // an iron cage round it
    for (const a of [-0.9, -0.3, 0.3, 0.9]) {
      const x = 28 + Math.sin(a) * (r + 2);
      p.line(x, 62 - Math.cos(a) * (r + 3), x, 62 + Math.cos(a) * (r + 3), cage, 2);
    }
    p.ellipse(28, 62 - r - 2, r * 0.7, 3, cage);
    p.ellipse(28, 62 + r + 2, r * 0.7, 3, cage);
    p.circle(28, 62 - r - 6, 3, hex('#c09848'));
    p.outline(INK);
    return p;
  };
  b.add('statue', statue(0), statue(1), statue(2));
  b.add('mirror', mirror(0), mirror(1), mirror(2));
  b.add('core', core(0), core(1), core(2), core(3));
  return b;
}
