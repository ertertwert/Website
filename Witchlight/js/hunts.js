/* hunts.js
   Named things to hunt on the world map.

   1. BOUNTIES. One person in each town keeps the bounty board. A bounty names one notorious creature or
      killer and marks where it was last seen (a red ! on your map). Walk there, kill it, and claim the coin
      at any board. Then there is another. The list is BOUNTIES: each is a named, much tougher one of a kind
      of enemy that already exists, so it uses that enemy's picture.
   2. TERRORS. Only in new game plus: two things that were not in the world the first time round. They find
      you on the road, they are worth a great deal of XP, and each sits on a hoard with a weapon you cannot
      get any other way. Each is killed once per time round.
   Every number in this file is a (guess). */

/* ---------- 1. bounties ---------- */
const BOUNTIES = {
  reach:[
    { id:'gnash',       base:'ashHound',      name:'OLD GNASH',        pack:'hh', hp:140, xp:300,  coin:150,  about:'AN ASH HOUND GONE GREY ROUND THE MUZZLE, AS BIG AS A PONY. IT HAS EATEN THREE SHEPHERDS AND A WARDEN.' },
    { id:'marrowjack',  base:'reaverBrute',   name:'MARROWJACK',       pack:'vg', hp:220, xp:500,  coin:300,  about:'A REAVER WHO BREAKS LEGS FOR THE SOUND OF IT. RIDES WITH TWO WHO LAUGH AT HIS JOKES.' },
    { id:'glassmother', base:'glassStalker',  name:'GLASS MOTHER',     pack:'kk', hp:260, xp:700,  coin:500,  about:'THE STALKER THE OTHER STALKERS FOLLOW. SHE RINGS WHEN SHE WALKS. PEOPLE HEAR IT AND STAY INDOORS.' },
    { id:'cinderking',  base:'cinderStalker', name:'KING CINDER',      pack:'jj', hp:360, xp:1000, coin:800,  about:'IT CAME OUT OF THE BARRENS STILL BURNING AND HAS NOT GONE OUT. WHOLE CARAVANS HAVE TURNED BACK FOR IT.' },
    { id:'redmaw',      base:'ashmaw',        name:'RED MAW',          pack:'',   hp:520, xp:1600, coin:1200, about:'AN ASHMAW OLD ENOUGH TO HAVE A NAME IN FOUR TOWNS. THE NAME IS THE SAME IN ALL OF THEM.' }],
  shore:[
    { id:'bogfather',   base:'marshLurker',   name:'BOG FATHER',       pack:'hh',  hp:420, xp:1400, coin:900,  about:'THE FEN HAS ONE LURKER THE OTHERS MAKE ROOM FOR. THE EEL-FISHERS LEAVE IT A SHARE.' },
    { id:'captainsalt', base:'wrecker',       name:'CAPTAIN SALT',     pack:'vgg', hp:460, xp:1600, coin:1100, about:'CAST OUT BY THE COVE FOR BEING TOO FOND OF THE WORK. STILL LIGHTS FALSE FIRES. STILL HAS A CREW.' },
    { id:'bosun',       base:'drowned',       name:'THE BOSUN',        pack:'zz',  hp:520, xp:1800, coin:1300, about:'A DROWNED SAILOR WHO STILL CALLS THE WATCH. THE OTHERS STILL ANSWER.' },
    { id:'unitnine',    base:'drone',         name:'UNIT NINE',        pack:'ee',  hp:480, xp:2000, coin:1500, about:'A LAMPWORK DRONE THAT LEFT THE WORKS. IT HAS BEEN IMPROVING ITSELF WITH PARTS FROM TRAVELLERS.' },
    { id:'ironsides',   base:'shellback',     name:'OLD IRONSIDES',    pack:'k',   hp:700, xp:2400, coin:1800, about:'A SHELLBACK WITH A SHIP\'S ANCHOR GROWN INTO ITS SHELL. NOBODY KNOWS WHICH SHIP.' }]
};
/* each bounty is a real enemy of its own, made from its base kind: tougher, hits harder, and counts as a boss */
for (const list of Object.values(BOUNTIES)) for (const b of list){
  const base = ENEMIES[b.base];
  ENEMIES[b.id] = { ...base, name:b.name, hp:b.hp, xp:b.xp, boss:true, evasion:base.evasion + 4,
    attack:{ ...base.attack, skill:base.attack.skill + 10, dmg:base.attack.dmg.map(n => Math.round(n * 1.5)) } };
}
const HUNT_CODE = '8';            // the map letter for whatever is being hunted, in its own fight only
const BOARD_KEEPERS = ['osk', 'halda', 'vale', 'mott', 'marl'];
const huntOf = () => Game.flags.hunt || null;
const huntEntry = h => BOUNTIES[h.region].find(b => b.id === h.id);
const huntDone = h => (Game.kills[h.id] || 0) > h.had;
const huntPay = b => coinGain(b.coin);
/* The next bounty for the map you are on: they come in order, and start again after the last. */
function postBounty(){
  const list = BOUNTIES[Game.region] || BOUNTIES.reach, key = 'hunts_' + Game.region, b = list[(Game.flags[key] || 0) % list.length];
  const spot = farSpot(8, 20);          // roadside.js
  if (!spot) return 'THE BOARD IS BARE TODAY. ASK AGAIN ANOTHER TIME.';
  Game.flags.hunt = { id:b.id, region:Game.region, x:spot.x, y:spot.y, had:Game.kills[b.id] || 0 };
  return 'ONE POSTED. ' + b.name + '. ' + b.about + ' LAST SEEN ' + compass(spot) + ' OF HERE. I HAVE MARKED IT. ' + huntPay(b) + ' COIN WHEN IT IS DEAD, PAID AT ANY BOARD.';
}
function claimBounty(w){
  const h = huntOf(), b = huntEntry(h), ch = w.hero, key = 'hunts_' + h.region;
  Game.flags[key] = (Game.flags[key] || 0) + 1; Game.flags.hunt = null;
  payCoin(ch, huntPay(b));
  const up = grantXp(ch, Math.round(b.xp / 2));
  return 'SO IT IS DEAD. I WILL TAKE THE NOTICE DOWN MYSELF. ' + huntPay(b) + ' COIN, AS POSTED, AND WORTH IT. +' + Math.round(b.xp / 2) + ' XP.' + (up ? ' YOU REACH LEVEL ' + ch.level + '!' : '');
}
for (const id of BOARD_KEEPERS) addTalk(id, [
  { label:'ANY BOUNTIES POSTED?', show:() => !huntOf(), run:postBounty },
  { label:'ABOUT THE BOUNTY.', show:() => !!huntOf() && !huntDone(huntOf()),
    run(){ const h = huntOf(), b = huntEntry(h); return b.name + '. ' + b.about + ' IT IS MARKED ON YOUR MAP' + (h.region === Game.region ? '' : ', THOUGH NOT ON THIS ONE') + '. ' + huntPay(b) + ' COIN.'; } },
  { label:'THE BOUNTY IS DEAD. PAY ME.', show:() => !!huntOf() && huntDone(huntOf()), run:claimBounty }]);

/* A fight on the open road against one named thing and its pack. hoard: an optional chest entry. */
function enterNamedFight(id, pack, ambush, name, hoard){
  const area = makeEncounterArea(pack + HUNT_CODE, ambush);
  area.foes = { ...(REGIONS[Game.region].codes || ENEMY_CODES), [HUNT_CODE]:id };
  area.name = name;
  if (hoard){
    const rows = area.objects.map(r => r.split(''));
    for (const [i, j] of [[12, 12], [11, 12], [12, 11], [1, 12], [1, 1]]) if (rows[j][i] === '.' || 'srb'.includes(rows[j][i])){ rows[j][i] = 'L'; area.loot = { ...area.loot, L:hoard }; break; }
    area.objects = rows.map(r => r.join(''));
  }
  world = newWorld(Game.hero, area, Game.clock);
  App.screen = 'play';
  if (ambush){ world.busy = true; startCombat(world, true).then(() => { world.busy = false; }); }
}
/* Standing where the bounty was last seen. Called from travel() in worldmap.js. */
function meetHunt(){
  const h = huntOf();
  if (!h || h.region !== Game.region || h.x !== Game.pos.x || h.y !== Game.pos.y || huntDone(h)) return false;
  const b = huntEntry(h);
  showEvent(b.name, 'THE TRACKS ARE FRESH, AND SO IS WHAT THEY LEAD AWAY FROM. ' + b.name + ' IS HERE' + (b.pack ? ', AND NOT ALONE' : '') + '. IT HAS NOT SEEN YOU YET.', [
    { label:'FIGHT', run:() => enterNamedFight(b.id, b.pack, false, 'THE HUNT') }, { label:'BACK AWAY' }]);
  return true;
}
/* Drawn on the world map: a red ! where the bounty was last seen. */
function drawHunt(){
  const h = huntOf();
  if (!h || h.region !== Game.region || huntDone(h)) return;
  text('!', h.x * CELL + 6, h.y * CELL + 4, 'k'); text('!', h.x * CELL + 5, h.y * CELL + 3, 'h3');
}

/* ---------- 2. terrors of the second road ---------- */
Object.assign(ENEMIES, {
  lampEater:{art:'lampEater', name:'LAMP EATER', hp:420, ap:8, evasion:14, armour:{physical:6, burn:10}, ward:60,
    AGI:6, PER:9, LCK:6, notice:10, boss:true, big:true, noHide:true, dies:'SWALLOWS ITS OWN LIGHT, AND IS ONLY A SHAPE IN THE DARK, AND THEN NOT EVEN THAT.',
    attack:{name:'STOLEN LIGHT', skill:95, ap:4, dmg:[20,30], type:'burn', acc:20, crit:8, range:7, blight:1}, xp:2000},
  roadWyrm:{art:'roadWyrm', name:'ROAD WYRM', hp:600, ap:7, evasion:6, armour:{physical:10, burn:6}, ward:30,
    AGI:5, PER:7, LCK:4, notice:9, boss:true, big:true, noHide:true, dies:'COILS ONCE ROUND THE HOLE IT CAME FROM, AND IS STILL.',
    attack:{name:'GRINDING JAWS', skill:95, ap:4, dmg:[26,38], type:'physical', acc:15, crit:10, range:1}, xp:2400}
});
/* a floating mouth the size of a cart, with a stolen witchlamp bobbing on a stalk above it */
ENEMY_ART.lampEater = { map:{k:'k',U:'m2',u:'u3',E:'h3',W:'w',M:'m3',r:'r4'}, bob:true, rows:[
"..............kkk.........",
".............kMWMk........",
".............kMMMk........",
"..............kk..........",
".............kk...........",
"......kkkkkkkk............",
"....kkUUUUUUUUkkk.........",
"...kUUUUUUUUUUUUUkk.......",
"..kUUEEUUUUUUUUUuuuk......",
".kUUUEWUUUUUUUUuuuuuk.....",
".kUUUUUUUUUUUUuuuuuuk.....",
"kUkWkWkWkWkWkuuuuuuuuk....",
"kUUkrkrkrkrkruuuuuuuuuk...",
"kUrrrrrrrrrrrruuuuuuuuk...",
"kUkWkWkWkWkWkuuuuuuuuk....",
".kUUUUUUUUUUuuuuuuuuk.....",
".kUUUUUUUuuuuuuuuuuk......",
"..kkUUUuuuuuuuuuukk.......",
"....kkkuuuuuuukkk.........",
".......kkkkkkk............"]};
/* no eye and no mouth, only the bulk of it and the lure still held out in front */
ENEMY_BACK_ROWS.lampEater = {
    8:"..kUUUUUUUUUUUUUuuuk......",
    9:".kUUUUUUUUUUUUUuuuuuk.....",
    10:".kUUuUUUuUUUUUuuuuuuk.....",
    11:"kUUUUUUUUUUUUuuuuuuuuk....",
    12:"kUUUuUUUuUUUUuuuuuuuuuk...",
    13:"kUUUUUUUUUUUUUuuuuuuuuk...",
    14:"kUUUUUUUUUUUUuuuuuuuuk...." };
/* a ringed worm as thick as a wagon, arching out of the road with its jaws low */
ENEMY_ART.roadWyrm = { map:{k:'k',A:'b2',a:'b1',E:'h3',W:'w'}, bob:true, rows:[
"..............kkkkkk..........",
"...........kkkAAAAAAkk........",
".........kkAAAkAAAkAAAk.......",
"........kAAAkAAAAAkAAAAk......",
".......kAAkAAaaaaaaAkAAAk.....",
"......kAAkAaakkkkkaaAkAAk.....",
".kkk.kAAkAakk.....kaaAkAAk....",
"kEAAkAAkAak........kaaAkAk....",
"kAAAAAkAak..........kaAkAAk...",
"kWkAAAAak...........kaaAkAk...",
".kkWkAak.............kaAkAAk..",
"..kkkkk..............kaaAkAk..",
"......................kaAAAk.k",
"......................kaaAAkkk",
".......................kaaAAAk",
"........................kkkkk."]};
/* the back of the head, no eye and no fang */
ENEMY_BACK_ROWS.roadWyrm = {
    7:"kAAAkAAkAak........kaaAkAk....",
    9:"kAAAAAAak...........kaaAkAk...",
    10:".kkkkAak.............kaAkAAk.." };
Object.assign(WEAPONS, {
  eaterLure:{weight:2, icon:'arc', name:"THE EATER'S LURE", skill:'relic', ap:3, dmg:[24,36], type:'burn', acc:30, range:10, mag:10, ammo:'cells', crit:10, look:'arc'},
  wyrmTooth:{weight:4, icon:'blade', name:'WYRMTOOTH', skill:'melee', ap:4, dmg:[30,44], type:'physical', acc:25, range:1, crit:15, look:'club'}
});
Object.assign(VALUES, { eaterLure:2000, wyrmTooth:2000 });
WEAPONS.eaterLure.value = WEAPONS.wyrmTooth.value = 2000;
const TERROR_CHANCE = 1;          // % per step walked, in new game plus only
const TERRORS = [
  { id:'lampEater', prize:'eaterLure', title:'THE LIGHT GOES OUT', text:'YOUR LAMP DIMS. SO DOES THE SKY. SOMETHING IS DRINKING THE LIGHT OUT OF THE AIR AHEAD OF YOU, AND IT HAS A LIGHT OF ITS OWN, BOBBING, VERY LIKE A WITCHLAMP. IT WAS NOT ON THIS ROAD LAST TIME.' },
  { id:'roadWyrm',  prize:'wyrmTooth', title:'THE ROAD MOVES',     text:'THE ROAD AHEAD LIFTS, SLOWLY, LIKE A BLANKET WITH SOMETHING UNDER IT. STONES ROLL OFF ITS BACK. YOU WALKED THIS ROAD ONCE BEFORE AND IT DID NOT DO THAT.' }
];
/* Called for each step of travel (worldmap.js). Returns true if one of them found you. */
function plusTerror(){
  if (!Game.plus || d100() > TERROR_CHANCE) return false;
  const left = TERRORS.filter(t => !Game.kills[t.id]);
  if (!left.length) return false;
  const t = left[roll(0, left.length - 1)], ch = Game.hero, slip = slipChance(ch, 3);
  const hoard = { name:'WHAT IT WAS SITTING ON', items:() => [makeStack('coin', 1500), makeWeapon(t.prize), makeStack('cells', 4)] };
  const fight = ambush => enterNamedFight(t.id, '', ambush, 'THE SECOND ROAD', hoard);
  playSound('dread');
  showEvent(t.title, t.text, [
    { label:'FIGHT', run:() => fight(false) },
    { label:'SNEAK OFF ' + slip + '%', run(){ if (d100() <= slip) say(world, 'YOU GO ROUND, A LONG WAY ROUND, AND DO NOT LOOK BACK.', 'c4'); else fight(true); } }]);
  return true;
}
