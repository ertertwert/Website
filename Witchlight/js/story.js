/* story.js
   The main quest: THE LAMP THAT CALLS. It starts with the game. The hero has
   dreamed all year of a green valley and a lamp that never goes out, and sets
   out to find it. The trail runs:
     1. ask about the dream in Lastlight (Brother Ashlock knows the name)
     2. Nan Thistle, who walked the pilgrim road once, tells you what it takes
     3. three LAMP SHARDS, one at the bottom of each far deep place (far.js)
     4. the Last Door in the far south-east opens to the three shards
     5. the Lampwright in the Still Green, and a choice
     6. one last fight, and the ending (both in ending.js)
   Many townsfolk can be asked about the lamp: see lampOption() in town.js.
   What has happened so far is kept in Game.flags (lampHeard, lampThistle,
   doorOpen, lampEnd) and in how many shards you carry. */

const VISION = 'YOU WAKE BY THE DEAD OBELISK WITH THE DREAM STILL ON YOU, THE SAME ONE AS EVERY NIGHT THIS YEAR. A VALLEY WHERE THE GRASS IS GREEN. A LAMP AS TALL AS A TREE, BURNING WITH A LIGHT THAT DOES NOT FLICKER. AND A VOICE, PATIENT AS STONE: COME. THE LAMP IS GUTTERING. COME AND KEEP IT LIT.';
const VISION_2 = 'NOBODY ON THE ROAD HAS EVER SEEN A GREEN VALLEY. BUT THE WITCHLAMPS OF LASTLIGHT BURN WITH THAT SAME STEADY LIGHT. SOMEONE THERE MUST KNOW WHERE IT COMES FROM.';
const SHARDS_NEEDED = 3;
const shards = () => stackCount(Game.hero, 'lampShard');

QUESTS.lamp = { name:'THE LAMP THAT CALLS', giver:'YOUR DREAM',
  goal(){
    const f = Game.flags;
    if (f.doorOpen) return 'THE LAST DOOR IS OPEN. SPEAK TO THE LAMPWRIGHT UNDER THE FIRST LAMP, IN THE STILL GREEN.';
    if (shards() >= SHARDS_NEEDED) return 'YOU CARRY ALL THREE LAMP SHARDS. TAKE THEM TO THE LAST DOOR, IN THE HILLS AT THE FAR SOUTH-EAST CORNER OF THE WORLD.';
    if (f.lampThistle || shards()) return 'THE LAST DOOR OPENS ONLY TO THE LAMP\'S OWN GLASS. FIND THE THREE LAMP SHARDS: ' + shards() + ' OF ' + SHARDS_NEEDED
      + '. ONE LIES AT THE BOTTOM OF THE ASHMAW WARREN (FAR NORTH-EAST), ONE IN THE DROWNED OBSERVATORY (SOUTH-EAST ON THE DRY SEA), ONE IN THE GLASS CHOIR (FAR SOUTH-WEST). WAYREST, EAST OF THE REAVER HOLD, IS THE LAST SAFE BED.';
    if (f.lampHeard) return 'BROTHER ASHLOCK CALLS IT THE FIRST LAMP. NAN THISTLE WALKED THE PILGRIM ROAD TO IT ONCE. FIND HER HOLLOW IN THE DEAD WOODS, WEST OF LASTLIGHT.';
    return 'ASK THE PEOPLE OF LASTLIGHT, EAST ALONG THE OLD ROAD, ABOUT THE LAMP IN YOUR DREAM. ANYONE WHO KNOWS THE OLD STORIES MIGHT HELP.';
  },
  ready:() => !!Game.flags.lampEnd,
  take:{ lampShard:SHARDS_NEEDED },
  reward:{ xp:2000 } };

/* A side job from Wayrest. Counts every ashmaw you have ever killed, the brood mother too. */
const mawsKilled = () => (Game.kills.ashmaw || 0) + (Game.kills.broodMother || 0);
QUESTS.maws = { name:'THE ASHMAW BOUNTY', giver:'QUARTERMASTER DASK',
  goal:() => mawsKilled() >= 2 ? 'RETURN TO QUARTERMASTER DASK IN WAYREST.' : 'KILL ASHMAWS. ONE SLEEPS IN THE SKYFALL CRATER, MORE BREED IN THE WARREN: ' + mawsKilled() + ' OF 2.',
  ready:() => mawsKilled() >= 2,
  reward:{ coin:300, xp:400 } };

/* The dream, shown when a game begins (and once to a saved game from before the quest existed). */
function beginStory(){
  if (Game.quests.lamp) return;
  startQuest('lamp');
  App.overlay = 'vision';
}
Overlays.vision = function(){
  const again = Game.plus > 0;                     // new game plus (plus.js) has its own words
  const a = wrap(again ? VISION_PLUS : VISION, 62), b = wrap(again ? plusNote() : VISION_2, 62), h = 56 + (a.length + b.length) * 8;
  const y = Math.max(6, 100 - (h >> 1));
  dim(); frame(52, y, 280, h, 'u1');
  textCentre(again ? 'THE DREAM, AGAIN' : 'THE DREAM', 192, y + 9, 'm2', 2);
  a.forEach((l, n) => text(l, 64, y + 28 + n * 8, 'w'));
  b.forEach((l, n) => text(l, 64, y + 34 + (a.length + n) * 8, 'c4'));
  if (uiButton(152, y + h - 19, 80, 'TAKE THE ROAD', { hot:true })) App.overlay = null;
};

/* A talk option for anyone who knows something about the lamp. reply is what they say
   (text, or a function for words that change); effect() runs first, to mark the map or move the quest on. */
function lampOption(reply, effect){
  return { label:'DO YOU KNOW OF A LAMP THAT NEVER GOES OUT?', show:() => questOpen('lamp') && !Game.flags.doorOpen,
    run(w){ if (effect) effect(w); return typeof reply === 'function' ? reply(w) : reply; } };
}
function markPlaces(...ids){ for (const id of ids) Game.known[id] = true; }

/* ---------- the Last Door, and a cairn on the way ---------- */
Object.assign(SITE_EVENTS, {
  door(ch){
    const n = shards(), enter = { label:'GO THROUGH', run(){ Game.flags.doorOpen = true; enterArea('green'); } };
    if (Game.flags.doorOpen) showEvent('THE LAST DOOR', 'THE DOOR STANDS OPEN. BEYOND IT THE AIR SMELLS OF RAIN.', [enter, { label:'NOT YET' }]);
    else if (n >= SHARDS_NEEDED){ playSound('quest'); showEvent('THE LAST DOOR', 'A SLAB OF BLACK GLASS FILLS THE ONLY GAP IN THE HILLS. IT HAS THREE HOLLOWS, EACH THE SHAPE OF A SHARD. AS YOU COME NEAR, THE THREE YOU CARRY GROW WARM, AND THE SLAB SWINGS INWARD WITHOUT A SOUND.', [enter, { label:'NOT YET' }]); }
    else showEvent('THE LAST DOOR', 'A SLAB OF BLACK GLASS FILLS THE ONLY GAP IN THE HILLS. IT HAS THREE HOLLOWS, EACH THE SHAPE OF A SHARD OF LAMP GLASS. YOU CARRY ' + n + ' OF ' + SHARDS_NEEDED + '. IT DOES NOT MOVE. THROUGH IT, VERY FAINTLY, YOU CAN SEE GREEN.', [{ label:'TURN BACK' }]);
  },
  /* a one-time gift for anyone who walks this far */
  cairn(ch){
    if (Game.flags.cairn){ showEvent("THE PILGRIMS' CAIRN", 'THE STONES ARE AS YOU LEFT THEM. YOU ADD ONE MORE, AS IS THE CUSTOM.', [{ label:'OK' }]); return; }
    showEvent("THE PILGRIMS' CAIRN", 'A HEAP OF STONES TALLER THAN YOU, EACH SCRATCHED WITH A NAME. EVERY PILGRIM WHO GOT THIS FAR LEFT ONE, AND LEFT SOMETHING UNDER IT FOR WHOEVER CAME NEXT.', [
      { label:'LOOK BENEATH', run(){
          Game.flags.cairn = true; markPlaces('door');
          const found = thinPurse([makeStack('tonic', 3), makeStack('salve', 3), makeStack('cells', 2), makeStack('coin', 150)]);
          for (const item of found) takeItem(ch, item);
          const up = grantXp(ch, 150);
          showEvent('LEFT FOR YOU', 'UNDER THE STONES: ' + found.map(itemName).join(', ') + '. AND A SCRAP OF HIDE WITH A MAP BURNED INTO IT: THE HILLS IN THE FAR SOUTH-EAST, AND ONE GAP IN THEM. +150 XP.' + (up ? ' YOU REACH LEVEL ' + ch.level + '!' : ''), [{ label:'OK' }]);
        } },
      { label:'WALK ON' }]);
  }
});

/* ---------- the end of the road ---------- */
/* Mend the lamp: the Blight can no longer take hold in you, and you are given the keeper's mantle.
   Take its light: your three magic skills leap, and nothing else in the world gets better. (guess) */
function endStory(w, how){
  const ch = w.hero;
  Game.flags.lampEnd = how;
  if (how === 'lit'){ addBlight(ch, -ch.blight); takeItem(ch, makeArmour('lampMantle')); }
  else for (const id of ['kindling', 'mending', 'whisper']) ch.skills[id] = Math.min(SKILL_MAX, ch.skills[id] + 25);
  checkSpells(ch);
  ch.hp = ch.maxHp; ch.focus = ch.maxFocus;
  const paid = completeQuest('lamp');
  /* daylight is unlocked from here on (lightFree() in palette.js). Mending the lamp also turns it on, once,
     if the option was still at night: it can be set back in the options. (guess) */
  if (how === 'lit' && Settings.light === 'night'){ Settings.light = 'auto'; saveSettings(); }
  /* the story of it is told by the ending pages (ending.js); this is only the list of what you gained */
  return (how === 'lit' ? 'THE KEEPER\'S MANTLE IS YOURS, AND THE BLIGHT CANNOT TAKE HOLD IN YOU AGAIN. ' : 'KINDLING, MENDING AND WHISPERING +25. ') + paid
    + (how === 'lit' ? ' DAYLIGHT RETURNS TO THE WORLD.' : '') + ' THE LIGHT OPTION IS UNLOCKED.';
}
