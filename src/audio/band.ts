// The engine room shared by the loud songs in songs.ts and songs_vael.ts.
import type { Score } from './score';

/** Drums, bass and twin rhythm guitars: the engine room of the loud songs. */
export function band(s: Score, o: { lead?: number; gtr?: number; bass?: number } = {}) {
  s.add('lead', 'guitar', o.lead ?? 0.34, { rev: 0.35, pan: 0.05 }).add('lead2', 'guitar', (o.lead ?? 0.34) * 0.85, { rev: 0.35, pan: -0.35 });
  for (const [side, pan] of [['L', -0.75], ['R', 0.75]] as [string, number][]) {
    s.add('g' + side, 'power', o.gtr ?? 0.2, { pan, rev: 0.08 }).add('g' + side + 'm', 'chug', (o.gtr ?? 0.2) * 1.15, { pan, rev: 0.05 });
  }
  s.add('bass', 'bass', o.bass ?? 0.36, { rev: 0.03 });
}
export const riffs = (s: Score, at: number, prog: string, pat: string, v = 0.8) => s.riff('gL', at, prog, pat, v).riff('gR', at, prog, pat, v * 0.97);
