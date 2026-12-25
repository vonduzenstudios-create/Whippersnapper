// The Throat: the shaft the whole keep is built around, and the map's spine. Every relic
// lets the hero climb (or dive) one floor further, and every floor opens onto new wings
// whose far ends loop back here.
//
//   5  the Lantern Eye   up to the Cinder Chapel (glide)
//   4  Gale Landing      west the Observatory (glide), east the Gale Roofs
//      ---- Sinew Coil: a ring too low under a grate
//   3  Whisper Landing   west the Library, east the Clockface (the clock tower's way back)
//      ---- Raven Mantle: a seven-row gap in a stone floor
//   2  Player's Landing  west the Marrow Theatre, east the Clock Tower
//      ---- Chain Grapple: a ring over the gap
//   1  the Mouth         west the Outer Ward, east the Lichyard
//  -1  the Gullet        west the Catacombs, east the Mire (slide) and the graves
//  -2  the Three Seals   the floor opens when Stalker, Baron and Star-Reader are dead
import type { Spec } from '../abbey_kit';
import { slab, upHole } from './kit';

export const THROAT: Spec[] = [
  {
    id: 'th_1', name: 'The Mouth', zone: 'throat', theme: 'throat', at: [20, -1, 2, 2],
    build: (k) => {
      slab(k, 13, 12, 12);
      k.ledges([[13, 21, 9], [6, 23, 6]]);
      k.e(18, 12, 'O'); // Chain Grapple: from the ledge, whip up and swing
      upHole(k, 1, 13);
      k.sign(28, 25, 'vk_ring').sign(17, 25, 'drop').candles([4, 25], [43, 25], [30, 12], [5, 12]);
      k.item(4, 12, 'heart_up');
      k.foes('b30@18');
    },
  },
  {
    id: 'th_2', name: "Player's Landing", zone: 'throat', theme: 'throat', at: [20, -4, 2, 3],
    build: (k) => {
      slab(k, 16, 13, 10);
      k.ledges([[25, 24, 8], [14, 23, 8]]); // Raven Mantle: seven rows up through the gap
      upHole(k, 0, 16);
      k.block(1, 30, 5, 2).item(3, 29, 'potion').ledges([[8, 33, 6]]).ledge(4, 36, 6);
      k.sign(20, 39, 'vk_landing2').candles([6, 39], [30, 39], [43, 25], [40, 15], [28, 23]);
      k.foes('b20@30 y30@8');
    },
  },
  {
    id: 'th_3', name: 'Whisper Landing', zone: 'throat', theme: 'throat', at: [20, -7, 2, 3],
    build: (k) => {
      k.sign(24, 39, 'vk_landing3').candles([6, 39], [44, 39], [3, 25], [44, 25]);
      k.foes('w20@14 r24@30');
    },
  },
  {
    id: 'th_4', name: 'Gale Landing', zone: 'throat', theme: 'throat', at: [20, -10, 2, 3],
    build: (k) => {
      k.block(1, 34, 6, 2).item(3, 33, 'elixir');
      k.sign(26, 39, 'vk_landing4').candles([8, 39], [44, 39], [3, 25], [44, 11]);
      k.foes('y24@20 y14@8');
    },
  },
  {
    id: 'th_5', name: 'The Lantern Eye', zone: 'throat', theme: 'throat', at: [20, -12, 2, 2],
    build: (k) => {
      k.block(22, 21, 5, 5); // the great dead lantern
      k.e(6, 25, 'Q').item(24, 20, 'life_up').sign(30, 25, 'vk_lantern');
      k.candles([3, 25], [21, 25], [28, 25], [44, 25]);
    },
  },
  {
    id: 'th_b1', name: 'The Gullet', zone: 'throat', theme: 'throat', at: [20, 1, 2, 2],
    build: (k) => {
      k.sign(25, 25, 'vk_gullet').candles([5, 25], [42, 25], [43, 11]);
      k.foes('b24@14 s28');
    },
  },
  {
    id: 'th_b2', name: 'The Three Seals', zone: 'throat', theme: 'throat', at: [20, 3, 2, 3],
    build: (k) => {
      k.block(6, 37, 3, 3).block(15, 37, 3, 3); // the seals' plinths, either side of the sunken gate
      k.sign(20, 39, 'vk_seals').candles([7, 36], [16, 36], [30, 39], [44, 39]);
      k.foes('w24@20 w10@26');
      k.item(43, 39, 'heart_up');
    },
  },
];
