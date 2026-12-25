// The songs of the rebuilt Vael Keep, one for each of its new areas, written in the little
// language of score.ts.
//
// They are all kin. One tune, the Descent, runs under the whole keep, and every area wears it
// differently. As steps of the scale it goes
//
//     1  5  b6  4  |  5  b3  2  1        (in F# minor: f# c# d b, c# a g# f#)
//
// The Throat tolls it on its bells. The theatre waltzes it, the clock tower runs it through its
// gears, the ramparts blow it as a horn call. On the roofs, straight above the Throat and in the
// same key, it finally climbs. In the Ossuary it does what its name says: every time it comes
// round, it has sunk by another half step.
import { band, riffs } from './band';
import { Score, Song } from './score';

const F_MIN = 'f g ab bb c db eb', A_MIN = 'a b c d e f g', FS_MIN = 'f# g# a b c# d e', BB_MIN = 'bb c db eb f gb ab';

/**
 * A wheel that ignores the bar line: `teeth` is a broken-chord pattern (see Score.arp), one per
 * step, going round at its own length. Two wheels of 5 and 7 teeth take 35 steps to line up again.
 */
function wheel(s: Score, id: string, at: number, prog: string, teeth: string, lo: string, v: number, hold = 1) {
  const t = teeth.split(' ');
  prog.split(' ').forEach((chord, b) => {
    const bar = Array.from({ length: s.bar }, (_, i) => t[(b * s.bar + i) % t.length]);
    s.arp(id, at + b, chord, bar.join(' '), lo, v, hold);
  });
}

/** A drum pattern `len` steps long with only a few hits in it, for sounds that should come round rarely. */
const rare = (len: number, ...hits: number[]) => Array.from({ length: len }, (_, i) => (hits.includes(i) ? 'x' : '.')).join('');

/** The Throat: the shaft everything hangs around. Bells far down, chains, and something counting in its sleep. F# minor. */
function throat(): Song {
  const s = new Score('throat', 60);
  s.add('bell', 'bell', 0.62, { rev: 0.95, pan: -0.1 }).add('cel', 'violin', 0.3, { rev: 0.7, pan: 0.15 }).add('harp', 'harp', 0.36, { rev: 0.75, pan: -0.3 }).add('oo', 'oo', 0.2, { rev: 0.95 });
  s.add('hrn', 'horn', 0.24, { rev: 0.85, pan: 0.2 }).add('cho', 'choir', 0.18, { rev: 0.95 }).add('con', 'contra', 0.28, { rev: 0.5 }).add('drn', 'drone', 0.24, { rev: 0.4 });
  const A = 'F#m Bm F#m/A C#,F#m D A/C# G#d C#', B = 'D A Bm F#m D E C#s C#';
  const descent = 'f#4:8 c#5 | d5:8 b4 | c#5:8 a4 | g#4:8 f#4 | f#4:16 | e4:16 | d4:16 | c#4:16';
  const reply = 'f#4:6 e4:2 d4:8 | e4:12 c#4:4 | d4:8 b3 | c#4:16';
  const hollow = '0 . . 2 . . 4 . . . 3 . . . . .';
  // the sleeper's count goes on under everything; now and then the chains shift
  const count = { D: 'o.......o.......' }, chains = { z: rare(128, 28, 62, 104) };
  s.drums(0, 32, count, 0.5).drums(0, 32, chains, 0.5).drums(0, 32, { B: rare(64, 0) }, 0.45);
  s.pad('drn', 0, 'F#5 B5 F#5 F#5 D5 A5 G#5 C#5', 'f#2', 0.7, 1);
  s.mel('bell', 0, descent, 0.8).arp('harp', 0, A, hollow, 'f#2', 0.5, 4).mel('cel', 4, reply, 0.75);
  // a second time, with the choir somewhere above
  s.mel('bell', 8, descent, 0.8).arp('harp', 8, A, '0 . 1 2 . . 4 . 3 . . 2 . . 1 .', 'f#2', 0.5, 4).pad('oo', 8, A, 'a4', 0.5).bass('con', 8, A, 'r - - - - - - - - - - - - - - -', 1, 0.6);
  s.mel('cel', 8, 'a4:16 | b4:12 f#4:4 | a4:12 f#4:4 | f4:8 a4 | a4:12 f#4:4 | c#5:12 a4:4 | b4:8 d5 | c#5:12 g#4:4', 0.75);
  // B: a glimpse of the lamp at the top
  s.mel('oo', 16, 'a4:12 f#4:4 | c#5:12 e5:4 | d5:8 f#5 | c#5:16 | a5:12 f#5:4 | g#5:12 b5:4 | g#5:8 f#5 | f5:16', 0.95).pad('cho', 16, B, 'f#4', 0.55);
  s.mel('hrn', 20, 'd4:8 a4 | b4:8 e4 | f#4:8 g#4 | g#4:16', 0.75).bass('con', 16, B, 'r - - - - - - - f - - - - - - -', 1, 0.65).arp('harp', 16, B, '0 1 2 3 4 . 3 . 2 . 3 . 1 . . .', 'a2', 0.5, 4);
  // and down again: horns take the tune, the bell keeps only its last word
  s.mel('hrn', 24, descent, 0.85, -12).pad('cho', 24, A, 'a4', 0.6).bass('con', 24, A, 'r - - - - - - - - - - - - - - -', 1, 0.7).arp('harp', 24, A, hollow, 'f#2', 0.5, 4);
  s.mel('cel', 24, 'c#5:16 | f#5:12 d5:4 | e5:8 c#5 | f5:8 c#5 | d5:12 a4:4 | c#5:16 | b4:12 g#4:4 | g#4:16', 0.8).mel('bell', 24, '.:16 | .:8 f#5 | .:16 | .:8 c#5 | .:16 | .:8 e5 | .:16 | .:8 c#5', 0.65);
  s.pad('drn', 24, 'F#5 B5 F#5 F#5 D5 A5 G#5 C#5', 'f#2', 0.7, 1);
  return s.song(0);
}

/**
 * The Marrow Theatre: the pit orchestra plays on without its players. F minor. Three waltz bars
 * and then one that is a beat short, so the dance keeps tripping and never falls.
 */
function theatre(): Song {
  const s = new Score('theatre', 94, 22);
  s.add('brl', 'barrel', 0.4, { rev: 0.45, pan: -0.1 }).add('box', 'box', 0.44, { rev: 0.7, pan: 0.25 }).add('vln', 'violin', 0.32, { rev: 0.5, pan: 0.15 }).add('clar', 'clar', 0.26, { rev: 0.5, pan: -0.3 });
  s.add('piz', 'pizz', 0.36, { rev: 0.35, pan: 0.2 }).add('piz2', 'pizz', 0.32, { rev: 0.35, pan: -0.2 }).add('low', 'pizz', 0.42, { rev: 0.3 }).add('con', 'contra', 0.22, { rev: 0.4 }).add('oo', 'oo', 0.16, { rev: 0.9 }).add('harp', 'harpsi', 0.4, { rev: 0.4, pan: 0.35 });
  const A = 'Fm Db Bbm C Fm Db Gd C7', B = 'Ab Eb Fm Cm Db Ab Bbm C', C = 'Fm C/E Cm/Eb Bb/D Db Fm/C Gd C7';
  const melA = `f4:4 c5 db5:2 c5 ab4:4 g4:2 f4:4 | f5:4 ab5:2 db6:4 ab5:2 f5:4 db5:2 ab4:4 | bb4:4 db5:2 f5:4 bb5:2 ab5:4 f5:2 db5:4 | c5:2 e5 g5 c6:4 bb5:2 g5:4 e5:2 c5:4 |
    ab5:4 g5:2 f5:4 c5:2 ab4:4 c5:2 f5:4 | f5:4 eb5:2 db5:4 ab4:2 f4:4 ab4:2 db5:4 | bb4:4 db5:2 g5:6 bb5:2 g5:4 db5 | c5:4 e5:2 g5:4 bb5:2 c6:6 .:4`;
  const oom = 'r . . . . . f . . . . . r . . . . . f . . .', pah = '. 1 2 . 1 2 . 1 2 . 2', pah2 = '. 2 3 . 2 3 . 2 3 . 3';
  const waltz = (at: number, prog: string, v: number) => s.bass('low', at, prog, oom, 2, v).arp('piz', at, prog, pah, 'f3', v * 0.8).arp('piz2', at, prog, pah2, 'f3', v * 0.8);
  const feet = { j: '..x.x...x.x...x.x...x.', D: 'x.....o.....x.....o...' };
  // A: the barrel organ, then the whole pit with it
  s.mel('brl', 0, melA, 0.85);
  waltz(0, A, 0.7);
  s.drums(0, 8, { D: 'x.....o.....x.....o...' }, 0.5);
  s.mel('brl', 8, melA, 0.85).shadow('brl', 'clar', 8, 8, -2, F_MIN, 0.75);
  waltz(8, A, 0.8);
  s.drums(8, 8, feet, 0.6).drums(15, 1, { c: 'x.....................' }, 0.35);
  s.mel('vln', 8, 'c6:22 | ab5:12 f5:10 | f5:12 bb5:10 | g5:22 | c6:12 ab5:10 | db6:22 | bb5:12 db6:10 | c6:12 bb5:6 g5:4', 0.6);
  // B: the love scene, played a little too sweetly
  s.mel('vln', 16, `c5:6 eb5 ab5 c6:4 | bb5:6 g5 eb5:10 | ab5:6 c6 ab5 f5:4 | g5:12 eb5:6 c5:4 | f5:6 ab5 db6 ab5:4 | c6:6 ab5 eb5:10 | db5:6 f5 bb5 ab5:4 | g5:6 e5 c5:10`, 0.9);
  waltz(16, B, 0.7);
  s.pad('oo', 16, B, 'ab4', 0.6).bass('con', 16, B, 'r - - - - - - - - - - - - - - - - - - - - -', 1, 0.6).arp('harp', 16, B, '0 1 2 3 2 1 2 3 4 3 2', 'ab3', 0.5, 2).drums(16, 8, feet, 0.45);
  // C: the dancer alone on the stage, and the strings that hold her going down, not up
  s.mel('box', 24, `c6:6 ab5 f5 ab5:4 | c6:6 g5 e5:10 | c6:6 g5 eb5 g5:4 | bb5:6 f5 d5:10 | ab5:6 f5 db5 f5:4 | ab5:6 f5 c5:10 | bb5:6 g5 db5 g5:4 | bb5:6 g5 e5:10`, 0.85, 12);
  s.bass('con', 24, C, 'r - - - - - - - - - - - - - - - - - - - - -', 1, 0.7).pad('oo', 24, C, 'c5', 0.45).bass('low', 24, C, 'r . . . . . . . . . . . r . . . . . . . . .', 2, 0.6).drums(24, 8, { q: 'x.....o.....x.....o...' }, 0.4);
  s.mel('clar', 28, 'f4:12 ab4:10 | c5:12 ab4:10 | db5:12 bb4:10 | bb4:12 g4:10', 0.6);
  // curtain call
  s.mel('brl', 32, melA, 0.8, 12).mel('vln', 32, melA, 0.8).shadow('vln', 'clar', 32, 8, -5, F_MIN, 0.8);
  waltz(32, A, 0.9);
  s.bass('con', 32, A, 'r - - - - - - - - - - - r - - - - - - - - -', 1, 0.7).pad('oo', 32, A, 'f4', 0.55).drums(32, 8, { ...feet, r: 'x.....x.....x.....x...' }, 0.7).drums(32, 1, { c: 'x.....................' }, 0.5);
  return s.song(0);
}

/** The Clock Tower: wheels of three, five and seven teeth, and a hero running late. C# minor. */
function clock(): Song {
  const s = new Score('clock', 148);
  s.add('vln', 'violin', 0.34, { rev: 0.45, pan: 0.05 }).add('vln2', 'violin', 0.24, { rev: 0.45, pan: -0.3 }).add('hrn', 'horn', 0.27, { rev: 0.5, pan: -0.15 }).add('stc', 'stacc', 0.26, { rev: 0.3, pan: 0.35 }).add('piz', 'pizz', 0.3, { rev: 0.3, pan: -0.4 });
  s.add('box', 'box', 0.3, { rev: 0.5, pan: 0.5 }).add('bell', 'bell', 0.55, { rev: 0.8, pan: -0.1 }).add('str', 'strings', 0.22, { rev: 0.55 }).add('bass', 'bass', 0.36, { rev: 0.03 }).add('con', 'contra', 0.22, { rev: 0.3 }).add('org', 'organ', 0.13, { rev: 0.5 });
  const A = 'C#m C#m A A F#m F#m G# G#', B = 'E B F#m C#m A E D#d G#';
  const five = '0 . 2 1 .', seven = '0 . . 2 . 1 .', three = '4 . .';
  const melA = `c#5:4 c#5:2 g#5:6 a5:2 g#5 | e5:6 d#5:2 c#5:8 | c#5:4 c#5:2 a5:6 b5:2 a5 | e5:6 c#5:2 a4:4 c#5 |
    f#5:4 f#5:2 a5:6 g#5:2 f#5 | c#6:6 a5:2 f#5:4 a5 | g#5:4 g#5:2 c6:6 d#6:2 c6 | g#5:4 d#5 c5 d#5`;
  const tick = { q: 'x.o.x.o.x.o.x.o.' }, run = { k: 'x..x..x.x..x..x.', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' };
  // 0: the works start up, one wheel at a time
  s.drums(0, 48, tick, 0.75);
  wheel(s, 'piz', 0, A, seven, 'c#3', 0.7);
  wheel(s, 'stc', 2, 'A A F#m F#m G# G#', five, 'c#4', 0.6);
  wheel(s, 'box', 4, 'F#m F#m G# G#', three, 'c#5', 0.55);
  s.mel('bell', 0, 'c#4:16 | .:16 | .:16 | .:16 | c#4:16 | .:16 | .:16 | .:16', 0.8).drums(4, 3, { k: 'x.......x.......' }, 0.7).drums(6, 2, { A: 'x...............' }, 0.5).drums(7, 1, { s: '....x...x.x.xxxx', k: 'x...x...x...x...' });
  // A, twice
  for (const at of [8, 16]) {
    s.mel('vln', at, melA, 0.88).bass('bass', at, A, 'r . . r . . r . r . . r . . R .');
    wheel(s, 'stc', at, A, five, 'c#4', 0.6);
    wheel(s, 'piz', at, A, seven, 'c#3', 0.7);
    s.drums(at, 7, run).drums(at, 1, { c: 'x...............' }, 0.7).drums(at + 7, 1, { k: 'x..x..x.x...x...', s: '....x...x.xxxxxx' });
  }
  s.shadow('vln', 'vln2', 16, 8, -2, 'c# d# e f# g# a b', 0.8).pad('str', 16, A, 'e4', 0.6);
  wheel(s, 'box', 16, A, three, 'c#5', 0.5);
  // B: a long line out over the machinery
  s.mel('vln', 24, 'g#5:12 b5:4 | f#5:12 d#5:4 | a5:8 c#6 | g#5:16 | e5:8 c#6 | b5:12 g#5:4 | a5:8 f#5 | g#5:4 c6 d#6:8', 0.92).mel('hrn', 24, 'b4:8 e5 | d#5:12 b4:4 | c#5:8 f#5 | e5:12 c#5:4 | c#5:8 e5 | g#4:8 b4 | f#4:8 a4 | c5:8 g#4', 0.8);
  s.pad('str', 24, B, 'g#4', 0.7).pad('org', 24, B, 'e4', 0.6).bass('bass', 24, B, 'r . r . r . f . r . r . f . R .').drums(24, 7, { k: 'x...x...x...x...', s: '....x.......x..o', r: 'x.x.x.x.x.x.x.x.' }).drums(24, 1, { c: 'x...............' }, 0.7).drums(31, 1, { k: 'x...x...x...x...', t: 'x.x.............', m: '....x.x.........', f: '........x.x.x.x.' });
  wheel(s, 'stc', 24, B, five, 'b3', 0.6);
  // both at once
  s.mel('vln', 32, melA, 0.92, 12).mel('hrn', 32, melA, 0.85).pad('str', 32, A, 'e5', 0.7).pad('org', 32, A, 'e4', 0.65).bass('bass', 32, A, 'r . r r . r r . r . r r . r R .');
  wheel(s, 'stc', 32, A, five, 'c#4', 0.65);
  wheel(s, 'piz', 32, A, seven, 'c#3', 0.7);
  s.drums(32, 7, { ...run, A: 'x...............' }).drums(32, 1, { c: 'x...............' }).drums(36, 1, { c: 'x...............' }, 0.8).drums(39, 1, { s: 'x...x...x.x.xxxx', k: 'x...x...x...x...' });
  // the clock strikes, and for eight bars nothing in the tower moves but the ticking
  s.mel('bell', 40, 'c#4:8 g#4 | a4:8 f#4 | g#4:8 e4 | d#4:8 c#4 | c#4:16 | .:16 | g#4:16 | .:16', 0.9).pad('con', 40, 'C#m F#m C#m G#,C#m A F#m G# G#', 'c#3', 0.7, 1).pad('str', 44, 'A F#m G# G#', 'e4', 0.5).drums(40, 1, { c: 'x...............', B: 'x...............' }, 0.7);
  wheel(s, 'piz', 46, 'G# G#', seven, 'c3', 0.6);
  return s.song(0);
}

/**
 * The Glasshouse: moonlight, wet leaves, and a sweetness that has begun to turn (every
 * second bar the bass leans a half step off the tune, on purpose). Eb minor, rocking in six.
 */
function glasshouse(): Song {
  const s = new Score('glasshouse', 86, 12);
  s.add('flt', 'flute', 0.32, { rev: 0.6, pan: 0.1 }).add('gls', 'glass', 0.2, { rev: 0.85 }).add('harp', 'harp', 0.32, { rev: 0.6, pan: -0.25 }).add('clar', 'clar', 0.24, { rev: 0.5, pan: 0.3 }).add('vln', 'violin', 0.28, { rev: 0.65, pan: -0.1 });
  s.add('con', 'contra', 0.22, { rev: 0.4 }).add('oo', 'oo', 0.18, { rev: 0.9 }).add('box', 'box', 0.32, { rev: 0.85, pan: 0.45 }).add('piz', 'pizz', 0.38, { rev: 0.4, pan: 0.3 });
  const A = 'Ebm Ebm/B Abm Bb Ebm Ebm/B Fd Bb7', B = 'Gb D Gb D B G B Bb';
  const melA = `eb5:6 bb5:4 cb6:2 | bb5:4 gb5:2 eb5:6 | ab5:6 cb6:4 ab5:2 | f5:4 d5:2 bb4:6 | eb5:6 bb5:4 db6:2 | bb5:4 gb5:2 eb5:4 gb5:2 | f5:6 ab5:4 b5:2 | bb5:4 ab5:2 d5:6`;
  const leaves = '0 1 2 3 4 5 4 3 2 3 2 1', rock = 'r - - - - - f - - - - -';
  // the harp never stops: rain finding its way down through the panes
  s.arp('harp', 0, `${A} ${A}`, leaves, 'eb3', 0.5, 4).pad('gls', 0, A, 'bb4', 0.6).mel('flt', 0, melA, 0.85).drums(0, 40, { p: rare(60, 31) }, 0.6);
  // the vine: a clarinet creeping up behind the flute
  s.mel('flt', 8, melA, 0.85).pad('gls', 8, A, 'bb4', 0.55).bass('con', 8, A, rock, 1, 0.6);
  s.mel('clar', 8, `bb3:2 d4 eb4 gb4:6 | b3:2 eb4 f4 gb4:6 | ab4:2 bb4 b4 eb4:6 | d4:2 e4 f4 bb4:6 | gb4:2 f4 eb4 bb3:6 | b3:2 d4 eb4 gb4:6 | ab4:2 g4 ab4 b4:6 | ab4:2 f4 d4 bb3:6`, 0.75);
  // B: the moon comes out. Each chord is far from the last and shares one note with it
  s.pad('oo', 16, `${B} ${B}`, 'gb4', 0.65).arp('harp', 16, `${B} ${B}`, '0 2 1 3 2 4 3 5 4 3 2 1', 'gb3', 0.45, 4).bass('con', 16, `${B} ${B}`, 'r - - - - - - - - - - -', 1, 0.6).arp('box', 16, `${B} ${B}`, '. . . . 3 . . . . 4 . .', 'gb5', 0.5);
  s.mel('vln', 16, `gb5:6 bb5:4 db6:2 | d6:4 a5:2 gb5:6 | gb5:6 db6:4 bb5:2 | a5:4 d5:2 gb5:6 | gb5:6 b5:4 eb6:2 | d6:4 b5:2 g5:6 | b5:4 gb5:2 eb5:6 | d5:4 f5:2 bb5:6`, 0.85);
  s.mel('flt', 24, `db6:6 gb6:4 f6:2 | gb6:4 d6:2 a5:6 | bb5:6 gb5:4 db6:2 | d6:4 gb5:2 a5:6 | eb6:6 gb6:4 eb6:2 | d6:4 g5:2 b5:6 | gb5:4 b5:2 eb6:6 | f6:4 d6:2 bb5:6`, 0.8).mel('clar', 24, 'bb4:12 | a4:12 | db5:12 | d5:6 a4 | b4:12 | b4:6 g4 | gb4:12 | f4:12', 0.65);
  // home, and now everything in the beds is awake
  s.mel('flt', 32, melA, 0.85, 12).mel('vln', 32, melA, 0.75).pad('gls', 32, A, 'bb4', 0.6).pad('oo', 32, A, 'eb4', 0.6).arp('harp', 32, A, leaves, 'eb3', 0.5, 4).bass('con', 32, A, rock, 1, 0.7).arp('piz', 32, A, '0 . . 2 . 1 0 . 2 . 3 .', 'eb3', 0.6);
  return s.song(0);
}

/** The Observatory: bells for the fixed stars, and three orbits that never line up twice. G# minor. */
function observatory(): Song {
  const s = new Score('observatory', 84);
  s.add('bell', 'bell', 0.52, { rev: 0.95, pan: -0.15 }).add('box', 'box', 0.36, { rev: 0.85, pan: 0.45 }).add('harp', 'harp', 0.36, { rev: 0.7, pan: -0.4 }).add('pno', 'piano', 0.42, { rev: 0.7, pan: 0.1 }).add('gls', 'glass', 0.2, { rev: 0.95 });
  s.add('vln', 'violin', 0.28, { rev: 0.8 }).add('oo', 'oo', 0.17, { rev: 0.95 }).add('con', 'contra', 0.22, { rev: 0.6 }).add('drn', 'drone', 0.16, { rev: 0.5 });
  const A = 'G#m E,C#m G#m/B F#,G#m E B/D# C#m D#', B = 'E F# G#m B E F# D#s D#';
  const melA = 'g#4:8 d#5 | e5:8 c#5 | d#5:8 b4 | a#4:8 g#4 | b4:8 e5 | f#5:8 d#5 | e5:8 c#5 | d#5:16';
  const near = '2 . 1 . 3 . . . . .', mid = '0 . . . 2 . . . 3 . . . . .', far = '4 . . . . . . . . . . . . . . . . . 5 . . . . .';
  const sky = (at: number, prog: string, v: number) => {
    wheel(s, 'box', at, prog, near, 'g#5', v, 3);
    wheel(s, 'harp', at, prog, mid, 'g#3', v, 3);
    wheel(s, 'pno', at, prog, far, 'g#4', v, 4);
  };
  // the night before anyone looks up
  sky(0, A, 0.6);
  s.pad('gls', 0, A, 'd#5', 0.5).pad('drn', 0, 'G#5 E5 G#5 F#5 E5 D#5 C#5 D#5', 'g#2', 0.6, 1);
  // the stars are read out one by one
  sky(8, A, 0.55);
  s.mel('bell', 8, melA, 0.8).pad('gls', 8, A, 'd#5', 0.5).bass('con', 8, A, 'r - - - - - - - - - - - - - - -', 1, 0.55).pad('oo', 12, 'E B/D# C#m D#', 'g#4', 0.5);
  // B: one violin, very high and very cold
  s.mel('vln', 16, 'g#5:12 b5:4 | a#5:12 c#6:4 | b5:8 d#6 | f#5:16 | e6:12 b5:4 | c#6:12 a#5:4 | d#6:8 g#5 | g5:16', 0.85).pad('oo', 16, B, 'g#4', 0.65).bass('con', 16, B, 'r - - - - - - - f - - - - - - -', 1, 0.65).arp('harp', 16, B, '0 1 2 3 4 5 4 3 2 3 4 3 2 1 2 1', 'g#2', 0.45, 4);
  wheel(s, 'box', 16, B, near, 'g#5', 0.45, 3);
  // everything in the sky at once
  sky(24, A, 0.6);
  s.mel('bell', 24, melA, 0.8, 12).mel('vln', 24, 'b4:16 | b4:8 g#4 | g#4:16 | c#5:8 b4 | g#4:16 | b4:16 | g#4:16 | g4:8 a#4', 0.75).pad('gls', 24, A, 'd#5', 0.55).pad('oo', 24, A, 'g#4', 0.6).bass('con', 24, A, 'r - - - - - - - - - - - - - - -', 1, 0.65).pad('drn', 24, 'G#5 E5 G#5 F#5 E5 D#5 C#5 D#5', 'g#2', 0.6, 1);
  return s.song(0);
}

/** The Cinder Chapel: a hymn over a bass that can only walk downhill. Bb minor. The fire has not finished. */
function chapel(): Song {
  const s = new Score('chapel', 62);
  s.add('flu', 'flue', 0.32, { rev: 0.75 }).add('org', 'organ', 0.17, { rev: 0.8 }).add('vln', 'violin', 0.36, { rev: 0.65, pan: 0.15 }).add('cho', 'choir', 0.24, { rev: 0.95 }).add('con', 'contra', 0.28, { rev: 0.5 });
  s.add('bell', 'bell', 0.42, { rev: 0.95, pan: -0.25 }).add('str', 'strings', 0.18, { rev: 0.75 }).add('tmp', 'timp', 0.34, { rev: 0.5 }).add('vln2', 'violin', 0.24, { rev: 0.65, pan: -0.25 });
  // four bars, eight steps down: Bb, A, Ab, G, Gb, F, then Eb and F to turn round
  const ground = 'Bbm,F/A Db/Ab,Eb/G Gb,Bbm/F Cd/Eb,F', hymn = 'Db Ab Bbm Gb Db/F Ebm F F';
  const walk = 'r - - - - - - - r - - - - - - -';
  s.drums(0, 32, { e: rare(64, 0, 26, 45) }, 0.7);
  // the Descent, on one stop of a scorched organ
  s.mel('flu', 0, 'bb4:8 f5 | gb5:8 eb5 | f5:8 db5 | c5:8 bb4', 0.8).pad('con', 0, 'Bbm Ebm/Gb Bbm/F F,Bbm', 'bb2', 0.5, 1);
  s.mel('flu', 4, 'f5:8 c5 | db5:4 f5 eb5:8 | gb5:8 f5 | eb5:4 c5 f5:8', 0.8).pad('org', 4, ground, 'db4', 0.55).bass('con', 4, ground, walk, 1, 0.6);
  // the ground goes round twice more under a violin
  s.mel('vln', 8, 'bb5:8 a5:4 c6 | ab5:6 f5:2 g5:8 | gb5:4 bb5 db6:6 c6:2 | c6:6 gb5:2 a5:8 | f6:8 c6:4 a5 | db6:6 c6:2 bb5:8 | bb5:4 gb5 f5:8 | eb5:4 gb5 f5:8', 0.88);
  s.pad('org', 8, `${ground} ${ground}`, 'db4', 0.6).bass('con', 8, `${ground} ${ground}`, walk, 1, 0.7).pad('str', 12, ground, 'f4', 0.6).mel('bell', 8, 'f4:16 | .:16 | .:16 | .:8 f4 | f4:16 | .:16 | .:16 | .:8 f4', 0.7);
  // the hymn: the congregation, or what the smoke remembers of it
  s.mel('cho', 16, 'f5:12 ab5:4 | eb5:12 c5:4 | db5:8 f5 | bb5:12 gb5:4 | ab5:8 f5 | gb5:8 eb5 | f5:8 c5 | a4:16', 0.95).pad('cho', 16, hymn, 'db4', 0.45).pad('org', 16, hymn, 'f4', 0.6).bass('con', 16, hymn, 'r - - - - - - - f - - - - - - -', 1, 0.65);
  s.mel('tmp', 22, 'f2:12 f2:2 f2 | f2:4 f2 f2:2 f2 f2 f2', 0.55);
  // all of it at once, full organ
  s.mel('vln', 24, 'bb5:8 a5:4 c6 | ab5:6 f5:2 g5:8 | gb5:4 bb5 db6:6 c6:2 | c6:6 gb5:2 a5:8 | f6:8 c6:4 a5 | db6:6 c6:2 bb5:8 | bb5:4 gb5 f5:8 | eb5:4 gb5 f5:8', 0.92).shadow('vln', 'vln2', 24, 8, -2, BB_MIN, 0.8);
  s.pad('org', 24, `${ground} ${ground}`, 'f4', 0.85, 4).pad('cho', 24, `${ground} ${ground}`, 'bb4', 0.7).pad('str', 24, `${ground} ${ground}`, 'db5', 0.6).bass('con', 24, `${ground} ${ground}`, walk, 1, 0.85);
  s.mel('tmp', 24, 'bb2:8 a2 | ab2:8 g2 | gb2:8 f2 | eb2:8 f2 | bb2:8 a2 | ab2:8 g2 | gb2:8 f2 | eb2:8 f2:4 f2', 0.65).mel('bell', 24, 'f4:16 | .:16 | bb4:16 | .:8 f4 | f4:16 | .:16 | bb4:16 | .:8 f4', 0.75);
  return s.song(0);
}

/** The Mire: five slow steps to a bar, and the mud keeps one of them. C minor with its second step sunk. */
function mire(): Song {
  const s = new Score('mire', 76, 20);
  s.add('clar', 'clar', 0.36, { rev: 0.6, pan: -0.1 }).add('piz', 'pizz', 0.38, { rev: 0.5, pan: 0.25 }).add('con', 'contra', 0.3, { rev: 0.4 }).add('drn', 'drone', 0.24, { rev: 0.4 }).add('oo', 'oo', 0.22, { rev: 0.95 }).add('pno', 'piano', 0.44, { rev: 0.85, pan: 0.3 });
  s.add('cel', 'violin', 0.3, { rev: 0.6, pan: 0.15 }).add('harp', 'harp', 0.42, { rev: 0.75, pan: -0.3 }).add('cho', 'choir', 0.16, { rev: 0.95 }).add('gls', 'glass', 0.14, { rev: 0.95 });
  const A = 'Cm Db Cm Bbm Cm Ab Db G', B = 'Ab Eb Fm Cm Db Bbm G G';
  const melA = 'c4:8 g4:10 ab4:2 | ab4:6 f4 db4:8 | g4:8 eb4:4 c4:8 | db4:6 f4 bb3:8 | c4:8 g4 c5:4 | eb5:6 c5 ab4:8 | f4:6 ab4 db5:8 | b4:8 d5:4 g4:8';
  const croak = '0 . . 0 . . . 1 . .', wade = 'r - - - - - - - . . . . f - - - - - . .';
  // wading: a heavy foot, a lighter one, and drips from the keep above
  s.drums(0, 32, { B: 'x...................', D: '........o...x.......' }, 0.5).drums(0, 32, { p: rare(80, 6, 30, 54) }, 0.7).drums(0, 32, { w: rare(80, 18, 20, 55) }, 0.35);
  s.mel('clar', 0, melA, 0.85).arp('piz', 0, A, croak, 'c2', 0.7).pad('drn', 0, 'C5 C5 C5 Bb5 C5 Ab5 Db5 G5', 'c2', 0.7, 1);
  s.mel('clar', 8, melA, 0.85).arp('piz', 8, A, croak, 'c2', 0.7).bass('con', 8, A, wade, 1, 0.65).pad('oo', 8, A, 'g4', 0.5);
  s.mel('pno', 8, '.:12 g5:4 eb5 | .:12 f5:4 db5 | .:12 eb5:4 c5 | .:12 db5:4 bb4 | .:12 g5:4 eb5 | .:12 c5:4 eb5 | .:12 f5:4 ab5 | .:12 d5:4 b4', 0.6);
  // B: under the surface, looking up
  s.mel('oo', 16, 'c5:12 eb5:8 | bb4:12 g4:8 | ab4:12 c5:8 | g4:20 | f5:12 db5:8 | db5:12 bb4:8 | d5:12 b4:8 | g4:20', 0.95).pad('cho', 16, B, 'eb4', 0.55).pad('gls', 16, B, 'c5', 0.55);
  s.arp('harp', 16, B, '0 1 2 3 4 5 6 5 4 3 2 3 4 5 4 3 2 3 2 1', 'ab2', 0.45, 4).bass('con', 16, B, 'r - - - - - - - - - - - - - - - - - - -', 1, 0.6);
  // and the tune again, with something large swimming a few strokes behind it
  s.mel('clar', 24, melA, 0.85).mel('cel', 24, 'eb4:20 | f4:12 db4:8 | c4:12 eb4:8 | f4:12 db4:8 | eb4:12 g4:8 | c4:12 eb4:8 | ab4:12 f4:8 | d4:12 b3:8', 0.8);
  s.arp('piz', 24, A, '0 . 1 0 . . 2 1 . 0', 'c2', 0.7).bass('con', 24, A, wade, 1, 0.75).pad('cho', 24, A, 'g4', 0.6).pad('drn', 24, 'C5 C5 C5 Bb5 C5 Ab5 Db5 G5', 'c2', 0.7, 1);
  return s.song(0);
}

/** The East Ramparts: the war is over and nobody has told the drums. A minor. */
function rampart(): Song {
  const s = new Score('rampart', 158);
  band(s, { lead: 0.32, gtr: 0.18 });
  s.add('hrn', 'horn', 0.42, { rev: 0.5, pan: -0.1 }).add('hrn2', 'horn', 0.29, { rev: 0.5, pan: 0.3 }).add('str', 'strings', 0.25, { rev: 0.5 }).add('stc', 'stacc', 0.24, { rev: 0.35, pan: 0.3 }).add('tmp', 'timp', 0.36, { rev: 0.4 }).add('cho', 'choir', 0.22, { rev: 0.7 }).add('flt', 'flute', 0.24, { rev: 0.5, pan: 0.25 });
  const A = 'Am Am F G Am Dm F E', B = 'F G Am C F G E E7', C = 'Am Dm/F Am/E E Am F Bd E';
  const call = 'a4:8 e5 | f5:8 d5 | e5:8 c5 | b4:8 a4';
  const melA = `a4:3 a4:1 a4:2 c5 e5:4 d5:2 c5 | e5:6 d5:2 c5:4 a4 | f5:3 f5:1 f5:2 e5 c5:4 f5 | g5:6 f5:2 d5:4 g5 | a5:3 a5:1 a5:2 g5 e5:4 c5 | d5:4 f5 a5:6 g5:2 | f5:3 f5:1 a5:2 g5 f5:4 c5 | e5:4 g#5 b5:8`;
  const parade = { s: 'x..xx.x.x..xx.xx', k: 'x.......x.......' }, march = { k: 'x..xx..xx..xx.x.', s: '....x..o....x.oo', h: 'x...x...x...x...' };
  // wind on an empty wall, a snare far down it, and the call
  s.drums(0, 4, { W: rare(64, 0) }, 0.8).drums(0, 4, { s: 'o..oo.o.o..oo.oo', f: 'x.......x.......' }, 0.75).mel('hrn', 0, call, 0.85).pad('str', 0, 'Am Dm/F Am/E E,Am', 'a3', 0.5).drums(3, 1, { u: 'x...............' }, 0.7);
  for (const at of [4, 12]) {
    s.mel('hrn', at, melA, 0.92).bass('bass', at, A, 'r . . r r . r . r . . r f . R .').arp('stc', at, A, '0 . 0 1 2 . 1 2 0 . 0 1 3 . 2 1', 'a3', 0.55);
    riffs(s, at, A, at === 4 ? 'X.....xxX.....xx' : 'X..xx.x.X..xx.x.', 0.75);
    s.drums(at, 7, march).drums(at, 1, { c: 'x...............' }).drums(at + 7, 1, { k: 'x...x...x...x...', s: 'x..xx..xx.xxxxxx' });
  }
  s.mel('lead', 12, melA, 0.85, 12).shadow('hrn', 'hrn2', 12, 8, -2, A_MIN, 0.8).pad('str', 12, A, 'c5', 0.6);
  // B: a hole in the clouds
  s.mel('lead', 20, `a5:6 c6:2 a5:4 f5 | b5:6 d6:2 b5:4 g5 | c6:6 b5:2 a5:4 e5 | g5:12 e5:4 | f5:4 a5 c6 f6 | d6:6 b5:2 g5:4 d6 | e6:12 d6:4 | b5:4 g#5 e5:8`, 0.9).shadow('lead', 'lead2', 24, 4, -2, A_MIN, 0.75);
  s.mel('hrn', 20, 'c5:12 a4:4 | d5:12 b4:4 | e5:12 c5:4 | c5:12 g4:4 | a4:8 c5 | b4:8 d5 | g#4:8 b4 | e5:8 b4', 0.8).pad('str', 20, B, 'c5', 0.75).bass('bass', 20, B, 'r . r . R . r . f . r . R . f .');
  riffs(s, 20, B, 'X...X...X.X.X...', 0.7);
  s.drums(20, 7, { k: 'x...x.x...x.x...', s: '....x.......x...', r: 'x.x.x.x.x.x.x.x.' }).drums(20, 1, { c: 'x...............' }).drums(27, 1, { k: 'x...x...x...x...', s: 'x.xxx.xxx.xxXXXX', u: 'x...............' });
  // C: the old call, very large, with the great guns under it
  s.mel('hrn', 28, 'a4:8 e5 | f5:8 d5 | e5:8 c5 | b4:8 g#4 | a4:8 e5 | f5:8 a5 | f5:8 d5 | e5:4 g#5 b5:8', 0.95).mel('cho', 28, 'a4:8 e5 | f5:8 d5 | e5:8 c5 | b4:8 g#4 | a4:8 e5 | f5:8 a5 | f5:8 d5 | e5:4 g#5 b5:8', 0.9).pad('cho', 28, C, 'c4', 0.55);
  s.bass('bass', 28, C, 'r - - - - - r r r - - - r r r r').arp('stc', 28, C, '0 1 2 1 3 2 1 2 0 1 2 1 4 3 2 1', 'a3', 0.65).mel('tmp', 28, 'a2:8 a2:4 a2 | f2:8 f2:4 f2 | e2:8 e2:4 e2 | e2:8 e2:4 e2 | a2:8 a2:4 a2 | f2:8 f2:4 f2 | d2:8 d2:4 d2 | e2:2 e2 e2 e2 e2 e2 e2 e2', 0.8);
  riffs(s, 28, C, 'X.......X.....X.', 0.8);
  s.drums(28, 7, parade, 0.62).drums(28, 7, { B: 'x...............' }).drums(28, 1, { c: 'x...............' }).drums(32, 1, { c: 'x...............' }).drums(35, 1, { s: 'x.x.x.x.xxxxXXXX', k: 'x...x...x...x...', f: 'x.x.x.x.........' }).drums(28, 8, { W: rare(64, 0) }, 0.7);
  // the fifes, before the wall comes round again
  s.mel('flt', 36, `a5:2 c6 e6 c6 a5 c6 b5 a5 | f6:2 e6 d6 f6 a5 d6 f6:4 | e6:2 c6 a5 c6 e6 c6 a5:4 | g#5:2 b5 e6 b5 g#5 b5 e6:4 | a5:2 c6 e6 c6 a5 c6 b5 a5 | f5:2 a5 c6 a5 f6:4 c6 | d6:2 b5 f5 b5 d6 b5 f6:4 | e6:2 b5 g#5 b5 e6:8`, 0.8).drums(36, 7, parade, 0.6).drums(43, 1, { s: 'x..xx..xx.xxxxxx', k: 'x...x...x...x...', u: 'x...............' }).bass('bass', 36, C, 'r . . . r . . . r . . . f . . .', 1, 0.7).pad('str', 36, C, 'a4', 0.5);
  return s.song(4);
}

/**
 * The Gale Roofs: nothing above but weather. F# minor, the Throat's own key and the Throat's own
 * tune, let out of the shaft at last; near the end it even finds its way into the major.
 */
function roofs(): Song {
  const s = new Score('roofs', 104, 12); // four beats of three
  band(s, { lead: 0.33, gtr: 0.18 });
  s.add('vln', 'violin', 0.36, { rev: 0.5, pan: 0.1 }).add('str', 'strings', 0.26, { rev: 0.55 }).add('cho', 'choir', 0.25, { rev: 0.75 }).add('hrn', 'horn', 0.3, { rev: 0.55, pan: -0.15 }).add('flt', 'flute', 0.28, { rev: 0.6, pan: 0.3 }).add('harp', 'harp', 0.3, { rev: 0.5, pan: -0.3 }).add('stc', 'stacc', 0.24, { rev: 0.35, pan: 0.35 }).add('con', 'contra', 0.22, { rev: 0.4 });
  const A = 'F#m D A E F#m D Bm C#', B = 'A E F#m D A E Bm C#', C = 'F#m Bm F#m/A C#,F#m D E F# F#';
  const melA = `f#5:3 c#6:6 d6:1 c#6 b5 | a5:6 f#5:3 d5 | e5:3 a5 c#6 e6 | b5:9 g#5:3 | a5:3 c#6:6 f#6:3 | f#6:3 e6:1 d6 c#6 d6:6 | d6:3 b5 f#5 b5 | c#6:6 g#5:3 f5`;
  const gale = '0 1 2 3 2 1 2 3 4 3 2 1', gallop = { k: 'x.xx..x.xx..', s: '...x.....x..', h: 'x.xx.xx.xx.x' };
  // out through the hatch
  s.drums(0, 2, { W: rare(24, 0) }, 0.9).arp('stc', 0, 'F#m F#m', gale, 'f#3', 0.7).pad('str', 0, 'F#m F#m', 'c#5', 0.5).drums(1, 1, { s: 'o.oo.oxxxxxx', u: 'x...........' }, 0.8);
  for (const at of [2, 10]) {
    s.mel('vln', at, melA, 0.92).arp('stc', at, A, gale, 'f#3', 0.55).bass('bass', at, A, 'r . r r . r r . r f . R');
    riffs(s, at, A, at === 2 ? 'X.....X.....' : 'X.xx.xX.xx.x', 0.75);
    s.drums(at, 7, gallop).drums(at, 1, { c: 'x...........' }).drums(at + 7, 1, { k: 'x..x..x..x..', s: '...x..x.xxxx', t: 'x.x.........' });
  }
  s.mel('lead', 10, melA, 0.8).shadow('vln', 'lead2', 10, 8, -2, FS_MIN, 0.75).pad('str', 10, A, 'c#5', 0.65);
  // B: off the edge
  s.mel('lead', 18, `e6:9 c#6:3 | b5:9 e6:3 | c#6:6 a5:3 f#5 | a5:12 | e6:6 f#6:3 e6 | b5:6 g#5:3 e5 | d6:6 f#6:3 d6 | c#6:6 f6`, 0.9).mel('hrn', 18, 'c#5:6 a4 | b4:6 g#4 | a4:6 c#5 | f#4:6 d5 | c#5:6 e5 | e5:6 b4 | f#4:6 b4 | g#4:6 c#5', 0.8);
  s.pad('str', 18, B, 'c#5', 0.8).pad('cho', 18, B, 'a4', 0.6).bass('bass', 18, B, 'r . . r . r r . . r . R').arp('stc', 18, B, '0 1 2 0 1 2 3 2 1 3 2 1', 'a3', 0.6);
  riffs(s, 18, B, 'X..X..X..X.X', 0.7);
  s.drums(18, 7, { k: 'x..x..x..x..', s: '...x.....x..', r: 'x..x..x..x..' }).drums(18, 1, { c: 'x...........' }).drums(22, 1, { c: 'x...........' }).drums(25, 1, { k: 'x..x..x..x..', t: 'x.xx........', m: '....xx.x....', f: '........xxxx' });
  // gliding: the ground falls silent
  s.mel('flt', 26, `c#6:9 a5:3 | f#6:9 d6:3 | e6:6 c#6 | b5:12 | a5:6 c#6:3 f#6 | f#6:6 d6 | b5:6 d6:3 f#6 | f6:12`, 0.85).arp('harp', 26, A, '0 1 2 3 4 5 6 5 4 3 2 1', 'f#2', 0.55, 4).pad('str', 26, A, 'a4', 0.42).bass('con', 26, A, 'r - - - - - - - - - - -', 1, 0.6).drums(26, 8, { W: rare(48, 0) }, 0.8).drums(32, 2, { f: 'o..o..o..o..o.oo.oo.oxxx' }, 0.6).drums(33, 1, { u: 'x...........' }, 0.7);
  // the Descent, going up
  s.mel('cho', 34, 'f#5:6 c#6 | d6:6 b5 | c#6:6 a5 | g#5:6 f#5 | f#5:6 a5 | g#5:6 b5 | a#5:6 c#6 | f#5:12', 1).mel('hrn', 34, 'f#4:6 c#5 | d5:6 b4 | c#5:6 a4 | g#4:6 f#4 | f#4:6 a4 | g#4:6 b4 | a#4:6 c#5 | f#5:12', 0.95).pad('cho', 34, C, 'c#4', 0.55);
  s.mel('vln', 34, `c#6:3 a5:1 c#6 f#6 c#6:3 a5:1 c#6 f#6 | b5:3 f#5:1 b5 d6 f#6:3 d6:1 b5 d6 | c#6:3 a5:1 c#6 f#6 a6:3 f#6:1 c#6 a5 | f6:3 c#6:1 g#5 c#6 c#6:3 a5:1 c#6 f#6 | d6:3 a5:1 d6 f#6 a6:3 f#6:1 d6 a5 | e6:3 b5:1 e6 g#6 b6:3 g#6:1 e6 b5 | c#6:3 a#5:1 c#6 f#6 a#6:3 f#6:1 c#6 a#5 | f#6:12`, 0.75);
  s.pad('str', 34, C, 'c#5', 0.8).bass('bass', 34, C, 'r r r r r r r r r f . R').arp('stc', 34, C, gale, 'f#3', 0.6);
  riffs(s, 34, C, 'X.....X..xxx', 0.85);
  s.drums(34, 7, { k: 'x.xx.xx.xx.x', s: '......x.....', c: 'x...........' }).drums(41, 1, { s: 'x.xx.xxxxxxx', k: 'x..x..x..x..', u: 'x...........' });
  return s.song(2);
}

/**
 * The Ossuary: the last way down. The Descent begins in D minor and each time round it has sunk a
 * half step (D, C#, C, B), with more voices going down with it. And something knocks.
 */
function ossuary(): Song {
  const s = new Score('ossuary', 60);
  s.add('pno', 'piano', 0.5, { rev: 0.8, pan: -0.1 }).add('cel', 'violin', 0.32, { rev: 0.65, pan: 0.2 }).add('cho', 'choir', 0.25, { rev: 0.95 }).add('hrn', 'horn', 0.3, { rev: 0.7, pan: -0.2 }).add('con', 'contra', 0.32, { rev: 0.5 }).add('drn', 'drone', 0.3, { rev: 0.4 });
  s.add('bell', 'bell', 0.42, { rev: 0.95 }).add('org', 'organ', 0.15, { rev: 0.8 }).add('stc', 'stacc', 0.2, { rev: 0.5, pan: 0.3 }).add('tmp', 'timp', 0.36, { rev: 0.5 }).add('gls', 'glass', 0.12, { rev: 0.95, pan: 0.3 });
  const steps = ['Dm Gm/Bb Dm/A A,Dm', 'C#m F#m/A C#m/G# G#,C#m', 'Cm Fm/Ab Cm/G G,Cm', 'Bm Em/G Bm/F# F#,Bm'];
  const tune = 'd4:8 a4 | bb4:8 g4 | a4:8 f4 | e4:8 d4';
  const under = 'f4:12 a4:4 | d4:8 bb3 | d4:12 a3:4 | c#4:8 a3'; // the cello, a third below or so
  const heart = { D: 'x.o.............' }, knock = { K: 'x.....x.....x...' };
  steps.forEach((prog, i) => {
    const at = i * 4, low = ['D5', 'C#5', 'C5', 'B5'][i];
    s.mel('pno', at, tune, 0.85, -i).pad('drn', at, `${low} ${low} ${low} ${low}`, 'b1', 0.75, 1).drums(at, 4, heart, 0.55 + i * 0.1).drums(at + 3, 1, knock, 0.6 + i * 0.12).mel('bell', at, 'd4:16', 0.75, -i);
    if (i >= 1) s.mel('cel', at, under, 0.8, -i).bass('con', at, prog, 'r - - - - - - - - - - - - - - -', 1, 0.6 + i * 0.07);
    if (i >= 2) s.pad('cho', at, prog, 'g4', 0.45 + i * 0.08);
    if (i >= 3) s.mel('hrn', at, tune, 0.85, -i).arp('stc', at, prog, '0 . 0 1 0 . 2 1 0 . 0 1 3 2 1 0', 'b2', 0.7);
  });
  s.pad('gls', 0, `${steps[0]} ${steps[1]}`, 'a5', 0.5, 2);
  // the floor of the world: everyone at once, and the only light in the piece
  const D = 'Bb F Gm Dm/A Bb Gm Ed A';
  s.mel('cho', 16, 'd5:12 f5:4 | c5:12 a4:4 | bb4:8 d5 | a4:16 | f5:12 d5:4 | g5:8 d5 | e5:8 bb4 | c#5:16', 1).pad('cho', 16, D, 'd4', 0.6).pad('org', 16, D, 'f4', 0.8, 4).bass('con', 16, D, 'r - - - - - - - r - - - - - - -', 1, 0.9);
  s.mel('hrn', 16, 'f4:12 bb4:4 | a4:12 f4:4 | g4:8 bb4 | f4:16 | bb4:12 f4:4 | bb4:8 g4 | g4:8 e4 | e4:16', 0.9).arp('stc', 16, D, '0 1 2 1 0 1 2 1 3 2 1 2 0 1 2 1', 'd3', 0.7);
  s.mel('tmp', 16, 'bb1:12 bb1:4 | f2:16 | g2:12 g2:4 | a2:12 a2:4 | bb1:12 bb1:4 | g2:16 | e2:8 e2:4 e2 | a2:4 a2 a2:2 a2 a2 a2', 0.8).drums(16, 7, { B: 'x...............' }, 0.75).drums(16, 1, { c: 'x...............' }, 0.5);
  // then only the door
  s.drums(24, 2, { D: 'x.o.............' }, 0.55).drums(25, 1, knock, 1).pad('drn', 24, 'A5 A5', 'b1', 0.7, 1).mel('cel', 24, 'a3:16 | ~:16', 0.6);
  return s.song(0);
}

export const VAEL_SONGS: Record<string, () => Song> = {
  throat, theatre, clock, glasshouse, observatory, chapel, mire, rampart, roofs, ossuary,
};
