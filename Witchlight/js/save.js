/* save.js
   Saving and loading. A save is one piece of text (JSON) kept in the
   browser's own storage under a slot number, so saves stay on this computer
   and in this browser. There are six slots.
   Top: turning the running game into plain data and back.
   Middle: reading and writing slots. Bottom: the save panel. */

const SAVE_SLOTS = 6, SAVE_KEY = 'witchlight-save-', SAVE_VERSION = 1;

/* ---------- game to plain data ---------- */
/* Items point at entries in the data tables (a weapon's "def" IS the entry in
   WEAPONS). Text cannot hold a pointer, so on the way out each one becomes a
   note like {$def:'WEAPONS.rifle'}, and on the way in the note is swapped
   back for the real entry. That also means a save never holds old numbers:
   change a weapon's damage in data.js and loaded games get the new value. */
const DEF_TABLES = { WEAPONS, ARMOURS, HEADS, SPELLS };
function defName(value){
  for (const table in DEF_TABLES) for (const id in DEF_TABLES[table]) if (DEF_TABLES[table][id] === value) return table + '.' + id;
  return ORIGINS.includes(value) ? 'ORIGINS.' + value.id : null;
}
function defFromName(name){
  const [table, id] = name.split('.');
  return table === 'ORIGINS' ? ORIGINS.find(o => o.id === id) : DEF_TABLES[table][id];
}
const toText = data => JSON.stringify(data, (key, value) => {
  const name = value && typeof value === 'object' ? defName(value) : null;
  return name ? { $def:name } : value; });
const fromText = textIn => JSON.parse(textIn, (key, value) => value && typeof value === 'object' && value.$def ? defFromName(value.$def) : value);

const enemyId = def => Object.keys(ENEMIES).find(id => ENEMIES[id] === def);
/* What has changed in a place since it was first built: who is alive and where, and what the containers hold. */
function packWorld(w){
  return {
    enemies: w.enemies.map(e => ({ id:enemyId(e.def), i:e.i, j:e.j, hp:e.hp, maxHp:e.maxHp, alive:e.alive })),
    clearedAt: w.clearedAt ?? null, restocks: w.restocks || 0,                // for places that fill up again (worldmap.js)
    npcs: w.npcs.map(n => ({ id:n.id, i:n.i, j:n.j })),
    containers: w.containers.map(c => ({ i:c.i, j:c.j, code:c.code, name:c.name, items:c.items, lock:c.lock || 0, trap:c.trap || 0, machine:c.machine || 0, dropped:!!c.dropped }))
  };
}
/* Build the place fresh from its map, then put back what the save remembers. */
function unpackWorld(data, area){
  const w = newWorld(Game.hero, area, Game.clock);
  w.log = [];
  w.enemies = data.enemies.map(e => { const made = newEnemy(ENEMIES[e.id], e.i, e.j); return Object.assign(made, { hp:e.hp, maxHp:e.maxHp || made.maxHp, alive:e.alive }); });
  /* a save from before places filled up again: an emptied place starts its count from now */
  w.restocks = data.restocks || 0;
  w.clearedAt = data.clearedAt ?? (w.enemies.length && !w.enemies.some(e => e.alive) ? Game.clock : null);
  const mapped = w.npcs;                           // the people the map puts here today
  w.npcs = data.npcs.map(n => newNpc(n.id, n.i, n.j));
  /* someone who moved into town after this save was made is kept, like the containers below */
  /* (companions are left out: when one is missing from a save it is because they are walking with you) */
  for (const n of mapped) if (!COMPANIONS[n.id] && !w.npcs.some(o => o.id === n.id)) w.npcs.push(n);
  const fresh = w.containers;                      // as the map builds them today
  w.containers = data.containers;
  /* a container added to the map after this save was made (your strongbox, say) is kept */
  for (const c of fresh) if (!containerAt(w, c.i, c.j)) w.containers.push(c);
  for (const c of w.containers) if (c.dropped) w.statics.push({ i:c.i, j:c.j, type:OBJECT_TYPES.p, code:'p' });
  w.allies = []; w.actors = [w.hero, ...w.enemies, ...w.npcs];
  return w;
}
function packGame(){
  const w = world, inPlace = App.screen === 'play', temp = w.area.temporary;
  return {
    hero:Game.hero, clock: inPlace ? w.clock : Game.clock, pos:Game.pos, known:Game.known, shops:Game.shops, quests:Game.quests,
    learned:Game.learned, flags:Game.flags, kills:Game.kills, encounters:Game.encounters,
    hard:!!Game.hard, permadeath:!!Game.permadeath, spellBlight:!!Game.spellBlight, plus:Game.plus || 0, region:Game.region,
    party: Game.party.map(a => ({ id:a.id, hp:a.hp })),                      // companions are rebuilt from COMPANIONS on loading
    areas: Object.fromEntries(Object.keys(Game.areas).map(id => [id, packWorld(Game.areas[id])])),
    screen: App.screen,
    /* where you are standing. A random-encounter map is not in AREAS, so its whole map is saved with it. */
    here: { id: temp ? null : w.area.id, log: w.log.slice(-6),
      road: temp && inPlace ? { area:{ id:w.area.id, name:w.area.name, ground:w.area.ground, objects:w.area.objects }, world:packWorld(w) } : null }
  };
}
function unpackGame(g, slot){
  tweens.length = 0;                               // drop any animation still running in the game being replaced
  const hero = g.hero, at = { i:hero.i, j:hero.j, facing:hero.facing };
  Game.plus = g.plus || 0;
  useRegion(g.region);             // worldmap.js: which map you are on. A save from before there were two is on the first.
  Game.hard = !!g.hard; Game.permadeath = !!g.permadeath;
  Game.spellBlight = g.spellBlight ?? Settings.spellBlight;      // a game saved while Spell Blight was still an options switch keeps whatever that switch was set to
           // before any enemy is rebuilt: hard mode changes them. Older saves have neither.
  Object.assign(Game, { hero, clock:g.clock, pos:g.pos, areas:{}, known:g.known, shops:g.shops, quests:g.quests, learned:g.learned,
    party:[], flags:g.flags, kills:g.kills, encounters:g.encounters, slot });
  Game.party = g.party.map(p => { const a = newAlly(p.id); scaleAlly(a, hero.level); a.hp = Math.max(1, Math.min(a.maxHp, p.hp)); return a; });
  refreshCharacter(hero);
  world = null;
  for (const id in g.areas) if (AREAS[id]) Game.areas[id] = unpackWorld(g.areas[id], AREAS[id]);
  if (g.here.road){
    const area = { ...g.here.road.area, temporary:true, loot:{ c:{ name:'ABANDONED CRATE', items:() => [] } } };
    unbake(area.id);
    world = unpackWorld(g.here.road.world, area);
  } else world = Game.areas[g.here.id] || Game.areas.ruin || Object.values(Game.areas)[0];
  world.log = g.here.log; world.clock = g.clock;
  App.screen = g.screen; App.overlay = null;
  if (App.screen === 'play'){
    Object.assign(hero, { i:at.i, j:at.j, x:at.i, y:at.j, facing:at.facing });
    placeAllies(world);
  }
  Object.assign(WorldMap, { busy:false, event:null, x:g.pos.x, y:g.pos.y, hover:null, look:{ x:0, y:0 } });
  Pack.selected = null; Pack.menu = null; Pack.page = 0;
  announceSpells(learnSpells(hero));      // rules.js: a hero saved before spells were learned by level catches up now
  trustOldSave();                  // gossip.js: shopkeepers you already know stay friendly
  beginStory();                    // story.js: a game saved before the main quest existed gets the dream now
}

/* ---------- slots ---------- */
/* Why the game cannot be saved right now, or null. */
function saveBlocker(){
  if (App.screen !== 'play' && App.screen !== 'worldmap') return 'NO GAME RUNNING';
  if (!Game.hero || !Game.hero.alive || world.result === 'dead') return 'YOU ARE DEAD';
  if (App.screen === 'play' && world.mode !== 'explore') return 'NOT IN A FIGHT';
  if (world.busy || WorldMap.busy || (App.screen === 'worldmap' && WorldMap.event)) return 'NOT RIGHT NOW';
  return null;
}
/* The line shown for a save in the list. */
function saveLabel(){
  const ch = Game.hero, clock = App.screen === 'play' ? world.clock : Game.clock, here = locationAt(Game.pos.x, Game.pos.y);
  return { name:ch.name, level:ch.level, origin:ch.origin.name + (Game.plus ? ', NEW GAME PLUS' + (Game.plus > 1 ? ' ' + Game.plus : '') : ''), day:(clock / 1440 | 0) + 1, time:clockText(clock),
    place: App.screen === 'play' ? world.area.name : here ? 'OUTSIDE ' + here.name : WORLD_NAME };
}
/* Storage can be switched off or full, so every use is wrapped: the game must keep running without it. */
function writeSlot(slot){
  try {
    localStorage.setItem(SAVE_KEY + slot, toText({ version:SAVE_VERSION, label:saveLabel(), game:packGame() }));
    Game.slot = slot; playSound('save'); return true;
  } catch (e) { return false; }
}
function readSlot(slot){
  try {
    const data = fromText(localStorage.getItem(SAVE_KEY + slot) || 'null');
    return data && data.version === SAVE_VERSION ? data : null;
  } catch (e) { return null; }
}
function deleteSlot(slot){
  try { localStorage.removeItem(SAVE_KEY + slot); } catch (e) {}
  if (Game.slot === slot) Game.slot = null;
}
const slotLabels = () => Array.from({ length:SAVE_SLOTS }, (_, n) => { const data = readSlot(n + 1); return data ? data.label : null; });
const anySaves = () => slotLabels().some(Boolean);
function loadSlot(slot){
  const data = readSlot(slot);
  if (!data) return false;
  try { unpackGame(data.game, slot); } catch (e) { console.error(e); return false; }
  toast('LOADED SLOT ' + slot);
  return true;
}
/* Ctrl+S: save into the slot this game is using. A game with no slot yet takes the first empty one. */
function quickSave(){
  const why = saveBlocker();
  if (why){ toast('CANNOT SAVE: ' + why); return; }
  let slot = Game.slot;
  if (!slot){
    slot = slotLabels().findIndex(l => !l) + 1;
    if (!slot){ openSaves(); toast('EVERY SLOT IS FULL: PICK ONE TO OVERWRITE'); return; }
  }
  toast(writeSlot(slot) ? 'SAVED TO SLOT ' + slot : 'COULD NOT SAVE: THE BROWSER REFUSED');
}

/* ---------- the save panel ---------- */
const Saves = { labels:[], sure:null };            // sure: the button waiting for a second click, like 'load3'
function openSaves(){ Saves.labels = slotLabels(); Saves.sure = null; App.overlay = 'saves'; }
Overlays.saves = function(){
  const why = saveBlocker(), playing = App.screen === 'play' || App.screen === 'worldmap';
  dim(); frame(8, 8, 368, 200, 'u1');
  text('SAVED GAMES', 16, 14, 'b3'); textRight('CTRL+S QUICK SAVES', 368, 14, 'c3');
  /* a line too long for the room left of the buttons is cut short and ends in two dots */
  const fit = (s, wide) => { if (textWidth(s) <= wide) return s; while (s.length && textWidth(s + '..') > wide) s = s.slice(0, -1); return s.trimEnd() + '..'; };
  /* a risky button asks to be clicked twice */
  const twice = (id, x, y, w, label, opts) => {
    const armed = Saves.sure === id;
    if (!uiButton(x, y, w, armed ? 'SURE?' : label, { ...opts, hot: armed || (opts && opts.hot) })) return false;
    if (armed || !opts.ask){ Saves.sure = null; return true; }
    Saves.sure = id; return false;
  };
  for (let slot = 1; slot <= SAVE_SLOTS; slot++){
    const y = 26 + (slot - 1) * 26, label = Saves.labels[slot - 1], current = playing && Game.slot === slot;
    rect(14, y, 356, 24, current ? 'u3' : 'u2');
    text(String(slot), 19, y + 9, current ? 'm2' : 'c3', 1);
    if (label){
      text(fit(label.name + ' - LEVEL ' + label.level + ' ' + label.origin, 230), 30, y + 4, current ? 'm3' : 'w');
      text(fit('DAY ' + label.day + ' ' + label.time + ' - ' + label.place, 230), 30, y + 14, 'c3');
    } else text('EMPTY', 30, y + 9, 'u3');
    if (twice('save' + slot, 266, y + 5, 30, 'SAVE', { disabled: !!why, ask: !!label && !current })){
      if (!writeSlot(slot)) toast('COULD NOT SAVE: THE BROWSER REFUSED'); else toast('SAVED TO SLOT ' + slot);
      Saves.labels = slotLabels();
    }
    if (twice('load' + slot, 298, y + 5, 30, 'LOAD', { disabled: !label, ask: playing && !why })){
      if (loadSlot(slot)) return; else toast('THAT SAVE COULD NOT BE READ');
    }
    if (twice('del' + slot, 330, y + 5, 36, 'DELETE', { disabled: !label, ask:true })){ deleteSlot(slot); Saves.labels = slotLabels(); }
    Title.saves = Saves.labels.some(Boolean);
  }
  text(playing && why ? 'CANNOT SAVE: ' + why + '.' : 'SAVES ARE KEPT BY THIS BROWSER, ON THIS COMPUTER.', 16, 190, 'c3');
  if (uiButton(324, 186, 44, 'CLOSE')) App.overlay = null;
};
