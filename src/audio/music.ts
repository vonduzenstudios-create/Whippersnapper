// Plays the songs: a sampler and a step clock. Each note is one painted sample (instruments.ts)
// bent to pitch. What it plays is written in songs.ts.
import type { AudioEngine } from './audio';
import { DRUMS, INSTRUMENTS, mtof, rootOf, takesOf } from './instruments';
import { SONG_LEVEL } from './mix';
import type { Note, Song, Track } from './score';
import { SONGS } from './songs';

/** How far ahead of the clock notes are handed to the browser, in seconds. */
const AHEAD = 0.25;
/** Wait at most this long for a song's first notes to be painted before starting regardless (ms). */
const PATIENCE = 4000;
/** Only the notes in the song's first stretch have to be there to start; the rest arrive while it plays. */
const OPENING = 5; // seconds

interface Player {
  tr: Track;
  /** Notes by step. */
  at: Map<number, Note[]>;
  out: GainNode;
  drum: boolean;
  gain: number;
  release: number;
  ring: boolean;
  takes: number;
  k: number;
}

/** The painted sample a note needs. */
const keyOf = (tr: Track, n: Note, take: number) => (tr.inst.startsWith('drum:') ? `${tr.inst}:${take}` : `note:${tr.inst}:${rootOf(tr.inst, n.n)}:${take}`);

/** Every sample a song needs, in the order it needs them. `before` = only what starts before that second. */
export function samplesOf(song: Song, before = Infinity) {
  const first = new Map<string, number>();
  for (const tr of song.tracks)
    for (const n of tr.notes)
      for (let k = 0; k < takesOf(tr.inst); k++) {
        const key = keyOf(tr, n, k);
        first.set(key, Math.min(first.get(key) ?? Infinity, n.s));
      }
  const step = 15 / song.bpm;
  return [...first].filter(([, s]) => s * step < before).sort((a, b) => a[1] - b[1]).map(([k]) => k);
}

export class Music {
  current = '';
  /** This player's own volume (1 = full). See setVolume. */
  vol = 1;
  private song: Song | null = null;
  private players: Player[] = [];
  private t0 = 0;
  private next = 0;
  private timer: ReturnType<typeof setInterval> | undefined;
  private gain: GainNode | null = null;
  private wet: GainNode | null = null;
  private hot = 0;

  constructor(private a: AudioEngine) {}

  /** Ease this player's volume to `v` (0..1): used to duck the area's song near a save room. */
  setVolume(v: number, ease = 0.4) {
    if (Math.abs(v - this.vol) < 0.01) return;
    this.vol = v;
    const ctx = this.a.ctx;
    if (!ctx) return;
    for (const g of [this.gain, this.wet]) g?.gain.setTargetAtTime(Math.max(0.0001, v), ctx.currentTime, ease);
  }

  /** How fierce the fight is: at 1, the players in a song's second layer join in. */
  setIntensity(v: number) {
    if (v === this.hot) return;
    this.hot = v;
    const ctx = this.a.ctx;
    if (ctx) for (const p of this.players) if (p.tr.layer) p.out.gain.setTargetAtTime(p.tr.layer <= v ? p.tr.vol : 0, ctx.currentTime, 0.5);
  }

  /** Get a song's notes painted ahead of time, so it starts at once when it's called for. */
  prepare(name: string) {
    if (SONGS[name]) this.a.bank.want(samplesOf(SONGS[name](), OPENING * 2));
  }

  play(name: string, fade = 0.6) {
    if (name === this.current) return;
    this.stop(fade);
    this.current = name;
    const ctx = this.a.ctx;
    if (!ctx || !SONGS[name]) return;
    const song = (this.song = SONGS[name]());
    const opening = samplesOf(song, OPENING);
    this.a.bank.want(samplesOf(song), true);
    this.a.bank.whenReady(opening, PATIENCE, () => {
      if (this.song === song) this.start(song);
    });
  }

  private start(song: Song) {
    const ctx = this.a.ctx!, now = ctx.currentTime;
    const v = Math.max(0.0001, this.vol);
    const gain = (this.gain = ctx.createGain()), wet = (this.wet = ctx.createGain());
    gain.gain.value = wet.gain.value = v;
    gain.connect(this.a.musicBus);
    wet.connect(this.a.musicVerb);
    const level = SONG_LEVEL[song.name] ?? 1;
    this.players = song.tracks.map((tr) => {
      const drum = tr.inst.startsWith('drum:');
      const dd = drum ? DRUMS[tr.inst.slice(5)] : undefined, id = drum ? undefined : INSTRUMENTS[tr.inst];
      const out = ctx.createGain(), pan = ctx.createStereoPanner(), send = ctx.createGain();
      out.gain.value = tr.layer <= this.hot ? tr.vol : 0;
      pan.pan.value = dd ? dd.pan ?? 0 : tr.pan;
      send.gain.value = tr.rev;
      out.connect(pan).connect(gain);
      pan.connect(send).connect(wet);
      const at = new Map<number, Note[]>();
      for (const n of tr.notes) at.set(n.s, [...(at.get(n.s) || []), n]);
      return { tr, at, out, drum, gain: (dd || id)!.gain * level, release: id?.release ?? 1, ring: drum || !!id?.ring, takes: takesOf(tr.inst), k: 0 };
    });
    this.t0 = now + 0.06;
    this.next = 0;
    const step = 15 / song.bpm;
    const tick = () => {
      if (this.song !== song) return;
      const t = ctx.currentTime;
      // the page slept (a hidden tab): pick up from here rather than play what was missed all at once
      const missed = Math.floor((t - this.t0) / step);
      if (missed > this.next + 4) this.next = missed;
      while (this.t0 + this.next * step < t + AHEAD) {
        const s = this.next++;
        let local = s;
        if (s >= song.steps) {
          if (song.loopFrom < 0) {
            clearInterval(this.timer);
            return;
          }
          local = song.loopFrom + ((s - song.steps) % (song.steps - song.loopFrom));
        }
        for (const p of this.players) for (const n of p.at.get(local) || []) this.sound(p, n, this.t0 + s * step, n.d * step);
      }
    };
    tick();
    this.timer = setInterval(tick, 50);
  }

  private sound(p: Player, n: Note, at: number, dur: number) {
    const ctx = this.a.ctx!;
    // people never land exactly on the beat, or twice at the same strength
    const t = Math.max(ctx.currentTime, at + (Math.random() - 0.5) * (p.drum ? 0.004 : 0.009));
    const snd = this.a.bank.get(keyOf(p.tr, n, p.k++ % p.takes));
    if (!snd) return;
    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = snd.buf;
    if (!p.drum) src.playbackRate.value = mtof(n.n) / mtof(rootOf(p.tr.inst, n.n));
    if (snd.loop) {
      src.loop = true;
      [src.loopStart, src.loopEnd] = snd.loop;
    }
    g.gain.setValueAtTime(p.gain * Math.pow(n.v, 1.3) * (0.95 + Math.random() * 0.1), t);
    src.connect(g).connect(p.out);
    src.start(t);
    if (!p.ring) {
      g.gain.setTargetAtTime(0, t + dur, p.release / 3);
      src.stop(t + dur + p.release * 2.4);
    }
    src.onended = () => g.disconnect();
  }

  stop(fade = 0.5) {
    clearInterval(this.timer);
    this.song = null;
    this.current = '';
    this.players = [];
    const ctx = this.a.ctx, { gain, wet } = this;
    this.gain = this.wet = null;
    if (!ctx || !gain || !wet) return;
    for (const g of [gain, wet]) {
      g.gain.cancelScheduledValues(ctx.currentTime);
      g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + fade);
    }
    setTimeout(() => {
      gain.disconnect();
      wet.disconnect();
    }, fade * 1000 + 200);
  }
}
