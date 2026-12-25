// The composer's desk: a small language for writing songs, used by songs.ts.
//
//   melody   'd5:4 e5:2 f5 | g5:16'   note:length in steps (a step is a 16th). A length sticks
//                                     until the next one. '.' rests, '~' holds the last note on.
//                                     '|' ends a bar, and a bar that doesn't add up is an error.
//   chords   'Dm Gm,A7 F/A'           one chord a bar; a comma splits the bar; /X is the bass note.
//   drums    { k: 'x...x...' }        one letter per step (x normal, X hard, o soft), see DRUMS.

export interface Note {
  s: number; // start step
  n: number; // MIDI note
  d: number; // length in steps
  v: number; // 0..1
}
export interface Track {
  id: string;
  inst: string;
  vol: number;
  pan: number;
  rev: number;
  /** 0 = always plays. 1 = joins in only when the fight heats up (Music.setIntensity). */
  layer: number;
  notes: Note[];
}
export interface Song {
  name: string;
  bpm: number;
  bar: number;
  steps: number;
  /** The step the song goes back to after its last one, or -1 to play once and stop. */
  loopFrom: number;
  tracks: Track[];
}
interface ChordAt {
  s: number;
  d: number;
  bass: number; // pitch class
  root: number;
  tones: number[]; // pitch classes, root first
}

const PC: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const QUAL: Record<string, number[]> = { '': [0, 4, 7], m: [0, 3, 7], d: [0, 3, 6], '7': [0, 4, 7, 10], m7: [0, 3, 7, 10], M7: [0, 4, 7, 11], s: [0, 5, 7], '5': [0, 7] };
const pc = (name: string) => (PC[name[0].toLowerCase()] + (name[1] === '#' ? 1 : name[1] === 'b' ? 11 : 0)) % 12;

export function midi(tok: string) {
  const m = /^([a-g])([#b]?)(\d)$/.exec(tok);
  if (!m) throw new Error(`bad note "${tok}"`);
  return 12 * (parseInt(m[3]) + 1) + PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}

export class Score {
  tracks: Track[] = [];
  /** Every chord written so far, for the checks in tools/render_audio.ts. */
  harmony: ChordAt[] = [];
  private bars = 0;
  constructor(public name: string, public bpm: number, public bar = 16) {}

  /** Add a player. `vol` is its place in the mix, `pan` -1 left .. 1 right, `rev` how far back in the hall. */
  add(id: string, inst: string, vol: number, o: { pan?: number; rev?: number; layer?: number } = {}) {
    this.tracks.push({ id, inst, vol, pan: o.pan ?? 0, rev: o.rev ?? 0.25, layer: o.layer ?? 0, notes: [] });
    return this;
  }
  track(id: string) {
    const t = this.tracks.find((x) => x.id === id);
    if (!t) throw new Error(`${this.name}: no player "${id}"`);
    return t;
  }
  private push(id: string, s: number, n: number, d: number, v: number) {
    this.track(id).notes.push({ s, n, d, v });
    this.bars = Math.max(this.bars, Math.ceil((s + 1) / this.bar));
  }

  /** Write a melody from bar `at`, moved by `up` semitones. */
  mel(id: string, at: number, text: string, v = 0.8, up = 0) {
    let s = at * this.bar, d = 4, last: Note | null = null;
    text.split('|').forEach((bar, b) => {
      const s0 = s;
      for (const tok of bar.trim().split(/\s+/).filter(Boolean)) {
        const [name, len] = tok.split(':');
        if (len) d = parseInt(len);
        if (name === '~') {
          if (last) last.d += d;
        } else if (name !== '.') {
          // the start of a bar leans in a little, off-beats step back
          const lean = (s - s0) === 0 ? 1.08 : s % 4 ? 0.88 : 1;
          this.push(id, s, midi(name) + up, d, Math.min(1, v * lean));
          last = this.track(id).notes[this.track(id).notes.length - 1];
        }
        s += d;
      }
      if (s - s0 !== this.bar) throw new Error(`${this.name}/${id}: bar ${at + b} has ${s - s0} steps, not ${this.bar}: "${bar.trim()}"`);
    });
    this.bars = Math.max(this.bars, Math.ceil(s / this.bar));
    return this;
  }

  /** Read a chord line. */
  chords(at: number, prog: string): ChordAt[] {
    const out: ChordAt[] = [];
    prog.trim().split(/\s+/).forEach((cell, b) => {
      const parts = cell.split(','), d = this.bar / parts.length;
      parts.forEach((p, k) => {
        const m = /^([A-G][#b]?)(m7|M7|m|d|7|s|5)?(?:\/([A-G][#b]?))?$/.exec(p);
        if (!m) throw new Error(`${this.name}: bad chord "${p}"`);
        const root = pc(m[1]);
        out.push({ s: (at + b) * this.bar + Math.round(k * d), d, root, bass: m[3] ? pc(m[3]) : root, tones: QUAL[m[2] || ''].map((i) => (root + i) % 12) });
      });
    });
    for (const c of out) if (!this.harmony.some((h) => h.s === c.s)) this.harmony.push(c);
    return out;
  }
  /** A chord's notes stacked upward from `lo`. */
  private stack(c: ChordAt, lo: number, count: number) {
    const out: number[] = [];
    for (let n = lo; out.length < count; n++) if (c.tones.includes(n % 12)) out.push(n);
    return out;
  }

  /** Held chords near note `mid`, each voice moving as little as it can from the last chord. */
  pad(id: string, at: number, prog: string, mid = 'c4', v = 0.6, voices = 3) {
    const m = midi(mid);
    let prev: number[] | null = null;
    for (const c of this.chords(at, prog)) {
      let best: number[] = [], cost = Infinity;
      for (let lo = m - 9; lo <= m + 4; lo++) {
        const st = this.stack(c, lo, voices);
        if (st[0] !== lo) continue;
        const move = prev ? st.reduce((a, n, i) => a + Math.abs(n - prev![i]), 0) : 0;
        const k = move + Math.abs(st.reduce((a, n) => a + n, 0) / voices - m) * 0.6;
        if (k < cost) {
          cost = k;
          best = st;
        }
      }
      prev = best;
      for (const n of best) this.push(id, c.s, n, c.d, v);
    }
    return this;
  }

  /** Broken chords: `pat` picks chord notes counted up from `lo` (0, 1, 2...; '.' rests), spread evenly over each bar. */
  arp(id: string, at: number, prog: string, pat: string, lo = 'c4', v = 0.55, hold = 1) {
    const idx = pat.trim().split(/\s+/), step = this.bar / idx.length;
    const cs = this.chords(at, prog), end = cs[cs.length - 1].s + cs[cs.length - 1].d;
    for (let s = at * this.bar, i = 0; s < end - 0.01; s += step, i++) {
      const k = idx[i % idx.length];
      if (k === '.') continue;
      const c = cs.filter((x) => x.s <= s + 0.01).pop()!;
      const n = this.stack(c, midi(lo), parseInt(k) + 1)[parseInt(k)];
      const over = c.s + c.d >= end ? Infinity : c.s + c.d - s; // don't ring on into the next chord
      this.push(id, s, n, Math.min(step * hold, over), v * (i % idx.length === 0 ? 1.15 : i % 2 ? 0.86 : 1));
    }
    return this;
  }

  /** Bass: per step r root, R root up an octave, f fifth, t third, '-' hold, '.' rest. The pattern repeats each bar. */
  bass(id: string, at: number, prog: string, pat: string, oct = 1, v = 0.8) {
    const toks = pat.trim().split(/\s+/);
    if (toks.length !== this.bar) throw new Error(`${this.name}/${id}: bass pattern has ${toks.length} steps`);
    const cs = this.chords(at, prog), end = cs[cs.length - 1].s + cs[cs.length - 1].d;
    let last: Note | null = null;
    for (let s = at * this.bar; s < end; s++) {
      const t = toks[(s - at * this.bar) % this.bar];
      const c = cs.filter((x) => x.s <= s).pop()!;
      if (t === '-') {
        if (last) last.d++;
        continue;
      }
      last = null;
      if (t === '.') continue;
      const base = 12 * (oct + 1) + c.bass;
      const n = t === 'R' ? base + 12 : t === 'f' ? 12 * (oct + 1) + c.tones[2 % c.tones.length] + (c.tones[2 % c.tones.length] < c.bass ? 12 : 0) : t === 't' ? 12 * (oct + 1) + c.tones[1] + (c.tones[1] < c.bass ? 12 : 0) : base;
      this.push(id, s, n, 1, v * (s % this.bar === 0 ? 1.1 : 1));
      last = this.track(id).notes[this.track(id).notes.length - 1];
    }
    return this;
  }

  /**
   * Rhythm guitars. Per step: x is a palm-muted chug, X opens up and rings until the next letter,
   * '.' leaves whatever is ringing alone, '/' chokes it. Needs players '<id>' (power) and '<id>m' (chug).
   */
  riff(id: string, at: number, prog: string, pat: string, v = 0.8) {
    const p = pat.replace(/\s+/g, '');
    if (p.length % this.bar) throw new Error(`${this.name}/${id}: riff has ${p.length} steps`);
    const cs = this.chords(at, prog), s0 = at * this.bar, end = cs[cs.length - 1].s + cs[cs.length - 1].d;
    let ring: Note | null = null;
    for (let s = s0; s < end; s++) {
      const t = p[(s - s0) % p.length], c = cs.filter((x) => x.s <= s).pop()!;
      let n = 36 + c.bass;
      if (n > 44) n -= 12; // keep it in the low strings, E up to G#
      if (t === '.') {
        if (ring) ring.d++;
        continue;
      }
      ring = null;
      if (t === 'x') this.push(id + 'm', s, n, 1, v * (s % 4 ? 0.8 : 1));
      else if (t === 'X') {
        this.push(id, s, n, 1, v);
        ring = this.track(id).notes[this.track(id).notes.length - 1];
      }
    }
    return this;
  }

  /** Drums: a pattern per letter (see DRUMS in instruments.ts), repeated for `n` bars. Makes the players it needs. */
  drums(at: number, n: number, pats: Record<string, string>, v = 0.85, layer = 0) {
    for (const [k, raw] of Object.entries(pats)) {
      const p = raw.replace(/\s+/g, '');
      if (p.length % this.bar) throw new Error(`${this.name}: drum "${k}" has ${p.length} steps`);
      const id = layer ? `drum:${k}+` : `drum:${k}`;
      if (!this.tracks.some((t) => t.id === id)) this.add(id, `drum:${k}`, 1, { rev: 'kq'.includes(k) ? 0.04 : 'BDAKp'.includes(k) ? 0.45 : 0.14, layer });
      for (let s = 0; s < n * this.bar; s++) {
        const c = p[s % p.length];
        if (c === '.') continue;
        this.push(id, at * this.bar + s, 0, 1, v * (c === 'X' ? 1.15 : c === 'o' ? 0.5 : 0.85));
      }
    }
    return this;
  }

  /** Double a stretch of one player's line on another, `steps` degrees up or down the scale `key` (e.g. 'D minor' = 'd e f g a bb c'). */
  shadow(from: string, to: string, at: number, bars: number, steps: number, key: string, v = 0.7) {
    // worked out at the end, once every chord it has to agree with is known
    this.later.push(() => this.harmonize(from, to, at, bars, steps, key, v));
    return this;
  }
  private later: (() => void)[] = [];
  private harmonize(from: string, to: string, at: number, bars: number, steps: number, key: string, v: number) {
    const scale = key.split(' ').map(pc).sort((a, b) => a - b);
    const lo = at * this.bar, hi = (at + bars) * this.bar;
    for (const n of this.track(from).notes.filter((x) => x.s >= lo && x.s < hi)) {
      // the nearest scale note, then count degrees from there (a raised note keeps its raise)
      let m = n.n, bend = 0;
      if (!scale.includes(m % 12)) {
        m--;
        bend = 1;
      }
      let k = Math.abs(steps);
      const dir = Math.sign(steps);
      while (k > 0) {
        m += dir;
        if (scale.includes(((m % 12) + 12) % 12)) k--;
      }
      const c = this.harmony.filter((h) => h.s <= n.s && h.s + h.d > n.s)[0];
      // on a held note, settle onto the chord rather than rub against it
      if (c && n.d >= 4 && !c.tones.includes(m % 12)) for (const j of [1, -1, 2, -2]) if (c.tones.includes((((m + j) % 12) + 12) % 12)) { m += j; break; }
      this.push(to, n.s, m + (c ? 0 : bend), n.d, v);
    }
  }
  /** Repeat what some players did in `bars` bars from `from` again at `to`. */
  again(ids: string[], from: number, bars: number, to: number, up = 0, v = 1) {
    for (const id of ids) {
      const t = this.track(id), off = (to - from) * this.bar;
      for (const n of t.notes.filter((x) => x.s >= from * this.bar && x.s < (from + bars) * this.bar)) this.push(id, n.s + off, n.n + up, n.d, n.v * v);
    }
    return this;
  }

  /** Done: `bars` long, going back to bar `loop` (-1 = play once). */
  song(loop = 0, bars = this.bars): Song {
    for (const fn of this.later) fn();
    return { name: this.name, bpm: this.bpm, bar: this.bar, steps: bars * this.bar, loopFrom: loop < 0 ? -1 : loop * this.bar, tracks: this.tracks.filter((t) => t.notes.length) };
  }
}
