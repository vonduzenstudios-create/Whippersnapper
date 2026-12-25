// Paints dialogue portraits off the main thread, so a conversation never costs the game a frame.
import { paintPortrait } from './art_portraits';

self.onmessage = (e: MessageEvent<string>) => {
  const p = paintPortrait(e.data);
  (self as any).postMessage(p ? { key: e.data, w: p.w, h: p.h, data: p.data } : { key: e.data }, p ? [p.data.buffer] : []);
};
