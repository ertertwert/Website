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
| `js/art.js` | The pictures: ground, walls, props, the layered hero, stat icons |
| `js/beasts.js` | A picture of its own for every enemy (`ENEMY_ART`), and `enemySprite` which draws them |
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
| `js/gossip.js` | More talk on top of town.js: news people tell you as quests and the story move on, wary people you must win over, troubles with several ways through, three more townsfolk |
| `js/far.js` | Beyond the Reach: Wayrest, the Skyfall Crater, three deep places and the Still Green |
| `js/story.js` | The main quest, THE LAMP THAT CALLS: the opening dream, the Last Door and the two endings |
| `js/ending.js` | How the main quest ends: the last fight, then the ending pages written from what you did (`endingSlides`) |
| `js/plus.js` | New game plus: the same hero walks the road again against much stronger enemies, with a higher level cap |
| `js/shore.js` | The second act's own map, THE GREY SHORE: its terrain, places, road encounters and travel rules. Maps are listed in `REGIONS` in `js/worldmap.js`, and `M` only ever shows the one you are on |
| `js/shoreplaces.js` | What stands on the Grey Shore: ten enemies and their pictures, new gear, two towns and nine dungeon floors |
| `js/growth.js` | Stats after creation: the seven teachers who raise a stat for coin (`STAT_TEACHERS`) and Blight marks (`MARKS`) |
| `js/roadside.js` | World map happenings that are not fights: road events (`ROAD_EVENTS`), the pedlar, forgotten places, treasure maps |
| `js/sounding.js` | THE SOUNDING: the optional ten floor maze dungeon on the Grey Shore. Floors are 24 x 24 and built by `buildFloor` from a fixed seed |
| `js/hunts.js` | Bounty boards and their named targets (`BOUNTIES`), and the two terrors that only roam in new game plus (`TERRORS`) |
| `js/relics.js` | One-off finds: a named item hidden in each optional place (`RELIC_SPOTS`), skill books, and seven stat-testing shrines (`SHRINES`) |
| `js/arena.js` | THE PIT in Cinderford: six staged bouts for coin (`PIT_BOUTS`), the champion title, and daily exhibition fights |
| `js/weather.js` | Weather on the world map (`WEATHER`): ash storms, sea fog, squalls and clear air change travel time, sight and encounters |
| `js/fidget.js` | Bored people: what the hero, companions and townsfolk do when left standing (`FIDGETS`): toss a weapon, eat an apple, tap a foot, whistle, doze |
| `js/critters.js` | Town animals, for show only: a dog that wanders, sits, sleeps and greets you, and birds that perch on the witchlamps |
| `js/deaths.js` | Death animations and the bodies left behind: blood for the living, oil for machines, ash for the insubstantial |
| `js/shorefolk.js` | The second act's story, THE SISTER LAMP: eight people, six quests, the Wreckers' Cove, and the choice and ending pages |
| `js/home.js` | Your own homes (the house in Lastlight, the room in the Undercroft): the free bed, and the strongbox both of them share |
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
- An enemy on a map: a lower-case letter or digit in `ENEMY_CODES` in `js/data.js` (capitals are for townspeople). Its picture: an entry in `ENEMY_ART` in `js/beasts.js` (rows of letters, a colour for each letter, two leg boxes for the walk), named by `art:'...'` on the enemy.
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
- News: a `{ when, text }` entry in that person's list in `NEWS` in `js/gossip.js`, latest news first. It replaces their greeting while `when()` is true.
- Someone who will not talk to strangers: an entry in `WARY` in `js/gossip.js` (how hard they are to persuade, a bribe, and things a certain hero can do instead).
- A problem with several ways through, only one of which can be taken: `trouble(person, flag, ask, text, ways)` in `js/gossip.js`.
- A page of the ending, or a sentence on one: `endingSlides()` in `js/ending.js`. Each sentence has its own condition (a quest done, a flag set).
- How much harder new game plus is: `PLUS` in `js/rules.js` (what every enemy gains each time round, and how far the level cap rises).
- The main quest: `js/story.js`. Someone who can be asked about the lamp gets `lampOption(reply, effect)` in their options in `js/town.js`; `markPlaces(...)` puts places on the map.
- A big beast: `big:true` on the enemy in `js/data.js`. `trophy:'talon'` gives a stack when it dies.
- How dangerous the far wilds are: `FAR_EAST`, `FAR_SOUTH` and `pickFoes` in `js/worldmap.js`.
- A spell: one entry in `SPELLS` in `js/data.js`, with the `level` and `skill` it needs. `learnSpells` in `js/rules.js` hands it out the moment both are met; `heroCast` in `js/combat.js` is what each `kind` does.
- A lock or a trap: `lock:N` and `trap:N` on a loot entry. The dice are `lockChance`, `pickLock` and `springTrap` in `js/play.js`.
- Tuning and salvage (Tinkering): `tuneWeapon` and `salvageItem` near the top of `js/inventory.js`.
- Ambushing an unaware enemy (Sneak): `heroAmbush`, `AMBUSH_HIT` and `ambushCrit` in `js/combat.js`.
- A rule change: `js/rules.js`. Values marked `(guess)` are not in the rules doc yet.
