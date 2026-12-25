// Items, pickups and small furniture (candles, altars, levers, signs), redrawn in 0.37.0.
//
// Everything here is painted with a Painter (painter.ts): smooth shapes on a grid four times
// finer than the sprite, each in a material `Ramp`, boiled down to pixels at the end. At 16x16
// that is what keeps a buckle or a gem facet readable. Light comes from the upper right, as on
// the characters. The effects (sparks, fire, ice, bubbles) are in art_effects.ts.
import { SheetBuilder } from './pixel';
import type { Ramp, V } from './form';
import type { Light, Painter } from './painter';
import { BLOOD, BONE, CHAR, COAT, CORK, DUSK, EMBER, GLASS, GOLD, IN_FLAME, IRON, LEAF, LEATHER, MEAT, PEARL, RAVEN, RIME, ROYAL, SHELL, STEEL, STONE, VIOLET, WAX, WOOD, LX, LY, bar, dome, flame, gem, hoop, sprite } from './item_kit';

export * from './art_effects';

// ------------------------------------------------------------ shapes

function heart(p: Painter, cx: number, cy: number, s: number, r: Ramp) {
  const half: V[] = [[0.45, -0.92], [0.98, -0.62], [0.98, 0.02], [0.5, 0.6]];
  p.fill([[cx, cy - 0.5 * s], [cx, cy - 0.5 * s], ...half.map(([x, y]): V => [cx + x * s, cy + y * s]), [cx, cy + s], [cx, cy + s],
    ...half.slice().reverse().map(([x, y]): V => [cx - x * s, cy + y * s])], r, (x, y) => {
    const u = (x - cx) / s, v = (y - cy) / s;
    // two lobes, each its own dome, running together toward the point
    const k = u > 0 ? 0.45 : -0.45, du = u - k, dv = v + 0.35;
    return 0.62 + 0.34 * (du * 0.9 - dv * 0.75) - Math.max(0, v) * 0.2 - (Math.abs(u) < 0.1 && v < 0 ? 0.12 : 0);
  });
}
/** A stoppered flask of something bright, `full` = how high it's filled (y). */
function flask(p: Painter, cx: number, cy: number, r: number, neck: number, liquid: Ramp, full: number) {
  p.strand([[cx, cy - r - neck], [cx, cy - r + 1]], 3, GLASS, bar(0.4, 0.8, 0.25));
  p.ellipse(cx, cy, r, r, GLASS, (x, y) => 0.28 + 0.3 * ((x - cx - (y - cy)) / r));
  p.within([GLASS], () => p.fill([[cx - r, full], [cx - r, full], [cx + r, full], [cx + r, full], [cx + r - 0.6, cy + 1.4], [cx, cy + r - 0.7], [cx - r + 0.6, cy + 1.4]], liquid,
    (x, y) => 0.5 + 0.12 * (x - cx) - 0.05 * (y - cy) + (y < full + 0.8 ? 0.3 : 0) + (y > cy + r - 2.2 ? 0.16 : 0)));
  p.strand([[cx - 2, cy - r - neck + 0.3], [cx + 2, cy - r - neck + 0.3]], 1.1, GLASS, 0.75); // the lip
  p.strand([[cx, cy - r - neck - 1.6], [cx, cy - r - neck]], 2.4, CORK, bar(0.3, 0.85, 0.3));
}

/** The hero's whip, hung up in a coil: `links` = how many beads the light breaks it into (0 = plain leather). */
function coil(p: Painter, r: Ramp, grip: Ramp, links: number, barbs = false) {
  // one lazy spiral with air between its turns, thinning to the tip in the middle
  const pts: V[] = [];
  for (let i = 0; i <= 44; i++) {
    const k = i / 44, a = 2.45 + k * Math.PI * 3.5, r0 = 6.1 - k * 5.2;
    pts.push([8.9 + Math.cos(a) * r0, 7.1 + Math.sin(a) * r0]);
  }
  p.strand(pts, (t) => 2 - t * 0.9, r, (t, u, x, y) => {
    const side = 0.56 + 0.22 * (((x - 8.9) * LX + (y - 7.1) * LY) / 5) + 0.12 * (1 - u * u);
    return side + (links ? 0.28 * Math.cos(t * links * Math.PI * 2) : 0.08 * Math.cos(t * 90));
  });
  if (barbs) for (const [x, y, dx, dy] of [[3.4, 4.2, -1.8, -1.2], [8.6, 1.9, 0.4, -1.7], [13.6, 4.4, 1.6, -1.1], [14, 8.8, 1.5, 0.8]]) p.poly([[x - dy * 0.45, y + dx * 0.45], [x + dy * 0.45, y - dx * 0.45], [x + dx, y + dy]], STEEL, 0.9);
  // the grip, wound with cord
  p.group(() => {
    p.strand([[1.9, 14], [5.6, 9.6]], 2.5, grip, (t, u) => 0.52 + 0.24 * u + (Math.floor(t * 7) % 2 ? 0.16 : -0.08));
    p.dotAt(1.9, 14, 1.4, GOLD, dome(1.9, 14, 1.4, 1.4, 0.6));
    p.strand([[4.7, 8.9], [6.4, 10.4]], 1.2, GOLD, 0.75);
  }, { dx: -0.4, dy: 0.8, blur: 1, dark: 0.35 });
}

/** A coat or breastplate on nobody: shoulders, a taper to the waist, and a skirt. */
function body(p: Painter, r: Ramp, light: Light, skirt = 14.8) {
  p.fill([[5.6, 1.6], [5.6, 1.6], [2.2, 3.2], [1.4, 6.4], [3.6, 7], [3.9, 10], [2.8, skirt], [2.8, skirt], [8, skirt - 0.6], [13.2, skirt], [13.2, skirt], [12.1, 10], [12.4, 7], [14.6, 6.4], [13.8, 3.2], [10.4, 1.6], [10.4, 1.6], [8, 3]], r, light);
}

// ------------------------------------------------------------ the item sheet

export function buildItemSheet(): SheetBuilder {
  const b = new SheetBuilder(16, 16, 8, 8);
  const mk = (name: string, paint: (p: Painter) => void, glints: [number, number, string][] = []) => b.add(name, sprite(16, 16, paint, glints));
  /** The same picture under a second name. */
  const same = (name: string, as: string) => (b.anims[name] = b.anims[as]);

  // ---- pickups. Hearts beat, coins turn and shards glimmer: Pickup plays every frame there is.
  const beat = (s: number[], cy: number, glint: [number, number][]) => s.map((k, i) => sprite(16, 16, (p) => heart(p, 8, cy, k, BLOOD), glint.map(([x, y]) => [x, y, i === 1 ? '#ffffff' : '#ffe8e0'])));
  b.add('heartS', ...beat([3.6, 4.2, 3.6, 3.4], 8, [[9, 6]]));
  b.add('heartB', ...beat([6, 6.5, 6.2, 5.9], 7.6, [[11, 4], [10, 4]]));
  const C = 8.5; // a coin is nine pixels across, so its middle is the middle of a pixel
  b.add('gold', ...[1, 0.8, 0.5, 0.2, 0.5, 0.8].map((k, i) => sprite(16, 16, (p) => {
    const rx = Math.max(0.9, 4.5 * k), back = i > 3 ? -1 : 1;
    p.ellipse(C + (k < 0.3 ? 0 : (1 - k) * 0.8) * back, C, rx, 4.5, GOLD, 0.24); // its thickness
    p.ellipse(C, C, rx, 4.5, GOLD, (x, y) => 0.6 + 0.08 * (x - C) - 0.07 * (y - C));
    if (k < 0.3) return;
    p.ellipse(C, C, rx * 0.68, 3.1, GOLD, (x, y) => 0.4 - 0.05 * (x - C) + 0.06 * (y - C));
    // stamped with a bell on one side, a cross on the other
    if (back > 0) p.fill([[C, 6.2], [C + 1.3 * k, 7.9], [C + 1.8 * k, 10.2], [C + 1.8 * k, 10.2], [C - 1.8 * k, 10.2], [C - 1.8 * k, 10.2], [C - 1.3 * k, 7.9]], GOLD, 0.86);
    else p.strand([[C, 6.4], [C, 10.8]], 1, GOLD, 0.86), p.strand([[C - 1.6 * k, 7.9], [C + 1.6 * k, 7.9]], 1, GOLD, 0.86);
  }, k > 0.3 ? [[Math.round(8 + 2.6 * k), 5, '#ffffff']] : [[8, 5, '#ffffff']])));
  mk('goldPile', (p) => {
    const coin = (x: number, y: number, rx = 3.3) => {
      p.ellipse(x, y + 1, rx, 1.7, GOLD, 0.16);
      p.ellipse(x, y, rx, 1.7, GOLD, (X, Y) => 0.66 + 0.06 * (X - x) - 0.14 * (Y - y));
      p.ellipse(x, y, rx * 0.55, 0.8, GOLD, 0.44);
    };
    coin(4.6, 12.6), coin(11.4, 12.8), coin(8, 13.2), coin(11, 10.6), coin(5.4, 10.4), coin(8.2, 8.6), coin(8.6, 6.2);
    p.strand([[12.8, 9.4], [14.6, 6.4]], 1.8, GOLD, bar(0.2, 0.95, 0.4)); // one leaning on the stack
  }, [[10, 5, '#ffffff'], [13, 11, '#ffffff']]);
  b.add('shard', ...[0, 1, 2, 3].map((i) => sprite(16, 16, (p) => {
    p.poly([[8.4, 0.8], [12.2, 6.4], [9.4, 15.2], [4.4, 8.8]], VIOLET, 0.3);
    p.poly([[8.4, 0.8], [12.2, 6.4], [9.4, 15.2], [8.6, 7.4]], VIOLET, (_x, y) => 0.74 - y * 0.016);
    p.poly([[8.4, 0.8], [8.6, 7.4], [4.4, 8.8]], VIOLET, 0.52);
    p.shade(8.4, 8, 3, 4.4, [0.18, 0.34, 0.46, 0.34][i]); // the light caught inside swells and dies
    p.poly([[3.2, 11.6], [4.6, 10.4], [5.2, 14], [3.8, 14.6]], VIOLET, 0.58); // a splinter off it
  }, [[10, 4 + i, '#ffffff']])));
  mk('meat', (p) => {
    // a haunch on the bone, roasted, with a cut face
    p.strand([[3.6, 12], [1.6, 14.2]], 1.9, BONE, bar(0.2, 0.95, 0.4));
    p.dotAt(1.4, 13.2, 1.1, BONE, 0.85), p.dotAt(2.6, 14.5, 1.1, BONE, 0.65);
    p.fill([[3.2, 11.4], [3.6, 6.4], [8, 2.4], [13.4, 3.2], [14.8, 7.6], [11.4, 12], [6.4, 13.2]], MEAT, dome(9, 7.6, 6, 5.6, 0.36, 0.6));
    p.ellipse(11.4, 6, 2.5, 2.9, MEAT, 0.88, 0.5);
    p.ellipse(11.4, 6, 1.8, 2.2, BLOOD, 0.68, 0.5);
    p.dotAt(11.3, 6.1, 0.85, BONE, 0.95);
    for (const [x, y] of [[5.4, 8.4], [7.6, 9.6], [9, 11.2]]) p.crease([[x - 1, y - 1.6], [x + 0.8, y + 1]], 0.9, -0.35, [MEAT]); // scored skin
  }, [[7, 4, '#ffe8c0'], [6, 5, '#ffc888']]);
  mk('potion', (p) => {
    flask(p, 8, 9.6, 5, 1.8, BLOOD, 7.8);
    p.dotAt(6.4, 10.6, 0.7, BLOOD, 0.95), p.dotAt(9.2, 12, 0.55, BLOOD, 0.95); // bubbles
  }, [[5, 7, '#ffffff'], [4, 8, '#ffffff'], [11, 11, '#ffd0c0']]);
  mk('elixir', (p) => {
    // a gold-caged bottle, taller and glowing
    p.fill([[6.4, 4.6], [3.2, 8], [3.2, 13], [5, 14.8], [11, 14.8], [12.8, 13], [12.8, 8], [9.6, 4.6]], GLASS, (x, y) => 0.4 + 0.05 * (x - 8) - 0.02 * (y - 8));
    p.within([GLASS], () => p.fill([[2, 7.8], [2, 7.8], [14, 7.8], [14, 7.8], [11.8, 13.2], [8, 14.2], [4.2, 13.2]], GOLD, (x, y) => 0.6 + 0.05 * (x - 8) + (y < 8.6 ? 0.25 : 0)));
    p.shade(8, 11, 3.6, 3, 0.35, [GOLD]);
    p.strand([[3, 10.8], [8, 12], [13, 10.8]], 0.9, IRON, 0.7), p.strand([[8, 5], [8, 14.8]], 0.9, IRON, 0.75);
    p.strand([[8, 2.6], [8, 5]], 3.2, GLASS, bar(0.3, 0.9, 0.3)), p.strand([[5.8, 4.6], [10.2, 4.6]], 1.1, GOLD, 0.75);
    p.dotAt(8, 2, 1.6, BLOOD, dome(8, 2, 1.6, 1.6, 0.6)); // a ruby stopper
  }, [[5, 8, '#ffffff'], [5, 9, '#ffffff'], [9, 1, '#ffffff']]);

  // ---- whips
  mk('whip_leather', (p) => coil(p, LEATHER, IRON, 0));
  mk('whip_iron', (p) => coil(p, IRON, LEATHER, 13), [[12, 4, '#ffffff']]);
  mk('whip_barbed', (p) => coil(p, STEEL, COAT, 13, true), [[12, 4, '#ffffff']]);
  mk('whip_ember', (p) => coil(p, EMBER, CHAR, 11), [[12, 4, '#ffffff'], [2, 6, '#ffb43c'], [14, 1, '#ff8a28']]);
  mk('whip_rime', (p) => coil(p, RIME, ROYAL, 11), [[12, 4, '#ffffff'], [14, 2, '#ffffff'], [1, 7, '#c8f0ff']]);
  same('whip', 'whip_leather');

  // ---- armor
  mk('armor_coat', (p) => {
    body(p, COAT, (x, y) => 0.52 + 0.055 * (x - 8) - 0.012 * y - (x > 3.8 && x < 5 && y > 5 ? 0.2 : 0));
    p.poly([[7, 3], [9.4, 3], [10, 15], [7, 15]], CHAR, 0.18); // it hangs open
    p.poly([[5.4, 1.6], [7.6, 3.6], [6.6, 8.4], [4.4, 4.6]], COAT, 0.62), p.poly([[10.6, 1.6], [9, 3.6], [9.8, 8.4], [12, 4.6]], COAT, 0.86); // lapels
    p.strand([[3.8, 9.8], [8, 10.6], [12.2, 9.8]], 1.3, LEATHER, (t) => 0.5 + t * 0.2), p.poly([[7, 9.6], [9.4, 9.6], [9.4, 11.8], [7, 11.8]], GOLD, 0.72);
    for (const y of [5.4, 7.6]) p.dotAt(11, y, 0.5, GOLD, 0.9);
  });
  mk('armor_mail', (p) => {
    body(p, STEEL, (x, y) => 0.42 + 0.05 * (x - 8) + ((Math.floor(x) + Math.floor(y)) % 2 ? 0.17 : -0.12), 14.2); // rings
    p.poly([[5, 1.4], [7.4, 3], [6.4, 9], [4.2, 9], [2, 5.6], [2.4, 3]], LEATHER, 0.46), p.poly([[11, 1.4], [8.6, 3], [9.8, 9], [12, 9], [14, 5.6], [13.6, 3]], LEATHER, 0.68); // the vest over it
    p.strand([[3.8, 10], [12.2, 10]], 1.4, LEATHER, 0.34), p.poly([[7, 9], [9.2, 9], [9.2, 11.2], [7, 11.2]], GOLD, 0.7);
  }, [[12, 4, '#ecc890']]);
  mk('armor_bone', (p) => {
    body(p, CHAR, 0.12, 13.6);
    p.fill([[8.1, 3.4], [8.1, 3.4], [8.7, 9], [8.1, 13.2], [7.5, 9]], BONE, 0.7); // breastbone
    for (let i = 0; i < 3; i++) {
      const y = 5 + i * 2.6, w = 4.5 - i * 0.5;
      p.strand([[7.8, y], [8 - w * 0.75, y - 0.7], [8 - w, y + 1.3]], 1.15, BONE, 0.58), p.strand([[8.4, y], [8 + w * 0.75, y - 0.7], [8 + w, y + 1.3]], 1.15, BONE, 0.82);
    }
    p.ball(2.9, 4.2, 2, 2, BONE), p.ball(13.1, 4.2, 2, 2, BONE, { base: 0.62 }); // knuckle-bone pauldrons
    p.poly([[1.4, 3.4], [2.6, 2.6], [1.2, 0.8]], BONE, 0.7), p.poly([[14.6, 3.4], [13.4, 2.6], [14.8, 0.8]], BONE, 0.95);
  });
  mk('armor_raven', (p) => {
    body(p, RAVEN, 0.2);
    // rows of feather-shaped scales, each lit along its right edge
    for (let r = 5; r >= 0; r--) for (let i = -3; i <= 3; i++) {
      const x = 8 + i * 1.9 + (r % 2 ? 0.95 : 0), y = 3.4 + r * 2;
      p.within([RAVEN], () => p.fill([[x - 1.2, y - 1], [x + 1.2, y - 1], [x + 1, y + 0.9], [x, y + 2.2], [x, y + 2.2], [x - 1, y + 0.9]], RAVEN, (X, Y) => 0.56 + (X - x) * 0.24 - (Y - y) * 0.13 + i * 0.045));
    }
    p.poly([[4.8, 1.2], [8, 3.6], [11.2, 1.2], [10.4, 0.8], [8, 2.2], [5.6, 0.8]], STEEL, (x) => 0.55 + (x - 8) * 0.06); // collar
    p.dotAt(8, 4.2, 1.1, ROYAL, 0.78);
  }, [[8, 4, '#ffffff']]);
  same('armor', 'armor_mail');

  // ---- accessories
  const chain = (p: Painter, y: number, drop = 5.6) => p.strand([[2.6, 1.4], [4.6, y - 1], [8, y + 0.4], [11.4, y - 1], [13.4, 1.4]], 1, STEEL, (t) => 0.55 + 0.3 * Math.cos(t * drop * 12));
  mk('acc_fang', (p) => {
    p.strand([[2.4, 1.4], [5, 4], [8, 4.6], [11, 4], [13.6, 1.4]], 1, LEATHER, 0.6);
    p.fill([[6, 5.6], [6, 5.6], [10.4, 5.6], [10.4, 5.6], [10.6, 9], [8.8, 12.6], [5.4, 14.8], [5.4, 14.8], [6.8, 10.6]], BONE, (x, y) => 0.5 + (x - 7.8 + (y - 9) * 0.35) * 0.17);
    p.strand([[5.6, 5.4], [10.8, 5.4]], 2, GOLD, (t, u) => 0.5 + 0.25 * t + u * -0.2);
  }, [[10, 8, '#ffffff']]);
  mk('acc_bell', (p) => {
    chain(p, 3.2);
    hoop(p, 8, 4.4, 1.3, 1.3, 0.9, GOLD);
    p.dotAt(8, 14, 1.3, IRON, 0.7);
    p.fill([[7, 5.2], [9, 5.2], [11, 8], [11.4, 11], [13, 13.2], [13, 13.2], [3, 13.2], [3, 13.2], [4.6, 11], [5, 8]], GOLD, (x, y) => 0.36 + 0.48 * Math.exp(-((x - 9.6) ** 2) / 3) - (y > 11.4 && y < 12.2 ? 0.2 : 0));
  }, [[10, 7, '#ffffff']]);
  mk('acc_seal', (p) => {
    p.poly([[4.4, 9], [7.4, 10], [5.8, 15.2], [4.6, 13.8], [3, 14.6]], ROYAL, 0.4), p.poly([[11.6, 9], [8.6, 10], [10.2, 15.2], [11.4, 13.8], [13, 14.6]], ROYAL, 0.6); // ribbon
    p.fill([[8, 1], [11.6, 1.8], [13.8, 4.6], [13.4, 8.4], [10.8, 11.2], [6.6, 11.4], [2.8, 9], [2.2, 5], [4.6, 1.8]], BLOOD, dome(8, 6.2, 6, 5.4, 0.42, 0.5));
    p.ellipse(8, 6.2, 3.7, 3.6, BLOOD, 0.24), p.ellipse(8.2, 6.4, 3.2, 3.1, BLOOD, 0.46);
    p.poly([[5.6, 4.8], [8, 5.6], [10.6, 4.8], [10.6, 8], [8, 8.8], [5.6, 8]], BLOOD, (x) => (x < 8 ? 0.7 : 0.86)), p.strand([[8.1, 5.6], [8.1, 8.8]], 0.7, BLOOD, 0.2); // an open book
  }, [[11, 3, '#ffe0d8']]);
  mk('acc_moon', (p) => {
    hoop(p, 10.4, 1.9, 1.2, 1.2, 0.9, GOLD);
    p.fill([[11.6, 2.8], [11.6, 2.8], [6.2, 2.8], [2, 6.4], [1.8, 11], [5.6, 14.6], [10.6, 14.6], [13.6, 12.2], [13.6, 12.2], [9.8, 12.4], [6.8, 10.4], [6.8, 6]], STEEL, (x, y) => 0.3 + 0.045 * x + 0.03 * Math.abs(y - 9) + (x < 3.4 ? 0.12 : 0));
    p.poly([[11.6, 5.2], [12.3, 7.5], [14.8, 8.2], [12.3, 8.9], [11.6, 11.2], [10.9, 8.9], [8.6, 8.2], [10.9, 7.5]], GOLD, 0.92); // a star in its arms
  }, [[7, 4, '#ffffff'], [3, 8, '#ffffff'], [11, 8, '#ffffff']]);
  mk('acc_blood', (p) => {
    hoop(p, 8, 9.8, 4.5, 4.4, 2, GOLD);
    p.fill([[4.8, 5.4], [6, 3], [10, 3], [11.2, 5.4], [9.8, 6.6], [6.2, 6.6]], GOLD, 0.42);
    gem(p, 8, 3.9, 3, 2.7, BLOOD);
  }, [[9, 2, '#ffffff']]);
  same('ring', 'acc_blood');
  mk('acc_garnet', (p) => {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.39;
      p.ball(8 + Math.cos(a) * 5.2, 8 + Math.sin(a) * 5.2, 1.7, 1.7, GOLD, { base: 0.5 + Math.cos(a) * 0.1 });
    }
    p.ellipse(8, 8, 5.2, 5.2, GOLD, (x, y) => 0.4 + 0.05 * (x - 8 - (y - 8)));
    p.ellipse(8, 8, 4.2, 4.2, GOLD, 0.08);
    gem(p, 8, 8, 3.8, 3.8, BLOOD);
  }, [[10, 6, '#ffffff'], [9, 6, '#ffe0d8']]);
  mk('rootstone', (p) => {
    p.poly([[4, 3], [8, 1], [12, 2.6], [13.4, 13.6], [8.6, 15], [2.6, 13.8]], STONE, (x, y) => 0.5 + 0.04 * (x - 8) - 0.012 * y);
    p.poly([[8, 1], [12, 2.6], [13.4, 13.6], [10.8, 13], [9.6, 4]], STONE, 0.86);
    p.crease([[4.6, 12.4], [6.6, 11.4], [7, 13]], 0.9, -0.3, [STONE]);
    const root = (pts: V[], w: number) => p.group(() => p.strand(pts, (t) => w * (1.1 - t * 0.5), LEAF, (_t, u) => 0.52 - 0.28 * u), { dx: -0.2, dy: 0.8, blur: 0.8, dark: 0.55 });
    root([[1.8, 12], [4.4, 8.8], [9, 9.4], [14, 6]], 1.6), root([[5.4, 14.8], [6.2, 9], [8.4, 5.4], [7, 1.4]], 1.3);
    p.fill([[13.2, 6.4], [12.8, 3.6], [15, 2.4], [15.2, 5]], LEAF, 0.8), p.fill([[7.6, 3.2], [4.6, 3], [3.4, 0.8], [6.4, 0.8]], LEAF, 0.7); // two living leaves
  });
  mk('acc_shard', (p) => {
    p.poly([[9.4, 0.8], [13.6, 5], [10.6, 15.2], [6, 12.4], [2.6, 6.2]], GLASS, (x, y) => 0.36 + 0.26 * Math.sin((x + y) * 0.75) + 0.02 * x);
    p.poly([[9.4, 0.8], [13.6, 5], [11.6, 5.6], [8.6, 3]], GLASS, 0.96), p.poly([[2.6, 6.2], [6, 12.4], [6.4, 9.6]], ROYAL, 0.3);
    p.ellipse(8.4, 7.6, 2.3, 1.5, ROYAL, 0.2, 0.2), p.dotAt(8.5, 7.6, 0.95, BLOOD, 0.75); // an eye looks out of it
  }, [[11, 3, '#ffffff'], [6, 6, '#ffffff']]);
  mk('acc_lens', (p) => {
    p.strand([[9.6, 11], [11.4, 13], [14.6, 14.4]], 1, GOLD, (t) => 0.6 + 0.3 * Math.cos(t * 26)); // its little chain
    p.ellipse(7.2, 6.8, 4.9, 4.9, GLASS, (x, y) => 0.56 + 0.05 * (x - 7) - 0.06 * (y - 7) + (Math.abs(x + y - 13) < 1.1 ? 0.3 : 0));
    hoop(p, 7.2, 6.8, 5.1, 5.1, 1.7, GOLD, 0.06);
  }, [[10, 3, '#ffffff'], [5, 5, '#ffffff']]);

  // ---- sub-weapons
  mk('holy', (p) => {
    flask(p, 8, 10, 4.7, 2.2, ROYAL, 7.6);
    p.strand([[8, 8], [8, 13]], 1.1, GLASS, 0.99), p.strand([[6.2, 9.7], [9.8, 9.7]], 1.1, GLASS, 0.99); // the cross in the glass
  }, [[5, 7, '#ffffff'], [11, 12, '#b0e8ff']]);
  mk('cross', (p) => {
    const arm = (a: V, c: V) => p.strand([a, c], 2.7, GOLD, (_t, u) => 0.5 - 0.34 * u);
    arm([8, 1.4], [8, 14.6]);
    p.strand([[2, 5.8], [14, 5.8]], 2.7, GOLD, (_t, u) => 0.56 - 0.36 * u);
    // flared ends, and a stone at the heart
    for (const [x, y] of [[8, 1.8], [8, 14.2], [2.2, 5.8], [13.8, 5.8]]) p.ellipse(x, y, x === 8 ? 2.1 : 1.1, x === 8 ? 1.1 : 2.1, GOLD, (X, Y) => 0.6 + 0.12 * (X - x) - 0.14 * (Y - y));
    p.crease([[8.4, 8], [8.4, 13]], 0.7, 0.35, [GOLD]);
    p.dotAt(8, 5.8, 2.1, GOLD, 0.24);
    gem(p, 8, 5.8, 1.7, 1.7, BLOOD);
  }, [[9, 2, '#ffffff'], [13, 5, '#ffffff'], [9, 5, '#ffd8d0']]);
  mk('knife', (p) => {
    p.poly([[5, 9.2], [12, 1.8], [14.8, 1.2], [14.2, 4], [6.8, 11]], STEEL, (x, y) => (x + y > 16 ? 0.94 : 0.5) + (Math.abs(x + y - 16) < 0.5 ? -0.24 : 0));
    p.strand([[3.4, 8.2], [7.8, 12.6]], 1.7, GOLD, (t) => 0.4 + 0.45 * t);
    p.strand([[5.2, 10.8], [2.4, 13.6]], 2, LEATHER, (t, u) => 0.5 - 0.2 * u + (Math.floor(t * 5) % 2 ? 0.16 : -0.1));
    p.dotAt(1.9, 14.1, 1.3, GOLD, 0.7);
  }, [[14, 2, '#ffffff']]);

  // ---- permanent upgrades
  mk('lifeUp', (p) => {
    // a reliquary: a heart kept behind glass in a gold frame
    p.fill([[8, 0.8], [8, 0.8], [11, 3.4], [13.6, 5], [13.6, 5], [13, 14.8], [13, 14.8], [3, 14.8], [3, 14.8], [2.4, 5], [2.4, 5], [5, 3.4]], GOLD, (x, y) => 0.5 + 0.05 * (x - 8) - 0.02 * (y - 8) + (y > 13.4 ? -0.2 : 0));
    p.fill([[8, 3.4], [8, 3.4], [11.8, 6], [11.6, 13], [11.6, 13], [4.4, 13], [4.4, 13], [4.2, 6]], ROYAL, (_x, y) => 0.06 + y * 0.012);
    heart(p, 8, 9.2, 3.5, BLOOD);
  }, [[10, 7, '#ffffff'], [8, 1, '#ffffff'], [12, 5, '#fff8cc']]);
  mk('heartUp', (p) => {
    heart(p, 8, 7.8, 6.7, GOLD);
    heart(p, 8, 7.6, 4.9, BLOOD);
    p.strand([[8, 4.6], [8, 10.6]], 1.7, BONE, 0.98), p.strand([[5, 7.4], [11, 7.4]], 1.7, BONE, 0.98);
  }, [[12, 3, '#ffffff'], [11, 5, '#ffe0d8']]);
  for (const [name, r] of [['strUp', BLOOD], ['conUp', ROYAL]] as [string, Ramp][])
    mk(name, (p) => {
      // a husk split open on a glowing kernel
      p.strand([[8, 4], [8.4, 2], [10.4, 0.9]], 1.1, LEAF, 0.55);
      p.fill([[10, 1.4], [11.6, 0.6], [14.2, 1.8], [12, 3.2]], LEAF, 0.82), p.fill([[8, 3], [5.6, 1.2], [3.8, 2.2], [5.8, 3.8]], LEAF, 0.6);
      p.fill([[8, 3.2], [12, 5.6], [12.8, 10], [10.4, 14], [8, 15], [5.6, 14], [3.2, 10], [4, 5.6]], WOOD, dome(8, 9, 5, 6, 0.34, 0.5));
      p.fill([[8.2, 4.4], [8.2, 4.4], [10.6, 7], [10.6, 11], [8.2, 14], [8.2, 14], [5.8, 11], [5.8, 7]], r, (x, y) => 0.92 - Math.hypot((x - 8.4) / 3, (y - 8.4) / 6) * 0.72);
    }, [[9, 7, '#ffffff'], [8, 7, '#ffffff'], [8, 8, '#ffffff']]);

  // ---- relics
  mk('relic', (p) => {
    // the Chain Grapple: a three-clawed hook on a loop of chain
    const link = (x: number, y: number, a: number) => p.ellipse(x, y, 1.5, 1, IRON, (X, Y) => 0.62 + 0.2 * (X - x) - 0.25 * (Y - y), a);
    for (let i = 0; i < 7; i++) link(2.4 + 3.6 * (1 - Math.cos(i * 0.52)) * 0.5, 13.6 - i * 1.5 + (i > 4 ? (i - 4) * 0.5 : 0), i % 2 ? 1.5 : 0.7);
    p.strand([[5.2, 5.6], [8.6, 8.4]], 2, STEEL, bar(-0.3));
    for (const pts of [[[8.2, 8], [10.4, 4.8], [14, 3.6], [14.8, 6.4]], [[8.4, 8.4], [11.8, 9], [14.4, 11.4], [12.8, 13.8]], [[8, 8.6], [8.6, 12], [7, 14.8], [4.8, 13.6]]] as V[][]) p.strand(pts, (t) => 2.1 - t * 1.5, STEEL, (t, u) => 0.6 - 0.26 * u + t * 0.12);
    p.dotAt(8.5, 8.3, 2, GOLD, dome(8.5, 8.3, 2, 2, 0.55)), p.dotAt(8.5, 8.3, 0.9, BLOOD, 0.8);
  }, [[14, 4, '#ffffff'], [9, 7, '#ffffff']]);
  mk('sinew', (p) => {
    // twisted red sinew strung taut between two iron rings
    hoop(p, 3.4, 3.4, 2, 2, 1.3, IRON, 0.1), hoop(p, 12.6, 12.6, 2, 2, 1.3, IRON, 0.1);
    for (const ph of [0, Math.PI]) p.strand(Array.from({ length: 13 }, (_, i): V => {
      const k = i / 12, o = Math.sin(k * Math.PI * 4 + ph) * 2 * Math.sin(k * Math.PI) ** 0.5;
      return [4.6 + k * 6.8 + o * 0.7, 4.6 + k * 6.8 - o * 0.7];
    }), 1.7, BLOOD, (t, u) => 0.46 - u * 0.2 + 0.24 * Math.cos(t * Math.PI * 4 + ph));
    p.strand([[4, 6], [6, 4]], 1.2, GOLD, 0.7), p.strand([[10, 12], [12, 10]], 1.2, GOLD, 0.7);
  }, [[4, 1, '#ffffff'], [13, 10, '#ffffff']]);
  mk('mantle', (p) => {
    // layers of raven feathers falling from a gold clasp
    p.fill([[6, 1.4], [10, 1.4], [13, 5], [14.8, 13], [8, 13], [1.2, 13], [3, 5]], RAVEN, 0.14);
    for (let r = 3; r >= 0; r--) for (let i = 0; i < 4 + r; i++) {
      const n = 3 + r, a = n ? i / n - 0.5 : 0, x0 = 8 + a * 5.4, y0 = 2.6 + r * 1.5, x1 = 8 + a * (9 + r * 1.7), y1 = 7 + r * 2.6 - Math.abs(a) * 1.4;
      p.strand([[x0, y0], [(x0 + x1) / 2 + a, (y0 + y1) / 2], [x1, y1]], (t) => 0.7 + Math.sin(Math.min(1, t * 1.1) * Math.PI * 0.8) * 1.9, RAVEN, (t, u) => 0.34 + a * 0.34 - u * 0.24 + t * 0.1 - (Math.abs(u) > 0.8 ? 0.2 : 0));
    }
    p.dotAt(8, 2.6, 1.7, GOLD, dome(8, 2.6, 1.7, 1.7, 0.6)), p.dotAt(8, 2.6, 0.7, ROYAL, 0.85);
  }, [[9, 2, '#ffffff']]);
  mk('greaves', (p) => {
    p.fill([[4.4, 1], [4.4, 1], [10.2, 1.6], [10.2, 1.6], [9.6, 6], [10, 9.4], [14.4, 11.4], [14.8, 13.4], [14.8, 13.4], [4.4, 13.4], [4.4, 13.4], [5.2, 8]], STEEL, (x, y) => 0.4 + (y < 9.4 ? 0.09 * (x - 7) : 0.09 * (11.4 - y) + 0.02 * x));
    p.strand([[4.4, 2], [10.2, 2.6]], 1.4, GOLD, (t) => 0.5 + t * 0.3);
    p.strand([[5.2, 6.4], [9.6, 6.8]], 1, IRON, 0.3), p.strand([[5.2, 9.4], [10, 9.8]], 1, IRON, 0.3); // plates
    for (const [x, h] of [[5, 2.4], [7.6, 1.9], [10.2, 1.9], [12.8, 2.4]]) p.poly([[x - 1.1, 13], [x + 1.1, 13], [x + 0.2, 13 + h]], RIME, 0.86); // ice teeth on the sole
    p.poly([[4.8, 7.4], [1.2, 3.4], [2.2, 7], [0.9, 8], [4.6, 10.8]], RIME, (x) => 0.5 + x * 0.09); // a wing of frost at the heel
  }, [[9, 4, '#ffffff'], [12, 11, '#ffffff'], [2, 5, '#ffffff']]);
  mk('shroud', (p) => {
    const wing = (s: 1 | -1, l: number) => {
      const X = (x: number) => 8 + s * x;
      p.fill([[X(0.4), 3.4], [X(3), 1.8], [X(7), 2.6], [X(7), 2.6], [X(6.6), 6.6], [X(5), 8.4], [X(5.6), 12], [X(3.6), 14.6], [X(1.4), 12], [X(0.4), 8]], DUSK, (x, y) => l + 0.03 * y - 0.05 * Math.abs(x - 8) + 0.09 * Math.cos(Math.atan2(y - 4, Math.abs(x - 8)) * 9));
      p.dotAt(X(4.5), 5.5, 2, CHAR, 0.15), p.dotAt(X(4.5), 5.5, 1.5, GOLD, 0.9), p.dotAt(X(4.5), 5.5, 0.7, CHAR, 0.05); // eye spots
      p.strand([[X(1), 11.6], [X(4), 13], [X(5.2), 11.2]], 0.8, DUSK, 0.95);
    };
    wing(-1, 0.56), wing(1, 0.74);
    p.strand([[8, 2.4], [8, 13]], (t) => 2 - t * 1.2, DUSK, (_t, u) => 0.22 - u * 0.16);
    p.dotAt(8, 2.6, 1.3, STEEL, 0.85);
  }, [[9, 2, '#ffffff']]);
  mk('pearl', (p) => {
    // a pale pearl in an open black shell: the ribbed lid stands up behind it
    p.fill([[4.4, 9.4], [2.4, 6.4], [2.6, 3.4], [5, 1.4], [8, 0.8], [11, 1.4], [13.4, 3.4], [13.6, 6.4], [11.6, 9.4]], SHELL, (x) => 0.62 + 0.03 * (x - 8));
    p.fill([[5, 9.4], [3.6, 6.4], [3.9, 4], [5.8, 2.5], [8, 2.1], [10.2, 2.5], [12.1, 4], [12.4, 6.4], [11, 9.4]], SHELL, (x, y) => 0.14 + 0.1 * Math.cos(Math.atan2(y - 11, x - 8) * 13));
    p.fill([[0.8, 9.4], [4, 8.6], [8, 8.4], [12, 8.6], [15.2, 9.4], [13.4, 13], [8, 15.2], [2.6, 13]], SHELL, (x, y) => 0.56 + 0.2 * Math.cos(Math.atan2(y - 6, x - 8) * 13) - 0.05 * (y - 10) + 0.025 * (x - 8) + (y < 10 ? 0.12 : 0));
    p.ellipse(8, 9.6, 5, 0.9, SHELL, 0.05);
    p.ball(8, 6.9, 3.1, 3.1, PEARL, { base: 0.5, gain: 0.5 });
    p.tint(6.4, 8.4, 2.8, 2.4, VIOLET.slice(3) as Ramp, 0.4, [PEARL]);
  }, [[9, 5, '#ffffff'], [9, 4, '#ffffff'], [6, 8, '#e0c0ec']]);
  mk('ward', (p) => {
    // smoke turning in a glass orb, held up by an iron claw
    p.ball(8, 6.6, 5.6, 5.6, ROYAL, { base: 0.3, gain: 0.45 });
    p.within([ROYAL], () => {
      p.strand([[4.6, 9.4], [8, 9.8], [10.6, 7.4], [8.4, 5], [6.2, 6.6], [7.8, 7.8]], (t) => 1.9 - t, PEARL, (t) => 0.3 + t * 0.55);
      p.strand([[3.8, 5.6], [5.4, 3.2], [8.4, 2.4]], 1, PEARL, 0.55);
    });
    p.poly([[4, 13], [12, 13], [13, 15.2], [3, 15.2]], IRON, (x) => 0.35 + (x - 3) * 0.045);
    for (const [x, k] of [[2.4, 0.5], [13.6, 0.85]]) p.strand([[8, 13.6], [(x + 8) / 2 + (x < 8 ? -1.4 : 1.4), 12.4], [x, 8.6]], (t) => 1.7 - t * 0.9, IRON, k);
    p.strand([[8, 14], [8, 11.4]], (t) => 1.7 - t * 0.7, IRON, 0.75);
  }, [[10, 3, '#ffffff'], [11, 4, '#ffffff'], [10, 4, '#ffffff']]);
  mk('ringAnchor', (p) => {
    // a grapple ring: a bolted iron plate and a worn hoop with a bright inner edge
    p.poly([[5, 0.2], [11, 0.2], [10.4, 2.6], [5.6, 2.6]], IRON, (x, y) => 0.4 + (x - 8) * 0.05 - y * 0.05);
    p.dotAt(6.4, 1.3, 0.6, STEEL, 0.8), p.dotAt(9.7, 1.3, 0.6, STEEL, 0.95);
    hoop(p, 8, 9.2, 4.9, 4.9, 2.4, STEEL);
    p.strand([[8, 2], [8, 5.4]], 2.4, IRON, (_t, u) => 0.55 - u * 0.3); // the eye it hangs in
  }, [[12, 7, '#ffffff'], [11, 5, '#ffffff'], [5, 12, '#e8c888']]);

  // ---- shields (off hand), seen face on
  mk('shieldWood', (p) => {
    p.ellipse(8, 8, 7, 7, IRON, (x, y) => 0.5 + 0.055 * (x - 8 - (y - 8)));
    p.ellipse(8, 8, 5.5, 5.5, WOOD, (x, y) => 0.5 + 0.03 * (x - 8 - (y - 8)) + ((Math.floor((x + 30.6) / 2.5) % 3) - 1) * 0.1 - (((x + 30.6) / 2.5) % 1 < 0.17 ? 0.34 : 0) + 0.05 * Math.sin(y * 2.4 + Math.floor((x + 30.6) / 2.5) * 2));
    for (let i = 0; i < 8; i++) p.dotAt(8 + Math.cos(i * 0.785 + 0.39) * 6.2, 8 + Math.sin(i * 0.785 + 0.39) * 6.2, 0.55, STEEL, 0.85); // rivets
    p.ball(8, 8, 2.3, 2.3, IRON, { base: 0.58 });
  }, [[9, 7, '#ffffff']]);
  mk('shieldIron', (p) => {
    const heater = (k: number): V[] => [[8 - 6.4 * k, 7.4 - 6 * k], [8 - 6.4 * k, 7.4 - 6 * k], [8, 7.4 - 6.6 * k], [8 + 6.4 * k, 7.4 - 6 * k], [8 + 6.4 * k, 7.4 - 6 * k], [8 + 6 * k, 8.6], [8 + 3.2 * k, 7.6 + 5 * k], [8, 7.4 + 7.8 * k], [8, 7.4 + 7.8 * k], [8 - 3.2 * k, 7.6 + 5 * k], [8 - 6 * k, 8.6]];
    p.fill(heater(1), STEEL, (x, y) => 0.48 + 0.035 * (x - 8) - 0.03 * (y - 8));
    p.fill(heater(0.8), BLOOD, (x) => (x < 8 ? 0.34 : 0.54));
    // a bell on the red field, in pale steel
    p.fill([[8, 3.8], [9.8, 5.4], [10.2, 8.2], [11.4, 9.8], [11.4, 9.8], [4.6, 9.8], [4.6, 9.8], [5.8, 8.2], [6.2, 5.4]], STEEL, (x) => 0.6 + (x - 8) * 0.09), p.dotAt(8, 10.8, 0.9, STEEL, 0.8);
  }, [[13, 2, '#ffffff'], [12, 2, '#ffffff']]);
  mk('shieldBone', (p) => {
    p.fill([[3, 1.8], [3, 1.8], [8, 0.8], [13, 1.8], [13, 1.8], [13.2, 12.6], [13.2, 12.6], [8, 15.2], [8, 15.2], [2.8, 12.6], [2.8, 12.6]], IRON, (x, y) => 0.32 + 0.04 * (x - 8) - 0.012 * (y - 8) + (x < 4 || x > 12 ? 0.2 : 0));
    p.ball(8, 6, 3.6, 3.3, BONE, { base: 0.55 }); // a skull set in it
    p.poly([[6, 8], [10, 8], [9.6, 10.6], [6.4, 10.6]], BONE, 0.62);
    p.dotAt(6.5, 6.4, 1.05, CHAR, 0.05), p.dotAt(9.6, 6.4, 1.05, CHAR, 0.05), p.poly([[8, 7.4], [8.7, 8.6], [7.3, 8.6]], CHAR, 0.05);
    for (const x of [7.3, 8.7]) p.crease([[x, 9.2], [x, 10.6]], 0.45, -0.6, [BONE]);
    p.strand([[4.4, 12.4], [11.6, 12.4]], 1.3, BONE, 0.6), p.dotAt(4.4, 12.4, 1.1, BONE, 0.7), p.dotAt(11.6, 12.4, 1.1, BONE, 0.9); // a long bone below
  }, [[10, 4, '#ffffff']]);
  mk('shieldAsh', (p) => {
    p.fill([[8, 0.8], [8, 0.8], [14.2, 4], [14.2, 4], [12.4, 10.4], [8, 15.2], [8, 15.2], [3.6, 10.4], [1.8, 4], [1.8, 4]], CHAR, (x, y) => (x > 8 ? 0.62 : 0.4) - 0.015 * (y - 6));
    // fire still running in the cracks
    for (const pts of [[[8, 2.4], [7.6, 6], [8.6, 9.6], [8, 13.6]], [[7.8, 6.4], [5.4, 5.6], [3.4, 6.2]], [[8, 7], [10.6, 5.2], [12.6, 5.2]], [[8.4, 9.8], [6.4, 10.8], [5.4, 10.4]], [[8.5, 9.4], [10.6, 10]]] as V[][]) p.strand(pts, (t) => 1.25 - t * 0.5, EMBER, (t) => 0.86 - t * 0.4);
    p.dotAt(8.1, 7.4, 1.3, EMBER, 0.98);
  }, [[8, 7, '#ffffff'], [13, 4, '#c0a090']]);
  return b;
}

// ------------------------------------------------------------ candles, altars, signs

export function buildCandleSheet(): SheetBuilder {
  const b = new SheetBuilder(16, 32, 8, 16);
  const loop = (n: number, fn: (p: Painter, t: number, i: number) => void, glint?: (i: number) => [number, number, string][]) =>
    Array.from({ length: n }, (_, i) => sprite(16, 32, (p) => fn(p, i / n, i), glint?.(i)));

  // a floor candlestick: turned iron, a wide drip pan, a fat candle melting down one side
  b.smooth('candle', 2, ...loop(6, (p, t) => {
    p.fill([[2.6, 31], [2.6, 31], [4.6, 28.8], [7, 27.6], [9, 27.6], [11.4, 28.8], [13.4, 31], [13.4, 31]], IRON, (x, y) => 0.44 + 0.05 * (x - 8) - 0.05 * (y - 29)); // foot
    p.strand([[8, 17], [8, 28.6]], (k) => 1.9 + 1.5 * Math.exp(-(((k - 0.42) * 9) ** 2)), IRON, (_k, u) => 0.52 - 0.36 * u);
    p.strand([[6.2, 25.4], [9.8, 25.4]], 1.1, GOLD, 0.6);
    p.fill([[2, 15.2], [2, 15.2], [14, 15.2], [14, 15.2], [12, 17], [8, 18], [4, 17]], IRON, (x, y) => 0.4 + 0.045 * (x - 8) + (y < 16 ? 0.24 : 0));
    p.fill([[5.4, 8.4], [5.4, 8.4], [10.6, 8.2], [10.6, 8.2], [10.8, 15.4], [10.8, 15.4], [4.8, 15.4], [4.8, 15.4]], WAX, (x, y) => 0.5 + 0.075 * (x - 8) + Math.max(0, 11 - y) * 0.09); // glows from within near the wick
    p.strand([[5.6, 8.6], [5, 11], [4.7, 13.4]], (k) => 1.3 + k * 0.5, WAX, (_k, u) => 0.62 - 0.2 * u), p.strand([[10.2, 8.6], [10.6, 11.4]], 1.3, WAX, 0.9); // drips
    p.strand([[8, 8.6], [8, 7]], 0.8, CHAR, 0.1);
    flame(p, 8, 7.8, 4.6, 7, t, EMBER, IN_FLAME);
  }));

  // a wall torch: an iron cage and a big ragged flame
  b.smooth('torch', 2, ...loop(6, (p, t) => {
    p.strand([[8, 18], [8, 23]], (k) => 2.8 - k * 1.4, WOOD, (_k, u) => 0.5 - 0.3 * u);
    flame(p, 8, 16, 8.4, 12.4, t, EMBER, IN_FLAME);
    flame(p, 5.6, 15.6, 3.6, 6.4, (t + 0.4) % 1, EMBER, IN_FLAME), flame(p, 10.4, 15.6, 3.6, 7, (t + 0.7) % 1, EMBER, IN_FLAME);
    p.fill([[3.8, 14.4], [3.8, 14.4], [8, 15.6], [12.2, 14.4], [12.2, 14.4], [10.4, 18.6], [10.4, 18.6], [5.6, 18.6], [5.6, 18.6]], IRON, (x, y) => 0.46 + 0.06 * (x - 8) + (y < 15.6 ? 0.18 : 0));
    for (const x of [5.9, 8, 10.1]) p.crease([[x, 15], [x + (8 - x) * 0.3, 18.4]], 0.7, -0.4, [IRON]);
    p.strand([[5.4, 18.8], [10.6, 18.8]], 1.3, GOLD, (k) => 0.4 + k * 0.35);
  }));

  // the save altar: a blood-red crystal turning over a carved plinth
  b.smooth('altar', 2, ...loop(8, (p, t, i) => {
    const y = 12 + Math.sin(t * Math.PI * 2) * 0.9, L = 9.6, top: V = [8, y - L], bot: V = [8, y + L - 0.6];
    p.fill([[2, 31], [2, 31], [2.6, 28.4], [2.6, 28.4], [13.4, 28.4], [13.4, 28.4], [14, 31], [14, 31]], STONE, (x, Y) => 0.36 + 0.035 * (x - 8) + (Y < 29.4 ? 0.22 : 0));
    p.poly([[4, 25.8], [12, 25.8], [12.4, 28.6], [3.6, 28.6]], STONE, (x) => 0.32 + 0.045 * (x - 8));
    p.poly([[3, 24.4], [13, 24.4], [12.2, 26], [3.8, 26]], STONE, (x) => 0.62 + 0.035 * (x - 8));
    p.strand([[6.4, 27.2], [9.6, 27.2]], 0.9, GOLD, 0.7);
    p.shade(8, 25, 5, 2.4, 0.25 + 0.15 * Math.sin(t * Math.PI * 2), [STONE]); // its light on the stone
    // four sides show as it turns: each edge slides across from left to right
    const edges = [0, 1, 2, 3, 4].map((k) => Math.cos(Math.PI * (1 - (k - 1 + (t * 4) % 1) / 3)) * 5.3).filter((x) => Math.abs(x) < 5.29);
    const xs = [-5.3, ...edges.sort((m, n) => m - n), 5.3];
    for (let k = 0; k + 1 < xs.length; k++) {
      const m = (xs[k] + xs[k + 1]) / 2 / 5.3, l = 0.42 + 0.34 * Math.sin((m + 0.35) * 1.7);
      p.poly([top, [8 + xs[k + 1], y - 1.6], [8 + xs[k], y - 1.6]], BLOOD, l + 0.16), p.poly([bot, [8 + xs[k + 1], y - 1.6], [8 + xs[k], y - 1.6]], BLOOD, l - 0.06);
    }
    p.shade(8, y, 3.6, 6, 0.22 + 0.08 * Math.sin(i * 1.57), [BLOOD]);
  }, (i) => [[9 + (i % 4 > 1 ? 1 : 0), 6 + Math.round(Math.sin((i / 8) * Math.PI * 2)), '#ffffff'], [9, 7 + Math.round(Math.sin((i / 8) * Math.PI * 2)), '#ffe8e4']]));

  // floor lever: [0] up (unpulled, red gem), [1] thrown (green gem)
  b.add('lever', ...[false, true].map((pulled) => sprite(16, 32, (p) => {
    const tip: V = pulled ? [12.8, 14.6] : [3.6, 13.4], glow = pulled ? LEAF : BLOOD;
    p.strand([[8, 27], tip], 2, STEEL, (_t, u) => 0.52 - 0.34 * u);
    p.strand([[8 + (tip[0] - 8) * 0.55, 27 + (tip[1] - 27) * 0.55], [8 + (tip[0] - 8) * 0.82, 27 + (tip[1] - 27) * 0.82]], 2.9, LEATHER, (t, u) => 0.5 - 0.2 * u + (Math.floor(t * 5) % 2 ? 0.14 : -0.1)); // a wrapped grip
    p.dotAt(tip[0], tip[1] - 0.6, 3, GOLD, 0.34);
    gem(p, tip[0], tip[1] - 0.6, 2.5, 2.5, glow);
    p.fill([[1.6, 31.4], [1.6, 31.4], [2.6, 26], [2.6, 26], [13.4, 26], [13.4, 26], [14.4, 31.4], [14.4, 31.4]], STONE, (x, y) => 0.38 + 0.035 * (x - 8) + (y < 27.2 ? 0.26 : 0));
    p.poly([[5, 25.4], [11, 25.4], [11, 27], [5, 27]], IRON, 0.1); // the slot
    p.strand([[8, 25.8], [8 + (tip[0] - 8) * 0.12, 25.8 + (tip[1] - 27) * 0.12]], 2, STEEL, (_t, u) => 0.5 - 0.3 * u);
    p.strand([[5.4, 30], [6.4, 28.4], [8, 30.2], [9.6, 28.4], [10.6, 30]], 0.95, pulled ? LEAF : GOLD, 0.82); // a rune, lit by what it's set to
  }, [[Math.floor(tip(pulled)[0]) + 1, Math.floor(tip(pulled)[1]) - 2, '#ffffff']])));

  // tutorial signpost: weathered planks on a post, capped with snow
  b.add('sign', sprite(16, 32, (p) => {
    p.strand([[8, 11], [8, 32]], 2.4, WOOD, (t, u) => 0.36 - 0.26 * u + 0.06 * Math.sin(t * 40));
    const plank = (y: number, tilt: number, l: number) => p.poly([[0.8, y - tilt], [14.6, y + tilt], [15.4, y + tilt + 2], [14.4, y + tilt + 4], [1.2, y - tilt + 4], [0.6, y - tilt + 2]], WOOD, (x, Y) => l + 0.012 * (x - 8) + 0.07 * Math.sin(Y * 4 + x * 0.35) + (Y < y + 0.7 ? 0.16 : 0) - (Y > y + 3.2 ? 0.2 : 0));
    plank(12, 0.2, 0.56), plank(16.4, -0.2, 0.46);
    for (const [x, y, n] of [[3, 14.2, 3], [7.4, 14.2, 2], [11, 14.3, 2], [3.4, 18.6, 2], [6.6, 18.5, 3], [11.6, 18.4, 1]]) p.strand([[x, y], [x + n, y]], 0.9, CHAR, 0.02); // carved writing
    p.fill([[0.6, 12.2], [1.4, 10.6], [5, 9.8], [9, 10.2], [13, 9.6], [15, 11], [15.2, 12.6], [12, 12], [9.6, 12.9], [5.4, 11.9], [3, 13]], PEARL, (_x, y) => 1.02 - (y - 9.6) * 0.2);
    p.fill([[6, 31.6], [6, 31.6], [7, 30], [9, 30], [10, 31.6], [10, 31.6]], PEARL, 0.7);
    p.dotAt(8, 13.9, 0.5, IRON, 0.8), p.dotAt(8, 18.4, 0.5, IRON, 0.8);
  }));
  // lore stone: a standing slab, its corner broken, a rune alight in it
  b.add('stone', sprite(16, 32, (p) => {
    p.poly([[2.6, 31.4], [1.8, 15], [4.4, 9.6], [9, 8.4], [11.4, 10.6], [14.2, 14], [13.6, 31.4]], STONE, (x, y) => 0.34 + 0.03 * (x - 8) - 0.006 * (y - 16));
    p.poly([[4.4, 9.6], [9, 8.4], [11.4, 10.6], [10, 12], [6, 12], [3.4, 15.6], [1.8, 15]], STONE, 0.66), p.poly([[11.4, 10.6], [14.2, 14], [13.6, 31.4], [12.4, 31.4], [12.6, 15.4], [10, 12]], STONE, 0.56);
    p.crease([[4, 27], [6, 25.4], [5.2, 23]], 0.8, -0.35, [STONE]), p.crease([[12, 20], [10.8, 27], [11.6, 30]], 0.7, -0.3, [STONE]);
    p.tint(7.8, 19.6, 5.4, 8, ROYAL.slice(2) as Ramp, 0.5, [STONE]);
    for (const pts of [[[7.8, 14.6], [7.8, 25]], [[5, 17.4], [7.8, 15.4], [10.6, 17.4]], [[5.4, 21.6], [7.8, 24], [10.2, 21.6]]] as V[][]) p.strand(pts, 1.15, RIME, 0.86);
    p.fill([[1, 31.6], [1, 31.6], [2.4, 29], [4, 30.4], [6, 29.6], [7, 31.6], [7, 31.6]], LEAF, (x) => 0.3 + x * 0.05); // moss at its foot
  }, [[8, 19, '#ffffff'], [8, 15, '#ffffff'], [8, 23, '#ffffff'], [6, 9, '#d8d8e4']]));
  return b;
}

/** Where the lever's gem is: thrown over to the right, or standing to the left. */
function tip(pulled: boolean): V {
  return pulled ? [12.8, 14.6] : [3.6, 13.4];
}
