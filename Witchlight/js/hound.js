/* hound.js
   SOOT, the lamp-hound: a companion who is not for hire. He does not count against the Charisma limit,
   he cannot be sent away, and he does not die: if he falls in a fight he stays down until it is over.
     1. his pictures (standing, sitting, lying down)
     2. what the game remembers about him, his bond with you, and the tricks he learns
     3. Soot as a companion: his numbers, his turn in a fight, getting back up
     4. talking to him: petting, treats, his collar
     5. the quest that finds him: THE BEAST AT THE WALL (Warden Osk, the Torn Pasture, the Root Hollow)
     6. who else knows him: Pip, the Lampwright, the innkeepers who sell dried meat
   Every number, price and reward in this file is a (guess). */

/* ---------- 1. pictures (facing left, like every beast in beasts.js) ----------
   A big shaggy dog with pale socks and chest, a brass collar, one witchlight eye, and three shards of
   lamp glass grown along his spine. */
const SOOT_MAP = { k:'k', A:'c2', a:'c1', H:'c3', W:'c4', E:'m3', M:'m3', m:'m2', C:'b3', T:'m3', n:'k', w:'w' };
Object.assign(ENEMY_ART, {
soot:{ map:SOOT_MAP, foot:15, legs:[[5,4,11,15],[16,5,11,15]], rows:[
"........k...k...k...kkk...",
"..kkk..kMk.kMk.kMk.kAAAk..",
".kAAAk.kmk.kmk.kmk.kAkAAk.",
".kAAaAkkAkkkAkkkAkkkAkkAk.",
"kAAAAAAHAAAHAAAHAAAAAk.k..",
"kEAAAaCAAAAAAAAAAAAAAk....",
"kAAAAaCAAAAAAAAAAAAAAk....",
"knAAaaCTWAAAAAAAAAAAak....",
".kwkkkWWWWAAAAAaAAAAak....",
"..k..kWWWWaAaaaaaAAaak....",
".....kaWWakkkkkkkaAAak....",
".....kaAk.......kaAAk.....",
".....kaAk........kaAk.....",
".....kaAk........kaAk.....",
".....kWWk........kWWk.....",
".....kkkk........kkkk....."]},
sootSit:{ map:SOOT_MAP, foot:15, rows:[
"..........................",
"..kk......................",
".kAAk....k................",
".kAaAkk.kMk...............",
"kAAAAAAkkmkk..............",
"kEAAAACAAAAAk.k...........",
"kAAAAaCAAAAAAkMk..........",
"knAAaaCTWAAAAkmkk.........",
".kwkkkWWWAAAAAAAAk........",
"..k..kWWWAAAAAAAAAk.......",
".....kWWaAAAAAAAAAAk......",
".....kaAkAAAAAAAAAAk..kk..",
".....kaAkaAAAAAAAAAAkkAAk.",
".....kaAkaaAAAAaaaAAAAAk..",
".....kWWkkaaWWWkaaaAAkk...",
".....kkkk.kkkkkkkkkkk....."]},
sootDown:{ map:SOOT_MAP, foot:15, rows:[
"..........................",
"..........................",
"..........................",
"..........................",
"..........................",
"..........................",
"..........................",
"..........................",
"..........k....k....k.....",
"..kk.....kMk..kMk..kMk....",
".kAAkkkkkkmkkkkmkkkkmkk...",
"kAAAAACAAAAAAAAAAAAAAAAk..",
"kEAAAaCAAAAAAAAAAAAAAAAAk.",
"knAAaaCWAAAAAAaaaAAAAkAAAk",
".kkkWWWWkaaaWWWkaaaakkkkk.",
"..kkkkkkkkkkkkkkkkkk......"]}
});
/* seen from behind: no eye, nose or teeth, and less of the pale chest */
ENEMY_BACK_ROWS.soot = {
  5:"kAAAAaCAAAAAAAAAAAAAAk....",
  7:"kaAAaaCAAAAAAAAAAAAAak....",
  8:".kkkkkWWAAAAAAAaAAAAak....",
  9:".....kWWAAaAaaaaaAAaak...." };
const sootSprite = (pose = 'soot', frame = 0, back = false) => enemySprite({ art:pose }, frame, back);
/* lying in the trappers' iron trap: the jaws on a back leg, and the chain that holds it */
const sootTrapSprite = () => bake('sootTrap', 34, 17, 13, 16, 0, 0, () => {
  const s = sootSprite('sootDown'); c.drawImage(s.cv, -s.ax, -s.ay);
  for (const [x, y, k] of [[8,-2,'c4'],[9,-3,'c4'],[10,-2,'c4'],[9,-1,'c3'],[11,-1,'c3'],[12,0,'c2'],[13,-1,'c3'],[14,0,'c2'],[15,-1,'c3'],[16,0,'c2'],[17,-1,'c3'],[18,0,'c4'],[18,-1,'c4'],[18,-2,'c4']]) px(x, y, k);
});
const isBeast = a => !!(a.def && a.def.beast) || !!(a.person && a.person.beast);
/* The picture for Soot wherever he stands: in the trap, down in a fight, sitting when you stand about, or walking. */
function beastSprite(a){
  if (a.kind === 'npc') return a.person.picture();
  if (!a.alive) return sootSprite('sootDown');
  if (!a.moving && (a.still || 0) > SOOT_SITS) return sootSprite('sootSit');
  return sootSprite('soot', a.walkFrame || 0, a.back);
}
const SOOT_SITS = 4000;          // ms standing about before he sits down

/* ---------- 2. memory, bond and tricks ----------
   Everything the game remembers about him lives in Game.flags.soot, so it is saved with the game:
     pasture   you found the trail      calm, freed, treated, legLeft   the steps of getting him out of the trap
     joined, dead                       how it ended
     bond      how much he trusts you   kills, fights   what he has done beside you
     petDay, treatDay                   the last day you petted or fed him (once a day counts)
     shard     he has walked beside a lamp shard        lampwright, pip   people who have met him
     known     the tricks you have been told about */
const sootState = () => (Game.flags.soot ||= { bond:0, kills:0, fights:0, known:[] });
const sootAlly = () => Game.party.find(a => a.id === 'soot') || null;

/* Bond comes from petting him and feeding him (once a day each), from how gently you freed him,
   from every third fight won side by side, and from two people who know him. */
const SOOT_TRICKS = [
  { id:'nose', name:'KEEN NOSE',       how:'BOND 3',  has:s => s.bond >= 3,  what:'HE SMELLS TROUBLE ON THE ROAD BEFORE YOU SEE IT: +' + 10 + ' TO SPOTTING IT FIRST.' },
  { id:'howl', name:'HOWL',            how:'BOND 7',  has:s => s.bond >= 7,  what:'ONCE A FIGHT, WHEN TWO OR MORE ENEMIES ARE CLOSE, HE HOWLS AND SOME OF THEM RUN.' },
  { id:'jaw',  name:'IRON JAW',        how:'10 KILLS OF HIS OWN', has:s => s.kills >= 10, what:'HIS BITE DOES +3 DAMAGE AND FINDS THE THROAT MORE OFTEN.' },
  { id:'bark', name:'WITCHLIGHT BARK', how:'BOND 12, AND A LAMP SHARD CARRIED BESIDE HIM', has:s => s.bond >= 12 && !!s.shard, what:'A BARK OF COLD FIRE AT AN ENEMY HE CANNOT REACH.' },
  { id:'lamp', name:'LAMP-HOUND',      how:'TAKE HIM TO WHOEVER MADE HIS COLLAR', has:s => !!s.lampwright, what:'+15 HEALTH, A TOUGHER HIDE AND A STRONGER WARD.' }
];
const NOSE_SPOT = 10;                                   // Keen Nose: added to spotChance (worldmap.js)
const HOWL_AP = 2, HOWL_RANGE = 4, HOWL_TURNS = 2;       // Howl
const BARK = { name:'WITCHLIGHT BARK', verb:'A WITCHLIGHT BARK', ap:4, dmg:[8,14], type:'burn', acc:15, crit:8, range:6 };
const sootHas = id => !!Game.flags.soot && SOOT_TRICKS.find(t => t.id === id).has(Game.flags.soot);
/* Tell the player about any trick he has just earned. Call after anything that might have earned one. */
function sootLearn(){
  const s = sootState(), ally = sootAlly();
  if (!ally) return;
  for (const t of SOOT_TRICKS) if (t.has(s) && !s.known.includes(t.id)){
    s.known.push(t.id);
    if (world){ say(world, 'SOOT LEARNS ' + t.name + '. ' + t.what, 'm2'); playSound('levelUp'); }
  }
  scaleAlly(ally, Game.hero.level);                     // some tricks change his numbers
}
function sootBond(n){ sootState().bond += n; sootLearn(); }

/* ---------- 3. Soot as a companion ---------- */
COMPANIONS.soot = { name:'SOOT', role:'LAMP-HOUND', home:null,
  special:true,          // party.js: does not count against the Charisma limit. combat.js: goes down, does not die
  beast:true,            // drawn with beastSprite() instead of as a person
  hp:34, hpPerLevel:4, ap:9, evasion:15, armour:{ physical:2, burn:3 }, ward:15,
  AGI:8, PER:9, LCK:6,
  attack:{ name:'FANGS', verb:'HIS FANGS', skill:68, ap:3, dmg:[6,11], type:'physical', acc:10, crit:8, range:1 },
  banter:'',
  picture:() => sootSprite('sootSit'),
  extraHp:() => sootHas('lamp') ? 15 : 0,
  /* called by scaleAlly() in party.js after the usual growth */
  grow(a){
    const s = sootState(), def = COMPANIONS.soot;
    if (typeof shards === 'function' && (shards() > 0 || Game.flags.lampEnd)) s.shard = true;          // story.js
    a.attack = sootHas('jaw') ? { ...def.attack, crit:def.attack.crit + 6 } : def.attack;
    if (sootHas('jaw')) a.damageBonus += 3;
    a.armour = sootHas('lamp') ? { physical:def.armour.physical + 2, burn:def.armour.burn + 2 } : def.armour;
    a.ward = def.ward + (sootHas('lamp') ? 15 : 0);
  },
  /* called by allyTurn() in party.js before he runs in to bite */
  async turn(w, a){
    const s = sootState(), foes = () => w.order.filter(e => e.kind === 'enemy' && e.alive);
    a.used ||= {};
    /* HOWL: once a fight */
    const near = foes().filter(e => tileDist(a, e) <= HOWL_RANGE && !e.def.boss && !e.conditions.frightened);
    if (sootHas('howl') && !a.used.howl && near.length >= 2 && a.ap >= HOWL_AP){
      a.used.howl = true; a.ap -= HOWL_AP;
      playSound('growl'); a.shake = 300;
      let ran = 0;
      for (const e of near){
        const chance = clamp(55 + s.bond * 2 - e.ward, 15, 85);
        if (d100() <= chance){ e.conditions.frightened = HOWL_TURNS; floater(w, e, 'FEAR', 'm3'); ran++; } else floater(w, e, 'RESIST', 'c4');
      }
      say(w, 'SOOT HOWLS, AND THE GLASS ON HIS BACK FLARES. ' + (ran ? ran + ' OF ' + near.length + ' TURN AND RUN.' : 'NONE OF THEM FLINCH.'), 'm2');
      await wait(350);
    }
    /* WITCHLIGHT BARK: once a turn, at the nearest enemy when it is out of reach */
    const target = nearestOf(a, foes());
    if (sootHas('bark') && target && a.ap >= BARK.ap && tileDist(a, target) > 1 && tileDist(a, target) <= BARK.range && hasLineOfSight(w, a, target)){
      a.ap -= BARK.ap;
      const chance = hitChance({ skill:a.skill, acc:BARK.acc, evasion:evasionOf(target), dist:tileDist(a, target), range:BARK.range, cover:hasCover(w, a, target) }) || 5;
      const r = resolveAttack({ chance, dmg:BARK.dmg, type:BARK.type, bonus:a.damageBonus, critChance:BARK.crit }, target);
      playSound('zap');
      await animateBlow(w, a, target, false, 'm3');
      reportBlow(w, a, target, r, BARK.verb);
      checkEnd(w);
      await wait(180);
    }
  } };
FRIEND_FATES.soot = 'SOOT WALKS THE OLD ROADS AT DUSK, LAMP TO LAMP, THE WAY HE WAS BRED TO. HE ALWAYS COMES BACK TO YOUR DOOR.';       // ending.js

/* He joins from the trap in the Root Hollow. No Charisma needed: he is not hired, he chooses. */
function sootJoins(w, npc){
  const s = sootState(), ally = newAlly('soot');
  Object.assign(ally, { i:npc.i, j:npc.j, x:npc.i, y:npc.j, facing:npc.facing });
  scaleAlly(ally, w.hero.level);
  if (!s.treated) ally.hp = Math.ceil(ally.maxHp / 2);          // the leg you did not see to
  w.npcs.splice(w.npcs.indexOf(npc), 1);
  Game.party.push(ally);
  s.joined = true;
  refreshActors(w);
  playSound('quest');
  say(w, 'THE DOG FALLS IN AT YOUR HEEL AS IF IT HAD ALWAYS WALKED THERE. SOOT JOINS YOU.', 'm2');
  sootLearn();
}
/* Back on his feet with a quarter of his health. Called when a fight is won and whenever you arrive somewhere. */
function sootGetsUp(){
  const a = sootAlly();
  if (!a || a.alive) return false;
  a.alive = true; a.hp = Math.max(1, Math.ceil(a.maxHp / 4)); a.deadFor = undefined;
  return true;
}
/* combat.js tells us when something dies on his turn */
function sootKilled(){ sootState().kills++; }
{ const after = afterFight;        // ending.js: called whenever a fight is won
  afterFight = function(w){
    const a = sootAlly();
    if (a){
      const s = sootState();
      if (sootGetsUp()){ refreshActors(w); say(w, 'SOOT GETS UP, SHAKES HIMSELF, AND LIMPS OVER TO YOU.', 'c4'); }
      if (++s.fights % 3 === 0) s.bond++;
      sootLearn();
    }
    after(w);
  }; }

/* ---------- 4. talking to him ---------- */
const SOOT_MEAT_HEALS = 10;
function sootMood(a){
  const s = sootState();
  const mood = a.hp * 2 < a.maxHp ? 'SOOT IS FAVOURING ONE LEG AND PRETENDING NOT TO.'
    : s.bond < 3  ? 'SOOT WATCHES YOUR HANDS, NOT YOUR FACE. HE HAS NOT DECIDED ABOUT YOU YET.'
    : s.bond < 7  ? 'SOOT THUMPS HIS TAIL ONCE, WHICH FROM HIM IS A SPEECH.'
    : s.bond < 12 ? 'SOOT LEANS HIS WHOLE WEIGHT AGAINST YOUR KNEE. THE GLASS ALONG HIS BACK GLOWS A LITTLE BRIGHTER.'
    :               'SOOT LOOKS AT YOU THE WAY THE LAMPS LOOK AT PIP. YOU ARE HIS, AND THAT IS THAT.';
  return mood + ' (HEALTH ' + a.hp + '/' + a.maxHp + ', BOND ' + s.bond + ')';
}
const SOOT_LINES = {
  start:{ text:() => sootMood(Talk.npc),
    options:[
      { label:'SCRATCH HIM BEHIND THE EARS.', run(){
          const s = sootState();
          if (s.petDay === today()) return 'HE ROLLS OVER AND SHOWS YOU HIS BELLY. THE SHARDS ON HIS BACK CLINK ON THE STONES. WUFF.';
          s.petDay = today(); sootBond(1);
          return 'HE GOES STILL, THEN SHUTS HIS EYES AND PUSHES HIS HEAD UP INTO YOUR HAND. HIS BACK LEG STARTS KICKING ON ITS OWN. (BOND +1)'; } },
      { label:'GIVE HIM DRIED MEAT.', off:ch => stackCount(ch, 'jerky') ? null : 'NO DRIED MEAT',
        run(w){ const s = sootState(), a = Talk.npc, ch = w.hero;
          setStack(ch, 'jerky', stackCount(ch, 'jerky') - 1); refreshCharacter(ch);
          a.hp = Math.min(a.maxHp, a.hp + SOOT_MEAT_HEALS);
          if (s.treatDay === today()) return 'GONE IN ONE SNAP. HE LOOKS AT YOUR PACK, THEN AT YOU, THEN AT YOUR PACK. (HEALTH +' + SOOT_MEAT_HEALS + ')';
          s.treatDay = today(); sootBond(1);
          return 'HE TAKES IT FROM YOUR FINGERS MORE GENTLY THAN YOU EXPECTED AND CARRIES IT OFF TWO STEPS TO EAT IT. (HEALTH +' + SOOT_MEAT_HEALS + ', BOND +1)'; } },
      { label:'HOLD STILL. (USES A BANDAGE)', off:ch => Talk.npc.hp >= Talk.npc.maxHp ? 'NOT HURT' : !stackCount(ch, 'bandage') ? 'NO BANDAGES' : null,
        run(w){ const a = Talk.npc, ch = w.hero, heal = STACKS.bandage.use.heal;
          setStack(ch, 'bandage', stackCount(ch, 'bandage') - 1); refreshCharacter(ch);
          a.hp = Math.min(a.maxHp, a.hp + roll(heal[0], heal[1]) + Math.floor(ch.skills.medicine / 15));
          return 'HE LETS YOU, AND ONLY TRIES TO EAT THE BANDAGE ONCE.'; } },
      { label:'WHAT CAN YOU DO, BOY?', to:'tricks' },
      { label:'LOOK AT HIS COLLAR.', to:'collar' },
      { label:'GOOD DOG.', leave:true }] },
  tricks:{ text(){
      const s = sootState(), has = SOOT_TRICKS.filter(t => t.has(s)), next = SOOT_TRICKS.filter(t => !t.has(s));
      return (has.length ? has.map(t => t.name + ': ' + t.what).join(' ') : 'HE BITES THINGS. HE IS VERY GOOD AT IT.')
        + (next.length ? ' STILL TO LEARN: ' + next.map(t => t.name + ' (' + t.how + ')').join(', ') + '.' : ' THERE IS NOTHING LEFT TO TEACH HIM.')
        + ' HE HAS PUT DOWN ' + s.kills + ' OF YOUR ENEMIES HIMSELF.'; } },
  collar:{ text:() => 'OLD LEATHER, MENDED MANY TIMES BY MANY HANDS. THE BRASS TAG IS STAMPED WITH A LAMP AND FOUR LETTERS: SOOT. ON THE BACK, WORN NEARLY SMOOTH: HE CARRIES THE LIGHT. IF LOST, FOLLOW HIM.'
      + (sootState().lampwright ? ' THE LAMPWRIGHT KNEW HIM AT ONCE.' : ' WHOEVER MADE THIS STAMPED THE SAME LAMP THAT IS CUT INTO EVERY WITCHLAMP POST IN THE REACH.') }
};
COMPANIONS.soot.lines = SOOT_LINES;

/* ---------- 5. the quest: THE BEAST AT THE WALL ----------
   Part 1: Warden Osk sends you to the Torn Pasture. Part 2: the trail leads to the Root Hollow and the
   trappers. Part 3: the beast itself, in their trap. You win it over, get it out and see to its leg, each
   in a way that suits your hero, with a rough way always open. Or you take its hide to Osk instead. */
STACKS.jerky = { name:'DRIED MEAT', weight:0.1, icon:'jerky', use:{ heal:[2,4] }, value:3, about:'TOUGH AS A BOOT SOLE AND NEARLY AS TASTY. HEALS 2-4 HEALTH. DOGS THINK BETTER OF IT THAN YOU DO.' };
ITEM_ICONS.jerky = ['lump', { a:'l3', b:'l1' }];          // art.js
const JERKY_COST = 6, JERKY_SOLD = 2;                     // an innkeeper sells two strips at a time

QUESTS.beast = { name:'THE BEAST AT THE WALL', giver:'WARDEN OSK',
  start(){ markPlaces('pasture'); },
  goal(){ const s = sootState();
    return s.joined ? 'THE BEAST WAS A DOG IN A TRAP, AND NOW IT IS YOUR DOG. TELL WARDEN OSK AT THE LASTLIGHT GATE.'
      : s.dead ? 'THE BEAST IS DEAD. TAKE THE NEWS TO WARDEN OSK AT THE LASTLIGHT GATE.'
      : s.calm ? 'THE BEAST IS A DOG IN A TRAP. GET IT OUT, OR DO NOT.'
      : s.pasture ? 'THE TRAIL FROM THE PASTURE LEADS NORTH-EAST TO A HOLLOW UNDER THE DEAD TREES. IT IS MARKED ON YOUR MAP.'
      : 'SOMETHING IS KILLING GOATS AT THE TORN PASTURE, SOUTH-EAST OF LASTLIGHT. IT IS MARKED ON YOUR MAP. GO AND READ THE GROUND.'; },
  ready(){ const s = sootState(); return !!(s.joined || s.dead); },
  reward:{ coin:60, xp:150 } };

addTalk('osk', [
  { label:'ANYTHING ELSE TROUBLING THE WALL?', to:'beast', show:() => !questState('beast') },
  { label:'ABOUT THE BEAST.', show:() => questOpen('beast'),
    run(){ const s = sootState();
      if (!questReady('beast')) return 'IT WAS AT THE PASTURE AGAIN LAST NIGHT. THE HERDER COUNTED THE EYES AND GOT TO ONE. GO AND LOOK, BEFORE THERE ARE NO GOATS LEFT TO LOSE.';
      return (s.dead ? 'A DOG. ALL THAT HOWLING, AND IT WAS A DOG IN A TRAP. YOU DID WHAT I ASKED, AND I WILL PAY WHAT I SAID. I JUST THOUGHT I WOULD FEEL BETTER ABOUT IT.'
        : 'THAT IS THE BEAST? IT IS SITTING ON MY FOOT. SO THE GOATS WERE THE TRAPPERS ALL ALONG, AND THIS ONE WAS ONLY HUNGRY AND IN THE WAY. KEEP HIM OFF THE CHICKENS AND HE IS WELCOME INSIDE THE WALL.') + ' ' + completeQuest('beast'); } }],
  { beast:{ text:'THE HERDER AT THE EAST PASTURE HAS LOST SIX GOATS IN SIX NIGHTS. HE SWEARS IT IS NO HOUND: BIG AS A CALF, ONE EYE BURNING LIKE A WITCHLAMP, GLASS GROWING OUT OF ITS BACK. THE NIGHT WATCH CALLS IT THE BEAST AND WILL NOT GO NEAR. 60 COIN TO WHOEVER ENDS IT.',
      options:[acceptOption('beast', 'I WILL GO AND LOOK.', 'THE PASTURE IS A SHORT WALK SOUTH-EAST. I HAVE MARKED IT FOR YOU. MIND THE ONE EYE.'), { label:'NOT MY TROUBLE.', to:'start' }] } });

/* Part 1: the pasture, a spot on the world map where something happens */
REACH_PLACES.push(
  { id:'pasture', x:30, y:13, name:'THE TORN PASTURE', icon:'hut',  event:'pasture', hidden:true },
  { id:'hollow',  x:33, y:9,  name:'THE ROOT HOLLOW',  icon:'camp', area:'hollow',   hidden:true });
const PASTURE_SEARCH_HOURS = 4, PASTURE_XP = 40;
SITE_EVENTS.pasture = function(ch){
  const s = sootState();
  if (!questOpen('beast') || s.pasture || s.joined || s.dead){
    showEvent('THE TORN PASTURE', s.pasture || s.joined || s.dead ? 'THE GOATS THAT ARE LEFT WATCH YOU FROM THE FAR FENCE. NOTHING HAS TROUBLED THEM SINCE.' : 'A GOAT PASTURE FENCED WITH OLD WIRE. THE HERDER LOOKS YOU OVER, DECIDES YOU ARE NOT HIS PROBLEM, AND GOES BACK TO MENDING IT.', [{ label:'WALK ON' }]);
    return;
  }
  const sharp = ch.skills.survival >= 30 || ch.stats.PER >= 6;
  const found = quick => () => {
    s.pasture = true; markPlaces('hollow'); playSound('quest');
    if (quick) grantXp(ch, PASTURE_XP); else Game.clock += PASTURE_SEARCH_HOURS * 60;
    showEvent('TWO SETS OF TRACKS', (quick ? 'YOU SEE IT AT ONCE. ' : 'IT TAKES YOU UNTIL THE LIGHT IS GOING. ') + 'THE GOATS WERE NOT TORN, THEY WERE CUT, AND BOOTS LED THEM AWAY. THE BIG PAW PRINTS COME AFTER, FOLLOWING THE BLOOD, ONE BACK FOOT DRAGGING A CHAIN. SOMEONE IS BAITING THE BEAST. BOTH TRAILS RUN NORTH-EAST TO THE DEAD TREES.' + (quick ? ' (+' + PASTURE_XP + ' XP)' : ''), [{ label:'OK' }]);
  };
  showEvent('THE TORN PASTURE', 'WIRE FENCE PULLED FLAT, TUFTS OF GOAT HAIR, AND A HERDER WHO HAS NOT SLEPT. HE POINTS AT THE CHURNED GROUND AND WILL NOT GO NEAR IT. SHARP EYES (PERCEPTION 6) OR SURVIVAL 30 WOULD READ IT QUICKLY.', [
    { label:'READ THE TRACKS', disabled:!sharp, run:found(true) },
    { label:'SEARCH ALL DAY', run:found(false) },
    { label:'LEAVE' }]);
};

/* Part 2: the hollow. Three trappers, their fire, their locker, and what they caught (D). */
AREAS.hollow = { id:'hollow', name:'THE ROOT HOLLOW',
  intro:'A CAMP UNDER THE ROOTS OF A FALLEN TREE. SKINNING FRAMES, A COOKFIRE, AND A LOW GROWL THAT NEVER QUITE STOPS.',
  ground:rows14('..............'),
  objects:[
"..s.......s...",
"......r.......",
"...t......t...",
".......f......",
"....v.....g...",
"..L...........",
".........v..s.",
"..............",
"...r......D...",
"............r.",
"..s...........",
".H............",
"X.....s.......",
".............."],
  people:{ D:'soot' },
  loot:{ L:{ name:"TRAPPERS' LOCKER", items:() => [makeStack('jerky', 3), makeStack('hide', 2), makeStack('rounds', 8), makeStack('coin', 35)] } } };

/* Part 3: the beast in the trap. One line of talk whose options change as you get further. */
const trappersLeft = () => world.enemies.some(e => e.alive);
const wildStep = (when, o) => ({ ...o, show:() => !trappersLeft() && when(sootState()) });
const needOff = need => ch => meetsNeed(ch, need) ? null : 'TOO LOW';
const scrape = (w, n) => { w.hero.hp = Math.max(1, w.hero.hp - n); w.hero.shake = 250; playSound('bite'); };
const calmed = (s, gently) => { s.calm = true; if (gently) s.bond++; };
PEOPLE.soot = { name:'THE BEAST', role:'IN AN IRON TRAP', beast:true,
  rooted:true,           // town.js: does not wander
  picture:() => sootState().freed ? sootSprite('sootSit') : sootTrapSprite(),
  lines:{
    start:{ text(){ const s = sootState();
        return trappersLeft() ? 'IT THROWS ITSELF AT THE END OF THE CHAIN, TOWARDS THE TRAPPERS, NOT YOU. THIS IS NO TIME FOR IT.'
          : !s.calm ? 'NOT A BEAST. A DOG, HUGE AND HALF STARVED, WITH SHARDS OF LAMP GLASS GROWN ALONG ITS SPINE AND ONE EYE THAT BURNS LIKE A WITCHLAMP. AN IRON TRAP HAS ITS BACK LEG. IT GROWLS WITHOUT STOPPING, AND IT IS SHAKING.'
          : !s.freed ? 'THE GROWL HAS STOPPED. IT WATCHES YOUR HANDS. THE TRAP IS REAVER WORK: TWO TOOTHED JAWS, A SPRING AS THICK AS YOUR WRIST AND A CATCH RUSTED SHUT.'
          : !s.treated && !s.legLeft ? 'IT STANDS, TRIES THE LEG, AND SITS DOWN AGAIN QUICKLY. THE WOUND IS DEEP BUT CLEAN. IT LOOKS AT THE LEG, AND THEN AT YOU.'
          : 'IT SITS IN FRONT OF YOU, VERY STRAIGHT, AS IF WAITING TO BE TOLD SOMETHING. THE BRASS TAG ON ITS COLLAR SAYS: SOOT.'; },
      options:[
        /* winning it over */
        wildStep(s => !s.calm, { label:'HOLD OUT A STRIP OF DRIED MEAT, AND WAIT.', off:ch => stackCount(ch, 'jerky') ? null : 'NO DRIED MEAT',
          run(w){ setStack(w.hero, 'jerky', stackCount(w.hero, 'jerky') - 1); refreshCharacter(w.hero); calmed(sootState(), true);
            return 'A LONG MINUTE. THEN IT STRETCHES ITS NECK AS FAR AS THE CHAIN ALLOWS AND TAKES THE MEAT WITHOUT TOUCHING YOUR FINGERS. THE GROWL STOPS.'; } }),
        wildStep(s => !s.calm, { label:'[SURVIVAL 35] SIT DOWN UPWIND AND LET IT SMELL YOU.', off:needOff({ skill:'survival', value:35 }),
          run(){ calmed(sootState(), true); return 'YOU SIT WITH YOUR BACK HALF TURNED, THE WAY YOU WOULD WITH ANY CORNERED THING. AFTER A WHILE THE GROWL RUNS DOWN LIKE A CLOCK, AND A WET NOSE TOUCHES YOUR ELBOW.'; } }),
        wildStep(s => !s.calm, { label:'[WHISPERING 30] HUSH. NOBODY WILL HURT YOU NOW.', off:needOff({ skill:'whisper', value:30 }),
          run(){ calmed(sootState(), true); return 'YOU PUT THE WORDS WHERE IT CAN FEEL THEM. THE SHARDS ON ITS BACK DIM FROM WHITE TO A SOFT GLOW, AND IT LAYS ITS HEAD ON ITS PAWS.'; } }),
        wildStep(s => !s.calm, { label:'REACH FOR THE TRAP ANYWAY.',
          run(w){ const bite = roll(4, 8); scrape(w, bite); calmed(sootState(), false);
            return 'IT HAS YOUR ARM BEFORE YOU SEE IT MOVE. THEN IT LETS GO JUST AS FAST, EARS FLAT, AS IF ASHAMED. IT DOES NOT GROWL AGAIN. (' + bite + ' DAMAGE)'; } }),
        wildStep(s => !s.freed, { label:'END IT. OSK PAYS FOR THE BEAST, NOT FOR A DOG.', to:'kill' }),
        /* the trap */
        wildStep(s => s.calm && !s.freed, { label:'[STRENGTH 6] FORCE THE JAWS APART.', off:needOff({ stat:'STR', value:6 }),
          run(){ sootState().freed = true; return 'THE SPRING FIGHTS YOU ALL THE WAY. THE DOG DRAGS ITS LEG OUT THE MOMENT THERE IS ROOM, AND THE JAWS SNAP SHUT ON NOTHING.'; } }),
        wildStep(s => s.calm && !s.freed, { label:'[LOCKS + TRAPS 30] SPRING THE CATCH.', off:needOff({ skill:'locks', value:30 }),
          run(){ sootState().freed = true; return 'A KNIFE POINT IN THE RIGHT PLACE AND THE CATCH LETS GO. THE JAWS FALL OPEN LIKE A BOOK.'; } }),
        wildStep(s => s.calm && !s.freed, { label:'TAKE THE HINGE APART. (NEEDS A TOOL ROLL)', off:ch => stackCount(ch, 'toolRoll') ? null : 'NO TOOL ROLL',
          run(){ sootState().freed = true; return 'TWO PINS AND A RUSTED BOLT. THE DOG WATCHES EVERY TURN OF THE PLIERS. THE TRAP COMES APART IN YOUR HANDS.'; } }),
        wildStep(s => s.calm && !s.freed, { label:'HEAVE AT IT UNTIL SOMETHING GIVES.',
          run(w){ scrape(w, 5); sootState().freed = true; return 'SOMETHING GIVES: FIRST YOUR FINGERS, THEN THE HINGE. THE DOG IS OUT. (5 DAMAGE)'; } }),
        /* the leg */
        wildStep(s => s.freed && !s.treated && !s.legLeft, { label:'BIND THE LEG. (USES A BANDAGE)', off:ch => stackCount(ch, 'bandage') ? null : 'NO BANDAGES',
          run(w){ setStack(w.hero, 'bandage', stackCount(w.hero, 'bandage') - 1); refreshCharacter(w.hero); const s = sootState(); s.treated = true; s.bond++;
            return 'IT HOLDS THE LEG OUT TO YOU AND LOOKS THE OTHER WAY UNTIL YOU ARE DONE.'; } }),
        wildStep(s => s.freed && !s.treated && !s.legLeft, { label:'[MEDICINE 40] SPLINT IT WITH A STICK AND YOUR BELT.', off:needOff({ skill:'medicine', value:40 }),
          run(){ const s = sootState(); s.treated = true; s.bond++; return 'NOT YOUR NEATEST WORK, BUT IT WILL HOLD. THE DOG TESTS IT, AND ITS TAIL MOVES FOR THE FIRST TIME.'; } }),
        wildStep(s => s.freed && !s.treated && !s.legLeft, { label:'IT WILL HAVE TO WALK IT OFF.', run(){ sootState().legLeft = true; return 'IT LICKS THE WOUND ITSELF, THOROUGHLY, AND GETS UP ON THREE LEGS.'; } }),
        /* and away */
        wildStep(s => s.freed && (s.treated || s.legLeft), { label:'COME ON, THEN, SOOT. WITH ME.', leave:true, run(w){ sootJoins(w, Talk.npc); } }),
        { label:'STEP BACK.', leave:true }] },
    kill:{ text:'IT WATCHES YOU DRAW. IT DOES NOT PULL AT THE CHAIN. THE BURNING EYE DIMS A LITTLE, THE WAY A LAMP DOES WHEN IT IS TURNED DOWN FOR THE NIGHT.',
      options:[
        { label:'DO IT.', leave:true, run(w){ const s = sootState(); s.dead = true;
            w.npcs.splice(w.npcs.indexOf(Talk.npc), 1); refreshActors(w);
            takeItem(w.hero, makeStack('hide', 1)); takeItem(w.hero, makeStack('glass', 2));
            say(w, 'IT IS QUICK. THE LIGHT GOES OUT OF THE GLASS ON ITS BACK. YOU TAKE WHAT OSK WILL WANT TO SEE.', 'c3'); } },
        { label:'NO. PUT THE WEAPON AWAY.', to:'start' }] }
  } };

/* ---------- 6. people who know him ---------- */
addTalk('pip', [{ label:'DO YOU KNOW THIS DOG?', show:() => !!sootAlly() && !sootState().pip,
  run(w){ sootState().pip = true; takeItem(w.hero, makeStack('jerky', 2)); refreshCharacter(w.hero); sootBond(1);
    return 'SOOT! THE LAMPS ALL LEANED WHEN HE CAME IN, DID YOU SEE? HE USED TO WALK THE ROUNDS WITH THE OLD LAMPLIGHTER BEFORE ME, AND THEN ONE WINTER HE WENT EAST AND DID NOT COME BACK. HERE, HE LIKES THESE. (DRIED MEAT X2, BOND +1)'; } }]);
addTalk('lampwright', [{ label:'THIS HOUND WEARS YOUR MARK.', show:() => !!sootAlly() && !sootState().lampwright,
  run(){ sootState().lampwright = true; sootBond(2);
    return 'SO ONE OF THEM STILL WALKS. I BRED THEM TO CARRY A SPLINTER OF THE LAMP FROM POST TO POST, WHEN THE ROADS WERE NEW. IT GREW INTO THEM. HE HAS BEEN TRYING TO COME HOME FOR LONGER THAN YOU HAVE BEEN ALIVE, AND YOU ARE THE ONE WHO BROUGHT HIM. COME HERE, SOOT. LET ME MEND WHAT THE YEARS DID. (BOND +2)'; } }]);
for (const id of ['jory', 'nim']) addTalk(id, [{ label:'DRIED MEAT FOR THE ROAD. (' + JERKY_SOLD + ' STRIPS)', cost:() => JERKY_COST,
  run(w){ payCoin(w.hero, -JERKY_COST); takeItem(w.hero, makeStack('jerky', JERKY_SOLD)); refreshCharacter(w.hero);
    return sootAlly() ? 'FOR HIM, I SUPPOSE. HE HAS BEEN STARING AT THE HOOK IT HANGS ON SINCE YOU CAME IN.' : 'IT KEEPS FOR A YEAR AND TASTES LIKE IT ALREADY HAS.'; } }]);
