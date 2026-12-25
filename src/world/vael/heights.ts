// The upper keep: the Library (Raven Mantle: the lens lever), the Gale Roofs (Sinew Coil: the
// Gale Miller, the Duskwing Shroud), the Observatory (Shroud and the lens: the Star-Reader, a
// seal) and the Cinder Chapel at the very top (Shroud: the Censer Saint, the Ashglass Ward).
import type { Spec } from '../abbey_kit';
import { ashfire, blocks, cases, chamber, cubby, ramp, tables } from './kit';

export const LIBRARY: Spec[] = [
  {
    id: 'lb_hall', name: 'The Lending Vault', zone: 'library', theme: 'library', at: [16, -7, 4, 2],
    build: (k) => {
      cases(k, [20, 18, 6, 8], [48, 14, 6, 12], [74, 18, 6, 8]);
      k.ledges([[30, 21, 6], [12, 15, 6], [58, 18, 6]]);
      tables(k, [36, 25, 6, 'n', 'a'], [62, 25, 5, 'n', '']);
      k.e(22, 21, 't').e(50, 17, 't').e(76, 21, 't').e(51, 22, 't');
      k.item(50, 13, 'potion').sign(86, 25, 'vk_lending').candles([38, 24], [64, 24], [14, 14], [90, 25]);
      k.foes('l28 l70');
    },
  },
  {
    id: 'lb_save', name: 'The Reading Nook', zone: 'library', theme: 'library', at: [15, -6, 1, 1], save: true,
    build: (k) => {
      cases(k, [17, 6, 4, 6]);
      k.e(10, 11, 'S').candles([4, 11], [14, 11]).sign(6, 11, 'vk_nook');
    },
  },
  {
    id: 'lb_stacks', name: 'The Toppled Stacks', zone: 'library', theme: 'library', at: [11, -6, 4, 1],
    build: (k) => {
      cases(k, [14, 8, 6, 4], [24, 4, 4, 8], [72, 4, 4, 8], [84, 8, 5, 4]);
      k.block(40, 9, 6, 3); // a fallen case, solid as a wall
      k.e(25, 6, 't').e(73, 7, 't').e(16, 9, 't');
      k.item(42, 8, 'heart_up').sign(50, 11, 'drop').candles([32, 11], [66, 11], [92, 11]);
      k.foes('l68 a60 t86@9');
    },
  },
  {
    id: 'lb_spiral', name: 'The Spiral Stair', zone: 'library', theme: 'library', at: [14, -8, 2, 2],
    build: (k) => {
      ramp(k, 14, 26, 3, 1);
      k.block(20, 23, 9, 3);
      k.ledges([[30, 19, 6], [20, 15, 7], [30, 11, 6]]);
      k.ledge(6, 5, 10).item(9, 4, 'life_up').ledge(18, 8, 6); // the top step is missing
      k.candles([24, 22], [22, 14], [32, 10], [42, 25]);
      k.foes('w14@10');
    },
  },
  {
    id: 'lb_gallery', name: 'The Whispering Gallery', zone: 'library', theme: 'library', at: [9, -8, 5, 2],
    build: (k) => {
      cases(k, [16, 14, 6, 12], [44, 18, 6, 8], [66, 18, 6, 8], [96, 14, 6, 12]);
      tables(k, [28, 25, 7, 'n', 'n'], [54, 25, 7, 'a', 'n']);
      k.ledges([[34, 21, 6], [26, 17, 6], [54, 15, 8], [74, 15, 6], [86, 19, 6]]);
      k.e(18, 17, 't').e(46, 21, 't').e(68, 20, 't').e(98, 16, 't').e(97, 21, 't');
      k.item(57, 14, 'con_up').sign(106, 25, 'vk_whisper').sign(90, 25, 'drop');
      k.candles([31, 24], [57, 24], [18, 13], [98, 13]);
      k.foes('l40 m60@14 l78');
    },
  },
  {
    id: 'lb_mirror', name: 'The Backward Stacks', zone: 'library', theme: 'crystal', at: [5, -8, 4, 2], extra: { mirror: true },
    build: (k) => {
      // LEFT is RIGHT in here: short jumps, no spikes, one lever at the far end
      cases(k, [58, 18, 6, 8], [40, 20, 6, 6]);
      k.ledges([[28, 21, 7], [66, 21, 6]]);
      k.block(8, 21, 10, 5).e(12, 20, 'L', 'lb_lens').sign(15, 20, 'vk_lens');
      k.item(61, 17, 'str_up').sign(88, 25, 'vk_mirrored').candles([43, 19], [31, 20], [76, 25]);
      k.foes('w50@12 l34');
    },
  },
  {
    id: 'lb_press', name: 'The Forbidden Press', zone: 'library', theme: 'library', at: [5, -6, 6, 1],
    build: (k) => {
      k.pocket(3, 12, 6, 'R').item(8, 11, 'acc_shard'); // under the press bed (slide)
      cases(k, [50, 8, 5, 4], [110, 4, 4, 8]);
      k.block(76, 9, 4, 3).e(111, 6, 't').e(52, 9, 't');
      k.item(78, 8, 'whip_ember').sign(126, 11, 'vk_press').candles([22, 11], [44, 11], [70, 11], [100, 11], [136, 11]);
      k.mini('5', 64);
    },
  },
];

export const ROOFS: Spec[] = [
  {
    id: 'rf_slates', name: 'The Slate Walk', zone: 'roofs', theme: 'rooftop', at: [22, -11, 4, 2], open: true,
    build: (k) => {
      ramp(k, 14, 26, 4, 1);
      k.block(22, 22, 16, 4);
      k.pit(46, 7);
      ramp(k, 77, 26, 4, -1);
      k.block(60, 22, 10, 4);
      k.ledges([[40, 19, 5], [64, 18, 7]]);
      k.ledge(24, 13, 8).item(27, 12, 'heart_up'); // the chimney cowl
      k.sign(6, 25, 'vk_slates').candles([24, 21], [34, 21], [64, 21], [84, 25]);
      k.mini('4', 30, 21);
      k.foes('y56@10 y82@12');
    },
  },
  {
    id: 'rf_weather', name: 'The Weathercock', zone: 'roofs', theme: 'rooftop', at: [26, -12, 3, 3], open: true,
    build: (k) => {
      blocks(k, [20, 36, 8], [28, 32, 8]);
      k.block(40, 12, 3, 24).block(37, 11, 9, 1); // the vane's mast
      k.e(32, 17, 'O').item(41, 10, 'life_up'); // Sinew Coil: sling up past the ring to the cock itself
      k.ledges([[46, 34, 6], [54, 30, 6]]);
      k.sign(26, 35, 'vk_coil').candles([22, 35], [32, 31], [57, 29], [66, 39]);
      k.foes('y20@18 y56@18');
    },
  },
  {
    id: 'rf_save', name: "The Steeplejack's Loft", zone: 'roofs', theme: 'shrine', at: [29, -10, 1, 1], save: true,
    build: (k) => {
      k.e(12, 11, 'S').e(18, 11, 'Q').candles([4, 11], [21, 11]).sign(8, 11, 'vk_steeple');
    },
  },
  {
    id: 'rf_vanes', name: 'The Sail Yard', zone: 'roofs', theme: 'rooftop', at: [29, -12, 4, 2], open: true,
    build: (k) => {
      // broken mill sails over a drop: rings carry you across
      k.pit(20, 14).pit(48, 14);
      k.e(27, 19, 'O').e(55, 19, 'O');
      blocks(k, [40, 23, 5], [70, 23, 6]);
      k.ledges([[34, 19, 5], [62, 19, 5]]);
      k.item(36, 18, 'potion').sign(12, 25, 'vk_vanes').candles([42, 22], [72, 22], [16, 25], [88, 25]);
      k.foes('y34@8 y66@8 k82');
    },
  },
  {
    id: 'rf_miller', name: 'The Mill Loft', zone: 'roofs', theme: 'rooftop', at: [33, -12, 2, 2], extra: { boss: 'miller', arena: [8, 39] },
    build: (k) => {
      chamber(k, 8, 32);
      k.item(20, 25, 'relic_shroud').item(26, 25, 'potion');
    },
  },
  {
    id: 'rf_fall', name: 'The Long Glide', zone: 'roofs', theme: 'rampart', at: [35, -12, 3, 6],
    build: (k) => {
      // six floors of open air, with spikes on every shelf but the ones a glide reaches
      k.block(1, 26, 14, 2).block(48, 36, 23, 2).fill(50, 35, 14, 1, '^');
      k.block(1, 50, 20, 2).fill(8, 49, 10, 1, '^').block(44, 62, 27, 2).fill(44, 61, 12, 1, '^');
      k.block(1, 72, 22, 2);
      k.item(67, 35, 'heart_up').item(4, 49, 'acc_blood').item(66, 61, 'str_up').sign(10, 25, 'glide').sign(12, 71, 'vk_glide');
      k.candles([5, 25], [69, 35], [2, 49], [69, 61], [18, 71], [64, 81]);
      k.foes('y34@20 y30@46 y40@66');
    },
  },
];

export const OBSERVATORY: Spec[] = [
  {
    id: 'ob_roof', name: 'The Fallen Dome', zone: 'observatory', theme: 'observatory', at: [15, -10, 5, 2], open: true,
    build: (k) => {
      k.pit(42, 30); // Duskwing Shroud: the dome's floor is gone
      blocks(k, [78, 23, 6], [34, 24, 5]);
      k.ledges([[88, 21, 6], [96, 17, 6]]);
      k.item(98, 16, 'potion').sign(100, 25, 'vk_dome').candles([80, 22], [36, 23], [110, 25], [20, 25]);
      k.foes('y60@10 m24 y90@8');
    },
  },
  {
    id: 'ob_save', name: "The Astronomer's Bed", zone: 'observatory', theme: 'shrine', at: [14, -9, 1, 1], save: true,
    build: (k) => {
      k.e(12, 11, 'S').candles([4, 11], [20, 11]).sign(8, 11, 'vk_bed');
    },
  },
  {
    id: 'ob_orrery', name: 'The Hall of Orbits', zone: 'observatory', theme: 'observatory', at: [10, -10, 4, 2],
    build: (k) => {
      // brass planets (rings) over a floor of spikes; the lens lever opens the ceiling
      k.pit(14, 20);
      k.e(20, 18, 'O').e(29, 16, 'O');
      blocks(k, [66, 22, 6]);
      k.block(2, 20, 7, 2).item(4, 19, 'acc_seal');
      k.sign(78, 25, 'vk_orrery').candles([68, 21], [88, 25], [38, 25], [6, 19]);
      k.foes('w30@8 m44 w70@10');
    },
  },
  {
    id: 'ob_lens', name: 'The Lens Gallery', zone: 'observatory', theme: 'observatory', at: [10, -12, 6, 2],
    build: (k) => {
      blocks(k, [76, 22, 7], [98, 20, 8], [120, 22, 7]);
      k.ledges([[88, 17, 6], [110, 16, 6]]);
      k.pit(30, 12);
      k.block(134, 20, 9, 6); // the eyepiece platform
      k.item(138, 19, 'life_up').item(101, 19, 'potion').sign(50, 25, 'vk_lensroom').sign(66, 25, 'drop');
      k.candles([79, 21], [102, 19], [123, 21], [136, 19], [24, 25], [46, 25]);
      k.foes('r90@8 m108 w46@10 m124@21');
    },
  },
  {
    id: 'ob_star', name: 'The Orrery', zone: 'observatory', theme: 'observatory', at: [8, -12, 2, 2], extra: { boss: 'starreader', arena: [8, 39] },
    build: (k) => {
      chamber(k, 5, 24);
      k.item(18, 25, 'heart_up').item(30, 25, 'elixir');
    },
  },
  {
    id: 'ob_fall', name: 'The Comet Chute', zone: 'observatory', theme: 'observatory', at: [7, -12, 1, 4],
    build: (k) => {
      k.block(1, 38, 7, 2).item(3, 37, 'con_up').candles([5, 37], [18, 53]).sign(19, 25, 'vk_comet');
      k.foes('b12@34');
    },
  },
];

export const CHAPEL: Spec[] = [
  {
    id: 'ch_porch', name: 'The Scorched Porch', zone: 'chapel', theme: 'chapel', at: [19, -14, 4, 2],
    build: (k) => {
      k.pit(46, 26); // Duskwing Shroud
      k.block(78, 23, 5, 3).ledges([[16, 21, 7], [8, 17, 6]]);
      k.item(10, 16, 'heart_up').sign(26, 25, 'vk_porch').sign(42, 25, 'glide').candles([20, 20], [5, 25], [80, 22], [90, 25]);
      k.foes('b60@10:bat_cinder o14:ooze_magma');
    },
  },
  {
    id: 'ch_save', name: 'The Ashen Font', zone: 'chapel', theme: 'shrine', at: [23, -13, 1, 1], save: true,
    build: (k) => {
      k.e(12, 11, 'S').candles([4, 11], [20, 11]).sign(8, 11, 'vk_font');
    },
  },
  {
    id: 'ch_nave', name: 'The Cinder Nave', zone: 'chapel', theme: 'chapel', at: [24, -15, 4, 3],
    build: (k) => {
      // burnt pews below, a broken gallery above
      blocks(k, [22, 37, 4], [34, 37, 4], [70, 37, 4]);
      k.pit(78, 6);
      k.ledges([[42, 35, 6], [50, 31, 7], [40, 27, 7]]);
      k.block(6, 24, 30, 2).block(60, 24, 28, 2);
      k.ledges([[50, 23, 6]]);
      cubby(k, 64, 9, 'L', 24);
      k.item(68, 23, 'armor_raven').item(12, 23, 'potion').sign(12, 39, 'vk_nave');
      k.candles([24, 36], [36, 36], [72, 36], [30, 23], [80, 23]);
      k.mini('7', 56);
      k.foes('b30@12:bat_cinder o20@23:ooze_magma b70@14:bat_cinder');
    },
  },
  {
    id: 'ch_ember', name: 'The Ember Stair', zone: 'chapel', theme: 'chapel', at: [28, -16, 1, 4],
    build: (k) => {
      k.item(19, 53, 'potion').candles([4, 53], [20, 53]);
      k.foes('b12@20:bat_cinder b12@38:bat_cinder');
    },
  },
  {
    id: 'ch_loft', name: 'The Choir Loft', zone: 'chapel', theme: 'chapel', at: [24, -17, 4, 2],
    build: (k) => {
      for (const x of [20, 36, 52, 68]) k.block(x, 1, 2, 9);
      k.pit(28, 6).pit(60, 6);
      blocks(k, [40, 22, 6]);
      k.ledges([[48, 18, 7], [30, 18, 7]]);
      k.item(33, 17, 'elixir').sign(84, 25, 'vk_loft').candles([42, 21], [51, 17], [12, 25], [76, 25]);
      k.foes('k46:knight_slag r24@12 r70@12');
    },
  },
  {
    id: 'ch_saint', name: 'The Smoking Chapel', zone: 'chapel', theme: 'chapel', at: [22, -17, 2, 2], extra: { boss: 'saint', arena: [8, 39] },
    build: (k) => {
      chamber(k, 10, 24);
      k.item(18, 25, 'relic_ward').item(30, 25, 'potion');
    },
  },
  {
    id: 'ch_fall', name: 'The Bell Rope', zone: 'chapel', theme: 'chapel', at: [20, -17, 2, 3],
    build: (k) => {
      // the first ashfire: raise the ward and walk through, down to the porch
      k.block(18, 28, 5, 9).block(1, 26, 16, 2); // a wall across the lower room
      ashfire(k, 26, 40, 13);
      k.sign(42, 25, 'vk_wardsign').item(4, 25, 'heart_up');
      k.block(18, 26, 5, 2);
      k.candles([38, 39], [44, 39], [12, 39]);
      k.foes('b34@14:bat_cinder');
    },
  },
];
