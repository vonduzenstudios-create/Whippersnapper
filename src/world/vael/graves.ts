// The Lichyard (east of the Mouth, open from the start: the Chain Grapple) and the Catacombs
// (west of the Gullet: a third of them open from the start, the rest behind a slide gap).
import type { Spec } from '../abbey_kit';
import { ashfire, blocks, chamber, cubby, ramp } from './kit';

export const LICHYARD: Spec[] = [
  {
    id: 'li_gate', name: 'The Lychgate', zone: 'lichyard', theme: 'graveyard', at: [22, -1, 3, 2], open: true,
    build: (k) => {
      k.block(10, 18, 2, 5).block(20, 18, 2, 5).block(9, 16, 14, 2); // the gate's roofed arch, open below
      k.ledge(24, 22, 5);
      blocks(k, [34, 24, 3], [44, 23, 4], [56, 24, 3]);
      k.item(15, 15, 'potion').sign(28, 25, 'vk_lych');
      k.candles([16, 15], [35, 23], [45, 22], [57, 23]);
      k.foes('z32 z50 x40 b16@10');
    },
  },
  {
    id: 'li_rows', name: "Mourners' Rows", zone: 'lichyard', theme: 'graveyard', at: [25, -1, 4, 2], open: true,
    build: (k) => {
      blocks(k, [8, 24, 3], [18, 24, 3], [42, 24, 3], [84, 24, 3]);
      k.ledges([[50, 22, 5], [54, 18, 6], [46, 14, 6]]); // the hanging tree
      cubby(k, 62, 9, 'L');
      k.item(66, 25, 'acc_blood').item(48, 13, 'life_up').ledge(62, 21, 9);
      k.sign(30, 25, 'drop').sign(76, 25, 'vk_rows');
      k.candles([9, 23], [19, 23], [43, 23], [57, 17], [85, 23]);
      k.foes('x24 x52 z14 z58 z80 f70@14');
    },
  },
  {
    id: 'li_mauso', name: 'Mausoleum of the Bound', zone: 'lichyard', theme: 'catacomb', at: [29, -2, 2, 3],
    build: (k) => {
      // a stair of tombs round the walls; the topmost needs the ring
      blocks(k, [6, 37, 6], [14, 34, 5]);
      k.ledges([[21, 31, 6], [12, 27, 6], [20, 23, 9]]);
      k.block(32, 15, 15, 2).e(27, 14, 'O'); // Chain Grapple: the founders' shelf
      k.item(42, 14, 'life_up').item(14, 26, 'con_up').sign(30, 39, 'drop').sign(40, 39, 'vk_mauso');
      k.candles([8, 36], [16, 33], [23, 22], [36, 14], [44, 14]);
      k.foes('s24@30 b30@18 s42 w16@14');
    },
  },
  {
    id: 'li_reaper', name: 'The Red Field', zone: 'lichyard', theme: 'graveyard', at: [31, -1, 2, 2], open: true, extra: { boss: 'reaper', arena: [8, 39] },
    build: (k) => {
      chamber(k, 0, 32);
      k.item(24, 25, 'relic_grapple').item(28, 25, 'potion');
    },
  },
  {
    id: 'li_cairn', name: "The First Hunter's Cairn", zone: 'lichyard', theme: 'graveyard', at: [33, -1, 2, 2],
    build: (k) => {
      // the first use of the grapple: a ring over the cairn, with the prize in plain sight
      k.block(26, 18, 8, 8).e(21, 15, 'O');
      k.item(30, 17, 'str_up').sign(14, 25, 'vk_cairn').sign(20, 25, 'vk_swing');
      k.ledges([[4, 22, 6], [10, 18, 5], [4, 14, 6], [36, 22, 6]]);
      k.ledge(10, 7, 4); // Raven Mantle: up to the gallows on the wall
      k.candles([6, 21], [28, 17], [32, 17], [42, 25]);
      k.foes('x38 f24@8');
    },
  },
  {
    id: 'li_pit', name: "Paupers' Pit", zone: 'lichyard', theme: 'catacomb', at: [25, 1, 4, 1],
    build: (k) => {
      k.block(8, 9, 5, 3).block(50, 9, 5, 3).block(74, 9, 5, 3).ledge(60, 7, 8);
      k.item(63, 6, 'heart_up').sign(18, 11, 'vk_pit');
      k.candles([10, 8], [52, 8], [66, 6], [76, 8]);
      k.foes('u20 x40 u66 z84');
    },
  },
  {
    id: 'li_dig', name: "Gravediggers' Tunnel", zone: 'lichyard', theme: 'catacomb', at: [22, 1, 3, 1],
    build: (k) => {
      k.block(12, 1, 20, 5).block(40, 1, 22, 6).block(24, 10, 4, 2);
      k.item(35, 11, 'potion').candles([8, 11], [36, 11], [66, 11]);
      k.foes('u20 u48 o54');
    },
  },
  {
    id: 'li_save', name: "The Sexton's Lodge", zone: 'lichyard', theme: 'shrine', at: [29, 1, 2, 1], save: true,
    build: (k) => {
      k.e(12, 11, 'S').candles([4, 11], [18, 11], [44, 11]).sign(8, 11, 'vk_sexton');
      k.fill(22, 11, 4, 1, 'D');
    },
  },
];

export const CATACOMBS: Spec[] = [
  {
    id: 'ca_stair', name: 'The Bone Stair', zone: 'catacombs', theme: 'catacomb', at: [17, 1, 3, 2],
    build: (k) => {
      ramp(k, 44, 26, 7, -1); // a long flight up to the nave
      k.block(18, 19, 13, 7).fill(18, 22, 10, 4, '.').fill(28, 19, 3, 7);
      k.ledges([[12, 15, 6]]);
      k.sign(52, 25, 'vk_bones').item(14, 25, 'potion');
      k.candles([60, 25], [24, 18], [6, 25], [14, 14]);
      k.foes('s56 s24@18 b36@8 z10');
    },
  },
  {
    id: 'ca_nave', name: 'The Skull Nave', zone: 'catacombs', theme: 'catacomb', at: [13, 1, 4, 1],
    build: (k) => {
      for (const x of [18, 38, 58, 78]) k.block(x, 1, 3, 5).block(x, 10, 3, 2);
      k.ledges([[26, 8, 7], [66, 8, 7]]);
      cubby(k, 44, 9, 'R');
      k.item(48, 11, 'acc_garnet').item(29, 7, 'potion');
      k.candles([19, 9], [39, 9], [59, 9], [79, 9]);
      k.foes('s26 w32@4 s64 w74@4 s86');
    },
  },
  {
    id: 'ca_well', name: 'The Dry Well', zone: 'catacombs', theme: 'catacomb', at: [12, 1, 1, 3],
    build: (k) => {
      k.candles([4, 39], [19, 39], [3, 11]).item(6, 39, 'heart_up');
      k.foes('b12@22 b16@32');
    },
  },
  {
    id: 'ca_save', name: 'The Candle Cell', zone: 'catacombs', theme: 'shrine', at: [13, 3, 1, 1], save: true,
    build: (k) => {
      k.e(7, 11, 'S').candles([3, 11], [18, 11]).sign(16, 11, 'vk_cell');
    },
  },
  {
    id: 'ca_west', name: 'The Charnel Gallery', zone: 'catacombs', theme: 'catacomb', at: [7, 1, 5, 2],
    build: (k) => {
      // a gallery of tombs on two floors, broken through in the middle
      k.block(1, 12, 34, 2).block(84, 12, 35, 2);
      k.ledges([[38, 16, 6], [46, 20, 7], [74, 16, 7], [66, 20, 6]]);
      blocks(k, [16, 24, 6], [56, 23, 8], [98, 24, 6]);
      k.block(44, 9, 30, 2); // a bridge of ribs over the break
      k.item(60, 22, 'armor_bone').item(58, 8, 'heart_up').sign(26, 11, 'vk_charnel');
      k.candles([10, 11], [48, 8], [70, 8], [104, 11], [18, 23], [100, 23]);
      k.foes('s20@11 u30 x76 s96@11 b50@4 u110');
    },
  },
  {
    id: 'ca_lamps', name: 'The Lampless Walk', zone: 'catacombs', theme: 'catacomb', at: [13, 2, 4, 1],
    build: (k) => {
      k.block(22, 8, 4, 4).block(46, 1, 4, 6).block(66, 8, 4, 4);
      k.item(24, 7, 'potion').sign(82, 11, 'vk_lampless').sign(34, 11, 'drop');
      k.candles([8, 11], [88, 11]);
      k.foes('p34@3 p58@3 m54 p78@3');
    },
  },
  {
    id: 'ca_low', name: 'The Low Way', zone: 'catacombs', theme: 'catacomb', at: [14, 3, 4, 1],
    build: (k) => {
      // crawls between ossuary niches
      k.block(26, 1, 8, 10).block(60, 1, 8, 10);
      k.item(48, 11, 'str_up').ledge(44, 7, 8).candles([14, 11], [47, 6], [76, 11], [54, 11]);
      k.sign(8, 11, 'slide').sign(80, 11, 'drop');
      k.foes('u20 x50 s74');
    },
  },
  {
    id: 'ca_vault', name: "The Hunters' Vault", zone: 'catacombs', theme: 'shrine', at: [18, 3, 2, 2],
    build: (k) => {
      k.block(10, 22, 6, 4).ledges([[18, 19, 8], [30, 17, 8]]);
      k.item(34, 16, 'shield_ossuary').e(38, 25, 'L', 'ca_vault').sign(34, 25, 'vk_vault');
      k.candles([12, 21], [21, 18], [43, 25]);
      k.mini('2', 26); // the Unhelmed keeps the vault
    },
  },
  {
    id: 'ca_deep', name: 'The Deep Ossuary', zone: 'catacombs', theme: 'chasm', at: [14, 4, 4, 2],
    build: (k) => {
      // a wide floor of bone: the Ossified Bull's run, with shelves to jump to
      k.block(20, 20, 3, 2).block(34, 17, 8, 2).block(56, 17, 8, 2);
      k.ledges([[26, 21, 6], [66, 21, 6], [46, 15, 6]]);
      k.item(48, 14, 'life_up').sign(88, 25, 'vk_deep');
      k.candles([8, 25], [37, 16], [59, 16], [90, 25]);
      k.mini('3', 40);
      k.foes('b60@8 b28@8');
    },
  },
  {
    id: 'ca_ante', name: 'The Snuffed Hall', zone: 'catacombs', theme: 'shrine', at: [13, 4, 1, 2],
    build: (k) => {
      k.e(18, 25, 'L', 'ca_ante').sign(6, 25, 'vk_snuffed'); // opens the grate up to the Candle Cell
    },
  },
  {
    id: 'ca_stalker', name: 'The Lantern Crypt', zone: 'catacombs', theme: 'catacomb', at: [11, 4, 2, 2], extra: { boss: 'stalker', arena: [8, 39] },
    build: (k) => {
      chamber(k, 13, 12);
      k.item(20, 25, 'life_up').item(26, 25, 'acc_seal');
    },
  },
  {
    id: 'ca_moat', name: 'The Moat Foot', zone: 'catacombs', theme: 'flooded', at: [7, 3, 4, 3],
    build: (k) => {
      // where the moat drains under the keep: islands of rubble, and a drowned niche
      k.pool(1, 33, 79, 7);
      k.block(80, 33, 3, 7).block(83, 36, 5, 4); // the sea wall by the crypt door, with a step up it
      k.block(1, 33, 12, 7).block(40, 30, 10, 10);
      k.block(26, 34, 2, 5); // Undertow Pearl: under the sluice stone, along the bottom
      k.block(14, 34, 1, 5).block(14, 33, 14, 1).item(20, 39, 'whip_barbed');
      k.ledges([[66, 30, 8], [54, 27, 6], [28, 29, 6]]);
      k.e(6, 32, 'L', 'ca_moat').sign(91, 39, 'vk_moat').item(44, 29, 'potion');
      k.candles([85, 35], [44, 29], [3, 32], [70, 29]);
      k.foes('e60@36 e34@36 d47@29 c30@1');
    },
  },
];

// ══════════════════════════════════════════════════════════ The Ossuary, under the Three Seals
export const OSSUARY: Spec[] = [
  {
    id: 'os_stair', name: 'The Ash Stair', zone: 'ossuary', theme: 'lair', at: [20, 6, 2, 2],
    build: (k) => {
      ashfire(k, 14, 26, 25);
      k.sign(34, 25, 'vk_ash').candles([28, 25], [40, 25]);
    },
  },
  {
    id: 'os_hall', name: 'The Marrow Road', zone: 'ossuary', theme: 'lair', at: [15, 6, 5, 2],
    build: (k) => {
      // everything the keep has taught, in one hall: ashfire, a drowned crawl, a glide
      ashfire(k, 104, 26, 25);
      k.pool(82, 23, 14, 3).block(84, 1, 10, 24).block(96, 22, 2, 4); // a sump: slide along its bed, under the slab (Pearl)
      k.pit(46, 26); // 26 tiles of spikes: glide from the pulpit
      k.block(74, 22, 8, 4).block(40, 23, 4, 3);
      ashfire(k, 22, 26, 25);
      k.item(76, 21, 'elixir').candles([79, 21], [42, 22], [8, 25]);
      k.mini('9', 33);
    },
  },
  {
    id: 'os_save', name: 'The Last Candle', zone: 'ossuary', theme: 'shrine', at: [14, 7, 1, 1], save: true,
    build: (k) => {
      k.e(12, 11, 'S').candles([4, 11], [20, 11]).sign(16, 11, 'vk_last');
    },
  },
  {
    id: 'os_lair', name: 'The Ossuary Lair', zone: 'ossuary', theme: 'lair', at: [12, 6, 2, 2], extra: { boss: 'wyrm', bossPower: 2 },
    build: (k) => {
      k.ledges([[5, 22, 7], [36, 22, 7], [13, 19, 6], [29, 19, 6], [20, 16, 8], [13, 13, 6], [29, 13, 6]]);
      k.e(14, 7, 'O').e(24, 6, 'O').e(34, 7, 'O').e(24, 14, 'W');
      k.item(20, 25, 'life_up').item(28, 25, 'elixir');
    },
  },
  {
    id: 'os_door', name: "The Warden's Door", zone: 'ossuary', theme: 'shrine', at: [9, 6, 3, 2],
    build: (k) => {
      k.block(6, 22, 12, 4).block(18, 24, 4, 2);
      k.e(30, 25, 'Q').sign(42, 25, 'vk_letter').sign(12, 21, 'vk_door').item(8, 21, 'whip_rime');
      k.candles([36, 25], [48, 25], [16, 21], [60, 25]);
    },
  },
];
