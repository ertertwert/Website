/* relics.js
   Three kinds of one-off find, to make the corners of the world worth walking to.

   1. RELICS. One named weapon, armour or headpiece lies hidden in each optional place, in a bundle at the
      spot furthest from the way in. The table is RELIC_SPOTS (which place holds which thing). It is put there
      the first time you walk in after this file existed, so it works in old saves too.
   2. BOOKS. One for each skill: read it (USE, in your pack, outside a fight) for +3 to that skill. They turn
      up in caches, coffers and the pedlar's pack (roadside.js).
   3. SHRINES. Seven secret spots on the world map, each of which tests one stat. Pass and you are changed
      for good. Fail and you can come back when you are more than you were (see the teachers in growth.js).
   Every number in this file is a (guess). */

/* ---------- 1. relics ---------- */
Object.assign(WEAPONS, {
  glassCutter:{weight:0.4, icon:'knife',   name:'GLASSCUTTER',        skill:'melee', ap:2, dmg:[8,13],  type:'physical', acc:20, range:1, crit:20, look:'knife'},
  sextonSpade:{weight:3,   icon:'hatchet', name:"THE SEXTON'S SPADE", skill:'melee', ap:3, dmg:[12,19], type:'physical', acc:15, range:1, crit:8,  look:'club'},
  lastWord:   {weight:1.2, icon:'gun',     name:'LAST WORD',          skill:'guns',  ap:3, dmg:[12,18], type:'physical', acc:20, range:8,  mag:6,  ammo:'rounds', crit:12, look:'revolver'},
  theIndex:   {weight:1.5, icon:'arc',     name:'THE INDEX',          skill:'relic', ap:3, dmg:[13,20], type:'burn',     acc:25, range:9,  mag:10, ammo:'cells',  crit:6,  look:'arc'},
  chiefsOwn:  {weight:4,   icon:'rifle',   name:"THE CHIEF'S OWN",    skill:'guns',  ap:4, dmg:[18,27], type:'physical', acc:25, range:12, mag:5,  ammo:'rounds', crit:10, look:'rifle'},
  starfall:   {weight:4,   icon:'lance',   name:'STARFALL',           skill:'relic', ap:5, dmg:[22,32], type:'burn',     acc:20, range:10, mag:4,  ammo:'cells',  crit:10, look:'rifle'},
  mawSplitter:{weight:6,   icon:'maul',    name:'MAWSPLITTER',        skill:'melee', ap:4, dmg:[20,32], type:'physical', acc:10, range:1, crit:10, look:'club'},
  lastNote:   {weight:1.5, icon:'arc',     name:'THE LAST NOTE',      skill:'relic', ap:3, dmg:[18,26], type:'burn',     acc:25, range:9,  mag:8,  ammo:'cells',  crit:12, look:'arc'},
  tideTurner: {weight:3,   icon:'blade',   name:'TIDE-TURNER',        skill:'melee', ap:3, dmg:[19,29], type:'physical', acc:25, range:1, crit:10, look:'club'}
});
Object.assign(ARMOURS, {
  tarCoat:     {icon:'coat',  name:'TARRED GREATCOAT',    physical:6,  burn:9,  evasion:2,  ward:5,  weight:6,  look:'coat'},
  furnacePlate:{icon:'plate', name:'FURNACE-HEART PLATE', physical:12, burn:12, evasion:-5, ward:5,  weight:15, look:'plate'},
  barrowShroud:{icon:'coat',  name:'THE BARROW SHROUD',   physical:4,  burn:4,  evasion:8,  ward:25, weight:2,  look:'coat'}
});
Object.assign(HEADS, {
  weepingVeil:  {name:'THE WEEPING VEIL',   physical:0, burn:2, evasion:3, ward:20, weight:0.2, look:'hood',    icon:'hood',    about:'WET TO THE TOUCH, ALWAYS. NOTHING UNCLEAN CAN FIND YOUR FACE THROUGH IT.'},
  carterHat:    {name:"THE LUCKY CARTER'S HAT", physical:1, burn:1, evasion:6, weight:0.3, look:'hat', icon:'hat',     about:'ITS OWNER WALKED AWAY FROM NINE AMBUSHES. THE TENTH WAS NOT THE HAT\'S FAULT.'},
  mirrorVisor:  {name:'MIRRORED VISOR',     physical:2, burn:4, evasion:2, ward:10, weight:0.8, look:'goggles', icon:'goggles', about:'GLASSFIELD GLASS, SILVERED. FIRE AND LIGHT SLIDE OFF IT.'},
  astronomerEye:{name:"THE ASTRONOMER'S EYE", physical:1, burn:1, evasion:6, ward:5, weight:0.5, look:'goggles', icon:'goggles', about:'ONE LENS FOR NEAR, ONE FOR VERY FAR. YOU SEE THE BLOW BEFORE IT IS THROWN.'},
  masterLens:   {name:"THE MASTER'S LENS",  physical:1, burn:3, evasion:4, ward:20, weight:0.5, look:'goggles', icon:'goggles', about:'THE FOREMAN GROUND THIS ONE FOR ITSELF. IT SHOWS WHERE A THING IS WEAK.'}
});
const RELIC_VALUES = { glassCutter:300, sextonSpade:350, lastWord:400, theIndex:600, chiefsOwn:700, starfall:1100, mawSplitter:1000, lastNote:1100, tideTurner:1300,
  tarCoat:500, furnacePlate:900, barrowShroud:900, weepingVeil:350, carterHat:250, mirrorVisor:500, astronomerEye:700, masterLens:1000 };
Object.assign(VALUES, RELIC_VALUES);
for (const table of [WEAPONS, ARMOURS, HEADS]) for (const id in RELIC_VALUES) if (table[id]) table[id].value = RELIC_VALUES[id];

/* place (the floor it lies on) : what lies there */
const RELIC_SPOTS = {
  barrow:      () => makeWeapon('glassCutter'),   cave:       () => makeHead('weepingVeil'),    crypt:   () => makeWeapon('sextonSpade'),
  reavers:     () => makeWeapon('lastWord'),      archive:    () => makeWeapon('theIndex'),     caravan: () => makeHead('carterHat'),
  tarworks:    () => makeArmour('tarCoat'),       glassfield: () => makeHead('mirrorVisor'),    hold:    () => makeWeapon('chiefsOwn'),
  foundry3:    () => makeArmour('furnacePlate'),  kingbarrow3:() => makeArmour('barrowShroud'), crater:  () => makeWeapon('starfall'),
  warren2:     () => makeWeapon('mawSplitter'),   obs3:       () => makeHead('astronomerEye'),  choir3:  () => makeWeapon('lastNote'),
  quarter2:    () => makeWeapon('tideTurner'),    works2:     () => makeHead('masterLens')
};
/* The open tile furthest from the hero that can still be walked to. */
function farthestTile(w){
  const start = { i:w.hero.i, j:w.hero.j }, seen = new Map([[start.i + ',' + start.j, 0]]), queue = [start];
  let best = null, bestFar = 0;
  while (queue.length){
    const at = queue.shift(), d = seen.get(at.i + ',' + at.j);
    if (d > bestFar && !objectAt(w, at.i, at.j) && !actorAt(w, at.i, at.j) && !w.containers.some(c => c.i === at.i && c.j === at.j)){ best = at; bestFar = d; }
    for (const [di, dj] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const i = at.i + di, j = at.j + dj;
      if (!isSolid(w, i, j) && !seen.has(i + ',' + j)){ seen.set(i + ',' + j, d + 1); queue.push({ i, j }); }
    }
  }
  return best;
}
/* Called whenever you walk into a place (see the end of this file). */
function plantRelic(w){
  const make = RELIC_SPOTS[w.area.id], flag = 'relic_' + w.area.id;
  if (!make || Game.flags[flag]) return;
  const at = farthestTile(w);
  if (!at) return;
  Game.flags[flag] = true;
  w.containers.push({ i:at.i, j:at.j, code:'p', name:'A BUNDLE IN OILCLOTH', items:[make()], dropped:true });
  w.statics.push({ i:at.i, j:at.j, type:OBJECT_TYPES.p, code:'p' });
}
{ const enter = enterArea;          // worldmap.js: every way into a place goes through enterArea
  enterArea = function(id, arrive){ enter(id, arrive); plantRelic(world); }; }

/* ---------- 2. books ---------- */
const BOOK_GAIN = 3, BOOK_VALUE = 300;
const BOOK_TITLES = { melee:'THE DRILL-YARD MANUAL', guns:'ON POWDER AND PATIENCE', relic:'OPERATING NOTES, PARTLY BURNED', throwing:'THE KNIFE-GAME BOOK',
  kindling:'A PRIMER OF FLAME', mending:'THE GREY SISTERS\' HANDBOOK', whisper:'WHAT THE DARK SAYS BACK', tinker:'ONE HUNDRED USEFUL JOINTS',
  machine:'SERVICE MANUAL, VOLUME NINE', medicine:'A FIELD SURGEON\'S DIARY', survival:'THE DROVER\'S ALMANAC', speech:'LETTERS TO A YOUNG REEVE',
  barter:'THE PEDLAR\'S ARITHMETIC', sneak:'A POACHER\'S CONFESSION', locks:'TUMBLERS AND THEIR TEMPERS' };
for (const s of SKILLS) STACKS['book_' + s.id] = { name:BOOK_TITLES[s.id], weight:0.5, icon:'ledger', value:BOOK_VALUE,
  use:{ skill:s.id, gain:BOOK_GAIN }, about:'A BOOK. READ IT (USE) FOR +' + BOOK_GAIN + ' ' + s.name + ', ONCE. IT FALLS APART AFTERWARDS.' };
for (const s of SKILLS) VALUES['book_' + s.id] = BOOK_VALUE;
const randomBook = () => makeStack('book_' + SKILLS[roll(0, SKILLS.length - 1)].id, 1);

/* ---------- 3. shrines ---------- */
/* near: roughly where on the map (the nearest open, empty ground to that cell is used). test: the stat and how much of it. */
const SHRINES = [
  { id:'anvil',  region:'reach', near:[18, 8],  name:'THE STANDING ANVIL', stat:'STR', need:7,
    text:'AN ANVIL THE SIZE OF A CART STANDS ALONE ON THE PLAIN, WITH A HAMMER LYING ACROSS IT THAT NO ONE HAS LIFTED IN A LIFETIME.',
    act:'LIFT THE HAMMER', win:'IT COMES UP. YOU BRING IT DOWN ONCE, AND THE RING OF IT GOES OUT ACROSS THE WHOLE REACH. YOUR ARMS WILL NOT FORGET THE WEIGHT.',
    lose:'IT DOES NOT MOVE. NOT EVEN A LITTLE. YOUR SHOULDER SAYS SO FOR THE REST OF THE DAY.', boon(ch){ ch.skills.melee = Math.min(SKILL_MAX, ch.skills.melee + 10); ch.baseMaxHp += 5; return 'MELEE +10, HEALTH +5.'; } },
  { id:'needle', region:'reach', near:[44, 12], name:"THE NEEDLE'S EYE", stat:'AGI', need:7,
    text:'TWO LEANING SLABS OF OLD-WORLD STONE, WITH A GAP BETWEEN THEM NO WIDER THAN A HAND AND SOMETHING BRIGHT ON THE FAR SIDE.',
    act:'GO THROUGH', win:'YOU TURN SIDEWAYS, BREATHE OUT, AND ARE THROUGH BEFORE THE STONE KNOWS IT. ON THE FAR SIDE: A DEAD THIEF, AND EVERYTHING THE THIEF KNEW, WRITTEN SMALL.',
    lose:'YOU GET AN ARM AND A SHOULDER IN AND THEN THINK BETTER OF IT, WHICH TAKES SOME SKIN.', boon(ch){ ch.skills.sneak = Math.min(SKILL_MAX, ch.skills.sneak + 10); ch.skills.locks = Math.min(SKILL_MAX, ch.skills.locks + 5); return 'SNEAK +10, LOCKS + TRAPS +5.'; } },
  { id:'wall',   region:'reach', near:[56, 24], name:'THE COUNTING WALL', stat:'INT', need:7,
    text:'A WALL OF SMALL BRASS WHEELS, THOUSANDS, EACH CUT WITH NUMBERS. SOME STILL TURN. IT IS WORKING SOMETHING OUT, VERY SLOWLY, AND IT HAS BEEN STUCK FOR A CENTURY.',
    act:'FINISH THE SUM', win:'YOU SEE IT: ONE WHEEL, SET WRONG BY SOME TIRED HAND. YOU TURN IT. THE WHOLE WALL RUNS LIKE WATER FOR A MINUTE, AND WHAT IT WAS WORKING OUT IS YOURS.',
    lose:'YOU FOLLOW IT FOR AN HOUR AND LOSE THE THREAD. THE WALL TICKS ON WITHOUT YOU.', boon(ch){ ch.skills.machine = Math.min(SKILL_MAX, ch.skills.machine + 10); ch.skills.tinker = Math.min(SKILL_MAX, ch.skills.tinker + 5); return 'MACHINE LORE +10, TINKERING +5.'; } },
  { id:'oak',    region:'reach', near:[30, 38], name:'THE BLOOD OAK', stat:'END', need:7,
    text:'ONE LIVING TREE ON A DEAD PLAIN, ITS SAP RUNNING RED DOWN THE BARK. THE OLD STORIES SAY THE SAP MAKES YOU STRONG, IF YOU ARE STRONG ENOUGH TO KEEP IT DOWN.',
    act:'DRINK THE SAP', win:'IT IS LIKE SWALLOWING A HOT COAL. YOU KEEP IT DOWN. BY MORNING YOUR OLD SCARS HAVE GONE HARD AS HORN.',
    lose:'YOU ARE SICK FOR AN HOUR. THE TREE DOES NOT SEEM TO MIND.', boon(ch){ ch.baseMaxHp += 12; return 'HEALTH +12.'; } },
  { id:'well',   region:'reach', near:[78, 30], name:'THE HUNGRY WELL', stat:'LCK', need:6,
    text:'A DRY WELL WITH COINS ROUND ITS LIP, LEFT BY PEOPLE WHO WANTED SOMETHING. THE STORIES SAY IT PAYS BACK THE LUCKY AND KEEPS THE REST.',
    act:'LEAN IN AND REACH', win:'YOUR HAND CLOSES ON A PURSE SOMEBODY DROPPED A HUNDRED YEARS AGO. THEN ON ANOTHER.',
    lose:'YOUR HAND CLOSES ON NOTHING, AND SOMETHING DOWN THERE CLOSES ON YOUR HAND, BRIEFLY.', boon(ch){ setStack(ch, 'coin', coinOf(ch) + coinGain(800)); ch.skills.barter = Math.min(SKILL_MAX, ch.skills.barter + 5); return coinGain(800) + ' COIN, BARTER +5.'; } },
  { id:'organ',  region:'shore', near:[36, 9], name:'THE DROWNED ORGAN', stat:'CHA', need:7,
    text:'THE PIPES OF A CHAPEL ORGAN STAND OUT OF THE MARSH, AND THE WIND PLAYS THEM BADLY. THE FEN-FOLK SAY IT WILL ANSWER A VOICE IT LIKES.',
    act:'SING TO IT', win:'YOU GIVE IT ONE LINE OF AN OLD ROAD SONG. EVERY PIPE TAKES IT UP AND GIVES IT BACK BETTER. YOU WILL NEVER BE SHORT OF A WORD AGAIN.',
    lose:'IT ANSWERS WITH ONE LONG FLAT NOTE. YOU HAVE BEEN REVIEWED.', boon(ch){ ch.skills.speech = Math.min(SKILL_MAX, ch.skills.speech + 10); ch.skills.barter = Math.min(SKILL_MAX, ch.skills.barter + 5); return 'SPEECH +10, BARTER +5.'; } },
  { id:'chair',  region:'shore', near:[20, 36], name:"THE WATCHER'S CHAIR", stat:'PER', need:7,
    text:'A STONE SEAT CUT INTO THE HILLTOP, FACING THE SEA, WITH LINES SCORED IN THE ARMS FOR EVERY HEADLAND. A COAST-WATCHER SAT HERE FOR FORTY YEARS.',
    act:'SIT AND WATCH', win:'YOU SIT UNTIL YOU SEE IT THE WAY THE WATCHER DID: EVERY ROOF, EVERY SMOKE, EVERY PATH. YOU MARK IT ALL DOWN.',
    lose:'FOG, AND MORE FOG. WHATEVER THE WATCHER SAW FROM HERE, YOU CANNOT.', boon(ch){ for (const l of SHORE_PLACES) Game.known[l.id] = true; ch.skills.guns = Math.min(SKILL_MAX, ch.skills.guns + 5); ch.skills.survival = Math.min(SKILL_MAX, ch.skills.survival + 5); return 'EVERY PLACE ON THE SHORE IS MARKED. GUNS +5, SURVIVAL +5.'; } }
];
/* The nearest open, empty, off-road ground to a cell of a map, looking further and further out. */
function shrineCell(region, [x0, y0]){
  const rows = REGIONS[region].rows, places = REGIONS[region].places;
  for (let r = 0; r < 12; r++) for (let y = y0 - r; y <= y0 + r; y++) for (let x = x0 - r; x <= x0 + r; x++){
    const land = (rows[y] || '')[x];
    if (!land || land === '=' || (TERRAIN[land] || {}).blocked) continue;
    if (places.some(l => Math.max(Math.abs(l.x - x), Math.abs(l.y - y)) < 3)) continue;
    return { x, y };
  }
  return null;
}
for (const s of SHRINES){
  const at = shrineCell(s.region, s.near);
  if (!at) continue;
  REGIONS[s.region].places.push({ id:s.id, x:at.x, y:at.y, name:s.name, icon:'stone', event:s.id, hidden:true });
  SITE_EVENTS[s.id] = ch => {
    const flag = 'shrine_' + s.id;
    if (Game.flags[flag]){ showEvent(s.name, 'IT HAS GIVEN YOU WHAT IT HAD. IT IS ONLY A PLACE NOW.', [{ label:'OK' }]); return; }
    showEvent(s.name, s.text + ' (THIS WANTS ' + STATS[s.stat].name + ' ' + s.need + '. YOURS IS ' + ch.stats[s.stat] + '.)', [
      { label:s.act, run(){
          Game.clock += 60;
          if (ch.stats[s.stat] < s.need){ ch.hp = Math.max(1, ch.hp - 5); showEvent(s.name, s.lose + ' -5 HEALTH. COME BACK WHEN YOU ARE MORE THAN YOU ARE.', [{ label:'OK' }]); return; }
          Game.flags[flag] = true;
          const gain = s.boon(ch); addBlight(ch, 0); refreshCharacter(ch); checkSpells(ch); playSound('heal');
          const up = grantXp(ch, 200);
          showEvent(s.name, s.win + ' ' + gain + ' +200 XP.' + (up ? ' YOU REACH LEVEL ' + ch.level + '!' : ''), [{ label:'OK' }]);
        } },
      { label:'LEAVE IT' }]);
  };
}
