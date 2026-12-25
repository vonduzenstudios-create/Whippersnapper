// Paints a whole room's foreground tile layer into one canvas.
import { PixelCanvas, hex, RGBA, shade, mix } from './pixel';
import { hash2 } from '../core/util';
import type { Theme } from '../world/rooms';
import { TILE } from '../config';
import { FacePal, faceSheet, FACE_W, FACE_H } from './stonework';

/** The wall's stone (see stonework.ts), what grows or lies on top of it, and the ledges. */
interface TilePal extends FacePal {
  plat: RGBA;
  platD: RGBA;
}

// Each setting has its own stone, so areas read apart at a glance.
export function paletteFor(theme: Theme): TilePal {
  switch (theme) {
    case 'outdoor': // moonlit blue-grey granite
      return { base: hex('#4a4e68'), mortar: hex('#22243a'), hl: hex('#7078a0'), top: hex('#3a6040'), top2: hex('#5a8a50'), rough: false, plat: hex('#6a5a50'), platD: hex('#3a3030') };
    case 'courtyard': // weathered mauve stone
      return { base: hex('#58505e'), mortar: hex('#241e2a'), hl: hex('#8a7e92'), top: hex('#3a6040'), top2: hex('#5a8a50'), rough: false, plat: hex('#6a5a50'), platD: hex('#3a3030') };
    case 'hall': // cold blue-grey, a red runner
      return { base: hex('#3c4058'), mortar: hex('#1c1e30'), hl: hex('#6a70a0'), top: hex('#7a2030'), top2: hex('#a83848'), rough: false, plat: hex('#5a5468'), platD: hex('#2a2638') };
    case 'stair': // dusky violet
      return { base: hex('#463c58'), mortar: hex('#1e1a2c'), hl: hex('#7a6a9e'), top: hex('#7a2030'), top2: hex('#a83848'), rough: false, plat: hex('#5a5468'), platD: hex('#2a2638') };
    case 'shrine': // old blue-green stone, a blue runner
      return { base: hex('#36484e'), mortar: hex('#141e22'), hl: hex('#62848c'), top: hex('#24386a'), top2: hex('#3a58a0'), rough: false, plat: hex('#4a5a62'), platD: hex('#1e2a30') };
    case 'catacomb': // brown earth-stone with bones
    case 'chasm':
      return { base: hex('#4c4238'), mortar: hex('#241c18'), hl: hex('#76685a'), top: hex('#3a5a30'), top2: hex('#5a7a40'), rough: true, plat: hex('#cfc4a4'), platD: hex('#7c7058') };
    case 'flooded': // damp, algae-stained
      return { base: hex('#3e4a40'), mortar: hex('#18201a'), hl: hex('#68806a'), top: hex('#3a5a30'), top2: hex('#5a7a40'), rough: true, plat: hex('#cfc4a4'), platD: hex('#7c7058') };
    case 'lair':
      return { base: hex('#4a2c2c'), mortar: hex('#1e0e10'), hl: hex('#7a4a44'), top: hex('#b8ac8a'), top2: hex('#e2d8b8'), rough: true, plat: hex('#cfc4a4'), platD: hex('#7c7058') };
    case 'snow':
      return { base: hex('#545c72'), mortar: hex('#262a3a'), hl: hex('#8a96b4'), top: hex('#c8d6f0'), top2: hex('#f4f8ff'), rough: true, plat: hex('#7a5a40'), platD: hex('#3e2c20') };
    case 'ice':
      return { base: hex('#3e5a78'), mortar: hex('#18243a'), hl: hex('#78a8d0'), top: hex('#a8d0f0'), top2: hex('#e4f4ff'), rough: true, plat: hex('#9ad0f0'), platD: hex('#4a7aa0') };
    case 'garden': // mossy garden walls and clipped hedge tops
      return { base: hex('#3c4838'), mortar: hex('#182016'), hl: hex('#68785a'), top: hex('#2a5226'), top2: hex('#46803a'), rough: false, plat: hex('#6a5038'), platD: hex('#382818') };
    case 'rooftop': // slate roofs with a dusting of frost
      return { base: hex('#3a3e54'), mortar: hex('#181a28'), hl: hex('#6a7090'), top: hex('#a8b4d0'), top2: hex('#e0e8f8'), rough: false, plat: hex('#5a4838'), platD: hex('#2e241c') };
    case 'belfry': // old stone and dark timber
      return { base: hex('#4a3e36'), mortar: hex('#1e1612'), hl: hex('#7a6a5a'), top: hex('#5a3a20'), top2: hex('#8a6038'), rough: false, plat: hex('#7a5a38'), platD: hex('#3a2a18') };
    case 'aqueduct': // frost-rimed masonry
      return { base: hex('#465668'), mortar: hex('#1a2230'), hl: hex('#86a0b8'), top: hex('#aecce4'), top2: hex('#e8f4ff'), rough: true, plat: hex('#9ab8d0'), platD: hex('#4a6a88') };
    case 'graveyard': // lichen-grey cemetery stone under dead grass
      return { base: hex('#4e5450'), mortar: hex('#1e2420'), hl: hex('#7e8a80'), top: hex('#4a5230'), top2: hex('#7a8048'), rough: true, plat: hex('#5a5048'), platD: hex('#2e2824') };
    case 'deeps': // black-green stone slick with silt
      return { base: hex('#2c4448'), mortar: hex('#0e1a1e'), hl: hex('#4e7a7c'), top: hex('#2a5a50'), top2: hex('#4a8a78'), rough: true, plat: hex('#6a8a80'), platD: hex('#2e4a44') };
    case 'temple': // moss-eaten ochre blocks, jade trim
      return { base: hex('#6a6238'), mortar: hex('#28240e'), hl: hex('#a09a5a'), top: hex('#2a6a4a'), top2: hex('#4aa878'), rough: false, plat: hex('#4a8a6a'), platD: hex('#1e4a34') };
    case 'gaol': // rust-stained iron-grey
      return { base: hex('#4a4444'), mortar: hex('#1c1616'), hl: hex('#7a6a64'), top: hex('#5a3020'), top2: hex('#8a4a30'), rough: true, plat: hex('#6a6470'), platD: hex('#2e2a34') };
    case 'forge': // scorched black brick, glowing seams
      return { base: hex('#3e2a26'), mortar: hex('#a03010'), hl: hex('#7a4a38'), top: hex('#c84a18'), top2: hex('#ffa040'), rough: false, plat: hex('#5a5a66'), platD: hex('#26262e') };
    case 'crystal': // violet glass-veined stone
      return { base: hex('#4a3e6e'), mortar: hex('#1a1432'), hl: hex('#9a8ae0'), top: hex('#7ad0e8'), top2: hex('#d8f4ff'), rough: false, plat: hex('#a890e8'), platD: hex('#5a48a0') };
    case 'docks': // NEW GAME +: tarred timber and wet harbour stone, weed along the tops
      return { base: hex('#463c34'), mortar: hex('#1a1410'), hl: hex('#76685a'), top: hex('#2a4a3a'), top2: hex('#4a7a5a'), rough: true, plat: hex('#6a4a2a'), platD: hex('#3a2614') };
    case 'cloister': // NEW GAME +: pale abbey limestone, moss in the joints
      return { base: hex('#7a7462'), mortar: hex('#34301e'), hl: hex('#aaa288'), top: hex('#4a5a34'), top2: hex('#6a8a4a'), rough: false, plat: hex('#8a7a5e'), platD: hex('#4a4030') };
    case 'seacave': // NEW GAME +: black-blue sea rock, kelp on the ledges
      return { base: hex('#2c3842'), mortar: hex('#0e1418'), hl: hex('#58707e'), top: hex('#245446'), top2: hex('#3e8466'), rough: true, plat: hex('#6a7e78'), platD: hex('#34443e') };
    case 'library': // warm tan-gold sandstone, a green reading carpet, oak shelf boards
      return { base: hex('#6a5a3c'), mortar: hex('#241a0e'), hl: hex('#a89062'), top: hex('#1e5a46'), top2: hex('#3a8a68'), rough: false, plat: hex('#8a6434'), platD: hex('#4a3016') };
    // the rebuilt Vael Keep
    case 'throat': // great violet-grey blocks, cold and very old
      return { base: hex('#443f56'), mortar: hex('#17142a'), hl: hex('#8078a4'), top: hex('#2c4a52'), top2: hex('#4c7c80'), rough: false, joint: 'moss', plat: hex('#5c566e'), platD: hex('#28243a') };
    case 'theatre': // dark wainscot, gilt lozenges, a crimson runner
      return { base: hex('#4a2026'), mortar: hex('#180a0e'), hl: hex('#94505a'), top: hex('#8a1c30'), top2: hex('#d8a448'), rough: false, face: 'panel', plat: hex('#7a3a2a'), platD: hex('#34140e') };
    case 'clock': // riveted brass gone green at the seams
      return { base: hex('#6a5030'), mortar: hex('#1c140a'), hl: hex('#c89a54'), top: hex('#3e6a5a'), top2: hex('#e0b868'), rough: false, face: 'plate', plat: hex('#8a6a3a'), platD: hex('#3c2a14') };
    case 'rampart': // wind-scoured slate-blue wall, frost on the walk
      return { base: hex('#46506a'), mortar: hex('#181c2c'), hl: hex('#8a9abc'), top: hex('#5a6478'), top2: hex('#aab8d0'), rough: false, plat: hex('#6a5442'), platD: hex('#30241c') };
    case 'mire': // drowned fieldstone under peat and sedge
      return { base: hex('#3a4030'), mortar: hex('#12160e'), hl: hex('#6c7852'), top: hex('#3c5a24'), top2: hex('#84a040'), rough: true, joint: 'moss', plat: hex('#5c4a30'), platD: hex('#2a2012') };
    case 'glasshouse': // white-green stone the garden is eating
      return { base: hex('#566a5e'), mortar: hex('#1a261e'), hl: hex('#9cb8a4'), top: hex('#2c6a34'), top2: hex('#66b04c'), rough: false, joint: 'moss', plat: hex('#7a8a80'), platD: hex('#34443a') };
    case 'observatory': // midnight marble, gilt in the courses
      return { base: hex('#343c68'), mortar: hex('#10142c'), hl: hex('#7484c8'), top: hex('#2a3a8a'), top2: hex('#e0c070'), rough: false, joint: 'gilt', plat: hex('#8a7444'), platD: hex('#3a2e18') };
    case 'chapel': // charred ashlar, still alight in the joints
      return { base: hex('#3c3230'), mortar: hex('#140c0a'), hl: hex('#7c6660'), top: hex('#6a6058'), top2: hex('#b8aa9c'), rough: false, joint: 'ember', plat: hex('#4a3a34'), platD: hex('#1c1210') };
  }
}

const SNOWY: Theme[] = ['snow', 'ice', 'rooftop', 'aqueduct'];
/** A 4 x 4 ordered dither. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Themes whose floors get a carpet/trim stripe instead of grass tufts. */
const TRIMMED: Theme[] = ['hall', 'stair', 'shrine', 'belfry', 'library', 'temple', 'forge', 'crystal', 'gaol', 'theatre', 'clock', 'observatory'];

/** Book cover colors for the library's bookcases. */
const BOOKS = ['#7a1e34', '#2e4a3a', '#3a3a68', '#8a5a2a', '#5a2a5a', '#6a6a3a', '#2a5a68', '#8a3a2a'].map((c) => hex(c));

/**
 * One bookcase tile ('K'): a dark oak frame and two bays of spines. Spine colors come from
 * the global pixel position, so neighbouring tiles line up.
 */
function paintBookcase(p: PixelCanvas, ox: number, oy: number, tx: number, ty: number, tiles: string[][]) {
  const oak = hex('#4a2c1a'), oakL = hex('#8a5a32'), oakD = hex('#24120a'), back = hex('#1a0e0c');
  const same = (x: number, y: number) => tiles[y]?.[x] === 'K';
  p.rect(ox, oy, TILE, TILE, back);
  for (const [bayTop, bayBase] of [[0, 6], [9, 14]]) {
    for (let x = 0; x < TILE; x++) {
      const gx = ox + x, k = Math.floor(gx / 3);
      const h = hash2(k, ty * 2 + (bayTop ? 1 : 0), 31);
      if (h < 0.09) continue; // a gap where a book is missing
      const col = BOOKS[Math.floor(hash2(k, ty * 2 + (bayTop ? 1 : 0), 32) * BOOKS.length)];
      const height = 3 + Math.floor(h * 3.2); // 3..6 tall, books lean at different heights
      const edge = gx % 3;
      for (let y = 0; y < height; y++) p.set(gx, oy + bayBase - y, edge === 0 ? shade(col, 1.35) : edge === 2 ? shade(col, 0.7) : col);
      if (height > 4 && edge === 1) p.set(gx, oy + bayBase - 2, hex('#c8a040')); // a gilt band
    }
    // the shelf board under each bay
    for (let x = 0; x < TILE; x++) {
      p.set(ox + x, oy + bayBase + 1, oakL);
      p.set(ox + x, oy + bayBase + 2 > oy + TILE - 1 ? oy + TILE - 1 : oy + bayBase + 2, oakD);
    }
  }
  if (!same(tx, ty - 1)) for (let x = 0; x < TILE; x++) for (let y = 0; y < 2; y++) p.set(ox + x, oy + y, y ? oak : oakL); // cornice
  if (!same(tx - 1, ty)) for (let y = 0; y < TILE; y++) p.set(ox, oy + y, y % 4 === 0 ? oakD : oak);
  if (!same(tx + 1, ty)) for (let y = 0; y < TILE; y++) p.set(ox + TILE - 1, oy + y, oakD);
  if (!same(tx, ty + 1)) for (let x = 0; x < TILE; x++) p.set(ox + x, oy + TILE - 1, oakD);
}

/**
 * One table tile ('D'): a walnut top with an apron, legs at the two ends of the run, and
 * whatever a reader left on it (books, an open folio, an inkwell), drawn just above the top.
 */
function paintTable(p: PixelCanvas, ox: number, oy: number, tx: number, ty: number, tiles: string[][]) {
  const wood = hex('#5a3420'), woodL = hex('#94603a'), woodD = hex('#2a160c');
  const leftEnd = tiles[ty]?.[tx - 1] !== 'D', rightEnd = tiles[ty]?.[tx + 1] !== 'D';
  // the top: a light lip, the board, its shadowed edge
  p.rect(ox, oy, TILE, 1, woodL);
  p.rect(ox, oy + 1, TILE, 2, wood);
  p.rect(ox, oy + 3, TILE, 1, woodD);
  // the apron under it, with a carved groove
  p.rect(ox + (leftEnd ? 1 : 0), oy + 4, TILE - (leftEnd ? 1 : 0) - (rightEnd ? 1 : 0), 3, shade(wood, 0.8));
  for (let x = 0; x < TILE; x += 2) p.set(ox + x, oy + 5, woodD);
  // turned legs at the ends
  const leg = (x: number) => {
    p.rect(x, oy + 4, 3, 12, wood);
    p.rect(x, oy + 4, 1, 12, woodL);
    p.rect(x + 2, oy + 4, 1, 12, woodD);
    p.rect(x - 1, oy + 9, 5, 1, woodD); // the turned ring
    p.rect(x - 1, oy + 15, 5, 1, woodD); // the foot
  };
  if (leftEnd) leg(ox + 1);
  if (rightEnd) leg(ox + TILE - 4);
  if (leftEnd) p.set(ox, oy + 1, woodD);
  if (rightEnd) p.set(ox + TILE - 1, oy + 1, woodD);
  // clutter on top
  const h = hash2(tx, ty, 61);
  const cx = ox + 3 + Math.floor(hash2(tx, ty, 62) * 6);
  if (h < 0.3) {
    // a stack of books
    for (let k = 0; k < 2 + Math.floor(h * 6) % 2; k++) {
      const col = BOOKS[Math.floor(hash2(tx, k, 63) * BOOKS.length)];
      const w = 7 - k, x = cx + (k % 2);
      p.rect(x, oy - 2 - k * 2, w, 2, col);
      p.rect(x, oy - 2 - k * 2, w, 1, shade(col, 1.3));
      p.set(x + w - 1, oy - 1 - k * 2, hex('#e8dcb8')); // page edges
    }
  } else if (h < 0.5) {
    // an open folio
    p.poly([[cx, oy], [cx + 4, oy - 2], [cx + 8, oy]], hex('#e8dcb8'));
    p.line(cx + 4, oy - 2, cx + 4, oy - 1, hex('#a89870'));
    p.set(cx + 2, oy - 1, hex('#5a4a3a'));
    p.set(cx + 6, oy - 1, hex('#5a4a3a'));
  } else if (h < 0.64) {
    // an inkwell and a quill
    p.rect(cx, oy - 3, 3, 3, hex('#1a1a2a'));
    p.set(cx + 1, oy - 4, hex('#3a3a5a'));
    p.line(cx + 2, oy - 4, cx + 6, oy - 9, hex('#e8e0d0'));
    p.set(cx + 5, oy - 8, hex('#c8c0b0'));
  }
}

/**
 * Paint a room's tiles. `layer` picks what goes in: 'main' is everything except furniture,
 * 'furniture' is only the bookcases and tables (drawn behind the hero and enemies, since you
 * walk in front of them), 'all' is both (the editor's palette previews).
 */
export function paintTiles(tiles: string[][], theme: Theme, layer: 'all' | 'main' | 'furniture' = 'all'): PixelCanvas {
  const rows = tiles.length, cols = tiles[0].length;
  const p = new PixelCanvas(cols * TILE, rows * TILE);
  const pal = paletteFor(theme);
  const snowy = SNOWY.includes(theme);
  const ramp = (c: string | undefined) => c === '/' || c === '\\';
  // "solid" for the art: a ramp counts, so the stone under it gets no floor trim of its own
  const solid = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= cols || y >= rows) return true;
    const c = tiles[y][x];
    return c === '#' || c === 'B' || c === 'H' || c === 'N' || ramp(c);
  };
  /** The color of the stone wall at a pixel. */
  const sheet = faceSheet(theme, pal);
  const brick = (gx: number, gy: number): RGBA => {
    const i = ((gy % FACE_H) * FACE_W + (gx % FACE_W)) * 3;
    return [sheet[i], sheet[i + 1], sheet[i + 2], 255];
  };
  const trimmed = TRIMMED.includes(theme);
  // distance from open space, used to darken deep wall interiors
  const depth: number[][] = [];
  for (let y = 0; y < rows; y++) {
    depth.push([]);
    for (let x = 0; x < cols; x++) {
      if (!solid(x, y)) {
        depth[y].push(0);
        continue;
      }
      let d = 4;
      for (let r = 1; r <= 3 && d === 4; r++)
        for (let j = -r; j <= r && d === 4; j++)
          for (let i = -r; i <= r; i++) {
            const xx = x + i, yy = y + j;
            if (xx < 0 || yy < 0 || xx >= cols || yy >= rows) continue;
            if (!solid(xx, yy)) {
              d = r;
              break;
            }
          }
      depth[y].push(d);
    }
  }

  // how much light reaches the wall at a tile corner: the tiles round it, averaged, so the
  // dark sets in smoothly instead of tile by tile
  const LIGHT = [1.04, 1, 0.74, 0.52, 0.36];
  const lightAt = (x: number, y: number) => {
    let sum = 0;
    for (const [i, j] of [[-1, -1], [0, -1], [-1, 0], [0, 0]])
      sum += LIGHT[depth[Math.min(rows - 1, Math.max(0, y + j))][Math.min(cols - 1, Math.max(0, x + i))]];
    return sum / 4;
  };

  for (let ty = 0; ty < rows; ty++)
    for (let tx = 0; tx < cols; tx++) {
      const c = tiles[ty][tx];
      const ox = tx * TILE, oy = ty * TILE;
      const isFurniture = c === 'K' || c === 'D';
      if (layer === 'main' && isFurniture) continue;
      if (layer === 'furniture' && !isFurniture) continue;
      if (c === 'K') {
        paintBookcase(p, ox, oy, tx, ty, tiles);
      } else if (c === 'D') {
        paintTable(p, ox, oy, tx, ty, tiles);
      } else if (ramp(c)) {
        // A ramp: you walk it as a smooth slope, but it's drawn as little steps (8 px deep,
        // 4 px high) with the runner over each tread. Same pairing rule as Room.rampAt.
        const down = c === '/' ? -1 : 1;
        let k = 0;
        while (k < 64 && tiles[ty][tx + down * (k + 1)] === c) k++;
        const [a, b] = c === '/' ? (k % 2 ? [8, 0] : [16, 8]) : k % 2 ? [0, 8] : [8, 16];
        const tread = (x: number) => Math.round(a + ((b - a) * (Math.floor(x / 8) * 8 + 4)) / TILE);
        for (let x = 0; x < TILE; x++) {
          const s = tread(x);
          // the riser: the downhill edge of each step
          const riser = down < 0 ? x % 8 === 0 : x % 8 === 7;
          for (let y = s; y < TILE; y++) {
            let col = brick(ox + x, oy + y);
            if (riser && y < s + 5) col = shade(col, 0.7);
            if (y - s === 0) col = pal.top2;
            else if (y - s === 1) col = trimmed ? pal.top : mix(pal.base, pal.hl, 0.5);
            else if (y - s === 2 && trimmed) col = shade(pal.top, 0.6);
            p.set(ox + x, oy + y, col);
          }
        }
      } else if (c === '#' || c === 'B') {
        const a = lightAt(tx, ty), b = lightAt(tx + 1, ty), d = lightAt(tx, ty + 1), e = lightAt(tx + 1, ty + 1);
        for (let y = 0; y < TILE; y++)
          for (let x = 0; x < TILE; x++) {
            const u = x / TILE, v = y / TILE;
            let l = (a * (1 - u) + b * u) * (1 - v) + (d * (1 - u) + e * u) * v;
            l = Math.round(l * 12 + BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.5) / 12; // in steps, dithered
            p.set(ox + x, oy + y, shade(brick(ox + x, oy + y), l));
          }
        // exposed edges
        if (!solid(tx, ty - 1) && snowy) {
          // a thick, lumpy snow cap that spills a little over the edge
          for (let x = 0; x < TILE; x++) {
            const gx = ox + x;
            const deep = 3 + Math.round(2 * Math.sin(gx * 0.35 + ty) + hash2(gx >> 2, ty, 21) * 2);
            for (let y = 0; y < deep; y++) p.set(gx, oy + y, y === 0 ? pal.top2 : y === deep - 1 ? pal.top : mix(pal.top2, pal.top, y / deep));
            if (hash2(gx, oy, 22) < 0.35) p.set(gx, oy - 1, pal.top2);
          }
        } else if (!solid(tx, ty - 1)) {
          for (let x = 0; x < TILE; x++) {
            p.set(ox + x, oy, pal.hl);
            p.set(ox + x, oy + 1, mix(pal.base, pal.hl, 0.5));
            const gx = ox + x, h = hash2(gx, oy, 9);
            if (!trimmed) {
              // turf: a ragged mat hanging over the edge, with blades standing up out of it
              const deep = 2 + Math.round(1.2 + Math.sin(gx * 0.45 + ty * 2) + hash2(gx >> 1, ty, 10) * 1.6);
              for (let y = 0; y < deep; y++) p.set(gx, oy + y, y === 0 ? pal.top2 : y === deep - 1 ? shade(pal.top, 0.6) : h > 0.6 ? mix(pal.top, pal.top2, 0.4) : pal.top);
              if (h > 0.62) p.set(gx, oy - 1, pal.top2);
              if (h > 0.86) p.set(gx, oy - 2, mix(pal.top2, pal.hl, 0.3));
              if (h > 0.96) p.set(gx + 1, oy - 3, pal.top2);
            } else {
              // a runner: a bright hem, a woven border, a fringe
              p.set(gx, oy, pal.top2);
              p.set(gx, oy + 1, mix(pal.top, pal.top2, 0.25));
              p.set(gx, oy + 2, gx % 8 < 2 ? pal.top2 : pal.top);
              p.set(gx, oy + 3, shade(pal.top, 0.62));
              if (gx % 2) p.set(gx, oy + 4, shade(pal.top, 0.5));
            }
          }
        }
        if (!solid(tx, ty + 1)) {
          for (let x = 0; x < TILE; x++) {
            p.set(ox + x, oy + TILE - 1, shade(pal.mortar, 0.6));
            p.set(ox + x, oy + TILE - 2, shade(pal.base, 0.6));
          }
          if (snowy) {
            // icicles hanging from overhangs
            for (let k = 0; k < 3; k++) {
              if (hash2(tx * 3 + k, ty, 23) < 0.45) continue;
              const ix = ox + 2 + k * 5 + Math.floor(hash2(tx, k, 24) * 3), len = 3 + Math.floor(hash2(tx, ty + k, 25) * 6);
              p.poly([[ix - 1.5, oy + TILE], [ix + 1.5, oy + TILE], [ix, oy + TILE + len]], pal.top);
              p.line(ix - 0.5, oy + TILE, ix - 0.5, oy + TILE + len * 0.6, pal.top2);
            }
          }
        }
        if (!solid(tx - 1, ty)) for (let y = 0; y < TILE; y++) p.set(ox, oy + y, mix(pal.base, pal.hl, 0.6));
        if (!solid(tx + 1, ty)) for (let y = 0; y < TILE; y++) p.set(ox + TILE - 1, oy + y, shade(pal.base, 0.55));
        if (c === 'B') {
          // cracked stones: hint that they can be broken
          const crack = hex('#0c0a10');
          p.line(ox + 3, oy + 2, ox + 7, oy + 7, crack);
          p.line(ox + 7, oy + 7, ox + 5, oy + 12, crack);
          p.line(ox + 7, oy + 7, ox + 12, oy + 9, crack);
          p.line(ox + 12, oy + 9, ox + 13, oy + 14, crack);
        }
      } else if (c === 'H') {
        for (let y = 0; y < TILE; y++)
          for (let x = 0; x < TILE; x++) {
            const gx = ox + x;
            const plank = Math.floor(gx / 6);
            let col = shade(hex('#6a4a30'), 0.85 + hash2(plank, 1) * 0.3);
            if (gx % 6 === 0) col = hex('#2a1a10');
            if (y < 2) col = mix(col, hex('#a07a50'), 0.5);
            if (y > 9) col = shade(col, 0.6);
            if (y === 5 && gx % 6 === 3) col = hex('#8a8a9a'); // nails
            if (y > 11) col = y % 2 ? hex('#2a1a10') : [0, 0, 0, 0];
            p.set(gx, oy + y, col);
          }
        // iron band
        for (let x = 0; x < TILE; x++) p.set(ox + x, oy + 8, hex('#3a3440'));
      } else if (c === '=') {
        // a ledge: a beam lit along the top, with capped ends and an iron bracket under each end
        const lw = 6, end = (x: number) => tiles[ty][x] !== '=';
        for (let y = 0; y < lw; y++)
          for (let x = 0; x < TILE; x++) {
            const gx = ox + x;
            let col = y === 0 ? mix(pal.plat, hex('#ffffff'), 0.3) : y === 1 ? mix(pal.plat, hex('#ffffff'), 0.1) : y === lw - 1 ? pal.platD : pal.plat;
            if (y > 0 && y < lw - 1 && hash2(gx >> 2, oy + y, 4) < 0.3) col = shade(col, 0.84); // grain
            if (gx % (pal.rough ? 8 : 24) === 0 && y > 0) col = pal.platD; // joints
            p.set(gx, oy + y, col);
          }
        for (const [side, x0, dir] of [[tx - 1, ox, 1], [tx + 1, ox + TILE - 1, -1]] as [number, number, number][]) {
          if (!end(side)) continue;
          p.rect(dir > 0 ? x0 : x0 - 2, oy, 3, lw + 1, pal.platD);
          p.rect(dir > 0 ? x0 : x0 - 2, oy, 3, 1, pal.hl);
          p.set(x0 + dir, oy + 3, pal.hl);
          p.line(x0 + dir * 3, oy + lw + 5, x0 + dir * 9, oy + lw, pal.platD, 2);
          p.rect(x0 + dir * 3 - (dir > 0 ? 1 : 0), oy + lw, 2, 7, pal.platD);
        }
      } else if (c === 'G') {
        // iron portcullis: see-through bars, a beam on top, spiked feet at the bottom
        const iron = hex('#4a4a5a'), ironHl = hex('#8a8ea0'), ironD = hex('#22222c');
        const isTop = tiles[ty - 1]?.[tx] !== 'G', isBottom = tiles[ty + 1]?.[tx] !== 'G';
        for (let k = 0; k < 4; k++) {
          const bx = ox + 1 + k * 4;
          p.rect(bx, oy, 2, isBottom ? 12 : TILE, iron);
          p.rect(bx, oy, 1, isBottom ? 12 : TILE, ironHl);
          if (isBottom) p.poly([[bx - 0.5, oy + 12], [bx + 1, oy + 15], [bx + 2.5, oy + 12]], ironHl);
        }
        for (const y of [3, 11]) {
          p.rect(ox, oy + y, TILE, 2, iron);
          p.rect(ox, oy + y, TILE, 1, ironHl);
          p.rect(ox, oy + y + 2, TILE, 1, ironD);
        }
        if (isTop) {
          p.rect(ox, oy, TILE, 3, ironD);
          p.rect(ox, oy, TILE, 1, iron);
        }
      } else if (c === '^' && snowy) {
        // jagged ice shards
        for (let k = 0; k < 4; k++) {
          const sx = ox + k * 4, h = 9 + Math.floor(hash2(tx * 4 + k, ty, 26) * 4);
          p.poly([[sx, oy + 16], [sx + 2, oy + 16 - h], [sx + 4, oy + 16]], hex('#6aa0d0'));
          p.line(sx + 1.5, oy + 17 - h, sx + 1.5, oy + 15, hex('#d8f0ff'));
          p.set(sx + 2, oy + 16 - h, hex('#ffffff'));
        }
        p.rect(ox, oy + 13, 16, 3, hex('#2a3a50'));
      } else if (c === '^') {
        for (let k = 0; k < 4; k++) {
          const sx = ox + k * 4;
          p.poly([[sx, oy + 16], [sx + 2, oy + 4], [sx + 4, oy + 16]], hex('#9a9ab0'));
          p.line(sx + 2, oy + 4, sx + 2, oy + 15, hex('#d8d8e8'));
          p.set(sx + 2, oy + 4, hex('#ffffff'));
        }
        p.rect(ox, oy + 13, 16, 3, hex('#3a2a2a'));
        if (hash2(tx, ty) < 0.3) p.set(ox + 6, oy + 9, hex('#a01020'));
      } else if (c === 'N') {
        // packed avalanche snow with a few buried stones
        for (let y = 0; y < TILE; y++)
          for (let x = 0; x < TILE; x++) {
            const gx = ox + x, gy = oy + y;
            const v = Math.sin(gx * 0.5 + gy * 0.3) + hash2(gx >> 1, gy >> 1, 27) * 1.2;
            let col = v > 1.2 ? hex('#a8b8d8') : v > 0.4 ? hex('#d4def0') : hex('#eef4ff');
            if (hash2(gx >> 2, gy >> 2, 28) > 0.93) col = hex('#5a6070');
            p.set(gx, gy, col);
          }
      }
    }
  return p;
}
