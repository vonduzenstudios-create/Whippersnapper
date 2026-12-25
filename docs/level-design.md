# Level design

## Room rules

- Each room is a whole number of map cells. A cell is 24×14 tiles (16 px tiles). `(gx, gy)` is the room's position on the global cell grid.
- Doors sit on tile rows 8–11 of a cell, with the floor at rows 12–13.
- Vertical holes use tile columns 10–13.
- Adjoining rooms must line up on these.
- Past its edge, a room sees the neighboring room's actual tile there (with that room's gates, seals, water and broken stones applied). Where there is no room it's solid, except straight above the room, which is open sky (`Game.tileOutside` returns `''` and `Room.tile` decides). A doorway walled on the other side is a wall. Outdoors there is no invisible ceiling: the hero can fly up out of view and fall back.
- The player transitions rooms when their center crosses the boundary.
- New rooms go in `buildBaseRooms()` in `src/world/rooms.ts`, or are made with NEW ROOM in the map editor (they then live only in `room_edits.json`).

## Sky cells (outdoor rooms)

Outdoor rooms where you can jump high get one extra map cell of open sky on top: lay out the room as usual, then call `b.sky()` (it prepends 14 rows, moves the entities down, and `build()` puts the room one cell higher). Columns that are solid in the old top row (cliffs, towers) keep rising through the sky cell. After `sky()`, rows 0-13 are the sky cell.

Each sky cell has a small secret, defined in `SKY_SECRETS` in `rooms.ts`: a chain of ledges up from the room's highest spot (each step at most 4 rows up and next to the last, so a walking jump makes it), usually starting with a double jump, leading to a minor upgrade, a potion or a cracked-wall pocket. The rooms whose layout lives in `room_edits.json` (Drawbridge, Slope, Pilgrim's Road) had the same secrets written into the JSON.

| Room | Sky secret |
|---|---|
| Shattered Slope | two ledges up from the dead-end bridge, a potion (during the avalanche chase) |
| Pilgrim's Road | double jump from the candle ledge, then a rock outcrop: Might Seed |
| Ravenwatch Cliffs | double jump from the altar ledge, then a ledge: Ward Seed |
| Moonlit Drawbridge | double jump from the gate steps to a ledge, whip the cracked facade stones: Heart Max Up |
| Windswept Spire | two ledges up from the gable-top prize: Ward Seed |
| Rampart Walk | two ledges up from the merlon ledge: Might Seed |

Hollowcrown Ridge has no sky cell: no jump reaches its top, and it is sealed off after the chase.

## Tides (tidal rooms)

`RoomDef.tide = { low, high }` (tile rows of the water surface). The room has no `~` tiles; its water fills the inside of the room from the floor (`H - 2 tiles`) up to a surface that eases between `low` and `high` on a fixed cycle (`TIDE_PERIOD` = 900 frames in game.ts, about 3-4 s resting at each end). The cycle follows the play clock (`Hunter.time`), so it keeps its rhythm across visits. `Game.updateTide()` moves `room.water` and the water's front layer, and plays the `tide` rumble with a message when the water starts to move.

At high tide the hero can swim to the surface and leap out about 67 px (see player-mechanics.md), which reaches places a jump can't:

- Ice Conduit (tide rows 12 → 7): a shelf at row 4, eight rows over the floor and far from the ice block. Potion + Might Seed.
- Frozen Cistern (tide rows 24 → 15): a sealed tank under the bridge (walls x 30/39, roof row 14, floor row 18 with a hole at x 34-35). Its floor is 8 rows over the bottom, too high for one jump. Ward Seed. The only climb back to the bridge without the tide is the west ledge chain.

The double jump also reaches both, on purpose.

## Map editor and room_edits.json

- Press **F2** during play to edit the current room. Press F2 again to test-play from the ghost hero's spot. `editor.html` opens the same editor with a room picker and a test hero (9999 HP, grapple, both sub-weapons).
- The tool bar has tabs: MAP TILES, DOORS, ENEMIES (including enemy-editor variants), OBJECTS (candle, ring, altar, sign, lever), ITEMS. Middle-click a tile or entity to pick it as the current tool (a middle drag still pans). Double-click a sign, lever, item or enemy to set its text key, flag, item or variant.
- The DOOR tool opens the doorway on the nearest outer edge of the clicked cell, at the standard spot (rows 8–11, or columns 10–13 for holes), digging through walls up to 8 tiles thick. Right-click walls it up. Where a room touches a neighbor, the editor marks each doorway spot on the edge: green = open on both sides, red = open on one side only, dim = both walled.
- **MAP** (or M) opens the world map: drag a room to move it, drag an edge of the selected room to resize it (max 8×8 cells), double-click to edit it. Rooms can't overlap. NEW ROOM asks for a name, setting (theme), zone (music/map color/banner) and size, then you click to place it. New rooms start as a closed shell; cut doors with the DOOR tool on both sides. Only editor-made rooms can be deleted. Boss rooms can be resized too: a fight walls up whatever doorways the room has.
- In the room view, the margin just outside each edge is a grow strip: click it to add a cell on that side, right-click twice to remove the outer cells on that side. A finished (green) doorway gets a gold arrow in the margin; click it to jump to that room, with the ghost hero and view at the matching door.
- Undo snapshots include a room's position and size, so Ctrl+Z steps back through resizes (in both views). It refuses if the old size would now overlap another room.
- Resizing keeps the tiles where they are in the world. New space is open with walls round the new outer edge, and entities that fall outside are dropped (locked ones are pulled back inside).
- **PROPS** edits a room's name, setting, zone, save-room flag and gate/drain/seal flags.
- **SAVE** (or Ctrl+S) posts to a dev-only endpoint in `vite.config.ts`, which writes `src/world/room_edits.json`. It saves every room that differs from its code version: tiles, entities, and only the settings that differ (position, size, theme...). Rooms made in the editor are saved with all their settings, and `applyEdits()` adds them after the code rooms. `buildRooms()` = `buildBaseRooms()` + that file.
- The code layouts in `rooms.ts` are the originals. If a room is in `room_edits.json`, **the JSON wins**, so check it before editing a room in code. Delete the room's entry (or use RESET in the editor) to go back to the code version.
- Entities `P R W` (start, relic, boss) can be moved but not deleted in the editor. Levers (`L`) need a second right-click to delete.
- In a production build there is no save endpoint, so SAVE copies the JSON to the clipboard instead.

## Enemy editor (enemies.html)

- Edit a base enemy's name, bestiary text, stats, behavior knobs, drops and colors, or **make a variant** of it. A variant reuses its base enemy's AI and art. Details are in [player-mechanics.md](player-mechanics.md).
- Colors: each swatch is one color of the original sprite (most-used first). Change single colors, or shift them all by hue/saturation/brightness.
- SAVE writes `src/game/enemy_edits.json`. Renaming a variant's id also updates rooms in `room_edits.json` that place it. Save the map editor first if it has unsaved changes using the old id, or they will overwrite that fix. Reload the game or map editor after saving to see the changes.

## Legend

Tiles:

| Char | Meaning |
|---|---|
| `#` | solid |
| `B` | breakable |
| `H` | wood plank |
| `=` | one-way ledge |
| `/` `\` | ramp rising to the right / left, one tile every two (lay them in pairs, solid under them) |
| `K` | bookcase: walk through it, stand on its top (tomes sleep in it) |
| `D` | table: walk through it, stand on its top |
| `^` | spikes |
| `~` | water |
| `G` | gate (solid until the room's `gateFlag` is set) |
| `N` | snow seal (open until the room's `sealFlag` is set, then packed snow) |

Entities:

| Char | Meaning |
|---|---|
| `P` | player start |
| `C` | candle |
| `S` | save altar |
| `O` | grapple ring |
| `i` | item (arg = item id) |
| `R` | relic |
| `L` | lever (arg = the flag it sets) |
| `T` | signpost or lore stone (arg = a `HINTS` or `LORE` key in `game/story.ts`) |
| `W` | boss marker (the room's `boss` id picks the boss; Gnarlfang ignores the marker and starts across from you) |
| `z b k s w d` | enemies: zombie, bat, knight, skeleton, wisp, drowned (optional arg = an enemy-editor variant id of that enemy) |
| `g y r c` | expansion enemies: wild dog, harpy, bell wraith, frost crawler (a crawler crawls round walls and ceilings on its own; placed right under a ceiling it starts there) |
| `t` | Rustling Tome (Library). Place it on a `K` (bookcase) tile: the tome sleeps inside it until you pass |
| `a` | Restless Chair (Library): looks like a prop chair until you come close |
| `l` | Bone Librarian (Library): put it on the floor in front of a bookcase; it shelves books with its back turned until you come close |
| `n` | chair (scenery). Faces a table within 3 tiles on its row |
| `M` | Pell, the merchant (the Reader's Nook): introduces himself the first time, then UP opens his shop |
| `v` | Devourer: a mouth on tentacles (a stronger Hookjaw) whose tongue drags you into its jaws (see player-mechanics.md) |
| `f` | Grave Moth: a flying enemy (grubs left on the surface also hatch them, three at a time). It bursts on touch and poisons you |
| `q` | Temple Asp (Serpent Temple): a ground snake that coils and darts, or rears up and spits poison |
| `0`-`9` | The mini-bosses (0.31.0, placed in no room yet): `0` Headsman, `1` Moonrot Lycan, `2` Unhelmed, `3` Ossified Bull, `4` Rookery Gargoyle, `5` Plague Warden, `6` Sanguine Duchess, `7` Stitchwork Brute, `8` Ferryman, `9` Antlered Ghoul. Big: give them a wide floor (see player-mechanics.md) |
| `p` | Gallows Spider: place it anywhere under a ceiling; it finds the ceiling above and hangs from it. Leave it a clear drop below |

In a boss room, items (`i`) are the reward: they stay hidden until the boss dies, then float down into place.

## Movement numbers the layouts depend on

- The jump reaches about 75 px. Keep platform steps at 4 tiles or less vertically.
- A walking jump covers about 115 px horizontally. With the double-tap run (1.5× speed since 0.2.0) it is about 173 px, so a gap meant to be impassable must be wider than that. (Measured on flat ground from takeoff to landing: 73 px walking, 100 px running.)
- Water halves gravity. Jump in water swims up, and at the surface it leaps out about 67 px.
- In the air the player keeps momentum above walking speed, which matters after grapple launches.
- With the Raven Mantle, jump + double jump reaches about 140 px. Double-jump gates are 6-7 rows (96-112 px) with nothing in between.
- A ceiling in row 0 means the highest place you can stand is row 4 (standing is 36 px tall). Rooms with no top row (outdoors) are open to the sky; there is no invisible ceiling any more.
- Climbing up through a ceiling hole: a one-way ledge 4 rows down (6 wide) and one 2 rows down exactly under the hole (`underHole()` in rooms_expansion.ts). Jumping from the lower one carries you into the room above, which catches you on the floor beside its hole. Falling down the hole lands you on the upper ledge.
- With the Frostrunner Greaves, the slide is 14 px tall and fits a one-tile (16 px) gap. Without them, crouching is 24 px.
- Grapple, slide and double-jump numbers are in [player-mechanics.md](player-mechanics.md).

## Level map (global cell grid)

```
Prelude (gy 2, zone 'pass'; rooms marked [sky] also have a sky cell at gy 1):
Hollowcrown Ridge (-10..-8) → Shattered Slope (-7..-5) [sky] → Frostbite Hollow (-4) → Pilgrim's Road (-3..-2) [sky] → Ravenwatch Cliffs (-1, save) [sky] → Drawbridge
  The cinematic plays on the Ridge. The avalanche chases through Ridge and Slope and buries the Hollow's left door.

Drawbridge (0-2, 1-2) [sky] → Courtyard (3-4,2) → Great Hall (5-7,2) → Stairwell (8, 0-3)
Stairwell → Armory (9-10,0), dead end with the Iron Chain behind a breakable wall
Stairwell → Save room (9,2)
Stairwell bottom hole → Ossuary Shaft (8, 4-5)
Shaft → left: Corridor of Bones (5-7,5) → Flooded Crypt (3-4, 5-6) → Gallery of Wisps (5-7,6) → Shrine (8,6) [Chain Grapple]
Gallery of Wisps ring + jump up through the one-way grate → Corridor of Bones (the shortcut back)
Shaft → right: The Chasm (9-10,5) [grapple rings over spikes] → Antechamber save (11,5) → Lair (12-13, 4-5) [boss]
Lair right door (gate, opens when the Wyrm dies) → the Undervault

The Undervault (hub, zone 'undervault'):
  The Undervault (14-16, 4-5) [save, Ilsabet's letter, the sealed Black Door] → hole up → Warden's Stair (15, 0-3)
  Undervault east → Root Cellar (17-18,4) → Old Well (19, 3-7)
  Warden's Stair: left → Servants' Gallery (10-14,2) → [lever opens the gate] → Sanctum of Rest (9,2): shortcut to the old castle
                  top left → Bellfoot Court; right → Kennel Gate

Kennel Yards (zone 'kennels'):
  Kennel Gate (16-18,1) → Briar Maze (19-20, 1-2) → Kennel Yards (21-23,2) → Hound Pit (24-25, 1-2) [boss Gnarlfang: Frostrunner Greaves]
  Kennel Yards hole up → Groundskeeper's Rest (21,1) [save]
  Hound Pit → slide tunnel → Huntsman's Lodge (26-27,2) [Hound Fang] → hole down → Rime Stair (27, 3-5) → Aqueduct Span
  Briar Maze hole down → Old Well (back up needs the double jump)

The Belfry (zone 'belfry'):
  Old Armory (9-10,0) cracked wall ↔ Bellfoot Court (11-14,0) ↔ Warden's Stair
  Bellfoot hole up → The Ringing Climb (12, -4..-1) [grapple rings] → Harpy Rookery (10-11,-2) [Bell Charm, double jump]
                                                                     → Bellwright's Loft (13-14,-3) [save]
                                                                     → The Great Belfry (13-14, -5..-4) [boss Bell-Mother: Raven Mantle]
  Great Belfry high east door → Windswept Spire (15-17, -6..-5) [sky] → hole → Raven's Drop (17, -4..0) [slide pocket] → Kennel Gate
    (one way down; climbing back up needs the double jump)

Rimeworks Aqueduct (zone 'aqueduct'):
  Old Well → Frozen Cistern (20-22, 6-7) [tidal; Raven Mail, slide pocket; Ward Seed in the tank] → Pump House (23,6) [save] → Aqueduct Span (24-27,6)
  Span high end [double jump]: Rime Chain, hole up to the Rime Stair
  Old Well bottom → Frost Sluice (15-18,7) [slide crawlspace] → Ice Conduit (12-14,7) [tidal; high shelf] → Forgotten Drain (8-11,7)
  Forgotten Drain hole up ↔ Shrine of the Chain's cracked floor (old catacombs)

The Ashen Library (zone 'library', theme 'library'; 12 rooms in `src/world/rooms_library.ts`, entered by the Harpy Rookery's new west door):
  Harpy Rookery (10-11,-2) west door → Lending Hall (8-9,-2) → Card Catalogue (7,-2)
  Card Catalogue left door → The Grand Staircase (3-6, -4..-2): a flight climbing right to left, two steps wide and one high, a landing every 9 steps
  Card Catalogue grate (Down + Jump) ↔ Undercroft (2-7,-1) hole up: the shortcut back
  Card Catalogue hole up → Reader's Nook (7,-3) [save]
  Grand Staircase top landing → Upper Gallery (0-2,-4) → Scriptorium (-2..-1,-4) → Inkwell Shaft (-3, -4..-1) → Archivist's Study (-5..-4,-4) [save, Archivist's Seal]
  Inkwell Shaft bottom door → Lower Stacks (-2..1,-1) → Undercroft (2-7,-1) [vault behind one cracked column: Ward Seed]
  Upper Gallery hole up (through a grate) → Clerk's Mezzanine (0-2,-5) [Might Seed on a ledge only a double jump reaches] → Great Reading Room (3-6,-6..-5) [Life Max Up, Elixir]
  Grand Staircase top hole up ↔ Great Reading Room grate (the way back down)

The Lichyard (zone 'lichyard'; 0.18.0, all of the rooms below are in `src/world/rooms_depths.ts`):
  Ruined Courtyard grate (Down + Jump) -> Gravedigger's Descent (4, 3-4) -> The Lichyard (1-3,4) [open sky; Iron Heater, double jump]
    -> Mourners' Row (-1..0,4) -> Sexton's Lodge (-2,4) [save]
  Mourners' Row grate -> The Sunken Stair (0, 5-7): flooded bottom. East door -> Weeping Culvert. West, an underwater
    one-tile tunnel -> Serpent Gate [Pearl + Greaves]. High west gate <- Fang Gallery (the temple's shortcut, lever on the temple side)

The Drowned Deeps (zone 'deeps'):
  Forgotten Drain west door -> Silt Channel (5-7,7) [tidal; Heart Max Up shelf] -> The Sump (4, 7-9) [tidal 38 -> 16]
  Weeping Culvert (1-3,7) [pool, then a slide crawlspace] -> The Sump
  The Sump -> The Diving Bell (5,8) [save]; bottom -> The Drowned Nave (1-3,9) [tidal; Ward Seed shelf] -> The Black Cistern (-1..0, 8-9) [boss Leviathan: Undertow Pearl]

The Serpent Temple (zone 'temple'):
  Serpent Gate (-2..-1,7) -> The Coil Stair (-3, 5-7) -> Hall of Scales (-6..-4,7) [ramps; Ossuary Pavise, Might Seed]
  Coil Stair -> Offering Room (-2,6) [save] / The Bride's Court (-5..-4, 5-6) [boss Ysolde: Rootstone] / Fang Gallery (-2..-1,5) [lever temple_gate]

The Warden's Gaol (zone 'gaol'):
  Warden's Stair bottom-left door -> Gaol Gate (13-14,3) -> The Long Cells (10-12,3) -> The Oubliette (9, 3-4) [Throwing Knife; lever gaol_gate -> Grand Stairwell]
  Long Cells grate -> Torturer's Gallery (10-11,4) [Life Max Up, double jump] -> Oubliette bottom

Rimecrown Heights (zone 'heights'):
  Windswept Spire east door -> Frostbitten Parapet (18-20,-5) [open sky] -> Rimecrown Climb (21, -6..-3)
  Climb east doors, top to bottom: Howling Gallery (22-24,-6) [slide pocket: Might Seed] / Watchfire Nook (22,-5) [save] / The Broken Span (22-24,-4) [glide: Life Max Up]
  Howling Gallery -> Rimecrown Summit (25-26, -6..-5) [boss Old Rimehide: Duskwing Shroud] -> Avalanche Chute (27, -5..1) -> Huntsman's Lodge roof

The Cinderworks (zone 'forge'):
  Old Well east door -> Slag Gate (20-21,5) -> The Bellows (22, 3-5) -> Crucible Walk (23-25,5) [22-tile slag lake: glide]
    -> Smelter's Rest (26,5) [save] -> hole up -> The Chimney (26, 3-4) -> The Great Forge (24-25, 3-4) [boss Colossus]
    -> through its chest -> Inside the Colossus (21, 3-4) [the Furnace Heart: Ashglass Ward, Ashen Aegis; sets deep_door] -> warp back to the Forge
  Great Forge high west door -> Quench Shaft (23, 3-4) -> gate (opens with boss_colossus) -> The Bellows

The Mirror Vault (zone 'vault'):
  Undervault Black Door (flag deep_door) -> Threshold of Glass (17-18,5) -> grate -> Hall of Facets (16-18,6) -> The Inverted Gallery (14-15,6) [mirror room; lever vault_gate]
    -> The Still Pool (13,6) [save] -> gate -> The Mirror Heart (11-12,6) [boss: Mirror Shard]

The Archivist's Wing (zone 'archive', theme 'library'):
  Archivist's Study west door -> The Restricted Stacks (-8..-6,-4) [slide under the fallen press] -> The Chained Shelves (-9, -4..-3) -> The Forbidden Section (-8..-7, -3..-2) [boss Head Archivist: Reading Lens]

Old castle secret: Rampart Walk (3-4, 0-1) [sky], above the Ruined Courtyard. Double jump to the courtyard's high ledge, then jump up onto the walkway.
```

101 code rooms plus the editor-made `flooded_cave`, 316 map cells (14 of them sky cells), counting the 12-room Library (48 cells) and the 43 rooms of 0.18.0. The Chain Grapple gates the Wyrm. After it, either boss can be fought first: the Kennels need nothing, the Belfry needs the grapple. Each boss drops one movement relic, and the Aqueduct, the Rookery, the Rampart and several pockets need one or both.

Gates and rewards to come back for:

| Where | Needs | Reward |
|---|---|---|
| Servants' Gallery high shelf | double jump | Life Max Up |
| Harpy Rookery high nest | double jump | Bell Charm |
| Windswept Spire gable | double jump | Life Max Up |
| Raven's Drop wall pocket | slide | Heart Max Up |
| Hound Pit → Huntsman's Lodge | slide | Hound Fang, the way down to the Aqueduct |
| Frozen Cistern wall pocket | slide | Raven Mail |
| Frost Sluice crawlspace | slide | the loop to the old catacombs |
| Aqueduct Span high end | double jump | Rime Chain |
| Old Well top / Raven's Drop climb | double jump | shortcuts back up |
| Rampart Walk | double jump | Heart Max Up |
| Armory wall / Shrine floor | whip the cracked stones | hidden ways in |
| Lichyard crypt roof | double jump | Iron Heater |
| Sunken Stair west tunnel | Pearl + slide | the Serpent Temple |
| Weeping Culvert crawlspace | slide | the Lichyard's way into the Deeps |
| Silt Channel shelf / Drowned Nave shelf | high tide or double jump | Heart Max Up, Ward Seed |
| Torturer's Gallery shelf | double jump | Life Max Up |
| Howling Gallery pocket | slide | Might Seed |
| The Broken Span | glide | Life Max Up |
| Crucible Walk | glide | the Great Forge, and through it the Black Door |
| Restricted Stacks | slide | the Head Archivist |
| Sky cells (Pilgrim's Road, Cliffs, Drawbridge) | double jump | Might Seed, Ward Seed, Heart Max Up |
| Ice Conduit shelf / Cistern tank | high tide (swim + leap) or double jump | Might Seed + potion, Ward Seed |

## The rebuilt Vael Keep (0.33.0)

`src/world/vael/`: one file per group of areas, `kit.ts` for shared pieces, and `index.ts` with `LINKS` (every doorway and the gate on it) and the order of play. Rooms are declared as in the abbey: a rectangle on the map grid plus a `build()`; the links cut both sides of each doorway and `auto()` adds landings and climbs.

- **Shape**: the Throat is the spine. Each relic takes you one floor further up or down it, and every wing ends in a way back to it.
- **Order**: Chain Grapple (Reaper), then Greaves (Lady Marrow) and Mantle (Castellan) in any order, Pearl (Mawtoad), Coil (Abbess), Shroud (Miller), Ward (Saint). Seals: Stalker, Baron, Star-Reader. Then the Wyrm.
- **New tiles and props**: `F` ashfire (solid unless the Ward is up), `Q` way mirror. `gateFlag: 'a+b+c'` opens when all are set. `RoomDef.arena` gives the open columns of a boss room with thick walls, `bossPower` multiplies its boss's health.
- **Mini-bosses** (`k.mini`) stay dead (`mini_<room>_<letter>` flags).
- `buildWorld(..., grates = true)` puts a grate over every plain floor hole and roofs outdoor rooms where another room sits on top.
- After any change run `npm run check:rooms` and `npm run check:vael`.

## NEW GAME +: the Drowned Abbey (0.28.0)

A separate map (`src/world/rooms_abbey.ts`, 120 rooms, its own grid: the cells don't clash with the original map because the two are never loaded together). Built with `abbey_kit.ts`:

- `SPECS`: each room's id, name, zone, theme and `at: [gx, gy, w, h]`, plus a `build(k)` for its interior. `open: true` leaves the ceiling off.
- `LINKS`: `[a, b, { at, gate, in }]`. A link finds the wall or floor the two rooms share and cuts a doorway on both sides (`at` picks the row or column, default: the lowest shared row, the middle column). `gate` shapes the doorway in room `in`: `dj` (the climb stops 7 rows short), `ring` (the Gallery of Wisps pattern: stand 8 rows under the landing, ring 7 tiles out), `coil` (a ring 6 rows under a ceiling hole, a grate above; see status.md for the test), `slide` (a 4-deep crawlspace), `break`, `lever:<flag>`, `drop` (one way), `manual`.
- `auto()` gives every doorway up a wall a 5-wide landing and a zig-zag climb of ledges from the floor, and every ceiling hole the Ossuary Shaft ledges. Helpers: `k.foes('z12 b20@4 k30:knight_glass')`, `k.pocket(x, w, h, side)` (a slide pocket), `k.pit`, `k.pool` (one pool per room: water is one box), `k.climb`.

```
Gullmouth Strand (start, x 0-15)  -> the Drowned Causeway (x 16-32) -> Saint Calder's Cloister (hub, x 32-46, y -3..1)
  Strand: Ferry Landing (start) / Old Light [dj] / Quay / Net Lofts / Gull Lane / Gull Roofs / Watch Tower / Cliff Stair / Seawall Chapel [save] / Smugglers' Cove [Pearl wall -> Sea Caves]
  Causeway: Gate / Low Causeway / Tollhouse [save] / The Wreck / Breaker Steps / Lamp Pier [dj] / Tide Shoals [tide] / Undertow Arch [lever from the caves] / Sea Gate
Cloister hub -> the Undercroft (below, open): Chamber of the Drowned Prior = CHAIN GRAPPLE (save: Reliquary Door)
  West Walk [ring] -> the Scriptorium (x 20-35, y -9..-2; save: Lectern Nook)
  Refectory [ring] -> the Tithe Gardens (x 46-59, y -7..1): The Briar Heart = FROSTRUNNER GREAVES (save: Gardener's Shed)
  Dorter [slide] / Scribes' Bridge [slide] -> the Bell Tower (x 36-51, y -15..-3): The Belfry Crown = RAVEN MANTLE (save: Bellringer's Cell)
  Bone Nave west door [dj] -> the Sea Caves (x 10-31, y 1..8): The Sunken Choir = UNDERTOW PEARL (save: Lantern Grotto)
  Novices' Tombs -> Flooded Gate [Pearl walls] -> the Penitents' Gaol (x 33-48, y 3..8): The Penitent Engine = SINEW COIL (save: Confessional)
  Weeping Shaft [coil] -> the Saltworks (x 48-61, y 1..6): The Salt Kiln = DUSKWING SHROUD (save: Salter's Rest)
  Abbey Roofs [34-tile spike gap: glide] -> the Glass Choir (x 52-60, y -16..-4): The Reliquary = ASHGLASS WARD (save: Vestry)
Shortcuts: Cave Mouth lever -> Undertow Arch; Pillory Yard lever -> Bone Nave; Salter's Rest lever -> Topiary Maze; Slag Pit lever -> Weeping Shaft;
  Gutter Walk drops into the gardens; Shattered Window drops into the Briar Heart; Ink Cistern -> Low Causeway [dj back up].
```

The Ward gates nothing yet; the Vestry's lore stone says the way on (the Lamp chamber) is sealed.

## The Ashen Library

- Theme `library`: tan-gold sandstone walls, a green carpet runner on the floors, oak shelf boards for the one-way ledges, and a backdrop of towering bookshelves between sandstone piers, chandeliers and green desk lamps.
- Furniture: bookcases (`K`, painted by `paintBookcase`) and tables (`D`, `paintTable`) are walk-through. Only the top row is solid, from above, like a one-way ledge (Down + Jump drops through it too). They're painted on a separate layer (renderOrder 4) behind the hero and enemies. Tables are one tile high and carry random clutter (books, an open folio, an inkwell). Put candles on a table by placing them on the row above it.
- Chairs: `n` is a prop, `a` a Restless Chair. Both face a table within 3 tiles on their row (`chairFacing`), and both draw at renderOrder 5 until the enemy wakes. `tables()` in rooms_library.ts places a table with a chair at each end.
- Bookcases are the shelves the Rustling Tomes sleep in. Put each `t` entity on a tile inside a `K` block. Cases standing on the floor, on the Grand Staircase's landings, and hanging from the ceiling all work.
- Climbing through a ceiling hole needs a stepping ledge when the floor is more than 4 rows under the lower ledge (Card Catalogue: the cabinet; Upper Gallery, Grand Staircase and Undercroft: a row-8 ledge). Floors over a hole (Catalogue, Mezzanine, Reading Room) have a one-way grate (`=`), so the hole is not in your way. Down + Jump drops through it, and you jump up through it from below.
- The Grand Staircase is a ramp of `\` tiles (drawn as small steps, 8 px deep and 4 high) built from per-column surface rows (see the room's code): 28 steps of 2 columns each, with landings of 10 columns after steps 9 and 18, and a 7-wide top landing. If you change the numbers, the door rows (R door rows 36-39 over the floor, L door rows 8-11 over the top landing, hole at x 10-13) must still match.

## Prelude: tutorial signs and the avalanche

- Signposts (`T` + a `HINTS` key) show a hint built from the player's current bindings while she is within about 2 tiles. Keep signs at least 4 tiles apart so their hints don't fight.
- Lore stones (`T` + a `LORE` key) show "UP: READ" and open a dialog.
- `RoomDef.chase`: `'run'` rooms have an avalanche while `CHASE_FLAG` (`pass_buried`) is unset. If it catches her she loses 10 HP (never the last one) and the room restarts from where she entered. `'end'` rooms (the Hollow) have one that crashes into the left door, sets the room's `sealFlag`, and turns its `N` tiles solid.
- The avalanche runs at 1.4 px/frame (walking is 1.65) but is leashed to 175 px behind her, so it always hovers at the left of the screen.
- New games start on the Ridge (`START_ROOM` in game.ts). The title screen still shows the Drawbridge, which must stay first in `buildBaseRooms()`.

## Switches, flags, gates and water

- A lever (`L`) sets a persistent flag in `Hunter.flags` when whipped (`Game.setFlag`). Flags are saved with the game.
- `RoomDef.gateFlag`: the room's `G` tiles open once that flag is set. `RoomDef.drainFlag`: the room's water drains once it is set.
- Flooded Crypt: the lower-right door is a sunken gate. The lever in the bottom-left corner (underwater) sets `crypt_drained`. The water drains over about 4 seconds, then the gate opens. The Gallery of Wisps' left door is the other side of the same gate and shares the flag.
- When a room loads, flags that are already set are applied before painting (`Room.drain()`, `Room.openGates()`).
- The Gallery of Wisps can still be reached first by dropping through the Corridor of Bones grate. The locked gate then blocks the way into the crypt from that side.

## The 0.18.0 zones: rules of thumb

- **Order.** The Lichyard, the Gaol and the Deeps open early (the Deeps through the Forgotten Drain). The Pearl opens the Temple. The Heights need the Belfry behind you (the Spire), and their boss gives the glide, which opens the Cinderworks' boss, whose death opens the Mirror Vault. The Archivist's Wing needs only the slide.
- **Glide gates** are `pit(b, x, 22)`: 22 floor tiles replaced by spikes. Scripted runs: a running double jump comes down about 10 tiles short, a glide clears it even without the double jump.
- **The Pearl gate**: a block over the pool floor leaves one open row (the Sunken Stair's row 39) and covers the doorway column too, and the next room continues it (`fill(43, 8, 5, 3)` in the Serpent Gate). Without the Pearl, Down + Dash in water is a backdash.
- **Pools with a bank** (Weeping Culvert, Serpent Gate): the bank's top is level with the water, so you get out with the surface leap (hold Jump with your head at the surface).
- **The Black Cistern** is a tidal room only so that it has water; the Leviathan sets `Game.tideHold` and moves the surface itself (`setWater`). Its ledges come in three bands: rows 21/17 (out of the pool), 13/11 (clear of the full pool, the first wheels beside them), 9/6/5 (clear of the final flood at row 8).
- **Rimecrown Summit's** floor row 26 is the ice (slabs at x 4-43); `boss_yeti.ts` removes and restores those tiles.
- **The Great Forge** keeps x 60-360 of its floor clear for the bellows (x 88, 232) and the anvil (x 330). **Inside the Colossus** (`fg_heart`, map cell 21,3-4) has no doors: in through the breach, out through its `warp`.
- **The Mirror Heart's hall** has no ledges (the copy only walks the floor).
- **The Forbidden Section's bookcases** stand at tile columns 10, 19, 28 and 37 (4 wide, tops at row 20). `Archivist.pageSpot()` hangs his pages over them (x 192, 336, 480, 624).
- **Mirror rooms**: `RoomDef.mirror` swaps LEFT and RIGHT while you're inside. Keep their jumps short.
- **Ramps** in new rooms use `ramp(b, x, base, n, dir)` in rooms_depths.ts. A flight that rises to the left starts at its low (right) end.
- Run `npm run check:rooms` after changing any room: it reports doorways that are open on one side only.

## Fragile spots

These were tuned by playtesting and scripted runs. Re-check them after changing physics or layouts:

- Ossuary Shaft and Lair platforms: every tier must be reachable by jumping.
- The Chasm: must be crossable with grapple rings.
- Gallery of Wisps grate climb: was built on the old grapple Up-boost (jump release), which 0.17.0 removed. It can be climbed with the Sinew Coil (catch the ring, hold Down to full stretch, let go: straight up through the hole onto the Corridor of Bones grate), but not with the plain chain. The user is redesigning rooms around the new chain.
- Shattered Slope: the thin-ledge climb (rows 9 and 6) up the cliff, and the bridge at row 4 that dead-ends so you must drop through it. A scripted run cleared it.
- Frostbite Hollow: a standing whip only reaches the bottom cracked block. An up-whip right next to the wall clears the whole column, which is what the sign teaches.
- Double-jump gates (Courtyard ledge, Old Well top, Span high end, Rookery nest, Spire gable, Servants' shelf, Raven's Drop): must stay taller than one jump (~79 px) and within a double jump (~140 px), with nothing in between.
- Slide gates (Hound Pit/Lodge tunnel, Frost Sluice, the Raven's Drop and Cistern pockets): exactly one tile high, and the pocket mouths sit at floor level. The Pit/Lodge tunnel covers the doorway column too, so you can't stand up between the rooms.
- The Ringing Climb (0.17.0): each climb is two rings. Jump from beside the hole and catch the low ring (column 10), swing and let go to fly up and catch the high ring on the far side, then swing and let go onto the landing. High rings at (18, 37), (5, 25), (4, 10). All three climbs were scripted with the leather whip; the release window is wide (θ 0.2–0.8).
- Rampart Walk: keep its merlons clear of x 8-15, above the Courtyard ledge you jump up from.
- Sky-cell ledge chains: the first step of the Pilgrim's Road and Cliffs chains is a double jump that only just lands (peak 13.9 rows for a row-14 ledge). Don't raise them. The Drawbridge facade pocket needs its 4-row mouth (rows 9-12) to be enterable from the ledge.
- Library: the Clerk's Mezzanine ledge (row 4, 6 rows over the case top at row 10) is a double-jump gate: keep every other platform in that room at least 4 tiles away from it. The Undercroft vault is shut by one `B` column and must stay at the dead end past the hole (a vault block spanning floor to row 5 in the middle of the corridor walled the room in during the first draft). The Grand Staircase's hanging bookcases (rows 1-6) must stay clear of the jump from the row-8 stepping ledge to the row-4 ledge.
- Tidal rooms: the Conduit shelf must stay more than 79 px above any standing spot within reach (the ice block top is 80 px below it, but 14 tiles away), and the Cistern tank floor 8 rows over the bottom.
