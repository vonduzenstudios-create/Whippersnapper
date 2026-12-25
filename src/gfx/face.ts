// The painted human face for the big dialogue portraits: one three-quarter face, looking to
// the right, that a character's `Features` fit out (skin, eyes, how soft or hard the jaw is)
// and a `Mood` bends into an expression. Everything is in portrait pixels (a 96x96 picture).
//
// The layout every face shares: the eyes sit on y = 41, the nose ends on y = 50, the mouth is
// on y = 55.5 and the chin on y = 63. Hair and hats are drawn round that by each character.
import { Ramp, V, ramp } from './form';
import { Painter, noise, smoothstep } from './painter';

export const EYE_Y = 41;

export interface Features {
  skin: Ramp;
  iris: Ramp;
  /** The whites (a dead or ghostly eye has its own). */
  white?: Ramp;
  lip: Ramp;
  /** Eyebrows. */
  brow: Ramp;
  /** 0 = a fine, narrow jaw and long lashes; 1 = a square jaw, heavy brows. */
  hard: number;
  /** Slit pupils. */
  slit?: boolean;
  /** Eyes that shine by themselves. */
  glow?: boolean;
  /** Pointed canines, seen when the mouth opens. */
  fangs?: boolean;
  /** Lids painted dark (eyeshadow). */
  shadow?: number;
  /** Hollow cheeks. */
  gaunt?: number;
  /** Colour in the cheeks. */
  blush?: Ramp;
}

export interface Mood {
  /** How far the upper lids are up: 0 shut, 1 at rest, 1.3 wide. */
  open: number;
  /** The lower lids pushed up (a smile, a glare). */
  lower: number;
  /** The brows: their inner end, outer end and the whole of them (+ = down). */
  inner: number;
  outer: number;
  lift: number;
  mouth: 'rest' | 'smile' | 'grin' | 'shout' | 'gasp' | 'frown' | 'talk';
  /** Where the eyes look. */
  look: V;
}
export const MOODS: Record<string, Mood> = {
  neutral: { open: 0.9, lower: 0, inner: 0, outer: 0, lift: 0, mouth: 'rest', look: [0.5, 0] },
  smile: { open: 0.8, lower: 0.45, inner: -0.6, outer: 0.2, lift: -0.8, mouth: 'smile', look: [0.3, 0.1] },
  angry: { open: 0.86, lower: 0.35, inner: 2.6, outer: -1.2, lift: 0.7, mouth: 'shout', look: [0.6, 0] },
  surprised: { open: 1.2, lower: -0.15, inner: -1, outer: -0.4, lift: -2.6, mouth: 'gasp', look: [0.4, 0] },
  sad: { open: 0.68, lower: 0.1, inner: -2.4, outer: 1.2, lift: -0.2, mouth: 'frown', look: [0.1, 0.9] },
};

const WHITE = ramp('#5e5068', '#a89cb0', '#e6dfe6', '#ffffff');
export const LASH = ramp('#12080f', '#24121c');
const PUPIL = ramp('#0a0510', '#1a0c18');
const GLINT = ramp('#ffffff', '#ffffff');
const THROAT = ramp('#1c0410', '#4a0c1c', '#8a2430', '#c4545a');
const TEETH = ramp('#8a7c84', '#d8d0cc', '#fffaf2');

/** The outline of the bare head, without the skull above the hairline. */
export const headShape = (hard: number): V[] => [
  [36, 30], [38, 19], [50, 13], [62, 18], [66.6, 30], [66.8, 36.5], [65.4, 41], [66.4, 45.5], [65.2, 50.5],
  [62.8 + hard * 0.8, 56 + hard * 0.6], [59.2 + hard * 1.6, 61.4 + hard * 0.6], [55.8 + hard, 63.8 + hard * 0.7], [52.4 - hard * 0.4, 63.4 + hard * 0.9],
  [46.6 - hard * 2.6, 59.6 + hard * 1.6], [40.6 - hard * 1.4, 54 + hard * 1.8], [37.2, 47],
];

/** The neck, from under the jaw to the collar. Draw it before the head. */
export function neck(p: Painter, F: Features, wide = 1) {
  const L = 44.5 - wide * 2.5, R = 57 + wide * 1.5;
  p.fill([[L, 50], [L, 50], [L + 0.6, 66], [L - 4, 78], [L - 4, 78], [R + 8, 78], [R + 8, 78], [R - 0.4, 67], [R, 56], [R, 56]], F.skin, (x, y) => 0.5 + (x - 50) * 0.012 - smoothstep(72, 58, y) * 0.24);
  // the long muscle down to the collarbone, and the hollow beside it
  p.crease([[L + 2.6, 57], [L + 6, 68], [L + 10.6, 77]], 2, 0.12, [F.skin]);
  p.crease([[L + 5.4, 58], [L + 9, 69], [L + 12.6, 77]], 1.6, -0.14, [F.skin]);
}

/** Bare skin: the head's shape with its modelling, but no features yet. */
export function head(p: Painter, F: Features) {
  const S = [F.skin], h = F.hard;
  p.fill(headShape(h), F.skin, (x, y) => 0.73 + (x - 54) * 0.007 - smoothstep(48, 34, x) * 0.2 - smoothstep(55, 67, y - (x - 54) * 0.12) * 0.22);
  // the planes of the cheek: lit cheekbone, the hollow under it, the turn of the jaw
  p.shade(45, 48, 7, 5, 0.1, S, 0.4);
  p.shade(62.6, 47.4, 4, 5, 0.08, S);
  p.shade(43, 55, 7, 5, -0.1 - (F.gaunt || 0) * 0.22, S, 0.8);
  p.shade(63.5, 54, 3, 5, -0.05 - (F.gaunt || 0) * 0.18, S, -0.3);
  p.shade(38.4, 50, 5, 13, -0.12, S, -0.25);
  p.shade(55.6, 61, 4, 2.6, 0.1, S); // the chin
  p.shade(56, 26, 11, 8, 0.05, S); // the forehead
}

/** One eye. (cx, cy) is its middle, `w` its half width; `inn` is +1 if the nose is to its right. */
function eye(p: Painter, F: Features, M: Mood, cx: number, cy: number, w: number, inn: number) {
  const h = 3.1 - F.hard * 0.45, open = M.open, white = F.white || WHITE;
  const slant = F.hard ? 0.2 : 0.75; // the outer corner sits higher
  const In: V = [cx + inn * w, cy + 0.9], Out: V = [cx - inn * w, cy - slant + 0.3];
  const tilt = M.inner * 0.22; // a glare pulls the lid down at the nose, sorrow lifts it
  const topY = cy + 1.2 - (h + 1.2) * open, lowY = cy + h * 0.72 - M.lower * 1.5;
  const lidIn: V = [cx + inn * w * 0.48, topY + 0.7 + tilt], lidMid: V = [cx - inn * w * 0.08, topY + tilt * 0.3], lidOut: V = [cx - inn * w * 0.64, topY + 0.8 - tilt * 0.4];
  const S = [F.skin];
  // the socket, and the lid above the eye
  p.shade(cx + inn * w * 0.5, cy - 3.6, w * 0.95, 3.2, -0.16, S);
  p.shade(cx, cy - 3.2, w * 1.3, 2.8, -0.08 - (F.shadow || 0) * 0.35, S);
  p.shade(cx - inn * 0.6, cy + 4.6, w * 1.05, 2, -0.07 - (F.shadow || 0) * 0.12, S);
  if (open < 0.2) {
    // shut: the lashes lie along the lower lid
    const y = cy + 1.5;
    p.shade(cx, cy - 0.2, w, 2.2, 0.08, S);
    p.strand([[In[0], In[1] - 0.2], [cx + inn * w * 0.3, y + 0.5], [cx - inn * w * 0.4, y + 0.3], [Out[0] - inn * 0.5, Out[1] + 0.5]], (t) => 0.7 + Math.sin(t * Math.PI) * 0.8, LASH, 0.4);
    p.crease([[In[0], cy - 1.6], [cx, cy - 2.7], [Out[0], cy - 1.6]], 0.9, -0.16, S);
    return;
  }
  const low1: V = [cx - inn * w * 0.5, lowY - 0.1], low2: V = [cx + inn * w * 0.35, lowY + 0.1];
  p.fill([In, In, lidIn, lidMid, lidOut, Out, Out, low1, low2], white, (x, y) => 0.92 - smoothstep(topY + 2.4, topY, y) * 0.62 - Math.max(0, inn * (cx - x) - w * 0.45) * 0.09);
  p.dotAt(In[0] - inn * 0.7, In[1] - 0.1, 0.55, F.lip, 0.6); // the pink corner by the nose
  // the iris, cut off by the lids: dark at the top, lit from below
  const r = h * (inn > 0 ? 0.98 : 0.94), rx = r * (inn > 0 ? 0.9 : 0.78), ix = cx + M.look[0] * w * 0.22, iy = cy + 0.05 + M.look[1] * 0.8 - (open > 1.1 ? 0.2 : 0);
  p.within([white], () => {
    p.ellipse(ix, iy, rx, r, F.iris, (x, y) => {
      const d = Math.hypot((x - ix) / rx, (y - iy) / r);
      return (F.glow ? 0.62 : 0.2) + smoothstep(-0.7, 1, (y - iy) / r) * 0.72 - (d > 0.8 ? 0.36 : 0);
    });
  });
  p.within([F.iris], () => {
    if (F.slit) p.ellipse(ix, iy, rx * 0.24, r * 0.9, PUPIL, 0.3);
    else p.ellipse(ix, iy - 0.1, rx * 0.4, r * 0.42, PUPIL, 0.3);
  });
  p.within([F.iris, PUPIL, white], () => {
    p.ellipse(ix + rx * 0.42, iy - r * 0.42, 0.78, 0.78, GLINT, 1);
    p.ellipse(ix - rx * 0.4, iy + r * 0.5, 0.42, 0.36, GLINT, 1);
  });
  // the lower lid catches the light, with a fine line under the lashes
  p.strand([[In[0] - inn * 0.6, In[1] + 0.3], [low2[0], low2[1] + 0.25], [low1[0], low1[1] + 0.25], [Out[0], Out[1] + 0.4]], 0.42, F.skin, 0.16);
  // the upper lid's line: thickest over the pupil, swept past the outer corner
  const flick = F.hard ? 0.5 : 1.7;
  p.strand([[In[0] + inn * 0.3, In[1] + 0.3], lidIn, lidMid, lidOut, [Out[0] - inn * 0.4, Out[1] - 0.1], [Out[0] - inn * (0.6 + flick), Out[1] - 0.9 * flick]], (t) => 0.45 + Math.sin(Math.min(1, t * 1.12) * Math.PI) * (F.hard ? 0.95 : 1.25), LASH, 0.3);
  // the fold above it
  p.crease([[In[0] - inn * 0.4, topY + 1.2 + tilt], [cx, topY - 1.6 + tilt * 0.3], [Out[0], Out[1] - 2.3]], 0.75, -0.3, S);
}

function brow(p: Painter, F: Features, M: Mood, cx: number, w: number, inn: number) {
  const y = EYE_Y - 6.6 + F.hard * 0.7 + M.lift, thick = 1.15 + F.hard * 0.85;
  p.strand(
    [[cx + inn * w * 0.95, y + 0.9 + M.inner], [cx + inn * w * 0.2, y - 0.2 + M.inner * 0.5 + M.outer * 0.1], [cx - inn * w * 0.55, y - 1 + M.outer * 0.6], [cx - inn * w * 1.2, y + 0.9 + M.outer]],
    (t) => thick * (t < 0.15 ? 0.7 + t * 2 : 1.12 - t * 0.85), F.brow, (t, u) => 0.42 + t * 0.12 - u * 0.12,
  );
}

function nose(p: Painter, F: Features) {
  const S = [F.skin], h = F.hard;
  // the near side of the bridge falls into shade, the far side is a line of light
  p.crease([[53.8, 37], [55.6, 41.5], [56.4, 46.5]], 2.2 + h * 0.4, -0.15, S);
  p.crease([[56.6, 38], [58.4, 43], [59.6, 47.6]], 1.4, 0.16, S);
  p.shade(59.6, 48.5, 2, 1.7, 0.2, S); // its tip
  p.crease([[60.6, 40], [60.6, 44], [61.6, 48]], 1, -0.12, S);
  // under it: the wing, the nostrils, the shadow it throws
  p.strand([[55.2, 49.2], [55.6, 50.5], [57, 50.4]], 0.7, F.skin, 0.2);
  p.strand([[57, 50.6], [58.6, 51.2], [60.2, 50.6]], 0.85, F.skin, 0.1);
  p.shade(57.6, 52, 3, 1.4, -0.14, S);
}

function mouth(p: Painter, F: Features, m: Mood['mouth']) {
  const S = [F.skin], x = 57, y = 55.6, L = 51.8, R = 61.2, h = F.hard;
  const line = (pts: V[], w = 0.75) => p.strand(pts, (t) => w * (0.55 + Math.sin(t * Math.PI) * 0.6), F.lip, 0.02);
  const lips = (l: V, r: V, dip: number, up: number, low: number) => {
    const full = 1 - h * 0.45, tone = h * 0.12;
    p.fill([l, l, [x - 1.6, y + dip - up * full], [x + 0.5, y + dip - up * full + 0.35], [x + 1.8, y + dip - up * full], r, r, [x, y + dip + 0.2]], F.lip, 0.38 + tone);
    p.fill([l, l, [x, y + dip], r, r, [x + 2.4, y + dip + low * full], [x - 1.8, y + dip + low * full]], F.lip, (px, py) => 0.62 + tone - Math.abs(px - x - 0.8) * 0.05 + (py < y + dip + 1.2 ? 0.08 : 0));
  };
  switch (m) {
    case 'smile':
      lips([L - 0.4, y - 1], [R + 0.5, y - 1.2], 0.45, 1.1, 2);
      line([[L - 0.9, y - 1.4], [x - 2, y + 0.3], [x + 1.6, y + 0.3], [R + 0.8, y - 1.6]], 0.85);
      p.shade(L - 1.6, y - 1.4, 1.6, 1.8, -0.16, S); // dimples
      p.shade(R + 1.4, y - 1.6, 1.2, 1.6, -0.14, S);
      p.shade(46.5, 48.4, 5, 3, 0.07, S);
      break;
    case 'grin':
      p.fill([[L - 0.8, y - 1.6], [L - 0.8, y - 1.6], [x, y - 0.3], [R + 0.8, y - 1.8], [R + 0.8, y - 1.8], [x + 2.6, y + 2.1], [x - 2.4, y + 2.1]], THROAT, 0.3);
      p.fill([[L + 0.4, y - 1.2], [L + 0.4, y - 1.2], [x, y - 0.2], [R - 0.2, y - 1.4], [R - 0.2, y - 1.4], [x + 2.4, y + 1.2], [x - 2.2, y + 1.2]], TEETH, 0.85);
      line([[L - 1.2, y - 2], [x - 2, y - 0.5], [x + 1.6, y - 0.5], [R + 1.1, y - 2.2]], 0.95);
      p.strand([[x - 3, y + 2.4], [x, y + 3], [x + 3, y + 2.3]], 1, F.lip, 0.62);
      break;
    case 'shout': {
      const o: V[] = [[L + 0.2, y - 0.7], [L + 0.2, y - 0.7], [x - 1.4, y - 2], [x + 1.6, y - 2], [R + 0.1, y - 0.9], [R + 0.1, y - 0.9], [x + 3, y + 3.1], [x - 2.4, y + 3.3]];
      p.fill(o.map(([a, b]): V => [a + (a - x) * 0.16, b + (b - y - 0.6) * 0.32]), F.lip, 0.44 + h * 0.1);
      p.fill(o, THROAT, (px, py) => 0.12 + smoothstep(y + 0.6, y + 3.4, py) * 0.6);
      p.within([THROAT], () => {
        p.fill([[L, y - 3], [R + 1, y - 3], [R, y - 0.5], [x + 1, y - 0.35], [L + 1, y - 0.2]], TEETH, 0.8);
        if (F.fangs) for (const f of [L + 2, R - 1.7]) p.poly([[f - 0.8, y - 1], [f + 0.8, y - 1], [f, y + 1.9]], TEETH, 1);
        p.strand([[L + 1.6, y + 2.7], [x + 0.2, y + 3.3], [R - 1, y + 2.4]], 0.8, TEETH, 0.55);
      });
      p.crease([[52.4, 49.6], [50, 52], [49.6, 55.6]], 1.1, -0.07 - h * 0.09, S); // the fold a snarl cuts beside the nose
      p.shade(57, 61.2, 5, 1.8, -0.1, S);
      break;
    }
    case 'gasp':
      p.ellipse(x + 0.2, y + 1.2, 2.9, 3.1, F.lip, (_x, py) => (py > y + 1.6 ? 0.62 : 0.4) + h * 0.1);
      p.ellipse(x + 0.25, y + 1.2, 1.9, 2.2, THROAT, (_x, py) => 0.1 + smoothstep(y, y + 3.6, py) * 0.5);
      p.within([THROAT], () => p.ellipse(x + 0.4, y - 0.6, 1.8, 0.9, TEETH, 0.75));
      break;
    case 'talk':
      p.fill([[L + 0.6, y - 0.1], [L + 0.6, y - 0.1], [x - 1.2, y - 1.8], [x + 1.6, y - 1.8], [R - 0.2, y - 0.2], [R - 0.2, y - 0.2], [x + 2.2, y + 2.9], [x - 1.6, y + 3]], F.lip, (_x, py) => (py > y + 1 ? 0.62 : 0.4) + h * 0.1);
      p.fill([[L + 1.4, y], [L + 1.4, y], [x, y - 0.9], [R - 1, y - 0.1], [R - 1, y - 0.1], [x + 1.6, y + 1.7], [x - 1.4, y + 1.8]], THROAT, 0.25);
      p.within([THROAT], () => p.ellipse(x + 0.4, y - 0.5, 3, 0.9, TEETH, 0.8));
      break;
    case 'frown':
      lips([L + 0.4, y + 0.9], [R - 0.2, y + 0.8], -0.2, 1, 1.9);
      line([[L, y + 1.3], [x - 1.6, y - 0.2], [x + 1.6, y - 0.2], [R + 0.2, y + 1.2]]);
      p.shade(57, 59.6, 3, 1.3, -0.14, S);
      break;
    default:
      lips([L, y], [R, y - 0.1], 0.1, 1.2, 2.1);
      line([[L - 0.4, y - 0.1], [x - 1.6, y + 0.35], [x + 0.5, y + 0.1], [x + 2, y + 0.3], [R + 0.3, y - 0.2]]);
  }
  if (m !== 'shout' && m !== 'gasp') p.shade(57.2, 58.9, 3.2, 1.1, -0.13, S); // the dip under the lower lip
}

/** Everything that makes it someone: eyes, brows, nose, mouth. `blink` shuts the eyes, `talk` opens the mouth. */
export function features(p: Painter, F: Features, M: Mood, o: { blink?: boolean; talk?: boolean } = {}) {
  const m = o.blink ? { ...M, open: 0 } : M;
  if (F.blush) for (const [x, y, r] of [[45.4, 48.6, 4.6], [63.4, 48.4, 2.6]]) p.tint(x, y, r, r * 0.6, F.blush, M.mouth === 'smile' ? 0.75 : 0.45, [F.skin]);
  nose(p, F);
  eye(p, F, m, 48.2, EYE_Y, 4.7, 1);
  eye(p, F, m, 62.1, EYE_Y, 3.3, -1);
  brow(p, F, M, 48, 5.2, 1);
  brow(p, F, M, 62.4, 3.4, -1);
  if (M.inner > 1.4) for (const x of [55.4, 57.2]) p.crease([[x, 33.6], [x + 0.2, 36.4]], 0.8, -0.2, [F.skin]); // a knot between them
  mouth(p, F, o.talk ? (M.mouth === 'shout' || M.mouth === 'gasp' ? (M.mouth === 'shout' ? 'rest' : 'talk') : 'talk') : M.mouth);
}

// ---------------------------------------------------------------- hair

/** Light on a head of hair at a point: a dome lit from the upper right, with the bright band hair has. */
export const dome = (cx: number, cy: number, r: number) => (x: number, y: number) => {
  const u = (x - cx) / r, v = (y - cy) / r, d = Math.hypot(u, v);
  return 0.44 + u * 0.2 - v * 0.2 + Math.exp(-(((d - 0.66) / 0.13) ** 2)) * 0.2 * smoothstep(0.5, -0.6, v - u * 0.5);
};
/**
 * One lock of hair: a stroke that swells and runs to a point, round across, a little lighter
 * or darker than its neighbors (`seed`), with fine strands drawn along it.
 */
export function lock(p: Painter, r: Ramp, pts: V[], w: number, seed: number, lit: (x: number, y: number) => number, o: { root?: number; dark?: number } = {}) {
  const root = o.root ?? 0.7, k = (noise(seed) - 0.5) * 0.12 - (o.dark || 0), n = Math.max(1, Math.round(w / 1.5));
  p.strand(pts, (t) => w * (t < 0.4 ? root + (1 - root) * Math.sin((t / 0.4) * Math.PI * 0.5) : Math.max(0.03, 1 - ((t - 0.4) / 0.6) ** 1.7)), r, (t, u, x, y) => {
    const strands = Math.sin((u * n + noise(seed + 3) * 2) * Math.PI) * 0.07;
    return lit(x, y) + k + 0.1 * u - u * u * 0.16 - (Math.abs(u) > 0.78 ? 0.16 : 0) + strands - t * t * 0.08;
  });
}
