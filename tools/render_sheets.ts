// Draws sprite sheets to PNG files, to look at art without starting the game.
//   npm run sheets -- <out.png> <scale> <module>:<builder>[:anim,anim*,...] ...
// e.g. npm run sheets -- /tmp/hero.png 4 art_hunter:buildVesnaSheet:idle,walk,atk_stand_0_*
// Each animation is one row (long ones wrap). No animations = all of them. `idle.0.3` picks
// frames 0 and 3 of idle; then every cell is trimmed to what the chosen frames fill.
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import type { PixelCanvas, SheetBuilder } from '../src/gfx/pixel';
import * as hunter from '../src/gfx/art_hunter';
import * as folk from '../src/gfx/art_folk';
import * as beasts from '../src/gfx/art_beasts';
import * as beasts2 from '../src/gfx/art_beasts2';
import * as depths from '../src/gfx/art_depths';
import * as bosses2 from '../src/gfx/art_bosses2';
import * as archivist from '../src/gfx/art_archivist';
import * as colossus from '../src/gfx/art_colossus';
import * as items from '../src/gfx/art_items';
import * as portraits from '../src/gfx/art_portraits';
import * as wyrm from '../src/gfx/art_wyrm';
import * as hound from '../src/gfx/art_hound';
import * as bellmother from '../src/gfx/art_bellmother';
import * as rimehide from '../src/gfx/art_rimehide';
import * as ironknight from '../src/gfx/art_ironknight';
import * as stonebride from '../src/gfx/art_stonebride';
import * as lockwyrm from '../src/gfx/art_lockwyrm';
import { MINI_ART } from '../src/gfx/minis';
import { TRIAL_ART } from '../src/gfx/art_trials';

const from = (o: Record<string, any>, key: string) => Object.fromEntries(Object.entries(o).map(([id, a]) => [id, a[key]]));
const MODULES: Record<string, Record<string, any>> = {
  art_hunter: hunter, art_folk: folk, art_beasts: beasts, art_beasts2: beasts2, art_depths: depths, art_bosses2: bosses2, art_colossus: colossus, art_archivist: archivist,
  art_items: items, art_portraits: portraits, art_wyrm: wyrm, art_hound: hound, art_bellmother: bellmother, art_rimehide: rimehide,
  art_ironknight: ironknight, art_stonebride: stonebride, art_lockwyrm: lockwyrm,
  mini: from(MINI_ART, 'sheet'), trial: from(TRIAL_ART, 'sheet'),
};

/** The smallest PNG writer that works: 8-bit RGB, no filters. */
function png(w: number, h: number, rgb: Uint8Array): Buffer {
  const table = Array.from({ length: 256 }, (_, n) => {
    for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
    return n >>> 0;
  });
  const crc = (b: Buffer) => {
    let c = 0xffffffff;
    for (const x of b) c = table[(c ^ x) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type: string, body: Buffer) => {
    const t = Buffer.concat([Buffer.from(type), body]), len = Buffer.alloc(4), sum = Buffer.alloc(4);
    len.writeUInt32BE(body.length);
    sum.writeUInt32BE(crc(t));
    return Buffer.concat([len, t, sum]);
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(h, 4);
  head.set([8, 2, 0, 0, 0], 8);
  const raw = Buffer.alloc(h * (w * 3 + 1));
  for (let y = 0; y < h; y++) raw.set(rgb.subarray(y * w * 3, (y + 1) * w * 3), y * (w * 3 + 1) + 1);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

const [out, scaleArg, ...specs] = process.argv.slice(2);
if (!specs.length) {
  for (const [m, o] of Object.entries(MODULES)) console.log(m, Object.keys(o).filter((k) => typeof o[k] === 'function').join(' '));
  process.exit(0);
}
const scale = Number(scaleArg), MAXW = Math.floor(1500 / scale);
interface Box { x: number; y: number; w: number; h: number }
/** The part of the cell these frames use, plus a small margin (`on` = false: the whole cell). */
function trim(frames: PixelCanvas[], on: boolean): Box {
  const { w, h } = frames[0];
  if (!on) return { x: 0, y: 0, w, h };
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (const f of frames) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (f.alpha(x, y)) {
    x0 = Math.min(x0, x), y0 = Math.min(y0, y), x1 = Math.max(x1, x), y1 = Math.max(y1, y);
  }
  return { x: x0 - 2, y: y0 - 2, w: x1 - x0 + 5, h: y1 - y0 + 5 };
}
const rows: (Box & { frames: PixelCanvas[] })[] = [];
for (const spec of specs) {
  const [mod, fn, list] = spec.split(':');
  const t0 = performance.now();
  const b: SheetBuilder = MODULES[mod][fn]();
  const names = Object.keys(b.anims);
  console.log(`${fn}: cell ${b.cw}x${b.ch} anchor ${b.ax},${b.ay}, ${b.frames.length} frames, ${(performance.now() - t0).toFixed(0)}ms`);
  if (!list) console.log('  ' + names.map((n) => `${n}(${b.anims[n].length})`).join(' '));
  const find = (p: string) => names.filter((n) => (p.endsWith('*') ? n.startsWith(p.slice(0, -1)) : n === p));
  const pick = (n: string, ks: string[]) => (ks.length ? ks.map((k) => b.anims[n][Number(k)]) : b.anims[n]).map((i) => b.frames[i]);
  const want = !list ? names.map((n) => pick(n, [])) : list.split(',').flatMap((p) => { const [n, ...ks] = p.split('.'); return find(n).map((m) => pick(m, ks)); });
  const box = trim(want.flat(), !!list);
  // short animations share a row
  let row: PixelCanvas[] = [];
  const per = Math.max(1, Math.floor(MAXW / box.w));
  const flush = () => row.length && rows.push({ frames: row, ...box }) && (row = []);
  for (const fr of want) {
    if (row.length + fr.length > per) flush();
    for (const f of fr) {
      if (row.length >= per) flush();
      row.push(f);
    }
  }
  flush();
}
const W = Math.max(...rows.map((r) => r.frames.length * r.w)) * scale, H = rows.reduce((s, r) => s + r.h, 0) * scale;
const rgb = new Uint8Array(W * H * 3);
let top = 0;
for (const r of rows) {
  for (let y = 0; y < r.h * scale; y++)
    for (let x = 0; x < W; x++) {
      const px = Math.floor(x / scale), py = Math.floor(y / scale), k = Math.floor(px / r.w);
      const base = [58, 60, 74].map((v) => (k % 2 ? v + 8 : v));
      const c = k < r.frames.length ? r.frames[k].get(r.x + (px % r.w), r.y + py) : [0, 0, 0, 0], a = c[3] / 255;
      const o = ((top + y) * W + x) * 3;
      for (let j = 0; j < 3; j++) rgb[o + j] = base[j] * (1 - a) + c[j] * a;
    }
  top += r.h * scale;
}
writeFileSync(out, png(W, H, rgb));
console.log(`${out} ${W}x${H}`);
