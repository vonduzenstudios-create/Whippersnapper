/**
 * How loud each song plays, so a quiet one isn't lost and a loud one doesn't shout. Measured with
 * `npm run audio -- songs 60`: fights and marches sit near -17 dB, quiet places near -21.
 */
export const SONG_LEVEL: Record<string, number> = {
  temple: 1.08,
  kennels: 0.94,
  vault: 1.66,
  boss2: 1.01,
  heights: 1.14,
  forge: 1.04,
  castle: 1.05,
  gameover: 1.45,
  chase: 0.93,
  boss: 0.93,
  belfry: 1.26,
  save: 1.60,
  title: 1.30,
  pass: 1.17,
  library: 1.60,
  catacombs: 1.24,
  lichyard: 1.04,
  victory: 1.15,
  undervault: 1.41,
  deeps: 1.38,
  aqueduct: 1.50,
  gaol: 1.24,
  throat: 1.57,
  theatre: 1.46,
  clock: 1.29,
  glasshouse: 1.30,
  observatory: 1.50,
  chapel: 1.38,
  mire: 1.27,
  rampart: 1.10,
  roofs: 1.32,
  ossuary: 1.13,
};

/** The kinds of place a sound can echo in (see `renderSpace`), and which zones are which. Anything not listed is a hall. */
export type Space = 'hall' | 'cave' | 'open' | 'room';
export const SPACE_OF: Record<string, Space> = {
  pass: 'open', kennels: 'open', lichyard: 'open', heights: 'open', strand: 'open', causeway: 'open', gardens: 'open', rampart: 'open', roofs: 'open',
  catacombs: 'cave', deeps: 'cave', aqueduct: 'cave', undercroft: 'cave', seacaves: 'cave', undervault: 'cave', lair: 'cave', throat: 'cave', mire: 'cave', ossuary: 'cave',
  library: 'room', archive: 'room', scriptorium: 'room', gaol: 'room', penance: 'room', clock: 'room', glasshouse: 'room',
};
/** Length in seconds, how fast the top end dies, how loud, and the first few echoes off the walls (ms). */
export const SPACES: Record<Space, { len: number; dark: number; level: number; early: number[] }> = {
  hall: { len: 2.9, dark: 1, level: 0.5, early: [19, 31, 47, 71, 97] },
  cave: { len: 3.8, dark: 2.2, level: 0.55, early: [27, 58, 83, 131, 190] },
  open: { len: 1.7, dark: 1.6, level: 0.32, early: [140, 265, 390] }, // no walls, just the far side of the valley
  room: { len: 1.1, dark: 1.4, level: 0.4, early: [7, 12, 17, 23, 34] },
};
