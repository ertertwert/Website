# Witchlight (working title)

Open `index.html` in a browser. No build step and no libraries.

An isometric, turn-based game built on Core Rules v0.1 with the later decisions applied
(tag bonus 15, Luck also gives lucky dodges). Three towns, a world map, quests, crafting,
companions, saved games and two three-floor dungeons.

## Files, in the order they load

| File | What lives there |
| --- | --- |
| `js/palette.js` | The day and night palettes, and the options (light, spell blight, permadeath, screen) |
| `js/data.js` | Content tables: stats, skills, weapons, armour, spells, origins, enemies, perks |
| `js/rules.js` | The rules as formulas: derived stats, chance to hit, damage, character creation |
| `js/draw.js` | Pixel toolbox: font, sprites from text rows, isometric blocks, baking, interface pieces |
| `js/art.js` | The pictures: ground, walls, props, the layered hero, the hound, stat icons |
| `js/engine.js` | Pointer, timed animations and buttons |
| `js/map.js` | The areas (`AREAS`: one pair of text grids each), distance, line of sight, cover and pathfinding |
| `js/places.js` | More areas: the reaver camp, cave, vault, crypt, Cinderford and the hermit's hollow |
| `js/depths.js` | The far ends: Saltmouth, the hold, glassfield and tar works, and the two deep places with floors joined by stairs |
| `js/combat.js` | World state, turn order, the hero's actions and the enemy's choices |
| `js/panels.js` | Character sheet, level-up, perk and options pop-ups |
| `js/inventory.js` | Items, carry weight, wearing and dropping gear, plus the pack and loot panels |
| `js/title.js`, `js/creation.js`, `js/play.js` | The title, character creation and area screens |
| `js/worldmap.js` | The world map: terrain, places, travel, random encounters, camping, and its screen |
| `js/quests.js` | Quests: what each one asks and pays, the rules for starting and finishing them, the journal panel |
| `js/crafting.js` | Recipes, the rules for making things, the crafting panel |
| `js/party.js` | Companions: who they are, joining and leaving, following you, and their turn in a fight |
| `js/town.js` | Towns: prices, the healer and inn, the people and what they say, the talk and shop panels |
| `js/far.js` | Beyond the Reach: Wayrest, the Skyfall Crater, three deep places and the Still Green |
| `js/story.js` | The main quest, THE LAMP THAT CALLS: the opening dream, the Last Door and the two endings |
| `js/home.js` | Your own house in Lastlight: the strongbox that stores things, and the free bed |
| `js/save.js` | Saved games: turning the game into text and back, the six slots, quick save, the save panel |
| `js/sound.js` | Sound effects, all made in code: two raw ingredients (tone, hiss) and a recipe per sound |
| `js/music.js` | Background music from your own .mp3 files in `music/`: which file names it looks for, and the fallbacks |
| `js/main.js` | Screen size and fullscreen, input, hotkeys and the frame loop |

## Where to add things

- A weapon, armour, spell, origin or enemy: one entry in `js/data.js`.
- A helmet or armour picture: one entry in `HERO_HEAD` or `HERO_ARMOUR` in `js/art.js`.
  The hero is stamped as body, then armour, then headgear, then weapon.
- A helmet with stats: one entry in `HEADS` in `js/data.js`. A countable item: one entry in `STACKS`.
- Loot in a container: the `loot` table of the area in `js/map.js`.
- A map change: edit the area's two text grids in `js/map.js`.
- A master perk: an entry in `PERKS` with `level:15`. It is hidden until the hero reaches that level.
- A perk: one entry in `PERKS` in `js/data.js`. Simple bonuses go in its `mods`; special effects are checked with `hasPerk`.
- A place on the world map: one entry in `LOCATIONS` in `js/worldmap.js`, its letter in `WORLD_ROWS`, and an area in `AREAS` in `js/map.js`.
- A townsperson: one entry in `PEOPLE` in `js/town.js`, and a letter for them in the town's `people` table in `js/map.js`.
- A price: `VALUES` in `js/town.js`. A trader's shelves: their `stock` in `PEOPLE`.
- A quest: one entry in `QUESTS` in `js/quests.js`, then `questOptions(...)` and `acceptOption(...)` in the giver's talk lines in `js/town.js`.
- A recipe: one entry in `RECIPES` in `js/crafting.js`. A material or usable item: one entry in `STACKS` in `js/data.js`.
- A companion: one entry in `COMPANIONS` in `js/party.js`, a townsperson with the same id in `PEOPLE` who calls `recruit`, and a letter on the town map.
- A deep place: one area per floor in `js/depths.js`, each with `floor` (its name) and `stairs` (which area `>` and `<` lead to). Only the top floor needs `H` and `X`.
- An enemy on a map: a lower-case letter or digit in `ENEMY_CODES` in `js/data.js` (capitals are for townspeople). A recoloured hound: a `tint` from `HOUND_TINTS` in `js/art.js`.
- Something new that must survive saving: anything stored on `Game` or the hero is saved automatically. A new data table whose entries items point at must be added to `DEF_TABLES` in `js/save.js`.
- A sound effect: a recipe in `SOUNDS` in `js/sound.js`, then `playSound('name')` where it should happen.
- Music for a place: drop `name.mp3` in `music/`. The names are listed at the top of `js/music.js`; a new place needs a line in `MUSIC_PLACES` there.
- Dear late-game gear: the entry in `js/data.js`, its price in `VALUES`, and the trader's `late` list in `PEOPLE` (`js/town.js`). `late` reaches old saves too.
- A teacher: `teaches:[skill ids]` on the person in `PEOPLE`. Lesson price and the cap are `TRAIN_COIN` and `TRAIN_CAP` in `js/town.js`.
- Something only a clever, strong or charming hero can say: `checkOption(flag, need, label, reply, reward)` in that person's options in `js/town.js`. `need` is `{ stat:'INT', value:7 }` or `{ skill:'speech', value:50 }`.
- A quest only offered to a skilled hero: add `gate:{ skill:'medicine', value:45 }` to its `questOptions(...)`.
- Talking or sneaking out of an ambush: `talkChance`, `slipChance` and `REAVER_TOLL` in `js/worldmap.js`.
- A console that Machine Lore can use: a `d` on the map and `d:{ name, machine:N, items:() => [] }` in the area's `loot`. Which enemies obey it: `machine:true` in `ENEMIES`.
- Hard mode numbers: `HARD` at the top of `js/rules.js`. Hard mode and permadeath are picked on the first creation step and kept in `Game.hard` and `Game.permadeath`.
- Which places fill up again, after how long, and what replaces what: `RESTOCK_AREAS`, `RESTOCK_DAYS` and `TOUGHER` in `js/worldmap.js`.
- The CRT filter (C): the style rules marked CRT at the top of `index.html`. Scanline darkness, glow and corner shading are the numbers there; `setCrt` in `js/main.js` switches it.
- How far the wheel zooms out: `ZOOM_OUT` in `js/engine.js` (used in places and on the world map).
- The main quest: `js/story.js`. Someone who can be asked about the lamp gets `lampOption(reply, effect)` in their options in `js/town.js`; `markPlaces(...)` puts places on the map.
- A big beast: `big:true` on the enemy in `js/data.js` draws it with `ashmawSprite` (`js/art.js`). `trophy:'talon'` gives a stack when it dies.
- How dangerous the far wilds are: `FAR_EAST`, `FAR_SOUTH` and `pickFoes` in `js/worldmap.js`.
- A spell: one entry in `SPELLS` in `js/data.js`, with the `level` and `skill` it needs. `learnSpells` in `js/rules.js` hands it out at a level up; `heroCast` in `js/combat.js` is what each `kind` does.
- A lock or a trap: `lock:N` and `trap:N` on a loot entry. The dice are `lockChance`, `pickLock` and `springTrap` in `js/play.js`.
- Tuning and salvage (Tinkering): `tuneWeapon` and `salvageItem` near the top of `js/inventory.js`.
- Ambushing an unaware enemy (Sneak): `heroAmbush`, `AMBUSH_HIT` and `ambushCrit` in `js/combat.js`.
- A rule change: `js/rules.js`. Values marked `(guess)` are not in the rules doc yet.
