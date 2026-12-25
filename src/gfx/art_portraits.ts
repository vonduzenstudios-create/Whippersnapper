// Every dialogue portrait, by name: `<speaker>_<face>`, 96x96, looking to the right (the
// dialogue box mirrors the ones that stand on the right). Repainted in 0.37.0:
//   portraits_twins.ts   Vesna and Anzel
//   portraits_cast.ts    Pell, the Bell-Mother, Ysolde, the Head Archivist
//   portraits_beasts.ts  the Wyrm, Gnarlfang, the Leviathan, the Colossus, Old Rimehide
//   art_<boss>.ts        the ten trial bosses, each cut from its own puppet (puppet.ts, bust)
// The painted ones also come as `..._talk` (mouth moving) and, where there are lids to shut,
// `..._blink`. They are painted off the main thread when they are first wanted: see
// portrait_bank.ts.
import { TRIAL_ART } from './art_trials';
import { PixelCanvas, SheetBuilder, hex, mix } from './pixel';
import { ramp } from './form';
import { Painter } from './painter';
import { twin } from './portraits_twins';
import { Wink, archivist, bellmother, gorgon, pell } from './portraits_cast';
import { colossus, hound, leviathan, wyrm, yeti } from './portraits_beasts';

export const PORTRAIT = 96;

interface Sitter {
  faces: string[];
  /** Has eyelids, so can blink. */
  lids: boolean;
  paint: (face: string, o: Wink) => PixelCanvas;
}
const MOODS5 = ['neutral', 'smile', 'angry', 'surprised', 'sad'], TWO = ['neutral', 'angry'];
const SITTERS: Record<string, Sitter> = {
  vesna: { faces: MOODS5, lids: true, paint: (f, o) => twin('vesna', f, o) },
  anzel: { faces: MOODS5, lids: true, paint: (f, o) => twin('anzel', f, o) },
  pell: { faces: ['neutral', 'smile', 'surprised', 'sad'], lids: true, paint: pell },
  bellmother: { faces: ['neutral', 'smile', 'angry'], lids: true, paint: bellmother },
  gorgon: { faces: TWO, lids: true, paint: gorgon },
  archivist: { faces: TWO, lids: false, paint: archivist },
  wyrm: { faces: TWO, lids: false, paint: wyrm },
  hound: { faces: TWO, lids: false, paint: hound },
  leviathan: { faces: TWO, lids: false, paint: leviathan },
  colossus: { faces: TWO, lids: false, paint: colossus },
  yeti: { faces: TWO, lids: false, paint: yeti },
  // the Mirror Heart speaks with your own face, in glass
  mirror_vesna: { faces: ['neutral', 'smile', 'angry'], lids: true, paint: (f, o) => glass(twin('vesna', f, o)) },
  mirror_anzel: { faces: ['neutral', 'smile', 'angry'], lids: true, paint: (f, o) => glass(twin('anzel', f, o)) },
};

/** Every portrait there is (without the blinking and talking versions unless `all`). */
export function portraitKeys(all = false): string[] {
  const out: string[] = [];
  for (const [who, s] of Object.entries(SITTERS))
    for (const f of s.faces) out.push(`${who}_${f}`, ...(all ? [`${who}_${f}_talk`, ...(s.lids ? [`${who}_${f}_blink`] : [])] : []));
  for (const id of Object.keys(TRIAL_ART)) out.push(`${id}_neutral`, `${id}_angry`);
  return out;
}

/** Paint one portrait. A face its sitter doesn't have comes out neutral; an unknown name gives null. */
export function paintPortrait(key: string): PixelCanvas | null {
  const m = /^(.+)_(neutral|smile|angry|surprised|sad)(?:_(blink|talk))?$/.exec(key);
  if (!m) return null;
  const [, who, face, wink] = m, s = SITTERS[who];
  if (s) return wink === 'blink' && !s.lids ? null : s.paint(s.faces.includes(face) ? face : 'neutral', { blink: wink === 'blink', talk: wink === 'talk' });
  const trial = TRIAL_ART[who];
  return trial && !wink ? trial.portrait(face === 'angry') : null;
}

/** All of them in one sheet, for looking at (npm run sheets, bosses.html). The game paints them one by one. */
export function buildPortraitSheet(): SheetBuilder {
  const b = new SheetBuilder(PORTRAIT, PORTRAIT, PORTRAIT / 2, PORTRAIT / 2);
  for (const k of portraitKeys()) b.add(k, paintPortrait(k)!);
  return b;
}

/** Turn a hero portrait to violet glass, cracked across, with a sheen lying on it. */
function glass(p: PixelCanvas): PixelCanvas {
  const tones = ramp('#120a34', '#2c1c66', '#5038a0', '#7c68d0', '#a8a4ec', '#d0dcfc', '#f4ffff');
  p.map((c, x, y) => {
    const l = (c[0] * 0.32 + c[1] * 0.56 + c[2] * 0.12) / 255, sheen = (x + y * 0.6) % 74;
    const v = Math.min(0.999, l * 1.04 + (sheen < 9 ? 0.13 : sheen > 13 && sheen < 16 ? 0.09 : 0)) * (tones.length - 1);
    return mix(tones[Math.floor(v)], tones[Math.floor(v) + 1], Math.round((v % 1) * 3) / 3);
  });
  // cracks running out from one corner of the brow
  const cracks: [number, number][][] = [[[73, 28], [66, 36], [68, 45], [58, 54], [60, 66], [52, 78]], [[66, 36], [54, 33], [44, 37], [30, 32]], [[68, 45], [80, 52], [84, 64]], [[58, 54], [46, 58], [40, 70]]];
  for (const c of cracks) for (let i = 1; i < c.length; i++) {
    const [x0, y0] = c[i - 1], [x1, y1] = c[i], n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)));
    for (let k = 0; k <= n; k++) {
      const x = Math.round(x0 + ((x1 - x0) * k) / n), y = Math.round(y0 + ((y1 - y0) * k) / n);
      if (p.alpha(x, y)) p.set(x, y, hex('#f4ffff', 190));
      if (p.alpha(x + 1, y)) p.set(x + 1, y, hex('#1c1048', 120));
    }
  }
  return p;
}

// ---------------------------------------------------------------- Pell in the world

const ROBE = ramp('#101a3a', '#223260', '#3a5088', '#5c78b0', '#90b0d8');
const PALE = ramp('#5878a4', '#94b8d4', '#cce4f2', '#f4fcff');
const MOP = ramp('#0c1228', '#1c2648', '#34467a', '#5a74a8');
const PAPER = ramp('#8a7a60', '#d0c4a0', '#f4ecd0', '#fffdf0');
const COVER = ramp('#2c0c14', '#5c1c24', '#94383a', '#c4645a');
const RIMS = ramp('#94601c', '#e0ac40', '#fff0b0');

/**
 * Pell as he floats in the Reader's Nook: a small ghost scholar with his nose in a book, his
 * robe trailing off into wisps. Faces right, anchored at the bottom middle of a 32x44 cell.
 * `idle` reads (and turns a page); `turn` has looked up at you.
 */
export function buildPellSheet(): SheetBuilder {
  const b = new SheetBuilder(32, 44, 16, 43), N = 8;
  const frame = (i: number, look: boolean) => {
    const p = new Painter(32, 44), a = (i / N) * Math.PI * 2, bob = Math.sin(a) * 1.2 - 0.6, Y = (y: number) => y + bob, w = (k: number) => Math.sin(a - k) * 1.6;
    // the robe, narrowing into three trailing wisps that lag behind his bobbing
    for (const [x, len, d] of [[12, 11, 0.2], [20.4, 9, 0.12], [16, 12, 0]])
      p.strand([[x, Y(28)], [x - 0.5 + w(0.6) * 0.4, Y(33)], [x - 1.4 + w(1.2), Y(37)], [x - 0.6 + w(2) * 1.5, Math.min(43, Y(30 + len))]], (t) => 7 * (1 - t) ** 0.8 + 0.5, ROBE, (t, u) => 0.52 - d + u * 0.2 - t * 0.1);
    p.fill([[12, Y(17)], [16, Y(15.6)], [20.6, Y(17)], [23.6, Y(23)], [24, Y(30)], [16, Y(33)], [8.6, Y(30)], [9, Y(23)]], ROBE, (x, y) => 0.5 + (x - 16) * 0.035 - (y - Y(24)) * 0.012 + Math.sin(x * 1.5) * 0.06);
    p.strand([[16.6, Y(18)], [17.4, Y(24)], [17, Y(31)]], 0.7, RIMS, 0.5); // the robe's gold edge
    p.fill([[14.4, Y(16.4)], [19.6, Y(16.4)], [18.8, Y(21)], [17.2, Y(18.6)], [15.8, Y(21)]], PALE, 0.85); // white bands
    // head: pale, with the untidy mop and his spectacles; down in the book, or up at you
    const hx = look ? 16.4 : 17, hy = Y(look ? 10.4 : 11.4);
    p.group(() => {
      p.ellipse(hx, hy, 4.6, 5, PALE, (x, y) => 0.62 + (x - hx) * 0.05 - (y - hy) * 0.05);
      const ey = hy + (look ? 0.2 : 1.2);
      for (const x of [hx + 0.8, hx + 3.8]) {
        p.ellipse(x, ey, 1.5, 1.5, RIMS, 0.6);
        p.ellipse(x, ey, 0.9, 0.9, look ? MOP : PALE, look ? 0 : 0.95);
      }
      if (!look) p.strand([[hx + 1.4, hy + 3.4], [hx + 3, hy + 3.4]], 0.6, MOP, 0.4);
      else p.strand([[hx + 1, hy + 3], [hx + 2.2, hy + 3.5], [hx + 3.4, hy + 2.9]], 0.7, MOP, 0.4);
      for (const [x0, x1, y1, k] of [[-1, -5.4, 2.6, 0], [0, -5.6, -1.6, 0.1], [-0.4, -3.4, 0.6, 0.14], [1, 5.2, -1.6, 0.16], [0, 1.4, -1, 0.24], [0.6, 3.2, -1.4, 0.2], [0, -3.6, -5.6, 0.2], [1, 3.6, -5.8, 0.24]])
        p.strand([[hx + x0, hy - 4], [hx + (x0 + x1) / 2 + Math.sign(x1) * 0.8, hy - 3.8 + y1 * 0.2], [hx + x1, hy + y1]], (t) => 3.4 * (1 - t * 0.8), MOP, (t, u) => 0.4 + k + u * 0.2 - t * 0.1);
      p.strand([[hx - 3, hy + 0.4], [hx - 5.6, hy - 4], [hx - 7, hy - 8]], (t) => 0.7 + Math.sin(t * Math.PI) * 1.5, PAPER, 0.8); // the quill behind his ear
    });
    // the open book on both hands, a page on its way over in some frames
    const bx = 23, by = Y(look ? 26 : 24.4), turning = !look && i >= 4 && i <= 6 ? (i - 3) / 4 : 0;
    p.group(() => {
      p.strand([[12.6, Y(20)], [13.4, Y(25)], [18.4, by + 2.4]], 3.4, ROBE, (_t, u) => 0.6 - u * 0.2);
      p.fill([[bx - 6, by - 1.4], [bx - 6, by - 1.4], [bx, by + 0.8], [bx, by + 0.8], [bx + 6.4, by - 2.6], [bx + 6.4, by - 2.6], [bx + 6, by + 1.8], [bx + 6, by + 1.8], [bx, by + 4], [bx - 6, by + 2.6], [bx - 6, by + 2.6]], COVER, (x) => 0.5 + (x - bx) * 0.05);
      p.fill([[bx - 5.4, by - 2.4], [bx - 5.4, by - 2.4], [bx - 2.4, by - 2], [bx, by], [bx, by], [bx, by + 2.6], [bx, by + 2.6], [bx - 5.4, by + 1], [bx - 5.4, by + 1]], PAPER, (x) => 0.62 - (x - bx) * 0.02);
      p.fill([[bx, by], [bx, by], [bx + 2.4, by - 2.6], [bx + 5.8, by - 3.4], [bx + 5.8, by - 3.4], [bx + 5.6, by + 0.2], [bx + 5.6, by + 0.2], [bx, by + 2.6], [bx, by + 2.6]], PAPER, 0.9);
      if (turning) p.fill([[bx, by], [bx, by], [bx + 5 - turning * 10, by - 6 - Math.sin(turning * Math.PI) * 2], [bx + 5 - turning * 10, by - 3], [bx, by + 2.4], [bx, by + 2.4]], PAPER, 0.75);
      p.ellipse(bx - 4.6, by + 2.4, 1.5, 1.3, PALE, 0.8);
    }, { dx: -0.4, dy: 0.8, blur: 1, dark: 0.24 });
    const out = p.resolve({ ink: hex('#0a1230'), rim: hex('#8ff4ff') });
    // a ghost: a little see-through, and thinning to nothing at the hem
    out.map((c, _x, y) => [c[0], c[1], c[2], y > 40 ? 150 : y > 36 ? 190 : 220]);
    return out;
  };
  const all = (look: boolean) => Array.from({ length: N }, (_, i) => frame(i, look));
  b.smooth('idle', 2, ...all(false));
  b.smooth('turn', 2, ...all(true));
  return b;
}
