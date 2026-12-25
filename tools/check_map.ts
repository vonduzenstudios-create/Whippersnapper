// Can a whole map be finished? Plays it with a small copy of the hero's physics (hero_model.ts).
//
// From the start it finds every spot the hero can stand on, picks up what she can reach, and
// when that gives her something new (a relic, a lever, a dead boss) it goes on with it. It
// prints each round ("sphere"): what was found and the rooms that opened up. At the end it
// lists the rooms, items and levers that were never reached.
//
// Traps: in every round, each spot she can reach must also lead back to the hub, or to
// something she hasn't picked up yet that lets her out.
//
//   npm run check:vael              the progression of the rebuilt keep, with the trap check
//   npm run check:vael -- <room>    also print that room with the reached standing spots marked
//   npm run check:vael -- --proofs  also play it once more without each relic: what stays shut?
//   npm run check:abbey             the same report for NEW GAME + (no hub, so no trap check)
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { buildRooms, World } from '../src/world/rooms';
import { HeroModel, Abil, Hit, Prog, RELIC, Spot, groundProgs, waterProgs, key } from './hero_model';

const args: string[] = isMainThread ? process.argv.slice(2) : workerData.args;
const world: World = args.includes('--abbey') ? 'abbey' : 'vael';
const defs = buildRooms(world);
/** Somewhere every other place should lead back to. */
const HUB: Spot | null = world === 'vael' ? { room: 'th_1', tx: 28, row: 26 } : null;

type Thing = { id: string; room: string; x: number; y: number; t: string; arg: string };
const things: Thing[] = [];
for (const d of defs) {
  for (const e of d.ents) if ('iRL'.includes(e.t)) things.push({ id: `${d.id}:${e.x},${e.y}`, room: d.id, x: e.x, y: e.y, t: e.t, arg: e.t === 'R' ? 'relic_grapple' : e.arg || '' });
  if (d.boss) things.push({ id: `${d.id}:boss`, room: d.id, x: 0, y: 0, t: 'W', arg: `boss_${d.boss}` });
}

/** The map as explored so far: nodes are standing spots and grapple rings, edges the ways between them. */
class Explorer {
  m = new HeroModel(defs);
  a: Abil = { grapple: false, coil: false, dj: false, slide: false, glide: false, swim: false };
  spots = new Map<string, Spot>();
  rings = new Set<string>();
  edges = new Map<string, Set<string>>();
  private queue: { node: string; progs: 'all' | 'new' }[] = [];
  private gp: Prog[] = [];
  private wp: Prog[] = [];
  private news = new Set<string>(); // the latest relics
  private fresh: Prog[] = []; // the ground programs the latest relic added

  constructor(public start: Spot) {
    this.m.rebuild();
    this.gp = groundProgs(this.a);
    this.wp = waterProgs(this.a);
    this.add(start);
    this.drain();
  }
  private add(s: Spot) {
    const k = key(s);
    if (!this.spots.has(k) && this.m.rooms.has(s.room)) {
      this.spots.set(k, s);
      this.queue.push({ node: k, progs: 'all' });
    }
    return k;
  }
  private take(from: string, hit: Hit) {
    const out = this.edges.get(from)!;
    for (const s of hit.spots) out.add(this.add(s));
    for (const r of new Set(hit.rings)) {
      out.add('ring ' + r);
      if (this.rings.has(r)) continue;
      this.rings.add(r);
      if (this.a.grapple) this.queue.push({ node: 'ring ' + r, progs: 'all' });
    }
  }
  private drain() {
    while (this.queue.length) {
      const { node, progs } = this.queue.pop()!;
      if (!this.edges.has(node)) this.edges.set(node, new Set());
      if (node.startsWith('ring ')) {
        this.take(node, this.m.ringLaunches(node.slice(5), this.a, progs === 'new' ? this.news : undefined));
        continue;
      }
      const q = this.spots.get(node)!;
      for (const r of this.m.rooms.get(q.room)!) {
        if (!this.m.standable(r, q.tx, q.row)) continue;
        const walk = [-1, 1].filter((dx) => q.tx + dx >= 0 && q.tx + dx < r.cols && this.m.standable(r, q.tx + dx, q.row));
        const hit: Hit = { spots: walk.map((dx) => ({ room: q.room, tx: q.tx + dx, row: q.row })), rings: [] };
        // in the middle of a floor every other column is enough (every fourth for double jumps and glides)
        const edge = walk.length < 2;
        if (q.tx % 2 === 0 || edge) {
          const st = this.m.at(r, q);
          const g = progs === 'all' ? this.gp : this.fresh;
          const all = edge || q.tx % 4 === 0;
          for (const p of r.inWater(st.b.x, st.b.y + 4) ? [...this.gp, ...this.wp] : g) if (all || (p.dj < 0 && !p.glide)) this.m.run(st, p, this.a, hit);
        }
        this.take(node, hit);
      }
    }
  }
  /** Go on with new abilities, flags or the ward. Only what they can change is played again. */
  gain(relics: (keyof Abil | 'ward')[], flags: string[]) {
    const old = new Set(this.gp.map((p) => JSON.stringify(p)));
    for (const r of relics) if (r === 'ward') this.m.ward = true;
    else this.a[r] = true;
    for (const f of flags) this.m.flags.add(f);
    this.gp = groundProgs(this.a);
    this.wp = waterProgs(this.a);
    this.fresh = this.gp.filter((p) => !old.has(JSON.stringify(p)));
    const changed = this.m.rebuild();
    const near = new Set(changed); // rooms where all of it must be played again
    const wet = relics.includes('swim');
    for (const d of defs) if (wet && this.m.rooms.get(d.id)![0].water) near.add(d.id);
    for (const id of [...near]) {
      const o = this.m.byId.get(id)!;
      for (const d of defs) if (o.gx <= d.gx + d.w && o.gx + o.w >= d.gx && o.gy <= d.gy + d.h && o.gy + o.h >= d.gy) near.add(d.id);
    }
    for (const [k, s] of this.spots) {
      if (near.has(s.room)) {
        this.edges.delete(k);
        this.queue.push({ node: k, progs: 'all' });
      } else if (this.fresh.length) this.queue.push({ node: k, progs: 'new' });
    }
    this.news = new Set(relics);
    if (this.a.grapple) {
      const first = relics.includes('grapple');
      const helps = relics.some((r) => r === 'coil' || r === 'dj' || r === 'glide');
      for (const r of this.rings)
        if (first || near.has(r.split('#')[0])) this.queue.push({ node: 'ring ' + r, progs: 'all' });
        else if (helps) this.queue.push({ node: 'ring ' + r, progs: 'new' });
    }
    this.drain();
  }
  /** Every node that can get to one of these. */
  leadsTo(goals: string[]) {
    const back = new Map<string, string[]>();
    for (const [from, tos] of this.edges) {
      if (from.startsWith('ring ') && !this.a.grapple) continue;
      for (const to of tos) (back.get(to) ?? back.set(to, []).get(to)!).push(from);
    }
    const seen = new Set(goals), todo = [...goals];
    while (todo.length) for (const f of back.get(todo.pop()!) ?? []) if (!seen.has(f)) seen.add(f), todo.push(f);
    return seen;
  }
  /** The spots a thing can be had from. */
  grabs(t: Thing): string[] {
    if (t.t === 'W') return [...this.spots].filter(([, s]) => s.room === t.room).map(([k]) => k);
    const out: string[] = [];
    // a lever is whipped from up to 4 tiles away, a few rows up or down; items are touched
    const w = t.t === 'L' ? 4 : 1, rows = t.t === 'L' ? [0, 1, 2, 3, 4, 5, 6] : [1, 2];
    for (let dx = -w; dx <= w; dx++) for (const dr of rows) {
      const k = key({ room: t.room, tx: t.x + dx, row: t.y + dr });
      if (this.spots.has(k)) out.push(k);
    }
    return out;
  }
}

/** Rooms with how many of their spots are in the list, like "li_pit(12)". */
const byRoom = (spots: Spot[]) => {
  const n = new Map<string, number>();
  for (const s of spots) n.set(s.room, (n.get(s.room) ?? 0) + 1);
  return [...n].map(([r, c]) => `${r}(${c})`).join(' ');
};

/** Play the map to the end, never picking up `without`. */
function play(without: string, say: (s: string) => void) {
  const startDef = defs.find((d) => d.ents.some((e) => e.t === 'P'))!;
  const p = startDef.ents.find((e) => e.t === 'P')!;
  const ex = new Explorer({ room: startDef.id, tx: p.x, row: p.y + 1 });
  const got = new Set<string>();
  let roomsBefore = new Set<string>();
  for (let sphere = 0; sphere < 30; sphere++) {
    const reached = new Set([...ex.spots.values()].map((s) => s.room));
    say(`\n== sphere ${sphere}: ${Object.entries(ex.a).filter(([, v]) => v).map(([k]) => k).join(' ') || 'no abilities'}${ex.m.ward ? ' ward' : ''}${ex.m.flags.size ? ' | ' + [...ex.m.flags].join(' ') : ''}`);
    say(`   ${reached.size} rooms: +${[...reached].filter((r) => !roomsBefore.has(r)).join(' ')}`);
    roomsBefore = reached;
    const found = things.filter((t) => !got.has(t.id) && t.arg !== without && ex.grabs(t).length);
    say(`   found: ${found.map((t) => `${t.arg}@${t.room}`).join(' ') || '-'}`);
    const news = found.filter((t) => RELIC[t.arg] || t.t === 'L' || t.t === 'W');
    if (HUB) {
      const home = ex.leadsTo([key(HUB)]);
      const lost = [...ex.spots].filter(([k, s]) => !home.has(k) && ex.m.rooms.get(s.room)!.some((r) => ex.m.standable(r, s.tx, s.row))).map(([, s]) => s);
      const freed = ex.leadsTo(news.flatMap((t) => ex.grabs(t)));
      const trapped = lost.filter((s) => !freed.has(key(s)));
      if (lost.length > trapped.length) say(`   no way back yet, but something new to find: ${byRoom(lost.filter((s) => freed.has(key(s))))}`);
      if (trapped.length) say(`   TRAP: ${byRoom(trapped)}  e.g. ${trapped.slice(0, 6).map(key).join(' ')}`);
    }
    for (const t of found) got.add(t.id);
    if (!news.length) break;
    ex.gain(news.filter((t) => RELIC[t.arg]).map((t) => RELIC[t.arg]), news.filter((t) => !RELIC[t.arg]).map((t) => t.arg));
  }
  const missRooms = defs.filter((d) => !roomsBefore.has(d.id)).map((d) => d.id);
  const missThings = things.filter((t) => !got.has(t.id));
  return { ex, missRooms, missThings, reached: roomsBefore.size };
}

const t0 = Date.now();
const secs = () => `${((Date.now() - t0) / 1000).toFixed(0)} s`;
if (!isMainThread) {
  // one proof: the map without one relic
  const relic: string = workerData.relic, log: string[] = [];
  const r = play(relic, (s) => log.push(s));
  const relics = r.missThings.filter((t) => RELIC[t.arg] && t.arg !== relic).map((t) => t.arg);
  const traps = log.filter((s) => s.includes('TRAP'));
  parentPort!.postMessage(`\nwithout ${relic}: ${r.reached}/${defs.length} rooms\n   shut: ${r.missRooms.join(' ')}\n   relics out of reach: ${relics.join(' ') || 'none'}${traps.length ? '\n' + traps.join('\n') : ''}`);
} else {
  if (args.includes('--proofs')) {
    const todo = Object.keys(RELIC);
    const next = (): void => {
      const relic = todo.shift();
      if (!relic) return;
      const w = new Worker(new URL(import.meta.url), { workerData: { relic, args } });
      w.on('message', (s) => console.log(s));
      w.on('error', (e) => console.log(relic, e));
      w.on('exit', next);
    };
    for (let i = 0; i < 3; i++) next();
  }
  const r = play('', console.log);
  console.log(`\n== end: ${r.reached}/${defs.length} rooms reached (${secs()})`);
  if (r.missRooms.length) console.log(`   never entered: ${r.missRooms.join(' ')}`);
  if (r.missThings.length) console.log(`   never reached: ${r.missThings.map((t) => `${t.t === 'L' ? 'lever ' : ''}${t.arg}@${t.id}`).join(' ')}`);
  for (const id of args.filter((x) => !x.startsWith('--'))) {
    const d = r.ex.m.byId.get(id);
    if (!d) {
      console.log(`no room ${id}`);
      continue;
    }
    const g = d.tiles.map((row) => row.split(''));
    for (const s of r.ex.spots.values()) if (s.room === d.id && g[s.row - 1]?.[s.tx] === '.') g[s.row - 1][s.tx] = '·';
    for (const e of d.ents) if (g[e.y]?.[e.x] !== undefined) g[e.y][e.x] = e.t;
    console.log(`\n${d.id} "${d.name}" (${d.gx},${d.gy}) ${d.w}x${d.h}   · = reached standing spot`);
    console.log(g.map((row, y) => String(y).padStart(2) + ' ' + row.join('')).join('\n'));
  }
}
