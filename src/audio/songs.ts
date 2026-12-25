// Every piece of music in the game, all original. Written in the little language of score.ts.
// Most themes are built the same way: a melody (A), an answer that opens it up (B), and
// something that changes the light before it comes round again.
import { Score, Song } from './score';

/** Drums, bass and twin rhythm guitars: the engine room of the loud songs. */
function band(s: Score, o: { lead?: number; gtr?: number; bass?: number } = {}) {
  s.add('lead', 'guitar', o.lead ?? 0.34, { rev: 0.35, pan: 0.05 }).add('lead2', 'guitar', (o.lead ?? 0.34) * 0.85, { rev: 0.35, pan: -0.35 });
  for (const [side, pan] of [['L', -0.75], ['R', 0.75]] as [string, number][]) {
    s.add('g' + side, 'power', o.gtr ?? 0.2, { pan, rev: 0.08 }).add('g' + side + 'm', 'chug', (o.gtr ?? 0.2) * 1.15, { pan, rev: 0.05 });
  }
  s.add('bass', 'bass', o.bass ?? 0.36, { rev: 0.03 });
}
const riffs = (s: Score, at: number, prog: string, pat: string, v = 0.8) => s.riff('gL', at, prog, pat, v).riff('gR', at, prog, pat, v * 0.97);

const D_MIN = 'd e f g a bb c', C_MIN = 'c d eb f g ab bb', E_MIN = 'e f# g a b c d', G_MIN = 'g a bb c d eb f';

// ================================================================ the castle

/** Castle Entrance: baroque harpsichord over a galloping band. D minor, falling round the circle of fifths. */
function castle(): Song {
  const s = new Score('castle', 152);
  band(s);
  s.add('harp', 'harpsi', 0.44, { pan: -0.25, rev: 0.3 }).add('org', 'organ', 0.19, { rev: 0.6 }).add('vln', 'violin', 0.3, { rev: 0.55, pan: 0.15 });
  s.add('str', 'strings', 0.27, { rev: 0.6 }).add('cho', 'choir', 0.24, { rev: 0.75 });
  const A = 'Dm Gm C F Bb Ed A A7', B = 'Gm C F Bb Gm A Dm D7', C = 'Bb F/A Gm Dm Eb Bb/D A/C# A7', D = 'Dm C Bb A Dm C Bb,C A';
  const melA = `d5:6 a4:2 d5 e5 f5:4 | g5:6 f5:2 d5:4 bb4 | e5:6 c5:2 e5 f5 g5:4 | a5:6 g5:2 f5:4 c5 |
    d5:2 f5 bb5:6 a5:2 g5 f5 | e5:2 g5 bb5:4 a5:2 g5 f5 e5 |`;
  const spin = '0 1 2 3 2 1 2 3 4 3 2 3 2 1 0 1';
  // the harpsichord starts alone, then the band falls in behind it
  s.arp('harp', 0, 'Dm Dm/C Bb A', spin, 'd4', 0.75).pad('org', 2, 'Bb A', 'd4', 0.6);
  s.drums(3, 1, { s: '........s.s.ssss'.replace(/s/g, 'x'), k: 'x...x...x...x...', u: 'x...............' });
  // A, twice: the second time in two-part harmony
  s.mel('lead', 4, melA + 'c#5:4 e5 a5:6 g5:2 | e5:4 c#5 a4 c#5:2 e5');
  s.mel('lead', 12, melA + 'a5:4 c#6 e6:6 d6:2 | c#6:8 .');
  for (const at of [4, 12]) {
    s.arp('harp', at, A, spin, 'd4', 0.55).bass('bass', at, A, 'r . r r R . r r r . r r f . R .').pad('org', at, A, 'f4', at === 4 ? 0.45 : 0.65);
    riffs(s, at, A, 'X..x X..x X..x x.x.', 0.75);
    s.drums(at, 7, { k: 'x..xx..xx..xx.x.', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', g: '......x..x....x.' }).drums(at, 1, { c: 'x...............' });
    s.drums(at + 7, 1, { k: 'x...x...x...x...', s: '....x...xx.xxxxx', h: 'x.x.x.x.........', t: '................' });
  }
  // B: it opens out, with strings underneath and running eighths
  s.shadow('lead', 'lead2', 12, 8, -2, D_MIN);
  s.mel('lead', 20, `bb5:6 a5:2 g5:4 d5 | c6:6 bb5:2 g5:4 e5 | a5:6 g5:2 f5 g5 a5 c6 | d6:12 c6:2 bb5 |
    bb5:4 d6 g6 f6:2 d6 | e6:4 c#6 a5 g5:2 e5 | f5:4 a5 d6:6 e6:2 | f#6:4 d6 c6 a5`);
  s.pad('str', 20, B, 'd5', 0.7).pad('cho', 20, B, 'd4', 0.55).arp('harp', 20, B, '0 2 1 2 3 2 1 2 0 2 1 2 4 2 3 2', 'd4', 0.5);
  s.bass('bass', 20, B, 'r . r . R . r . f . r . R . f .');
  riffs(s, 20, B, 'X...X...X.X.X...', 0.7);
  s.drums(20, 7, { k: 'x...x.x...x.x...', s: '....x.......x...', r: 'x.x.x.x.x.x.x.x.' }).drums(20, 1, { c: 'x...............' }).drums(27, 1, { k: 'x...x...x...x...', s: '....x.......x.x.', t: 'x.xx............', m: '....x.xx........', f: '........x.xxx.x.' });
  // C: the band drops away; a violin over a slow-turning harpsichord
  s.mel('vln', 28, `d5:8 f5:4 bb5 | c6:8 a5:4 f5 | bb5:8 g5:4 d5 | f5:4 e5 d5:8 | g5:8 bb5:4 eb6 | d6:8 bb5:4 f5 | e5:4 a5 c#6:8 | e6:8 g6:4 e6`, 0.85);
  s.arp('harp', 28, C, '0 1 2 3 4 3 2 1', 'bb3', 0.7, 2).pad('str', 28, C, 'f4', 0.65).pad('cho', 32, 'Eb Bb/D A/C# A7', 'g4', 0.55);
  s.bass('bass', 28, C, 'r - - - - - - - r - - - - - - -', 1, 0.7);
  s.drums(28, 4, { k: 'x.........x.....', r: 'x...x...x...x...' }, 0.6).drums(32, 3, { k: 'x.....x...x.....', s: '........x.......', r: 'x...x...x...x...' }, 0.75);
  s.drums(35, 1, { s: 'o.o.o.o.xxxxXXXX', k: 'x...x...x...x...', u: 'x...............' });
  // D: everything at once, three-three-two
  s.mel('lead', 36, `d6:3 d6 d6:2 c6 a5 f5:4 | c6:3 c6 c6:2 bb5 g5 e5:4 | bb5:3 bb5 bb5:2 a5 f5 d5:4 | a5:2 g5 e5 g5 a5:4 c#6 |
    d6:3 d6 f6:2 e6 d6 a5:4 | e6:3 e6 g6:2 e6 c6 g5:4 | f6:4 d6 e6 c6 | c#6:4 e6 a6:8`, 0.9);
  s.shadow('lead', 'lead2', 36, 8, -2, D_MIN, 0.8);
  s.pad('org', 36, D, 'f4', 0.75).pad('cho', 36, D, 'a4', 0.7).arp('harp', 36, D, spin, 'd4', 0.5).bass('bass', 36, D, 'r r r r r r r r r r r r r r f f');
  riffs(s, 36, D, 'X..X..X.xxxxxxxx', 0.85);
  s.drums(36, 7, { k: 'x.xxx.xxx.xxx.xx', s: '....x.......x...', h: 'x...x...x...x...' }).drums(36, 1, { c: 'x...............' }).drums(40, 1, { c: 'x...............' });
  s.drums(43, 1, { k: 'xxxxxxxxx...x...', s: '....x...x.xxxxxx', c: 'x...............' });
  return s.song(4);
}

/** The Catacombs: something patient down in the dark. E minor leaning on its flat second. */
function catacombs(): Song {
  const s = new Score('catacombs', 92);
  s.add('bell', 'bell', 0.26, { rev: 0.8 }).add('harp', 'harp', 0.3, { rev: 0.5, pan: -0.2 }).add('cel', 'violin', 0.32, { rev: 0.5, pan: 0.15 });
  s.add('con', 'contra', 0.3, { rev: 0.4 }).add('cho', 'choir', 0.17, { rev: 0.9 }).add('oo', 'oo', 0.16, { rev: 0.9 }).add('drn', 'drone', 0.24, { rev: 0.4 }).add('stc', 'stacc', 0.17, { rev: 0.5, pan: 0.25 });
  const A = 'Em F Em Dm Em F G F#d', B = 'C Bm Am Em C D B B';
  const melA = `e5:8 g5:4 b5 | f5:8 a5:4 c5 | b4:8 e5:4 g5 | a5:8 f5:4 d5 | e5:4 b5 a5:2 g5 e5:4 | f5:4 c6 a5 f5 | g5:4 b5:2 d6 b5:4 g5 | a5:4 f#5 c6 a5`;
  const walk = '0 . 2 . 3 . 2 . 1 . 2 . 4 . 2 .';
  for (const at of [0, 16]) {
    s.mel('bell', at, melA, at ? 0.75 : 0.85).arp('harp', at, A, walk, 'e3', 0.6, 2).pad('oo', at, A, 'g4', 0.5);
    s.bass('con', at, A, 'r - - - - - - - - - r - f - - -', 1, 0.7).pad('drn', at, 'E5 E5 E5 E5 E5 E5 E5 E5', 'e2', 0.7, 1);
    s.drums(at, 8, { D: 'x.....o...x.....', d: '....x..o......x.', z: '............o...' }, 0.6);
  }
  // the second time a low string figure creeps in under it
  s.arp('stc', 16, A, '0 . 0 1 0 . 2 1 0 . 0 1 3 2 1 0', 'e3', 0.6);
  // B: a cello, alone with the choir
  s.mel('cel', 8, `g4:8 e4 | f#4:12 d4:4 | e4:8 c5 | b4:16 | c5:8 g4 | a4:8 f#4 | b4:8 d#5 | f#5:12 d#5:4`, 0.85);
  s.pad('cho', 8, B, 'g4', 0.65).bass('con', 8, B, 'r - - - - - - - r - - - - - - -', 1, 0.65).arp('harp', 8, B, '0 . 2 . 4 . 3 .', 'e3', 0.45, 2);
  s.drums(8, 8, { B: 'x...............', q: 'x.......o.......' }, 0.55);
  // and a last turn where bell and cello trade phrases
  s.mel('cel', 24, `b4:12 g4:4 | a4:8 c5 | b4:8 g4 | f4:8 d4 | g4:12 b4:4 | a4:8 f4 | d5:8 b4 | c5:8 a4`, 0.8);
  s.mel('bell', 24, `.:8 b5:4 e5 | .:8 c6:4 f5 | .:8 e6:4 b5 | .:8 a5:4 f5 | .:8 e6:4 g5 | .:8 c6:4 a5 | .:8 d6:4 g5 | .:8 c6:2 a5 f#5 a5`, 0.7);
  s.pad('cho', 24, A, 'e4', 0.6).arp('stc', 24, A, '0 . 0 1 0 . 2 1 0 . 0 1 3 2 1 0', 'e3', 0.55).bass('con', 24, A, 'r - - - - - - - r - - - f - - -', 1, 0.75).pad('drn', 24, 'E5 E5 E5 E5 E5 E5 E5 E5', 'e2', 0.7, 1);
  s.drums(24, 8, { D: 'x..o..x...x..o..', d: '....x..o..o...x.', z: '........o.......' }, 0.7);
  return s.song(0);
}

// ================================================================ fights

/** The boss theme. C minor at a sprint; the choir and double drums join when the fight turns (layer 1). */
function boss(): Song {
  const s = new Score('boss', 174);
  band(s, { gtr: 0.23 });
  s.add('stc', 'stacc', 0.27, { rev: 0.3, pan: 0.2 }).add('org', 'organ', 0.18, { rev: 0.5 }).add('cho', 'choir', 0.27, { rev: 0.7 }).add('hrn', 'horn', 0.3, { rev: 0.45, pan: -0.15 });
  s.add('tmp', 'timp', 0.4, { rev: 0.35 }).add('cho+', 'choir', 0.2, { rev: 0.7, layer: 1 }).add('hrn+', 'horn', 0.24, { rev: 0.5, layer: 1 });
  const A = 'Cm Cm Ab Bb Cm Cm Db G', B = 'Fm Bb Eb Ab Dd G Cm C7', C = 'Fm Db Bbm C Fm Db Gd G';
  const run = '0 1 2 1 3 2 1 2 0 1 2 1 4 3 2 1';
  // four bars of warning
  s.mel('tmp', 0, 'c2:4 c2:2 c2 g2:4 c2 | c2:4 c2:2 c2 g2:4 c2 | c2:4 c2:2 c2 ab2:4 ab2 | g2:2 g2 g2 g2 g2 g2 g2 g2', 0.9);
  s.arp('stc', 0, 'Cm Cm Ab G', run, 'c4', 0.75).pad('org', 0, 'Cm Cm Ab G', 'eb4', 0.7);
  riffs(s, 0, 'Cm Cm Ab G', 'X.......X.....X.', 0.85);
  s.drums(0, 1, { c: 'x...............', k: 'x.......x.....x.' }).drums(1, 2, { k: 'x.......x.....x.' }).drums(3, 1, { s: 'x.x.x.x.xxxxXXXX', k: 'x...x...x...x...' });
  const melA = `c5:2 eb5 g5:6 f5:2 eb5 d5 | eb5:4 d5:2 c5 g4:8 | ab4:2 c5 eb5:6 d5:2 c5 eb5 | f5:4 d5 bb4 d5:2 f5 |
    g5:2 c6 eb6:6 d6:2 c6 bb5 | c6:4 g5 eb5 g5 | ab5:4 f5 db5 f5:2 ab5 |`;
  s.mel('lead', 4, melA + 'b5:6 ab5:2 g5:4 d5:2 f5', 0.88).mel('lead', 12, melA + 'b5:4 d6 g6:8', 0.92);
  s.shadow('lead', 'lead2', 12, 8, -2, C_MIN, 0.8);
  for (const at of [4, 12]) {
    s.arp('stc', at, A, run, 'c4', at === 4 ? 0.6 : 0.7).pad('org', at, A, 'eb4', 0.6).bass('bass', at, A, 'r r R r r r R r r r r R r f R f');
    riffs(s, at, A, at === 4 ? 'xxX.xxX.xxX.xxxx' : 'xxX.xxX.X.xxX.X.', 0.85);
    s.drums(at, 7, { k: 'x.xxx.x.x.xxx.x.', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' }).drums(at, 1, { c: 'x...............' }).drums(at + 4, 1, { c: 'x...............' });
    s.drums(at + 7, 1, { k: 'x.x.x.x.xxxxxxxx', s: '....x...x.x.xxxx', t: '..xx............', m: '......xx........' });
  }
  s.pad('cho+', 4, A, 'g4', 0.7).pad('cho+', 12, A, 'g4', 0.8);
  // B: horns answer the guitar round the circle
  s.mel('lead', 20, `ab5:6 g5:2 f5 g5 ab5 c6 | bb5:6 ab5:2 f5:4 d5 | g5:6 f5:2 eb5 f5 g5 bb5 | ab5:6 g5:2 eb5:4 c5 |
    d5:2 f5 ab5:4 d6 c6:2 ab5 | b5:4 d6 f6 d6 | eb6:6 d6:2 c6:4 g5 | bb5:4 g5 e5 c5:2 e5`, 0.9);
  s.mel('hrn', 20, `c5:8 ab4 | d5:8 bb4 | bb4:8 g4 | c5:8 ab4 | ab4:8 f4 | g4:8 b4 | g4:8 eb4 | g4:4 bb4 c5:8`, 0.85);
  s.arp('stc', 20, B, '0 1 2 3 2 1 0 1 2 3 4 3 2 3 2 1', 'c4', 0.6).pad('org', 20, B, 'eb4', 0.55).bass('bass', 20, B, 'r . r r R . r r r . r r f . f R');
  riffs(s, 20, B, 'X.xxX.xxX.xxxxxx', 0.8);
  s.drums(20, 7, { k: 'x..xx..xx..xx.xx', s: '....x.......x...', r: 'x.x.x.x.x.x.x.x.', c: '................' }).drums(20, 1, { c: 'x...............' }).drums(27, 1, { k: 'x...x...x...x...', s: '..xx..xx..xxxxxx' });
  // C: half speed under a wall of voices, while the strings keep running
  s.mel('cho', 28, `c5:8 f5 | ab5:8 f5 | db5:8 f5 | e5:8 g5 | ab5:8 c6 | db6:8 ab5 | bb5:8 db6 | b5:16`, 0.95).pad('cho', 28, C, 'c4', 0.6);
  s.mel('hrn', 28, `f4:12 c4:4 | db4:8 ab4 | bb4:12 f4:4 | g4:8 e4 | f4:12 ab4:4 | ab4:8 f4 | g4:8 bb4 | b4:8 d5`, 0.9);
  s.arp('stc', 28, C, run, 'c4', 0.75).bass('bass', 28, C, 'r - - - r r . . r - - - r r r r');
  riffs(s, 28, C, 'X.......X...xxxx', 0.9);
  s.mel('tmp', 28, `f2:8 f2:4 f2 | db2:8 db2:4 db2 | bb1:8 bb1:4 bb1 | c2:8 c2:2 c2 c2 c2 | f2:8 f2:4 f2 | db2:8 db2:4 db2 | g2:8 g2:4 g2 | g2:2 g2 g2 g2 g2 g2 g2 g2`, 0.9);
  s.drums(28, 7, { k: 'x.....x.x.......', s: '........x.......', c: 'x...............' }).drums(35, 1, { s: 'x.x.x.x.xxxxXXXX', f: 'x.x.x.x.x.x.x.x.', u: 'x...............' });
  s.drums(28, 7, { k: '..xx..x...xxxxxx' }, 0.7, 1).mel('hrn+', 28, `c5:12 ab4:4 | ab4:8 db5 | f5:12 db5:4 | c5:8 g4 | c5:12 f5:4 | f5:8 db5 | db5:8 g5 | g5:16`, 0.9);
  return s.song(4);
}

/** The deeper bosses: seven beats to the bar, so the ground never quite settles. E minor. */
function boss2(): Song {
  const s = new Score('boss2', 164, 14);
  band(s, { gtr: 0.23 });
  s.add('stc', 'stacc', 0.28, { rev: 0.3, pan: -0.2 }).add('cho', 'choir', 0.28, { rev: 0.7 }).add('hrn', 'horn', 0.31, { rev: 0.45 }).add('org', 'organ', 0.18, { rev: 0.5 }).add('tmp', 'timp', 0.4, { rev: 0.35 }).add('cho+', 'choir', 0.2, { rev: 0.7, layer: 1 });
  const A = 'Em Em F F Em Em C B', B = 'Am D G C F#d B Em E7', C = 'C D Em Em C D B B';
  const run = '0 1 2 1 0 1 2 1 0 1 3 2 1 2';
  const beat = { k: 'x.x...x.x...xx', s: '....x.......x.', h: 'x.x.x.x.x.x.x.' };
  s.arp('stc', 0, 'Em Em F Em', run, 'e3', 0.8).mel('tmp', 0, 'e2:4 e2 e2:2 e2 e2 | e2:4 e2 e2:2 e2 e2 | f2:4 f2 f2:2 f2 f2 | e2:2 e2 e2 e2 e2 e2 e2', 0.9);
  s.pad('cho', 2, 'F Em', 'c4', 0.7).drums(0, 1, { c: 'x.............' }).drums(3, 1, { s: 'x.x.x.x.xxxxXX', k: 'x...x...x...x.' });
  const melA = `e5:4 g5 b5 a5:2 | b5:4 g5 e5:6 | f5:4 a5 c6 a5:2 | a5:4 g5 f5:6 | e5:4 g5 b5 e6:2 | d6:4 b5 g5:6 | c6:4 g5 e5 g5:2 |`;
  s.mel('lead', 4, melA + 'd#5:4 f#5 b5:6', 0.9).mel('lead', 12, melA + 'd#6:4 f#6 b5:6', 0.92).shadow('lead', 'lead2', 12, 8, -2, E_MIN, 0.8);
  for (const at of [4, 12]) {
    s.arp('stc', at, A, run, 'e3', 0.65).bass('bass', at, A, 'r . r r R . r . r r R . r r', 1).pad('org', at, A, 'g4', 0.55);
    riffs(s, at, A, 'X.xxX.x.X.xxxx', 0.85);
    s.drums(at, 7, beat).drums(at, 1, { c: 'x.............' }).drums(at + 4, 1, { c: 'x.............' }).drums(at + 7, 1, { k: 'x.x.x.x.xxxxxx', s: '....x.x.xxxxxx', f: 'x.x.x.x.......' });
  }
  s.pad('cho+', 4, A, 'b4', 0.75).pad('cho+', 12, A, 'b4', 0.8);
  s.mel('lead', 20, `c6:6 b5:2 a5:4 e5:2 | f#5:6 a5:2 d6:4 c6:2 | b5:6 a5:2 g5:4 d5:2 | e5:6 g5:2 c6:4 b5:2 | a5:6 c6:2 a5:4 f#5:2 | b5:6 d#6:2 f#6:6 | g6:4 e6 b5:6 | d6:4 b5 g#5:6`, 0.9);
  s.mel('hrn', 20, `e4:8 a4:6 | a4:8 f#4:6 | g4:8 b4:6 | g4:8 e4:6 | f#4:8 a4:6 | f#4:8 b4:6 | b4:8 g4:6 | g#4:8 b4:6`, 0.85);
  s.arp('stc', 20, B, '0 1 2 3 2 1 0 1 2 3 4 3 2 1', 'e3', 0.6).bass('bass', 20, B, 'r . r . R . r . f . r . R .').pad('org', 20, B, 'e4', 0.6);
  riffs(s, 20, B, 'X...X...X.xxxx', 0.8);
  s.drums(20, 7, { k: 'x..xx...x..xx.', s: '....x.......x.', r: 'x.x.x.x.x.x.x.' }).drums(20, 1, { c: 'x.............' }).drums(27, 1, { k: 'x...x...x...x.', s: '..xx..xx..xxxx' });
  s.mel('cho', 28, `e5:14 | f#5:14 | g5:8 b5:6 | e5:14 | g5:14 | a5:14 | b5:14 | d#6:14`, 0.95).pad('cho', 28, C, 'b3', 0.6);
  s.mel('hrn', 28, `g4:8 c5:6 | a4:8 d5:6 | b4:8 e5:6 | b4:8 g4:6 | c5:8 e5:6 | d5:8 f#5:6 | f#4:8 b4:6 | d#5:8 f#5:6`, 0.9);
  s.arp('stc', 28, C, run, 'e3', 0.8).bass('bass', 28, C, 'r - - - r r r - - - r r r r');
  riffs(s, 28, C, 'X...X.X...xxxx', 0.9);
  s.drums(28, 7, { k: 'x...x.x...x.x.', s: '........x.....', c: 'x.............' }).drums(35, 1, { s: 'x.x.x.x.xxxxXX', f: 'x.x.x.x.x.x.x.' }).drums(28, 7, { k: '.xx..x.xxx.x.x' }, 0.7, 1);
  return s.song(4);
}

/** The avalanche: no time to think. E minor. */
function chase(): Song {
  const s = new Score('chase', 178);
  band(s, { gtr: 0.22 });
  s.add('stc', 'stacc', 0.28, { rev: 0.3, pan: 0.2 }).add('hrn', 'horn', 0.27, { rev: 0.45, pan: -0.15 }).add('str', 'strings', 0.24, { rev: 0.5 }).add('tmp', 'timp', 0.38, { rev: 0.35 });
  const A = 'Em Em C D Em Em C B7', B = 'Am Em Am Em C D B B7', run = '0 0 1 0 2 0 1 0 3 0 2 0 1 0 2 1';
  s.arp('stc', 0, 'Em Em', run, 'e4', 0.8).mel('tmp', 0, 'e2:2 e2 e2 e2 e2 e2 e2 e2 | e2:2 e2 e2 e2 b2 b2 b2 b2', 0.9).drums(0, 1, { c: 'x...............', u: 'x...............' }).drums(1, 1, { s: 'x.x.x.x.xxxxXXXX' });
  const melA = `e5:2 e5 g5 e5 b5:4 a5:2 g5 | g5:2 f#5 e5:4 b4 e5:2 f#5 | g5:4 e5:2 g5 c6:4 b5:2 a5 | a5:2 f#5 d5 f#5 a5:4 d6 |
    b5:4 g5:2 b5 e6:4 d6:2 b5 | b5:2 a5 g5 f#5 e5:4 b5 | c6:4 g5:2 e5 g5:4 c6 | b5:4 a5:2 f#5 d#5:4 f#5:2 a5`;
  for (const at of [2, 10]) {
    s.mel('lead', at, melA, 0.88).arp('stc', at, A, run, 'e4', 0.55).bass('bass', at, A, 'r r r r r r R r r r r r r r f R').pad('str', at, A, 'g4', 0.6);
    riffs(s, at, A, 'xxxxX.xxxxxxX.X.', 0.8);
    s.drums(at, 7, { k: 'x.xxx.xxx.xxx.xx', s: '..x...x...x...x.', h: 'x...x...x...x...' }).drums(at, 1, { c: 'x...............' }).drums(at + 7, 1, { k: 'x...x...x...x...', s: 'xxx.xxx.xxxxxxxx' });
  }
  s.shadow('lead', 'lead2', 10, 8, -2, E_MIN, 0.8);
  s.mel('hrn', 18, `a5:6 b5:2 c6:4 a5 | b5:6 a5:2 g5:4 e5 | a5:6 b5:2 c6:4 e6 | d6:4 b5 g5:8 | e6:6 d6:2 c6:4 g5 | d6:6 c6:2 a5:4 f#5 | d#6:4 b5 f#5 b5 | d#6:4 f#6 a6 f#6`, 0.9, -12);
  s.again(['hrn'], 18, 8, 18, 12, 0.5);
  s.arp('stc', 18, B, '0 1 2 1 0 1 2 1 0 1 3 1 2 1 0 1', 'e4', 0.75).pad('str', 18, B, 'c5', 0.75).bass('bass', 18, B, 'r . r r . r r . r . r r f . R .');
  riffs(s, 18, B, 'X.....X.....X...', 0.85);
  s.drums(18, 7, { k: 'x.....x.....x...', s: '....x.......x...', f: 'x.xx..x.xx..x.xx' }).drums(18, 1, { c: 'x...............' }).drums(22, 1, { c: 'x...............' }).drums(25, 1, { s: 'x.x.x.x.xxxxXXXX', k: 'x...x...x...x...', u: 'x...............' });
  return s.song(2);
}

// ================================================================ outside the fight

/** Title screen: a violin over a harp in an empty hall, then the whole hall. D minor. */
function title(): Song {
  const s = new Score('title', 68);
  s.add('vln', 'violin', 0.36, { rev: 0.7 }).add('harp', 'harp', 0.34, { rev: 0.6, pan: -0.2 }).add('str', 'strings', 0.2, { rev: 0.8 }).add('cho', 'choir', 0.2, { rev: 0.95 });
  s.add('con', 'contra', 0.28, { rev: 0.5 }).add('org', 'organ', 0.13, { rev: 0.8 }).add('hrn', 'horn', 0.22, { rev: 0.7 }).add('tmp', 'timp', 0.4, { rev: 0.5 }).add('drn', 'drone', 0.26, { rev: 0.4 }).add('bell', 'bell', 0.2, { rev: 0.9 });
  const A = 'Dm Bb Gm A Dm F Gm,A Dm', B = 'Bb C Am Dm Gm C F A';
  const melA = `a4:4 d5 f5 e5:2 d5 | d5:8 f5:4 bb4 | bb4:4 d5 g5 f5:2 d5 | e5:8 c#5 | d5:4 f5 a5 g5:2 f5 | a5:8 c6:4 a5 | g5:4 bb5 a5 c#5 | d5:16`;
  const roll = '0 1 2 3 4 3 2 1 0 1 2 3 5 3 2 1';
  s.arp('harp', 0, 'Dm Dm', roll, 'd3', 0.55, 3).pad('drn', 0, 'D5 D5', 'd2', 0.8, 1);
  s.mel('vln', 2, melA, 0.8).arp('harp', 2, A, roll, 'd3', 0.55, 3).bass('con', 2, A, 'r - - - - - - - - - - - - - - -', 1, 0.6).pad('str', 6, 'Dm F Gm,A Dm', 'f4', 0.5);
  s.mel('vln', 10, `f5:6 g5:2 f5:4 d5 | e5:6 f5:2 g5:8 | c6:6 bb5:2 a5:4 e5 | f5:12 d5:4 | bb5:6 a5:2 g5:4 d5 | e5:4 g5 c6:8 | a5:6 g5:2 f5:4 c5 | c#5:4 e5 a5:8`, 0.88);
  s.arp('harp', 10, B, roll, 'bb2', 0.55, 3).pad('str', 10, B, 'f4', 0.65).bass('con', 10, B, 'r - - - - - - - f - - - - - - -', 1, 0.65).pad('cho', 14, 'Gm C F A', 'd4', 0.55);
  s.mel('tmp', 17, '.:8 a2:2 a2 a2 a2', 0.6).drums(17, 1, { u: 'x...............' }, 0.5);
  s.mel('hrn', 18, melA, 0.9, -12).mel('vln', 18, `.:4 a5:8 f5:4 | f5:4 d6:8 bb5:4 | bb5:4 g5 d6:8 | c#6:4 a5 e6:8 | .:4 d6:8 a5:4 | c6:4 f6:8 c6:4 | bb5:4 d6 c#6 e6 | d6:16`, 0.75);
  s.pad('cho', 18, A, 'a4', 0.8).pad('org', 18, A, 'f4', 0.7).pad('str', 18, A, 'd5', 0.7).bass('con', 18, A, 'r - - - - - - - r - - - - - - -', 1, 0.8).arp('harp', 18, A, roll, 'd3', 0.5, 3);
  s.mel('tmp', 18, 'd2:12 d2:4 | bb1:16 | g2:12 g2:4 | a2:12 a2:4 | d2:12 d2:4 | f2:16 | g2:8 a2 | d2:16', 0.8).drums(18, 1, { c: 'x...............' }, 0.5).mel('bell', 18, 'd5:16 | .:16 | .:16 | a4:16 | d5:16 | .:16 | .:16 | d5:16', 0.7);
  return s.song(2);
}

/** A safe room: a worn piano, a harp, someone humming. F major. */
function save(): Song {
  const s = new Score('save', 72);
  s.add('pno', 'piano', 0.4, { rev: 0.6 }).add('harp', 'harp', 0.2, { rev: 0.6, pan: 0.25 }).add('oo', 'oo', 0.17, { rev: 0.9 }).add('con', 'contra', 0.14, { rev: 0.5 }).add('box', 'box', 0.14, { rev: 0.8, pan: -0.3 });
  const A = 'F C Dm Bb F C Bb C', B = 'Dm Am Bb F Gm Dm Bb C';
  s.mel('pno', 0, `c5:4 f5 a5 g5 | g5:4 e5 c5:8 | d5:4 f5 a5 c6 | bb5:4 a5 f5:8 | a5:6 g5:2 f5:4 c5 | e5:8 g5 | d5:4 f5 bb5 a5 | g5:12 .:4`, 0.75);
  s.arp('pno', 0, A, '0 2 3 2 4 2 3 2', 'f3', 0.38, 2).pad('oo', 0, A, 'a4', 0.45);
  s.mel('pno', 8, `a5:8 f5:4 d5 | c5:8 e5 | d5:4 bb4 f5:8 | a5:6 g5:2 f5:8 | g5:4 bb5 d6:8 | a5:8 f5 | f5:4 d5 bb4 d5 | e5:4 g5 c5:8`, 0.75);
  s.arp('harp', 8, B, '0 1 2 3 4 3 2 1', 'd3', 0.6, 3).pad('oo', 8, B, 'a4', 0.6).bass('con', 8, B, 'r - - - - - - - - - - - - - - -', 2, 0.6).arp('box', 8, B, '. . . 3 . . . 4', 'c5', 0.5);
  return s.song(0);
}

function victory(): Song {
  const s = new Score('victory', 116);
  s.add('hrn', 'horn', 0.34, { rev: 0.6 }).add('str', 'strings', 0.22, { rev: 0.6 }).add('org', 'organ', 0.16, { rev: 0.7 }).add('cho', 'choir', 0.22, { rev: 0.8 }).add('tmp', 'timp', 0.42, { rev: 0.4 });
  s.mel('hrn', 0, `d4:3 d4:1 d4:2 d4 a4:8 | g4:2 f4 g4 a4 bb4:4 g4 | a4:4 d5 e5:2 c#5 a4:4 | f#5:16 | ~:16`, 0.95).mel('str', 0, `.:8 f5 | d5:8 g5 | f5:8 e5 | a5:16 | ~:16`, 0.8);
  s.pad('org', 0, 'Dm Gm F,A D D', 'f4', 0.7).pad('cho', 2, 'F,A D D', 'a4', 0.8).mel('tmp', 0, 'd2:8 d2 | g2:8 g2 | f2:8 a2:2 a2 a2 a2 | d2:16 | .:16', 0.9);
  s.drums(0, 1, { c: 'x...............' }).drums(3, 1, { c: 'x...............', B: 'x...............' });
  return s.song(-1, 5);
}
function gameover(): Song {
  const s = new Score('gameover', 62);
  s.add('pno', 'piano', 0.42, { rev: 0.8 }).add('cho', 'choir', 0.2, { rev: 0.95 }).add('con', 'contra', 0.26, { rev: 0.6 }).add('bell', 'bell', 0.22, { rev: 0.9 });
  s.mel('pno', 0, `a5:4 f5 d5 a4 | bb4:4 d5 g5 f5 | e5:8 c#5 | d5:16 | ~:16`, 0.8).pad('cho', 0, 'Dm Gm A Dm Dm', 'd4', 0.7).bass('con', 0, 'Dm Gm A Dm Dm', 'r - - - - - - - - - - - - - - -', 1, 0.7).mel('bell', 3, 'd4:16 | .:16', 0.8);
  return s.song(-1, 5);
}

/** Hollowcrown Pass: snow, distance, one flute. A minor. */
function pass(): Song {
  const s = new Score('pass', 80);
  s.add('flt', 'flute', 0.34, { rev: 0.75 }).add('harp', 'harp', 0.32, { rev: 0.6, pan: -0.25 }).add('str', 'strings', 0.2, { rev: 0.8 }).add('vln', 'violin', 0.3, { rev: 0.65, pan: 0.15 }).add('oo', 'oo', 0.17, { rev: 0.95 });
  s.add('con', 'contra', 0.24, { rev: 0.5 }).add('box', 'box', 0.15, { rev: 0.85, pan: 0.35 }).add('hrn', 'horn', 0.17, { rev: 0.8 });
  const A = 'Am F C G Am F Dm E', B = 'F G Em Am Dm G C E';
  const melA = `a4:4 c5 e5 d5:2 c5 | c5:8 a4:4 f4 | g4:4 c5 e5 g5 | d5:4 b4 d5 g5 | e5:8 a5:4 g5:2 e5 | f5:8 c5:4 a4 | d5:4 f5 a5 f5:2 d5 | e5:8 g#4:4 b4`;
  s.mel('flt', 0, melA, 0.8, 12).arp('harp', 0, A, '0 . 2 . 3 . 4 . 3 . 2 . 1 . 2 .', 'a2', 0.6, 3).pad('oo', 0, A, 'a4', 0.5).arp('box', 4, 'Am F Dm E', '. . 4 . . . 3 .', 'a4', 0.5);
  s.mel('vln', 8, `a5:8 c6:4 a5 | b5:8 g5:4 d5 | g5:8 e5:4 b4 | c5:4 e5 a5:8 | f5:6 e5:2 d5:4 a4 | b4:4 d5 g5:8 | e5:6 d5:2 c5:4 g4 | g#4:4 b4 e5:8`, 0.85);
  s.pad('str', 8, B, 'c5', 0.65).bass('con', 8, B, 'r - - - - - - - f - - - - - - -', 1, 0.65).arp('harp', 8, B, '0 1 2 3 4 3 2 1', 'a2', 0.6, 3);
  s.mel('flt', 16, melA, 0.7, 12).mel('hrn', 16, `a4:12 e4:4 | f4:16 | e4:12 g4:4 | d4:16 | c5:12 a4:4 | a4:16 | f4:8 a4 | b4:8 g#4`, 0.8);
  s.pad('str', 16, A, 'c5', 0.7).pad('oo', 16, A, 'a4', 0.6).bass('con', 16, A, 'r - - - - - - - r - - - - - - -', 1, 0.7).arp('harp', 16, A, '0 1 2 3 4 5 4 3 2 1 2 3 4 3 2 1', 'a2', 0.5, 3);
  s.drums(8, 16, { B: 'x...............' }, 0.35);
  return s.song(0);
}

/** The Undervault: an old organ still playing to no one. D minor. */
function undervault(): Song {
  const s = new Score('undervault', 78);
  s.add('flu', 'flue', 0.32, { rev: 0.7 }).add('flu2', 'flue', 0.25, { rev: 0.7, pan: -0.3 }).add('org', 'organ', 0.15, { rev: 0.8 }).add('cho', 'choir', 0.17, { rev: 0.95 }).add('con', 'contra', 0.28, { rev: 0.5 }).add('drn', 'drone', 0.22, { rev: 0.4 }).add('harp', 'harpsi', 0.3, { rev: 0.6, pan: 0.3 });
  const A = 'Dm Dm Bb A Gm Ed A7 Dm', B = 'F C Gm Dm Bb F Ed A';
  const melA = `d5:8 a4:4 d5:2 e5 | f5:4 e5 d5:8 | d5:4 f5 bb5 a5:2 g5 | a5:8 c#5:4 e5 | g5:8 d5:4 bb4 | bb4:4 g4 e4 g4:2 bb4 | a4:4 c#5 e5 g5 | f5:8 d5`;
  s.mel('flu', 0, melA, 0.8).bass('con', 0, A, 'r - - - - - - - - - - - - - - -', 1, 0.6).pad('drn', 0, 'D5 D5 D5 D5 D5 D5 D5 D5', 'd2', 0.6, 1);
  s.drums(0, 32, { D: 'x..o............' }, 0.55);
  // the same tune enters again an octave down while a second voice winds around it
  s.mel('flu2', 8, melA, 0.8, -12).mel('flu', 8, `.:4 f5 a5 d6 | a5:4 g5 f5:8 | bb5:4 f5 d5 f5 | e5:4 a5 c#6 a5 | bb5:4 d6 bb5 g5 | g5:8 bb5:4 e5 | c#5:4 e5 a5 c#6 | d6:16`, 0.7);
  s.bass('con', 8, A, 'r - - - - - - - r - - - - - - -', 1, 0.65).arp('harp', 8, A, '. 1 2 . . 2 3 .', 'd4', 0.55);
  s.mel('org', 16, `a5:8 f5:4 c5 | g5:8 e5:4 c5 | bb5:6 a5:2 g5:4 d5 | f5:8 a5 | d6:6 c6:2 bb5:4 f5 | a5:8 c6:4 a5 | g5:4 bb5 e5 g5 | a5:12 .:4`, 0.9).pad('org', 16, B, 'f4', 0.65).pad('cho', 16, B, 'a4', 0.75);
  s.bass('con', 16, B, 'r - - - - - - - f - - - - - - -', 1, 0.75);
  s.mel('flu', 24, melA, 0.75).pad('cho', 24, A, 'f4', 0.65).bass('con', 24, A, 'r - - - - - - - r - - - - - - -', 1, 0.7).arp('harp', 24, A, '0 1 2 3 2 1 2 1', 'd4', 0.5).mel('flu2', 24, `f4:16 | a4:8 f4 | d4:8 f4 | e4:8 a4 | bb4:8 g4 | g4:16 | e4:8 a4 | a4:16`, 0.7);
  return s.song(0);
}

/** Kennel Yards: the hunt, with you as the fox. G minor. */
function kennels(): Song {
  const s = new Score('kennels', 140);
  band(s, { lead: 0.32, gtr: 0.18 });
  s.add('hrn', 'horn', 0.33, { rev: 0.5, pan: -0.15 }).add('stc', 'stacc', 0.26, { rev: 0.35, pan: 0.25 }).add('str', 'strings', 0.24, { rev: 0.5 }).add('harp', 'harpsi', 0.3, { rev: 0.3, pan: -0.3 });
  const A = 'Gm Gm Eb F Gm Cm D D', B = 'Bb F Gm Dm Eb Bb Cm D';
  const melA = `g4:2 bb4 d5:4 g5:2 f5 d5 c5 | bb4:4 g4 d5:8 | eb5:4 g5:2 eb5 bb4:4 eb5:2 f5 | f5:4 a5:2 f5 c5:4 a4:2 c5 |
    d5:2 g5 bb5:4 a5:2 g5 f5 d5 | eb5:4 c5 g5 eb5:2 c5 | d5:2 f#5 a5:4 c6:2 a5 f#5 d5 | a5:8 f#5:4 d5`;
  const gallop = { k: 'x.xxx.xxx.xxx.xx', s: '....x.......x...', h: 'x...x...x...x...', j: '..x...x...x...x.' };
  for (const at of [0, 8]) {
    s.mel('lead', at, melA, 0.85).bass('bass', at, A, 'r . r r r . r r r . r r f . R R').arp('harp', at, A, '0 . 1 2 0 . 1 2 0 . 1 2 3 . 2 1', 'g3', 0.6);
    riffs(s, at, A, at ? 'x.xxx.xxX.xxX.X.' : 'x.xxx.xxx.xxX...', 0.75);
    s.drums(at, 7, gallop).drums(at, 1, { c: 'x...............' }).drums(at + 7, 1, { k: 'x.xxx.xxx.xxx.xx', s: '....x...x.xxxxxx' });
  }
  s.shadow('lead', 'lead2', 8, 8, -2, G_MIN).pad('str', 8, A, 'd5', 0.6);
  // the horns sound across the yard
  s.mel('hrn', 16, `d5:4 d5:2 f5 bb5:8 | c6:4 a5:2 c6 f5:8 | bb5:4 g5:2 bb5 d6:8 | a5:4 f5 d5:8 | g5:4 g5:2 bb5 eb6:8 | d6:4 bb5 f5:8 | eb5:4 g5 c6 g5 | f#5:4 a5 d6:8`, 0.95, -12);
  s.shadow('hrn', 'lead2', 20, 4, 2, G_MIN, 0.5);
  s.arp('stc', 16, B, '0 . 1 2 0 . 1 2 3 . 2 1 2 . 1 0', 'bb3', 0.75).pad('str', 16, B, 'd5', 0.7).bass('bass', 16, B, 'r . r r R . r r r . r r f . f R');
  riffs(s, 20, 'Eb Bb Cm D', 'X.......X.....X.', 0.7);
  s.drums(16, 4, { f: 'x.xxx.x.x.xxx.x.', j: '..x...x...x...x.', k: 'x.......x.......' }).drums(20, 3, gallop).drums(20, 1, { c: 'x...............' }).drums(23, 1, { k: 'x...x...x...x...', s: 'x.xxx.xxx.xxxxxx' });
  return s.song(0);
}

/** The Belfry: a waltz inside the bells, rung down in changes. B minor. */
function belfry(): Song {
  const s = new Score('belfry', 98, 12);
  s.add('bell', 'bell', 0.26, { rev: 0.8, pan: 0.2 }).add('big', 'bell', 0.32, { rev: 0.9, pan: -0.2 }).add('vln', 'violin', 0.34, { rev: 0.6 }).add('str', 'strings', 0.2, { rev: 0.7 }).add('org', 'organ', 0.12, { rev: 0.7 });
  s.add('stc', 'stacc', 0.24, { rev: 0.5, pan: -0.25 }).add('con', 'contra', 0.28, { rev: 0.4 }).add('cho', 'choir', 0.18, { rev: 0.9 });
  const A = 'Bm G Em F# Bm D Em F#', B = 'G D Em Bm G A F# F#';
  const changes = '5 4 3 2 1 0', waltz = '. . 1 . 2 .';
  const melA = `b4:4 d5 f#5 | g5:8 d5:4 | e5:4 g5 b5 | a#5:8 f#5:4 | b5:6 a5:2 f#5:4 | a5:8 f#5:4 | g5:4 e5 b4 | c#5:4 f#5:8`;
  s.arp('bell', 0, A, changes, 'f#4', 0.6).mel('big', 0, `b2:12 | . | e3:12 | . | b2:12 | . | e3:12 | f#3`, 0.8).pad('org', 0, A, 'f#4', 0.4);
  for (const at of [8, 24]) s.mel('vln', at, melA, 0.85).arp('stc', at, A, waltz, 'b3', 0.7).bass('con', at, A, 'r - - - - - - - . . . .', 1, 0.75).arp('bell', at, A, changes, 'f#4', at === 8 ? 0.35 : 0.5).pad('str', at, A, 'd5', at === 8 ? 0.4 : 0.7).drums(at, 8, { D: 'x...........', j: '....x...x...' }, 0.6);
  s.mel('vln', 16, `b5:8 g5:4 | a5:8 f#5:4 | g5:6 f#5:2 e5:4 | d5:4 f#5 b5 | d6:8 b5:4 | c#6:6 b5:2 a5:4 | a#5:4 c#6 f#6 | e6:4 c#6 a#5`, 0.9);
  s.pad('cho', 16, B, 'b4', 0.75).pad('str', 16, B, 'd5', 0.6).bass('con', 16, B, 'r - - - f - - - r - - -', 1, 0.8).arp('stc', 16, B, '0 2 1 2 3 2', 'b3', 0.65).mel('big', 16, `g2:12 | . | e3:12 | b2 | g2:12 | a2 | f#3:12 | .`, 0.85);
  s.drums(16, 8, { D: 'x.....o.x...', j: '....x...x...', r: 'x...........' }, 0.7);
  s.mel('big', 24, `b2:12 | . | e3:12 | . | b2:12 | d3 | e3:12 | f#3`, 0.85).pad('cho', 24, A, 'b4', 0.7);
  return s.song(0);
}

/** Rimeworks Aqueduct: glass and slow water. F minor. */
function aqueduct(): Song {
  const s = new Score('aqueduct', 72);
  s.add('box', 'box', 0.3, { rev: 0.85 }).add('harp', 'harp', 0.28, { rev: 0.7, pan: -0.3 }).add('oo', 'oo', 0.2, { rev: 0.95 }).add('drn', 'drone', 0.24, { rev: 0.5 }).add('vln', 'violin', 0.26, { rev: 0.8, pan: 0.2 }).add('con', 'contra', 0.22, { rev: 0.6 }).add('box2', 'box', 0.14, { rev: 0.95, pan: 0.5 });
  const A = 'Fm Fm Db Eb Fm Bbm C C', B = 'Db Ab Eb Fm Db Ab Bbm C';
  const melA = `c5:8 ab4:4 f4 | f4:4 ab4 c5:8 | db5:8 f5:4 ab5 | g5:8 eb5:4 bb4 | c5:4 f5 ab5 c6 | bb5:8 f5:4 db5 | g5:8 e5:4 c5 | e5:12 .:4`;
  const drip = '0 . 3 . . 2 . 4 . . 1 . 3 . . .';
  s.mel('box', 0, melA, 0.8, 12).arp('harp', 0, A, drip, 'f3', 0.55, 3).pad('drn', 0, 'F5 F5 F5 F5 F5 F5 C5 C5', 'f2', 0.7, 1).pad('oo', 4, 'Fm Bbm C C', 'ab4', 0.45);
  // the box again, three steps late and far away: its own echo down the channel
  s.mel('box2', 0, `.:3 c5:8 ab4:4 .:1 | .:3 f4:4 ab4 c5:5 | .:3 db5:8 f5:4 .:1 | .:3 g5:8 eb5:4 .:1 | .:3 c5:4 f5 ab5 .:1 | .:3 bb5:8 f5:4 .:1 | .:3 g5:8 e5:4 .:1 | .:3 e5:12 .:1`, 0.7, 12);
  s.mel('vln', 8, `ab5:8 f5:4 db5 | eb5:8 c5 | g5:8 bb5:4 eb5 | ab5:12 f5:4 | f5:4 ab5 db6:8 | c6:8 ab5:4 eb5 | db5:4 f5 bb5:8 | c6:4 g5 e5:8`, 0.75);
  s.pad('oo', 8, B, 'ab4', 0.7).arp('harp', 8, B, '0 1 2 3 4 3 2 1', 'f3', 0.5, 3).bass('con', 8, B, 'r - - - - - - - - - - - - - - -', 1, 0.6).arp('box2', 8, B, '. . . . 4 . . . . . 3 . . . . .', 'ab5', 0.6);
  s.drums(0, 16, { w: '......o.........' }, 0.35);
  return s.song(0);
}

/** The Ashen Library: a music-box waltz kept by a clock. D minor. */
function library(): Song {
  const s = new Score('library', 92, 12);
  s.add('box', 'box', 0.3, { rev: 0.7 }).add('harp', 'harp', 0.3, { rev: 0.5, pan: -0.25 }).add('vln', 'violin', 0.3, { rev: 0.6, pan: 0.15 }).add('cel', 'violin', 0.24, { rev: 0.5, pan: -0.15 }).add('con', 'contra', 0.2, { rev: 0.4 }).add('oo', 'oo', 0.15, { rev: 0.9 }).add('pno', 'piano', 0.24, { rev: 0.6 });
  const A = 'Dm Bb Gm A Dm F Ed A', B = 'F C Dm Am Bb F Gm A7';
  const melA = `d5:4 f5 a5 | bb5:6 a5:2 f5:4 | g5:4 bb5 d6 | c#6:8 a5:4 | f5:4 a5 d6 | c6:6 a5:2 f5:4 | g5:4 e5 bb4 | a4:4 c#5 e5`;
  const oom = '0 . 2 . 3 .';
  s.drums(0, 32, { q: 'x.....o.....' }, 0.6);
  s.mel('box', 0, melA, 0.8).arp('harp', 0, A, oom, 'd3', 0.55, 2);
  s.mel('vln', 8, melA, 0.8).arp('harp', 8, A, oom, 'd3', 0.55, 2).mel('cel', 8, `a4:12 | d4:8 f4:4 | bb4:8 g4:4 | e4:12 | d4:8 a4:4 | a4:12 | bb4:8 g4:4 | e4:12`, 0.7).bass('con', 8, A, 'r - - - - - - - . . . .', 1, 0.6).pad('oo', 8, A, 'f4', 0.4);
  s.mel('pno', 16, `a5:8 c6:4 | g5:8 e5:4 | f5:6 e5:2 d5:4 | e5:4 c5 a4 | d5:4 f5 bb5 | a5:8 f5:4 | g5:4 bb5 d5 | c#5:4 e5 g5`, 0.8).arp('harp', 16, B, '0 1 2 3 2 1', 'c3', 0.5, 2).pad('oo', 16, B, 'a4', 0.6).bass('con', 16, B, 'r - - - - - - - r - - -', 1, 0.6);
  s.mel('box', 24, melA, 0.7, 12).mel('vln', 24, `a4:4 d5 f5 | f5:6 d5:2 bb4:4 | d5:4 g5 bb5 | a5:8 e5:4 | a5:4 f5 a5 | a5:6 f5:2 c5:4 | bb4:4 g4 e4 | e4:4 a4 c#5`, 0.75).arp('harp', 24, A, '0 1 2 3 2 1', 'd3', 0.5, 2).bass('con', 24, A, 'r - - - - - - - f - - -', 1, 0.65).pad('oo', 24, A, 'f4', 0.55);
  return s.song(0);
}

/** The Lichyard: a funeral that never ended. E minor. */
function lichyard(): Song {
  const s = new Score('lichyard', 70, 12);
  s.add('cel', 'violin', 0.36, { rev: 0.6 }).add('bell', 'bell', 0.24, { rev: 0.9, pan: 0.2 }).add('oo', 'oo', 0.2, { rev: 0.95 }).add('con', 'contra', 0.28, { rev: 0.5 }).add('harp', 'harp', 0.24, { rev: 0.6, pan: -0.25 }).add('cho', 'choir', 0.18, { rev: 0.95 }).add('drn', 'drone', 0.2, { rev: 0.4 });
  const A = 'Em C Am B Em G F#d B', B = 'C G Am Em C G B B';
  const melA = `e4:8 g4:4 | g4:6 f#4:2 e4:4 | c5:8 a4:4 | b4:8 f#4:4 | b4:6 c5:2 b4:4 | d5:8 b4:4 | a4:4 c5 f#4 | d#4:4 f#4 b4`;
  s.mel('cel', 0, melA, 0.85).bass('con', 0, A, 'r - - - - - - - - - - -', 1, 0.6).mel('bell', 0, `e4:12 | . | . | b4 | e4:12 | . | . | b4`, 0.7).arp('harp', 0, A, '0 . 2 . 3 .', 'e3', 0.4, 3);
  s.drums(0, 24, { B: 'x...........', D: '........o...' }, 0.5);
  s.mel('oo', 8, `g5:12 | d5:8 g5:4 | e5:8 c5:4 | b4:12 | e5:8 g5:4 | b5:8 d5:4 | d#5:8 f#5:4 | b5:12`, 0.85).pad('oo', 8, B, 'g4', 0.45).pad('cho', 8, B, 'e4', 0.5).arp('harp', 8, B, '0 1 2 3 4 3', 'c3', 0.5, 3).bass('con', 8, B, 'r - - - - - - - f - - -', 1, 0.65);
  s.mel('cel', 16, melA, 0.9, 12).mel('oo', 16, `b4:12 | c5 | e5:8 c5:4 | d#5:12 | g5:12 | g5 | c5:8 a4:4 | b4:12`, 0.7).pad('cho', 16, A, 'g4', 0.65).bass('con', 16, A, 'r - - - - - - - r - - -', 1, 0.75).mel('bell', 16, `e4:12 | . | a4 | . | e4:12 | . | f#4 | b4`, 0.75).arp('harp', 16, A, '0 1 2 3 2 1', 'e3', 0.45, 3);
  return s.song(0);
}

/** The Drowned Deeps: light a long way up. C# minor. */
function deeps(): Song {
  const s = new Score('deeps', 62);
  s.add('oo', 'oo', 0.24, { rev: 0.95 }).add('harp', 'harp', 0.32, { rev: 0.75, pan: -0.2 }).add('drn', 'drone', 0.27, { rev: 0.5 }).add('cho', 'choir', 0.17, { rev: 0.95 }).add('pno', 'piano', 0.3, { rev: 0.85, pan: 0.2 }).add('con', 'contra', 0.24, { rev: 0.6 });
  const A = 'C#m A F#m G# C#m E F#m G#7', B = 'A E B C#m A E F#m G#';
  const wave = '0 1 2 3 4 5 6 5 4 3 2 3 4 3 2 1';
  s.mel('pno', 0, `g#4:8 c#5:4 e5 | e5:8 c#5:4 a4 | f#5:8 a5:4 f#5 | d#5:12 g#4:4 | c#5:4 e5 g#5:8 | b5:8 g#5:4 e5 | a5:8 f#5:4 c#5 | d#5:12 .:4`, 0.8).arp('harp', 0, A, wave, 'c#3', 0.5, 4).pad('drn', 0, 'C#5 A5 F#5 G#5 C#5 E5 F#5 G#5', 'c#2', 0.7, 1);
  s.mel('oo', 8, `c#5:8 e5:4 a5 | g#5:8 e5:4 b4 | f#5:8 d#5:4 b4 | e5:12 c#5:4 | a5:8 c#6:4 a5 | g#5:8 b5:4 g#5 | f#5:4 a5 c#6:8 | c6:8 g#5`, 0.85).pad('cho', 8, B, 'e4', 0.6).arp('harp', 8, B, wave, 'a2', 0.45, 4).bass('con', 8, B, 'r - - - - - - - - - - - f - - -', 1, 0.65);
  s.drums(0, 16, { B: 'x.........o.....' }, 0.4);
  s.arp('pno', 12, 'A E F#m G#', '. . . . 5 . . . . . 4 . . . . .', 'g#4', 0.5);
  return s.song(0);
}

/** The Serpent Temple: hand drums, a flute that winds and doubles back. A, with a flattened second. */
function temple(): Song {
  const s = new Score('temple', 106);
  s.add('flt', 'flute', 0.38, { rev: 0.5, pan: 0.1 }).add('harp', 'harp', 0.3, { rev: 0.4, pan: -0.3 }).add('vln', 'violin', 0.3, { rev: 0.5 }).add('stc', 'stacc', 0.24, { rev: 0.4, pan: 0.3 }).add('con', 'contra', 0.27, { rev: 0.4 }).add('drn', 'drone', 0.24, { rev: 0.3 }).add('cho', 'choir', 0.17, { rev: 0.8 }).add('bass', 'bass', 0.26, { rev: 0.05 });
  const A = 'A A Bb A Dm A Bb A', B = 'Dm C Bb A Gm F Bb A';
  const melA = `a4:2 bb4 c#5:4 e5 d5:2 c#5 | bb4:2 c#5 a4:4 . e5:2 f5 | d5:2 f5 bb5:4 a5:2 g5 f5 d5 | e5:4 c#5:2 d5 a4:4 a4:2 c#5 |
    d5:4 f5:2 a5 g5 f5 e5 d5 | c#5:2 e5 a5:4 g5:2 f5 e5:4 | f5:2 d5 bb4 d5 f5 g5 f5:4 | e5:4 f5:2 e5 c#5:4 a4`;
  const hands = { D: 'x..x..x...x.x...', d: '.xo.xo.xx.o.xoxo', j: '....x.......x...' };
  s.drums(0, 32, hands, 0.75).drums(15, 1, { f: '........x.xxx.xx' }).drums(31, 1, { f: '........x.xxx.xx' });
  s.pad('drn', 0, 'A5 A5 A5 A5 A5 A5 A5 A5', 'a2', 0.75, 1);
  s.mel('flt', 0, melA, 0.85).bass('bass', 0, A, 'r . . r . . r . f . . r . . R .', 1, 0.7);
  s.mel('flt', 8, melA, 0.85).mel('vln', 8, `c#5:16 | e5:8 c#5 | d5:8 f5 | e5:16 | a4:8 d5 | c#5:8 e5 | d5:16 | c#5:16`, 0.6).arp('harp', 8, A, '0 . 2 1 . 3 2 . 0 . 2 1 . 3 4 .', 'a3', 0.6).bass('bass', 8, A, 'r . . r . . r . f . . r . . R .', 1, 0.75);
  s.mel('vln', 16, `d5:6 e5:2 f5:4 a5 | g5:6 f5:2 e5:4 c5 | f5:6 g5:2 f5:4 d5 | e5:8 c#5 | bb5:6 a5:2 g5:4 d5 | a5:6 g5:2 f5:4 c5 | d5:4 f5 bb5 f5 | e5:4 c#5 a4:8`, 0.9);
  s.pad('cho', 16, B, 'a4', 0.65).arp('stc', 16, B, '0 . 1 2 . 1 2 3 . 2 1 . 2 1 0 .', 'a3', 0.7).bass('con', 16, B, 'r - - - - - - - f - - - - - - -', 1, 0.7).bass('bass', 16, B, 'r . . r . . r . f . . r . . R .', 1, 0.75);
  s.mel('flt', 24, melA, 0.8, 12).mel('vln', 24, melA, 0.75).arp('stc', 24, A, '0 . 1 2 . 1 2 3 . 2 1 . 2 1 0 .', 'a3', 0.65).pad('cho', 24, A, 'e4', 0.65).bass('bass', 24, A, 'r . . r . . r . f . . r . . R .', 1, 0.8).pad('drn', 24, 'A5 A5 A5 A5 A5 A5 A5 A5', 'a2', 0.75, 1);
  return s.song(0);
}

/** The Warden's Gaol: a chain gang's march. C minor. */
function gaol(): Song {
  const s = new Score('gaol', 86);
  s.add('hrn', 'horn', 0.34, { rev: 0.55, pan: -0.1 }).add('con', 'contra', 0.32, { rev: 0.4 }).add('cho', 'choir', 0.21, { rev: 0.85 }).add('stc', 'stacc', 0.24, { rev: 0.45, pan: 0.25 }).add('org', 'organ', 0.12, { rev: 0.7 }).add('tmp', 'timp', 0.38, { rev: 0.4 }).add('cel', 'violin', 0.26, { rev: 0.5, pan: 0.15 });
  const A = 'Cm Cm Ab G Cm Fm Dd G7', B = 'Ab Eb Bb Cm Ab Eb G G';
  const melA = `c4:6 eb4:2 g4:4 f4:2 eb4 | eb4:6 d4:2 c4:8 | c4:6 eb4:2 ab4:4 g4:2 eb4 | d4:8 b3 | c4:4 g4 c5:6 bb4:2 | ab4:4 f4 c4:8 | f4:4 ab4 d5:6 c5:2 | b4:4 d5 g4:8`;
  const march = { k: 'x.......x.......', z: '....x.......x...', s: '..........o.o...', A: '........o.......' };
  for (const at of [0, 16]) s.mel('hrn', at, melA, 0.9).bass('con', at, A, 'r - - . r - - . r - - . f - r -', 1, 0.8).drums(at, 8, march, 0.75).arp('stc', at, A, '0 . . 0 1 . . 1 2 . . 2 1 . 0 .', 'c3', at ? 0.7 : 0.5);
  s.mel('cho', 8, `c5:12 eb5:4 | bb4:12 g4:4 | d5:8 f5 | eb5:12 c5:4 | ab5:8 eb5 | g5:12 bb5:4 | d5:8 g5 | b4:16`, 0.9).pad('cho', 8, B, 'eb4', 0.55).pad('org', 8, B, 'eb4', 0.6).bass('con', 8, B, 'r - - - - - - - r - - - f - - -', 1, 0.8);
  s.mel('tmp', 8, `ab2:8 ab2:4 ab2 | eb2:16 | bb1:8 bb1:4 bb1 | c2:16 | ab2:8 ab2:4 ab2 | eb2:16 | g2:8 g2:4 g2 | g2:4 g2 g2:2 g2 g2 g2`, 0.8).drums(8, 8, { B: 'x...............', z: '........x.......' }, 0.6);
  s.mel('cel', 16, `g4:12 eb4:4 | c5:8 g4 | eb5:12 c5:4 | b4:8 d5 | eb5:12 c5:4 | c5:8 ab4 | ab4:8 f4 | f4:8 d4`, 0.75).pad('org', 16, A, 'eb4', 0.55);
  return s.song(0);
}

/** The Cinderworks: the hammers never stopped. D minor. */
function forge(): Song {
  const s = new Score('forge', 136);
  band(s, { gtr: 0.24 });
  s.add('hrn', 'horn', 0.3, { rev: 0.45, pan: -0.15 }).add('stc', 'stacc', 0.24, { rev: 0.3, pan: 0.25 }).add('str', 'strings', 0.25, { rev: 0.5 }).add('org', 'organ', 0.18, { rev: 0.5 });
  const A = 'Dm Dm Bb C Dm Gm Bb A', B = 'Gm Dm Eb Bb Gm Dm A A';
  const works = { k: 'x..x..x.x..x..x.', s: '....x.......x...', A: 'x...x...x...x.x.', h: '..x...x...x...x.' };
  riffs(s, 0, 'Dm Dm Dm Dm', 'x..x..x.xxX...X.', 0.9);
  s.bass('bass', 0, 'Dm Dm Dm Dm', 'r . . r . . r . r r R . . . f .').drums(0, 2, { A: 'x...x...x...x.x.' }).drums(2, 2, works).drums(0, 1, { B: 'x...............' });
  const melA = `d5:2 d5 f5 d5 a5:4 g5:2 f5 | a5:2 f5 d5:4 a4 d5:2 f5 | d5:2 f5 bb5:4 a5:2 f5 d5:4 | e5:2 g5 c6:4 bb5:2 g5 e5:4 |
    f5:2 a5 d6:4 c6:2 a5 f5:4 | g5:2 bb5 d6:4 bb5:2 g5 d5:4 | f5:2 d5 f5 bb5 d6:4 bb5 | c#6:4 a5 e5 a5`;
  for (const at of [4, 12]) {
    s.mel('lead', at, melA, 0.86).bass('bass', at, A, 'r . . r . . r . r r R . . . f .').pad('org', at, A, 'f4', 0.5);
    riffs(s, at, A, 'x..x..x.xxX...X.', 0.85);
    s.drums(at, 7, works).drums(at, 1, { c: 'x...............' }).drums(at + 7, 1, { k: 'x...x...x...x...', s: '....x.x.x.xxxxxx', A: 'x...x...x...x...' });
  }
  s.shadow('lead', 'lead2', 12, 8, -2, D_MIN, 0.8).arp('stc', 12, A, '0 0 1 0 2 0 1 0 3 0 2 0 1 0 2 1', 'd4', 0.55);
  s.mel('hrn', 20, `d5:3 d5 d5:2 g5:8 | a5:3 a5 f5:2 d5:8 | g5:3 g5 bb5:2 eb6:8 | d6:6 c6:2 bb5:4 f5 | bb5:3 bb5 bb5:2 d6:8 | a5:3 a5 d6:2 f6:8 | e6:6 d6:2 c#6:4 a5 | c#6:4 e6 a5:8`, 0.95, -12);
  s.pad('str', 20, B, 'd5', 0.8).arp('stc', 20, B, '0 1 2 0 1 2 0 1 2 0 1 2 3 2 1 0', 'd4', 0.7).bass('bass', 20, B, 'r . . r . . r . r . . r . . f .');
  riffs(s, 20, B, 'X..X..X.X.......', 0.85);
  s.drums(20, 7, { k: 'x..x..x.x.....x.', s: '........x.......', A: 'x.......x.......', f: '..........x.xx.x' }).drums(20, 1, { c: 'x...............' }).drums(27, 1, { k: 'x...x...x...x...', s: 'x.xxx.xxx.xxXXXX', A: 'x...x...x...x...' });
  return s.song(4);
}

/** The Mirror Vault: eight bars, then the same eight bars played backwards. B minor. */
function vault(): Song {
  const s = new Score('vault', 78);
  s.add('box', 'box', 0.3, { rev: 0.85, pan: -0.25 }).add('box2', 'box', 0.24, { rev: 0.85, pan: 0.25 }).add('oo', 'oo', 0.2, { rev: 0.95 }).add('harp', 'harp', 0.26, { rev: 0.7 }).add('con', 'contra', 0.2, { rev: 0.6 }).add('vln', 'violin', 0.26, { rev: 0.7 }).add('cho', 'choir', 0.16, { rev: 0.95 });
  const fwd = ['Bm', 'G', 'Em', 'F#', 'Bm', 'D', 'Em', 'F#'], prog = [...fwd, ...fwd.slice().reverse()].join(' ');
  const bars = ['b4:4 d5 f#5 b5', 'g5:4 b5 d6 b5', 'e5:4 g5 b5 e6', 'c#6:4 a#5 f#5 c#5', 'd5:4 f#5 b5 d6', 'a5:4 d6 f#5 a5', 'g5:4 b5 e5 g5', 'f#5:4 a#5 c#6 f#6'];
  // turned round by hand, note for note
  const flip = (b: string) => b.replace(':4', '').split(' ').reverse().join(' ').replace(/^(\S+)/, '$1:4');
  const line = [...bars, ...bars.slice().reverse().map(flip)].join(' | ');
  for (const at of [0, 16]) {
    s.mel('box', at, line, 0.8).arp('harp', at, prog, '0 1 2 3 4 3 2 1', 'b2', 0.45, 3).pad('oo', at, prog, 'f#4', at ? 0.6 : 0.45).bass('con', at, prog, 'r - - - - - - - - - - - - - - -', 1, 0.55);
  }
  // second time round its reflection plays along: the tune from its far end
  s.mel('box2', 16, line, 0.6, 12).pad('cho', 16, prog, 'd4', 0.6);
  const vl = ['f#5:16', 'd5:8 g5', 'b5:16', 'a#5:8 f#5', 'f#5:8 b5', 'a5:16', 'b5:8 g5', 'c#6:16'];
  s.mel('vln', 16, [...vl, ...vl.slice().reverse()].join(' | '), 0.7);
  return s.song(0);
}

/** Rimecrown Heights: horns across a white valley. G minor. */
function heights(): Song {
  const s = new Score('heights', 90);
  s.add('hrn', 'horn', 0.34, { rev: 0.7, pan: -0.1 }).add('hrn2', 'horn', 0.22, { rev: 0.7, pan: 0.25 }).add('str', 'strings', 0.22, { rev: 0.7 }).add('cho', 'choir', 0.18, { rev: 0.9 }).add('con', 'contra', 0.28, { rev: 0.5 }).add('tmp', 'timp', 0.4, { rev: 0.5 }).add('stc', 'stacc', 0.22, { rev: 0.5, pan: 0.3 }).add('flt', 'flute', 0.26, { rev: 0.7, pan: 0.2 });
  const A = 'Gm Eb Bb F Gm Cm Eb D', B = 'Bb F Gm Eb Bb F Cm D';
  const melA = `g4:6 d5 g5:4 | g5:4 eb5 bb4:8 | d5:6 f5 bb5:4 | a5:6 f5:2 c5:8 | g5:6 bb5 d6:4 | c6:6 g5:2 eb5:4 g5 | bb5:4 g5 eb5 g5:2 bb5 | a5:8 f#5:4 d5`;
  const tmp = `g2:8 g2:2 g2 d2:4 | eb2:8 eb2:4 bb1 | bb1:8 bb1:2 bb1 f2:4 | f2:8 f2:4 c2 | g2:8 g2:2 g2 d2:4 | c2:8 c2:4 g2 | eb2:8 eb2:4 bb1 | d2:4 d2 d2:2 d2 d2 d2`;
  s.mel('hrn', 0, melA, 0.88, -12).pad('str', 0, A, 'g4', 0.5).bass('con', 0, A, 'r - - - - - - - r - - - f - - -', 1, 0.7).mel('tmp', 0, tmp, 0.55);
  s.mel('flt', 8, `.:8 d6:2 c6 bb5 a5 | g5:8 .:8 | .:8 f5:2 g5 a5 bb5 | c6:8 . | .:8 g5:2 a5 bb5 d6 | eb6:8 c6 | .:8 bb5:4 g5 | a5:8 .`, 0.7);
  s.mel('hrn', 8, melA, 0.92, -12).shadow('hrn', 'hrn2', 8, 8, -2, G_MIN, 0.8).pad('str', 8, A, 'd5', 0.65).bass('con', 8, A, 'r - - - f - - - r - - - f - - -', 1, 0.75).mel('tmp', 8, tmp, 0.75).arp('stc', 8, A, '0 . 1 2 . 1 2 . 3 . 2 1 . 2 1 .', 'g3', 0.55);
  s.mel('str', 16, `d6:8 bb5:4 f5 | c6:8 a5:4 c6 | bb5:6 a5:2 g5:4 d5 | g5:8 bb5 | f5:4 bb5 d6:8 | c6:6 bb5:2 a5:4 f5 | eb5:4 g5 c6:8 | a5:8 d6`, 1).pad('cho', 16, B, 'bb4', 0.8).pad('hrn', 16, B, 'f4', 0.5);
  s.bass('con', 16, B, 'r - - - - - - - f - - - r - - -', 1, 0.8).arp('stc', 16, B, '0 1 2 3 2 1 2 1 0 1 2 3 4 3 2 1', 'g3', 0.6);
  s.drums(8, 8, { B: 'x.......o.......' }, 0.5).drums(16, 7, { B: 'x.......x.......', s: '....o..o....o.oo' }, 0.6).drums(16, 1, { c: 'x...............' }, 0.6).drums(23, 1, { s: 'o.o.o.o.xxxxxxxx', B: 'x...............', u: 'x...............' }, 0.6);
  return s.song(0);
}

export const SONGS: Record<string, () => Song> = {
  title, castle, catacombs, boss, boss2, chase, save, victory, gameover, pass, undervault, kennels, belfry,
  aqueduct, library, lichyard, deeps, temple, gaol, forge, vault, heights,
};
