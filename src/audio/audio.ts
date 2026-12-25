// The sound desk: volumes, echo, and playing effects. The effects themselves are painted by
// sfx.ts, the music by songs.ts and instruments.ts; both come out of the Bank ready to play.
import { Bank } from './bank';
import { FIRST, SFX } from './sfx';
import { Space, SPACES } from './mix';

// The volumes are a setting of this browser, not of the save (like the HUD style).
const VOL_KEY = 'noa_volume';
/** Sounds playing at once before the newest quiet ones are dropped. */
const MAX_VOICES = 36;
/** Sounds up to this long may be painted on the spot if they're needed before their turn. */
const RUSH = 0.6;

export interface PlayOpts {
  /** Times the sound's own loudness. */
  gain?: number;
  /** -1 left .. 1 right. Left out, it comes from whoever is acting right now (see AudioEngine.from). */
  pan?: number;
  /** Speed and pitch. */
  rate?: number;
}

export class AudioEngine {
  ctx: AudioContext | null = null;
  bank = new Bank();
  musicBus!: GainNode;
  /** The music's echo, through the music volume (so a slider at 0 silences the echo too). */
  musicVerb!: GainNode;
  musicVol = 0.5;
  sfxVol = 0.5;
  private master!: GainNode;
  private sfxBus!: GainNode;
  private sfxVerb!: GainNode;
  private spaces: Partial<Record<Space, GainNode>> = {};
  private space: Space = 'hall';
  private duckGain!: GainNode;
  private muffler!: BiquadFilterNode;
  private muffled = false;
  private voices = 0;
  private lastPlay: Record<string, number> = {};
  private lastTake: Record<string, number> = {};
  // where the sound of the moment comes from
  private pan = 0;
  private near = 1;

  constructor() {
    try {
      const v = JSON.parse(localStorage.getItem(VOL_KEY) || 'null');
      if (typeof v?.music === 'number') this.musicVol = v.music;
      if (typeof v?.sfx === 'number') this.sfxVol = v.sfx;
    } catch {
      // storage blocked or garbled: keep the defaults
    }
    // start painting straight away: the fight sounds first, the rest behind them
    const keys = (names: string[]) => names.flatMap((n) => Array.from({ length: SFX[n].n || 1 }, (_, i) => `sfx:${n}:${i}`));
    this.bank.want(['space:hall', ...keys(FIRST)]);
    this.bank.want(keys(Object.keys(SFX)));
  }
  private saveVol() {
    try {
      localStorage.setItem(VOL_KEY, JSON.stringify({ music: this.musicVol, sfx: this.sfxVol }));
    } catch {
      // storage blocked: the volumes last until the page closes
    }
  }

  /** Browsers only allow sound after a key or a click, so this runs on the first one. */
  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!AC) return;
    const ctx: AudioContext = new AC({ latencyHint: 'interactive' });
    this.ctx = ctx;
    const gain = (v: number, to?: AudioNode) => {
      const g = ctx.createGain();
      g.gain.value = v;
      if (to) g.connect(to);
      return g;
    };
    // a limiter at the very end catches the biggest hits without squashing everything else
    const limit = ctx.createDynamicsCompressor();
    limit.threshold.value = -7;
    limit.knee.value = 5;
    limit.ratio.value = 14;
    limit.attack.value = 0.002;
    limit.release.value = 0.13;
    limit.connect(ctx.destination);
    const master = (this.master = gain(0.9, limit));
    this.sfxBus = gain(this.sfxVol, master);
    this.sfxVerb = gain(this.sfxVol); // on to the reverb of wherever she is (addSpace)
    // music: volume -> muffler (menus) -> dips under big hits -> master
    this.duckGain = gain(1, master);
    this.muffler = ctx.createBiquadFilter();
    this.muffler.type = 'lowpass';
    this.muffler.frequency.value = 18000;
    this.muffler.Q.value = 0.3;
    const air = ctx.createBiquadFilter(); // take a little edge off so the effects own the top end
    air.type = 'highshelf';
    air.frequency.value = 7000;
    air.gain.value = -3;
    this.muffler.connect(air).connect(this.duckGain);
    this.musicBus = gain(this.musicVol, this.muffler);
    this.musicVerb = gain(this.musicVol);
    this.addSpace('hall');
    this.addSpace(this.space);
  }

  /** Build the echo of a place the first time it's needed. */
  private addSpace(name: Space) {
    const ctx = this.ctx!;
    if (this.spaces[name]) return;
    const send = (this.spaces[name] = ctx.createGain());
    send.gain.value = name === this.space ? 1 : 0;
    this.sfxVerb.connect(send);
    this.bank.want([`space:${name}`], true);
    const plug = () => {
      const s = this.bank.get(`space:${name}`);
      if (!s) return this.bank.whenReady([`space:${name}`], 5000, plug);
      const conv = ctx.createConvolver();
      conv.normalize = false;
      conv.buffer = s.buf;
      send.connect(conv).connect(this.master);
      if (name === 'hall') {
        // the music always plays in the great hall
        const mc = ctx.createConvolver();
        mc.normalize = false;
        mc.buffer = s.buf;
        this.musicVerb.connect(mc).connect(this.muffler);
      }
    };
    plug();
  }

  /** Move to another kind of place: effects echo differently from here on. */
  setSpace(name: Space) {
    if (!SPACES[name] || name === this.space) return;
    this.space = name;
    if (!this.ctx) return;
    this.addSpace(name);
    for (const [k, g] of Object.entries(this.spaces)) g.gain.setTargetAtTime(k === name ? 1 : 0, this.ctx.currentTime, 0.15);
  }

  setMusicVol(v: number) {
    this.musicVol = v;
    this.saveVol();
    if (!this.ctx) return;
    for (const g of [this.musicBus, this.musicVerb]) g.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05);
  }
  setSfxVol(v: number) {
    this.sfxVol = v;
    this.saveVol();
    if (!this.ctx) return;
    for (const g of [this.sfxBus, this.sfxVerb]) g.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05);
  }
  /** Behind a menu the music drops back, as if through a wall. */
  muffle(on: boolean) {
    if (!this.ctx || on === this.muffled) return;
    this.muffled = on;
    this.muffler.frequency.setTargetAtTime(on ? 620 : 18000, this.ctx.currentTime, on ? 0.08 : 0.2);
  }
  /** Dip the music by `amount` (0..1) for a moment and let it swell back. */
  duck(amount: number) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, g = this.duckGain.gain;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(1 - amount, t, 0.008);
    g.setTargetAtTime(1, t + 0.09 + amount * 0.15, 0.22);
  }

  /**
   * Whoever acts next is here on screen: `x` from -1 (left edge) to 1 (right edge), `y` the same
   * from top to bottom, beyond that out of sight. Every sound they make until the next call is placed there. Nothing = the middle.
   */
  from(x = 0, y = 0) {
    const far = Math.max(Math.abs(x), Math.abs(y));
    this.pan = Math.max(-1, Math.min(1, x)) * 0.65;
    this.near = far <= 1 ? 1 : Math.max(0.15, 1 - (far - 1) * 0.75);
  }

  // ------------------------------------------------------------ sound effects

  /** Play an effect. `p` is a pitch (1 = as painted), or a loudness for the few sounds that say so. */
  play(name: string, p = 1, o: PlayOpts = {}) {
    const ctx = this.ctx, def = SFX[name];
    if (!ctx || ctx.state !== 'running' || !def) return;
    const now = ctx.currentTime;
    if (now - (this.lastPlay[name] ?? -1) < (def.gap ?? 0.03)) return; // the same thing twice at once
    let gain = def.vol * (o.gain ?? 1) * (o.pan === undefined ? this.near : 1);
    if (this.voices >= MAX_VOICES && gain < 0.5) return;
    // never the same take twice running
    const n = def.n || 1, take = n > 1 ? ((this.lastTake[name] ?? 0) + 1 + Math.floor(Math.random() * (n - 1))) % n : 0;
    const key = `sfx:${name}:${take}`;
    const snd = this.bank.get(key) || (def.len <= RUSH ? this.bank.now(key) : undefined);
    if (!snd) return this.bank.want([key], true);
    this.lastPlay[name] = now;
    this.lastTake[name] = take;
    let rate = (o.rate ?? 1) * (1 + (Math.random() * 2 - 1) * (def.jit ?? 0));
    if (def.p === 'gain') gain *= 0.3 + 0.7 * p;
    else rate *= p;
    const src = ctx.createBufferSource();
    src.buffer = snd.buf;
    src.playbackRate.value = rate;
    const g = ctx.createGain();
    g.gain.value = gain;
    const pan = ctx.createStereoPanner();
    pan.pan.value = o.pan ?? this.pan;
    src.connect(g).connect(pan).connect(this.sfxBus);
    if (def.verb) {
      const send = ctx.createGain();
      send.gain.value = def.verb;
      pan.connect(send).connect(this.sfxVerb);
    }
    src.start(now);
    this.voices++;
    src.onended = () => {
      this.voices--;
      pan.disconnect();
    };
    if (def.duck) this.duck(def.duck * Math.min(1, this.near * (o.gain ?? 1)));
  }
}
