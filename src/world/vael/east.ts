// East of the keep: the Ramparts (Raven Mantle: the Powder Baron, a seal), the Mire (slide:
// the Mawtoad, the Undertow Pearl) and the Glasshouse (Pearl and Mantle: the Rose Abbess, the
// Sinew Coil). The Glasshouse opens its own doors back onto the Lichyard and the Ramparts.
import type { Spec } from '../abbey_kit';
import { blocks, chamber, cubby, slab, tables } from './kit';

export const RAMPART: Spec[] = [
  {
    id: 'ra_walk', name: 'The East Rampart', zone: 'rampart', theme: 'rampart', at: [29, -7, 4, 2], open: true,
    build: (k) => {
      for (const x of [12, 26, 40, 54, 68, 82]) k.block(x, 24, 4, 2); // merlons
      k.pit(30, 8).pit(58, 8);
      k.ledges([[44, 20, 6], [52, 16, 6]]);
      k.ledge(60, 9, 8).item(64, 8, 'str_up'); // Raven Mantle: the flag platform
      k.sign(8, 25, 'vk_rampart').candles([14, 23], [42, 23], [56, 15], [84, 23]);
      k.foes('y34@12 k48 y72@12 k76');
    },
  },
  {
    id: 'ra_tower', name: 'The Powder Tower', zone: 'rampart', theme: 'gaol', at: [33, -8, 1, 4],
    build: (k) => {
      k.item(6, 5, 'armor_raven').ledge(3, 6, 8).candles([4, 53], [9, 5], [18, 25]);
      k.ledges([[9, 33, 7], [2, 26, 7], [13, 20, 7], [4, 14, 7], [13, 10, 6]]); // Raven Mantle: up to the raven's roost
      k.foes('b12@20 b12@34');
      k.sign(6, 53, 'vk_powder');
    },
  },
  {
    id: 'ra_save', name: 'The Watch Room', zone: 'rampart', theme: 'shrine', at: [32, -5, 1, 1], save: true,
    build: (k) => {
      k.e(12, 11, 'S').candles([4, 11], [20, 11]).sign(8, 11, 'vk_watchroom');
    },
  },
  {
    id: 'ra_gallows', name: 'Gallows Walk', zone: 'rampart', theme: 'rampart', at: [32, -4, 4, 3],
    build: (k) => {
      k.block(60, 34, 26, 6).block(70, 20, 3, 10).block(66, 18, 14, 2); // the scaffold
      k.ledges([[10, 36, 6], [50, 36, 7], [88, 37, 5]]);
      k.item(82, 33, 'whip_ember').sign(50, 39, 'vk_gallows');
      k.candles([14, 35], [64, 33], [76, 33], [90, 39]);
      k.mini('0', 74, 33);
      k.foes('b30@16 p78@21');
    },
  },
  {
    id: 'ra_baron', name: 'The East Battery', zone: 'rampart', theme: 'rampart', at: [34, -6, 2, 2], open: true, extra: { boss: 'baron', arena: [8, 39] },
    build: (k) => {
      chamber(k, 0, 33);
      k.item(20, 25, 'heart_up').item(26, 25, 'elixir');
    },
  },
  {
    id: 'ra_battle', name: 'The Fallen Wall', zone: 'rampart', theme: 'rampart', at: [36, -6, 4, 2], open: true,
    build: (k) => {
      k.pit(68, 23); // Duskwing Shroud: the wall's far stump
      k.block(91, 24, 4, 2).block(20, 23, 5, 3);
      k.ledges([[28, 20, 7], [36, 16, 7]]);
      k.item(93, 23, 'life_up').item(39, 15, 'potion').sign(50, 25, 'drop').sign(62, 25, 'vk_wallgap');
      k.candles([22, 22], [38, 15], [10, 25], [92, 23]);
      k.foes('y44@8 y80@10 k34');
    },
  },
  {
    id: 'ra_stair', name: 'The Cliff Stair', zone: 'rampart', theme: 'rampart', at: [38, -4, 1, 4],
    build: (k) => {
      k.candles([4, 53], [19, 53]).item(3, 53, 'potion');
      k.foes('b12@18 b10@36');
    },
  },
];

export const MIRE: Spec[] = [
  {
    id: 'mi_door', name: 'The Weeping Grate', zone: 'mire', theme: 'mire', at: [22, 2, 2, 1],
    build: (k) => {
      k.block(22, 10, 5, 2).sign(8, 11, 'vk_grate').candles([12, 11], [36, 11]);
      k.foes('g32');
    },
  },
  {
    id: 'mi_reeds', name: 'Reed Hollow', zone: 'mire', theme: 'mire', at: [24, 2, 5, 2],
    build: (k) => {
      // hummocks in black water; a high path along the roots
      k.block(20, 25, 1, 1).pool(16, 24, 86, 2);
      blocks(k, [30, 23, 8], [54, 22, 14], [80, 23, 8]);
      k.block(1, 24, 15, 2).block(102, 24, 17, 2);
      k.ledges([[24, 18, 7], [36, 15, 8], [50, 13, 8], [66, 14, 8], [82, 13, 7], [96, 13, 7]]);
      k.item(53, 12, 'heart_up').item(60, 21, 'potion').sign(10, 23, 'vk_reeds').sign(66, 21, 'drop');
      k.candles([33, 22], [38, 14], [84, 22], [108, 23], [68, 13]);
      k.foes('e24@25 e46@25 e74@25 f60@8 f90@8 v84@22');
    },
  },
  {
    id: 'mi_save', name: "The Eel-Catcher's Hut", zone: 'mire', theme: 'shrine', at: [29, 2, 1, 1], save: true,
    build: (k) => {
      k.e(8, 11, 'S').e(17, 11, 'Q').candles([4, 11], [21, 11]).sign(12, 11, 'vk_eel');
    },
  },
  {
    id: 'mi_sluice', name: 'The Drowned Weir', zone: 'mire', theme: 'mire', at: [29, 3, 3, 2], extra: { drainFlag: 'mire_drained' },
    build: (k) => {
      // flooded to the lip until the Great Sluice is thrown; then its floor and its gate open
      k.pool(1, 16, 70, 10);
      k.fill(71, 22, 1, 4, 'G').setGateFlag('mire_drained');
      blocks(k, [24, 21, 6], [44, 21, 6]);
      k.ledges([[34, 18, 6], [36, 23, 5]]);
      k.sign(4, 11, 'vk_weir').sign(56, 25, 'drop').item(26, 20, 'con_up');
      k.candles([26, 20], [46, 20], [62, 25]);
      k.foes('d20 d52 e36@22');
    },
  },
  {
    id: 'mi_sink', name: 'The Sinkhole', zone: 'mire', theme: 'mire', at: [26, 4, 2, 3],
    build: (k) => {
      k.pool(1, 37, 46, 3);
      k.item(28, 24, 'potion').ledge(24, 25, 8);
      k.candles([10, 39], [30, 24], [44, 25]);
      k.foes('p20@6 e20@39 c36@20');
    },
  },
  {
    id: 'mi_lock', name: 'The Great Sluice', zone: 'mire', theme: 'mire', at: [22, 4, 4, 2], extra: { tide: { low: 24, high: 14 } },
    build: (k) => {
      // the wheel stands on a pier only the high water (or the Raven Mantle) reaches
      k.fill(0, 22, 1, 4, 'G').setGateFlag('mire_drained');
      k.block(40, 16, 12, 10).block(66, 22, 8, 4).block(16, 22, 8, 4);
      k.e(46, 15, 'L', 'mire_drained').sign(43, 15, 'vk_sluice').sign(82, 25, 'tide').sign(76, 25, 'leap');
      k.item(20, 21, 'str_up').candles([42, 15], [70, 21], [18, 21], [90, 25]);
      k.foes('e30@25 e60@25 d80');
    },
  },
  {
    id: 'mi_channel', name: 'The Black Channel', zone: 'mire', theme: 'mire', at: [22, 6, 4, 1],
    build: (k) => {
      k.pool(8, 7, 78, 5).block(1, 7, 7, 5);
      k.block(30, 1, 3, 10).block(56, 1, 3, 10); // Pearl: two walls with a crawl along the bed
      k.item(4, 6, 'shield_ashen').item(44, 11, 'life_up').candles([90, 11], [3, 6]);
      k.sign(88, 11, 'vk_channel');
      k.foes('e70@10 e44@9 e20@10');
    },
  },
  {
    id: 'mi_cistern', name: 'The Drowned Cistern', zone: 'mire', theme: 'flooded', at: [28, 5, 4, 2], extra: { drainFlag: 'mire_drained' },
    build: (k) => {
      k.pool(1, 18, 94, 8);
      blocks(k, [30, 22, 6], [74, 22, 8]);
      k.fill(84, 21, 1, 5, 'G').setGateFlag('mire_drained');
      k.block(84, 20, 11, 1); // the ferryman's strongroom
      k.item(90, 25, 'armor_bone').item(77, 21, 'heart_up').sign(12, 25, 'vk_cistern');
      k.candles([32, 21], [76, 21], [87, 25]);
      k.mini('8', 52);
      k.foes('d24');
    },
  },
  {
    id: 'mi_toad', name: 'The Bog Hollow', zone: 'mire', theme: 'mire', at: [32, 3, 2, 2], extra: { boss: 'mawtoad', arena: [8, 39] },
    build: (k) => {
      chamber(k, 12, 31);
      k.item(20, 25, 'relic_pearl').item(26, 25, 'potion');
    },
  },
  {
    id: 'mi_spring', name: 'The Clear Spring', zone: 'mire', theme: 'mire', at: [34, 4, 2, 3],
    build: (k) => {
      // Undertow Pearl: down one side, under the wall, up the other
      k.pool(1, 15, 46, 25);
      k.block(20, 1, 6, 38);
      k.block(32, 24, 7, 2).item(35, 23, 'con_up');
      k.sign(4, 11, 'vk_spring').candles([2, 11]);
      k.foes('e10@30');
    },
  },
];

export const GLASSHOUSE: Spec[] = [
  {
    id: 'gd_roots', name: 'The Root Cellar', zone: 'glasshouse', theme: 'glasshouse', at: [34, 2, 3, 2],
    build: (k) => {
      blocks(k, [16, 23, 5], [46, 22, 6]);
      k.ledges([[8, 21, 6], [54, 18, 7], [40, 16, 8]]);
      k.item(44, 15, 'potion').sign(26, 25, 'vk_roots').candles([18, 22], [48, 21], [57, 17]);
      k.foes('u20 q58 f40@8');
    },
  },
  {
    id: 'gd_beds', name: 'The Drowned Beds', zone: 'glasshouse', theme: 'glasshouse', at: [37, 2, 4, 2],
    build: (k) => {
      k.pool(20, 25, 50, 1);
      blocks(k, [14, 24, 6], [36, 23, 8], [70, 24, 6]);
      k.ledges([[28, 20, 6], [40, 17, 8], [78, 19, 7]]);
      k.item(80, 18, 'acc_lens').sign(8, 25, 'vk_beds').candles([16, 23], [39, 22], [72, 23], [43, 16]);
      k.foes('q24 u48 q64 f50@6 v82');
    },
  },
  {
    id: 'gd_hot', name: 'The Hothouse', zone: 'glasshouse', theme: 'glasshouse', at: [38, 0, 4, 2],
    build: (k) => {
      tables(k, [22, 25, 6, '', ''], [64, 25, 7, '', '']);
      k.ledges([[46, 21, 7], [56, 17, 8], [42, 14, 7]]);
      k.e(18, 11, 'L', 'gd_stair').ledge(16, 12, 6).sign(86, 25, 'vk_hot').sign(40, 25, 'drop'); // the Cliff Stair's grate
      k.item(60, 16, 'heart_up').candles([24, 24], [66, 24], [50, 20], [4, 11]);
      k.foes('q32 f54@8 f74@10 o78');
    },
  },
  {
    id: 'gd_terrace', name: 'The Broken Terrace', zone: 'glasshouse', theme: 'glasshouse', at: [35, -1, 3, 2],
    build: (k) => {
      blocks(k, [30, 23, 6], [48, 24, 5]);
      k.ledges([[38, 19, 7], [26, 16, 7]]);
      k.ledge(40, 9, 8).item(44, 8, 'con_up'); // Raven Mantle: the urn on the pergola
      k.e(12, 25, 'L', 'gd_gate').sign(16, 25, 'vk_terrace'); // the gate out to the Cairn
      k.candles([32, 22], [41, 18], [66, 25]);
      k.foes('g40 g58 f28@8');
    },
  },
  {
    id: 'gd_save', name: 'The Potting Shed', zone: 'glasshouse', theme: 'shrine', at: [42, 1, 2, 1], save: true,
    build: (k) => {
      tables(k, [26, 11, 4, '', '']);
      k.e(12, 11, 'S').candles([4, 11], [28, 10], [40, 11]).sign(18, 11, 'vk_shed');
    },
  },
  {
    id: 'gd_maze', name: 'The Hedge Maze', zone: 'glasshouse', theme: 'glasshouse', at: [41, 2, 3, 3],
    build: (k) => {
      // hedges in three storeys. The straight way is walled; crawl under, or climb over
      k.block(1, 26, 44, 2).block(52, 26, 7, 2).block(16, 16, 3, 9).block(34, 12, 3, 13);
      k.block(58, 14, 3, 14);
      k.ledges([[24, 22, 6], [27, 18, 6], [45, 30, 6], [46, 33, 5], [46, 37, 5]]);
      k.from = 26;
      k.block(28, 31, 3, 8); // the low hedge, a crawl at its root
      k.item(8, 39, 'elixir').item(64, 13, 'acc_rootstone').ledge(61, 14, 9).ledges([[42, 22, 6], [48, 18, 6]]);
      k.sign(6, 25, 'vk_maze').candles([12, 25], [26, 25], [40, 25], [20, 39], [64, 39]);
      k.foes('g24@25 q42@25 g54 q36 u14');
    },
  },
  {
    id: 'gd_vine', name: "The Strangler's Stair", zone: 'glasshouse', theme: 'glasshouse', at: [44, 0, 1, 5],
    build: (k) => {
      slab(k, 40, 8, 8);
      k.climb(3, 14, 68, 47).ledge(8, 47, 8); // Raven Mantle: seven rows to the slab
      k.from = 40;
      k.e(3, 25, 'L', 'gd_vine').candles([4, 67], [19, 67], [4, 39], [20, 25]).sign(9, 67, 'vk_vine');
      k.foes('f12@54 f12@32 c18@60');
    },
  },
  {
    id: 'gd_abbess', name: 'The Glasshouse Heart', zone: 'glasshouse', theme: 'glasshouse', at: [45, 0, 2, 2], extra: { boss: 'abbess', arena: [8, 39] },
    build: (k) => {
      chamber(k, 11, 22);
      k.fill(26, 23, 4, 2).e(19, 17, 'O'); // the planter over the low root, the ring by the high one
      k.item(20, 25, 'relic_sinew').item(33, 25, 'potion');
    },
  },
  {
    id: 'gd_canopy', name: 'The Canopy', zone: 'glasshouse', theme: 'glasshouse', at: [39, -2, 6, 2],
    build: (k) => {
      // over the glass roof: a moonlit run for the Lycan
      blocks(k, [40, 22, 8], [92, 22, 8]);
      k.ledges([[52, 18, 8], [80, 18, 8], [66, 15, 8]]);
      k.item(69, 14, 'elixir').item(138, 25, 'str_up').sign(126, 25, 'vk_canopy');
      k.candles([44, 21], [69, 14], [96, 21], [128, 25], [10, 25]);
      k.mini('1', 62);
      k.foes('f30@8 f104@8');
    },
  },
];
