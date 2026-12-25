// Listen to the game's sound without the game: mixes songs and effects into .wav files, and
// checks the music for wrong notes. Uses the same recipes the game plays (src/audio).
//
//   npm run audio                       check every song for clashes and levels
//   npm run audio -- song castle 40     render 40 s of a song to audio_out/castle.wav
//   npm run audio -- sfx whip kill      render effects, one after another
//   npm run audio -- songs 30           render the first 30 s of every song
import fs from 'node:fs';
import { SONGS } from '../src/audio/songs';
import { SFX, renderSfx } from '../src/audio/sfx';
import { DRUMS, INSTRUMENTS, mtof, renderNote, rootOf, takesOf, Sample } from '../src/audio/instruments';
import type { Song, Note, Track } from '../src/audio/score';
import { SONG_LEVEL } from '../src/audio/mix';

const SR = 44100, OUT = 'audio_out';
type Stereo = [Float32Array, Float32Array];

function wav(file: string, [l, r]: Stereo) {
  const n = l.length, b = Buffer.alloc(44 + n * 4);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22);
  b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
  const q = (x: number) => Math.round(Math.max(-1, Math.min(1, x)) * 32767);
  for (let i = 0; i < n; i++) {
    b.writeInt16LE(q(l[i]), 44 + i * 4);
    b.writeInt16LE(q(r[i]), 46 + i * 4);
  }
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(`${OUT}/${file}.wav`, b);
}

/** A stand-in for the game's reverb: four combs and two allpasses a side. */
function reverb(x: Float32Array, out: Stereo, gain: number) {
  out.forEach((o, side) => {
    const y = new Float32Array(x.length);
    for (const len of [1557, 1617, 1491, 1422]) {
      const n = len + side * 23, line = new Float32Array(n);
      let k = 0, lp = 0;
      for (let i = 0; i < x.length; i++) {
        const d = line[k];
        lp += (d - lp) * 0.6;
        line[k] = x[i] + lp * 0.86;
        k = (k + 1) % n;
        y[i] += d * 0.25;
      }
    }
    for (const n of [225, 556]) {
      const line = new Float32Array(n);
      let k = 0;
      for (let i = 0; i < y.length; i++) {
        const d = line[k], v = y[i] + d * 0.5;
        line[k] = v;
        y[i] = d - v * 0.5;
        k = (k + 1) % n;
      }
    }
    for (let i = 0; i < o.length; i++) o[i] += y[i] * gain;
  });
}

const cache = new Map<string, Sample>();
function note(inst: string, root: number, take: number) {
  const k = `${inst}:${root}:${take}`;
  if (!cache.has(k)) cache.set(k, renderNote(inst, root, take));
  return cache.get(k)!;
}

export function mixSong(song: Song, sec: number, layer = 0): { mix: Stereo; stems: Record<string, number> } {
  const N = Math.floor(sec * SR), mix: Stereo = [new Float32Array(N), new Float32Array(N)], send = new Float32Array(N);
  const trim = SONG_LEVEL[song.name] ?? 1, step = 60 / song.bpm / 4, stems: Record<string, number> = {};
  for (const tr of song.tracks) {
    if (tr.layer > layer) continue;
    const drum = tr.inst.startsWith('drum:'), def = drum ? DRUMS[tr.inst.slice(5)] : INSTRUMENTS[tr.inst];
    const pan = drum ? DRUMS[tr.inst.slice(5)].pan || 0 : tr.pan;
    const gl = Math.cos(((pan + 1) * Math.PI) / 4) * 1.414, gr = Math.sin(((pan + 1) * Math.PI) / 4) * 1.414;
    let e = 0, k = 0;
    const play = (n: Note, at: number) => {
      const take = k++ % takesOf(tr.inst), root = drum ? 0 : rootOf(tr.inst, n.n), smp = note(tr.inst, root, take);
      const rate = ((drum ? 1 : mtof(n.n) / mtof(root)) * smp.sr) / SR, i0 = Math.floor(at * SR);
      const hold = n.d * step, d = def as any, ring = drum || d.ring, rel = drum ? 9 : d.release;
      const g = def.gain * tr.vol * Math.pow(n.v, 1.3) * trim;
      let p = 0;
      for (let i = 0; i0 + i < N; i++, p += rate) {
        if (smp.loop && p >= smp.loop[1] * smp.sr) p -= (smp.loop[1] - smp.loop[0]) * smp.sr;
        const j = Math.floor(p);
        if (j + 1 >= smp.d.length) break;
        const t = i / SR;
        let a = g;
        if (!ring && t > hold) a *= Math.exp(-(t - hold) / (rel / 3));
        if (a < 1e-5) break;
        const x = (smp.d[j] + (smp.d[j + 1] - smp.d[j]) * (p - j)) * a;
        mix[0][i0 + i] += x * gl;
        mix[1][i0 + i] += x * gr;
        send[i0 + i] += x * tr.rev;
        e += x * x;
      }
    };
    const notes = [...tr.notes].sort((a, b) => a.s - b.s);
    for (let lap = 0; ; lap++) {
      const off = lap === 0 ? 0 : song.steps + (lap - 1) * (song.steps - song.loopFrom) - song.loopFrom;
      if ((off + (lap ? song.loopFrom : 0)) * step > sec || (lap && song.loopFrom < 0)) break;
      for (const n of notes) if (!lap || n.s >= song.loopFrom) if ((n.s + off) * step < sec) play(n, (n.s + off) * step);
    }
    stems[tr.id] = 10 * Math.log10(e / N + 1e-12);
  }
  reverb(send, mix, 0.55);
  return { mix, stems };
}

/** Notes that rub: a semitone (or its octaves) held against each other long enough to hear as a mistake. */
function clashes(song: Song) {
  const names = ['c', 'c#', 'd', 'eb', 'e', 'f', 'f#', 'g', 'ab', 'a', 'bb', 'b'];
  const nm = (n: number) => names[n % 12] + (Math.floor(n / 12) - 1);
  const all: [Track, Note][] = [];
  const held = (t: Track) => !t.inst.startsWith('drum:') && !['drone', 'timp'].includes(t.inst);
  for (const t of song.tracks) if (held(t)) for (const n of t.notes) all.push([t, n]);
  all.sort((a, b) => a[1].s - b[1].s);
  const seen = new Set<string>();
  for (let i = 0; i < all.length; i++)
    for (let j = i + 1; j < all.length && all[j][1].s < all[i][1].s + all[i][1].d; j++) {
      const [ta, a] = all[i], [tb, b] = all[j];
      const lap = Math.min(a.s + a.d, b.s + b.d) - b.s, iv = Math.abs(a.n - b.n) % 12;
      if ((iv === 1 || iv === 11) && lap >= 4 && ta !== tb) seen.add(`bar ${Math.floor(b.s / song.bar)}+${b.s % song.bar}: ${ta.id} ${nm(a.n)} / ${tb.id} ${nm(b.n)} (${lap})`);
    }
  return [...seen];
}

const db = (x: number) => (20 * Math.log10(Math.max(1e-9, x))).toFixed(1);
function level([l, r]: Stereo) {
  let e = 0, pk = 0;
  for (let i = 0; i < l.length; i++) {
    e += l[i] * l[i] + r[i] * r[i];
    pk = Math.max(pk, Math.abs(l[i]), Math.abs(r[i]));
  }
  return { rms: Math.sqrt(e / l.length / 2), pk };
}

const [cmd, ...args] = process.argv.slice(2);
if (cmd === 'song' || cmd === 'songs') {
  const names = cmd === 'song' ? args[0].split(',') : Object.keys(SONGS), sec = parseFloat(args[cmd === 'song' ? 1 : 0] || '30');
  for (const k of names) {
    const { mix, stems } = mixSong(SONGS[k](), sec, args.includes('hot') ? 1 : 0), v = level(mix);
    wav(k, mix);
    console.log(k.padEnd(11), 'rms', db(v.rms), 'peak', db(v.pk), args.includes('stems') ? stems : '');
  }
} else if (cmd === 'sfx') {
  const names = args.length ? args : Object.keys(SFX), parts: Float32Array[] = [];
  for (const k of names) for (let i = 0; i < Math.min(2, SFX[k].n || 1); i++) parts.push(renderSfx(k, i).map((x) => x * SFX[k].vol), new Float32Array(SR * 0.25));
  const all = new Float32Array(parts.reduce((a, p) => a + p.length, 0));
  let at = 0;
  for (const p of parts) all.set(p, at), (at += p.length);
  wav('sfx', [all, all]);
} else {
  let bad = 0;
  for (const [k, f] of Object.entries(SONGS)) {
    const song = f(), c = clashes(song);
    bad += c.length;
    console.log(`${k}: ${song.steps / song.bar} bars, ${((song.steps * 15) / song.bpm).toFixed(0)} s, ${c.length} clashes`);
    for (const line of c) console.log('  ' + line);
  }
  console.log(bad ? `${bad} clashes to look at (some may be meant)` : 'no clashes');
}
