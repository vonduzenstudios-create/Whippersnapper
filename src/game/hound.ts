// Gnarlfang, the two-headed hound of the Kennel Yards (boss of the Hound Pit).
//   stalk  - walks at you; snaps if you get close (bite)
//   charge - crouches and growls, then bolts across the pit until it slams into a wall
//            and reels, dazed (takes 50% more damage while dazed); masonry rains down
//   leap   - pounces at where you stand; the landing sends shockwaves both ways
//   howl   - below half HP: calls four wild dogs into the pit, two at a time
// It fights first as a flayed, vein-covered brute. When that HP runs out it collapses and the
// music dies as if you'd won (fakeout); then embers stir and it rises as the Cinder Mastiff
// (rise) with a second, shorter HP bar. That form is faster, howls from the start, and adds:
//   spit   - the skull head coughs up a fan of fireballs
// and its wall slams rain fire instead of masonry, and its landings throw burning cinders.
import { Sprite } from '../gfx/view';
import { Ent, HitKind, Boss } from './ent';
import type { Game } from './game';
import { ENEMY } from './data';
import { moveBody } from '../world/room';
import { EnemyShot } from './objects';
import { shockPair, Shockwave } from './enemies_expansion';
import { clamp, rand, sign } from '../core/util';
import { GRAVITY, MAX_FALL } from '../config';

type Pat = 'enter' | 'stalk' | 'bite' | 'charge' | 'stun' | 'leap' | 'howl' | 'spit' | 'fakeout' | 'rise' | 'dying';

/** The middle of the stone post in the Hound Pit (see rooms_expansion.ts): a charge that ends against it dazes it twice as long. */
const POST_X = 31 * 16;

/** The second form's HP, as a fraction of the first form's. */
const CINDER_HP = 0.8;

export class Hound extends Ent implements Boss {
  label = 'GNARLFANG';
  hp: number;
  maxHp: number;
  atk: number;
  phase = 1;
  form = 1; // 1 = flayed, 2 = cinder (after it rises)
  pat: Pat = 'enter';
  pt = 0;
  vx = 0;
  vy = 0;
  onGround = false;
  facing = -1;
  flashT = 0;
  deathT = 0;
  done = false;
  data: any = {};
  get showBar() {
    return this.pat !== 'enter' && this.pat !== 'fakeout' && !this.done; // no bar while it plays dead
  }
  get gone() {
    return this.done;
  }
  constructor(private g: Game, x: number) {
    super();
    const st = ENEMY.hound;
    this.hp = this.maxHp = st.hp;
    this.atk = st.atk;
    this.def = st.def;
    this.touchDmg = st.atk;
    this.hostile = true;
    this.whipTarget = true;
    this.hw = 27; // the redrawn hound is much bulkier than the first one
    this.hh = 22;
    // starts on the floor at the far side from the hero
    const p = g.player;
    this.x = p.x < g.room.W / 2 ? g.room.W - 90 : 90;
    this.y = g.room.H - 32 - this.hh;
    this.facing = p.x < this.x ? -1 : 1;
    void x;
    this.sprite = new Sprite(g.sheets.hound, g.view.sprites, 10);
  }
  get bottom() {
    return this.y + this.hh;
  }
  set(p: Pat) {
    this.pat = p;
    this.pt = 0;
    this.data = {};
  }
  face() {
    this.facing = this.g.player.x < this.x ? -1 : 1;
  }
  /** Pick the next attack. */
  next() {
    const g = this.g, p = g.player;
    const opts: Pat[] = ['charge', 'leap', 'stalk', 'charge', 'leap'];
    if (this.form === 2) opts.push('spit', 'spit');
    let n = opts[Math.floor(Math.random() * opts.length)];
    if (Math.abs(p.x - this.x) < 90 && Math.random() < 0.5) n = 'bite';
    this.set(n);
  }
  update(g: Game) {
    this.pt++;
    if (this.flashT > 0) this.flashT--;
    const p = g.player, A = g.sheets.hound.anims, s = this.sprite!;
    const fast = this.form === 2 ? 1.35 : this.phase === 2 ? 1.25 : 1;
    // every animation is a loop of in-betweens (gfx/art_hound.ts): `every` is game frames per sprite frame
    const loop = (a: number[], every: number, t = g.frame) => a[Math.floor(t / every) % a.length];
    const crouch = loop(A.crouch, 5), howl = loop(A.howl, 5);
    let frame = loop(A.walk, 4);
    switch (this.pat) {
      case 'enter':
        this.vx = 0;
        frame = howl;
        if (this.pt === 20) {
          g.audio.play('howl');
          g.shake(3, 40);
        }
        if (this.pt === 60) g.bossIntro();
        if (this.pt > 110 && this.pt < 170) {
          // prowls toward her, slowly
          this.face();
          this.vx = this.facing * 0.8;
          frame = loop(A.walk, 5, this.pt);
        } else if (this.pt >= 170 && this.pt < 200) {
          frame = crouch;
          if (this.pt === 170) g.audio.play('growl');
        } else if (this.pt >= 200 && this.pt < 230) {
          // both heads snap at the air
          frame = loop(A.bite, 3, this.pt - 200); // a ten-frame snap, three times
          if (this.pt % 10 === 0) g.audio.play('bark');
          if (this.pt === 200) g.shake(2, 20);
        } else if (this.pt >= 230 && this.pt < 260) frame = howl;
        if (this.pt === 260) g.bossTalk();
        if (this.pt > 260) this.set('stalk');
        break;
      case 'stalk':
        this.face();
        this.vx = this.facing * 1.0 * fast;
        frame = loop(A.walk, this.form === 2 ? 3 : 4, this.pt);
        if (Math.abs(p.x - this.x) < 70 && this.pt > 20) this.set('bite');
        else if (this.pt > 90) this.next();
        break;
      case 'bite':
        if (this.pt < 22) {
          this.vx = 0;
          this.face();
          frame = crouch;
          if (this.pt === 1) g.audio.play('growl');
        } else if (this.pt < 32) {
          if (this.pt === 22) g.audio.play('bark');
          this.vx = this.facing * 4.2;
          frame = loop(A.bite, 3, this.pt - 22);
        } else {
          this.vx *= 0.8;
          frame = loop(A.walk, 4);
          if (this.pt > 54) this.next();
        }
        break;
      case 'charge':
        if (this.pt < 40) {
          this.vx = 0;
          this.face();
          frame = crouch;
          if (this.pt === 1) g.audio.play('growl');
          if (this.pt % 6 === 0) g.fx.burst(this.x - this.facing * 20, this.bottom - 2, 'dust', 1, 4);
        } else {
          if (this.pt === 40) g.audio.play('roar');
          this.vx = this.facing * 6 * fast;
          frame = loop(A.charge, 2, this.pt);
          if (this.pt % 3 === 0) g.fx.burst(this.x - this.facing * 24, this.bottom - 3, 'dust', 1, 4);
          // slammed into the wall: reel, and shake masonry loose from the ceiling
          if (this.data.hit || this.pt > 240) {
            g.shake(7, 30);
            g.audio.play('explode');
            // the cinder form brings down burning debris instead of stone
            // (0.19.0: no more rain of masonry.) Into the stone post it is dazed for much longer
            const post = Math.abs(this.x - POST_X) < 70;
            if (post) g.fx.burst(POST_X, this.bottom - 30, 'rock', 6, 14, { speed: 2.5, grav: 0.15, life: 40, rot: 0.3 });
            this.set('stun');
            this.data.long = post;
          }
        }
        break;
      case 'stun':
        this.vx = 0;
        frame = loop(A.stun, 6);
        if (this.pt > (this.data.long ? 170 : 80)) this.next();
        break;
      case 'leap':
        if (this.pt < 18) {
          this.vx = 0;
          this.face();
          frame = crouch;
        } else if (this.pt === 18) {
          this.vy = -8.4;
          this.vx = clamp((p.x - this.x) / 46, -5, 5);
          this.onGround = false;
          g.audio.play('bark');
          frame = loop(A.leap, 3);
        } else if (!this.data.landed) {
          frame = loop(A.leap, 3);
          if (this.onGround) {
            this.data.landed = true;
            this.vx = 0;
            g.shake(5, 20);
            g.audio.play('gate');
            shockPair(g, this.x, this.bottom, 2.4 * fast, 16);
            // the cinder form throws two burning cinders up and out
            if (this.form === 2) for (const d of [-1, 1]) g.spawn(new EnemyShot(g, this.x, this.bottom - 12, d * 2.2, -4, 'fireball', 14, 0.18));
          }
        } else {
          frame = crouch;
          this.data.rest = (this.data.rest || 0) + 1;
          if (this.data.rest > 26) this.next();
        }
        break;
      case 'howl':
        this.vx = 0;
        frame = howl;
        if (this.pt === 1) this.face();
        if (this.pt === 10) {
          g.audio.play('howl');
          g.shake(3, 50);
        }
        // (0.19.0: the howl no longer brings the pack. It is only its change of temper now.)
        if (this.pt === 60 && this.data.scene) g.bossTalk('boss_hound_phase2');
        if (this.pt > 90) this.next();
        break;
      case 'spit': {
        // rear back, then the skull head coughs up two fans of fire aimed at you
        this.vx = 0;
        if (this.pt === 1) {
          this.face();
          g.audio.play('growl');
        }
        frame = this.pt < 26 ? crouch : loop(A.bite, 4, this.pt - 26);
        if (this.pt === 26 || this.pt === 40) {
          g.audio.play('fire');
          const mx = this.x + this.facing * 40, my = this.y - 20;
          const base = Math.atan2(p.y - my, p.x - mx);
          for (const da of [-0.28, 0, 0.28]) {
            const a = base + da + (this.pt === 40 ? 0.14 : 0);
            g.spawn(new EnemyShot(g, mx, my, Math.cos(a) * 2.8, Math.sin(a) * 2.8, 'fireball', 16));
          }
        }
        if (this.pt > 70) this.next();
        break;
      }
      case 'fakeout': {
        // the first form "dies": it slumps, smoulders and goes dark, and the music stops...
        this.vx = 0;
        frame = A.down[0];
        if (this.pt < 90 && this.pt % 10 === 0) {
          g.fx.burst(this.x + rand(-30, 30), this.y + rand(-16, 16), 'burst', 2, 8, { fps: 10 });
          g.audio.play('explode');
          g.shake(3, 8);
        }
        // ...a long silence, then embers stir in the body and something like a heartbeat.
        // That's when the scene starts: she stops, and the camera turns back to it
        if (this.pt === 150) g.bossScene();
        if (this.pt > 150 && this.pt % 12 === 0) g.fx.burst(this.x + rand(-28, 28), this.y + rand(-10, 18), 'spark', 1, 4);
        if (this.pt === 170 || this.pt === 196) {
          g.audio.play('growl');
          g.shake(2, 10);
        }
        if (this.pt === 220) {
          // it rises, burning
          this.form = 2;
          this.phase = 2;
          this.sprite!.setSheet(g.sheets.houndCinder);
          this.maxHp = Math.round(ENEMY.hound.hp * CINDER_HP);
          this.hp = 0;
          g.flashWhite = 16;
          g.shake(8, 50);
          g.audio.play('roar');
          g.fx.burst(this.x, this.y, 'burst', 10, 26, { fps: 10 });
          g.fx.burst(this.x, this.y, 'smoke', 10, 30, { vy: -0.8, fps: 6, life: 70 });
          g.music.play(g.bossSong(), 0.1);
          g.banner = { text: 'Gnarlfang', sub: 'risen from its own ashes', t: 200 };
          this.set('rise');
        }
        break;
      }
      case 'rise':
        // howling while its HP bar fills back up; can't be hurt until it's done
        this.vx = 0;
        frame = howl;
        this.hp = Math.min(this.maxHp, this.hp + this.maxHp / 60);
        if (this.pt % 6 === 0) g.fx.burst(this.x + rand(-30, 30), this.y + rand(-20, 10), 'spark', 1, 4);
        if (this.pt === 1) this.face();
        // its name has had a moment on screen: freeze on the howl, and it has something to say
        if (this.pt === 110) g.bossTalk('boss_hound_revive');
        if (this.pt > 110) {
          this.hostile = true;
          this.whipTarget = true;
          this.set('stalk');
        }
        break;
      case 'dying': {
        this.deathT++;
        this.vx = 0;
        frame = loop(A.stun, 6);
        if (this.deathT % 8 === 0) {
          g.fx.burst(this.x + rand(-26, 26), this.y + rand(-16, 16), 'burst', 2, 8, { fps: 10 });
          g.audio.play('explode');
          g.shake(3, 8);
        }
        s.opacity = Math.max(0, 1 - this.deathT / 150);
        if (this.deathT === 150) {
          g.fx.burst(this.x, this.y, 'smoke', 12, 30, { vy: -0.6, fps: 6, life: 70 });
          g.audio.play('roar');
          g.flashWhite = 16;
          s.visible = false;
          this.done = true;
          this.dead = true; // stops update(), or the death explosions would go on forever
          g.onBossDefeated();
          return;
        }
        break;
      }
    }
    // physics: the hound ignores one-way ledges and always falls to the floor
    if (this.pat !== 'dying' || !this.onGround) {
      this.vy = Math.min(this.vy + GRAVITY, MAX_FALL);
      const r = moveBody(g.room, this, false);
      if (r.hitX && this.pat === 'charge' && this.pt > 40) this.data.hit = true;
    }
    s.setFrame(frame);
    s.place(this.x, this.bottom - 28, this.facing < 0);
    s.flash = this.flashT > 0 ? (this.flashT % 4 < 2 ? 0.9 : 0.4) : 0;
    if (this.pat === 'fakeout') {
      const k = Math.max(0.4, 1 - this.pt / 90); // goes dark like a dead thing
      s.tint(k, k, k);
    } else if (this.form === 1 && this.phase === 2) s.tint(1.25, 0.85, 0.8);
    else s.tint(1, 1, 1);
  }

  onHit(g: Game, dmg: number, fromX: number, crit: boolean, kind: HitKind) {
    if (this.pat === 'dying' || this.pat === 'enter' || this.pat === 'fakeout' || this.pat === 'rise') return;
    const real = this.pat === 'stun' ? Math.round(dmg * 1.5) : dmg;
    this.hp -= real;
    this.flashT = 8;
    g.damageNumber(this.x, this.y - this.hh - 8, real, crit ? '#ffe040' : this.pat === 'stun' ? '#ffb060' : '#ffffff', crit);
    const last = this.hp <= 0 && this.form === 2;
    g.impact.blow({ weight: kind === 'dangle' ? 'tap' : kind !== 'whip' ? 'light' : this.pat === 'stun' || g.player.finisher ? 'heavy' : 'full', mat: 'flesh', crit }, this);
    if (last) g.impact.bossDown(this.x, this.y);
    if (this.phase === 1 && this.hp > 0 && this.hp <= this.maxHp / 2) {
      // half dead, it howls for its pack: a scene, ending on its howl (see 'howl')
      this.phase = 2;
      for (const e of g.ents) if (e instanceof EnemyShot || e instanceof Shockwave) e.dead = true;
      g.bossScene();
      this.set('howl');
      this.data.scene = true;
    }
    if (this.hp <= 0) {
      this.hp = 0;
      // the first death is a lie: it plays dead, then rises in its cinder form
      this.set(this.form === 1 ? 'fakeout' : 'dying');
      this.hostile = false;
      this.whipTarget = false;
      g.music.stop(1.5);
      g.audio.play('roar');
      for (const e of g.ents) if (e instanceof EnemyShot || e instanceof Shockwave) e.dead = true;
    }
  }
}
