// What the background worker does, and what the game does itself if it can't have one: turn a
// request like 'sfx:whip:2' or 'note:violin:62:0' into samples.
import { SR, Svf, makeRng } from './dsp';
import { renderSfx } from './sfx';
import { renderNote } from './instruments';
import { SPACES, Space } from './mix';

export interface Painted {
  channels: Float32Array[];
  sr: number;
  loop?: [number, number];
}

/** The echo of a place: a few distinct reflections, then a wash that loses its brightness as it fades. */
function renderSpace(name: Space): Painted {
  const sp = SPACES[name], n = Math.floor(sp.len * SR), rng = makeRng(name);
  const channels = [0, 1].map((side) => {
    const d = new Float32Array(n), lp = new Svf('lp', 9000, 0.6);
    const start = (sp.early[0] / 1000) * 0.6 * SR;
    for (let i = 0; i < n; i++) {
      if (i % 64 === 0) lp.set(700 + 8300 * Math.exp((-i / SR) * 2.4 * sp.dark), 0.6);
      const x = lp.run(rng() * 2 - 1);
      d[i] = i < start ? 0 : x * Math.exp((-6.5 * i) / n) * Math.min(1, (i - start) / 1500);
    }
    sp.early.forEach((ms, k) => {
      const at = Math.floor(((ms * (side ? 1.07 : 1)) / 1000) * SR);
      for (let j = 0; j < 40 && at + j < n; j++) d[at + j] += (k % 2 ? -1 : 1) * (1.6 / (k + 1)) * Math.exp(-j / 9);
    });
    let e = 0;
    for (const x of d) e += x * x;
    const g = sp.level / Math.sqrt(e);
    return d.map((x) => x * g);
  });
  return { channels, sr: SR };
}

export function paint(key: string): Painted {
  const [kind, name, a, b] = key.split(':');
  if (kind === 'sfx') return { channels: [renderSfx(name, +a)], sr: SR };
  if (kind === 'space') return renderSpace(name as Space);
  const s = kind === 'drum' ? renderNote(`drum:${name}`, 0, +a) : renderNote(name, +a, +b);
  return { channels: [s.d], sr: s.sr, loop: s.loop };
}
