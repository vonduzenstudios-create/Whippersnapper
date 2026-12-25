// Paints sounds off the main thread, so filling the sound bank never costs the game a frame.
import { paint } from './paint';

self.onmessage = (e: MessageEvent<string>) => {
  const p = paint(e.data);
  (self as any).postMessage({ key: e.data, ...p }, p.channels.map((c) => c.buffer));
};
