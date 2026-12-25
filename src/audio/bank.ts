import { paint, Painted } from './paint';

export interface Sound {
  buf: AudioBuffer;
  loop?: [number, number];
}

/** Notes kept once painted. A long session through every zone would otherwise hold on to all of them. */
const KEEP_NOTES = 420;

/**
 * Every painted sound, by key (see paint.ts). Ask for one with `want` and it's painted in the
 * background, the most urgent first; `get` returns it once it's there.
 */
export class Bank {
  private sounds = new Map<string, Sound>();
  private queue: string[] = [];
  private asked = new Set<string>();
  private idle: Worker[] = [];
  private workers = 0;
  private timer = 0;
  private waiting: (() => void)[] = [];

  constructor() {
    const n = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 1));
    for (let i = 0; i < n; i++) {
      try {
        const w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
        w.onmessage = (e: MessageEvent<Painted & { key: string }>) => {
          this.keep(e.data.key, e.data);
          this.idle.push(w);
          this.next();
        };
        w.onerror = () => {
          // no workers here (an old browser, a local file): paint on the main thread instead,
          // starting with whatever this one was holding
          if (--this.workers <= 0) {
            this.idle = [];
            this.queue.unshift(...[...this.asked].filter((k) => !this.queue.includes(k)));
            this.next();
          }
        };
        this.idle.push(w);
        this.workers++;
      } catch {
        break;
      }
    }
  }

  private keep(key: string, p: Painted) {
    const buf = new AudioBuffer({ numberOfChannels: p.channels.length, length: p.channels[0].length, sampleRate: p.sr });
    p.channels.forEach((c, i) => buf.copyToChannel(c as Float32Array<ArrayBuffer>, i));
    this.asked.delete(key);
    this.sounds.set(key, { buf, loop: p.loop });
    if (this.sounds.size > KEEP_NOTES) {
      // let go of the note that has gone unused the longest (Maps keep insertion order; see get)
      for (const k of this.sounds.keys())
        if (k.startsWith('note:')) {
          this.sounds.delete(k);
          break;
        }
    }
    const w = this.waiting;
    this.waiting = [];
    for (const fn of w) fn();
  }

  private next() {
    while (this.queue.length && this.idle.length) this.idle.pop()!.postMessage(this.queue.shift()!);
    if (!this.workers && this.queue.length && !this.timer) {
      this.timer = window.setTimeout(() => {
        this.timer = 0;
        const k = this.queue.shift();
        if (k && !this.sounds.has(k)) this.keep(k, paint(k));
        this.next();
      }, 12);
    }
  }

  /** Have these painted. `urgent` ones go to the front of the queue. */
  want(keys: string[], urgent = false) {
    const fresh = keys.filter((k) => !this.sounds.has(k));
    const isNew = fresh.filter((k) => !this.asked.has(k));
    for (const k of isNew) this.asked.add(k);
    if (urgent) {
      const front = new Set(fresh.filter((k) => isNew.includes(k) || this.queue.includes(k)));
      this.queue = [...front, ...this.queue.filter((k) => !front.has(k))];
    } else this.queue.push(...isNew);
    this.next();
  }

  get(key: string) {
    const s = this.sounds.get(key);
    if (s && key.startsWith('note:')) {
      // move it to the young end
      this.sounds.delete(key);
      this.sounds.set(key, s);
    }
    return s;
  }
  /** The sound, painted right now if it has to be. Only for short ones: it holds up the frame. */
  now(key: string) {
    if (!this.sounds.has(key)) this.keep(key, paint(key));
    return this.sounds.get(key)!;
  }

  /** Calls `fn` when all of these are painted, or after `limit` ms anyway. */
  whenReady(keys: string[], limit: number, fn: () => void) {
    const t0 = performance.now();
    let done = false;
    const check = () => {
      if (done) return;
      if (performance.now() - t0 >= limit || keys.every((k) => this.sounds.has(k))) {
        done = true;
        fn();
      } else this.waiting.push(check);
    };
    window.setTimeout(check, limit);
    check();
  }
}
