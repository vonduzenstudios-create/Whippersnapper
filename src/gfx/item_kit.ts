// The kit items and effects are drawn with (0.37.0): the materials they are made of, and the
// shapes that turn up again and again (a hoop of metal, a cut gem, a flame).
import { PixelCanvas, hex } from './pixel';
import { Ramp, V, ramp } from './form';
import { Light, Painter } from './painter';

export const INK = hex('#0e0812');

// materials, deep shadow to highlight
export const GOLD = ramp('#4a2412', '#8c5418', '#cc922c', '#f2cf5e', '#fff8cc');
export const STEEL = ramp('#1c2032', '#48506a', '#8490aa', '#c2ccde', '#ffffff');
export const IRON = ramp('#17141f', '#353242', '#5e5c70', '#9292a8', '#d6dae8');
export const LEATHER = ramp('#26120e', '#52291a', '#86532e', '#b87e4a', '#e6bc84');
export const COAT = ramp('#1a1420', '#3a2a36', '#64424a', '#94665c', '#cc9c80');
export const WOOD = ramp('#2a160e', '#5a341c', '#8c5a30', '#b8844c', '#e2ba82');
export const BLOOD = ramp('#3a0418', '#86102c', '#d01e3a', '#fa5a5c', '#ffd0c0');
export const ROYAL = ramp('#0c1648', '#1c3e9c', '#2e7ade', '#72c2ff', '#e4faff');
export const GLASS = ramp('#3c5470', '#7898b2', '#b0d0e2', '#e0f4fc', '#ffffff');
export const BONE = ramp('#40302c', '#806a54', '#baa886', '#e6dab8', '#fffcec');
export const LEAF = ramp('#12281a', '#285428', '#4c8a34', '#86c04c', '#d4f08c');
export const CORK = ramp('#3a2214', '#6e4826', '#a07640', '#caa468', '#ecd49c');
export const EMBER = ramp('#4a0c08', '#a82a08', '#f06a14', '#ffb43c', '#fff6c0');
export const RIME = ramp('#16305a', '#2e6aa4', '#6cb4e0', '#b8eaff', '#ffffff');
export const CHAR = ramp('#120c10', '#2a2024', '#463638', '#6a5452', '#9a8074');
export const RAVEN = ramp('#0c0a1c', '#1e1c3c', '#3a3868', '#6664a4', '#aeb0ec');
export const DUSK = ramp('#1c1628', '#3c344c', '#686078', '#9a92ac', '#d8d0e4');
export const VIOLET = ramp('#22104a', '#4e2c94', '#8a5cd8', '#c4a0ff', '#fcf0ff');
export const STONE = ramp('#1c1a26', '#3a384a', '#605e74', '#8c8aa0', '#c0c0d0');
export const PEARL = ramp('#7084a0', '#a4b4d0', '#d2dcec', '#f4f2fa', '#ffffff');
export const SHELL = ramp('#0a1c2a', '#1c4454', '#347484', '#68b0b4', '#c0f0e4');
export const PAPER = ramp('#5a4430', '#947650', '#ccb488', '#ecdeb4', '#fffaea');
export const MEAT = ramp('#3a1010', '#74281a', '#b45428', '#e48c48', '#ffd29a');
export const WAX = ramp('#6a5a50', '#a89478', '#dccaa0', '#f8eecc', '#ffffff');

export const IN_FLAME = ramp('#e0540c', '#ff8c1c', '#ffbe40', '#ffe88c', '#fffff0');

type Paint = (p: Painter) => void;

/** Paint one sprite. `glints` are single bright pixels put on by hand at the end. */
export function sprite(w: number, h: number, paint: Paint, glints: [number, number, string][] = [], ink: typeof INK | null = INK): PixelCanvas {
  const p = new Painter(w, h);
  paint(p);
  const c = p.resolve({ ink });
  for (const [x, y, col] of glints) c.set(x, y, hex(col));
  return c;
}

export const LX = 0.55, LY = -0.68, LZ = 0.5; // toward the light

/** Light on a dome: bright toward the upper right, darkest at the lower left. */
export const dome = (cx: number, cy: number, rx: number, ry: number, base = 0.45, gain = 0.55): Light => (x, y) => {
  const u = (x - cx) / rx, v = (y - cy) / ry, z = Math.sqrt(Math.max(0, 1 - u * u - v * v));
  return base + gain * (u * LX + v * LY + z * LZ - 0.15);
};
/** A bar's light: a gleam along one side. `k` = how far across (-1..1) the gleam sits. */
export const bar = (k = 0.3, hi = 0.92, lo = 0.3) => (_t: number, u: number) => hi - (hi - lo) * Math.min(1, Math.abs(u - k) / 1.1);
/** A ring of metal, seen from the front. */
export function hoop(p: Painter, cx: number, cy: number, rx: number, ry: number, w: number, r: Ramp, lift = 0) {
  const pts = Array.from({ length: 21 }, (_, i): V => [cx + Math.cos((i / 20) * Math.PI * 2) * rx, cy + Math.sin((i / 20) * Math.PI * 2) * ry]);
  p.strand(pts, w, r, (_t, _u, x, y) => {
    const d = Math.hypot((x - cx) / rx, (y - cy) / ry) || 1, nx = (x - cx) / rx / d, ny = (y - cy) / ry / d;
    const off = ((d - 1) * Math.min(rx, ry)) / (w / 2);
    return 0.5 + lift + 0.42 * (nx * off * LX + ny * off * LY) + 0.24 * (nx * LX + ny * LY) + 0.14 * (1 - off * off);
  });
}
/** A cut stone: a table facet and bright and dark sides. */
export function gem(p: Painter, cx: number, cy: number, rx: number, ry: number, r: Ramp) {
  const pt = (a: number, k = 1): V => [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, b = ((i + 1) / 8) * Math.PI * 2, m = (a + b) / 2;
    p.poly([pt(a), pt(b), [cx, cy]], r, 0.42 + 0.34 * (Math.cos(m) * LX + Math.sin(m) * LY));
  }
  p.poly(Array.from({ length: 6 }, (_, i) => pt((i / 6) * Math.PI * 2, 0.5)), r, (x, y) => 0.72 + (x - cx - (y - cy)) * 0.07);
}
/** A flame with its foot at (x, y), `h` tall. `t` 0..1 runs through one flicker. */
export function flame(p: Painter, x: number, y: number, w: number, h: number, t: number, outer: Ramp, inner: Ramp) {
  const a = t * Math.PI * 2, tall = h * (1 + 0.09 * Math.sin(a * 2)), lean = Math.sin(a) * w * 0.22, S = Math.sin(a + 1.2) * w * 0.1;
  const tongue = (k: number, q: number): V[] => [[x, y], [x - w * 0.5 * k, y - tall * 0.16 * q], [x - w * 0.4 * k + S, y - tall * 0.46 * q], [x + lean, y - tall * q], [x + lean, y - tall * q], [x + w * 0.36 * k + S, y - tall * 0.5 * q], [x + w * 0.5 * k, y - tall * 0.18 * q]];
  p.fill(tongue(1, 1), outer, (_x, Y) => 0.72 - ((y - Y) / tall) * 0.42);
  p.fill(tongue(0.62, 0.66), inner, (_x, Y) => 1.05 - ((y - Y) / tall) * 1.25);
}
