// Vael Keep, rebuilt (NEW GAME). One map designed as a whole: a central shaft, the Throat,
// with twelve areas hung round it and seven relics that each open more than one way on.
//
//   start -> Chain Grapple (the Reaper)
//         -> Frostrunner Greaves (Lady Marrow) and Raven Mantle (the Castellan), in any order
//   Greaves -> the Stalker's seal; the Mire -> Undertow Pearl
//   Mantle  -> the Baron's seal; the Library's lens lever
//   Pearl + Mantle -> the Glasshouse -> Sinew Coil
//   Coil  -> the Gale Roofs -> Duskwing Shroud
//   Shroud -> the Observatory: the Star-Reader's seal; the Cinder Chapel -> Ashglass Ward
//   three seals + Ward -> the Ossuary, under where you first stood
//
// Each room is a rectangle on the map grid (`at`), drawn by its build(); the doorways and the
// gates on them come from LINKS below (see abbey_kit.ts). tools/check_vael.ts plays the map
// (npm run check:vael) and proves the order, every room, and that nothing traps you.
import type { RoomDef } from '../rooms';
import { buildWorld, Link } from '../abbey_kit';
import { PASS, WARD } from './pass';
import { THROAT } from './throat';
import { LICHYARD, CATACOMBS, OSSUARY } from './graves';
import { THEATRE, CLOCK } from './wings';
import { RAMPART, MIRE, GLASSHOUSE } from './east';
import { LIBRARY, ROOFS, OBSERVATORY, CHAPEL } from './heights';

const LINKS: Link[] = [
  // the pass and the ward
  ['pa_ridge', 'pa_slope'], ['pa_slope', 'pa_hollow'], ['pa_hollow', 'pa_shelf'], ['pa_shelf', 'pa_watch'], ['pa_watch', 'pa_bridge'],
  ['pa_bridge', 'wd_gate'], ['wd_gate', 'wd_yard'], ['wd_yard', 'wd_stable', { at: 6 }], ['wd_yard', 'wd_hall'],
  ['wd_hall', 'wd_save', { at: 0 }], ['wd_hall', 'wd_armory', { at: -1 }], ['wd_armory', 'wd_banquet', { at: -1 }], ['wd_save', 'wd_banquet', { at: 0 }],
  ['wd_banquet', 'wd_ante'], ['wd_ante', 'th_1'],
  ['wd_stable', 'ca_west', { gate: 'break', in: 'wd_stable' }], ['wd_hall', 'ca_well'],
  // the Throat, floor by floor
  ['th_1', 'th_2', { at: 21, gate: 'manual', in: 'th_1' }],
  ['th_2', 'th_3', { at: 20, gate: 'manual', in: 'th_2' }],
  ['th_3', 'th_4', { at: 21, gate: 'coil', in: 'th_3' }],
  ['th_4', 'th_5', { at: 21 }],
  ['th_1', 'th_b1', { at: 20 }],
  ['th_b1', 'th_b2', { at: 21 }],
  ['th_b2', 'os_stair', { at: 20, gate: 'lever:boss_stalker+boss_baron+boss_starreader', in: 'th_b2' }],
  // the Lichyard
  ['th_1', 'li_gate'], ['li_gate', 'li_rows'], ['li_rows', 'li_mauso', { at: 0 }], ['li_mauso', 'li_reaper', { at: 0 }], ['li_reaper', 'li_cairn'],
  ['li_rows', 'li_pit', { at: 26 }], ['li_pit', 'li_dig'], ['li_dig', 'th_b1', { at: 1 }], ['li_pit', 'li_save'], ['li_save', 'li_mauso', { at: 30 }],
  // the Catacombs
  ['th_b1', 'ca_stair', { at: 2 }], ['ca_stair', 'ca_nave', { at: 1 }], ['ca_stair', 'ca_lamps', { at: 2 }], ['ca_nave', 'ca_well', { at: 1 }],
  ['ca_lamps', 'ca_well', { at: 2 }], ['ca_well', 'ca_save', { at: 3 }], ['ca_well', 'ca_west', { at: 1 }],
  ['ca_save', 'ca_low', { gate: 'slide', in: 'ca_low' }], ['ca_low', 'ca_vault', { at: 3 }], ['ca_vault', 'th_b2', { at: 4, gate: 'lever:ca_vault', in: 'ca_vault' }],
  ['ca_low', 'ca_deep', { at: 17 }], ['ca_deep', 'ca_ante', { at: 5 }], ['ca_ante', 'ca_save', { gate: 'lever:ca_ante', in: 'ca_ante' }],
  ['ca_ante', 'ca_stalker', { at: 5 }], ['ca_stalker', 'ca_moat', { at: 5 }], ['ca_moat', 'ca_west', { at: 8, gate: 'lever:ca_moat', in: 'ca_moat' }],
  // the Marrow Theatre
  ['th_2', 'mt_foyer', { at: -2 }], ['mt_foyer', 'mt_save', { at: -2 }], ['mt_foyer', 'mt_stalls', { at: -3 }], ['mt_save', 'mt_pit'],
  ['mt_pit', 'mt_stalls', { at: 13 }], ['mt_pit', 'mt_trap'], ['mt_pit', 'wd_banquet', { at: 14, gate: 'lever:mt_pit', in: 'mt_pit' }],
  ['mt_stalls', 'mt_boxes', { at: 15 }], ['mt_stalls', 'mt_wings', { at: -3 }], ['mt_boxes', 'mt_wings', { at: -5 }], ['mt_wings', 'mt_trap', { at: 10 }],
  ['mt_wings', 'mt_stage', { at: -3 }], ['mt_stage', 'mt_dress', { at: -3, gate: 'slide', in: 'mt_dress' }], ['mt_dress', 'wd_yard', { at: 5, gate: 'drop', in: 'wd_yard' }],
  ['mt_boxes', 'lb_stacks', { at: 13, gate: 'dj', in: 'mt_boxes' }],
  // the Clock Tower
  ['th_2', 'ct_base', { at: -3 }], ['ct_base', 'ct_save', { at: -3 }], ['ct_base', 'ct_shaft', { at: -4 }], ['ct_shaft', 'ct_gears', { at: -4 }],
  ['ct_gears', 'ct_bells', { at: 27 }], ['ct_bells', 'ct_top', { at: -8 }], ['ct_top', 'ct_shaft', { gate: 'lever:ct_hatch', in: 'ct_top' }],
  ['ct_top', 'ct_castellan', { at: -8 }], ['ct_castellan', 'ct_escape', { at: -8 }], ['ct_escape', 'ct_face', { at: 22, gate: 'drop', in: 'ct_face' }], ['ct_face', 'th_3', { at: -6 }],
  // the Ramparts
  ['ct_gears', 'ra_walk', { at: -6, gate: 'dj', in: 'ct_gears' }], ['ra_walk', 'ra_tower', { at: -6 }], ['ra_tower', 'ra_save', { at: -5 }], ['ra_tower', 'ra_baron', { at: -5 }],
  ['ra_tower', 'ra_gallows', { at: 33 }], ['ra_gallows', 'li_cairn', { at: 33, gate: 'manual', in: 'li_cairn' }],
  ['ra_baron', 'ra_battle', { at: -5 }], ['ra_battle', 'ra_stair', { at: 38 }], ['ra_stair', 'gd_hot', { at: 38, gate: 'lever:gd_stair', in: 'gd_hot' }],
  // the Mire
  ['th_b1', 'mi_door', { at: 2, gate: 'slide', in: 'mi_door' }], ['mi_door', 'mi_reeds', { at: 2 }], ['mi_reeds', 'mi_save', { at: 2 }], ['mi_reeds', 'mi_sluice', { at: 3 }],
  ['mi_reeds', 'mi_sink', { at: 26 }], ['mi_sink', 'mi_lock', { at: 5 }], ['mi_lock', 'th_b2', { at: 5 }], ['mi_sink', 'mi_channel', { at: 6 }], ['mi_sink', 'mi_cistern', { at: 6 }],
  ['mi_cistern', 'mi_sluice', { at: 31 }], ['mi_sluice', 'mi_toad', { at: 4 }], ['mi_toad', 'mi_spring', { at: 4 }],
  // the Glasshouse
  ['mi_spring', 'gd_roots', { at: 35 }], ['gd_roots', 'gd_beds', { at: 3 }], ['gd_beds', 'gd_maze', { at: 3 }], ['gd_beds', 'gd_hot', { at: 39 }],
  ['gd_hot', 'gd_terrace', { at: 0 }], ['gd_terrace', 'li_cairn', { at: 0, gate: 'lever:gd_gate', in: 'gd_terrace' }], ['gd_hot', 'gd_save', { at: 1 }],
  ['gd_maze', 'gd_vine', { at: 4 }], ['gd_vine', 'gd_save', { at: 1, gate: 'lever:gd_vine', in: 'gd_vine' }], ['gd_vine', 'gd_abbess', { at: 1 }],
  ['gd_vine', 'gd_canopy', { at: 44, gate: 'coil', in: 'gd_vine' }], ['gd_canopy', 'ra_stair', { at: -1 }],
  // the Library
  ['th_3', 'lb_hall', { at: -6 }], ['lb_hall', 'lb_save', { at: -6 }], ['lb_hall', 'lb_spiral', { at: -7 }], ['lb_save', 'lb_stacks'],
  ['lb_spiral', 'lb_gallery', { at: -7 }], ['lb_gallery', 'lb_stacks', { at: 12 }], ['lb_gallery', 'lb_mirror', { at: -7 }], ['lb_mirror', 'lb_press', { at: 6 }], ['lb_stacks', 'lb_press'],
  // the Gale Roofs
  ['th_4', 'rf_slates', { at: -10 }], ['rf_slates', 'rf_weather', { at: -10 }], ['rf_weather', 'rf_save', { at: -10 }], ['rf_weather', 'rf_vanes', { at: -11 }],
  ['rf_vanes', 'rf_miller', { at: -11 }], ['rf_miller', 'rf_fall', { at: -11, gate: 'drop', in: 'rf_fall' }], ['rf_fall', 'ra_battle', { at: 37, gate: 'drop', in: 'ra_battle' }],
  // the Observatory
  ['th_4', 'ob_roof', { at: -9 }], ['ob_roof', 'ob_save', { at: -9 }], ['ob_save', 'ob_orrery', { at: -9 }], ['ob_orrery', 'ob_lens', { at: 12, gate: 'lever:lb_lens', in: 'ob_orrery' }],
  ['ob_lens', 'ob_star', { at: -11 }], ['ob_star', 'ob_fall', { at: -11 }], ['ob_fall', 'lb_mirror', { at: 7, gate: 'drop', in: 'lb_mirror' }],
  // the Cinder Chapel
  ['th_5', 'ch_porch', { at: 20 }], ['ch_porch', 'ch_save', { at: -13 }], ['ch_save', 'ch_nave', { at: -13 }], ['ch_nave', 'ch_ember', { at: -13 }], ['ch_ember', 'ch_loft', { at: -16 }],
  ['ch_loft', 'ch_saint', { at: -16 }], ['ch_saint', 'ch_fall', { at: -16 }], ['ch_fall', 'ch_porch', { at: 20, gate: 'drop', in: 'ch_porch' }],
  // the Ossuary
  ['os_stair', 'os_hall', { at: 7 }], ['os_hall', 'os_save', { at: 7 }], ['os_save', 'os_lair', { at: 7 }], ['os_lair', 'os_door', { at: 7 }],
];

export function buildVaelRooms(): RoomDef[] {
  return buildWorld([...PASS, ...WARD, ...THROAT, ...LICHYARD, ...CATACOMBS, ...THEATRE, ...CLOCK, ...RAMPART, ...MIRE, ...GLASSHOUSE, ...LIBRARY, ...ROOFS, ...OBSERVATORY, ...CHAPEL, ...OSSUARY], LINKS, true);
}
