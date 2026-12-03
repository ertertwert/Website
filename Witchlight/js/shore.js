/* shore.js
   THE GREY SHORE: the second map, east of the Still Green. It opens when the main quest is finished
   (ask the Lampwright for the road east) and it is a separate map: M shows only the map you are on.
   This file holds the map itself and the rules of travelling on it. Its places are in shoreplaces.js,
   and its people, quests and story in shorefolk.js.
     p salt grass   d grey dunes   m fog marsh   c drowned streets   o the sea (no way through)
     = old road     ^ hills        t dead woods  ~ blighted ground
   Everything here is written for a hero of level 20 and up, and every number is a (guess). */

const SHORE_ROWS = [
"^^p^^^p^^^^^p^^^pp^^p^m^^^^^^^^^^^^pppp^p^^^pp^p^p^p^^^d^ooooooooooooooo",
"^^^^pppppppppppppmmpmmmpmmmmmmmmmmmmmppppppppppppppppppdddoooooooooooooo",
"^^^^ppppppppppppmmmmmmmmmmmmmmmmmmmmmmmmmmmppppppppppppdddoooooooooooooo",
"^^^^^pppppppppmmmmmmmmmmmmmmmmmmmmmmmoommmmmmppppppppppdddoooooooooooooo",
"^^^^^pppppppmmmmmmmmmmmomommmmmmmmmmmmmmmmmmm=pppppppppdddoooooooooooooo",
"^^^^pppptttpmpmmmmmmmmmomommmmmmmmmmmmmommmmmpmppppppppdddoooooooooooooo",
"^^^^^pttttppmmmmmmmmmmmmommmm=mmmmmmmmmmmmmmmmpmpppppppdddoooooooooooooo",
"^^^^^ptttttppmmmmmmmmmmmmmmmmmmmoommmmmmmmmmmpmmmmppppdddooooooooooooooo",
"^^^pppttttttppmmmmmmmmmmmmmmmmmmoommmmmmmmmmmppmmmmmppdddooooooooooooooo",
"^^^pppttttttpppmmmmmmmmmmmmmmmmmmoommmmmmmmpmpmmmmmpppdddooooooooooooooo",
"^^^ppptttttpppppppmmmmmmmmmmmmmmmmmmmmmmmppppmmmmmppppdddooooooooooooooo",
"^^pppppptttp^^pppppppmpmmmmmmmmmmmmpmppmmpppppmmmmppppdddooooooooooooooo",
"^ppppppppp^^^^^ppppppmppppppmmpppmmppppppppppppppppppppddddooooooooooooo",
"^pppppppp^^^^^^^pppppppppppppppppppppppppppppppppppppppdd=dooooooooooooo",
"^ppppppppp^^^^^^pppppppppppppppppppppppp^pppppppppppp=====dooooooooooooo",
"^ppppppppp^^^^^pppppppppppppppppppppp^^^^^^pppppppppp=dddooooooooooooooo",
"^ppppppppp^^^^pppppppppppppppppppppppp^^^^p^ppppppppp=dddooooooooooooooo",
"^^ppppppppp^^p^pppppttppppppppppppppppp^^^^pppppppppp=ddoooooooooooooooo",
"^^^ppppppppppppppppttttpppppppppp~pp==================dooooooooooooooooo",
"^pppppppppppppppptttttttppppppppp~~p=pp^p^pppppppppddddooooooooooooooooo",
"^p===================================pppppppppttppdddooooooooooooooooooo",
"^pppppppppppppppptttttttpppppp=p~~~~p~ppppppptttpdddoooooooooooooooooooo",
"^^^^ppppppppppppppttttttpppppp=p~~~~~ppppppptttttddooooooooooooooooooooo",
"^^^^^pppppppppp~ppppttpppppppp=ppp~~pppppppppttt=ddooooooooooooooooooooo",
"^^^^pppppppp~~~~~ppppppppppppp=pp~ppppppppppppptdddooooooooooooooooooooo",
"^^^^pppppppp~~~~ppppppcccccccc=cccccppppccppcccccccooooooooooooooooooooo",
"^^^^ppppppppp~~~~pppppcccccccc=cccppccppccppccccoooooooooooooooooooooooo",
"^^^pppppppppppppp^p^ppcccccccc=cccppccppccppcccccoodddoooooooooooooooooo",
"^^^^ppppppppppppp^^^^pcccccccc=pccccppccccccccccccod=doooooooooooooooooo",
"^^^ppppppppppppp^^^^^pcccccccc=pccccppcccccccccccccdddoooooooooooooooooo",
"^^^ppppp^ppppppp^^^^^^ccccccpp=cccppccppccccccccccddooccoocooooooooooooo",
"^pppppp^^^^^p=pp^^^^^pccccccpp=cccppccppccccccccccdddoccoocooooooooooooo",
"^^pppp^^^^^^ppppp^^^ppcccccccc=cppccccccccppppcccccpppdddccooooooooooooo",
"^ppppp^^^^^^^pppp^^^ppcccccccc=============pppcccccpppdddccooooooooooooo",
"^ppppp^^^^^^^pppppppppccppccccccccppccccccccppppppcpppdddocooooooooooooo",
"^pppp^^^^^^^^pppppppppccppccccccccppccccccccppppppcpppdddocooooooooooooo",
"^^^pp^^^^^^^^pppppppppppppccccccccccccccccccppppccppppdddcoooooooooooooo",
"^^ppppp^^^^^^pppppppppppppccccccccccccccccccppppccppppdddcoooooooooooooo",
"^^^ppppppp^pppppppppppccccppccccccccccppppccppppppcpppdddocooooooooooooo",
"^^^ppppppppppppppppppppppppppppppppppppppppppppppppppppdddoooooooooooooo"];
const SHORE_PLACES = [
  { id:'rim',        x:2,  y:20, name:'THE RIM PASS',          icon:'cairn',  event:'rim', seen:true },
  { id:'quay',       x:53, y:18, name:'LANTERN QUAY',          icon:'town',   area:'quay', seen:true },
  { id:'undercroft', x:30, y:26, name:'THE UNDERCROFT',        icon:'vault',  area:'undercroft' },
  { id:'causeway',   x:57, y:13, name:'THE CAUSEWAY',          icon:'door',   event:'causeway' },
  { id:'needle',     x:63, y:10, name:'THE SISTER LAMP',       icon:'tower', seen:true },                           // out on its rock: you reach it by the causeway
  { id:'quarter',    x:42, y:33, name:'THE DROWNED QUARTER',   icon:'ruin',   area:'quarter1' },
  { id:'lampworks',  x:13, y:31, name:'THE LAMPWORKS',         icon:'works',  area:'works1', hidden:true },
  { id:'cove',       x:52, y:28, name:"THE WRECKERS' COVE",    icon:'camp',   event:'cove' },
  { id:'fenhut',     x:29, y:6,  name:'THE EEL-HOUSE',         icon:'hut',    area:'fenhut' },
  { id:'shrine',     x:45, y:4,  name:'THE WHALEBONE RING',    icon:'stone',  event:'shrine', hidden:true },
  { id:'wreck',      x:48, y:23, name:"THE GULL'S MERCY",      icon:'ship',   event:'wreck' }
];
Object.assign(WORLD_ICONS, {
  tower:["....yMy.....","...kMMMk....","...kkkkk....","....kWk.....","....kCk.....","....kWk.....","....kCk.....","...kWWWk....","...kCCCk....","..kkkkkkk...",".kcccccccck.","............"],
  ship: ["............",".....k......",".....kk.....",".....kWk....",".....kWWk...",".....k.kk...","kk...k....kk","kPkkkkkkkkPk",".kPPPPPPPPk.","..kPPPPPPk..","...kkkkkk...","............"]
});

/* What you meet on the road here. The letters are this map's own: see SHORE_CODES. people: they can be talked to or paid. */
const SHORE_CODES = { h:'marshLurker', y:'lanternMoth', v:'wrecker', g:'wreckerShot', z:'drowned', e:'drone', k:'shellback', 1:'coveQueen', 2:'foreman', 3:'falseKeeper' };
function shoreFoes(ch, land){
  const r = d100(), wreckers = { foes: r % 2 ? 'vgv' : 'vgg', name:'WRECKERS', people:true, sound:'YOU WAKE TO A HOOK DRAGGING ON STONE. ' };
  if (land === 'm') return { foes:'h'.repeat(roll(2, 3)), name:'MARSH LURKERS', sound:'YOU WAKE TO SOMETHING WET BREATHING. ' };
  if (land === 'c') return r <= 55 ? { foes:'z'.repeat(roll(2, 4)), name:'DROWNED', sound:'YOU WAKE TO SLOW, DRIPPING FOOTSTEPS. ' }
                                   : { foes:'e'.repeat(roll(2, 3)), name:'LAMPWORK DRONES', sound:'YOU WAKE TO A HUM LIKE A HELD NOTE. ' };
  if (land === 'd') return r <= 50 ? { foes:'k'.repeat(roll(1, 2)), name:'SHELLBACKS', sound:'YOU WAKE TO THE SAND MOVING. ' } : wreckers;
  if (isNight(Game.clock) && r <= 60) return { foes:'y'.repeat(roll(2, 4)), name:'LANTERN MOTHS', sound:'YOU WAKE TO A LIGHT THAT IS NOT YOUR FIRE. ' };
  return r <= 40 || Game.flags.coveDone ? { foes:'z'.repeat(roll(2, 3)), name:'DROWNED', sound:'YOU WAKE TO SLOW, DRIPPING FOOTSTEPS. ' } : wreckers;
}
REGIONS.shore = { name:'THE GREY SHORE', rows:SHORE_ROWS, places:SHORE_PLACES, music:'shore',
  foes:shoreFoes, codes:SHORE_CODES,
  ground:land => land === 'c' ? 'f' : land === 'd' ? 'n' : 'g' };

/* ---------- places where something simply happens ---------- */
/* Can you get out to the lighthouse, and into it? Each has two answers, so no hero needs every skill (shorefolk.js). */
const canCross = () => stackCount(Game.hero, 'tideWheel') > 0 || !!Game.flags.boat || !!Game.kills.coveQueen;      // the wheel, the Queen's promise, or her empty boats
const canOpen = () => stackCount(Game.hero, 'lens') > 0;
Object.assign(SITE_EVENTS, {
  rim(){
    showEvent('THE RIM PASS', 'A NOTCH IN THE HILLS. BEHIND YOU, THROUGH IT, THE STILL GREEN AND THE WHOLE BURNED REACH. AHEAD, GREY GRASS RUNNING DOWN TO A SEA THAT IS STILL THERE.', [
      { label:'GO BACK WEST', run(){ crossRegion('reach', 'door'); say(world, 'YOU COME DOWN OUT OF THE HILLS BY THE LAST DOOR.', 'c4'); } },
      { label:'STAY ON THE SHORE' }]);
  },
  causeway(){
    if (Game.kills.falseKeeper && !Game.flags.sisterEnd){ sisterChoice(); return; }            // shorefolk.js: the fight is won but the choice was never made
    const cross = canCross(), open = canOpen();
    const how = stackCount(Game.hero, 'tideWheel') ? 'YOU SET THE TIDE WHEEL IN ITS SOCKET AND LEAN ON IT. THE SEA DRAWS BACK FROM THE STONES LIKE A BREATH TAKEN.'
      : Game.flags.boat ? 'THE COVE QUEEN\'S BOAT IS WAITING, AS PROMISED. FOUR OARS TAKE YOU OUT THROUGH THE FOG TO THE ROCK.'
      : 'YOU DRAG ONE OF THE DEAD QUEEN\'S BOATS DOWN THE SHINGLE AND ROW OUT THROUGH THE FOG ALONE.';
    if (cross && open) showEvent('THE CAUSEWAY', how + ' AT THE FOOT OF THE TOWER THE LENS FITS THE DOOR, AND THE DOOR OPENS.', [{ label:'GO IN', run:() => enterArea('light1') }, { label:'NOT YET' }]);
    else showEvent('THE CAUSEWAY', 'A ROAD OF BLACK STONE RUNS OUT INTO THE SEA TOWARD THE LIGHTHOUSE ON ITS ROCK, AND GOES UNDER AFTER TWENTY PACES. THE LIGHT ABOVE IS THE WRONG COLOUR.'
      + (cross ? ' YOU HAVE A WAY ACROSS.' : ' YOU NEED A WAY ACROSS: THE TIDE WHEEL FROM THE DROWNED QUARTER, OR ONE OF THE WRECKERS\' BOATS.')
      + (open ? ' YOU HAVE THE LENS FOR THE DOOR.' : ' AND THE DOOR, THEY SAY, OPENS ONLY TO A KEEPER\'S LENS.'), [{ label:'TURN BACK' }]);
  },
  /* one gift, and which one depends on who you are */
  shrine(ch){
    if (Game.flags.shrine){ showEvent('THE WHALEBONE RING', 'THE BONES STAND AS THEY STOOD. THE TIDE HAS TAKEN BACK WHAT IT LENT YOU.', [{ label:'OK' }]); return; }
    const done = (title, line, xp, give) => { Game.flags.shrine = title; const got = give(); const up = grantXp(ch, xp);
      showEvent(title, line + (got ? ' ' + got : '') + ' +' + xp + ' XP.' + (up ? ' YOU REACH LEVEL ' + ch.level + '!' : ''), [{ label:'OK' }]); };
    showEvent('THE WHALEBONE RING', 'TWELVE RIBS TALLER THAN A HOUSE, SET IN A RING IN THE MARSH. THE FOG DOES NOT COME INSIDE IT. WHATEVER YOU DO HERE, YOU FEEL, YOU MAY DO ONLY ONCE.', [
      { label:'WHISPERING 90', disabled: ch.skills.whisper < 90, run:() => done('THE RING ANSWERS', 'YOU ASK THE BONES WHAT THEY REMEMBER. THEY REMEMBER THE WHOLE COAST, AND NOW SO DO YOU. EVERY PLACE ON THE SHORE IS MARKED.', 600,
          () => { for (const l of SHORE_PLACES) Game.known[l.id] = true; ch.skills.whisper = Math.min(SKILL_MAX, ch.skills.whisper + 5); checkSpells(ch); return 'WHISPERING +5.'; }) },
      { label:'MEDICINE 90', disabled: ch.skills.medicine < 90, run:() => done('WHAT GROWS HERE', 'INSIDE THE RING, AND NOWHERE ELSE, GROWS A PALE WEED THE OLD BOOKS CALL KEEPER\'S THUMB. YOU KNOW WHAT TO DO WITH IT.', 400,
          () => { const got = [makeStack('tonic', 5), makeStack('salve', 5)]; for (const i of got) takeItem(ch, i); return 'YOU MAKE ' + got.map(itemName).join(', ') + '.'; }) },
      { label:'LUCK 8', disabled: ch.stats.LCK < 8, run:() => done('SOMETHING SHINES', 'YOU KICK THE MUD AT THE FOOT OF THE TALLEST RIB, FOR NO REASON, AND SOMETHING SHINES.', 300,
          () => { const coin = coinGain(500); payCoin(ch, coin); return 'A PURSE OF OLD-WORLD SILVER: +' + coin + ' COIN.'; }) },
      { label:'WALK ON' }]);
  },
  wreck(ch){
    Game.flags.sawWreck = true;                                          // the fog-pilot's brother lies here (shorefolk.js)
    if (Game.flags.wreck){ showEvent("THE GULL'S MERCY", 'THE HULL LIES OPEN TO THE SKY. YOU HAVE TAKEN WHAT WAS WORTH TAKING. A PILOT\'S COAT STILL HANGS ON A NAIL BY THE WHEEL.', [{ label:'OK' }]); return; }
    const done = (title, line, xp, items) => { Game.flags.wreck = title; const got = thinPurse(items); for (const i of got) takeItem(ch, i); const up = grantXp(ch, xp);
      showEvent(title, line + ' YOU TAKE ' + got.map(itemName).join(', ') + '. +' + xp + ' XP.' + (up ? ' YOU REACH LEVEL ' + ch.level + '!' : ''), [{ label:'OK' }]); };
    const chance = lockChance(ch, 110);
    showEvent("THE GULL'S MERCY", 'A SHIP, WHOLE, LYING ON HER SIDE IN THE DUNES A MILE FROM THE WATER. SHE FOLLOWED THE WRONG LIGHT. A PILOT\'S COAT HANGS BY THE WHEEL, AND THE STRONGROOM DOOR IS STILL SHUT.', [
      { label:'PICK IT ' + chance + '%', run(){ if (d100() <= chance) done('THE LOCK GIVES', 'SALT HAS EATEN THE WARDS, BUT NOT ENOUGH TO STOP YOU.', 400, [makeStack('coin', 450), makeStack('cells', 6), makeHead('pilotCap')]);
          else { Game.flags.wreck = 'JAMMED'; showEvent('THE LOCK JAMS', 'SOMETHING INSIDE THE DOOR SHEARS, AND IT WILL NEVER OPEN FOR ANYONE NOW.', [{ label:'OK' }]); } } },
      { label:'STRENGTH 8', disabled: ch.stats.STR < 8, run:() => done('THE DOOR COMES OFF', 'YOU PUT YOUR SHOULDER TO IT UNTIL THE HINGES TEAR OUT OF THE ROTTEN FRAME. HALF OF WHAT WAS INSIDE IS UNDER THE DOOR NOW.', 300, [makeStack('coin', 250), makeStack('cells', 3)]) },
      { label:'TINKERING 90', disabled: ch.skills.tinker < 90, run:() => done('STRIPPED TO THE RIBS', 'YOU LEAVE THE STRONGROOM AND TAKE THE SHIP INSTEAD: BRASS, WIRE, AND THE WHOLE STEERING ENGINE.', 400, [makeStack('scrap', 14), makeStack('cells', 4), makeStack('toolRoll', 1)]) },
      { label:'WALK ON' }]);
  }
});
