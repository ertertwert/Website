/* worldmap.js
   The overland map between places. The hero is a marker on a grid of 12 x 12
   cells. Each step takes game time by terrain, may add Blight, and may turn up
   a random encounter. Places on the map open the isometric areas in map.js
   and places.js. The map is bigger than the screen, so the view follows you.
   Top half: the map and travel rules. Bottom half: the screen.

   There is more than one map. Each is a REGION (see REGIONS below): the Burned Reach is here,
   the Grey Shore is in shore.js. Only one is in use at a time: useRegion() points WORLD_ROWS,
   LOCATIONS and the rest at it, so everything else in this file just works on the map you are on. */

const CELL = 12;
const VIEW_W = 32, VIEW_H = 14;          // cells of the world visible at once
/* . wastes   = old road   t dead woods   ~ blighted ground   ^ hills   w tar mere   s salt flats
   Places are not drawn in this grid: they are listed in LOCATIONS below. */
const REACH_ROWS = [
"^^^^..........tt......~~~~..................^................................~~^^^^^^^^^^tttbbbbbbbbbtttbbbbbb~~",
"^^^.....tt.....t.....~~~~~~..^^..........^^^^^^^...............^..............b^^^^^^^^^btttbbbbbbbbbbttbbbbbb~~",
"^^....R========......~~~B~~..^^^............^.....~..........^^^^^............bb^^^^^^bbbtttbbbbbbbbbbbbbbbbbb~~",
"^.....=..tt...=.......~~~~....^^......t.........~~~~~......^t^^^^^^^..........bbbbbbbbbbbtttbbb^bbbbbbbbbbbbbb~~",
"......=.......=.....t..~~......^.....tttt.......~~~~~......ttt^^^^............bbbbbbbbbbbbtbbbb^^bbbbbbb^^^bb~~~",
"..tt..=.......====......t.....^.....tttttt....~~~~~~~~~..tttttt^..............bbbbbbbbbbbbbbbbb^^bbbbbbb^^^ttt~~",
"..ttt.=..^^......=............^.....tttt........~~~~~~.....tttt...............bbbbbbbbbbbbbbbbb^bbbbbbbbb^^ttt~~",
"......=.^^^^.....=....ww......^.......t.........~~~~................^^^.......bbbbbbbbbbbbbbbbbbbbbbbbbbb^bbtt~~",
"......=..^^......=...wwww...tt....................~.................^^^.......bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb~~~",
"...====..........=====www....t........=.................========....^^^^......bbbbbbbbbbbb^bbbbbbbbbbbbbbbbbbb~~",
"...=....tt...........=................=.................=............^^.......bbbbbbbbbbb^^^bbbbbbbbbbbbbbbbbb~~",
"...=...ttt......^^...=====T==================.....t.....=............^........bbbbbbbbbbbb^bbbbtttbbbbbbbbbbbbb~",
"...=....t......^^^^.......=.................=..tttttt...=^^^.........^........bbbbbbbbbbbbbbbbttttt~bbbbbbbbbbbb",
"...=............^^........=........^........=.....t.....=.^.......ttt...===============bbbbbbbbttt~~~bbbbbbbbbbb",
"...=......................=.......^^^.......=...........=.......^ttttt........bbbbbbbbbbbbbbbbbb~~~~~bbbbbbbbbbb",
"...=......................=.......^^^.......=...........=.....^^^^ttt...^.....bbbbbb^^bbbbbbbbbb~~~~bbbbbbbbbbbb",
".....t.....^^^^^^^^.......=.......^^^.......==================..^.............bbbbbb^^bbbbbbbbbbbbbbbbbbbbbbbbbb",
"...ttttt..^^^^^^^^.^...t..=........^^.......................^=................bbbbbbb^bbbbbbbbbbbbbbbbbbbbtttttb",
"..tttttt...^^^^.^...tttttt=........^.....w..........^........=............bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbtttttb",
"..ttttttt...........tttttt=t............www........^^^...........^^^^.....^^^^^^^^^bbbbbbbbbbbbbbbbbbbbb^^^ttttb",
"..ttttttt....~......tttttt========.....wwwwww.....^^^^..........^^^^^^....^^^^^^^^^^~~bbbbbbbbbbbbbbbbbb^^^^tttb",
"...ttttt....~~~........t......=........wwwww.......^^^...........^^^^.....^^^^^^^^^~t~~bbbbbbbbbbbbbbbbb^^^bbbbb",
"..............................=..........w..........^.....................^^^^bbbbttttttttttbbbbbbbbbbbbb^^bbbbb",
"..............................=...........................................bbbbbbbttttttttttttbbbbbbbbbbbbbbbbbbb",
"..............................=...............................................bbbtttttttttttttbbbbbbbbbbbbbbb^^^",
"sss..ss..stss.s.ss..ss.s.s..s.=sss...s^ss.swwwws..ss.sss...s~s..ss....ssssssssssstttttttttttttbbbbbbbbbbbbbb^^^^",
"..ss.s.ttttt.t.ss..sss^s.sss..=.ss.s^^^^^.s....s.....ssss~~~~~s~s.s.....sssssssssttttttttttttbbbbbbbbbbbbbbbb^^^",
"sssssstttttttttssss^^^^^^sssss=ssssssssssssssssssssssssss~~~~~~~~ssssssssssssssssstttttttttttbbbb~~bbbbbbbbbbb^^",
"ssssssstttt~tttsssssssssssssss=ssssssssssssssssswssssss~s~~~~~~~~sssssssssssssssssstttttttttbbb~~~~~bbbb^^^bbbb~",
"ssssssstt~~~~~tsssssssssssssss=sssssssssssssssswwwsssssss~~~~~~~~ssssssstttsssssss^^^^b^^^tbbbbb~^b^^^^^^^^bbbb~",
"ssssssstt~~~~~~ssssswsssssssss==============swwwwwwssssss~s~~~~~ssssssssttttsss^^^^^^^bbbbbbbbbbbbb^^^^^^^^^bbbb",
"sssssssss~~~~~ssssswwwssssssssssssssssssssssssswwwssssssssssssssssssssssttttsss^^^^^^^s^^^^^^bbbbb^^^^^^^^^bbbbb",
"sssssssssssssssssssssssssssssssssssssssssssssssswsssssssssssssssssssssssttttssssss^^^^s^^^^^~~bbbbb^^^^bbbbbbbbb",
"sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttsssstttttbb^^^^~~bbbbb^^^bbbbbbbbbb",
"^^ssssssssssss^^sss~~~~~ssssssssssssssswww~~~~~~~~~ss^^^^^^^^^^^^~ssssssssssssssssssbbbbb^^~~~wwwwwwwssssssbbbbb",
"^^ssssssss^^^^^^^^s~~~~~~sssssssssssssswww~~~~~~~~~s^^^^^^^^^^^^~~~sssssssssssssssssbbbbb^^~~~wwwwwwwsssssbbbbbb",
"^^ssssssss^^^^^^^ss~~~~~ssssssssssssssswww~~~~~~~~~s^^^^^^^^^^^^~~ssssssssssssssssssbbbbb^^^~~wwwwww^ssssbbbbbbb",
"^^ssssssssss^^^^^sss~~~~sssssssssssssss~w~~~~~~~~~~s^^^^^^^ssss^^^ssssssssssssssssssbbbbb^^^~~wwwwww^ssssbbbbbbb",
"sssssssssssss^^^^ssssssssssssssssssssss~~~~~~~~~~~^^^^^^ssssssss^^^sssssssssssssssssbbbbs^^^~swwwww^^^sssbbbbbbb",
"sssssssssssss^^^^ssswwsssssssssssssssss~~~~~~~sss^^^^ssssssssssw^^^sssssssssssssssssbbbss^^^^^^^^^^^^^ssssbbbbss",
"sssssssssssss^^^^sswwwwssssssssssssssss~~~~~~~sss^^^^ssssssswwww^^^sssssssssssssssssbbbss^^^^^^^^^^^^^bbbsssssss",
"sssssssssssss^^^^ssswwssssssssssssssss~~~~~~~ssss^^^^ssssssswwww^^^sssssssssssssssssbbssssww^^^^^^^^^^^^^^^^^^^^",
"sssssssssssss^^^^sssssssssssssssssssss~~~~~~~ssssssssssssssswwwwwwsssssssss^ssssssssbbsssssss^^^^^bb^^^^^^^^^^^^",
"sssssssss^^^^^^^^ssssssssssssssssssssss~~~~~~ssssssssssssssswwsssssssssss^^^^sssssssbbssssssss^^^sbb^^ggggggggg^",
"ssss^^^^^^^^^^sss^^^^^sssssssssssssssss~~~~~~ssssssssssssssswsssssssssssssssssssssssbbssssssssssssss^^ggggggggg^",
"ssss^^^^^^^^^ssss^^^^^sssssssssssssssss~~~~~~ssssssssssssssswssssssss^s^^^^^^^ssssssbbssssssss^^^sss^^ggggggggg^",
"sssss^^^^^^^ssssss^^^^sssssssssssssssss~~~~~~ssssssssssssssswssssssss^s^^^^^^sssssssbbbssssssss^ssss^^ggggggggg^",
"ssssssssswwwsssssss^^^~sssssssssssssssss~~~~~ssssssssssssssswssssssssss^ssssssssssssbbbsssssssssssss..ggggggggg^",
"ssss~~~~~~wssssssss^ss~sssssssssssssssss~~~~~sssssssssssssssssssssssssssssssssssssssbbbssssssssss~~~^^ggggggggg^",
"ssss~~~~~~~ssssssss^^^~sssssssssssssssss~~~~~sssssssssss~ss^^^^^^^^^^wwwssssssswwwwwwwbsssssssss~~~~^^ggggggggg^",
"wsss~~~~~~~ssssssss~^^~swwwsssssssssssss~~~~~sssssssssss~~s^^^^^^^^^^wwwwsssssswwwwwwwwssssssssss~~~^^ggggggggg^",
"wsss~~~~~~~sssssss~~^^~ssssssssssssssssss~~ssssssssssss~~~s^^^^^^^^^swwwssssssswwwwwwwbsssssssssssss^^ggggggggg^",
"ssssss~~~~sssssss~~~^^~ssssssssssssssssssssssssssssssss~~~^^^^^^^ssssssssssssssswwssbbbssssssssssssb^^ggggggggg^",
"ssssssssssss~~~~~~~~^^~~sssssssssssssssssssssssssssssss~~~^^^^^sssssssssssssssssssssbbbsssssssssssbb^^^^^^^^^^^^"];
/* minutes: time to cross one cell. danger: % chance of an encounter per cell.
   blight: Blight gained per cell unless your Blight Resistance turns it. All (guess). */
const TERRAIN = {
  '.':{ name:'WASTES',          minutes:60, danger:10 },
  '=':{ name:'OLD ROAD',        minutes:30, danger:4 },
  't':{ name:'DEAD WOODS',      minutes:90, danger:14 },
  '~':{ name:'BLIGHTED GROUND', minutes:60, danger:16, blight:1 },
  's':{ name:'SALT FLATS',      minutes:45, danger:7 },
  'b':{ name:'CINDER BARRENS',  minutes:75, danger:18 },         // the far east: slow, empty and hungry
  'g':{ name:'THE STILL GREEN', blocked:true },                  // the valley behind the Last Door (story.js)
  '^':{ name:'BROKEN HILLS',    blocked:true },
  'w':{ name:'TAR MERE',        blocked:true },
  /* the Grey Shore (shore.js) */
  'p':{ name:'SALT GRASS',      minutes:50, danger:9 },
  'd':{ name:'GREY DUNES',      minutes:60, danger:10 },
  'm':{ name:'FOG MARSH',       minutes:100, danger:18 },
  'c':{ name:'DROWNED STREETS', minutes:70, danger:16 },
  'o':{ name:'THE SEA',         blocked:true }
};
const REACH_PLACES = [
  { id:'ruin',   x:6,  y:2,  name:'THE HOLLOW RUIN',  icon:'ruin',   area:'ruin' },
  { id:'barrow', x:24, y:2,  name:'THE GLASS BARROW', icon:'barrow', area:'barrow' },
  { id:'town',   x:26, y:11, name:'LASTLIGHT',        icon:'town',   area:'lastlight', seen:true },    // seen: on everyone's map from the start
  { id:'caravan', x:3, y:12, name:'THE BROKEN CARAVAN', icon:'wreck', area:'caravan', hidden:true },    // hidden: cannot be sighted from afar. Someone must mark it, or you must all but walk into it
  { id:'hermit',     x:9,  y:11, name:"THISTLE'S HOLLOW",  icon:'hut',    area:'hermit' },
  { id:'reavers',    x:38, y:8,  name:'THE REAVER CAMP',   icon:'camp',   area:'reavers' },
  { id:'cinderford', x:49, y:16, name:'CINDERFORD',        icon:'town',   area:'cinderford', seen:true },
  { id:'cave',       x:15, y:18, name:'THE WEEPING CAVE',  icon:'cave',   area:'cave' },
  { id:'archive',    x:34, y:20, name:'THE QUIET ARCHIVE', icon:'vault',  area:'archive' },
  { id:'crypt',      x:50, y:5,  name:'THE ASHEN CRYPT',   icon:'crypt',  area:'crypt' },
  /* event: nothing to walk around in, just something that happens (see SITE_EVENTS) */
  { id:'lamps',      x:6,  y:20, name:'THE HANGING LAMPS', icon:'lamps',  event:'lamps' },
  { id:'stone',      x:40, y:3,  name:'THE LISTENING STONE', icon:'stone', event:'stone', hidden:true },
  /* the far ends of the Reach (areas in depths.js). A deep place opens on its top floor. */
  { id:'saltmouth',  x:30, y:30, name:'SALTMOUTH',          icon:'town',   area:'saltmouth' },
  { id:'tarworks',   x:44, y:23, name:'THE TAR WORKS',      icon:'works',  area:'tarworks' },
  { id:'glassfield', x:60, y:28, name:'THE GLASSFIELD',     icon:'barrow', area:'glassfield' },
  { id:'hold',       x:63, y:9,  name:'THE REAVER HOLD',    icon:'camp',   area:'hold' },
  { id:'foundry',    x:61, y:18, name:'THE SUNKEN FOUNDRY', icon:'vault',  area:'foundry1' },
  { id:'kingbarrow', x:11, y:29, name:"THE HOLLOW KING'S BARROW", icon:'crypt', area:'kingbarrow1' },
  { id:'bell',       x:51, y:32, name:'THE DROWNED BELL',   icon:'bell',   event:'bell' },
  { id:'giant',      x:68, y:17, name:'THE RUSTED GIANT',   icon:'giant',  event:'giant' },
  /* beyond the Reach (areas in far.js). Far apart on purpose: getting there is a trek. */
  { id:'wayrest',     x:86,  y:13, name:'WAYREST',                 icon:'town',   area:'wayrest' },
  { id:'warren',      x:104, y:6,  name:'THE ASHMAW WARREN',       icon:'cave',   area:'warren1' },
  { id:'crater',      x:98,  y:20, name:'THE SKYFALL CRATER',      icon:'crater', area:'crater' },
  { id:'cairn',       x:95,  y:30, name:"THE PILGRIMS' CAIRN",     icon:'cairn',  event:'cairn' },
  { id:'observatory', x:70,  y:44, name:'THE DROWNED OBSERVATORY', icon:'dome',   area:'obs1' },
  { id:'choir',       x:20,  y:48, name:'THE GLASS CHOIR',         icon:'crypt',  area:'choir1' },
  { id:'door',        x:101, y:47, name:'THE LAST DOOR',           icon:'door',   event:'door' }
];
const CAMP_HOURS = 8, CAMP_BLIGHT = 1;        // (guess)
/* Camping is a gamble. The base chance of an ambush is CAMP_DANGER %, eased by Survival like any encounter but
   never below CAMP_DANGER_MIN. Each night in a row on the same spot adds CAMP_AGAIN: your fire has been seen.
   An ambush breaks the rest after CAMP_BROKEN_HOURS and you get nothing from it. All (guess). */
const CAMP_DANGER = 30, CAMP_DANGER_MIN = 12, CAMP_AGAIN = 15, CAMP_BROKEN_HOURS = 3;
const campDanger = ch => Math.round(Math.min(90, Math.max(CAMP_DANGER_MIN, encounterChance(ch, CAMP_DANGER)) + CAMP_AGAIN * (Game.flags.camps || 0)));

/* Everything that lasts between areas: the hero, the clock, where you are on
   the world map, and the state of each place you have visited. */
const Game = { hero:null, clock:0, pos:{ x:0, y:0 }, areas:{}, known:{}, shops:{}, quests:{}, learned:{}, party:[], flags:{}, kills:{}, encounters:0,
  slot:null };                     // which save slot this game uses (save.js); null until it is first saved
/* ---------- regions: one world map each ----------
   rows: the terrain. places: what stands on it. Optional: foes(ch) picks a random encounter,
   ground(land) picks the ground of an encounter's map, music is the file tried before world.mp3. */
const REGIONS = { reach:{ name:'THE BURNED REACH', rows:REACH_ROWS, places:REACH_PLACES } };
let WORLD_NAME, WORLD_ROWS, LOCATIONS, WORLD_W, WORLD_H;          // the map you are on, set by useRegion
function useRegion(id){
  const r = REGIONS[id] || REGIONS.reach;
  Game.region = REGIONS[id] ? id : 'reach';
  WORLD_NAME = r.name; WORLD_ROWS = r.rows; LOCATIONS = r.places; WORLD_W = r.rows[0].length; WORLD_H = r.rows.length;
  ZOOMS[0] = Math.min(SCREEN_W / (WORLD_W * CELL), VIEW_PX_H / (WORLD_H * CELL));          // M: the whole of this map in one view
}
/* Walk off one map and onto another, arriving at the place called placeId. */
function crossRegion(id, placeId){
  useRegion(id);
  const at = LOCATIONS.find(l => l.id === placeId);
  Game.pos = { x:at.x, y:at.y }; Game.known[placeId] = true;
  Object.assign(WorldMap, { busy:false, event:null, x:at.x, y:at.y, hover:null, look:{ x:0, y:0 } });
  App.screen = 'worldmap'; App.overlay = null;
}
const WorldMap = { busy:false, event:null, x:0, y:0, step:0, hover:null, look:{ x:0, y:0 }, zoom:2, zoomBack:2,
  stop:false, next:null };          // orders given while the marker is walking: stop at the next cell, or head for this cell instead      // look: how far the arrow keys have slid the view
/* How big the map is drawn. WorldMap.zoom is a place in this list: 0 is the whole map in one view,
   which only M shows (M again goes back). The mouse wheel only swaps between the other two:
   a little zoomed out, and normal. */
const VIEW_PX_H = VIEW_H * CELL;
const ZOOMS = [1, ZOOM_OUT, 1];                                // ZOOM_OUT is in engine.js. The first is worked out by useRegion: it depends on the size of the map
useRegion('reach');

function startGame(ch, choices = {}){
  Game.hard = !!choices.hard; Game.permadeath = !!choices.permadeath; Game.spellBlight = !!choices.spellBlight;          // chosen at creation, fixed for the whole game
  Game.plus = choices.plus || 0;                                               // how many times this hero has walked the road before (plus.js)
  Object.assign(Game, { hero:ch, clock:17 * 60 + 30, pos:{ x:6, y:2 }, areas:{}, known:{ ruin:true }, shops:{}, quests:{}, learned:{}, party:[], flags:{ talk2:true }, kills:{}, encounters:0, slot:null });
  Object.assign(WorldMap, { busy:false, event:null, x:6, y:2, hover:null });
  useRegion('reach');
  enterArea('ruin');
  beginStory();                      // story.js: the dream that sets you walking
}
/* Open a place. Its world is kept, so dead hounds stay dead and looted crates stay empty. */
function enterArea(id, arrive){
  let w = Game.areas[id];
  if (w && restockDue(w)) w = Game.areas[id] = restockArea(w);
  else if (!w) w = Game.areas[id] = newWorld(Game.hero, AREAS[id], Game.clock, arrive);
  else { mapN = w.size || MAP_N; placeHero(w, Game.hero, arrive); }          // map.js: places can differ in size
  w.clock = Game.clock;
  world = w; App.screen = 'play';
}
/* ---------- places that fill up again ----------
   A wild place you have emptied does not stay empty. RESTOCK_DAYS after you leave it
   cleared, something moves back in: the same kinds of enemy in the same spots, swapped
   for tougher kinds once your level is high enough, and with more health the higher
   your level. Empty crates get a little new loot. Bosses never come back. All (guess). */
const RESTOCK_AREAS = ['ruin', 'barrow', 'cave', 'reavers', 'crypt', 'hold', 'glassfield', 'tarworks', 'crater'];
const RESTOCK_DAYS = 7;
/* enemy id: [hero level at which it is replaced, the tougher enemy id]. Followed again, so a hound can become a stalker. */
const TOUGHER = { ashHound:[5, 'blightHound'], blightHound:[9, 'glassStalker'], reaver:[6, 'reaverBrute'], wight:[8, 'boneWarden'] };
const VETERAN_HP = .05, VETERAN_FROM = 3, VETERAN_MAX = .6;      // +5% health per hero level above 3, up to +60%
const restockDue = w => RESTOCK_AREAS.includes(w.area.id) && w.clearedAt != null && Game.clock - w.clearedAt >= RESTOCK_DAYS * 1440;
function restockArea(old){
  const ch = Game.hero, w = newWorld(ch, old.area, Game.clock);
  const boost = 1 + clamp((ch.level - VETERAN_FROM) * VETERAN_HP, 0, VETERAN_MAX);
  w.enemies = w.enemies.filter(e => !e.def.boss).map(e => {
    let id = Object.keys(ENEMIES).find(k => ENEMIES[k] === e.def);
    while (TOUGHER[id] && ch.level >= TOUGHER[id][0]) id = TOUGHER[id][1];
    const made = newEnemy(ENEMIES[id], e.i, e.j);
    made.hp = made.maxHp = Math.round(made.maxHp * boost);
    return made;
  });
  /* the containers stay as you left them (anything you dropped is still there); empty ones get something new */
  w.containers = old.containers.filter(box => !box.corpse);          // deaths.js: the old bodies are gone, and what was on them
  for (const box of w.containers){
    if (box.dropped) w.statics.push({ i:box.i, j:box.j, type:OBJECT_TYPES.p, code:'p' });
    else if (!box.items.length && box.code !== 'd') box.items = thinPurse(randomLoot());
  }
  w.restocks = (old.restocks || 0) + 1; w.clearedAt = null;
  placeHero(w, ch);                                    // rebuilds the list of who is here, now that the enemies changed
  say(w, 'YOU HAVE BEEN GONE A WHILE. SOMETHING HAS MOVED BACK IN.', 'h3');
  return w;
}
/* Step onto stairs: move to the floor they lead to, arriving on its matching stairs. */
function takeStairs(from, code){
  Game.clock = from.clock;
  playSound('stairs');
  enterArea(from.area.stairs[code], code === '>' ? '<' : '>');
  const up = !!world.area.tower;                      // in a tower '>' leads up, not down
  say(world, (code === '>' ? (up ? 'YOU CLIMB UP TO ' : 'YOU CLIMB DOWN TO ') : (up ? 'YOU CLIMB BACK DOWN TO ' : 'YOU CLIMB BACK UP TO ')) + world.area.floor + '.', 'c4');
}
function leaveArea(){
  Game.clock = world.clock;
  if (world.clearedAt == null && world.enemies.length && !world.enemies.some(e => e.alive)) world.clearedAt = world.clock;      // emptied: the restock clock starts
  if (world.area.temporary) unbake(world.area.id);          // encounter maps are thrown away
  App.screen = 'worldmap';
}

const worldChar = (x, y) => (WORLD_ROWS[y] || '')[x] || '^';
/* What is on your map. Most places are NOT, until you come near enough to sight them or somebody tells you
   of them (both set Game.known). A few big ones have seen:true and are on the map from the start.
   How far you can sight a place grows with Perception. (guess) */
const onMap = l => !!l.seen || !!Game.known[l.id];
const sightRange = ch => Math.max(1, 2 + (ch.stats.PER >> 1) + weatherNow().sight);          // 2 cells at Perception 1, 4 at 5, 7 at 10, then the weather (weather.js)
const HIDDEN_RANGE = 1;                                    // hidden places are only found from the very next cell
function lookAround(){
  const far = sightRange(Game.hero);
  for (const l of LOCATIONS){
    const away = Math.max(Math.abs(l.x - Game.pos.x), Math.abs(l.y - Game.pos.y));
    if (Game.known[l.id] || away > (l.hidden ? HIDDEN_RANGE : far)) continue;
    Game.known[l.id] = true; playSound('click');
    say(world, (l.hidden ? 'YOU STUMBLE ON ' : 'YOU SIGHT ') + l.name + '.', 'b3');
  }
}
const locationAt = (x, y) => LOCATIONS.find(l => l.x === x && l.y === y && onMap(l)) || null;
const terrainAt = (x, y) => TERRAIN[worldChar(x, y)] || TERRAIN['='];      // places sit on the road
const isRoadLike = (x, y) => worldChar(x, y) === '=' || LOCATIONS.some(l => l.x === x && l.y === y && !l.hidden);      // not locationAt: the ground is drawn once and must not change as places are found

/* Survival makes you faster and harder to surprise. (guess) */
function travelMinutes(ch, terrain){
  return Math.round(terrain.minutes * (1 - ch.skills.survival / 250) * (hasPerk(ch, 'wayfarer') ? .75 : 1) * weatherNow().pace);          // weather.js
}
function encounterChance(ch, danger){
  return danger * (isNight(Game.clock) ? 1.5 : 1) * (1 - Math.min(ch.skills.survival, 150) / 200) * (hasPerk(ch, 'wayfarer') ? .5 : 1) * (1 - weatherNow().hide / 100);
}
const encounterFortune = ch => 10 + ch.stats.LCK * 4;        // % of encounters that go your way (rules doc)
const spotChance = ch => clamp(30 + ch.stats.PER * 6 + Math.floor(ch.skills.survival / 5) + weatherNow().spot + (sootAlly() && sootHas('nose') ? NOSE_SPOT : 0), 5, 95);  // % to see trouble first: sharp eyes, and Survival to read the tracks (guess)
/* Ways out of an ambush other than fighting. n is how many of them there are. All (guess). */
const REAVER_TOLL = 30, TALK_XP = 25;                          // coin per reaver to be let past; XP per reaver talked down
const talkChance = (ch, n) => clamp(ch.skills.speech + ch.stats.CHA * 3 - 25 - n * 10, 5, 95);
const slipChance = (ch, n) => clamp(ch.skills.sneak + ch.stats.AGI * 2 - 15 - n * 10, 5, 95);

/* Quickest route by travel time. Returns the cells to walk through, or null. */
function worldPath(from, to){
  if (terrainAt(to.x, to.y).blocked) return null;
  const key = (x, y) => y * WORLD_W + x, best = new Map([[key(from.x, from.y), 0]]), came = new Map();
  const open = [{ x:from.x, y:from.y, cost:0 }];
  while (open.length){
    open.sort((a, b) => a.cost - b.cost);
    const cur = open.shift();
    if (cur.x === to.x && cur.y === to.y){
      const path = [];
      for (let c = cur; c && !(c.x === from.x && c.y === from.y); c = came.get(key(c.x, c.y))) path.unshift(c);
      return path;
    }
    for (const [dx, dy] of STEPS){
      const x = cur.x + dx, y = cur.y + dy;
      if (x < 0 || y < 0 || x >= WORLD_W || y >= WORLD_H || terrainAt(x, y).blocked) continue;
      const cost = cur.cost + travelMinutes(Game.hero, terrainAt(x, y));
      if (best.has(key(x, y)) && best.get(key(x, y)) <= cost) continue;
      best.set(key(x, y), cost); came.set(key(x, y), cur);
      open.push({ x, y, cost });
    }
  }
  return null;
}

/* Walk the marker along a path, cell by cell, until it arrives or something happens. */
async function travel(path){
  if (WorldMap.busy || WorldMap.event) return;
  WorldMap.busy = true; WorldMap.look = { x:0, y:0 };
  Game.flags.camps = 0;                  // moving on: the next camp is a fresh one
  const ch = Game.hero;
  let steps = path.slice();              // the cells still to walk. A click on the way swaps them for a new road
  while (steps.length){
    const cell = steps.shift();
    const fx = Game.pos.x, fy = Game.pos.y, terrain = terrainAt(cell.x, cell.y);
    await tween(220, k => { WorldMap.x = fx + (cell.x - fx) * k; WorldMap.y = fy + (cell.y - fy) * k; WorldMap.step = k < 1 ? 1 + (k * 4 | 0) % 2 : 0; });
    Game.pos = { x:cell.x, y:cell.y }; playSound('step');
    Game.clock += travelMinutes(ch, terrain);
    if (terrain.blight && d100() > ch.blightRes){ addBlight(ch, terrain.blight); say(world, 'THE BLIGHT SEEPS IN. BLIGHT ' + ch.blight + '.', 'm2'); }
    lookAround();
    const here = locationAt(cell.x, cell.y);
    if (!here && (digCache() || meetHunt() || plusTerror() || roadEvent())) break;          // roadside.js: a buried cache under your feet, or something by the road that is not a fight
    if (!here && d100() <= encounterChance(ch, terrain.danger)){ randomEncounter(false); break; }
    /* orders given while walking (the map screen sets them): Space stops here, a click heads somewhere else */
    if (WorldMap.stop) break;
    if (WorldMap.next){ steps = worldPath(Game.pos, WorldMap.next) || []; WorldMap.next = null; }
  }
  WorldMap.busy = false; WorldMap.stop = false; WorldMap.next = null;
}

/* ---------- encounters ---------- */
/* Who you might meet: hounds anywhere, reavers once you are level 3, and worse on bad ground:
   glass stalkers on the salt flats, blight hounds where the ground glows. foes is a string of enemy letters. (guess) */
const FAR_EAST = 76, FAR_SOUTH = 36;      // past these lines of the map the wilds turn much nastier (guess)
function pickFoes(ch){
  const land = worldChar(Game.pos.x, Game.pos.y);
  if (REGIONS[Game.region].foes) return REGIONS[Game.region].foes(ch, land);          // another map has its own dangers
  if (Game.pos.x >= FAR_EAST || Game.pos.y >= FAR_SOUTH){
    const r = d100();
    if (r <= 12 && ch.level >= 6) return { foes:'4', name:'ASHMAW', sound:'YOU WAKE TO THE GROUND SHAKING. ' };
    if (r <= 60) return { foes:'j'.repeat(roll(2, 3)), name:'CINDER STALKERS', sound:'YOU WAKE TO A SMELL OF BURNING HAIR. ' };
  }
  if (land === 's' && d100() <= 45) return { foes:'k'.repeat(ch.level >= 4 ? roll(1, 2) : 1), name:'GLASS STALKERS', sound:'YOU WAKE TO A SOUND LIKE WIND OVER BOTTLES. ' };
  if (land === '~' && d100() <= 50) return { foes:'y'.repeat(roll(1, 2)), name:'BLIGHT HOUNDS', sound:'YOU WAKE TO GROWLING. ' };
  if (ch.level >= 3 && d100() <= 30) return { foes: ch.level >= 7 ? 'vga' : ch.level >= 5 ? 'vgv' : 'vg', name:'REAVERS', sound:'YOU WAKE TO BOOTS ON GRAVEL. ' };
  return { foes:'h'.repeat(roll(1, 2) + (ch.level >= 3 ? 1 : 0)), name:'ASH HOUNDS', sound:'YOU WAKE TO GROWLING. ' };
}
function randomEncounter(asleep){
  const ch = Game.hero;
  if (d100() <= encounterFortune(ch)){
    if (!asleep && roll(1, 2) === 1){
      const found = thinPurse(randomLoot()); for (const item of found) takeItem(ch, item);
      showEvent('A LUCKY FIND', 'HALF BURIED BY THE ROADSIDE YOU FIND A CACHE: ' + found.map(itemName).join(', ') + '.', [{ label:'TAKE IT' }]);
    } else if (!asleep){
      showEvent('A TRAVELLER IN NEED', 'A WOUNDED TRAVELLER SITS BY A DEAD FIRE AND ASKS IF YOU CAN SPARE A BANDAGE.', [
        { label:'GIVE A BANDAGE', disabled: !ch.items.bandage, run(){
            const coin = coinGain(15);
            ch.items.bandage--; setStack(ch, 'coin', stackCount(ch, 'coin') + coin); refreshCharacter(ch);
            const up = grantXp(ch, 25);
            say(world, 'THE TRAVELLER PRESSES ' + coin + ' COIN ON YOU. +25 XP.' + (up ? ' YOU REACH LEVEL ' + ch.level + '!' : ''), 'b3'); } },
        { label:'WALK ON' }]);
    } else showEvent('A QUIET NIGHT', 'SOMETHING CIRCLES YOUR CAMP IN THE DARK, THEN THINKS BETTER OF IT.', [{ label:'OK' }]);
    return false;
  }
  const { foes, name, sound, people } = pickFoes(ch), n = foes.length;
  if (!asleep && d100() <= spotChance(ch))
    showEvent(name + ' AHEAD', 'YOU SPOT ' + n + ' ' + name + ' BEFORE THEY NOTICE YOU. YOU COULD FIGHT, OR SLIP AWAY UNSEEN.', [
      { label:'FIGHT', run:() => enterEncounter(foes, false) }, { label:'SLIP AWAY' }]);
  else {
    /* Caught in the open. People can be talked down or paid off; beasts can only be slipped (not if they woke you). */
    playSound('alarm');
    const fight = { label:'FIGHT', run:() => enterEncounter(foes, true) }, buttons = [fight];
    const failed = (title, line) => showEvent(title, line, [fight]);
    let more = '';
    if (name === 'REAVERS' || people){                      // people can be reasoned with, or paid
      const chance = talkChance(ch, n), toll = REAVER_TOLL * n;
      more = ' YOUR COIN OR YOUR HIDE, THEY SAY: ' + toll + ' COIN. YOUR SPEECH AND CHARISMA GIVE YOU A ' + chance + '% CHANCE TO TALK THEM DOWN.';
      buttons.push({ label:'TALK ' + chance + '%', run(){
          if (d100() > chance){ failed('WORDS FAIL', 'THE BIG ONE LAUGHS, AND THEN NOBODY IS LAUGHING.'); return; }
          const xp = TALK_XP * n, up = grantXp(ch, xp);
          showEvent('THEY BACK DOWN', 'YOU TELL THEM WHO YOU ARE, WHAT YOU HAVE KILLED, AND HOW LITTLE YOU CARRY THAT IS WORTH DYING FOR. THEY DECIDE YOU ARE RIGHT. +' + xp + ' XP.' + (up ? ' YOU REACH LEVEL ' + ch.level + '!' : ''), [{ label:'WALK ON' }]); } });
      buttons.push({ label:'PAY ' + toll, disabled: stackCount(ch, 'coin') < toll, run(){
          setStack(ch, 'coin', stackCount(ch, 'coin') - toll); refreshCharacter(ch); playSound('coin');
          say(world, 'YOU PAY THE ' + name + ' ' + toll + ' COIN AND THEY LET YOU PASS.', 'c4'); } });
    } else if (!asleep){
      const chance = slipChance(ch, n);
      more = ' YOUR SNEAK GIVES YOU A ' + chance + '% CHANCE TO BACK AWAY BEFORE THEY CLOSE.';
      buttons.push({ label:'SNEAK OFF ' + chance + '%', run(){
          if (d100() > chance){ failed('TOO SLOW', 'A STONE TURNS UNDER YOUR HEEL. EVERY HEAD COMES ROUND AT ONCE.'); return; }
          say(world, 'YOU BACK AWAY DOWNWIND, ONE SLOW STEP AT A TIME, AND THE ' + name + ' LOSE YOU.', 'c4'); } });
    }
    showEvent('AMBUSH!', (asleep ? sound : '') + n + ' ' + name + ' COME OUT OF THE DUST BEFORE YOU CAN REACT.' + more, buttons);
  }
  return true;                           // true: it came to blows (or could have)
}
function showEvent(title, textLine, buttons){ WorldMap.event = { title, text:textLine, buttons }; }
function randomLoot(){
  const table = [() => makeStack('rounds', roll(4, 8)), () => makeStack('bandage', roll(1, 2)), () => makeStack('coin', roll(5, 20)),
                 () => makeStack('cells', 1), () => makeWeapon('throwKnife', 0, roll(1, 2)),
                 () => makeStack('scrap', roll(1, 3)), () => makeStack('rags', roll(1, 3)), () => makeStack('ashbloom', roll(1, 2))];
  const a = roll(0, table.length - 1), b = (a + roll(1, table.length - 1)) % table.length;
  return [table[a](), table[b]()];
}
/* A throwaway stretch of road for a random fight. Spotted first: the enemies
   start far off. Ambushed: they start close and the fight begins at once. */
function makeEncounterArea(foes, ambush){
  const grid = Array.from({ length:MAP_N }, () => Array(MAP_N).fill('.'));
  const hero = ambush ? { i:6, j:7 } : { i:2, j:7 };
  const spots = ambush ? [[9,6],[8,9],[6,4],[4,10],[10,3]] : [[11,5],[12,9],[10,11],[12,3],[9,8]];      // room for five: the Grey Shore sends up to four at once
  grid[7][0] = 'X'; grid[7][MAP_N - 1] = 'X'; grid[hero.j][hero.i] = 'H';
  for (let k = 0; k < foes.length; k++) grid[spots[k][1]][spots[k][0]] = foes[k];
  const freeSpot = () => { for (let tries = 0; tries < 50; tries++){
    const i = roll(0, MAP_N - 1), j = roll(0, MAP_N - 1);
    if (j !== 7 && grid[j][i] === '.' && Math.max(Math.abs(i - hero.i), Math.abs(j - hero.j)) > 1) return [i, j]; } return null; };
  for (const code of 'ssssrrrbb'){ const s = freeSpot(); if (s) grid[s[1]][s[0]] = code; }
  if (d100() <= Game.hero.stats.LCK * 6){ const s = freeSpot(); if (s) grid[s[1]][s[0]] = 'c'; }     // Luck: something worth finding
  return { id:'enc' + (++Game.encounters), name:'THE OPEN ROAD', temporary:true,
    ground: Array.from({ length:MAP_N }, (_, j) => (j === 7 ? '=' : REGIONS[Game.region].ground ? REGIONS[Game.region].ground(worldChar(Game.pos.x, Game.pos.y)) : worldChar(Game.pos.x, Game.pos.y) === 's' ? 'n' : '.').repeat(MAP_N)),
    objects: grid.map(row => row.join('')),
    loot:{ c:{ name:'ABANDONED CRATE', items:randomLoot } },
    foes:REGIONS[Game.region].codes,               // a map with enemies of its own has its own letters for them
    intro: ambush ? 'THEY ARE ON YOU.' : 'THEY HAVE NOT SEEN YOU YET. THE ROAD LEADS OUT BEHIND YOU.' };
}
function enterEncounter(foes, ambush){
  world = newWorld(Game.hero, makeEncounterArea(foes, ambush), Game.clock);
  App.screen = 'play';
  if (ambush){ world.busy = true; startCombat(world, true).then(() => { world.busy = false; }); }
}
/* Rest: Focus returns in full (rules doc), half your health and a little Blight eases (guess). It takes 8 hours
   and is a gamble: see campDanger above. Luck can still turn an ambush into a quiet night. */
function makeCamp(){
  if (WorldMap.busy || WorldMap.event) return;
  const ch = Game.hero, danger = campDanger(ch);
  Game.flags.camps = (Game.flags.camps || 0) + 1;
  if (d100() <= danger && randomEncounter(true)){
    Game.clock += CAMP_BROKEN_HOURS * 60;
    say(world, 'YOUR CAMP IS ATTACKED IN THE NIGHT. NO REST FOR YOU.', 'h3');
    return;
  }
  Game.clock += CAMP_HOURS * 60; playSound('camp');
  ch.focus = ch.maxFocus; restParty(.5);
  const eased = Math.min(CAMP_BLIGHT, ch.blight);
  if (eased) addBlight(ch, -eased);            // before healing, so health can fill the room Blight gives back
  ch.hp = Math.min(ch.maxHp, ch.hp + Math.ceil(ch.maxHp / 2));
  say(world, 'YOU CAMP FOR ' + CAMP_HOURS + ' HOURS. FOCUS RESTORED, WOUNDS EASED.' + (eased ? ' BLIGHT ' + ch.blight + '.' : ''), 'c4');
  restWithBlight(world);          // growth.js: heavy Blight may settle in you for good as a Blight mark
  /* Survival is your % chance to forage ashbloom while you camp (guess) */
  if (d100() <= ch.skills.survival){ const n = roll(1, 2); takeItem(ch, makeStack('ashbloom', n)); say(world, 'YOU FORAGE ' + n + ' ASHBLOOM NEAR CAMP.', 'b3'); }
}
function enterHere(){
  const here = locationAt(Game.pos.x, Game.pos.y);
  if (!here || WorldMap.busy || WorldMap.event) return;
  Game.known[here.id] = true;
  if (here.event) SITE_EVENTS[here.event](Game.hero); else enterArea(here.area);
}

/* ---------- strange places ---------- */
/* Places with nothing to walk around in: something simply happens. All numbers (guess). */
const SITE_EVENTS = {
  /* Luck decides: your Encounter Fortune is the chance the lamps answer. Once a day. */
  lamps(ch){
    const today = Game.clock / 1440 | 0, used = Game.flags.lampsDay === today;
    showEvent('THE HANGING LAMPS', used ? 'THE LAMPS HANG DARK AND STILL. WHATEVER LISTENS HERE HAS HEARD ENOUGH FOR ONE DAY.'
        : 'HUNDREDS OF DEAD WITCHLAMPS HANG FROM THE BARE TREES. TRAVELLERS LEAVE COIN AT THE ROOTS. SOMETIMES, THEY SAY, THE LAMPS GIVE SOMETHING BACK.', [
      { label:'LEAVE 15 COIN', disabled: used || stackCount(ch, 'coin') < 15, run(){
          setStack(ch, 'coin', stackCount(ch, 'coin') - 15); Game.flags.lampsDay = today;
          if (d100() <= encounterFortune(ch)){
            const found = thinPurse([...randomLoot(), makeStack('coin', roll(20, 45))]); for (const item of found) takeItem(ch, item);
            showEvent('THE LAMPS FLARE', 'ONE BY ONE THE LAMPS CATCH LIGHT. SOMETHING DROPS FROM THE BRANCHES AT YOUR FEET: ' + found.map(itemName).join(', ') + '.', [{ label:'TAKE IT' }]);
          } else { refreshCharacter(ch); showEvent('NOTHING STIRS', 'THE LAMPS SWAY A LITTLE IN NO WIND. THAT IS ALL.', [{ label:'OK' }]); }
        } },
      { label:'WALK ON' }]);
  },
  /* A one-time gift of experience. It leaves Blight unless your Whispering is 50 or more. */
  stone(ch){
    if (Game.flags.stone){ showEvent('THE LISTENING STONE', 'THE STONE IS ONLY A STONE NOW. WHATEVER IT HAD TO SAY, IT SAID TO YOU.', [{ label:'OK' }]); return; }
    showEvent('THE LISTENING STONE', 'A BLACK SLAB TALLER THAN A HOUSE, HUMMING LIKE A HELD BREATH. PUT AN EAR TO IT, THISTLE SAID, AND IT TELLS YOU WHAT YOU ALREADY KNOW.', [
      { label:'LISTEN', run(){
          Game.flags.stone = true;
          const safe = ch.skills.whisper >= 50, up = grantXp(ch, 150);
          if (!safe) addBlight(ch, 2);
          showEvent('IT SPEAKS', 'YEARS OF OTHER PEOPLE\'S ROADS POUR THROUGH YOU IN A HEARTBEAT. +150 XP.' + (up ? ' YOU REACH LEVEL ' + ch.level + '!' : '')
            + (safe ? ' YOUR WHISPERING KEEPS THE REST OF IT OUT.' : ' SOMETHING ELSE COMES WITH IT: +2 BLIGHT.'), [{ label:'OK' }]);
        } },
      { label:'TOUCH NOTHING' }]);
  },
  /* Ring it once. Luck (your Encounter Fortune, plus a third of your Whispering) decides what answers. */
  bell(ch){
    if (Game.flags.bell){ showEvent('THE DROWNED BELL', 'THE BELL HANGS SILENT IN ITS FRAME. THE ROPE HAS ROTTED THROUGH SINCE YOU PULLED IT.', [{ label:'OK' }]); return; }
    showEvent('THE DROWNED BELL', 'A BRONZE BELL TALLER THAN YOU HANGS IN A FRAME OF BLACK TIMBER, HALF SUNK IN THE SALT. THE SEA IT RANG FOR IS GONE. THE ROPE LOOKS NEW.', [
      { label:'RING IT', run(){
          Game.flags.bell = true;
          if (d100() <= encounterFortune(ch) + ch.skills.whisper / 3){
            const eased = ch.blight, up = grantXp(ch, 100);
            addBlight(ch, -ch.blight); ch.focus = ch.maxFocus;
            showEvent('ONE CLEAR NOTE', 'THE SOUND GOES THROUGH YOU LIKE COLD WATER.' + (eased ? ' EVERY THREAD OF BLIGHT IN YOU LETS GO.' : '') + ' FOCUS RESTORED. +100 XP.' + (up ? ' YOU REACH LEVEL ' + ch.level + '!' : ''), [{ label:'OK' }]);
          } else showEvent('SOMETHING ANSWERS', 'THE NOTE CRACKS HALFWAY. OUT ON THE FLATS, SHAPES OF GLASS LIFT THEIR HEADS AND TURN.', [
            { label:'FIGHT', run:() => enterEncounter(ch.level >= 5 ? 'kkk' : 'kk', true) }]);
        } },
      { label:'LEAVE IT BE' }]);
  },
  /* A one-time salvage for the two craft skills that had little to do. */
  giant(ch){
    if (Game.flags.giant){ showEvent('THE RUSTED GIANT', 'YOU HAVE TAKEN WHAT COULD BE TAKEN. THE REST BELONGS TO THE RUST.', [{ label:'OK' }]); return; }
    const done = (title, line, items, xp) => { Game.flags.giant = true; for (const item of items) takeItem(ch, item);
      const up = grantXp(ch, xp); showEvent(title, line + ' YOU TAKE ' + items.map(itemName).join(', ') + '. +' + xp + ' XP.' + (up ? ' YOU REACH LEVEL ' + ch.level + '!' : ''), [{ label:'OK' }]); };
    showEvent('THE RUSTED GIANT', 'A WAR MACHINE THE SIZE OF A CHAPEL LIES ON ITS SIDE IN THE DUST. ITS CHEST IS AJAR. MACHINE LORE 50 COULD OPEN IT PROPERLY. TINKERING 30 COULD AT LEAST STRIP THE PLATING.', [
      { label:'MACHINE LORE 50', disabled: ch.skills.machine < 50, run:() => done('THE CHEST OPENS', 'YOU TALK THE OLD LOCKS ROUND AND THE CHEST UNFOLDS LIKE A FLOWER.', [makeStack('cells', 3), makeStack('scrap', 4)], 150) },
      { label:'TINKERING 30', disabled: ch.skills.tinker < 30, run:() => done('PLATE BY PLATE', 'AN HOUR OF SWEARING AND LEVERAGE.', [makeStack('scrap', 5)], 60) },
      { label:'WALK ON' }]);
  }
};

/* ---------- pictures ---------- */
const WORLD_ICONS = {
  ruin:  ["............","..kkk.......",".kCCkk..kk..",".kCcCk.kCCk.",".kCcCkkkCck.",".kCccCCCCck.",".kcccccccck.","..kkkkkkkk..","............","............","............","............"],
  town:  ["............",".....kk.....","....kRRk.kk.","...kRRRRkRRk","..kRRRRRRRRk","..kWWkWWkWWk","..kWyWWkWyWk","..kWWWWkWWWk","kkkkkkkkkkkk","kPkPkPkPkPkP","kkkkkkkkkkkk","............"],
  wreck: ["............","............","...kkkkk....","..kWWWWWk...","..kWyWWWk.k.","..kWWWWkkkPk",".kkkkkkPPPk.",".kPkkPkkkk..","..kk.kk.....","............","............","............"],
  hut:   ["............","............",".....kk.....","....kRRk....","...kRRRRk...","..kRRRRRRk..","..kkWWWWkk..","...kWkkWk...","...kWkkWk...","...kkkkkk...","............","............"],
  camp:  ["............","............","...k....k...","..kRk..kRk..",".kRRRkkRRRk.",".kRkRkkRkRk.",".kkkkkkkkkk.","....kyk.....","...kyyyk....","....kkk.....","............","............"],
  cave:  ["............","....kkkk....","..kkCCCCkk..",".kCCCccCCCk.",".kCCkkkkCCk.","kCCkkkkkkCCk","kCckkkkkkcCk","kCckkkkkkcCk","kkkkkkkkkkkk","............","............","............"],
  vault: ["............","..kkkkkkkk..",".kCCCCCCCCk.",".kCkkkkkkCk.",".kCkcccckCk.",".kCkcMMckCk.",".kCkcMMckCk.",".kCkcccckCk.",".kCkkkkkkCk.",".kkkkkkkkkk.","............","............"],
  crypt: ["............",".....kk.....","....kCCk....","..kkkCCkkk..","..kCCCCCCk..","..kkkCCkkk..","....kCCk....","....kCCk....","...kkCCkk...","...kccccck..","...kkkkkkk..","............"],
  lamps: ["............","..M.....M...","..k..M..k...","..k..k..k.M.",".kkkkkkkkkk.","....kPk..k..","....kPk.....","....kPk.....","....kPk.....","...kkPkk....","............","............"],
  stone: ["............",".....kk.....","....kuuk....","....kuuk....","....kuMk....","....kuuk....","....kMuk....","....kuuk....","....kuuk....","...kkuukk...","..kkkkkkkk..","............"],
  bell:  ["............","....kkkk....","...kyyyyk...","...kyyPyk...","..kyyyyPyk..","..kyyyyPyk..","..kyyyyPPk..",".kyyyyyyPPk.",".kkkkkkkkkk.",".....kk.....","....kMMk....","............"],
  works: ["............",".....kk.....","....kCCk....","....kkkk....","...kC..Ck...","...kCkkCk...","..kC.kk.Ck..","..kCkkkkCk..",".kC..kk..Ck.",".kkkkkkkkkk.","..uuuuuuuu..","............"],
  giant: ["............","............","...kkkkkk...","..kCCCCCCk..",".kCCkkCCkCk.",".kCkMMkCkMk.",".kCCkkCCkCk.",".kcCCCCCCck.",".kckckckckk.","..kkkkkkkk..","............","............"],
  crater:["............","............","....kkkk....","..kkccCCkk..",".kccuuuuCCk.","kccuukkuuCCk","kcuukMMkuuCk","kccuukkuuCCk",".kccuuuuCCk.","..kkccCCkk..","....kkkk....","............"],
  cairn: ["............","............",".....kk.....","....kCCk....","....kcck....","...kCCCCk...","...kcCcck...","..kCCcCCCk..","..kcccCcck..",".kCCCcCCCCk.",".kkkkkkkkkk.","............"],
  door:  ["............","..kkkkkkkk..",".kCCCCCCCCk.",".kCkkkkkkCk.",".kCkuuuukCk.",".kCkuMuukCk.",".kCkuuMukCk.",".kCkuMuukCk.",".kCkuuuukCk.",".kCkuuuukCk.",".kkkkkkkkkk.","............"],
  dome:  ["............","....kkkk....","..kkyyyykk..",".kyyyyyyPPk.",".kyyyMMyyPk.","kyyyyMMyyPPk","kkkkkkkkkkkk",".kCCkCCkCCk.",".kCckCckCck.",".kkkkkkkkkk.","............","............"],
  barrow:["............",".....M......","....kmk.....","....kCk.....","....kmk.....","....kCk..k..",".k..kmk.kck.","kck.kCk.kck.","kck.kCk.kkk.",".m.mkkkm.m..","..m.m.m.m...","............"]
};
const WORLD_ICON_MAP = { u:'u1', k:'k', C:'c4', c:'c2', R:'r3', W:'l3', y:'b3', P:'l2', M:'m3', m:'m2' };
const MARKER = ["..kkk..",".kHHHk.",".kssSk.","..kkk..",".kPPPk.","kPPPPPk","kPPpPPk",".kPpPk.",".kLkLk.",".kk.kk."];
function drawWorldCell(x, y){
  const ch = worldChar(x, y), cx = x * CELL, cy = y * CELL;
  for (let py = 0; py < CELL; py++) for (let p = 0; p < CELL; p++){
    const X = cx + p, Y = cy + py, n = hash(X >> 1, Y, 70), m = hash(X, Y, 71);
    let k = n < .08 ? 'g2' : n > .95 ? 'g4' : 'g3';
    if (ch === '~') k = m > .93 ? 'm2' : ((X + Y) & 1) ? 'u3' : 'm1';
    if (ch === 'w') k = m > .95 ? 'a3' : n < .2 ? 'k' : 'a1';
    if (ch === 's') k = m > .92 ? 'w' : n < .12 ? 'c3' : 'c4';
    if (ch === 'b') k = m > .975 ? 'h2' : n < .18 ? 'e2' : n > .9 ? 'g2' : 'g1';      // cinder barrens: dark, with the odd ember
    if (ch === 'g') k = m > .96 ? 'b3' : n < .25 ? 'v1' : 'v2';                        // the Still Green: grass, and flowers
    if (ch === 'p') k = m > .97 ? 'c4' : n < .3 ? 'v1' : n > .85 ? 'g2' : 'v2';         // salt grass: thin green over sand
    if (ch === 'd') k = m > .9 ? 'c4' : n < .2 ? 'c2' : 'c3';                          // grey dunes
    if (ch === 'm') k = m > .93 ? 'c3' : ((X + Y * 2) % 5 === 0) ? 'c2' : n < .3 ? 'u3' : 'v1';      // fog marsh: dark ground under drifting grey
    if (ch === 'c') k = ((X % 6 === 0) || (Y % 6 === 0)) ? 'a1' : m > .9 ? 'c3' : n < .3 ? 'a2' : 'a3';        // drowned streets: a grid of old blocks
    if (ch === 'o') k = ((Y + (X >> 2)) % 4 === 0 && m > .5) ? 'm1' : n < .3 ? 'u1' : 'u2';                    // the sea
    px(X, Y, k);
  }
  if (ch === '^') for (const [ox, oy, s] of [[3, 2, 4], [8, 5, 5]]) for (let r = 0; r < s; r++){
    rect(cx + ox - r, cy + oy + r, 2 * r + 1, 1, 'e2'); rect(cx + ox - r, cy + oy + r, r + 1, 1, r < 2 ? 'g4' : 'g1'); }
  if (ch === 't') for (const [ox, oy] of [[2, 3], [7, 1], [9, 6], [4, 7]]){
    rect(cx + ox, cy + oy, 1, 4, 'l1'); px(cx + ox - 1, cy + oy + 1, 'l2'); px(cx + ox + 1, cy + oy, 'l2'); px(cx + ox - 1, cy + oy - 1, 'l1'); }
  if (isRoadLike(x, y)){
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) if (isRoadLike(x + dx, y + dy))
      for (let s = 0; s <= 6; s++) rect(cx + 5 + dx * s - (dy ? 1 : 0), cy + 5 + dy * s - (dx ? 1 : 0), dy ? 3 : 1, dx ? 3 : 1, hash(cx + s * dx, cy + s * dy, 72) < .2 ? 'a3' : 'a2');
    rect(cx + 4, cy + 4, 3, 3, 'a2');
  }
}
const worldSprite = () => bake('worldmap-' + Game.region, WORLD_W * CELL, WORLD_H * CELL, 0, 0, 0, 0, () => {
  for (let y = 0; y < WORLD_H; y++) for (let x = 0; x < WORLD_W; x++) drawWorldCell(x, y);
});      // places are not part of this picture: they are drawn on top each frame, once they are on your map
function hoursText(minutes){ const h = minutes / 60 | 0, m = minutes % 60; return (h ? h + 'H' : '') + (h && m ? ' ' : '') + (m || !h ? m + 'M' : ''); }

/* ---------- the screen ---------- */
Screens.worldmap = function(){
  const ch = Game.hero, here = locationAt(Game.pos.x, Game.pos.y), idle = !WorldMap.busy && !WorldMap.event;
  usePalette(paletteFor(Game.clock));
  if (!WorldMap.busy){ WorldMap.x = Game.pos.x; WorldMap.y = Game.pos.y; }
  /* The view follows the marker, and WASD or the arrow keys slide it to look around. */
  if (idle && !App.overlay) for (const key of Input.keys){ const d = panKey(key); if (d){ WorldMap.look.x += d[0] * 3; WorldMap.look.y += d[1] * 2; } }
  /* The mouse wheel zooms. M shows the whole map, and M again goes back to the zoom you had. */
  if (!App.overlay && !WorldMap.event){
    if (Input.wheel && !(WorldMap.zoom === 0 && Input.wheel > 0)) WorldMap.zoom = clamp(WorldMap.zoom - Math.sign(Input.wheel), 1, ZOOMS.length - 1);
    if (Input.keys.some(key => key.toLowerCase() === 'm')){
      if (WorldMap.zoom === 0) WorldMap.zoom = WorldMap.zoomBack || 2; else { WorldMap.zoomBack = WorldMap.zoom; WorldMap.zoom = 0; }
    }
  }
  const z = ZOOMS[WorldMap.zoom], cell = CELL * z;                       // cell: how many screen pixels one map cell covers now
  /* The camera, in map pixels. If the map is smaller than the view it is centred; otherwise the view stays inside the map. */
  const camera = (centre, look, viewPx, mapPx) => {
    const size = viewPx / z, base = centre * CELL - size / 2;
    const cam = size >= mapPx ? (mapPx - size) / 2 : clamp(base + look * CELL, 0, mapPx - size);
    return [Math.round(cam), size >= mapPx ? 0 : (cam - base) / CELL];   // the second number is the look that was really possible
  };
  let camX, camY;
  [camX, WorldMap.look.x] = camera(WorldMap.x + .5, WorldMap.look.x, SCREEN_W, WORLD_W * CELL);
  [camY, WorldMap.look.y] = camera(WorldMap.y + .5, WorldMap.look.y, VIEW_PX_H, WORLD_H * CELL);
  const sx = x => Math.round((x * CELL - camX) * z), sy = y => Math.round((y * CELL - camY) * z);          // world cell to screen pixel
  /* draw something in map pixels, stretched or shrunk by the zoom */
  const zoomed = draw => { c.save(); c.imageSmoothingEnabled = false; c.scale(z, z); c.translate(-camX, -camY); draw(); c.restore(); };
  rect(0, 0, SCREEN_W, SCREEN_H, 'k');
  zoomed(() => stamp(worldSprite(), 0, 0));

  /* the places on your map (see onMap), and their names once you have been near or been told */
  if (idle) lookAround();
  zoomed(() => { for (const l of LOCATIONS) if (onMap(l)) sprite(WORLD_ICONS[l.icon], WORLD_ICON_MAP, l.x * CELL, l.y * CELL); drawCaches(); drawHunt(); });      // drawCaches: the X of a treasure map (roadside.js)
  for (const l of LOCATIONS){
    if (!onMap(l)) continue;
    if (z < 1 && !Game.known[l.id]) continue;                            // zoomed out: only the names you know, to keep it readable
    const name = Game.known[l.id] ? l.name : 'UNKNOWN', mid = sx(l.x + .5), y = sy(l.y + 1) + 2;
    if (mid < 0 || mid > SCREEN_W) continue;                             // the place itself is off the screen
    const x = clamp(mid - (textWidth(name) >> 1), 2, SCREEN_W - textWidth(name) - 2);    // keep the whole name readable at the edges
    text(name, x + 1, y + 1, 'k'); text(name, x, y, Game.known[l.id] ? 'w' : 'c3');
  }

  tickWeather(); drawWeather();          // weather.js

  /* the route to the cell under the pointer */
  let hint = null;
  const hx = Math.floor((Input.x / z + camX) / CELL), hy = Math.floor((Input.y / z + camY) / CELL);
  const onTheMap = hx >= 0 && hy >= 0 && hx < WORLD_W && hy < WORLD_H;
  if (idle && onTheMap && !Input.blocked && !pointerIn(296, 0, 88, 18) && Input.x >= 0 && Input.y >= 0 && Input.y < VIEW_H * CELL && !(hx === Game.pos.x && hy === Game.pos.y)){
    const terrain = terrainAt(hx, hy), place = locationAt(hx, hy);
    if (!WorldMap.hover || WorldMap.hover.x !== hx || WorldMap.hover.y !== hy) WorldMap.hover = { x:hx, y:hy, path:worldPath(Game.pos, { x:hx, y:hy }) };
    const path = WorldMap.hover.path, label = place ? (Game.known[place.id] ? place.name : 'AN UNKNOWN PLACE') : terrain.name;
    if (!path) hint = label + ': NO WAY THROUGH';
    else {
      const dot = z < 1 ? 1 : 2, box = Math.max(3, Math.round(cell));
      for (const step of path) rect(sx(step.x + .5) - 1, sy(step.y + .5) - 1, dot, dot, 'm3');
      rect(sx(hx), sy(hy), box, 1, 'm2'); rect(sx(hx), sy(hy) + box - 1, box, 1, 'm2'); rect(sx(hx), sy(hy), 1, box, 'm2'); rect(sx(hx) + box - 1, sy(hy), 1, box, 'm2');
      hint = label + ': ' + hoursText(path[path.length - 1].cost) + ' AWAY';
      Input.cursor = 'pointer';
      if (Input.click) travel(path);
    }
  } else if (WorldMap.busy && !WorldMap.event && !App.overlay){
    /* on the move: a click on the map picks a new destination, and Space stops where you are */
    if (Input.click && onTheMap && !Input.blocked && !pointerIn(296, 0, 88, 18) && Input.y >= 0 && Input.y < VIEW_H * CELL && !terrainAt(hx, hy).blocked){ WorldMap.next = { x:hx, y:hy }; WorldMap.stop = false; }
    if (Input.keys.includes(' ')){ WorldMap.stop = true; WorldMap.next = null; }
    const to = WorldMap.next;
    if (to){ const box = Math.max(3, Math.round(cell)); rect(sx(to.x), sy(to.y), box, 1, 'm2'); rect(sx(to.x), sy(to.y) + box - 1, box, 1, 'm2'); rect(sx(to.x), sy(to.y), 1, box, 'm2'); rect(sx(to.x) + box - 1, sy(to.y), 1, box, 'm2'); }
    hint = 'CLICK TO CHANGE COURSE. SPACE STOPS.';
  } else if (idle && hx === Game.pos.x && hy === Game.pos.y && here && Input.click && !Input.blocked && Input.y < VIEW_H * CELL) enterHere();

  /* the hero's marker */
  const mx = sx(WorldMap.x + .5) - 4, my = sy(WorldMap.y + .5) - 5 - (WorldMap.step === 1 ? 1 : 0);        // the marker stays one size at every zoom
  sprite(MARKER, { k:'k', H:HAIR_COLOURS[ch.hair][0], s:SKIN_TONES[ch.skin][0], S:SKIN_TONES[ch.skin][1], P:'h2', p:'h1', L:'l2' }, mx, my);

  /* HUD: the same frame as in an area, with travel actions */
  rect(0, VIEW_H * CELL, SCREEN_W, HUD_Y - VIEW_H * CELL, 'k');
  drawHudFrame(world);
  const X = [254, 297, 340], canLevel = ch.pointsToSpend || ch.perksToPick;
  if (uiButton(X[0], 178, 42, 'ENTER', { disabled: !idle || !here, hot: idle && !!here, hint: here ? 'ENTER ' + here.name : 'NOTHING TO ENTER HERE' })) enterHere();
  if (uiButton(X[1], 178, 42, 'CAMP', { disabled: !idle, hint:'CAMP ' + CAMP_HOURS + 'H: FULL FOCUS, HALF HEALTH, -' + CAMP_BLIGHT + ' BLIGHT. AMBUSH RISK ' + campDanger(ch) + '%, MORE EACH NIGHT HERE.' })) makeCamp();
  if (uiButton(X[2], 178, 42, 'LEVEL UP', { disabled: !idle || !canLevel, hot: idle && !!canLevel, hint: canLevel ? 'SPEND YOUR LEVEL GAINS (L)' : 'NOTHING TO SPEND YET' })) openLevelUp();
  if (uiButton(X[0], 192, 42, 'PACK', { disabled: !idle, hint:'PACK (I)' })) App.overlay = 'pack';
  if (uiButton(X[1], 192, 42, 'SHEET', { disabled: !idle, hint:'CHARACTER SHEET (TAB)' })) App.overlay = 'sheet';
  if (uiButton(X[2], 192, 42, 'OPTIONS')) App.overlay = 'options';
  const under = terrainAt(Game.pos.x, Game.pos.y);
  text(here ? 'AT ' + here.name : under.name + ' - ' + hoursText(travelMinutes(ch, under)) + ' A STEP', 255, 208, 'c4');

  if (uiButton(300, 3, 40, 'QUESTS', { disabled: !idle, hint:'JOURNAL: YOUR QUESTS (J OR Q)' })) App.overlay = 'journal';
  if (uiButton(342, 3, 38, 'CRAFT', { disabled: !idle, hint:'CRAFTING: MAKE THINGS FROM MATERIALS (K)' })) App.overlay = 'craft';
  const banner = 'DAY ' + ((Game.clock / 1440 | 0) + 1) + ' - ' + clockText(Game.clock) + ' - ' + WORLD_NAME + (weatherNow().name ? ' - ' + weatherNow().name : '');
  frame(4, 4, textWidth(banner) + 10, 11, 'u2'); text(banner, 9, 7, 'b3');
  hint = Input.hint || hint || (idle ? (here ? 'CLICK THE MAP TO TRAVEL, OR ENTER ' + here.name : 'CLICK TO TRAVEL. WASD LOOKS AROUND, THE WHEEL ZOOMS, M SHOWS THE WHOLE MAP.') : null);
  if (hint && !WorldMap.event){ frame(4, 17, textWidth(hint) + 10, 11, 'u1'); text(hint, 9, 20, 'w'); }
  drawParty(4, 31);

  /* something happened on the road */
  const ev = WorldMap.event;
  if (ev){
    const lines = wrap(ev.text, 50), h = 52 + lines.length * 8;
    dim(); frame(82, 50, 220, h, 'u1');
    textCentre(ev.title, 192, 58, 'm2', 2);
    lines.forEach((l, n) => textCentre(l, 192, 76 + n * 8, 'w'));
    const bw = ev.buttons.length > 2 ? 68 : 100, total = ev.buttons.length * (bw + 4) - 4;
    ev.buttons.forEach((b, n) => {
      if (uiButton(192 - total / 2 + n * (bw + 4), 50 + h - 19, bw, b.label, { disabled:b.disabled, hot:n === 0 && !b.disabled })){ WorldMap.event = null; if (b.run) b.run(); }
    });
  }
};
