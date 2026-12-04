/* data.js
   The game's content as plain tables: stats, skills, weapons, armour, spells,
   origins and enemies. Numbers come from the Core Rules doc. Adding content
   later (a new weapon, a new origin) should only need a new entry here. */

const STAT_KEYS = ['STR','PER','END','CHA','INT','AGI','LCK'];
const STATS = {
  STR:{name:'STRENGTH',    icon:'S', feeds:'CARRY WEIGHT, MELEE DAMAGE',
       about:'CARRY WEIGHT (10 + 5 PER POINT), MELEE DAMAGE (STRENGTH - 5) AND THE STRENGTH SOME HEAVY WEAPONS DEMAND.'},
  PER:{name:'PERCEPTION',  icon:'P', feeds:'INITIATIVE, SIGHT, AIM WITH GUNS',
       about:'INITIATIVE, SIGHT RANGE (6 + PERCEPTION), AND THE MAIN STAT FOR GUNS, RELIC WEAPONS AND LOCKS.'},
  END:{name:'ENDURANCE',   icon:'E', feeds:'HEALTH, RESISTANCES',
       about:'HEALTH (20 + 6 PER POINT), HEALTH GAINED PER LEVEL, AND RESISTANCE TO TOXIN, BLIGHT AND MAGIC.'},
  CHA:{name:'CHARISMA',    icon:'C', feeds:'PRICES, COMPANIONS, TALK',
       about:'MERCHANT PRICES, HOW MANY COMPANIONS WILL FOLLOW YOU, AND THE MAIN STAT FOR SPEECH, BARTER AND WHISPERING.'},
  INT:{name:'INTELLIGENCE',icon:'I', feeds:'SKILL POINTS, FOCUS FOR SPELLS',
       about:'SKILL POINTS PER LEVEL (5 + INTELLIGENCE), MAX FOCUS (10 + 4 PER POINT) AND HOW FAST FOCUS RETURNS.'},
  AGI:{name:'AGILITY',     icon:'A', feeds:'ACTION POINTS, EVASION',
       about:'ACTION POINTS (6 + HALF AGILITY), EVASION (2 PER POINT) AND INITIATIVE.'},
  LCK:{name:'LUCK',        icon:'L', feeds:'CRITICAL HITS AND LUCKY DODGES',
       about:'CRITICAL HIT CHANCE AND LUCKY DODGE CHANCE, 1% PER POINT EACH. LATER ALSO LOOT AND RANDOM ENCOUNTERS.'}
};

/* Every skill starts at 15 + 3 x main stat + second stat. */
const SKILLS = [
  {id:'melee',    name:'MELEE',         group:'COMBAT',  main:'STR', second:'AGI', what:'BLADES, CLUBS AND BARE HANDS'},
  {id:'guns',     name:'GUNS',          group:'COMBAT',  main:'PER', second:'AGI', what:'REVOLVERS, RIFLES, SHOTGUNS'},
  {id:'relic',    name:'RELIC WEAPONS', group:'COMBAT',  main:'PER', second:'INT', what:'OLD-WORLD ENERGY WEAPONS'},
  {id:'throwing', name:'THROWING',      group:'COMBAT',  main:'AGI', second:'STR', what:'KNIVES, GRENADES, FLASKS'},
  {id:'kindling', name:'KINDLING',      group:'MAGIC',   main:'INT', second:'PER', what:'FIRE, LIGHTNING, FORCE',     spell:'cinderBolt'},
  {id:'mending',  name:'MENDING',       group:'MAGIC',   main:'INT', second:'END', what:'HEALING AND WARDS',          spell:'knitFlesh'},
  {id:'whisper',  name:'WHISPERING',    group:'MAGIC',   main:'CHA', second:'LCK', what:'MIND AND SPIRIT MAGIC',      spell:'dread'},
  {id:'tinker',   name:'TINKERING',     group:'CRAFT',   main:'INT', second:'AGI', what:'CRAFT, SALVAGE, TUNE GEAR'},
  {id:'machine',  name:'MACHINE LORE',  group:'CRAFT',   main:'INT', second:'PER', what:'TERMINALS AND ROBOTS'},
  {id:'medicine', name:'MEDICINE',      group:'CRAFT',   main:'INT', second:'PER', what:'HEAL WITH SUPPLIES'},
  {id:'survival', name:'SURVIVAL',      group:'CRAFT',   main:'END', second:'PER', what:'FORAGE, TRAVEL, TRACK'},
  {id:'speech',   name:'SPEECH',        group:'SOCIAL',  main:'CHA', second:'INT', what:'PERSUADE, LIE, THREATEN'},
  {id:'barter',   name:'BARTER',        group:'SOCIAL',  main:'CHA', second:'PER', what:'BETTER PRICES'},
  {id:'sneak',    name:'SNEAK',         group:'ROGUERY', main:'AGI', second:'PER', what:'MOVE UNSEEN, AMBUSH'},
  {id:'locks',    name:'LOCKS + TRAPS', group:'ROGUERY', main:'PER', second:'AGI', what:'PICK LOCKS, DISARM TRAPS'}
];
const SKILL_BY_ID = Object.fromEntries(SKILLS.map(s => [s.id, s]));

/* range 1 = melee. mag = shots before a reload. thrown weapons use a count.
   look = which weapon picture the hero sprite shows. */
const WEAPONS = {
  fists:    {weight:0, icon:null, name:'FISTS',          skill:'melee',    ap:3, dmg:[1,4],   type:'physical', acc:20, range:1, look:'none'},
  knife:    {weight:0.5, icon:'knife', name:'KNIFE',          skill:'melee',    ap:3, dmg:[3,7],   type:'physical', acc:20, range:1, crit:5, look:'knife'},
  club:     {weight:3, icon:'club', name:'IRON CLUB',      skill:'melee',    ap:4, dmg:[7,13],  type:'physical', acc:10, range:1, str:5, look:'club'},
  revolver: {weight:1.5, icon:'gun', name:'REVOLVER',       skill:'guns',     ap:4, dmg:[8,14],  type:'physical', acc:15, range:8, mag:6, ammo:'rounds', look:'revolver'},
  rifle:    {weight:4, icon:'rifle', name:'LONG RIFLE',     skill:'guns',     ap:5, dmg:[12,20], type:'physical', acc:20, range:14, mag:5, ammo:'rounds', str:5, look:'rifle'},
  arcPistol:{weight:2, icon:'arc', name:'ARC PISTOL',     skill:'relic',    ap:4, dmg:[9,15],  type:'burn',     acc:15, range:8, mag:10, ammo:'cells', look:'arc'},
  sabre:    {weight:2, icon:'knife', name:'GRAVE SABRE',    skill:'melee',    ap:3, dmg:[8,13],  type:'physical', acc:15, range:1, crit:5, look:'knife'},
  carbine:  {weight:3, icon:'rifle', name:"REEVE'S CARBINE", skill:'guns',     ap:4, dmg:[10,17], type:'physical', acc:20, range:10, mag:8, ammo:'rounds', look:'rifle'},
  throwKnife:{weight:0.3, icon:'knife', name:'THROWING KNIFE',skill:'throwing', ap:3, dmg:[4,8],   type:'physical', acc:15, range:5, thrown:true, look:'knife'},
  /* Everything below is (guess). breaks: a thrown thing that is used up, not picked up again after the fight. */
  hatchet:  {weight:1.5, icon:'hatchet', name:'HATCHET',        skill:'melee',    ap:3, dmg:[6,11],  type:'physical', acc:15, range:1, look:'club'},
  maul:     {weight:6, icon:'maul', name:'FORGE MAUL',     skill:'melee',    ap:5, dmg:[13,22], type:'physical', acc:5,  range:1, str:7, crit:5, look:'club'},
  scattergun:{weight:3.5, icon:'rifle', name:'SCATTERGUN',    skill:'guns',     ap:4, dmg:[12,20], type:'physical', acc:25, range:4, mag:2, ammo:'rounds', look:'rifle'},
  arcLance: {weight:4.5, icon:'lance', name:'ARC LANCE',      skill:'relic',    ap:5, dmg:[14,22], type:'burn',     acc:20, range:12, mag:6, ammo:'cells', look:'rifle'},
  kingsBlade:{weight:2, icon:'blade', name:"THE HOLLOW KING'S BLADE", skill:'melee', ap:3, dmg:[10,16], type:'burn', acc:20, range:1, crit:8, look:'knife'},
  /* Late-game gear: dear, and only in the shops. (guess) */
  longarm:  {weight:4.5, icon:'rifle', name:'CINDERFORD LONGARM', skill:'guns', ap:5, dmg:[16,26], type:'physical', acc:25, range:16, mag:6, ammo:'rounds', str:5, crit:5, look:'rifle'},
  stormPistol:{weight:2, icon:'arc', name:'STORM PISTOL',   skill:'relic',    ap:3, dmg:[11,18], type:'burn',     acc:20, range:9, mag:12, ammo:'cells', look:'arc'},
  glassSabre:{weight:1.5, icon:'blade', name:'GLASS-EDGED SABRE', skill:'melee', ap:3, dmg:[11,18], type:'physical', acc:20, range:1, crit:10, look:'knife'},
  poleaxe:  {weight:5, icon:'maul', name:"WARDEN'S POLEAXE", skill:'melee',   ap:4, dmg:[15,24], type:'physical', acc:15, range:1, str:6, crit:5, look:'club'},
  /* Found, never sold: the prizes at the far ends of the map. (guess) */
  starCleaver:{weight:4, icon:'blade', name:'STAR-IRON CLEAVER', skill:'melee', ap:4, dmg:[17,27], type:'physical', acc:15, range:1, str:6, crit:8, look:'club'},
  tideLance:{weight:4, icon:'lance', name:"THE WARDEN'S TIDE LANCE", skill:'relic', ap:4, dmg:[16,25], type:'burn', acc:25, range:13, mag:8, ammo:'cells', look:'rifle'},
  fireFlask:{weight:0.4, icon:'flask', name:'FIRE FLASK',     skill:'throwing', ap:4, dmg:[9,16],  type:'burn',     acc:15, range:5, thrown:true, breaks:true, look:'knife'}
};

/* look = which torso picture the hero sprite shows. */
const ARMOURS = {
  clothes: {icon:'clothes', name:'TRAVEL CLOTHES', physical:0, burn:0, evasion:0,  ward:0,  weight:1,  look:'clothes'},
  leathers:{icon:'leathers', name:'ROAD LEATHERS',  physical:2, burn:1, evasion:0,  ward:0,  weight:4,  look:'leathers'},
  plate:   {icon:'plate', name:'SCRAP PLATE',    physical:5, burn:2, evasion:-6, ward:0,  weight:12, look:'plate'},
  jerkin:  {icon:'leathers', name:'HOUNDSKIN JERKIN', physical:3, burn:2, evasion:0, ward:0, weight:5, look:'leathers'},
  coat:    {icon:'coat', name:'WARDED COAT',    physical:1, burn:2, evasion:0,  ward:10, weight:3,  look:'coat'},
  /* (guess) from here down */
  platedJerkin:{icon:'leathers', name:'PLATED JERKIN', physical:4, burn:2, evasion:-2, ward:0, weight:7, look:'leathers'},
  reaverMail:{icon:'plate', name:'REAVER MAIL',   physical:4, burn:1, evasion:-3, ward:0,  weight:8,  look:'plate'},
  foundryPlate:{icon:'plate', name:'FOUNDRY PLATE', physical:7, burn:4, evasion:-8, ward:0, weight:16, look:'plate'},
  saltCloak:{icon:'coat', name:'SALT-WEAVE CLOAK', physical:1, burn:1, evasion:4, ward:5, weight:2, look:'coat'},
  /* late-game armour, only in the shops (guess) */
  wardenHarness:{icon:'plate', name:"WARDEN'S HARNESS", physical:6, burn:3, evasion:-3, ward:0, weight:9, look:'plate'},
  duskweave:{icon:'coat', name:'DUSKWEAVE MANTLE', physical:3, burn:3, evasion:6, ward:15, weight:2, look:'coat'},
  carapace: {icon:'plate', name:'RELIC CARAPACE', physical:8, burn:6, evasion:-4, ward:5, weight:12, look:'plate'},
  /* found beyond the Reach, never sold (guess) */
  broodHide:{icon:'leathers', name:'BROOD-MOTHER HIDE', physical:7, burn:5, evasion:0, ward:5, weight:8, look:'leathers'},
  lampMantle:{icon:'coat', name:"LAMPWRIGHT'S MANTLE", physical:4, burn:5, evasion:8, ward:25, weight:2, look:'coat'}
};

/* Headgear. The rules doc has no helmet numbers yet, so most are cosmetic
   and the pot helm's +1 is a guess. look = which head picture the hero shows. */
const HEADS = {
  none:   {name:'BARE HEAD',       physical:0, burn:0, weight:0,   look:'none'},
  hat:    {name:'WIDE-BRIM HAT',   physical:0, burn:0, weight:0.3, look:'hat',     icon:'hat',     about:'KEEPS THE SUN AND THE ASH OFF.'},
  hood:   {name:"DRIFTER'S HOOD",  physical:0, burn:0, weight:0.3, look:'hood',    icon:'hood',    about:'PLAIN CLOTH, DEEP SHADOW.'},
  goggles:{name:'SALVAGE GOGGLES', physical:0, burn:0, weight:0.2, look:'goggles', icon:'goggles', about:'OLD-WORLD LENSES THAT STILL GLOW.'},
  potHelm:{name:'IRON POT HELM',   physical:1, burn:0, weight:2,   look:'helm',    icon:'helm',    about:'A COOKING POT BEATEN INTO A HELMET.'},
  /* (guess) headgear can also carry ward and evasion */
  houndHood:{name:'HOUNDSKIN HOOD', physical:1, burn:1, weight:0.5, look:'hood',    icon:'hood',    about:'CINDER-TOUGH HIDE, STITCHED WITH THE EARS LEFT ON.'},
  reaverHelm:{name:'REAVER HELM',   physical:2, burn:0, weight:2.5, look:'helm',    icon:'helm',    about:'SPIKED IRON WITH SOMEONE ELSE\'S DENTS IN IT.'},
  wardedHood:{name:'WARDED HOOD',   physical:0, burn:1, ward:10, weight:0.3, look:'hood', icon:'hood', about:'GRAVE-CLOTH SEWN WITH SILVER THREAD.'},
  watchVisor:{name:'WATCH VISOR',   physical:2, burn:1, evasion:2, weight:1.5, look:'helm', icon:'helm', about:'SHORE WATCH STEEL WITH A SMOKED-GLASS SLIT. YOU SEE THE BLOW COMING.'},
  circlet:{name:"PILGRIM'S CIRCLET", physical:0, burn:1, ward:20, weight:0.2, look:'none', icon:'crown', about:'A BAND OF BARROW GLASS AND SILVER WIRE. THOUGHTS THAT ARE NOT YOURS SLIDE OFF IT.'},
  starGlass:{name:'STAR-GLASS LENSES', physical:1, burn:2, evasion:4, ward:5, weight:0.3, look:'goggles', icon:'goggles', about:'GROUND BY THE STAR-WATCHERS. THROUGH THEM EVERYTHING MOVES A LITTLE SLOWER THAN YOU DO.'},
  cantorMask:{name:"THE CANTOR'S MASK", physical:2, burn:3, ward:25, weight:1, look:'hood', icon:'hood', about:'A FACE OF GROWN GLASS. BEHIND IT, YOUR THOUGHTS ARE THE ONLY ONES YOU HEAR.'},
  crown:  {name:'THE HOLLOW CROWN', physical:1, burn:2, ward:15, weight:1, look:'helm',    icon:'crown',   about:'IT HUMS AGAINST YOUR SKULL. IT WAS A KING\'S ONCE.'}
};

/* Countable things. ammo:true ones are counted in hero.ammo, the rest in hero.items.
   use: what happens when you use one. heal:[low, high] restores health (plus 1 per 15 Medicine),
   cure:n eases Blight, focus:n restores Focus. quest:true things cannot be sold. */
const STACKS = {
  rounds:   {name:'ROUNDS',      weight:0.05, icon:'ammo',    ammo:true, about:'POWDER CARTRIDGES FOR REVOLVERS AND RIFLES.'},
  cells:    {name:'CHARGE CELL', weight:0.3,  icon:'cell',    ammo:true, about:'REFILLS A RELIC WEAPON TO FULL. RARE.'},
  bandage:  {name:'BANDAGE',     weight:0.1,  icon:'bandage', use:{heal:[6,10]},  about:'HEALS 6-10 HEALTH. COSTS 2 AP IN A FIGHT.'},
  salve:    {name:'ASHBLOOM SALVE', weight:0.2, icon:'salve', use:{heal:[14,20]}, about:'HEALS 14-20 HEALTH. COSTS 2 AP IN A FIGHT.'},
  tonic:    {name:'BLIGHT TONIC', weight:0.2, icon:'tonic',   use:{cure:2},       about:'EASES 2 BLIGHT. BITTER AS REGRET.'},
  scrap:    {name:'SCRAP METAL', weight:0.5,  icon:'scrap',   about:'OLD-WORLD OFFCUTS. TINKERING TURNS IT INTO ROUNDS AND BLADES.'},
  rags:     {name:'CLEAN RAGS',  weight:0.1,  icon:'rags',    about:'BOILED CLOTH FOR BANDAGES AND STITCHING.'},
  ashbloom: {name:'ASHBLOOM',    weight:0.1,  icon:'leaf',    about:'A GREY HERB THAT GROWS WHERE FIRES DIED. FOUND BY FORAGING AT CAMP.'},
  hide:     {name:'HOUND HIDE',  weight:0.6,  icon:'hide',    about:'CINDER-TOUGH SKIN FROM AN ASH HOUND.'},
  glass:    {name:'BARROW GLASS', weight:0.3, icon:'shard',   about:'A HUMMING SHARD FROM THE GLASS BARROW. IT HOLDS A CHARGE.'},
  tea:      {name:'ASHBLOOM TEA', weight:0.2, icon:'tea',     use:{focus:12},     about:'RESTORES 12 FOCUS. TASTES OF SMOKE.'},
  tar:      {name:'MERE TAR',    weight:0.5,  icon:'tar',     about:'BLACK, STICKY AND EAGER TO BURN. FOR FIRE FLASKS AND PROOFING.'},
  heart:    {name:'FOUNDRY HEART', weight:2, icon:'heart', quest:true, about:'AN OLD-WORLD FURNACE CORE, STILL WARM. HARROW VESSA IN CINDERFORD WANTS IT.'},
  core:     {name:'ARCHIVE CORE', weight:1, icon:'cell', quest:true, about:'A WARM BRICK OF OLD-WORLD MEMORY. THE REEVE OF CINDERFORD WANTS IT.'},
  ledger:   {name:'CARAVAN LEDGER', weight:0.3, icon:'ledger', quest:true, about:'THE BOOK OF A CARAVAN THAT NEVER ARRIVED.'},
  lampShard:{name:'LAMP SHARD', weight:0.5, icon:'shard', quest:true, about:'A CURVED PIECE OF GLASS THAT GLOWS LIKE A WITCHLAMP WITH NO LAMP AROUND IT. IT IS WARM, AND IT PULLS GENTLY SOUTH-EAST.'},
  talon:    {name:'ASHMAW TALON', weight:1, icon:'knife', about:'A CLAW AS LONG AS YOUR FOREARM. PROOF YOU KILLED AN ASHMAW. TRADERS PAY WELL FOR IT.'},
  toolRoll: {name:'TOOL ROLL',   weight:1,    icon:'pouch',   about:'PLIERS, FILES AND WIRE. NEEDED TO CRAFT WITH METAL, TO SALVAGE GEAR FOR PARTS AND TO TUNE A WEAPON.'},
  lockpicks:{name:'LOCKPICKS',   weight:0.2,  icon:'pouch',   about:'NEEDED TO PICK A LOCK. A BADLY FAILED ATTEMPT SNAPS ONE.'},
  coin:     {name:'COIN',        weight:0,    icon:'coin',    about:'STAMPED SCRAP THAT PASSES FOR MONEY. SPEND IT IN TOWN.'}
};

/* Spells. Each has a hero level and a skill value it needs, and you learn it the moment you have both
   (learnSpells and checkSpells in rules.js). The first of each school needs only level 1 and skill 40,
   which a new hero who tags that skill already has, so a spell-caster starts with a spell. All numbers are (guess).
   kind: 'attack' rolls to hit like a weapon, using the school's skill.
           push:n   a hit throws the target n tiles back
           chain:n  it jumps to up to n more enemies within 3 tiles of the target
           area:r   it also hits every enemy within r tiles of the target
         'heal'   always works, on yourself. cure:n also eases n Blight.
         'ward'   always works, on yourself: +armour to physical and burn for some turns.
         'mind'   rolls skill + 20 - the target's Ward, and lays a condition on it:
           frightened  it runs and cannot attack     stunned  it loses its turn
           turned      it attacks its own side (bosses cannot be turned)
           area:r      every enemy within r tiles of the target must resist too */
const SPELLS = {
  /* ----- Kindling: fire, lightning, force ----- */
  cinderBolt:{name:'CINDER BOLT', school:'kindling', level:1, skill:40, kind:'attack', ap:4, focus:4, range:8, dmg:[8,14], type:'burn', acc:15,
              about:'A BOLT OF FIRE. 8-14 BURN DAMAGE, RANGE 8. ROLLS TO HIT WITH KINDLING.'},
  forceShove:{name:'FORCE SHOVE', school:'kindling', level:5, skill:60, kind:'attack', ap:3, focus:5, range:5, dmg:[6,10], type:'physical', acc:20, push:2,
              about:'A HAMMER OF AIR. 6-10 PHYSICAL DAMAGE, AND A HIT THROWS THE TARGET 2 TILES BACK. RANGE 5.'},
  chainLightning:{name:'CHAIN LIGHTNING', school:'kindling', level:9, skill:85, kind:'attack', ap:5, focus:9, range:8, dmg:[10,16], type:'burn', acc:15, chain:2,
              about:'10-16 BURN DAMAGE, THEN IT JUMPS TO UP TO 2 MORE ENEMIES WITHIN 3 TILES. EACH JUMP ROLLS TO HIT. RANGE 8.'},
  firestorm: {name:'FIRESTORM',   school:'kindling', level:14, skill:115, kind:'attack', ap:6, focus:14, range:7, dmg:[16,26], type:'burn', acc:15, area:1,
              about:'16-26 BURN DAMAGE TO THE TARGET AND EVERY ENEMY NEXT TO IT. EACH ROLLS TO BE HIT. RANGE 7.'},
  /* ----- Mending: healing and wards ----- */
  knitFlesh: {name:'KNIT FLESH',  school:'mending',  level:1, skill:40, kind:'heal',   ap:4, focus:5, range:1, heal:[8,14],
              about:'HEALS YOU FOR 8-14, PLUS 1 PER 10 MENDING. ALWAYS WORKS. FREE OF AP OUTSIDE A FIGHT.'},
  wardSkin:  {name:'WARD SKIN',   school:'mending',  level:5, skill:60, kind:'ward',   ap:3, focus:6, range:1, armour:4, turns:3,
              about:'YOUR SKIN TURNS BLOWS AND FLAME: +4 PHYSICAL AND BURN ARMOUR FOR 3 TURNS. ONLY IN A FIGHT.'},
  purge:     {name:'PURGE',       school:'mending',  level:8, skill:80, kind:'heal',   ap:4, focus:12, range:1, heal:[4,8], cure:2,
              about:'DRAWS 2 BLIGHT OUT OF YOU AND HEALS 4-8. NEVER ADDS BLIGHT ITSELF. COSTS A LOT OF FOCUS. ALWAYS WORKS.'},
  renewal:   {name:'RENEWAL',     school:'mending',  level:13, skill:110, kind:'heal', ap:4, focus:12, range:1, heal:[24,36],
              about:'HEALS YOU FOR 24-36, PLUS 1 PER 10 MENDING. ALWAYS WORKS.'},
  /* ----- Whispering: mind and spirit ----- */
  dread:     {name:'DREAD',       school:'whisper',  level:1, skill:40, kind:'mind',   ap:4, focus:5, range:6, condition:'frightened', turns:2,
              about:'FRIGHTENS ONE ENEMY FOR 2 TURNS: IT RUNS AND CANNOT ATTACK. RANGE 6. WHISPERING + 20 - ITS WARD.'},
  daze:      {name:'DAZE',        school:'whisper',  level:5, skill:60, kind:'mind',   ap:3, focus:6, range:6, condition:'stunned', turns:1,
              about:'ONE ENEMY LOSES ITS NEXT TURN. RANGE 6. WHISPERING + 20 - ITS WARD.'},
  beguile:   {name:'BEGUILE',     school:'whisper',  level:9, skill:85, kind:'mind',   ap:5, focus:10, range:6, condition:'turned', turns:2,
              about:'ONE ENEMY FIGHTS ITS OWN SIDE FOR 2 TURNS. BOSSES CANNOT BE TURNED. RANGE 6. WHISPERING + 20 - ITS WARD.'},
  terror:    {name:'TERROR',      school:'whisper',  level:14, skill:115, kind:'mind', ap:6, focus:14, range:6, condition:'frightened', turns:2, area:2,
              about:'DREAD ON THE TARGET AND EVERY ENEMY WITHIN 2 TILES OF IT. EACH MUST RESIST. RANGE 6.'}
};
/* What the screen calls each condition, and what the log says when it lands. */
const CONDITIONS = {
  frightened:{ tag:'FEAR',   says:'IS FRIGHTENED' },
  stunned:   { tag:'DAZED',  says:'IS DAZED' },
  turned:    { tag:'TURNED', says:'TURNS ON ITS OWN' }
};

/* Each origin gives +10 to two skills and the starting gear.
   head is cosmetic for now: there are no helmet rules yet. */
const ORIGINS = [
  {id:'warden',  name:'ROAD WARDEN',    who:'A HIRED GUN WHO KEPT THE TRADE ROADS OPEN', skills:['guns','survival'],
   weapons:['revolver'], ammo:{rounds:12}, armour:'leathers', head:'hat', items:{}, gear:'REVOLVER, 18 ROUNDS, ROAD LEATHERS'},
  {id:'salvager',name:'SALVAGER',       who:'A DIGGER IN OLD-WORLD RUINS', skills:['tinker','relic'],
   weapons:['arcPistol'], ammo:{cells:1}, armour:'clothes', head:'goggles', items:{toolRoll:1}, gear:'ARC PISTOL, 1 SPARE CELL, TOOL ROLL'},
  {id:'fighter', name:'PIT FIGHTER',    who:'A BRAWLER FROM THE FIGHTING RINGS', skills:['melee','throwing'],
   weapons:['club','throwKnife'], ammo:{}, knives:3, armour:'leathers', head:'none', items:{}, gear:'IRON CLUB, 3 THROWING KNIVES, ROAD LEATHERS'},
  {id:'witch',   name:'HEDGE WITCH',    who:'A VILLAGE HEALER WITH HALF-TAUGHT MAGIC', skills:['mending','medicine'],
   weapons:['knife'], ammo:{}, armour:'coat', head:'hood', items:{bandage:3}, gear:'KNIFE, WARDED COAT, 3 BANDAGES'},
  {id:'broker',  name:'CARAVAN BROKER', who:'A TRADER WHO TALKS FIRST', skills:['barter','speech'],
   weapons:['revolver'], ammo:{rounds:0}, armour:'clothes', head:'none', items:{coin:60}, gear:'REVOLVER, 6 ROUNDS, EXTRA COIN'},
  {id:'shade',   name:'SHADE',          who:'A THIEF AND SECOND-STOREY WORKER', skills:['sneak','locks'],
   weapons:['knife'], ammo:{}, armour:'leathers', head:'hood', items:{lockpicks:1}, gear:'KNIFE, LOCKPICKS, ROAD LEATHERS'}
];

/* Perks: one is chosen at every third level. This list is a first draft.
   need: a stat minimum {stat:'END', value:6}, or a skill minimum where any one
   of the listed skills will do. mods: numbers added in refreshCharacter().
   hp: max health added once. Perks with neither are checked where they apply. */
const PERKS = [
  {id:'hardToKill',    name:'HARD TO KILL',    need:null,                                 hp:10, about:'+10 MAX HEALTH.'},
  {id:'thickHide',     name:'THICK HIDE',      need:{stat:'END', value:6},                mods:{physical:1, burn:1}, about:'+1 PHYSICAL AND +1 BURN ARMOUR, WHATEVER YOU WEAR.'},
  {id:'fleet',         name:'FLEET',           need:{stat:'AGI', value:7},                mods:{ap:1}, about:'+1 ACTION POINT EVERY TURN.'},
  {id:'quickHands',    name:'QUICK HANDS',     need:{stat:'AGI', value:6},                about:'RELOADING, SWAPPING WEAPONS AND BANDAGING COST 1 AP INSTEAD OF 2.'},
  {id:'steadyAim',     name:'STEADY AIM',      need:{skills:['guns','relic'], value:60},  about:'+5 TO HIT WITH GUNS AND RELIC WEAPONS. AIMED SHOTS WITH THEM GAIN ANOTHER +10 CRITICAL.'},
  {id:'ringVeteran',   name:'RING VETERAN',    need:{skills:['melee'], value:60},         mods:{meleeBonus:2}, about:'+2 MELEE DAMAGE, AND +1 TO THROWN WEAPONS.'},
  {id:'deepWell',      name:'DEEP WELL',       need:{stat:'INT', value:6},                mods:{maxFocus:10, focusRegen:1}, about:'+10 MAX FOCUS AND +1 FOCUS RECOVERY.'},
  {id:'charmedLife',   name:'CHARMED LIFE',    need:{stat:'LCK', value:7},                mods:{crit:5, luckyDodge:5}, about:'+5% CRITICAL CHANCE AND +5% LUCKY DODGE.'},
  {id:'packMule',      name:'PACK MULE',       need:{stat:'STR', value:6},                mods:{carry:15}, about:'+15 KG CARRY WEIGHT.'},
  {id:'wayfarer',      name:'WAYFARER',        need:{skills:['survival'], value:50},      about:'TRAVEL A QUARTER FASTER ON THE WORLD MAP, WITH HALF AS MANY RANDOM ENCOUNTERS.'},
  {id:'blightHardened',name:'BLIGHT-HARDENED', need:{stat:'END', value:5},                mods:{blightRes:30}, about:'+30% BLIGHT RESISTANCE.'},
  {id:'fieldMedic',    name:'FIELD MEDIC',     need:{skills:['medicine','mending'], value:50}, about:'BANDAGES AND KNIT FLESH HEAL 4 MORE.'},
  /* Master perks. level: the perk is not even listed until the hero reaches that level (MASTER_LEVEL in rules.js).
     They ask a lot and give a lot. All (guess). */
  {id:'secondWind',    name:'SECOND WIND',     level:15, need:null,                               about:'ONCE IN EVERY FIGHT, A BLOW THAT WOULD KILL YOU LEAVES YOU STANDING ON 1 HEALTH INSTEAD.'},
  {id:'unbreakable',   name:'UNBREAKABLE',     level:15, need:{stat:'END', value:7},              hp:20, mods:{physical:2, burn:2}, about:'+20 MAX HEALTH, +2 PHYSICAL AND +2 BURN ARMOUR.'},
  {id:'deadeye',       name:'DEADEYE',         level:15, need:{skills:['guns','relic','throwing'], value:90}, about:'+10% CRITICAL CHANCE WITH GUNS, RELIC WEAPONS AND THROWN WEAPONS.'},
  {id:'executioner',   name:'EXECUTIONER',     level:15, need:{skills:['melee'], value:90},       about:'KILLING AN ENEMY WITH A MELEE BLOW GIVES YOU 2 ACTION POINTS BACK.'},
  {id:'ghostStep',     name:'GHOST STEP',      level:15, need:{stat:'AGI', value:7},              mods:{evasion:8, luckyDodge:5}, about:'+8 EVASION AND +5% LUCKY DODGE.'},
  {id:'deepFlame',     name:'DEEP FLAME',      level:15, need:{skills:['kindling','mending','whisper'], value:90}, mods:{maxFocus:10}, about:'EVERY SPELL COSTS 2 LESS FOCUS, AND +10 MAX FOCUS.'},
  /* Legend perks. plus: only in a new game plus, where the level cap is 40. They join the list at level 30
     (LEGEND_LEVEL in rules.js), for the perks earned at levels 33, 36, 39 and 40. All (guess). */
  {id:'ironSaint',     name:'IRON SAINT',      level:30, plus:true, need:{stat:'END', value:8},   hp:50, mods:{physical:3, burn:3}, about:'+50 MAX HEALTH, +3 PHYSICAL AND +3 BURN ARMOUR.'},
  {id:'stormStep',     name:'STORM STEP',      level:30, plus:true, need:{stat:'AGI', value:8},   mods:{ap:2}, about:'+2 ACTION POINTS EVERY TURN.'},
  {id:'fatesHand',     name:"FATE'S HAND",     level:30, plus:true, need:{stat:'LCK', value:8},   mods:{crit:10, luckyDodge:10}, about:'+10% CRITICAL CHANCE AND +10% LUCKY DODGE.'},
  {id:'wellspring',    name:'WELLSPRING',      level:30, plus:true, need:{stat:'INT', value:8},   mods:{maxFocus:30, focusRegen:3}, about:'+30 MAX FOCUS AND +3 FOCUS RECOVERY.'},
  {id:'masterAtArms',  name:'MASTER AT ARMS',  level:30, plus:true, need:{skills:['melee','guns','relic','throwing'], value:150}, mods:{meleeBonus:3}, about:'+10 TO HIT WITH EVERY WEAPON, AND +3 MELEE DAMAGE.'},
  {id:'reaper',        name:'REAPER',          level:30, plus:true, need:null,                    about:'EVERY ENEMY YOU KILL ON YOUR OWN TURN GIVES YOU 1 ACTION POINT BACK.'},
  {id:'redHarvest',    name:'RED HARVEST',     level:30, plus:true, need:{stat:'STR', value:7},   about:'EVERY ENEMY YOU KILL ON YOUR OWN TURN HEALS YOU 10.'},
  {id:'roadEternal',   name:'ROAD ETERNAL',    level:30, plus:true, need:{skills:['survival'], value:120}, mods:{carry:30, blightRes:40, evasion:5}, about:'+30 KG CARRY WEIGHT, +40% BLIGHT RESISTANCE AND +5 EVASION.'}
];
const PERK_BY_ID = Object.fromEntries(PERKS.map(p => [p.id, p]));

const ENEMIES = {
  ashHound:{art:'ashHound', name:'ASH HOUND', hp:25, ap:8, evasion:12, armour:{physical:0, burn:0}, ward:10,
    AGI:7, PER:6, LCK:3,
    notice:7,                       // (guess) tiles at which it spots you
    attack:{name:'BITE', skill:50, ap:3, dmg:[4,8], type:'physical', acc:15, crit:3, range:1},
    hound:true, xp:40},             // (guess)
  /* Everything below is (guess). art: which picture it is drawn with (ENEMY_ART in beasts.js; every enemy has its own).
     dies: how the log says it ends. */
  blightHound:{art:'blightHound', name:'BLIGHT HOUND', hp:34, ap:8, evasion:14, armour:{physical:1, burn:0}, ward:20,
    AGI:7, PER:6, LCK:3, notice:7, hound:true,
    attack:{name:'BITE', skill:58, ap:3, dmg:[5,10], type:'physical', acc:15, crit:4, range:1, blight:1},     // its bite leaves Blight unless you resist
    xp:60},
  reaver:{art:'reaver', name:'REAVER', hp:34, ap:7, evasion:10, armour:{physical:2, burn:1}, ward:0,
    AGI:5, PER:5, LCK:3, notice:5, reaver:true, dies:'FALLS IN THE DUST.',
    attack:{name:'CLUB', skill:55, ap:4, dmg:[6,11], type:'physical', acc:10, crit:3, range:1},
    xp:60},
  reaverGun:{art:'reaverGun', name:'REAVER GUNNER', hp:26, ap:7, evasion:12, armour:{physical:1, burn:0}, ward:0,
    AGI:6, PER:6, LCK:3, notice:6, reaver:true, dies:'FALLS IN THE DUST.',
    attack:{name:'REVOLVER', skill:55, ap:4, dmg:[6,12], type:'physical', acc:15, crit:3, range:7},
    xp:70},
  wight:{art:'wight', name:'CINDER WIGHT', hp:45, ap:6, evasion:6, armour:{physical:3, burn:6}, ward:30,
    AGI:4, PER:5, LCK:2, notice:5, dies:'COMES APART IN A SIGH OF ASH.',
    attack:{name:'BURNING TOUCH', skill:60, ap:3, dmg:[6,12], type:'burn', acc:15, crit:3, range:1},
    xp:90},
  sentry:{art:'sentry', name:'RUST SENTRY', hp:38, ap:6, evasion:6, armour:{physical:5, burn:1}, ward:50,
    AGI:4, PER:6, LCK:2, notice:6, machine:true, dies:'LOCKS UP AND TOPPLES.',
    attack:{name:'ARC BOLT', skill:55, ap:4, dmg:[7,12], type:'burn', acc:15, crit:3, range:8},
    xp:90},
  /* hound: a beast on four legs (it growls, and can be skinned). noHide: nothing worth skinning.
     machine: an old-world console can order it to stand down (useConsole in play.js). boss: it only loses half its health. */
  rustHound:{art:'rustHound', name:'RUST HOUND', hp:32, ap:7, evasion:8, armour:{physical:3, burn:1}, ward:40,
    AGI:6, PER:6, LCK:2, notice:6, hound:true, noHide:true, machine:true, dies:'SEIZES UP AND FALLS APART.',
    attack:{name:'IRON BITE', skill:58, ap:3, dmg:[6,11], type:'physical', acc:15, crit:3, range:1},
    xp:75},
  glassStalker:{art:'glassStalker', name:'GLASS STALKER', hp:28, ap:9, evasion:20, armour:{physical:0, burn:3}, ward:20,
    AGI:9, PER:7, LCK:4, notice:8, hound:true, noHide:true, dies:'SHATTERS INTO SINGING SPLINTERS.',
    attack:{name:'GLASS FANGS', skill:62, ap:3, dmg:[6,12], type:'physical', acc:15, crit:6, range:1, blight:1},
    xp:95},
  boneWarden:{art:'boneWarden', name:'BONE WARDEN', hp:42, ap:7, evasion:10, armour:{physical:3, burn:0}, ward:30,
    AGI:5, PER:5, LCK:2, notice:5, dies:'CLATTERS APART.',
    attack:{name:'GRAVE BLADE', skill:62, ap:3, dmg:[7,12], type:'physical', acc:15, crit:5, range:1},
    xp:100},
  reaverBrute:{art:'reaverBrute', name:'REAVER BRUTE', hp:55, ap:6, evasion:6, armour:{physical:4, burn:1}, ward:0,
    AGI:4, PER:4, LCK:3, notice:5, reaver:true, dies:'GOES DOWN LIKE A FELLED TREE.',
    attack:{name:'MAUL', skill:60, ap:4, dmg:[10,17], type:'physical', acc:5, crit:4, range:1},
    xp:110},
  /* ----- the three bosses ----- */
  reaverChief:{art:'reaverChief', name:'REAVER CHIEF', hp:80, ap:8, evasion:14, armour:{physical:4, burn:1}, ward:10,
    AGI:6, PER:7, LCK:5, notice:7, reaver:true, boss:true, dies:'DIES CURSING YOUR NAME.',
    attack:{name:'CARBINE', skill:70, ap:4, dmg:[9,16], type:'physical', acc:20, crit:6, range:9},
    xp:250},
  hollowKing:{art:'hollowKing', name:'HOLLOW KING', hp:100, ap:7, evasion:10, armour:{physical:4, burn:6}, ward:50,
    AGI:5, PER:6, LCK:4, notice:7, boss:true, dies:'KNEELS, AND IS ONLY ASH IN A CROWN.',
    attack:{name:'BURNING BLADE', skill:72, ap:3, dmg:[9,16], type:'burn', acc:20, crit:6, range:1},
    xp:350},
  forgeHulk:{art:'forgeHulk', name:'FORGE HULK', hp:120, ap:6, evasion:2, armour:{physical:7, burn:4}, ward:60,
    AGI:3, PER:5, LCK:2, notice:6, machine:true, boss:true, dies:'GRINDS TO A HALT, VENTING STEAM.',
    attack:{name:'FORGE HAMMER', skill:68, ap:4, dmg:[12,20], type:'physical', acc:10, crit:4, range:1},
    xp:350},
  /* ----- beyond the Reach (far.js). Everything out here is meant to be dangerous. -----
     big: a very large beast. trophy: a stack you cut from it when it dies. */
  cinderStalker:{art:'cinderStalker', name:'CINDER STALKER', hp:48, ap:9, evasion:18, armour:{physical:2, burn:5}, ward:20,
    AGI:8, PER:7, LCK:4, notice:8, hound:true, noHide:true, dies:'BURNS OUT FROM THE INSIDE.',
    attack:{name:'CINDER FANGS', skill:70, ap:3, dmg:[9,15], type:'burn', acc:15, crit:5, range:1},
    xp:140},
  choirWight:{art:'choirWight', name:'CHOIR WIGHT', hp:60, ap:7, evasion:10, armour:{physical:3, burn:4}, ward:50,
    AGI:5, PER:6, LCK:3, notice:6, dies:'RINGS ONCE, AND SHATTERS.',
    attack:{name:'A PIERCING NOTE', skill:72, ap:4, dmg:[9,15], type:'burn', acc:15, crit:4, range:7, blight:1},
    xp:150},
  tideSentry:{art:'tideSentry', name:'TIDE SENTRY', hp:62, ap:7, evasion:8, armour:{physical:6, burn:3}, ward:50,
    AGI:5, PER:7, LCK:2, notice:7, machine:true, dies:'LOCKS UP AND TOPPLES.',
    attack:{name:'TIDE BOLT', skill:70, ap:4, dmg:[10,16], type:'burn', acc:15, crit:4, range:9},
    xp:150},
  /* The ashmaw: a mini-boss wherever you meet one. Two bites a turn, and each can take a quarter of your health. */
  ashmaw:{art:'ashmaw', name:'ASHMAW', hp:150, ap:8, evasion:8, armour:{physical:6, burn:3}, ward:40,
    AGI:6, PER:7, LCK:4, notice:8, hound:true, noHide:true, big:true, trophy:'talon', dies:'CRASHES DOWN AND DOES NOT MOVE AGAIN.',
    attack:{name:'REND', skill:80, ap:3, dmg:[14,24], type:'physical', acc:15, crit:8, range:1},
    xp:350},
  broodMother:{art:'broodMother', name:'BROOD MOTHER', hp:220, ap:8, evasion:6, armour:{physical:7, burn:4}, ward:50,
    AGI:5, PER:7, LCK:4, notice:8, hound:true, noHide:true, big:true, boss:true, trophy:'talon', dies:'FALLS ACROSS HER NEST WITH A SOUND LIKE A WALL COMING DOWN.',
    attack:{name:'REND', skill:85, ap:3, dmg:[16,26], type:'physical', acc:15, crit:8, range:1},
    xp:600},
  tideWarden:{art:'tideWarden', name:'TIDE WARDEN', hp:170, ap:7, evasion:6, armour:{physical:8, burn:5}, ward:60,
    AGI:4, PER:8, LCK:3, notice:8, machine:true, boss:true, dies:'SALUTES, AND GOES DARK.',
    attack:{name:'TIDE LANCE', skill:78, ap:4, dmg:[13,21], type:'burn', acc:20, crit:5, range:10},
    xp:500},
  cantor:{art:'cantor', name:'THE CANTOR', hp:150, ap:7, evasion:12, armour:{physical:4, burn:6}, ward:70,
    AGI:6, PER:7, LCK:5, notice:8, boss:true, dies:'LETS THE NOTE GO AT LAST.',
    attack:{name:'THE LAST NOTE', skill:80, ap:4, dmg:[12,20], type:'burn', acc:20, crit:6, range:8, blight:1},
    xp:500},
  /* The last enemy of the main quest. It is not on any map: ending.js calls it up when you make your choice at the lamp. */
  unlit:{art:'unlit', name:'UNLIT', hp:260, ap:8, evasion:12, armour:{physical:6, burn:6}, ward:60,
    AGI:6, PER:8, LCK:5, notice:14, boss:true, dies:'COMES APART LIKE SMOKE IN A WIND, AND THE VALLEY IS ONLY A VALLEY AGAIN.',
    attack:{name:'COLD HAND', skill:85, ap:4, dmg:[14,22], type:'burn', acc:20, crit:6, range:7, blight:1},
    xp:800}
};
/* Which letter in an area's object grid stands for which enemy. Lower-case letters and digits only:
   capital letters are kept for the people in towns. */
const ENEMY_CODES = { h:'ashHound', y:'blightHound', v:'reaver', g:'reaverGun', z:'wight', e:'sentry',
  u:'rustHound', k:'glassStalker', n:'boneWarden', a:'reaverBrute', 1:'reaverChief', 2:'hollowKing', 3:'forgeHulk',
  j:'cinderStalker', i:'choirWight', x:'tideSentry', 4:'ashmaw', 5:'broodMother', 6:'tideWarden', 7:'cantor' };

const RANDOM_NAMES = ['MARA','JONAH','WREN','CASS','ODELL','TAMSIN','BRAM','ISOLDE','RHETT','NELL','CORBIN','SABLE'];
/* Cosmetic choices. Values are palette colour names: [light, shade]. */
const SKIN_TONES = [['s2','s1'],['s1','l3'],['l3','l2']];
const HAIR_COLOURS = [['l2','l1'],['r3','r2'],['b3','b2'],['c4','c3'],['u3','u1']];
