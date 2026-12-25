// What a blow feels like. Every hit in the game comes through here, and this decides how long
// the world holds its breath, how hard the camera is knocked, what flies off, what it sounds
// like and how the pad shakes. The damage itself is worked out elsewhere: nothing here changes it.
import type { Game } from './game';
import type { Ent } from './ent';
import type { Sprite } from '../gfx/view';
import { ImpactFx, RGB } from '../gfx/impact_fx';
import { ENEMY, ITEMS } from './data';
import { rand } from '../core/util';

// ------------------------------------------------------------------ what things are made of

export type Material = 'flesh' | 'bone' | 'armor' | 'ghost' | 'ooze' | 'wood' | 'paper' | 'stone' | 'ice';

const hex = (s: string): RGB => {
  const n = parseInt(s.slice(1), 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
interface Look {
  /** The light of the hit. */
  spark: RGB;
  /** Bits knocked off it. */
  bits: RGB[];
  n: number;
  /** How the bits fall (paper drifts, stone drops). */
  grav?: number;
  drag?: number;
  size?: number;
}
const LOOK: Record<Material, Look> = {
  flesh: { spark: hex('#ff9060'), bits: ['#b01828', '#7a0c1c', '#d83040'].map(hex), n: 9, grav: 0.22 },
  bone: { spark: hex('#ffe8b0'), bits: ['#e8dcc0', '#b8a888', '#857058'].map(hex), n: 8, size: 4 },
  armor: { spark: hex('#ffc860'), bits: ['#8890a0', '#565c70'].map(hex), n: 3 },
  ghost: { spark: hex('#80e8ff'), bits: ['#a8f0ff', '#6098e0'].map(hex), n: 8, grav: -0.05, drag: 0.93 },
  ooze: { spark: hex('#c0ff70'), bits: ['#88b838', '#587820', '#b8e060'].map(hex), n: 10, grav: 0.24, size: 4 },
  wood: { spark: hex('#ffd090'), bits: ['#8a5a34', '#5c3a22', '#b88850'].map(hex), n: 9 },
  paper: { spark: hex('#fff0c8'), bits: ['#e8dcb8', '#c8b890', '#f8f0d8'].map(hex), n: 9, grav: 0.04, drag: 0.92, size: 4 },
  stone: { spark: hex('#ffe0a0'), bits: ['#8c8890', '#5e5a68', '#aaa6a8'].map(hex), n: 9, grav: 0.26, size: 4 },
  ice: { spark: hex('#b0f0ff'), bits: ['#c8f4ff', '#80c8f0', '#ffffff'].map(hex), n: 9, size: 4 },
};
/** What each enemy is made of (by id, or by the id of the enemy it's a variant of). Anything not listed is flesh. */
const MADE_OF: Record<string, Material> = {
  skeleton: 'bone', librarian: 'bone', ferryman: 'bone', wyrm: 'bone', reaper: 'bone', yeti3: 'bone',
  knight: 'armor', hookjaw: 'armor', headsman: 'armor', unhelmed: 'armor', warden: 'armor', bellmother: 'armor', colossus: 'armor', colossus2: 'armor', castellan: 'armor', saint: 'armor', baron: 'armor',
  wisp: 'ghost', wraith: 'ghost', caster: 'ghost', duchess: 'ghost', stalker: 'ghost', starreader: 'ghost',
  ooze: 'ooze', grub: 'ooze', spider: 'ooze', moth: 'ooze', devourer: 'ooze', mawtoad: 'ooze',
  tome: 'paper', archivist: 'paper',
  chair: 'wood', marionette: 'wood', miller: 'wood', abbess: 'wood',
  gargoyle: 'stone', gorgon: 'stone', gorgon2: 'stone', serpent: 'stone', skeleton_jade: 'stone',
  crawler: 'ice', mirror: 'ice', knight_glass: 'ice', wisp_prism: 'ice',
};
export const madeOf = (kind: string): Material => MADE_OF[kind] || MADE_OF[ENEMY[kind]?.base || ''] || 'flesh';

/**
 * How heavy a blow is, lightest first:
 *   tap    the dangling chain, a burn
 *   light  a thrown weapon, a chip off a boss
 *   full   a crack of the whip
 *   heavy  the third crack in a row, or a blow into a boss's opening
 *   kill   the one that ends it
 */
export type Weight = 'tap' | 'light' | 'full' | 'heavy' | 'kill';
/** Hit-stop frames, camera knock (px), shake (px, frames), spark count and speed, flash size, thud loudness, pad rumble (0..1, ms). */
const FEEL: Record<Weight, { stop: number; knock: number; shake: [number, number]; sparks: number; speed: number; star: number; thud: number; rumble: [number, number] }> = {
  tap: { stop: 0, knock: 0, shake: [0, 0], sparks: 2, speed: 2.2, star: 6, thud: 0, rumble: [0, 0] },
  light: { stop: 2, knock: 0.8, shake: [0, 0], sparks: 5, speed: 3.6, star: 11, thud: 0.45, rumble: [0.2, 50] },
  full: { stop: 4, knock: 2.2, shake: [1, 7], sparks: 9, speed: 5, star: 17, thud: 0.8, rumble: [0.45, 80] },
  heavy: { stop: 7, knock: 4, shake: [2.2, 12], sparks: 15, speed: 6.6, star: 26, thud: 1.05, rumble: [0.8, 130] },
  kill: { stop: 7, knock: 3.6, shake: [2.4, 14], sparks: 18, speed: 7, star: 28, thud: 1, rumble: [0.9, 160] },
};

export interface Blow {
  weight: Weight;
  mat: Material;
  crit?: boolean;
  /** Where it landed. Left out: where the weapon last touched something (Game.contact). */
  x?: number;
  y?: number;
}

/** A sprite reeling from a blow: it shudders during the hit-stop, then springs back into shape. */
interface Reel {
  s: Sprite;
  x: number;
  sx: number;
  sy: number;
  /** Frames shuddering in the hit-stop, then frames since it was let go. */
  held: number;
  free: number;
  amt: number;
}

export class Impact {
  fx: ImpactFx;
  /** Something answered the last blow by itself (see Game.dealHit, which adds a small tap if not). */
  landed = false;
  private reels: Reel[] = [];
  constructor(private g: Game) {
    this.fx = new ImpactFx(g.view.sprites);
  }

  /** The hero's weapon lands on something. */
  blow(b: Blow, victim?: Ent) {
    const g = this.g, f = FEEL[b.weight], look = LOOK[b.mat], c = g.contact;
    this.landed = true;
    const x = b.x ?? c.x, y = b.y ?? c.y, a = Math.atan2(c.dy, c.dx);
    const crit = !!b.crit, big = b.weight === 'heavy' || b.weight === 'kill';
    const light: RGB = crit ? [1, 0.85, 0.3] : look.spark;

    // light: the flash, a cut through the target, sparks thrown on past it and a few back
    const size = f.star * (crit ? 1.35 : 1);
    this.fx.star(x, y, size, light, big ? 8 : 6);
    if (b.weight !== 'tap') {
      this.fx.slash(x, y, size * 1.5, a + rand(-0.35, 0.35), light, big ? 10 : 7);
      this.fx.sparks(x, y, Math.ceil(f.sparks * 0.35), a + Math.PI, 0.9, f.speed * 0.55, light);
    }
    this.fx.sparks(x, y, f.sparks + (crit ? 8 : 0), a, 0.75, f.speed, light);
    if (big || crit) this.fx.ring(x, y, size * 1.25, light);
    // matter
    if (b.weight !== 'tap') this.fx.chips(x, y, Math.round(look.n * (big ? 1.7 : b.weight === 'full' ? 1 : 0.5)), a - 0.35 * Math.sign(c.dx || 1), 0.9, big ? 4 : 2.8, look.bits, look);
    // her whip's own element
    const h = g.hunter;
    if (c.whip && h.fireWhip) this.fx.sparks(x, y, big ? 12 : 6, -Math.PI / 2, 0.9, 3.2, hex('#ff7020'), -0.03);
    if (c.whip && ITEMS[h.equip.whip]?.frost) this.fx.chips(x, y, big ? 10 : 5, a, 1.4, 2.6, LOOK.ice.bits, { size: 3 });

    // the world stops, the camera is knocked along the blow, the target shudders
    g.hitstop(f.stop + (crit ? 3 : 0));
    g.knock(Math.cos(a) * f.knock * (crit ? 1.4 : 1), Math.sin(a) * f.knock * (crit ? 1.4 : 1));
    if (f.shake[0]) g.shake(f.shake[0] * (crit ? 1.3 : 1), f.shake[1]);
    if (f.rumble[0]) g.input.rumble(Math.min(1, f.rumble[0] * (crit ? 1.3 : 1)) * g.shakeScale, f.rumble[1]);
    if (victim?.sprite && b.weight !== 'tap') this.reel(victim.sprite, big || crit ? 0.2 : 0.12);

    // sound: the body of the blow, what it struck, and a ring on top for the best ones. A run
    // of hits climbs a little in pitch.
    const rate = 1 + 0.05 * g.player.combo;
    if (f.thud) g.audio.play('thud', 1, { gain: f.thud, rate: b.weight === 'light' ? 1.25 : rate });
    g.audio.play(`hit_${b.mat}`, 1, { gain: b.weight === 'tap' ? 0.35 : b.weight === 'light' ? 0.7 : 1, rate });
    if (crit) g.audio.play('crit');
    if (b.weight === 'kill') g.audio.play('kill');
  }

  /** Steel on steel: the blow is turned aside. */
  clank(x: number, y: number, heavy = false) {
    const g = this.g, c = g.contact, a = Math.atan2(c.dy, c.dx) + Math.PI;
    this.landed = true;
    this.fx.star(x, y, heavy ? 18 : 12, LOOK.armor.spark, 6);
    this.fx.sparks(x, y, heavy ? 14 : 8, a, 0.9, heavy ? 5 : 4, LOOK.armor.spark, 0.18);
    g.audio.play('clink');
    g.hitstop(2);
    g.knock(Math.cos(a) * 1.2, Math.sin(a) * 1.2);
  }

  /** An enemy dies: its body is thrown by the blow and burns away. */
  slay(e: Ent, mat: Material, floats: boolean) {
    const g = this.g, c = g.contact, look = LOOK[mat], s = e.sprite;
    const dir = Math.sign(e.x - g.player.x) || c.dx || 1;
    if (s && s.visible) this.fx.husk(s, dir * rand(2.6, 3.4), floats ? -0.6 : -2.2, floats ? 0.02 : 0.24, look.spark);
    this.fx.chips(e.x, e.y, look.n, -Math.PI / 2, 1.5, 3.6, look.bits, { ...look, life: 44 });
    this.fx.sparks(e.x, e.y, 10, -Math.PI / 2, 1.6, 2.6, look.spark, -0.04);
  }

  /** The last blow of a boss fight: a long stop, a white flash and a few seconds of slow motion. */
  bossDown(x: number, y: number) {
    const g = this.g;
    this.fx.star(x, y, 60, [1, 0.9, 0.7], 16);
    this.fx.ring(x, y, 90, [1, 0.9, 0.7], 22);
    this.fx.ring(x, y, 50, [1, 0.6, 0.3], 16);
    this.fx.sparks(x, y, 40, 0, Math.PI, 8, [1, 0.8, 0.4]);
    g.audio.play('kill');
    g.audio.play('crit', 0.7);
    g.hitstop(18);
    g.slowmo(80);
    g.flashWhite = 7;
    g.shake(5, 40);
    g.input.rumble(g.shakeScale, 500);
  }

  /** The hero is hit. `dir` is the way she's knocked. */
  hurt(x: number, y: number, dir: number, share: number) {
    const g = this.g, heavy = share > 0.2, a = Math.atan2(-0.3, dir), red: RGB = [1, 0.25, 0.25];
    this.fx.star(x, y, heavy ? 26 : 18, red, 8);
    this.fx.slash(x, y, heavy ? 34 : 24, a, red, 9);
    this.fx.sparks(x, y, heavy ? 16 : 10, a, 0.8, 5, red);
    this.fx.chips(x, y, 6, a, 0.9, 3, LOOK.flesh.bits);
    g.hitstop(heavy ? 9 : 6);
    g.knock(dir * (heavy ? 5 : 3.5), -1);
    g.shake(heavy ? 4 : 3, 14);
    g.fadeFlash = Math.max(g.fadeFlash, heavy ? 8 : 5);
    g.input.rumble((heavy ? 1 : 0.7) * g.shakeScale, 180);
    g.audio.play('thud', 1, { rate: 0.85 });
  }

  /** Her shield takes it. */
  guard(x: number, y: number, dir: number, solid: boolean) {
    const g = this.g;
    this.fx.star(x, y, solid ? 20 : 13, LOOK.armor.spark, 6);
    this.fx.sparks(x, y, solid ? 14 : 7, dir > 0 ? 0 : Math.PI, 1.1, solid ? 5 : 3.6, LOOK.armor.spark, 0.16);
    if (!solid) return;
    this.fx.ring(x, y, 20, LOOK.armor.spark);
    g.hitstop(5);
    g.knock(-dir * 3, 0);
    g.input.rumble(0.6 * g.shakeScale, 90);
  }

  /** Masonry gives way. */
  rubble(x: number, y: number) {
    const g = this.g, a = Math.atan2(g.contact.dy, g.contact.dx);
    this.fx.star(x, y, 14, LOOK.stone.spark);
    this.fx.chips(x, y, 12, a, 1.5, 3.4, LOOK.stone.bits, { grav: 0.24, size: 5, life: 46 });
    g.hitstop(3);
    g.knock(Math.cos(a) * 2, Math.sin(a) * 2);
    g.input.rumble(0.35 * g.shakeScale, 70);
  }

  private reel(s: Sprite, amt: number) {
    const had = this.reels.find((r) => r.s === s);
    if (had) {
      had.held = had.free = 0;
      had.amt = Math.max(had.amt, amt);
    } else this.reels.push({ s, x: s.mesh.position.x, sx: s.mesh.scale.x, sy: s.mesh.scale.y, held: 0, free: 0, amt });
  }

  /** Once per tick, after everything has moved (or, in a hit-stop, hasn't). */
  update(frozen: boolean) {
    const g = this.g;
    this.fx.update(frozen, (x, y) => g.room.solidPx(x, y));
    for (let i = this.reels.length - 1; i >= 0; i--) {
      const r = this.reels[i], m = r.s.mesh;
      if (!m.parent) {
        this.reels.splice(i, 1); // it died or left with its room
        continue;
      }
      if (frozen) {
        // it shudders in place, harder at first
        if (r.held++ === 0) r.x = m.position.x;
        m.position.x = r.x + (r.held % 2 ? 1 : -1) * Math.max(1, 2.5 - r.held * 0.3);
        m.scale.set(r.sx * (1 - r.amt * 0.6), r.sy * (1 + r.amt * 0.5), 1);
        continue;
      }
      if (g.hitstopT > 0) continue; // struck this very frame: the stop is about to start
      // released: squashed flat, then springs back. Its feet stay where they are.
      const n = ++r.free, q = r.amt * Math.exp(-n * 0.35) * Math.cos(n * 0.9);
      m.scale.set(r.sx * (1 + q), r.sy * (1 - q), 1);
      m.position.y -= (r.sy * q) / 2;
      if (n > 10) {
        m.scale.set(r.sx, r.sy, 1);
        this.reels.splice(i, 1);
      }
    }
  }

  clear() {
    this.reels = [];
    this.fx.clear();
  }
}
