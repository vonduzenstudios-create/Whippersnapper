// Where the UI gets dialogue portraits. They are big, finely painted and there are over a
// hundred with the blinks and talking mouths, so each is painted the first time it is wanted,
// by a worker (portrait_worker.ts). `portraitImage` gives a finished one, or null while it is
// still on the easel; `wantPortraits` asks ahead of time.
import { paintPortrait } from './art_portraits';
import { PixelCanvas } from './pixel';

const done = new Map<string, HTMLCanvasElement | null>(); // null: there is no such portrait
const asked = new Set<string>();
let queue: string[] = [];
let worker: Worker | null | undefined; // undefined: not tried yet, null: this browser won't
let busy = '';

function keep(key: string, p: PixelCanvas | null) {
  done.set(key, p && p.toCanvas());
  asked.delete(key);
}
function next() {
  if (busy || !queue.length) return;
  if (worker === undefined) {
    try {
      worker = new Worker(new URL('./portrait_worker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = (e: MessageEvent<{ key: string; w?: number; h?: number; data?: Uint8ClampedArray }>) => {
        const { key, w, h, data } = e.data;
        let p: PixelCanvas | null = null;
        if (data) (p = new PixelCanvas(w!, h!)).data = data;
        keep(key, p);
        busy = '';
        next();
      };
      worker.onerror = () => {
        // no workers here (an old browser, a local file): paint on the main thread instead
        worker = null;
        if (busy) queue.unshift(busy);
        busy = '';
        next();
      };
    } catch {
      worker = null;
    }
  }
  busy = queue.shift()!;
  if (worker) worker.postMessage(busy);
  else
    setTimeout(() => {
      keep(busy, paintPortrait(busy));
      busy = '';
      next();
    }, 30);
}

/** Have these painted, in this order. `urgent` ones go before whatever is already waiting. */
export function wantPortraits(keys: string[], urgent = false) {
  const fresh = keys.filter((k) => !done.has(k) && k !== busy && (urgent || !asked.has(k)));
  if (!fresh.length) return;
  fresh.forEach((k) => asked.add(k));
  queue = urgent ? [...fresh, ...queue.filter((k) => !fresh.includes(k))] : [...queue, ...fresh];
  next();
}
/** A portrait, if it is ready (asks for it if nobody has). */
export function portraitImage(key: string): HTMLCanvasElement | null {
  const c = done.get(key);
  if (c === undefined && !asked.has(key)) wantPortraits([key]);
  return c || null;
}
/** Everything a face needs: itself first, then its talking mouth and its blink. */
export const faceKeys = (key: string) => [key, `${key}_talk`, `${key}_blink`];
