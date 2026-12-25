// The Hollowcrown Pass and the Outer Ward: the way in, and the first loop.
import type { Spec } from '../abbey_kit';
import { blocks, cubby, ramp, tables } from './kit';
import type { RoomDef } from '../rooms';

const PASS_FLAG = 'pass_buried'; // CHASE_FLAG (not imported: rooms.ts imports this file)

export const PASS: Spec[] = [
  // The title screen shows the first room of the list, from its bottom right corner.
  {
    id: 'pa_bridge', name: 'The Long Bridge', zone: 'castle', theme: 'outdoor', at: [-1, -1, 3, 2], open: true,
    build: (k) => {
      blocks(k, [12, 25, 2], [14, 24, 2], [16, 23, 2], [50, 23, 3], [53, 24, 2], [55, 25, 2]);
      k.fill(18, 26, 32, 1, '.').pool(18, 25, 32, 2); // the moat under the deck
      k.fill(18, 23, 13, 1, 'H').fill(34, 23, 16, 1, 'H'); // a broken board drops you in
      k.fill(18, 25, 1, 2).fill(49, 25, 1, 2);
      k.block(63, 0, 8, 22); // the gate's face
      k.ledge(55, 16, 6); // double jump from the steps
      k.fill(64, 12, 4, 4, '.').fill(63, 12, 1, 4, 'B');
      k.item(66, 15, 'heart_up').item(24, 26, 'potion');
      k.sign(7, 25, 'vk_bridge').candles([15, 23], [52, 22], [40, 22], [58, 15]);
      k.foes('b28@18 z44@22');
    },
  },
  {
    id: 'pa_ridge', name: 'Hollowcrown Ridge', zone: 'pass', theme: 'snow', at: [-12, 0, 3, 1], open: true, extra: { chase: 'run' } as Partial<RoomDef>,
    build: (k) => {
      k.block(17, 11, 3, 1).block(25, 10, 3, 2).pit(32, 4);
      k.block(40, 10, 4, 2).block(44, 8, 6, 4).pit(53, 4);
      k.block(61, 10, 3, 2).block(64, 8, 3, 4);
      k.e(3, 11, 'P').sign(8, 11, 'move').sign(14, 11, 'jump').sign(29, 11, 'gap');
    },
  },
  {
    id: 'pa_slope', name: 'Widowmaker Slope', zone: 'pass', theme: 'snow', at: [-9, -1, 3, 2], open: true, extra: { chase: 'run' } as Partial<RoomDef>,
    build: (k) => {
      blocks(k, [9, 24, 6], [15, 22, 6], [40, 18, 16]);
      k.pit(21, 10).ledges([[23, 22, 3], [27, 21, 3], [33, 23, 6], [35, 20, 5]]);
      k.ledge(56, 18, 10).block(66, 14, 5, 8); // a bridge that dead-ends in rock: drop through it
      k.ledge(58, 14, 6).item(61, 13, 'potion');
      k.sign(32, 25, 'ledge').sign(52, 17, 'drop');
    },
  },
  {
    id: 'pa_hollow', name: 'Frostbite Hollow', zone: 'pass', theme: 'ice', at: [-6, 0, 1, 1], extra: { chase: 'end', sealFlag: PASS_FLAG } as Partial<RoomDef>,
    build: (k) => {
      k.fill(1, 1, 22, 2).fill(0, 8, 1, 4, 'N').fill(20, 3, 2, 9, 'B').fill(20, 3, 2, 5);
      k.candles([6, 11], [15, 11]).sign(9, 11, 'vk_ice').sign(13, 11, 'whip').sign(17, 11, 'crack');
    },
  },
  {
    id: 'pa_shelf', name: "Pilgrim's Shelf", zone: 'pass', theme: 'snow', at: [-5, -1, 3, 2], open: true,
    build: (k) => {
      blocks(k, [20, 24, 8], [28, 21, 9], [52, 22, 7]);
      k.pit(37, 6);
      k.ledges([[10, 22, 5], [46, 18, 6], [38, 14, 5]]);
      k.ledge(48, 7, 7).item(51, 6, 'con_up'); // the highest perch: Raven Mantle
      k.candles([12, 21], [24, 23], [33, 20], [55, 21], [40, 13]);
      k.sign(6, 25, 'candle').sign(17, 25, 'diag').sign(46, 25, 'dash').sign(62, 25, 'vk_pilgrim');
      k.foes('z24 z48 b33@14 z66');
      k.item(32, 20, 'potion');
    },
  },
  {
    id: 'pa_watch', name: 'Ravenwatch', zone: 'pass', theme: 'snow', at: [-2, 0, 1, 1], open: true, save: true,
    build: (k) => {
      k.e(7, 11, 'S').e(17, 11, 'Q').candles([3, 11], [21, 11]).sign(12, 11, 'vk_mirror');
    },
  },
];

export const WARD: Spec[] = [
  {
    id: 'wd_gate', name: 'The Gatehouse', zone: 'castle', theme: 'courtyard', at: [2, -1, 2, 2],
    build: (k) => {
      k.block(20, 1, 8, 14); // the portcullis house hangs over the road
      k.ledges([[4, 22, 6], [12, 18, 6], [28, 18, 5], [35, 14, 9]]);
      k.item(40, 13, 'sub_holy').sign(10, 25, 'menu');
      k.candles([6, 21], [14, 17], [38, 13], [30, 25]);
      k.foes('z18 z36 b24@18 s40@13');
    },
  },
  {
    id: 'wd_yard', name: 'The Outer Ward', zone: 'castle', theme: 'courtyard', at: [4, -1, 4, 2], open: true,
    build: (k) => {
      blocks(k, [12, 22, 9], [36, 24, 2], [38, 22, 6], [44, 24, 2], [78, 21, 8]);
      k.block(40, 18, 2, 4); // the headless founder on her plinth
      k.ledges([[24, 19, 6], [30, 15, 6], [68, 19, 6]]);
      k.ledge(18, 8, 7).item(21, 7, 'acc_moon'); // a broken wall-walk (Raven Mantle, from the ledge under it)
      k.item(80, 20, 'potion').sign(50, 25, 'vk_yard').sign(63, 25, 'drop');
      k.candles([16, 21], [32, 14], [48, 25], [70, 18], [84, 20]);
      k.foes('z28 z54 z72 b62@14 k90');
    },
  },
  {
    id: 'wd_stable', name: 'The Cold Stables', zone: 'castle', theme: 'gaol', at: [4, 1, 3, 1],
    build: (k) => {
      for (const x of [12, 26, 40]) k.block(x, 1, 1, 6).block(x, 10, 1, 2); // stalls
      tables(k, [16, 11, 4, '', ''], [30, 11, 4, '', '']);
      k.pocket(2, 8, 5, 'R').item(5, 11, 'str_up'); // the feed store: a gap under its door (slide)
      k.item(18, 10, 'potion').sign(48, 11, 'vk_stable');
      k.candles([14, 11], [32, 10], [66, 11]);
      k.foes('g22 g36 x46');
    },
  },
  {
    id: 'wd_hall', name: 'The Hall of Chains', zone: 'castle', theme: 'hall', at: [8, -1, 5, 2],
    build: (k) => {
      // a dais climbed by two flights, with great chandeliers (ledges) over it
      ramp(k, 34, 26, 4, 1);
      k.block(42, 22, 22, 4);
      ramp(k, 71, 26, 4, -1);
      k.ledges([[18, 20, 8], [48, 18, 10], [30, 15, 8], [66, 15, 8], [82, 19, 8]]);
      k.ledge(46, 8, 14).item(52, 7, 'life_up'); // the chandelier's crown (Raven Mantle)
      for (const x of [10, 78, 94]) k.block(x, 1, 2, 6); // broken pillar heads
      k.sign(8, 25, 'vk_hall').sign(104, 25, 'drop');
      k.candles([20, 19], [44, 21], [61, 21], [52, 17], [68, 14], [84, 18]);
      k.foes('s24 k52@21 s76 z90 b40@8 b70@8');
    },
  },
  {
    id: 'wd_save', name: 'Vesper Chapel', zone: 'castle', theme: 'shrine', at: [13, 0, 1, 1], save: true,
    build: (k) => {
      k.e(12, 11, 'S').candles([4, 11], [20, 11]).sign(8, 11, 'vk_vesper');
    },
  },
  {
    id: 'wd_armory', name: "The Hunters' Armory", zone: 'castle', theme: 'stair', at: [13, -1, 1, 1],
    build: (k) => {
      tables(k, [9, 11, 5, '', '']);
      k.item(11, 10, 'whip_iron').candles([5, 11], [18, 11]);
      k.foes('k17');
    },
  },
  {
    id: 'wd_banquet', name: 'The Banquet Hall', zone: 'castle', theme: 'hall', at: [14, -1, 4, 2],
    build: (k) => {
      // the feast nobody rose from; some of the chairs did
      tables(k, [26, 25, 12, 'n', 'a'], [46, 25, 12, 'a', 'n'], [68, 25, 9, 'n', 'n']);
      k.ledges([[36, 19, 8], [54, 17, 8], [70, 14, 8]]);
      cubby(k, 84, 9, 'L');
      k.item(88, 25, 'armor_mail').item(73, 13, 'con_up').sign(80, 25, 'vk_banquet');
      k.candles([30, 24], [50, 24], [71, 24], [39, 18], [57, 16]);
      k.foes('s42 s64 w48@8');
    },
  },
  {
    id: 'wd_ante', name: 'Throatgate', zone: 'castle', theme: 'stair', at: [18, -1, 2, 2],
    build: (k) => {
      k.block(8, 23, 9, 3).block(33, 23, 9, 3);
      k.ledges([[20, 20, 8]]);
      k.ledge(20, 13, 8).item(24, 12, 'acc_garnet'); // Raven Mantle
      k.e(12, 22, 'M').e(37, 22, 'Q').sign(24, 25, 'vk_throat');
      k.candles([5, 25], [28, 25], [22, 19], [45, 25]);
    },
  },
];
