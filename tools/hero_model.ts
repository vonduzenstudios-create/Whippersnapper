// A small copy of the hero's physics, for the map checkers (tools/check_map.ts): the real tile
// collision from world/room.ts, the real jump/swim/glide/slide numbers from game/player.ts, and
// a rough model of the grapple ring. `HeroModel` holds one map in one state (its flags, and
// whether the hero has the Ashglass Ward) and answers "from here, where can she land?".
import { RoomDef, gatesOpen } from '../src/world/rooms';
import { Room, moveBody, Body, FURNITURE } from '../src/world/room';
import { TILE, SCREEN_COLS as SC, SCREEN_ROWS as SR, CELL_W, CELL_H, GRAVITY, MAX_FALL } from '../src/config';

// ------------------------------------------------------------------ the hero's numbers
const WALK = 1.65, RUN = 1.5, JUMP_V = -7.1, DJUMP_V = -6.2, SWIM_V = -2.4, FREE_SWIM_V = 2.2;
const GLIDE_FALL = 0.75, GLIDE_MUL = 1.2, SLIDE_V = 4.4, SLIDE_MIN = 1.6;
const SWING_G = GRAVITY * 0.65, SWING_MAX_V = 4.8, HAND_DY = 24;
const LAUNCH_MUL = 1.35, LAUNCH_MAX_X = 4.8, LAUNCH_KICK = 2.2, LAUNCH_UP = 1.2, LAUNCH_MAX_Y = 8.4, SLING_V = 12;
const REACH = 74; // a ring is caught from this far (whip 56 + 22, less a little for aiming)

export type Abil = { grapple: boolean; coil: boolean; dj: boolean; slide: boolean; glide: boolean; swim: boolean };
export const RELIC: Record<string, keyof Abil | 'ward'> = {
  relic_grapple: 'grapple', relic_sinew: 'coil', relic_mantle: 'dj', relic_greaves: 'slide', relic_shroud: 'glide', relic_pearl: 'swim', relic_ward: 'ward',
};


/** A Room whose tile questions are answered from a table (the checker asks millions of them). */
class FastRoom extends Room {
  private solid: Uint8Array;
  private soft: Uint8Array;
  private chars: string[] = [];
  private static PAD = 4;
  constructor(def: RoomDef, outside: (gtx: number, gty: number) => string) {
    super(def, outside);
    const P = FastRoom.PAD, w = this.cols + P * 2, h = this.rows + P * 2;
    this.solid = new Uint8Array(w * h);
    this.soft = new Uint8Array(w * h);
    for (let y = -P; y < this.rows + P; y++)
      for (let x = -P; x < this.cols + P; x++) {
        const i = (y + P) * w + x + P, c = super.tile(x, y);
        this.chars[i] = c;
        this.solid[i] = '#BHGNF'.includes(c) ? 1 : 0;
        this.soft[i] = c === '=' || (FURNITURE.includes(c) && super.tile(x, y - 1) !== c) ? 1 : 0;
      }
  }
  private at(tx: number, ty: number) {
    const P = FastRoom.PAD;
    if (tx < -P || ty < -P || tx >= this.cols + P || ty >= this.rows + P) return -1;
    return (ty + P) * (this.cols + P * 2) + tx + P;
  }
  tile(tx: number, ty: number) {
    const i = this.chars ? this.at(tx, ty) : -1;
    return i < 0 ? super.tile(tx, ty) : this.chars[i];
  }
  solidAt(tx: number, ty: number) {
    const i = this.at(tx, ty);
    return i < 0 ? super.solidAt(tx, ty) : this.solid[i] === 1;
  }
  oneWayAt(tx: number, ty: number) {
    const i = this.at(tx, ty);
    return i < 0 ? super.oneWayAt(tx, ty) : this.soft[i] === 1;
  }
}

// ------------------------------------------------------------------ simulation
export interface Prog {
  jump: boolean; // jump at the start (else: walk off / drop / slide)
  d0: number;
  d1: number;
  k: number; // frame the direction switches from d0 to d1
  run: boolean;
  hold: number; // frames JUMP is held (999 = whole time)
  dj: number; // frame of the double jump (-1 = none)
  glide: boolean;
  swim: number; // in water, press JUMP every this many frames (0 = never)
  up: boolean; // hold UP (Pearl swimming)
  down: boolean; // hold DOWN (Pearl swimming)
  drop: boolean; // Down + Jump through a one-way ledge
  slide: boolean;
}
const P = (o: Partial<Prog>): Prog => ({ jump: true, d0: 0, d1: 0, k: 999, run: false, hold: 999, dj: -1, glide: false, swim: 0, up: false, down: false, drop: false, slide: false, ...o });

export function groundProgs(a: Abil): Prog[] {
  const out: Prog[] = [];
  const switches = (d0: number): [number, number][] => {
    const s: [number, number][] = [[999, d0]];
    for (const k of [6, 12, 20, 28, 36]) for (const d1 of [-1, 0, 1]) if (d1 !== d0) s.push([k, d1]);
    return s;
  };
  for (const d0 of [-1, 0, 1])
    for (const run of d0 ? [false, true] : [false])
      for (const [k, d1] of switches(d0)) {
        out.push(P({ d0, d1, k, run }));
        if (d0 && k === 999) out.push(P({ d0, d1, k, run, hold: 6 }));
        if (a.dj) for (const dj of [12, 22, 32]) out.push(P({ d0, d1, k, run, dj }));
        if (a.glide && d0) out.push(P({ d0, d1, k, run, glide: true, dj: a.dj ? 22 : -1 }));
      }
  // walking off a ledge, steering after a while
  for (const d0 of [-1, 1])
    for (const run of [false, true])
      for (const [k, d1] of [[999, d0], [4, 0], [4, -d0], [10, 0], [10, -d0], [20, -d0]] as [number, number][]) {
        out.push(P({ jump: false, d0, d1, k, run }));
        if (a.dj) out.push(P({ jump: false, d0, d1, k, run, dj: 16 }));
        if (a.glide) out.push(P({ jump: false, d0, d1, k, run, glide: true, hold: 999, dj: -1 }));
      }
  for (const d0 of [-1, 0, 1]) out.push(P({ jump: false, drop: true, d0, d1: d0 }));
  if (a.slide) for (const d0 of [-1, 1]) out.push(P({ jump: false, slide: true, d0, d1: d0 }));
  return out;
}
export function waterProgs(a: Abil): Prog[] {
  const out: Prog[] = [];
  for (const d0 of [-1, 0, 1]) {
    for (const swim of [6, 14]) out.push(P({ jump: true, d0, d1: d0, swim, hold: 999 }));
    out.push(P({ jump: false, d0, d1: d0 }));
    if (a.swim) {
      out.push(P({ jump: false, d0, d1: d0, up: true }));
      out.push(P({ jump: false, d0, d1: d0, down: true }));
      out.push(P({ jump: false, d0, d1: d0, up: true, swim: 10 }));
    }
  }
  if (a.swim && a.slide) for (const d0 of [-1, 1]) out.push(P({ jump: false, slide: true, d0, d1: d0 }));
  return out;
}

/** A spot the hero stands on: room, tile column, floor row. */
export type Spot = { room: string; tx: number; row: number };
export const key = (s: Spot) => `${s.room}:${s.tx},${s.row}`;

export interface Sim {
  room: Room;
  b: Body;
  djumped: boolean;
  launched: boolean;
}
const approach = (v: number, t: number, s: number) => (v < t ? Math.min(v + s, t) : Math.max(v - s, t));

function hurts(r: Room, b: Body) {
  const l = Math.floor((b.x - b.hw) / TILE), rr = Math.floor((b.x + b.hw - 0.01) / TILE);
  const t = Math.floor((b.y - b.hh) / TILE), bt = Math.floor((b.y + b.hh - 0.01) / TILE);
  for (let y = t; y <= bt; y++) for (let x = l; x <= rr; x++) if (r.tile(x, y) === '^') return true;
  return false;
}
function fits(r: Room, x: number, bottom: number, hh: number) {
  const l = Math.floor((x - 6) / TILE), rr = Math.floor((x + 6 - 0.01) / TILE);
  const t = Math.floor((bottom - hh * 2) / TILE), b = Math.floor((bottom - 0.01) / TILE);
  for (let y = t; y <= b; y++) for (let i = l; i <= rr; i++) if (r.blocks(i, y, bottom)) return false;
  return true;
}

export interface Hit {
  spots: Spot[];
  rings: string[];
}
function land(s: Sim, hit: Hit) {
  const b = s.b, row = Math.round((b.y + b.hh) / TILE);
  // on the very edge of a ledge her center is past it: name the column that holds her up
  const cols = [b.x, b.x - b.hw, b.x + b.hw - 0.01].map((x) => Math.floor(x / TILE));
  hit.spots.push({ room: s.room.def.id, tx: cols.find((c) => c >= 0 && c < s.room.cols && s.room.floorAt(c, row)) ?? cols[0], row });
}

/** One map, in one state. */
export class HeroModel {
  byId: Map<string, RoomDef>;
  grid = new Map<string, RoomDef>();
  /** Each room as it stands now. A tidal room comes twice: at high and at low tide. */
  rooms = new Map<string, Room[]>();
  flags = new Set<string>();
  ward = false;
  constructor(public defs: RoomDef[]) {
    this.byId = new Map(defs.map((d) => [d.id, d]));
    for (const d of defs) for (let y = 0; y < d.h; y++) for (let x = 0; x < d.w; x++) this.grid.set(`${d.gx + x},${d.gy + y}`, d);
  }

  /** A tile as the hero meets it: cracked stones count as broken, gates open with their flags. */
  live(d: RoomDef, tx: number, ty: number) {
    const c = d.tiles[ty]?.[tx] ?? '#';
    if (c === 'B' || c === 'N') return '.';
    if (c === 'G') return gatesOpen(d, [...this.flags]) ? '.' : 'G';
    if (c === 'F') return this.ward ? '.' : 'F';
    if (c === '~') return d.drainFlag && this.flags.has(d.drainFlag) ? '.' : '~';
    return c;
  }
  private outside = (gtx: number, gty: number) => {
    const d = this.grid.get(`${Math.floor(gtx / SC)},${Math.floor(gty / SR)}`);
    return d ? this.live(d, gtx - d.gx * SC, gty - d.gy * SR) : '';
  };
  /** Rebuild the rooms after the flags or the ward changed. Returns the ids of rooms that look different now. */
  rebuild(): Set<string> {
    const changed = new Set<string>();
    const tiles = new Map(this.defs.map((d) => [d.id, d.tiles.map((row, y) => [...row].map((_, x) => this.live(d, x, y)).join(''))]));
    for (const d of this.defs) if (this.rooms.get(d.id)?.[0].def.tiles.join() !== tiles.get(d.id)!.join()) changed.add(d.id);
    for (const d of this.defs) {
      // (a room also sees the first tiles of its neighbours)
      const near = [...changed].some((id) => {
        const o = this.byId.get(id)!;
        return o.gx <= d.gx + d.w && o.gx + o.w >= d.gx && o.gy <= d.gy + d.h && o.gy + o.h >= d.gy;
      });
      if (!near) continue;
      const copy: RoomDef = { ...d, tiles: tiles.get(d.id)! };
      const list: Room[] = [new FastRoom(copy, this.outside)];
      if (d.tide) {
        const lo = new FastRoom(copy, this.outside);
        lo.water = lo.tideRect(d.tide.low * TILE + 4);
        list.push(lo);
      }
      this.rooms.set(d.id, list);
    }
    return changed;
  }

  /** Move to the neighbouring room if the body's center left this one. False if there is none. */
  private cross(s: Sim): boolean {
    const r = s.room, b = s.b;
    if (b.x >= 0 && b.x < r.W && b.y >= 0 && b.y < r.H) return true;
    const gx = r.ox + b.x, gy = r.oy + b.y;
    const d = this.grid.get(`${Math.floor(gx / CELL_W)},${Math.floor(gy / CELL_H)}`);
    if (!d) return b.y < 0 && b.x >= 0 && b.x < r.W; // open sky above
    const n = this.rooms.get(d.id)![0];
    s.room = n;
    b.x = gx - n.ox;
    b.y = gy - n.oy;
    return true;
  }
  /**
   * Run one program from a state. Calls back with every ring she passes close to, and returns
   * where she lands (null if she gets hurt, leaves the map or never lands).
   */
  run(start: Sim, p: Prog, a: Abil, hit: Hit, maxF = p.glide ? 700 : 260) {
    const s: Sim = { room: start.room, b: { ...start.b }, djumped: start.djumped, launched: start.launched };
    const b = s.b;
    let state: 'normal' | 'slide' = 'normal', slideT = 0, facing = p.d0 || 1, dropT = 0, airborne = !b.onGround;
    for (let f = 0; f < maxF; f++) {
      const r = s.room;
      const inW = r.inWater(b.x, b.y + 4);
      const free = inW && a.swim;
      const dir = f < p.k ? p.d0 : p.d1;
      if (dir) facing = dir;
      const held = f < p.hold;
      let pressed = (f === 0 && p.jump) || f === p.dj || (p.swim > 0 && inW && f > 0 && f % p.swim === 0);
      if (state === 'slide') {
        const roomy = fits(r, b.x, b.y + b.hh, 18);
        b.vx = approach(b.vx, 0, 0.13);
        slideT++;
        const done = slideT > 20 || Math.abs(b.vx) < SLIDE_MIN || !b.onGround;
        if (done && roomy) {
          state = 'normal';
          b.y -= 18 - b.hh;
          b.hh = 18;
          if (b.onGround) return land(s, hit);
        } else if (done) b.vx = facing * SLIDE_MIN;
      } else {
        if (f === 0 && p.slide && b.onGround && (!inW || free)) {
          state = 'slide';
          b.y += 18 - 7;
          b.hh = 7;
          b.vx = facing * SLIDE_V;
          pressed = false;
        } else if (f === 0 && p.drop) {
          pressed = false;
          dropT = 10;
          b.y += 2;
        } else {
          const glide = a.glide && p.glide && !b.onGround && !inW && held && b.vy > 0;
          const wmul = inW && !free ? 0.6 : 1;
          const target = dir * WALK * (p.run ? RUN : 1) * (glide ? GLIDE_MUL : 1) * wmul;
          if (!b.onGround && Math.abs(b.vx) > Math.max(WALK, Math.abs(target)) + 0.1) b.vx = approach(b.vx, target, dir && Math.sign(dir) !== Math.sign(b.vx) ? 0.12 : 0.035);
          else b.vx = target;
          if (pressed && b.onGround) b.vy = JUMP_V * (inW && !free ? 0.85 : 1);
          else if (pressed && inW && r.water) b.vy = b.y - b.hh <= r.water.y + 6 ? JUMP_V * 1.1 : Math.min(b.vy, SWIM_V * (free ? 1.4 : 1));
          else if (pressed && a.dj && !s.djumped && !inW && !b.onGround) {
            s.djumped = true;
            b.vy = DJUMP_V;
          }
          if (s.launched && (b.vy >= 0 || b.onGround)) s.launched = false;
          if (!held && b.vy < -2.5 && !s.launched) b.vy = -2.5;
          if (free && (p.up || p.down)) b.vy = approach(b.vy, p.up ? -FREE_SWIM_V : FREE_SWIM_V, 0.25);
        }
      }
      let grav = inW ? GRAVITY * 0.55 : GRAVITY, maxFall = inW ? 2.5 : MAX_FALL;
      if (free) {
        grav = GRAVITY * 0.2;
        maxFall = 1.2;
      }
      if (a.glide && p.glide && !b.onGround && !inW && held && b.vy > 0 && state === 'normal') {
        grav = GRAVITY * 0.3;
        maxFall = GLIDE_FALL;
      }
      b.vy = Math.min(b.vy + grav, maxFall);
      const wasGround = b.onGround;
      moveBody(r, b, true, dropT > 0);
      if (dropT > 0) dropT--;
      if (!this.cross(s)) return;
      if (hurts(s.room, b)) return;
      if (!b.onGround) airborne = true;
      for (const [i, rg] of this.ringsOf(s.room.def.id)) if (Math.hypot(b.x - rg.x, b.y - 12 - rg.y) <= REACH) hit.rings.push(`${s.room.def.id}#${i}`);
      if (state === 'normal' && b.onGround && airborne && f > 0) return land(s, hit);
      if (state === 'normal' && b.onGround && !airborne && f > 40) return land(s, hit); // walked, never left the ground
      if (wasGround && !b.onGround) airborne = true;
    }
  }
  private ringCache = new Map<string, { x: number; y: number }[]>();
  ringsOf(id: string): [number, { x: number; y: number }][] {
    let r = this.ringCache.get(id);
    if (!r) {
      r = this.byId.get(id)!.ents.filter((e) => e.t === 'O').map((e) => ({ x: e.x * TILE + 8, y: e.y * TILE + 8 }));
      this.ringCache.set(id, r);
    }
    return [...r.entries()];
  }

  /**
   * Every way off a ring: swing releases at many points of the arc, hops, and (Sinew Coil)
   * slings. With `news`, only what these newly won abilities add.
   */
  ringLaunches(id: string, a: Abil, news?: Set<string>): Hit {
    const [rid, si] = id.split('#');
    const rg = this.ringsOf(rid)[+si][1];
    const room = this.rooms.get(rid)![0];
    const hit: Hit = { spots: [], rings: [] };
    const fly = (x: number, y: number, vx: number, vy: number, launched: boolean, isNew: boolean, fine: boolean) => {
      const b: Body = { x, y, hw: 6, hh: 18, vx, vy, onGround: false };
      if (fits(room, x, y + 18, 18) === false) return;
      for (const d0 of [-1, 0, 1])
        for (const [k, d1] of [[999, d0], [10, 0], [20, -d0], [20, 0]] as [number, number][]) {
          const st: Sim = { room, b, djumped: false, launched };
          const base = { jump: false, d0, d1, k, hold: 999 };
          if (isNew) this.run(st, P(base), a, hit);
          if (!fine) continue;
          if (a.dj && (isNew || news!.has('dj'))) for (const dj of [6, 14, 24, 34]) this.run(st, P({ ...base, dj }), a, hit);
          if (a.glide && (isNew || news!.has('glide'))) this.run(st, P({ ...base, glide: true }), a, hit);
        }
    };
    for (const len of [20, 33, 46])
      for (let deg = -75; deg <= 75; deg += 15) {
        const th = (deg * Math.PI) / 180;
        const v2 = SWING_MAX_V ** 2 - 2 * SWING_G * len * (1 - Math.cos(th));
        const x = rg.x + len * Math.sin(th), y = rg.y + len * Math.cos(th) + HAND_DY;
        for (const v of v2 > 0 ? [Math.sqrt(v2), 0] : [0])
          for (const dir of v ? [-1, 1] : [1]) {
            const fine = deg % 30 === 0 && len !== 33; // the double jump and glide forgive a coarser look
            const vx = dir * v * Math.cos(th), vy = -dir * v * Math.sin(th);
            const sp = Math.hypot(vx, vy);
            // let go
            const lvx = Math.max(-LAUNCH_MAX_X, Math.min(LAUNCH_MAX_X, vx * LAUNCH_MUL));
            let lvy = vy, launched = false;
            if (lvy < 1) {
              lvy = Math.max(Math.min(lvy, 0) - LAUNCH_KICK - sp * LAUNCH_UP * 0.5, -LAUNCH_MAX_Y);
              launched = true;
            }
            fly(x, y, lvx, lvy, launched, !news, fine);
            // hop off with JUMP
            if (sp < 0.5) fly(x, y, vx, -5.2, false, !news, fine);
            else fly(x, y, vx * 1.02 + (vx / sp) * 2.1, vy * 1.02 + (vy / sp) * 2.1 - 2.7, false, !news, fine);
          }
      }
    if (a.coil)
      for (const len of [52, 65, 78])
        for (let deg = -30; deg <= 30; deg += 10) {
          const th = (deg * Math.PI) / 180;
          fly(rg.x + len * Math.sin(th), rg.y + len * Math.cos(th) + HAND_DY, -SLING_V * Math.sin(th), -SLING_V * Math.cos(th), true, !news || news.has('coil'), deg % 20 === 0);
        }
    return hit;
  }

  /** Can she stand here (floor under her, three tiles of headroom, no spikes)? */
  standable(r: Room, tx: number, row: number) {
    if (!r.floorAt(tx, row)) return false;
    for (const y of [row - 1, row - 2, row - 3]) if (r.solidAt(tx, y) || r.tile(tx, y) === '^') return false;
    return true;
  }
  /** Standing still on a spot, ready to run a program. */
  at(r: Room, s: Spot): Sim {
    return { room: r, b: { x: s.tx * TILE + 8, y: s.row * TILE - 18, hw: 6, hh: 18, vx: 0, vy: 0, onGround: true }, djumped: false, launched: false };
  }
}
