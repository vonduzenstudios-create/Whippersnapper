// The faces of the walls. Each kind of masonry is worked out once as a repeating 256 x 128
// sheet (which stone a pixel belongs to, and how the light falls on it) and then colored with
// a theme's palette, so painting a room is only a lookup per pixel (see tiles.ts).
import { RGBA, mix, shade, hex } from './pixel';
import { hash2 } from '../core/util';

/**
 * - ashlar  cut blocks in uneven courses, some tall, some split in two
 * - rubble  rounded fieldstones fitted together (with the odd skull)
 * - panel   carved wainscot: framed squares with a gilt lozenge
 * - plate   riveted metal sheets with seams and streaks
 */
export type Masonry = 'ashlar' | 'rubble' | 'panel' | 'plate';
export interface FacePal {
  base: RGBA;
  mortar: RGBA;
  hl: RGBA;
  top: RGBA;
  top2: RGBA;
  rough: boolean;
  face?: Masonry;
  /** Something growing or glowing in the joints: moss, ember, gilt. */
  joint?: 'moss' | 'ember' | 'gilt';
}

export const FACE_W = 256, FACE_H = 128;
const wrap = (v: number, n: number) => ((v % n) + n) % n;

/** Slow blotches of light and dark over the sheet (0..1), so big walls don't look flat. */
function stain(x: number, y: number, seed: number) {
  const cell = 32, gw = FACE_W / cell, gh = FACE_H / cell;
  const cx = Math.floor(x / cell), cy = Math.floor(y / cell);
  const s = (t: number) => t * t * (3 - 2 * t);
  const fx = s((x % cell) / cell), fy = s((y % cell) / cell);
  const h = (i: number, j: number) => hash2(wrap(i, gw), wrap(j, gh), seed);
  return (h(cx, cy) * (1 - fx) + h(cx + 1, cy) * fx) * (1 - fy) + (h(cx, cy + 1) * (1 - fx) + h(cx + 1, cy + 1) * fx) * fy;
}

/** One block with a lit top-left edge, a shadowed bottom-right one, worn corners and the odd crack. */
function block(pal: FacePal, id: number, lx: number, ly: number, w: number, h: number, x: number, y: number): RGBA {
  if (lx === 0 || ly === 0) return pal.mortar;
  const corner = (lx === 1 || lx === w - 1) && (ly === 1 || ly === h - 1);
  if (corner && hash2(id, lx + ly * 7, 41) < 0.7) return pal.mortar;
  const tone = hash2(id, 3, 42);
  let c = shade(pal.base, 0.84 + tone * 0.3);
  if (tone > 0.8) c = mix(c, pal.hl, 0.14); // a paler stone here and there
  c = shade(c, 1.06 - (ly / h) * 0.16);
  if (ly === 1) c = mix(c, pal.hl, 0.55);
  else if (lx === 1) c = mix(c, pal.hl, 0.35);
  else if (ly === h - 1) c = shade(c, 0.66);
  else if (lx === w - 1) c = shade(c, 0.76);
  else {
    const n = hash2(x, y, 43);
    if (n < 0.07) c = shade(c, 0.8); // pits
    else if (n > 0.95) c = mix(c, pal.hl, 0.35); // grain
    if (hash2(id, 5, 44) < 0.13 && w > 12) {
      // a crack wandering down from the top edge
      const at = 4 + hash2(id, 6, 44) * (w - 8) + Math.sin(ly * 0.9 + id) * 1.6;
      if (Math.abs(lx - at) < 0.6 && ly < h * (0.5 + hash2(id, 7, 44) * 0.5)) c = shade(pal.mortar, 1.1);
      else if (Math.abs(lx - at - 1) < 0.6 && ly < h * 0.7) c = mix(c, pal.hl, 0.2);
    }
  }
  return c;
}

/** The blocks of a course: where each one starts, filling the sheet's width exactly. */
const courses = new Map<number, number[]>();
function course(row: number, min: number, max: number) {
  let c = courses.get(row * 100 + min);
  if (!c) {
    c = [Math.floor(hash2(row, min, 45) * min)];
    for (let i = 0; ; i++) {
      const next = c[c.length - 1] + min + Math.floor(hash2(row, i, 46) * (max - min + 1));
      if (next > c[0] + FACE_W - min) break;
      c.push(next);
    }
    courses.set(row * 100 + min, c);
  }
  return c;
}
function inCourse(row: number, min: number, max: number, x: number): [number, number, number] {
  const c = course(row, min, max);
  const px = x < c[0] ? x + FACE_W : x;
  let i = c.length - 1;
  while (c[i] > px) i--;
  return [i, px - c[i], (i + 1 < c.length ? c[i + 1] : c[0] + FACE_W) - c[i]];
}

function ashlar(pal: FacePal, x: number, y: number): RGBA {
  const band = Math.floor(y / 16), ly = y % 16;
  if (hash2(band, 1, 47) < 0.45) {
    const [i, lx, w] = inCourse(band, 18, 30, x);
    return block(pal, band * 61 + i, lx, ly, w, 16, x, y);
  }
  const half = ly < 8 ? 0 : 1, row = 40 + band * 2 + half;
  const [i, lx, w] = inCourse(row, 11, 20, x);
  return block(pal, row * 61 + i, lx, ly % 8, w, 8, x, y);
}

function rubble(pal: FacePal, x: number, y: number): RGBA {
  // the nearest two stone centers on a jittered grid; close to both = the joint between them
  const cw = 12.8, ch = FACE_H / 14, gw = 20, gh = 14;
  const gx = Math.floor(x / cw), gy = Math.floor(y / ch);
  let d1 = 99, d2 = 99, id = 0, cx = 0, cy = 0;
  for (let j = -1; j <= 1; j++)
    for (let i = -1; i <= 1; i++) {
      const a = wrap(gx + i, gw), b = wrap(gy + j, gh);
      const sx = (gx + i + 0.2 + hash2(a, b, 48) * 0.6 + (b % 2) * 0.4 - 0.2) * cw, sy = (gy + j + 0.25 + hash2(a, b, 49) * 0.5) * ch;
      const d = Math.hypot((x - sx) * 0.8, y - sy);
      if (d < d1) [d2, d1, id, cx, cy] = [d1, d, a * 31 + b, sx, sy];
      else if (d < d2) d2 = d;
    }
  const joint = d2 - d1;
  if (joint < 1.1) return joint < 0.5 ? pal.mortar : shade(pal.mortar, 1.35);
  const dx = x - cx, dy = y - cy;
  if (hash2(id, 1, 50) < 0.035) {
    // a skull walled in with the rest
    const s = dx * dx + (dy + 0.5) * (dy + 0.5);
    if (s < 13 && !(dy > 1.5 && Math.abs(dx) > 2)) {
      if (Math.abs(Math.abs(dx) - 1.5) < 0.8 && Math.abs(dy) < 1) return hex('#1a1210');
      return dy < -1.5 ? hex('#e0d6b8') : dx > 2 ? hex('#948868') : hex('#c4b896');
    }
  }
  const lit = -(dx * 0.055 + dy * 0.1); // light from the top left over a rounded face
  let c = shade(pal.base, 0.86 + hash2(id, 2, 50) * 0.28 + lit);
  if (joint < 2.1) c = lit > 0.1 ? mix(c, pal.hl, 0.4) : shade(c, 0.72);
  const n = hash2(x, y, 51);
  if (n < 0.07) c = shade(c, 0.82);
  else if (n > 0.95) c = mix(c, pal.hl, 0.35);
  return c;
}

function panel(pal: FacePal, x: number, y: number): RGBA {
  const lx = x % 32, ly = y % 32, id = Math.floor(x / 32) + Math.floor(y / 32) * 8;
  const e = Math.min(lx, ly, 31 - lx, 31 - ly); // how far in from the frame's edge
  const lit = lx + ly < 31; // the top and left sides of every molding catch the light
  if (e === 0) return pal.mortar;
  let c = shade(pal.base, 0.9 + hash2(id, 1, 52) * 0.16);
  if (e <= 3) c = e === 1 ? (lit ? mix(c, pal.hl, 0.6) : shade(c, 0.7)) : e === 3 ? (lit ? shade(c, 0.6) : mix(c, pal.hl, 0.4)) : shade(c, 1.12);
  else {
    c = shade(c, 0.8);
    const d = Math.abs(lx - 15.5) + Math.abs(ly - 15.5);
    const gold = pal.top2;
    if (Math.abs(d - 9) < 0.8) c = lit ? gold : shade(gold, 0.55);
    else if (d < 3) c = lit ? mix(gold, hex('#ffffff'), 0.25) : shade(gold, 0.7);
    else if (d < 8) c = shade(c, 1.18);
    if (e === 5 && lx % 10 > 1 && ly % 10 > 1) c = shade(gold, 0.5); // a pinstripe
  }
  const grain = hash2(Math.floor(x / 5), y, 53);
  if (grain < 0.16) c = shade(c, 0.88);
  return c;
}

function plate(pal: FacePal, x: number, y: number): RGBA {
  const row = Math.floor(y / 16), off = (row % 2) * 16;
  const px = wrap(x + off, FACE_W), lx = px % 32, ly = y % 16, id = Math.floor(px / 32) + row * 11;
  if (ly === 0 || lx === 0) return pal.mortar;
  let c = shade(pal.base, 0.88 + hash2(id, 1, 54) * 0.22);
  c = shade(c, 1.1 - ly * 0.016);
  if (ly === 1 || lx === 1) c = mix(c, pal.hl, 0.5);
  else if (ly === 15 || lx === 31) c = shade(c, 0.66);
  // a rivet near each corner, and runs of tarnish under them
  for (const rx of [4, 27])
    for (const ry of [4, 12]) {
      const d = Math.hypot(lx - rx, ly - ry);
      if (d < 1.6) return lx + ly <= rx + ry - 1 ? mix(pal.hl, hex('#ffffff'), 0.3) : lx + ly > rx + ry ? shade(pal.base, 0.6) : pal.hl;
      if (d < 2.4) c = shade(c, 0.7);
      else if (lx === rx && ly > ry && ly < ry + 5 && hash2(id, rx + ry, 55) < 0.6) c = shade(c, 0.78);
    }
  if (hash2(Math.floor(x / 9), y, 56) < 0.05) c = mix(c, pal.hl, 0.2); // scratches
  return c;
}

const sheets = new Map<string, Uint8Array>();
/** The colored sheet for a palette: FACE_W * FACE_H pixels, 3 bytes each. `name` keys the cache. */
export function faceSheet(name: string, pal: FacePal): Uint8Array {
  const old = sheets.get(name);
  if (old) return old;
  const draw = { ashlar, rubble, panel, plate }[pal.face ?? (pal.rough ? 'rubble' : 'ashlar')];
  const out = new Uint8Array(FACE_W * FACE_H * 3);
  for (let y = 0; y < FACE_H; y++)
    for (let x = 0; x < FACE_W; x++) {
      let c = draw(pal, x, y);
      const s = stain(x, y, 57), isJoint = c === pal.mortar;
      if (!isJoint) c = shade(c, 0.88 + s * 0.24);
      if (pal.joint === 'moss') {
        // creeping out of the joints where the wall is damp
        const n = s + hash2(x >> 1, y >> 1, 58) * 0.35;
        if (n > (isJoint ? 0.72 : 0.98)) c = mix(c, hash2(x, y, 59) < 0.4 ? pal.top2 : pal.top, 0.75);
      } else if (pal.joint === 'ember' && isJoint && s > 0.52) c = mix(hex('#8a2408'), hex('#ffb040'), (s - 0.52) * 2 * hash2(x >> 2, y >> 2, 60));
      else if (pal.joint === 'gilt' && isJoint && y % 16 === 0) c = shade(pal.top2, 0.6 + hash2(x >> 3, y, 61) * 0.3);
      const i = (y * FACE_W + x) * 3;
      out[i] = c[0];
      out[i + 1] = c[1];
      out[i + 2] = c[2];
    }
  sheets.set(name, out);
  return out;
}
