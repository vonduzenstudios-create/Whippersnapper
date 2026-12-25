// The two wings off the Player's Landing. Either can be done first:
//   the Marrow Theatre (west)  -> Lady Marrow          -> Frostrunner Greaves (the dancer's shoes)
//   the Clock Tower (east)     -> the Pendulum Castellan -> Raven Mantle
// Both end in a way back down to where they began.
import type { Spec } from '../abbey_kit';
import { blocks, chamber, cubby, ramp, tables } from './kit';

export const THEATRE: Spec[] = [
  {
    id: 'mt_foyer', name: 'The Gilt Foyer', zone: 'theatre', theme: 'theatre', at: [17, -3, 3, 2],
    build: (k) => {
      // twin stairs to the upper doors
      ramp(k, 40, 26, 7, -1);
      k.block(18, 19, 9, 2);
      k.ledges([[54, 21, 7], [46, 17, 6]]);
      k.ledge(52, 10, 9).item(56, 9, 'heart_up'); // the cloakroom rail (Raven Mantle)
      k.sign(58, 25, 'vk_foyer').item(22, 25, 'potion');
      k.candles([64, 25], [22, 18], [56, 20], [12, 25]);
      k.foes('s44 k22@18 w34@8');
    },
  },
  {
    id: 'mt_save', name: 'The Green Room', zone: 'theatre', theme: 'shrine', at: [16, -2, 1, 1], save: true,
    build: (k) => {
      k.e(12, 11, 'S').candles([4, 11], [20, 11]).sign(8, 11, 'vk_green');
    },
  },
  {
    id: 'mt_stalls', name: 'The Stalls', zone: 'theatre', theme: 'theatre', at: [12, -4, 5, 2],
    build: (k) => {
      // raked seating, from the back of the house down to the footlights
      ramp(k, 72, 26, 5, 1);
      k.block(82, 21, 24, 5);
      ramp(k, 115, 26, 5, -1);
      for (const x of [86, 90, 94, 98]) k.e(x, 20, x === 94 ? 'a' : 'n');
      for (const x of [58, 62, 66]) k.e(x, 25, x === 62 ? 'a' : 'n');
      k.block(14, 23, 14, 3); // the apron of the stage
      k.ledges([[46, 21, 6], [38, 17, 7], [52, 14, 7]]);
      k.item(88, 20, 'potion').item(41, 16, 'sub_cross').sign(40, 25, 'drop').sign(48, 25, 'vk_stalls');
      k.candles([20, 22], [54, 25], [102, 20], [40, 16], [70, 25]);
      k.foes('s26@22 w60@8 m84@20 s104@20');
    },
  },
  {
    id: 'mt_pit', name: 'The Orchestra Pit', zone: 'theatre', theme: 'theatre', at: [12, -2, 4, 1],
    build: (k) => {
      for (const x of [16, 44, 74]) k.block(x, 10, 5, 2);
      k.e(70, 11, 'L', 'mt_pit').sign(66, 11, 'vk_pitlever'); // the trap down into the Banquet Hall
      k.ledge(82, 8, 6).item(84, 7, 'acc_bell');
      k.candles([18, 9], [46, 9], [76, 9], [90, 11]);
      k.foes('r28@6 s52 r62@6');
    },
  },
  {
    id: 'mt_boxes', name: 'The Gilded Boxes', zone: 'theatre', theme: 'theatre', at: [12, -5, 5, 1],
    build: (k) => {
      for (const x of [36, 64, 92]) k.block(x, 1, 2, 5); // the curtains between boxes
      tables(k, [70, 11, 4, 'n', 'n'], [100, 11, 4, 'n', 'n']);
      k.item(110, 11, 'whip_barbed').sign(20, 11, 'vk_boxes');
      k.candles([42, 11], [72, 10], [102, 10], [114, 11]);
      k.mini('6', 84); // the Duchess never misses a night
    },
  },
  {
    id: 'mt_wings', name: 'The Wings', zone: 'theatre', theme: 'theatre', at: [9, -5, 3, 3],
    build: (k) => {
      // backstage: sandbags, flats and fly-ropes. The ring route is the short way up.
      blocks(k, [18, 37, 5], [28, 34, 4], [50, 37, 5]);
      k.ledges([[34, 31, 7], [24, 27, 7], [36, 23, 8], [50, 19, 7], [38, 15, 7]]);
      k.block(6, 26, 8, 2).e(20, 25, 'O').item(8, 25, 'str_up');
      k.ledge(4, 18, 7).item(6, 17, 'acc_moon'); // over the fly gallery (Raven Mantle)
      k.sign(58, 39, 'vk_wings').sign(38, 39, 'drop');
      k.candles([20, 36], [30, 33], [52, 36], [40, 22], [54, 18]);
      k.foes('p44@8 p28@3 s46 b16@18');
    },
  },
  {
    id: 'mt_trap', name: 'Under the Stage', zone: 'theatre', theme: 'theatre', at: [8, -2, 4, 1],
    build: (k) => {
      for (const x of [22, 34, 72]) k.block(x, 1, 2, 6).block(x, 10, 2, 2);
      k.pocket(3, 9, 6, 'R').item(7, 11, 'life_up'); // the prompter's box (slide)
      k.item(82, 11, 'potion').candles([16, 11], [44, 11], [66, 11], [88, 11]);
      k.foes('x30 a46 o78');
    },
  },
  {
    id: 'mt_stage', name: 'The Dark Stage', zone: 'theatre', theme: 'theatre', at: [7, -4, 2, 2], extra: { boss: 'marionette', arena: [8, 39] },
    build: (k) => {
      chamber(k, 11, 16);
      k.item(20, 25, 'relic_greaves').item(26, 25, 'potion');
    },
  },
  {
    id: 'mt_dress', name: 'The Dressing Rooms', zone: 'theatre', theme: 'theatre', at: [4, -4, 3, 3],
    build: (k) => {
      // three floors of mirrors and moth-eaten gowns; the way on is a crawl under the scenery
      k.block(20, 26, 40, 2).block(56, 14, 3, 11); // slide under the flat
      k.block(1, 26, 8, 2);
      k.ledges([[10, 30, 6], [14, 34, 7]]);
      tables(k, [30, 25, 5, 'n', ''], [44, 25, 5, 'n', '']);
      k.item(4, 25, 'shield_heater').item(50, 39, 'heart_up');
      k.sign(61, 25, 'slide').sign(38, 25, 'vk_dress').sign(24, 39, 'vk_yarddrop');
      k.candles([32, 24], [46, 24], [6, 25], [56, 39], [18, 39]);
      k.foes('a36@25 s26@25 f46@34 z44');
    },
  },
];

export const CLOCK: Spec[] = [
  {
    id: 'ct_base', name: 'The Weighbridge', zone: 'clock', theme: 'clock', at: [22, -4, 3, 2],
    build: (k) => {
      // the clock's lead weights hang through the hall
      k.block(22, 1, 5, 9).block(46, 1, 5, 13);
      k.ledges([[34, 22, 7], [42, 18, 7]]);
      k.item(38, 21, 'potion').sign(10, 25, 'vk_weigh');
      k.candles([14, 25], [36, 21], [68, 11], [60, 25]);
      k.foes('k30 b36@14 k58');
    },
  },
  {
    id: 'ct_save', name: "The Winder's Cell", zone: 'clock', theme: 'shrine', at: [25, -3, 1, 1], save: true,
    build: (k) => {
      k.e(12, 11, 'S').candles([4, 11], [20, 11]).sign(16, 11, 'vk_winder');
    },
  },
  {
    id: 'ct_shaft', name: 'The Pendulum Shaft', zone: 'clock', theme: 'clock', at: [25, -6, 1, 3],
    build: (k) => {
      // the shaft runs straight up to the Escapement, but its hatch opens from above
      k.e(12, 25, 'O').item(19, 23, 'heart_up').ledge(17, 24, 5);
      k.candles([5, 39], [18, 39]).sign(9, 39, 'vk_shaft');
      k.foes('b12@16');
    },
  },
  {
    id: 'ct_gears', name: 'The Gear Hall', zone: 'clock', theme: 'clock', at: [26, -6, 3, 3],
    build: (k) => {
      // stopped gears over a pit: rings lead across, a low way round for the patient
      k.pit(16, 14);
      k.block(30, 30, 7, 10).block(48, 26, 7, 14);
      k.e(21, 25, 'O').e(41, 21, 'O');
      k.block(8, 32, 6, 2).ledge(2, 36, 5).ledges([[40, 34, 5], [58, 30, 6], [42, 29, 4]]);
      k.ledges([[56, 22, 7], [44, 18, 7], [30, 15, 8]]);
      k.item(11, 31, 'potion').item(34, 14, 'acc_garnet').sign(6, 39, 'vk_gears').sign(52, 25, 'vk_wall');
      k.candles([33, 29], [51, 25], [59, 21], [32, 14], [66, 39]);
      k.foes('c34@29 c51@25 y48@8 k62');
    },
  },
  {
    id: 'ct_bells', name: 'The Strike Room', zone: 'clock', theme: 'clock', at: [26, -9, 3, 3],
    build: (k) => {
      // the quarter bells hang in the way; swing between them
      k.block(20, 14, 9, 9).block(44, 9, 9, 9).block(23, 1, 3, 13).block(47, 1, 3, 8);
      k.ledges([[30, 35, 7], [42, 32, 7], [54, 28, 7], [44, 24, 7]]);
      k.block(30, 27, 6, 2).e(38, 20, 'O');
      k.item(32, 26, 'sub_knife').item(58, 27, 'potion');
      k.candles([34, 34], [57, 27], [47, 23], [6, 39], [64, 39]);
      k.foes('r50@34 r16@30 y40@6 b60@14');
    },
  },
  {
    id: 'ct_top', name: 'The Escapement', zone: 'clock', theme: 'clock', at: [25, -9, 1, 3],
    build: (k) => {
      k.block(1, 26, 7, 2).block(16, 26, 7, 2);
      k.e(20, 25, 'L', 'ct_hatch').sign(5, 25, 'vk_escape'); // opens the hatch down to the shaft
      k.item(4, 39, 'elixir').candles([4, 25], [18, 25], [18, 39]);
      k.foes('b12@14');
    },
  },
  {
    id: 'ct_castellan', name: 'The Hour Chamber', zone: 'clock', theme: 'clock', at: [23, -9, 2, 2], extra: { boss: 'castellan', arena: [8, 39] },
    build: (k) => {
      chamber(k, 11, 16);
      k.item(20, 25, 'relic_mantle').item(26, 25, 'potion');
    },
  },
  {
    id: 'ct_escape', name: 'The Weight Drop', zone: 'clock', theme: 'clock', at: [22, -9, 1, 3],
    build: (k) => {
      k.block(1, 19, 10, 2).item(3, 18, 'str_up'); // the first double jump, from the landing
      k.sign(20, 25, 'djump').candles([5, 18], [5, 39], [19, 39]);
      k.foes('b8@30');
    },
  },
  {
    id: 'ct_face', name: 'Behind the Clockface', zone: 'clock', theme: 'clock', at: [22, -6, 3, 1],
    build: (k) => {
      blocks(k, [28, 9, 4], [46, 8, 4]);
      cubby(k, 60, 9, 'L');
      k.item(64, 11, 'acc_fang').sign(20, 11, 'vk_face');
      k.candles([30, 8], [48, 7], [6, 11]);
      k.foes('k38 r54@5');
    },
  },
];
