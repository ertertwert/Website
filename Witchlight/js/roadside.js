/* roadside.js
   Things that happen on the world map that are not fights.

   1. ROAD EVENTS. Each step of travel has a small chance (ROAD_EVENT_CHANCE) of one of the ROAD_EVENTS below.
      Most offer a choice that leans on a stat or a skill, so different heroes get different things out of them.
      To add one, add an entry: { id, title, when() (optional), run(ch) } where run calls showEvent (worldmap.js).
   2. THE PEDLAR. A travelling merchant with a small stock of rare things that is different every meeting.
   3. FORGOTTEN PLACES. A ruin you stumble on: a one-off map with guards and better loot than any crate.
   4. TREASURE MAPS. A scrap that marks a buried cache on your map (an X). Walk onto the X to dig it up.

   Every number in this file is a (guess). */

const ROAD_EVENT_CHANCE = 4;      // % per step walked on the world map
const check = (value, hard) => clamp(50 + value - hard, 5, 95);          // % chance for a skill of that value against a difficulty
const onShore = () => Game.region === 'shore';
/* Hand over XP and say so. Returns the words to put on the page. */
function roadXp(ch, xp){ const up = grantXp(ch, xp); return ' +' + xp + ' XP.' + (up ? ' YOU REACH LEVEL ' + ch.level + '!' : ''); }
function giveAll(ch, items){ for (const item of items) takeItem(ch, item); return items.map(itemName).join(', '); }
const done = (title, words) => showEvent(title, words, [{ label:'WALK ON' }]);

/* ---------- better loot than a roadside crate ---------- */
const RARE_GEAR = {               // what a pedlar may carry and a cache may hold, by map
  reach:[() => makeWeapon('carbine'), () => makeWeapon('scattergun'), () => makeWeapon('arcLance'), () => makeWeapon('stormPistol'), () => makeWeapon('poleaxe'),
         () => makeArmour('platedJerkin'), () => makeArmour('saltCloak'), () => makeArmour('duskweave'), () => makeHead('wardedHood'), () => makeHead('watchVisor'), () => makeHead('circlet')],
  shore:[() => makeWeapon('harpoonGun'), () => makeWeapon('lampCaster'), () => makeWeapon('gaffHook'), () => makeWeapon('tideLance'), () => makeWeapon('starCleaver'),
         () => makeArmour('oilskin'), () => makeArmour('shellMail'), () => makeArmour('wardenHarness'), () => makeHead('pilotCap'), () => makeHead('starGlass')]
};
const rareGear = () => rareGears(1)[0];
/* n different rare things for this map */
function rareGears(n){
  const t = [...(RARE_GEAR[Game.region] || RARE_GEAR.reach)], out = [];
  while (out.length < n && t.length) out.push(t.splice(roll(0, t.length - 1), 1)[0]());
  return out;
}
function rawCache(){
  const rich = onShore() ? 2 : 1;
  const out = [makeStack('coin', roll(60, 140) * rich), makeStack('rounds', roll(8, 16)), [makeStack('salve', 2), makeStack('tonic', 2), makeStack('tea', 2), makeStack('cells', 2)][roll(0, 3)]];
  if (d100() <= 20 + Game.hero.stats.LCK * 2) out.push(rareGear());
  if (d100() <= 20) out.push(randomBook());          // relics.js
  return out;
}
const cacheLoot = () => thinPurse(rawCache());          // rules.js: hard mode thins the coin

/* ---------- 4. treasure maps ---------- */
const cachesHere = () => (Game.flags.caches || []).filter(c => c.region === Game.region);
/* A cell of open country you can walk to, between near and far cells away. Null if nowhere fits. */
function farSpot(near, far){
  for (let tries = 0; tries < 80; tries++){
    const x = Game.pos.x + roll(-far, far), y = Game.pos.y + roll(-far, far);
    if (x < 0 || y < 0 || x >= WORLD_W || y >= WORLD_H || Math.max(Math.abs(x - Game.pos.x), Math.abs(y - Game.pos.y)) < near) continue;
    if (terrainAt(x, y).blocked || LOCATIONS.some(l => l.x === x && l.y === y) || !worldPath(Game.pos, { x, y })) continue;
    return { x, y };
  }
  return null;
}
/* Mark a buried cache 6 to 14 cells away. Returns false if nowhere fits. */
function markCache(){
  const spot = farSpot(6, 14);
  if (spot) (Game.flags.caches || (Game.flags.caches = [])).push({ region:Game.region, ...spot });
  return !!spot;
}
const MAP_FOUND = ' TUCKED INSIDE IS A SCRAP OF HIDE WITH A MAP INKED ON IT. YOU COPY ITS X ONTO YOUR OWN MAP.';
/* Standing on an X: dig. Called from travel() in worldmap.js. Returns true if there was one. */
function digCache(){
  const all = Game.flags.caches || [], n = all.findIndex(c => c.region === Game.region && c.x === Game.pos.x && c.y === Game.pos.y);
  if (n < 0) return false;
  all.splice(n, 1);
  const ch = Game.hero, got = giveAll(ch, cacheLoot());
  playSound('coin');
  showEvent('X MARKS THE SPOT', 'YOU PACE IT OUT FROM THE MAP AND DIG WHERE THE GROUND SOUNDS HOLLOW. A TARRED BOX, A HAND DOWN: ' + got + '.' + roadXp(ch, 60), [{ label:'TAKE IT' }]);
  return true;
}
/* Drawn on the world map (worldmap.js calls this inside its zoomed view). */
function drawCaches(){ for (const c of cachesHere()){ text('X', c.x * CELL + 5, c.y * CELL + 4, 'k'); text('X', c.x * CELL + 4, c.y * CELL + 3, 'h3'); } }

/* ---------- 2. the pedlar ---------- */
PEOPLE.pedlar = { name:'THE PEDLAR', role:'OF NO FIXED ROAD', look:{ armour:'coat', head:'hat', weapon:'none', skin:2, hair:3 },
  stock:() => [...rareGears(3), randomBook(), makeStack('cells', 4), makeStack('salve', 3), makeStack('tonic', 3), makeStack('tea', 3), makeStack('lockpicks', 2), makeStack('rounds', 30)],
  lines:{ start:{ text:'I WALK WHERE THE TOWNS WILL NOT. WHAT I CARRY TODAY I WILL NOT CARRY TOMORROW, SO LOOK NOW OR NEVER.',
    options:[{ label:'SHOW ME WHAT YOU CARRY.', shop:true }, { label:'SAFE ROADS.', leave:true }] } } };
function meetPedlar(){
  delete Game.shops.pedlar;                  // town.js: a fresh stock every meeting
  Object.assign(Talk, { npc:{ id:'pedlar', person:PEOPLE.pedlar }, line:'start', reply:null, fresh:true });
  App.overlay = 'talk';
}

/* ---------- 3. forgotten places ---------- */
const FORGOTTEN = ['A FALLEN WATCHTOWER', 'A ROOFLESS CHAPEL', 'A BURIED WAYSTATION', 'A TOLL-HOUSE WITH NO ROAD', 'A RING OF DEAD WAGONS'];
/* The open-road map with the corner of a ruin on it, two chests inside, and whoever lives there now. */
function enterForgotten(name){
  const foes = pickFoes(Game.hero).foes, area = makeEncounterArea(foes, false), rows = area.objects.map(r => r.split(''));
  const put = (i, j, code) => { if (!'HX'.includes(rows[j][i]) && !foes.includes(rows[j][i])) rows[j][i] = code; };
  for (let i = 8; i <= 13; i++) put(i, 1, '#');          // walls only along the top and left, so nothing hides behind them
  for (let j = 1; j <= 4; j++) put(8, j, '#');
  put(10, 2, 'L'); put(12, 3, 'L');
  Object.assign(area, { name, objects:rows.map(r => r.join('')), intro:'NOBODY HAS MARKED THIS PLACE ON ANY MAP. SOMETHING LIVES IN IT NOW.' });
  area.loot = { ...area.loot, L:{ name:'AN OLD COFFER', items:rawCache }, 'L@12,3':{ name:'A LOCKED COFFER', items:rawCache, lock:onShore() ? 90 : 60 } };
  world = newWorld(Game.hero, area, Game.clock);
  App.screen = 'play';
}

/* ---------- 1. road events ---------- */
const ROAD_EVENTS = [
  { id:'pedlar', title:'A PEDLAR ON THE ROAD', run(){
      showEvent(this.title, 'A FIGURE UNDER A PACK TWICE THEIR SIZE RAISES A HAND. A PEDLAR, WALKING ALONE, WHICH MEANS EITHER MAD OR VERY WELL ARMED.', [
        { label:'TRADE', run:meetPedlar }, { label:'WALK ON' }]); } },

  { id:'forgotten', title:'A FORGOTTEN PLACE', run(){
      const name = FORGOTTEN[roll(0, FORGOTTEN.length - 1)];
      showEvent(this.title, 'OFF THE TRACK, HALF SUNK IN THE GROUND: ' + name + '. NO MAP SHOWS IT. THERE ARE TRACKS GOING IN, AND NONE COMING OUT.', [
        { label:'GO IN', run:() => enterForgotten(name) }, { label:'LEAVE IT' }]); } },

  { id:'pilgrim', title:'A DEAD PILGRIM', run(ch){
      showEvent(this.title, 'A PILGRIM SITS AGAINST A MILESTONE, DEAD A WEEK, BOOTS POINTING EAST. THE PACK IS STILL ON THEIR BACK.', [
        { label:'SEARCH THE PACK', run(){
            const map = d100() <= 40 && markCache();
            done('WHAT THEY CARRIED', 'YOU FIND ' + giveAll(ch, thinPurse(randomLoot())) + '.' + (map ? MAP_FOUND : '')); } },
        { label:'BURY THEM', run(){ Game.clock += 60; done('A CAIRN BY THE ROAD', 'IT TAKES AN HOUR AND EVERY FLAT STONE IN REACH. IT IS THE ONLY DECENT THING ANYONE HAS DONE ON THIS ROAD ALL YEAR.' + roadXp(ch, 50)); } },
        { label:'WALK ON' }]); } },

  { id:'case', title:'A RELIC CASE', run(ch){
      const pick = check(ch.skills.locks, 70), force = check(ch.stats.STR * 10, 80);
      const open = how => done('IT OPENS', how + ' INSIDE: ' + giveAll(ch, cacheLoot()) + '.' + roadXp(ch, 40));
      showEvent(this.title, 'A STEEL CASE WITH AN OLD-WORLD LOCK LIES IN A DRY DITCH, WHERE A FLOOD LEFT IT. IT RATTLES.', [
        { label:'PICK IT ' + pick + '%', disabled:!ch.items.lockpicks, run(){
            if (d100() <= pick) open('THE LOCK GIVES ON THE FOURTH PIN.'); else { ch.items.lockpicks--; refreshCharacter(ch); done('THE LOCK WINS', 'THE PICK SNAPS OFF IN THE LOCK, AND THAT IS THE END OF THAT LOCK.'); } } },
        { label:'FORCE IT ' + force + '%', run(){
            if (d100() <= force) open('THE HINGES GO BEFORE YOUR BACK DOES.'); else { ch.hp = Math.max(1, ch.hp - 6); done('IT DOES NOT GIVE', 'THE LID SPRINGS BACK ON YOUR HAND. YOU LOSE SOME SKIN AND ALL INTEREST. -6 HEALTH.'); } } },
        { label:'LEAVE IT' }]); } },

  { id:'spring', title:'A GLOWING SPRING', run(ch){
      const read = check(ch.skills.survival, 60);
      showEvent(this.title, 'WATER COMES UP THROUGH THE ASH HERE, FAINTLY LIT FROM BELOW. IT SMELLS OF RAIN. THE GRASS ROUND IT IS GREEN AND WRONG.', [
        { label:'DRINK DEEP', run(){ ch.hp = ch.maxHp; ch.focus = ch.maxFocus; addBlight(ch, 6);
            done('COLD AND BRIGHT', 'IT IS THE BEST WATER YOU HAVE EVER TASTED. HEALTH AND FOCUS RESTORED. YOU CAN FEEL IT SETTLING BEHIND YOUR EYES: BLIGHT ' + ch.blight + '.'); } },
        { label:'BREW IT ' + read + '%', run(){
            if (d100() <= read) done('SMOKE AND GREEN', 'YOU BOIL IT WITH THE WRONG GRASS UNTIL THE GLOW GOES OUT OF IT. YOU HAVE ' + giveAll(ch, [makeStack('tea', 2), makeStack('tonic', 1)]) + '.' + roadXp(ch, 30));
            else { addBlight(ch, 3); done('A BAD BATCH', 'THE STEAM GETS IN YOUR EYES AND WILL NOT COME OUT. BLIGHT ' + ch.blight + '.'); } } },
        { label:'WALK ON' }]); } },

  { id:'cart', title:'A CARTER IN TROUBLE', run(ch){
      const mend = check(ch.skills.tinker, 60), lift = check(ch.stats.STR * 10, 70), pay = coinGain(onShore() ? 120 : 60);
      const thanks = how => { setStack(ch, 'coin', coinOf(ch) + pay); refreshCharacter(ch); playSound('coin'); done('ROLLING AGAIN', how + ' THE CARTER COUNTS ' + pay + ' COIN INTO YOUR HAND AND WILL NOT HEAR NO.' + roadXp(ch, 40)); };
      showEvent(this.title, 'A CART SITS CROOKED WITH ONE WHEEL OFF AND A CARTER KICKING IT. NIGHT IS COMING, THE CARTER SAYS, AND THINGS COME WITH IT.', [
        { label:'MEND IT ' + mend + '%', run(){ Game.clock += 60; if (d100() <= mend) thanks('A NEW PIN FROM AN OLD NAIL, AND THE WHEEL IS TRUE.'); else done('NOT TODAY', 'THE AXLE IS CRACKED RIGHT THROUGH. AN HOUR GONE, AND NOTHING YOU CARRY WILL FIX IT.'); } },
        { label:'LIFT IT ' + lift + '%', run(){ if (d100() <= lift) thanks('YOU TAKE THE WEIGHT WHILE THE WHEEL GOES ON.'); else { ch.hp = Math.max(1, ch.hp - 8); done('TOO HEAVY', 'SOMETHING IN YOUR BACK SAYS NO, LOUDLY. -8 HEALTH.'); } } },
        { label:'WALK ON' }]); } },

  { id:'healer', title:'A WALKING HEALER', when:ch => ch.hp < ch.maxHp || ch.blight > 0, run(ch){
      const fee = onShore() ? 80 : 40;
      showEvent(this.title, 'A GREY SISTER WITH A SATCHEL OF KNIVES AND HERBS FALLS IN BESIDE YOU. SHE LOOKS YOU OVER THE WAY A BUTCHER LOOKS AT A COW. ' + fee + ' COIN, SHE SAYS.', [
        { label:'PAY ' + fee, disabled:coinOf(ch) < fee, run(){ payCoin(ch, -fee); addBlight(ch, -Math.min(5, ch.blight)); ch.hp = ch.maxHp;
            done('MENDED', 'SHE IS NOT GENTLE AND SHE IS VERY GOOD. HEALTH RESTORED, AND SHE DRAWS A LITTLE BLIGHT OUT WITH A HOT NEEDLE. BLIGHT ' + ch.blight + '.'); } },
        { label:'NO NEED' }]); } },

  { id:'waystone', title:'AN OLD WAYSTONE', when:() => LOCATIONS.some(l => !onMap(l)), run(ch){
      const read = check(Math.max(ch.skills.machine, ch.stats.INT * 10), 70);
      showEvent(this.title, 'A STONE POST LEANS OUT OF THE GROUND, CUT WITH LINES AND NUMBERS IN THE OLD-WORLD HAND. A ROAD MARKER, FOR ROADS THAT ARE GONE.', [
        { label:'READ IT ' + read + '%', run(){
            if (d100() > read){ done('WORN SMOOTH', 'YOU TRACE THE CUTS WITH A THUMB FOR A WHILE. WHATEVER IT SAID, THE WIND HAS HAD IT.'); return; }
            const away = l => Math.hypot(l.x - Game.pos.x, l.y - Game.pos.y), l = LOCATIONS.filter(l => !onMap(l)).sort((a, b) => away(a) - away(b))[0];
            Game.known[l.id] = true;
            done('THE STONE SPEAKS', 'DISTANCES, AND A NAME: ' + l.name + ', ' + compass(l) + ' OF HERE. YOU MARK IT ON YOUR MAP.' + roadXp(ch, 30)); } },
        { label:'WALK ON' }]); } },

  { id:'gambler', title:'A GAMBLER AT A FIRE', when:ch => coinOf(ch) >= 50, run(ch){
      const stake = onShore() ? 200 : 50, bet = Math.min(stake, coinOf(ch)), win = clamp(30 + ch.stats.LCK * 5, 5, 85);
      showEvent(this.title, 'A THIN MAN SITS AT A SMALL FIRE ROLLING THREE BONE DICE FROM HAND TO HAND. ONE THROW, HE SAYS. ' + bet + ' COIN. HIGH TAKES ALL. YOUR LUCK MAKES IT ' + win + '%.', [
        { label:'THROW FOR ' + bet, run(){
            if (d100() <= win){ payCoin(ch, bet); done('HIGH', 'THREE SIXES. HE LOOKS AT THE DICE, THEN AT YOU, THEN PAYS. +' + bet + ' COIN.'); }
            else { payCoin(ch, -bet); done('LOW', 'HE DOES NOT EVEN SMILE. -' + bet + ' COIN.'); } } },
        { label:'WALK ON' }]); } },

  { id:'crows', title:'CROWS ON A CAIRN', run(ch){
      const see = check(ch.stats.PER * 10, 60);
      showEvent(this.title, 'A HEAP OF STONES BY THE TRACK, AND EVERY CROW FOR A MILE SITTING ON IT. THEY ARE ALL LOOKING AT THE SAME STONE.', [
        { label:'LOOK CLOSER ' + see + '%', run(){
            if (d100() > see){ done('ONLY STONES', 'YOU TURN OVER A DOZEN STONES AND FIND A DOZEN STONES. THE CROWS SEEM DISAPPOINTED IN YOU.'); return; }
            const map = markCache();
            done('UNDER THE STONE', 'ONE STONE IS NEWER THAN THE REST. UNDER IT: ' + giveAll(ch, thinPurse(randomLoot())) + '.' + (map ? MAP_FOUND : '')); } },
        { label:'WALK ON' }]); } }
];
/* Called for each step of travel. Returns true if something happened (the walk stops there). */
function roadEvent(){
  const ch = Game.hero;
  if (d100() > ROAD_EVENT_CHANCE) return false;
  const open = ROAD_EVENTS.filter(e => e.id !== Game.flags.lastRoad && (!e.when || e.when(ch)));         // never the same thing twice running
  const e = open[roll(0, open.length - 1)];
  Game.flags.lastRoad = e.id;
  e.run(ch);
  return true;
}
