// The castle's two-legged dead, the bat and the wisp, redrawn with form shading (0.24.0):
// the Risen (zombie), the Bone Thrower (skeleton), the Bone Librarian, the Hollow Knight and
// the Drowned.
//
// They share one puppet, `figure()`: the same joints and `Pose` as the old rig in art_chars.ts
// (so their poses still mean what they meant), drawn as shaded volumes. Their walks have twice
// the frames they had; `SheetBuilder.smooth` records that, and Sprite.anim() plays them twice
// as fast, so the enemy code and its timing did not have to change. Everything faces right.
import { SheetBuilder, PixelCanvas } from './pixel';
import { FormCanvas, made, ramp, Ramp, strand, V } from './form';
import type { Pose } from './art_chars';

const DEG = Math.PI / 180;
const TAU = Math.PI * 2;
const dirv = (a: number): V => [Math.sin(a * DEG), Math.cos(a * DEG)];

const BONE = made('bone', '#2c2030', '#5e4a4c', '#94806c', '#c6b492', '#e8dcb8', '#fffbe6');
const STEEL = made('metal', '#0e1020', '#232840', '#434c6a', '#6e7c9a', '#a6b4cc', '#eef4ff');
const WOOD = made('wood', '#20120e', '#40261a', '#66412a', '#8e6440');
const RED = ramp('#2e0816', '#5c0e20', '#94182a', '#cc3440', '#f07060');
const SHROUD = made('cloth', '#1c0c1c', '#3a1a2c', '#5c2c3a', '#7e4848');
const GOLD = ramp('#6a3c10', '#c08a30', '#f8d870', '#fffbd0');
const DARK = ramp('#080410', '#1a0e18', '#342228');
const GLOW_R = ramp('#a01010', '#ff3820', '#ffd090'); // red eyes
const GLOW_Y = ramp('#a08010', '#f8f060', '#ffffe0'); // yellow eyes
const GORE = ramp('#2c0610', '#5e0e16', '#982020', '#cc4a3a');

interface Folk {
  kind: 'zombie' | 'skeleton' | 'knight' | 'drowned';
  skin: Ramp;
  top: Ramp;
  pants: Ramp;
  thigh: number; shin: number; torso: number; upper: number; fore: number;
  leg: number; arm: number; // limb radii
  sw: number; ww: number; // shoulder and waist half widths
}
interface Rig { hand: V; backHand: V; head: V; shoulder: V }

const ZOMBIE: Folk = {
  kind: 'zombie',
  skin: ramp('#1c2430', '#34483e', '#587050', '#889c68', '#bcc890', '#e4ecc0'),
  top: made('cloth', '#1a1018', '#38242a', '#5c4038', '#84644e', '#b09070'),
  pants: made('cloth', '#100e1a', '#221e30', '#3a344a', '#5a5268'),
  thigh: 7.4, shin: 7.4, torso: 11.4, upper: 6.4, fore: 6.4, leg: 1.8, arm: 1.35, sw: 3.7, ww: 2.4,
};
const SKELETON: Folk = { ...ZOMBIE, kind: 'skeleton', skin: BONE, top: BONE, pants: BONE, leg: 1, arm: 0.95, sw: 3, ww: 2 };
const KNIGHT: Folk = {
  kind: 'knight',
  skin: STEEL,
  top: STEEL,
  pants: ramp('#0e0e1a', '#20222e', '#363a4a', '#545a6c'),
  thigh: 8, shin: 8, torso: 12, upper: 7, fore: 6, leg: 2.3, arm: 2, sw: 5, ww: 3.4,
};
const DROWNED: Folk = {
  kind: 'drowned',
  skin: ramp('#12283a', '#1e4c54', '#3a7a74', '#6cac98', '#a8d8bc', '#e0f6dc'),
  top: made('cloth', '#0c141e', '#1c2c34', '#34484a', '#526a62', '#7a9080'),
  pants: made('cloth', '#0a1018', '#182228', '#2a3a3e', '#44585a'),
  thigh: 7, shin: 6.4, torso: 12, upper: 7, fore: 7, leg: 2.2, arm: 1.8, sw: 4.4, ww: 4.4,
};
const WEED = ramp('#0a2018', '#1c4428', '#3a7034', '#74a44a'); // the Drowned's hair

// The heads, drawn by hand. a-f material dark to bright, x hollow, g the glow in it, t teeth,
// h hair or weed, r raw flesh.
const HEADS: Record<Folk['kind'], string[]> = {
  zombie: ['..hhh.h....', '.hhdehhe...', '.hcefeefh..', 'hhceefffe..', '.hcddxxde..', '.hbcxggxe..', '..bcdxxdee.', '..abcdrrx..', '..abbttrt..', '...abxxxx..', '...aabrtt..', '....abcc...'],
  skeleton: ['..cdeed....', '.cdefffe...', 'bcdefffff..', 'bcddeefff..', 'bcdxxdexx..', 'abcxgxexgx.', 'abccxxexx..', '.abcdddxe..', '..actxtxt..', '..xxxxxxx..', '..abdtxtx..', '...abccc...'],
  knight: ['...cdee.....', '..bcdeff....', '.abcdeeff...', '.abcddeee...', '.abccddeee..', '.xxxxxxxxxx.', '.abcxxggxgx.', '.abccddeefe.', '.abxcxdxeee.', '..abxcxdxe..', '..aabbccd...', '...aabb.....'],
  drowned: ['...hdee....', '..hdeffe...', '.hcdefffe..', 'hhbcdeeee..', '.hbcggdgg..', 'hhbbggcgg..', '.habcdddde.', 'h.abxtxtxd.', 'hh.axxxxx..', '.h.abxtxt..', '.h..abcc...', 'h....ab....'],
};
const KNIGHT_FRONT = ['...cddc...', '..cdeedc..', '.bcdffdcb.', '.bcdffdcb.', '.bccddccb.', '.xxxxxxxx.', '.xggxxggx.', '.bccddccb.', '.bxcddcxb.', '.bxcddcxb.', '..abccba..'];
/** Stamp a head: `glow` colors the eyes, `hair` whatever grows on it. */
function headAt(f: FormCanvas, rows: string[], x: number, y: number, skin: Ramp, glow: Ramp, hair: Ramp, rot = 0) {
  const key: Record<string, [Ramp, number]> = { x: [DARK, 0.1], g: [glow, 0.6], t: [BONE, 0.95], h: [hair, 0.5], r: [GORE, 0.7] };
  'abcdef'.split('').forEach((c, i) => (key[c] = [skin, (i + 0.5) / 6]));
  f.stamp(rows, key, x, y, 5, 6, rot);
}

/** Draw one of them in a pose; `t` (0..1) is where it is in its loop, for what hangs off it. */
function figure(f: FormCanvas, s: Folk, q: Pose, t = 0): Rig {
  const hip: V = [q.hx, q.hy];
  const up: V = [Math.sin(q.lean * DEG), -Math.cos(q.lean * DEG)];
  const n: V = [Math.cos(q.lean * DEG), Math.sin(q.lean * DEG)];
  /** A point on the body: px up the spine, px out of the chest. */
  const at = (u: number, w: number): V => [hip[0] + up[0] * u + n[0] * w, hip[1] + up[1] * u + n[1] * w];
  const sh = at(s.torso, 0);
  const head: V = [sh[0] + up[0] * 4.2 + 0.6, sh[1] + up[1] * 4.2 + (q.headDy || 0)];
  const bones = s.kind === 'skeleton', knight = s.kind === 'knight', dead = s.kind === 'zombie', wet = s.kind === 'drowned';
  const limb = (a: V, b: V, r0: number, r1: number, r: Ramp) => f.limb(a[0], a[1], b[0], b[1], r0, r1, r);
  const ball = (p: V, rx: number, ry: number, r: Ramp) => f.ball(p[0], p[1], rx, ry, r);
  const along = (a: V, d: V, k: number): V => [a[0] + d[0] * k, a[1] + d[1] * k];

  const leg = (L: V, off: number, dim: number) => {
    const h: V = [hip[0] + off, hip[1]];
    const d1 = dirv(L[0]), d2 = dirv(L[0] - L[1]);
    const k = along(h, d1, s.thigh), foot = along(k, d2, s.shin);
    f.bias = dim;
    f.next();
    if (bones) {
      // two bones and the knobs they meet in
      limb(h, k, 0.9, 0.8, BONE);
      limb(k, foot, 0.8, 0.7, BONE);
      f.next();
      ball(k, 1.6, 1.5, BONE);
      limb(along(foot, [0, -1], 1), [foot[0] + 3.2, foot[1] - 0.6], 1.1, 0.7, BONE);
      f.bias = 0;
      return;
    }
    limb(h, k, s.leg * 1.12, s.leg * 0.9, s.pants);
    if (knight) {
      // cuisse, knee cop with its wing, greave and pointed sabaton
      f.next();
      limb(along(h, d1, 1.5), along(k, d1, -1.6), s.leg * 1.15, s.leg, STEEL);
      f.next();
      limb(along(k, d2, 1), foot, s.leg * 0.95, s.leg * 0.72, STEEL);
      f.next();
      ball(k, 2.5, 2.3, STEEL);
      f.dot(k[0] + 1, k[1] - 1, STEEL, 1);
      f.next();
      limb([foot[0] - 1, foot[1] - 0.9], [foot[0] + 4, foot[1] - 0.2], 1.6, 0.7, STEEL);
      f.groove(foot[0] + 1, foot[1] - 2, foot[0] + 1, foot[1] + 1, -0.2);
      f.bias = 0;
      return;
    }
    // trousers rotted away at the shin
    limb(k, along(k, d2, s.shin * 0.45), s.leg * 0.9, s.leg, s.pants);
    f.next();
    limb(along(k, d2, s.shin * 0.45), foot, s.leg * 0.72, s.leg * 0.6, s.skin);
    limb([foot[0] - 0.8, foot[1] - 0.7], [foot[0] + 3, foot[1] - 0.4], wet ? 1.5 : 1.2, wet ? 1.2 : 0.8, s.skin);
    if (wet) f.dot(foot[0] + 4, foot[1] - 1.4, s.skin, 0.95);
    else f.dot(foot[0] + 3.4, foot[1] - 0.8, BONE, 0.7); // a toe worn to the bone
    const cuff = along(k, d2, s.shin * 0.5);
    f.stroke(cuff[0] - 1.6, cuff[1], cuff[0] - 1.9, cuff[1] + 1.6, s.pants, 0.3);
    f.stroke(cuff[0] + 1.2, cuff[1], cuff[0] + 1.3, cuff[1] + 1, s.pants, 0.5);
    f.bias = 0;
  };
  const arm = (A: V, off: number, dim: number): V => {
    const so = at(s.torso - 1.1, off), d1 = dirv(A[0]), d2 = dirv(A[0] + A[1]);
    const e = along(so, d1, s.upper), h = along(e, d2, s.fore), side: V = [-d2[1], d2[0]];
    f.bias = dim;
    f.next();
    if (bones) {
      limb(so, e, 0.8, 0.7, BONE);
      limb(e, h, 0.7, 0.6, BONE);
      ball(so, 1.5, 1.4, BONE);
      f.next();
      ball(e, 1.2, 1.2, BONE);
    } else if (knight) {
      limb(so, e, s.arm * 0.9, s.arm * 0.8, s.pants);
      f.next();
      limb(e, h, s.arm * 1.05, s.arm * 0.8, STEEL);
      ball(e, 2, 2, STEEL);
      f.next();
      // a layered pauldron
      ball(along(so, d1, 1.6), 2.6, 2.1, STEEL);
      f.next();
      ball(along(so, up, 0.4), 3.4, 2.5, STEEL);
      f.dot(so[0] + n[0], so[1] - 0.6, GOLD, 0.7);
    } else {
      limb(so, along(so, d1, s.upper * 0.8), s.arm * 1.35, s.arm * 1.25, s.top); // a sleeve torn off at the elbow
      f.next();
      limb(along(so, d1, s.upper * 0.7), e, s.arm * 0.95, s.arm * 0.85, s.skin);
      limb(e, along(e, d2, s.fore * 0.45), s.arm * 0.85, s.arm, s.skin);
      limb(along(e, d2, s.fore * 0.45), h, s.arm, s.arm * 0.7, s.skin);
    }
    // the hand: a palm and hooked fingers
    f.next();
    if (knight) ball(h, 1.9, 1.8, STEEL);
    else {
      ball(h, wet ? 1.7 : 1.2, wet ? 1.6 : 1.2, s.skin);
      const m = bones ? BONE : s.skin;
      for (const w of [-1, 0.3, 1.5]) {
        const k0 = along(along(h, d2, 1), side, w), k1 = along(along(h, d2, 3.2 - Math.abs(w) * 0.4), side, w * 1.2);
        f.stroke(k0[0], k0[1], k1[0], k1[1], m, w > 0 ? 0.45 : 0.75);
        if (!bones) f.dot(k1[0], k1[1] + 0.8, DARK, 0.7); // nails
      }
    }
    f.bias = 0;
    return h;
  };
  /** Rags hung from a line on the body: `m` strips, waving. */
  const rags = (u: number, w0: number, w1: number, len: number, m: Ramp, deg: number, count = 4) => {
    for (let i = 0; i < count; i++) {
      const w = w0 + ((w1 - w0) * i) / (count - 1), l = len * (0.7 + 0.3 * Math.sin(i * 2.7 + 1));
      f.next();
      f.tube(strand(at(u, w), deg + (i - count / 2) * 3, 3, l / 3, 0, 16, t + i * 0.23), 1.5, 0.4, m, 0.8);
    }
  };

  const backHand = arm(q.ba, knight ? 1.6 : -1, -0.24);
  leg(q.bl, -1.2, -0.24);
  if (knight) {
    // a torn cape down its back
    f.next();
    f.bias = -0.08;
    const c0 = strand(at(s.torso, -3.4), 104, 5, 4.4, -6, 9, t), c1 = strand(at(s.torso - 0.6, -0.8), 97, 5, 4, -6, 7, t + 0.1);
    f.cloth([c0, c1], RED, { folds: 2.4, trim: DARK, trimAt: 0.96 });
    f.bias = 0;
  }

  // ── torso
  f.next();
  if (bones) {
    limb(hip, sh, 0.9, 0.9, BONE); // spine
    for (let i = 0; i < 6; i++) f.dot(...at(1 + i * 1.7, -1.2), BONE, 0.35);
    f.next();
    ball(at(0.4, 0), 3.1, 1.8, BONE); // pelvis, with its hollow
    f.dot(hip[0] + 0.6, hip[1], DARK, 0.4);
    // the ribcage: hoops from the spine round to the breastbone, dark between them
    f.next();
    f.poly([at(5, -1.8), at(s.torso - 0.6, -2.6), at(s.torso - 0.6, 2.4), at(5.4, 2.8)], DARK, 0.5);
    for (let i = 0; i < 4; i++) {
      const u = 4.8 + i * 1.8, w = 2.6 + (i < 3 ? i * 0.35 : 0.3), a = at(u + 0.8, -w), m = at(u - 0.5, 0.4), b = at(u + 0.2, w + 0.5);
      f.stroke(a[0], a[1], m[0], m[1], BONE, 0.55 + i * 0.08);
      f.stroke(m[0], m[1], b[0], b[1], BONE, 0.8 + i * 0.05);
    }
    const c0 = at(s.torso - 0.4, -2.6), c1 = at(s.torso - 0.2, 2.8);
    f.stroke(c0[0], c0[1], c1[0], c1[1], BONE, 0.95); // collarbone
    rags(1.6, -2.4, 2.2, 7, SHROUD, 92, 4); // what is left of a tabard
  } else if (knight) {
    limb(at(1, 0), at(s.torso * 0.5, 0), s.ww * 0.95, s.ww, s.pants);
    f.next();
    ball(at(s.torso * 0.66, 0.3), s.sw * 0.98, s.sw * 1.02, STEEL); // a globed breastplate
    const r0 = at(s.torso - 1.5, 2.4), r1 = at(4, 2.2);
    f.groove(r0[0], r0[1], r1[0], r1[1], 0.24);
    f.groove(r0[0] - n[0], r0[1] - n[1], r1[0] - n[0], r1[1] - n[1], -0.16);
    // the fauld: hooped plates over the hips
    for (let i = 0; i < 3; i++) {
      f.next();
      ball(at(1.6 - i * 1.6, 0), s.ww + 0.4 + i * 0.3, 1.5, STEEL);
    }
    f.next();
    const b0 = at(2.6, -s.ww), b1 = at(2.6, s.ww);
    f.stroke(b0[0], b0[1], b1[0], b1[1], RED, 0.5, 2);
    f.dot(...at(2.6, 1.6), GOLD, 0.9);
    f.dot(...at(2.6, 2.4), GOLD, 0.5);
  } else {
    // hollow-chested, the shirt hanging open on the ribs
    limb(at(0.5, 0), at(s.torso * 0.45, -0.3), s.ww + 0.3, s.ww + (wet ? 0.6 : 0.2), s.top);
    limb(at(s.torso * 0.45, -0.3), at(s.torso - s.sw + 0.9, 0), s.ww + (wet ? 0.6 : 0.2), s.sw, s.top);
    f.next();
    f.poly([at(s.torso - 1, 0.6), at(s.torso - 1.6, 3.4), at(s.torso * 0.42, wet ? 4.2 : 2.4), at(s.torso * 0.5, 0.4)], s.skin, 0.55);
    for (let i = 0; i < 3; i++) {
      const a = at(s.torso * 0.52 + i * 1.7, 0.7), b = at(s.torso * 0.48 + i * 1.7, 3);
      f.stroke(a[0], a[1], b[0], b[1], s.skin, wet ? 0.35 : 0.85);
    }
    if (dead) {
      const w = at(s.torso * 0.46, 1.2);
      f.ball(w[0], w[1], 1.4, 1.1, GORE); // a wound that never closed
      f.dot(w[0] + 0.6, w[1] + 1.4, GORE, 0.9);
    }
    rags(1, -2.6, 2.6, wet ? 6 : 5, s.top, 94, 4);
    if (wet) {
      // barnacles, and weed trailing from the shoulders
      for (const [u, w] of [[8, -2.6], [6.6, -3.2], [9.6, -1.4]] as V[]) f.dot(...at(u, w), BONE, 0.85);
      rags(s.torso, -3, 0, 9, WEED, 96, 3);
    }
  }
  leg(q.fl, 1, 0);

  // ── head
  f.next();
  if (!knight) limb(at(s.torso + 0.4, 0), [head[0] - 0.8, head[1] + 2], bones ? 0.9 : 1.3, bones ? 0.9 : 1.3, s.skin);
  f.next();
  if (knight) {
    // the plume, streaming back from the crown
    f.tube(strand([head[0] - 0.5, head[1] - 5], 205, 5, 2.4, -60, 14, t), 1.7, 0.5, RED);
    f.next();
  }
  const rows = q.mouth && wet ? [...HEADS.drowned.slice(0, 8), 'hh.xxxxxx..', '.h.xxxxxx..', '.h.abxtxt..', 'h...abcc...'] : HEADS[s.kind];
  headAt(f, rows, head[0], head[1] - 0.4, s.skin, wet || dead ? GLOW_Y : GLOW_R, wet ? WEED : dead ? DARK : BONE);
  if (knight) {
    f.next();
    ball(at(s.torso + 0.2, 0.4), 3.4, 1.3, STEEL); // gorget
  }
  const hand = arm(q.fa, knight ? -1 : 0.6, 0);
  return { hand, backHand, head, shoulder: sh };
}

const CONTOUR = { contour: 0.2 };

// ---------------------------------------------------------------- zombie

export function buildZombieSheet(): SheetBuilder {
  const b = new SheetBuilder(48, 52, 24, 32);
  const pose = (t: number): Pose => {
    const a = t * TAU, s = Math.sin(a), c = Math.cos(a);
    // a lurch: one leg steps, the other is dragged after it
    return {
      hx: 22, hy: 35.5 + Math.abs(c) * 0.8, lean: 20 + Math.sin(a - 0.6) * 5, headDy: Math.max(0, s) * 1.2,
      fl: [20 * s + 2, 10 + 22 * Math.max(0, c)], bl: [-20 * s, 8 + 10 * Math.max(0, -c)], fa: [80 + s * 8, -4], ba: [58 - s * 9, 24],
    };
  };
  b.smooth('walk', 3, ...Array.from({ length: 12 }, (_, i) => {
    const f = new FormCanvas(48, 52);
    f.clipY = 49;
    figure(f, ZOMBIE, pose(i / 12), i / 12);
    return f.resolve(CONTOUR);
  }));
  // rising from the ground: clawing its way up out of a mound of dirt, clods rolling off it
  const DIRT = made('stone', '#120c10', '#2a1c1c', '#46302a', '#664a3a', '#8a6a50');
  b.smooth('rise', 2, ...Array.from({ length: 10 }, (_, k) => {
    const f = new FormCanvas(48, 52);
    const off = (1 - k / 9) * 34;
    f.clipY = 49;
    const q = pose(0);
    figure(f, ZOMBIE, { ...q, hy: q.hy + off, fa: [160 - k * 8, 10], ba: [150 - k * 8 + Math.sin(k) * 8, 14], lean: 8 + k }, k / 9);
    f.clipY = 50;
    f.next();
    f.ball(23, 50.5, 11, 3.6 - (k === 9 ? 1.6 : 0), DIRT);
    f.next();
    for (let i = 0; i < 4; i++) {
      const u = (k * 0.17 + i * 0.27) % 1;
      f.ball(23 + (i - 1.5) * 5 * (0.6 + u), 47 - Math.sin(u * Math.PI) * 5, 1.2, 1, DIRT);
    }
    return f.resolve(CONTOUR);
  }));
  return b;
}

// ---------------------------------------------------------------- skeleton and librarian

const FOLK_W = 48, FOLK_H = 52;
/** Book covers the librarian handles (the first is the one it throws). */
const BOOKS = [ramp('#4a141a', '#7a2a30', '#a84a50'), ramp('#162c44', '#2a4a6a', '#4a7096'), ramp('#3a2e0c', '#5a4a1a', '#806c30')];
const PAGE = ramp('#a09878', '#efe4c4');
const CAP = ramp('#160e20', '#22182e', '#3a2a4a', '#56426c');

/** The librarian's little cap: a soft square scholar's cap with a gold tassel. */
function cap(f: FormCanvas, hx: number, hy: number, fromBehind: boolean) {
  f.next();
  f.ball(hx, hy - 4.2, 4.3, 1.4, CAP); // the band, sitting on the crown of the skull
  f.ball(hx, hy - 6, 3.2, 1.5, CAP); // the soft top
  f.dot(hx, hy - 7, GOLD, 0.6);
  if (fromBehind) f.stroke(hx, hy - 6, hx, hy - 2, GOLD, 0.6); // from the back the tassel hangs down the middle
  else {
    f.stroke(hx - 1, hy - 7, hx - 5, hy - 5, GOLD, 0.6);
    f.stroke(hx - 5, hy - 5, hx - 5, hy - 2, GOLD, 0.35);
  }
}
/** A closed book held in a hand, cover out, pages showing along the top. */
function book(f: FormCanvas, x: number, y: number, cover: Ramp, w = 5, h = 6) {
  const bx = Math.round(x) - 2, by = Math.round(y) - 5;
  f.next();
  f.poly([[bx, by], [bx + w, by], [bx + w, by + h], [bx, by + h]], cover, (px) => (px === bx ? 0.2 : px === bx + w - 1 ? 0.85 : 0.55));
  f.stroke(bx, by, bx + w - 1, by, PAGE, 0.9);
  f.dot(bx + 2, by + 3, GOLD, 0.6);
}

export function buildSkeletonSheet(librarian = false): SheetBuilder {
  const b = new SheetBuilder(FOLK_W, FOLK_H, 24, 32);
  const base = (o: Partial<Pose>): Pose => ({ hx: 23, hy: 35.4, lean: 4, fl: [10, 6], bl: [-10, 6], fa: [20, 30], ba: [-15, 20], ...o });
  const draw = (q: Pose, held = false, t = 0) => {
    const f = new FormCanvas(FOLK_W, FOLK_H);
    f.clipY = 49;
    const r = figure(f, SKELETON, q, t);
    if (librarian) cap(f, r.head[0] + 0.6, r.head[1] - 1.6, false);
    if (held && librarian) book(f, r.hand[0], r.hand[1], BOOKS[0]);
    else if (held) {
      // the bone it is about to throw
      f.next();
      f.limb(r.hand[0] - 3, r.hand[1] - 2, r.hand[0] + 3, r.hand[1] + 2, 1, 1, BONE);
      f.ball(r.hand[0] - 3, r.hand[1] - 2, 1.5, 1.5, BONE);
      f.ball(r.hand[0] + 3, r.hand[1] + 2, 1.5, 1.5, BONE);
    }
    return f.resolve(CONTOUR);
  };
  // a rattling walk: the whole frame jolts at each footfall
  b.smooth('walk', 3, ...Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * TAU, s = Math.sin(a), c = Math.cos(a);
    return draw(base({ hy: 35.4 + s * s * 0.9, lean: 5 + s * 2, fl: [24 * s, 6 + 34 * Math.max(0, c)], bl: [-24 * s, 6 + 34 * Math.max(0, -c)], fa: [-24 * s + 8, 40], ba: [24 * s - 8, 34], headDy: Math.abs(c) > 0.8 ? 1 : 0 }), false, i / 12);
  }));
  b.add('throw', draw(base({ fa: [-150, 30], lean: -6 }), true), draw(base({ fa: [120, 0], lean: 12 }), true));
  b.add('hop', draw(base({ hy: 33, fl: [40, 60], bl: [0, 50], fa: [60, 30], ba: [-60, 30] })));
  return b;
}

/**
 * The librarian from behind, facing its bookshelf, at point `u` (0..4) of one loop of shelving:
 * 0 push a book in with the right hand, 1 it is in, 2 pull one out with the left, 3 look it over.
 */
function librarianBack(u: number): PixelCanvas {
  const f = new FormCanvas(40, 48);
  const cx = 20; // (drawn in the old 40x48 cell, then set into the sheet's)
  const k = Math.floor(u) % 4, t = u - Math.floor(u), k2 = (k + 1) % 4;
  const mix = (a: number, c: number) => a + (c - a) * t;
  const sway = mix(k === 3 ? 1 : 0, k2 === 3 ? 1 : 0); // leans to read the book in its hand
  // legs and pelvis
  f.next();
  for (const s of [-1, 1]) {
    f.limb(cx + s * 2, 32, cx + s * 3, 45, 1, 0.9, BONE);
    f.limb(cx + s * 3 - 1.5, 45.2, cx + s * 3 + 1.5, 45.2, 0.8, 0.8, BONE);
  }
  f.ball(cx, 32, 3.6, 1.7, BONE);
  // spine and ribs (symmetric from behind), shoulders
  f.next();
  f.limb(cx, 32, cx + sway, 21, 1, 1, BONE);
  for (let i = 0; i < 4; i++) {
    const y = 29 - i * 2, w = 2.5 + i * 0.6;
    f.stroke(cx - w + sway * 0.5, y, cx + w + sway * 0.5, y, BONE, i % 2 ? 0.7 : 0.85);
  }
  f.limb(cx - 4 + sway, 21, cx + 4 + sway, 21, 1.1, 1.1, BONE);
  // arms: [elbow, hand] for the right then the left at each step of the loop
  const R: V[][] = [[[cx + 7, 16], [cx + 6, 9]], [[cx + 7, 16], [cx + 6, 10]], [[cx + 6, 26], [cx + 5, 31]], [[cx + 6, 26], [cx + 5, 31]]];
  const L: V[][] = [[[cx - 6, 26], [cx - 5, 31]], [[cx - 6, 26], [cx - 5, 31]], [[cx - 7, 16], [cx - 6, 10]], [[cx - 5, 22], [cx - 1, 20]]];
  const arm = (sx: number, A: V[][]): V => {
    const e: V = [mix(A[k][0][0], A[k2][0][0]) + sway, mix(A[k][0][1], A[k2][0][1])];
    const h: V = [mix(A[k][1][0], A[k2][1][0]) + sway, mix(A[k][1][1], A[k2][1][1])];
    f.next();
    f.limb(sx + sway, 22, e[0], e[1], 1, 0.9, BONE);
    f.limb(e[0], e[1], h[0], h[1], 0.9, 0.8, BONE);
    f.ball(h[0], h[1], 1.3, 1.3, BONE);
    return h;
  };
  const rh = arm(cx + 4, R), lh = arm(cx - 4, L);
  // the books: the one being shelved, and the one pulled out
  if (k === 0) book(f, rh[0], rh[1] - 1, BOOKS[1], 4, 5);
  if (k === 2) book(f, lh[0], lh[1] - 1, BOOKS[2], 4, 5);
  // back of the skull and the cap
  f.next();
  f.ball(cx + sway, 16.5, 3.7, 3.6, BONE);
  f.groove(cx - 2 + sway, 18, cx + 2 + sway, 18, -0.2);
  cap(f, cx + sway, 16.5, true);
  // reading: just the edges of the open book show either side of the skull
  if (k === 3) {
    f.next();
    for (const s of [-1, 1]) f.poly([[cx + s * 4.5 + sway - 1, 17], [cx + s * 4.5 + sway + 1, 17], [cx + s * 4.5 + sway + 1, 21], [cx + s * 4.5 + sway - 1, 21]], BOOKS[2], 0.6);
  }
  const out = new PixelCanvas(FOLK_W, FOLK_H);
  out.blit(f.resolve(CONTOUR), 4, 4);
  return out;
}

/** The Bone Librarian: the skeleton with a cap and books, plus 'tend' (from behind, shelving) and 'turn' (startled). */
export function buildLibrarianSheet(): SheetBuilder {
  const b = buildSkeletonSheet(true);
  b.smooth('tend', 4, ...Array.from({ length: 16 }, (_, i) => librarianBack(i / 4)));
  // startled: half turned, an arm still raised toward the shelf
  const f = new FormCanvas(FOLK_W, FOLK_H);
  const r = figure(f, SKELETON, { hx: 23, hy: 34.4, lean: -8, fl: [14, 10], bl: [-12, 8], fa: [150, 10], ba: [-20, 20], headDy: -1 });
  cap(f, r.head[0] + 0.6, r.head[1] - 1.6, false);
  b.add('turn', f.resolve(CONTOUR));
  return b;
}

// ---------------------------------------------------------------- hollow knight

/**
 * A poleaxe gripped at (gx, gy), pointing at `a` degrees (0 = straight up, 90 = forward,
 * 180 = down). The blade sits on side `side` of the haft (+1 = clockwise of the point), the
 * side that leads the swing. `ext` lengthens the haft (it reaches further on the chop).
 */
function poleaxe(f: FormCanvas, gx: number, gy: number, a: number, side: number, ext = 0) {
  const d: V = [Math.sin(a * DEG), -Math.cos(a * DEG)];
  const n: V = [Math.sin((a + 90 * side) * DEG), -Math.cos((a + 90 * side) * DEG)];
  /** A point `k` px along the haft and `w` px out to the blade side. */
  const at = (k: number, w = 0): V => {
    if (k > 0) k += ext;
    return [gx + d[0] * k + n[0] * w, gy + d[1] * k + n[1] * w];
  };
  f.next();
  f.limb(...at(-12), ...at(17), 0.9, 0.9, WOOD);
  f.stroke(...at(-12), ...at(-11), GOLD, 0.5, 2); // butt cap
  for (const k of [-3, -1, 1]) f.dot(...at(k), RED, 0.4); // leather on the grip
  f.next();
  f.limb(...at(15), ...at(23.5), 1.8, 0.3, STEEL, 0.7); // the spike on the end (what it jabs with)
  f.poly([at(11, 0), at(11.5, -5), at(14, 0)], STEEL, 0.42); // a hooked back spike
  // the axe blade: a crescent flaring out from the haft, a bright edge ground along it
  f.next();
  f.poly([at(9.5), at(6.8, 5), at(9, 7.4), at(12.5, 8.4), at(16, 7), at(18, 4.4), at(15)], STEEL, 0.36);
  f.poly([at(10.4, 1), at(8.8, 5), at(12.4, 6.4), at(16, 4.6), at(14.6, 1)], STEEL, 0.6);
  f.stroke(...at(7, 5.4), ...at(9.2, 7.4), STEEL, 0.95);
  f.stroke(...at(9.2, 7.4), ...at(12.5, 8.2), STEEL, 1);
  f.stroke(...at(12.5, 8.2), ...at(16, 6.8), STEEL, 0.95);
  f.dot(...at(12.4, 3), GOLD, 0.7);
  f.stroke(...at(8.5, -1), ...at(7, -3), RED, 0.6); // the red tassel under the head
}
/** The knight's shield: a red heater with a gold cross and a steel rim. `w` narrows it. */
function shield(f: FormCanvas, x: number, y: number, w = 9) {
  const h = w / 2, X = Math.round(x) + 0.5, Y = Math.round(y);
  const heater = (k: number): V[] => [[X - h + k, Y - 7 + k], [X + h - k, Y - 7 + k], [X + h - k, Y + 1], [X + h * 0.55 - k * 0.5, Y + 5 - k * 0.6], [X, Y + 8 - k * 1.3], [X - h * 0.55 + k * 0.5, Y + 5 - k * 0.6], [X - h + k, Y + 1]];
  f.next();
  f.poly(heater(0), STEEL, (px, py) => 0.62 + (px - X) * 0.05 - (py - Y) * 0.03);
  f.poly(heater(1.2), RED, (px, py) => 0.55 + (px - X) * 0.05 - (py - Y) * 0.035);
  f.stroke(X, Y - 5, X, Y + 5, GOLD, 0.6);
  if (w > 5) f.stroke(X - h + 2, Y - 2, X + h - 2, Y - 2, GOLD, 0.6);
  f.dot(X, Y - 2, GOLD, 0.95);
}

/** px the poleaxe is held further out along the haft while it swings round (the chop reaches further). */
const KNIGHT_REACH = 7;
/**
 * The knight's about-face, frame by frame (Knight.update plays these):
 * [turned toward the camera 0..1, poleaxe angle, blade side, frames shown].
 */
export const KNIGHT_TURN_FRAMES: [number, number, number, number][] = [
  // the slow rise: it turns toward the camera as the poleaxe climbs over its head
  [0.1, 78, -1, 12], [0.35, 58, -1, 12], [0.65, 36, -1, 12], [0.9, 14, -1, 12],
  // now facing the other way, the fast fall: it whips round and chops down in front
  [0.85, 20, 1, 3], [0.45, 70, 1, 3], [0.1, 118, 1, 3], [0, 138, 1, 15],
];

/**
 * The knight partway through its about-face: `t` turns it from profile (0) to facing the
 * camera (1), and the poleaxe points at `a` degrees with its blade on `side`. Hip at (hx, hy).
 */
function knightTurning(f: FormCanvas, hx: number, hy: number, t: number, a: number, side: number) {
  const s = KNIGHT, o = 1 - t; // o: how much profile it still shows
  const lerp = (u: number, v: number) => u + (v - u) * t;
  // the cape, spreading behind it as it comes round
  f.next();
  f.bias = -0.14;
  const capeL = strand([hx - lerp(4, 6), hy - s.torso + 1], 98, 5, 4, 0, 6, t), capeR = strand([hx + lerp(0, 6), hy - s.torso + 1], 86, 5, 3.8, 0, 6, t + 0.3);
  f.cloth([capeL, capeR], RED, { folds: 3, trim: DARK, trimAt: 0.96 });
  f.bias = 0;
  // legs: from a narrow step in profile to planted apart, facing out
  for (const [lx, dim] of [[hx - lerp(1, 3.8), -0.2], [hx + lerp(2, 3.8), 0]]) {
    f.bias = dim;
    f.next();
    f.limb(lx, hy, lx, hy + 7, 2.6, 2.2, STEEL);
    f.next();
    f.limb(lx, hy + 8.6, lx, hy + 15, 2.2, 1.7, STEEL);
    f.next();
    f.ball(lx, hy + 8, 2.6, 2.3, STEEL);
    f.next();
    f.limb(lx - 0.6, hy + 15, lx + lerp(3.6, 1), hy + 15.6, 1.6, 1, STEEL);
  }
  f.bias = 0;
  // torso: a breastplate that widens as it comes round to face out
  const sy = hy - s.torso, sw = lerp(5, 6.6), c = hx + o * 1.5;
  f.next();
  f.limb(hx, hy - 1, hx, hy - 5, 3.6, 3.6, s.pants);
  f.next();
  f.ball(hx, sy + 4.4, sw, 5, STEEL);
  f.groove(c, sy + 1.6, c, hy - 4, 0.24);
  f.groove(c - 1, sy + 1.6, c - 1, hy - 4, -0.16);
  for (let i = 0; i < 3; i++) {
    f.next();
    f.ball(hx, hy - 2 + i * 1.6, lerp(3.8, 4.6) + i * 0.4, 1.6, STEEL);
  }
  f.next();
  f.stroke(hx - lerp(3.6, 4.4), hy - 3, hx + lerp(3.6, 4.4), hy - 3, RED, 0.5, 2);
  f.dot(c, hy - 3, GOLD, 0.9);
  for (const k of [-1, 1]) {
    f.bias = k < 0 ? -0.18 : 0;
    f.next();
    f.ball(hx + k * (sw - 0.4), sy + 1.6, 3.4, 2.6, STEEL);
  }
  f.bias = 0;
  // shield on the off arm: swings from across its front out to its side
  shield(f, hx + lerp(1, -9), hy - 5, Math.round(lerp(6, 9)));
  // helm: profile, then full face
  const kx = hx + o * 0.8, ky = sy - 4.6;
  f.next();
  f.tube(strand([kx, ky - 5], lerp(205, 262), 4, 2.4, lerp(-60, 30), 0), 1.8, 0.7, RED);
  f.next();
  if (t > 0.5) f.stamp(KNIGHT_FRONT, HELM, kx, ky, 4, 5);
  else headAt(f, HEADS.knight, kx, ky, STEEL, GLOW_R, DARK);
  // weapon arm: held out along the haft as the poleaxe sweeps round like a clock hand
  const shx = hx + lerp(2.5, 4), shy = sy + 1;
  const gx = shx + Math.sin(a * DEG) * 9, gy = shy - Math.cos(a * DEG) * 9;
  poleaxe(f, gx, gy, a, side, KNIGHT_REACH);
  f.next();
  f.limb(shx, shy, gx, gy, 2, 1.7, STEEL);
  f.next();
  f.ball(gx, gy, 1.9, 1.9, STEEL);
}
const HELM: Record<string, [Ramp, number]> = { a: [STEEL, 0.08], b: [STEEL, 0.25], c: [STEEL, 0.42], d: [STEEL, 0.6], e: [STEEL, 0.75], f: [STEEL, 0.95], x: [DARK, 0.1], g: [GLOW_R, 0.6] };

export function buildKnightSheet(): SheetBuilder {
  const b = new SheetBuilder(92, 80, 28, 58); // big: the poleaxe swings up over its head and the jab reaches far
  const base = (o: Partial<Pose>): Pose => ({ hx: 28, hy: 60, lean: 4, fl: [12, 8], bl: [-12, 8], fa: [60, 30], ba: [20, 60], ...o });
  /** A side-view frame: poleaxe held level in the front hand (spike `out` px further forward), shield on the back hand. */
  const draw = (q: Pose, out: number, t = 0) => {
    const f = new FormCanvas(92, 80);
    f.clipY = 75;
    const r = figure(f, KNIGHT, q, t);
    poleaxe(f, r.hand[0] + out, r.hand[1], 90, 1);
    f.next();
    f.ball(r.hand[0], r.hand[1], 1.9, 1.8, STEEL); // the gauntlet closed round the haft
    shield(f, r.backHand[0] + 3, r.backHand[1] - 3);
    return f.resolve(CONTOUR);
  };
  // a heavy tread: the whole suit drops onto each step
  b.smooth('walk', 4, ...Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * TAU, s = Math.sin(a), c = Math.cos(a);
    // each knee folds as its leg swings forward and straightens to take the weight
    return draw(base({ lean: 5 + Math.cos(a * 2) * 1.5, fl: [20 * s, 6 + 32 * Math.max(0, c)], bl: [-20 * s, 6 + 32 * Math.max(0, -c)], hy: 60 + s * s * 1.1, fa: [60 + s * 2, 30], ba: [20 - s * 4, 60] }), 0, i / 16);
  }));
  b.add('ready', draw(base({ lean: -7, fa: [50, 50], fl: [25, 15], bl: [-25, 10] }), -8, 0.2));
  b.add('thrust', draw(base({ lean: 14, fa: [88, 0], fl: [32, 12], bl: [-30, 10] }), 6, 0.5), draw(base({ lean: 18, fa: [90, 0], fl: [36, 14], bl: [-34, 10] }), 14, 0.7));
  // the about-face, which is also its wind-up and overhead chop
  b.add('turn', ...KNIGHT_TURN_FRAMES.map(([t, a, side]) => {
    const f = new FormCanvas(92, 80);
    f.clipY = 76;
    knightTurning(f, 28, 60, t, a, side);
    return f.resolve(CONTOUR);
  }));
  return b;
}

// ---------------------------------------------------------------- the drowned

export function buildDrownedSheet(): SheetBuilder {
  const b = new SheetBuilder(48, 52, 24, 32);
  const base = (o: Partial<Pose>): Pose => ({ hx: 22, hy: 36.4, lean: 14, fl: [10, 8], bl: [-10, 8], fa: [40, 30], ba: [20, 30], ...o });
  const draw = (q: Pose, t = 0) => {
    const f = new FormCanvas(48, 52);
    f.clipY = 49;
    const r = figure(f, DROWNED, q, t);
    // water running off its fingers
    const WATER = ramp('#2c6c8c', '#a8e8f8');
    const d = (t * 2) % 1;
    f.next();
    if (d < 0.7) f.dot(r.hand[0] + 1, r.hand[1] + 4 + d * 14, WATER, 0.8);
    return f.resolve(CONTOUR);
  };
  // a waterlogged shamble, arms groping ahead of it
  b.smooth('walk', 3, ...Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * TAU, s = Math.sin(a), c = Math.cos(a);
    return draw(base({ hy: 36.4 + s * s * 0.8, lean: 14 + Math.sin(a - 0.5) * 4, fl: [20 * s, 8 + 22 * Math.max(0, c)], bl: [-20 * s, 8 + 22 * Math.max(0, -c)], fa: [48 - 12 * s, 30], ba: [26 + 12 * s, 34], headDy: Math.max(0, -s) }), i / 12);
  }));
  b.add('leap', draw(base({ hy: 33, lean: 24, fl: [50, 90], bl: [10, 80], fa: [150, 10], ba: [134, 10] }), 0.3));
  b.add('spit', draw(base({ lean: 28, fa: [40, 60], ba: [20, 50], mouth: 1, headDy: 1 }), 0.6));
  return b;
}

// ---------------------------------------------------------------- bat

const FUR = made('fur', '#12081c', '#281638', '#442a56', '#6a4478', '#98689a');
const MEMBRANE = ramp('#1c0818', '#3c122c', '#6a2242', '#9c3c54', '#d0686c');

export function buildBatSheet(): SheetBuilder {
  const b = new SheetBuilder(40, 32, 20, 17);
  /** `w`: the wings' height, 1 = raised, -1 = down; `lag`: how far the wingtips trail the beat. */
  const draw = (w: number, lag: number, open: boolean) => {
    const f = new FormCanvas(40, 32);
    const cx = 20, cy = 17 + w * 1.4;
    for (const s of [-1, 1]) {
      f.bias = s < 0 ? -0.1 : 0;
      // an arm, a wrist, and three long fingers with the skin scalloped between them
      const sh: V = [cx + s * 2, cy - 2], wr: V = [cx + s * 9, cy - 2 - w * 6.5];
      const tip = (deg: number, len: number): V => [wr[0] + s * Math.cos((deg + lag * 40 - w * 34) * DEG) * len, wr[1] + Math.sin((deg + lag * 40 - w * 34) * DEG) * len];
      const t0 = tip(4, 9.5), t1 = tip(52, 9), t2 = tip(96, 8), hem: V = [cx + s * 2.4, cy + 3.5];
      const sag = (a: V, c: V, k: number): V => [(a[0] + c[0]) / 2 + (wr[0] - (a[0] + c[0]) / 2) * k, (a[1] + c[1]) / 2 + (wr[1] - (a[1] + c[1]) / 2) * k];
      f.next();
      const light = (x: number, y: number) => 0.62 - Math.hypot(x - wr[0], y - wr[1]) * 0.035 + (w < 0 ? 0.1 : -0.04);
      f.poly([sh, wr, t0, sag(t0, t1, 0.3), t1, sag(t1, t2, 0.3), t2, sag(t2, hem, 0.25), hem], MEMBRANE, light);
      for (const t of [t1, t2]) f.stroke(wr[0], wr[1], t[0], t[1], MEMBRANE, 0.9);
      f.stroke(sh[0], sh[1], wr[0], wr[1], FUR, 0.75, 1.6);
      f.stroke(wr[0], wr[1], t0[0], t0[1], FUR, 0.85);
      f.dot(wr[0], wr[1] - 1, BONE, 0.9); // a thumb claw
    }
    f.bias = 0;
    f.next();
    f.ball(cx, cy + 0.6, 3.1, 4, FUR);
    f.next();
    f.ball(cx, cy - 2.6, 3, 2.7, FUR);
    for (const s of [-1, 1]) {
      f.poly([[cx + s * 0.6, cy - 4], [cx + s * 3.6, cy - 8.6], [cx + s * 3.4, cy - 2.6]], FUR, s < 0 ? 0.45 : 0.75);
      f.dot(cx + s * 2.2, cy - 5, MEMBRANE, 0.6);
      f.dot(cx + s * 1.4, cy - 3, GLOW_R, 0.6);
      f.stroke(cx + s, cy + 4, cx + s * 1.4, cy + 6, FUR, 0.3); // feet
    }
    if (open) {
      f.stroke(cx - 1, cy - 1, cx + 1, cy - 1, DARK, 0.1);
      f.dot(cx, cy, DARK, 0.1);
    }
    f.dot(cx - 1, cy, BONE, 0.95);
    f.dot(cx + 1, cy, BONE, 0.95);
    return f.resolve({ contour: 0.16 });
  };
  // one beat: a quick stroke down, a slower lift, the wingtips a moment behind
  b.smooth('fly', 3, ...Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * TAU, w = Math.cos(a + 0.5 * Math.sin(a));
    return draw(0.15 + 0.85 * w, Math.sin(a) * 0.9, i > 2 && i < 8);
  }));
  // hanging: wrapped upside-down in its wings
  const f = new FormCanvas(40, 32);
  f.stroke(19, 9, 19, 11, BONE, 0.4);
  f.stroke(21, 9, 21, 11, BONE, 0.7);
  f.next();
  f.ball(20, 16, 4, 6, MEMBRANE);
  f.groove(18, 11, 19, 21, 0.2);
  f.groove(20, 11, 20, 22, -0.25);
  f.groove(22, 11, 21, 21, 0.2);
  f.next();
  f.ball(20, 21, 2.6, 2.2, FUR);
  f.poly([[17.6, 21], [16.6, 25.6], [19.6, 23]], FUR, 0.4);
  f.poly([[22.4, 21], [23.6, 25.6], [20.4, 23]], FUR, 0.7);
  f.dot(19, 21, GLOW_R, 0.6);
  f.dot(21, 21, GLOW_R, 0.6);
  b.add('hang', f.resolve());
  return b;
}

// ---------------------------------------------------------------- wisp

// Fire is not a lit surface: these are drawn at fixed brightnesses, dark at the edge, pale at the core.
const WISP = ramp('#0a2030', '#2c6c8c', '#58b8d8', '#c8f0ff');
const WISP_INK = WISP[0];
/** A tongue of flame: a teardrop from (x, y) rising `h`, its tip pushed `sway` px sideways. */
function flame(f: FormCanvas, x: number, y: number, w: number, h: number, sway: number, lit: number) {
  const pts: V[] = [];
  for (let i = 0; i <= 14; i++) {
    const u = i / 14, a = u * TAU, r = Math.sin(a), up = (1 - Math.cos(a)) / 2; // 0 at the foot, 1 at the tip
    pts.push([x + r * w * (1 - up * 0.62) + sway * up * up, y - up * h]);
  }
  f.poly(pts, WISP, lit);
}
// the skull burning in the middle of it
const WISP_SKULL = ['.lmmml..', 'lmmmmml.', 'mxxmxxm.', 'mxxmxxm.', 'lmmxmml.', '.mxmxm..', '.lxlxl..'];

export function buildWispSheet(): SheetBuilder {
  const b = new SheetBuilder(32, 40, 16, 24);
  b.smooth('float', 3, ...Array.from({ length: 12 }, (_, i) => {
    const f = new FormCanvas(32, 40);
    const a = (i / 12) * TAU, s = Math.sin(a), c = Math.cos(a), y = 31;
    flame(f, 16, y, 7.5, 23 + s, s * 3.5, 0.3);
    flame(f, 11.5, y - 3, 3.4, 13 - c * 2.5, -2 - s * 2, 0.3);
    flame(f, 20.5, y - 3, 3.4, 13 + c * 2.5, 2 + c * 2, 0.3);
    flame(f, 16, y - 1, 5.8, 18 + c, s * 2.8, 0.6);
    f.next();
    f.stamp(WISP_SKULL, { m: [WISP, 0.95], l: [WISP, 0.6], x: [WISP, 0] }, 16, y - 6, 3, 3);
    // sparks lifting off it
    for (let k = 0; k < 3; k++) {
      const u = (i / 12 + k / 3) % 1;
      f.dot(16 + Math.sin(u * 5 + k * 2) * 7, 22 - u * 18, WISP, u < 0.5 ? 0.95 : 0.6);
    }
    return f.resolve({ ink: WISP_INK });
  }));
  // the flames it drips, in its own colors (so palette-swapped variants match): a falling
  // drop, then a small fire burning on the floor (its base on the old frame's bottom row)
  const drop = new FormCanvas(32, 40);
  flame(drop, 16, 27, 3, 8, 0, 0.6);
  drop.dot(16, 25, WISP, 0.95);
  drop.dot(16, 24, WISP, 0.95);
  b.add('drip', drop.resolve({ ink: WISP_INK }));
  b.smooth('flame', 3, ...Array.from({ length: 12 }, (_, i) => {
    const f = new FormCanvas(32, 40);
    f.clipY = 36;
    const a = (i / 12) * TAU, s = Math.sin(a), c = Math.cos(a);
    flame(f, 16, 40, 8, 21 + c * 2, s * 3, 0.3);
    flame(f, 11.5, 39, 3.5, 12 - c * 3, -1.5 + s, 0.3);
    flame(f, 20.5, 39, 3.5, 13 + s * 3, 1.5 - c, 0.3);
    flame(f, 16, 40, 5.4, 16 + s * 2, s * 2, 0.6);
    flame(f, 16, 40, 3, 10 + c, s, 0.95);
    return f.resolve({ outline: false });
  }));
  return b;
}
