/* town.js
   Towns: the people who live there, talking to them, and what they sell.
   A town is an ordinary area in map.js with no enemies. Letters in its
   object grid stand for people, listed in the area's "people" table.
   Top: prices and services. Middle: the people and what they say.
   Bottom: the talk panel and the shop panel. */

/* ---------- prices ---------- */
/* What each thing is worth in coin. Thrown weapons and stacks are priced per piece. */
const VALUES = {
  knife:15, club:25, revolver:80, rifle:140, arcPistol:220, throwKnife:6,
  clothes:10, leathers:60, plate:150, coat:180,
  hat:8, hood:8, goggles:25, potHelm:30,
  rounds:2, cells:25, bandage:10, toolRoll:30, lockpicks:30,
  sabre:110, carbine:170,
  jerkin:75, salve:22, tonic:35, scrap:6, rags:3, ashbloom:8, hide:7, glass:20,
  hatchet:30, maul:120, scattergun:150, arcLance:400, kingsBlade:350, fireFlask:14,
  platedJerkin:130, reaverMail:120, foundryPlate:320, saltCloak:160,
  houndHood:25, reaverHelm:60, wardedHood:90, crown:300, tea:14, tar:8,
  /* late-game gear: something to save up for (guess) */
  longarm:650, stormPistol:800, glassSabre:600, poleaxe:700,
  wardenHarness:900, duskweave:1000, carapace:1600, watchVisor:450, circlet:500,
  /* found beyond the Reach (far.js) */
  starCleaver:900, tideLance:1100, broodHide:1200, lampMantle:2000, starGlass:500, cantorMask:600, talon:120
};
for (const table of [WEAPONS, ARMOURS, HEADS, STACKS]) for (const id in table) table[id].value = VALUES[id] || 0;

/* Barter moves both prices in your favour. (guess)
   Buying: 160% of value at Barter 0, down to 105% at best.
   Selling: 25% of value at Barter 0, up to 80% at best. */
const buyRate  = ch => clamp(1.6 - ch.skills.barter / 250, 1.05, 1.6);
const sellRate = ch => clamp(.25 + ch.skills.barter / 300, .25, .8);
const pieceCount = item => item.kind === 'stack' ? 1 : itemCount(item);        // gear is sold whole, stacks one at a time
const buyPrice  = (ch, item) => Math.max(1, Math.ceil(itemDef(item).value * buyRate(ch)) * pieceCount(item));
const sellPrice = (ch, item) => Math.max(1, Math.floor(itemDef(item).value * sellRate(ch))) * pieceCount(item);
const coinOf = ch => stackCount(ch, 'coin');
function payCoin(ch, n){ if (n) playSound('coin'); setStack(ch, 'coin', coinOf(ch) + n); refreshCharacter(ch); }

/* A trader's shelves are made the first time you look, then kept for the whole game.
   "late" is the dear gear. It is added once and remembered with a flag, so a
   game saved before that gear existed still gets it on the shelves. */
function shopStock(id){
  const person = PEOPLE[id];
  if (!Game.shops[id]) Game.shops[id] = person.stock();
  if (person.late && !Game.flags['late_' + id]){ Game.flags['late_' + id] = true; Game.shops[id].push(...person.late()); }
  return Game.shops[id];
}
function addToStock(stock, item){
  const same = item.kind === 'stack' && stock.find(s => s.kind === 'stack' && s.key === item.key);
  if (same) same.n += item.n; else stock.push(item);
}
/* Buy n of a stack, or the whole of a piece of gear. */
function buyItem(ch, stock, item, n = 1){
  const stack = item.kind === 'stack';
  n = stack ? Math.min(n, item.n) : 1;
  const cost = buyPrice(ch, item) * n;
  if (cost > coinOf(ch) || !stock.includes(item)) return false;
  if (stack){ item.n -= n; if (!item.n) stock.splice(stock.indexOf(item), 1); takeItem(ch, makeStack(item.key, n)); }
  else { stock.splice(stock.indexOf(item), 1); takeItem(ch, item); }
  payCoin(ch, -cost);
  return true;
}
/* Sell n of a stack you carry, or one piece of gear out of your pack. Worn gear must be taken off first. */
function sellItem(ch, stock, item, n = 1){
  const stack = item.kind === 'stack';
  if (stack){
    n = Math.min(n, stackCount(ch, item.key));
    if (n < 1) return false;
    setStack(ch, item.key, stackCount(ch, item.key) - n);
    addToStock(stock, makeStack(item.key, n));
    payCoin(ch, sellPrice(ch, item) * n);
  } else {
    if (!ch.pack.includes(item)) return false;
    ch.pack.splice(ch.pack.indexOf(item), 1);
    stock.push(item);
    payCoin(ch, sellPrice(ch, item));
  }
  return true;
}

/* ---------- services ---------- */
const HEAL_HP_PER_COIN = 2, BLIGHT_CURE_COST = 12, INN_COST = 10, INN_BLIGHT = 2;      // (guess)
const healCost = ch => Math.ceil((ch.maxHp - ch.hp) / HEAL_HP_PER_COIN);
function sleepAtInn(w){ sleepInBed(w, INN_COST); }
function sleepInBed(w, cost){
  const ch = w.hero;
  payCoin(ch, -cost);
  w.clock += CAMP_HOURS * 60;
  if (ch.blight) addBlight(ch, -Math.min(INN_BLIGHT, ch.blight));
  ch.hp = ch.maxHp; ch.focus = ch.maxFocus; restParty(1);
  say(w, 'YOU SLEEP ' + CAMP_HOURS + ' HOURS IN A REAL BED. HEALTH AND FOCUS RESTORED.', 'c4');
  restWithBlight(w);              // growth.js: heavy Blight may settle in you for good as a Blight mark
}

/* ---------- the people ----------
   look:  how they are drawn, from the same layers as the hero.
   lines: what they say. Every person starts at lines.start. A line has text
          and options. An option can do one of four things:
            to:'name'   jump to another line
            run(w)      do something and return the reply to show
            shop:true   open their shop
            leave:true  end the talk
          cost(ch) is the coin it needs; off(ch) returns a reason it cannot be picked.
          text can be a function when the words depend on what has happened.
          show() hides the option when it returns false; then:'name' jumps to a line after run.
          Quests are offered and paid with questOptions() and acceptOption() from quests.js.
          A line with no options gets a single BACK option.
   teaches: skills this person will train you in for coin. The talk panel adds
          the "CAN YOU TEACH ME?" option by itself (see training, further down).
   late:  dear late-game gear added to their shop (see shopStock). */
/* Hand out a small reward and return a line listing it, like "(+40 COIN, +50 XP)".
   r: { coin, xp, items (a function), skill and up (a skill raised by "up" points), cure (Blight eased) }. */
function giveReward(ch, r){
  const got = [];
  if (r.coin){ const coin = coinGain(r.coin); payCoin(ch, coin); got.push('+' + coin + ' COIN'); }
  for (const item of r.items ? r.items() : []){ takeItem(ch, item); got.push(itemName(item)); }
  if (r.skill){ ch.skills[r.skill] = Math.min(SKILL_MAX, ch.skills[r.skill] + r.up); got.push(SKILL_BY_ID[r.skill].name + ' +' + r.up); checkSpells(ch); }
  if (r.cure && ch.blight){ addBlight(ch, -Math.min(r.cure, ch.blight)); got.push('BLIGHT EASED'); }
  if (r.xp){ const levels = grantXp(ch, r.xp); got.push('+' + r.xp + ' XP'); if (levels) got.push('LEVEL ' + ch.level + '!'); }
  return '(' + got.join(', ') + ')';
}
/* Something only a hero with the right stat or skill can say, once. The option shows
   its requirement in brackets, like "[INTELLIGENCE 7] ...", and is greyed out if you
   fall short. flag: the name it is remembered under in Game.flags once said.
   need: { stat:'INT', value:7 } or { skill:'speech', value:50 }. All rewards (guess). */
function checkOption(flag, need, label, reply, reward){
  return { label:'[' + needText(need) + '] ' + label, show:() => !Game.flags[flag], off:ch => meetsNeed(ch, need) ? null : 'TOO LOW',
    run(w){ Game.flags[flag] = true; playSound('quest'); return reply + ' ' + giveReward(w.hero, reward); } };
}
const HIRE_COST = 80, EMBER_COST = 120;      // (guess) coin to hire a sellsword, and a cinder-singer
const HOME_COST = 600;                       // (guess) coin for the house in Lastlight (home.js)
const SPEECH_FOR_BONUS = 45;      // (guess) Speech needed to talk Jory into paying more
const PEOPLE = {
  osk:{ name:'WARDEN OSK', role:'GATE WARDEN', look:{ armour:'plate', head:'helm', weapon:'rifle', skin:1, hair:4 },
    teaches:['guns', 'survival'],
    lines:{
      start:{ text:'HOLD THERE. ROAD DUST AND ALL YOUR OWN TEETH, SO YOU ARE NO HOUND. WELCOME TO LASTLIGHT. KEEP YOUR IRON LOW INSIDE THE WALLS.',
        options:[{ label:'WHAT IS THIS PLACE?', to:'place' }, { label:'WHAT IS OUT ON THE ROADS?', to:'roads' },
          ...questOptions('hounds', { ask:'ANY WORK FOR A TRAVELLER?', offer:'work', report:'ABOUT THOSE HOUNDS.',
            waiting:'THE PACK IS NOT THIN ENOUGH YET. FIVE, I SAID. I CAN STILL HEAR THEM AT NIGHT.',
            thanks:'FIVE FEWER THROATS HOWLING AT MY WALL. THE COUNCIL PAYS ITS DEBTS. HERE.' }),
          { label:'IS THERE A HOUSE TO BE HAD HERE?', to:'house', show:() => !Game.flags.home },
          checkOption('said_osk', { stat:'PER', value:7 }, 'FRESH BOOT PRINTS UNDER YOUR NORTH WALL.',
            'SHOW ME. REAVER SCOUTS, TWO NIGHTS OLD, AND I WALKED PAST THEM TWICE. THE COUNCIL PAYS FOR SHARP EYES.', { coin:40, xp:50 }),
          lampOption('A LAMP? WE HAVE FORTY. ASK BROTHER ASHLOCK ABOUT THE OLD STORIES, OR THE BOY PIP WHO LIGHTS THEM. I WATCH THE ROAD, NOT THE SKY.'),
          { label:'GOODBYE.', leave:true }] },
      house:{ text:'THE OLD GATEHOUSE IN THE SOUTH CORNER, ACROSS FROM THE KETTLE. LOW WALLS, A DRY BED AND AN IRON STRONGBOX NOBODY HAS THE KEY TO BUT ME. ' + HOME_COST + ' COIN TO THE COUNCIL AND THE KEY IS YOURS.',
        options:[{ label:'I WILL TAKE IT.', cost:() => HOME_COST, then:'start',
            run(w){ payCoin(w.hero, -HOME_COST); Game.flags.home = true; playSound('quest');
              return 'THEN IT IS YOURS. THE STRONGBOX KEEPS WHATEVER YOU PUT IN IT, AND THE BED COSTS YOU NOTHING. WELCOME HOME, CITIZEN.'; } },
          { label:'NOT NOW.', to:'start' }] },
      place:{ text:'THE LAST LAMPS BEFORE THE REACH. THE OLD WALLS HELD WHEN THE SKY BURNED, SO PEOPLE STAYED. TILDA TRADES, BROTHER ASHLOCK MENDS, AND JORY RENTS BEDS AT THE KETTLE.' },
      roads:{ text:'HOUNDS, MOSTLY, AND THICKER AFTER DARK. NORTH OF HERE THE GROUND GLOWS AROUND A RING OF STANDING STONES. WE CALL IT THE GLASS BARROW. THE BLIGHT GETS IN YOUR BONES OUT THERE.',
        enter(){ Game.known.barrow = true; } },
      work:{ text:'THE COUNCIL HAS PUT A BOUNTY ON ASH HOUNDS. KILL FIVE, ANYWHERE IN THE REACH, AND COME BACK. SIXTY COIN. I WILL KNOW IF YOU ARE LYING, THE SMELL DOES NOT WASH OFF.',
        options:[acceptOption('hounds', 'I WILL THIN THEM OUT.', 'GOOD. DO NOT GET EATEN. IT IS BAD FOR TRADE.'), { label:'NOT NOW.', to:'start' }] }
    } },
  tilda:{ name:'TILDA VANE', role:'TRADER', look:{ armour:'coat', head:'hat', weapon:'none', skin:0, hair:1 },
    teaches:['barter'], late:() => [makeWeapon('glassSabre'), makeHead('watchVisor')],
    stock:() => [makeWeapon('revolver'), makeWeapon('knife'), makeWeapon('throwKnife', 0, 4), makeArmour('leathers'), makeArmour('plate'), makeHead('goggles'), makeHead('potHelm'),
                 makeStack('rounds', 40), makeStack('cells', 3), makeStack('bandage', 6), makeStack('lockpicks', 1),
                 makeStack('toolRoll', 1), makeStack('scrap', 6), makeStack('rags', 6), makeStack('ashbloom', 2), makeWeapon('hatchet'), makeStack('tea', 2)],
    lines:{
      debt:{ text:'ONE. MOTHER BRINE IN SALTMOUTH TOOK A WAGON OF MY GOODS ON CREDIT AND HAS BEEN COUNTING IT OUT EVER SINCE. YOU HAGGLE LIKE YOU WERE BORN AT A STALL. GET HER TO SETTLE AND NINETY OF IT IS YOURS.',
        options:[acceptOption('debt', 'I WILL COLLECT.', 'SHE WILL OFFER YOU TEA FIRST. DRINK IT. THEN DO NOT MOVE UNTIL SHE PAYS.'), { label:'NOT NOW.', to:'start' }] },
      start:{ text:'EVERYTHING ON THIS TABLE WAS DUG UP, TRADED FOR OR LEFT BEHIND BY SOMEONE WHO NO LONGER NEEDS IT. LOOK ALL YOU LIKE.',
        options:[{ label:'SHOW ME WHAT YOU HAVE.', shop:true }, { label:'HOW ARE YOUR PRICES SET?', to:'prices' }, ...questOptions('debt', { ask:'ANYONE OWE YOU MONEY?', offer:'debt', report:'ABOUT THE SALT-WIFE\'S DEBT.', gate:{ skill:'barter', value:50 },
            waiting:'SHE HAS NOT PAID YET. MOTHER BRINE, IN SALTMOUTH. DO NOT LET HER PAY YOU IN FISH.',
            thanks:'IN FULL? WITH INTEREST? I HAVE BEEN WRITING TO THAT WOMAN FOR A YEAR. YOUR CUT, AS PROMISED.' }),
          checkOption('said_tilda', { stat:'INT', value:7 }, 'YOUR LEDGER IS OUT BY A WAGON-LOAD.',
            'SHOW ME. THAT WEASEL OF A CARTER HAS BEEN SKIMMING ME SINCE SPRING. TAKE THESE, WITH MY THANKS.', { items:() => [makeStack('cells', 2)], xp:50 }),
          lampOption('PILGRIMS USED TO BUY BOOTS FROM MY MOTHER AND WALK EAST LOOKING FOR ONE. NONE EVER CAME BACK FOR A SECOND PAIR. BROTHER ASHLOCK KEEPS THEIR STORIES.'),
          { label:'GOODBYE.', leave:true }] },
      prices:{ text:'BY HOW WELL YOU HAGGLE. A SHARP TONGUE PAYS LESS AND SELLS FOR MORE. YOURS LOOKS TO BE WORTH ABOUT WHAT I AM OFFERING.' }
    } },
  ashlock:{ name:'BROTHER ASHLOCK', role:'BLIGHTWRIGHT', look:{ armour:'coat', head:'hood', weapon:'none', skin:2, hair:3 },
    teaches:['medicine', 'mending'],
    lines:{
      start:{ text:'SIT. LET ME SEE WHAT THE ROAD HAS DONE TO YOU. FLESH I CAN CLOSE FOR A FEW COIN. THE BLIGHT TAKES LONGER, AND IT NEVER THANKS ME.',
        options:[
          { label:'TEND MY WOUNDS.', cost:healCost, off:ch => ch.hp >= ch.maxHp ? 'NOT HURT' : null,
            run(w){ const ch = w.hero; payCoin(ch, -healCost(ch)); ch.hp = ch.maxHp; return 'HOLD STILL. THERE. YOU WILL SCAR, BUT YOU WILL WALK.'; } },
          { label:'DRAW OUT SOME BLIGHT.', cost:() => BLIGHT_CURE_COST, off:ch => ch.blight ? null : 'NO BLIGHT',
            run(w){ const ch = w.hero; payCoin(ch, -BLIGHT_CURE_COST); addBlight(ch, -1); return ch.blight ? 'THAT IS ONE THREAD OF IT PULLED. THERE IS MORE IN YOU.' : 'THAT IS THE LAST OF IT. YOU ARE CLEAN, FOR NOW.'; } },
          { label:'WHAT IS THE BLIGHT?', to:'blight' },
          ...questOptions('glass', { ask:'CAN I HELP WITH YOUR WORK?', offer:'glass', report:'ABOUT THE BARROW GLASS.',
            waiting:'TWO SHARDS, FROM THE BARROW ITSELF. THE CRATE THE OLD PILGRIMS LEFT THERE SHOULD STILL HOLD SOME.',
            thanks:'IT STILL HUMS. GOOD. TAKE THESE TONICS, AND WATCH MY HANDS: THIS IS HOW THEY ARE MADE.' }),
          checkOption('said_ashlock', { stat:'INT', value:7 }, 'DRAW THE BLIGHT FROM THE FEET, NOT THE ARM.',
            'HM. FORTY YEARS AT THIS AND A STRANGER SEES IT FIRST. I WILL TRY IT. HERE, FOR THE LESSON.', { items:() => [makeStack('tonic', 2)], xp:60 }),
          lampOption('THE FIRST LAMP. SO YOU DREAM OF IT TOO. THE OLD LAMPWRIGHTS LIT IT WHEN THE SKY BURNED, AND EVERY WITCHLAMP IN THE REACH IS A SPLINTER OF ITS GLASS. THEY ARE ALL DIMMING. NAN THISTLE WALKED THE PILGRIM ROAD TO IT WHEN SHE WAS YOUNG. HER HOLLOW IS WEST OF HERE, IN THE DEAD WOODS. ASK HER.',
            () => { Game.flags.lampHeard = true; markPlaces('hermit'); }),
          { label:'GOODBYE.', leave:true }] },
      glass:{ text:'MY TONICS NEED BARROW GLASS, AND MY KNEES NO LONGER NEED THE BARROW. BRING ME TWO SHARDS FROM THE RING OF STONES IN THE NORTH AND I WILL TEACH YOU THE BREWING OF IT.',
        options:[acceptOption('glass', 'I WILL FETCH THEM.', 'WALK QUICKLY THROUGH THE GLOWING GROUND. IT DOES NOT LIKE VISITORS.'), { label:'NOT NOW.', to:'start' }] },
      blight:{ text:'WHAT WAS LEFT WHEN THE OLD WORLD BURNED ITS MAGIC AND ITS MACHINES TOGETHER. IT SITS IN THE GROUND AND IN SPELLS CAST CARELESSLY. A LITTLE WEAKENS YOU. REST EASES IT. I CAN DRAW OUT THE REST.' }
    } },
  jory:{ name:'OLD JORY', role:'KEEPER OF THE KETTLE', look:{ armour:'leathers', head:'none', weapon:'none', skin:1, hair:3 },
    teaches:['speech'],
    lines:{
      start:{ text:'THE LAMP AND KETTLE. STEW IS HOT, BEDS ARE DRY, AND NOTHING WITH FOUR LEGS GETS PAST THE DOOR. YOU LOOK LIKE YOU COULD USE ALL THREE.',
        options:[
          { label:'A BED FOR THE NIGHT.', cost:() => INN_COST,
            run(w){ sleepAtInn(w); return 'UP YOU GET. ' + CAMP_HOURS + ' HOURS, AND YOU SNORED THROUGH ALL OF THEM.'; } },
          ...questOptions('caravan', { ask:'HEARD ANYTHING LATELY?', offer:'rumour', report:'ABOUT THE CARAVAN.',
            waiting:'NOTHING YET? WHERE THE OLD ROAD GIVES OUT IN THE SOUTH-WEST. BRING ME SOMETHING THAT SAYS WHAT BECAME OF THEM.',
            thanks:'THE LEDGER. SO THAT IS THAT, THEN. MY BROTHER KEPT THIS BOOK. TAKE WHAT I PROMISED.' }),
          { label:'[SPEECH ' + SPEECH_FOR_BONUS + '] THAT ROAD NEARLY KILLED ME. IT IS WORTH MORE.', show:() => questReady('caravan'),
            off:ch => ch.skills.speech >= SPEECH_FOR_BONUS ? null : 'SPEECH ' + SPEECH_FOR_BONUS,
            run:() => 'YOU ARE NOT WRONG, AND I AM TOO TIRED TO HAGGLE OVER THE DEAD. HERE. ' + completeQuest('caravan', 40) },
          { label:'GOODBYE.', leave:true }] },
      rumour:{ text:'A CARAVAN WAS DUE FROM THE WEST THREE DAYS AGO. MY BROTHER DROVE THE LEAD WAGON. NOBODY HERE WILL GO AND LOOK. FIFTY COIN IF YOU FIND OUT WHAT HAPPENED. THE HOUNDS RUN IN BIG PACKS OUT THERE, SO GO READY.',
        options:[acceptOption('caravan', 'I WILL FIND THEM.', 'THE OLD ROAD, WEST AND THEN SOUTH UNTIL IT GIVES OUT. I HAVE MARKED YOUR MAP.'), { label:'NOT NOW.', to:'start' }] }
    } },
  kestrel:{ name:COMPANIONS.kestrel.name, role:COMPANIONS.kestrel.role, look:COMPANIONS.kestrel.look,
    lines:{
      start:{ text:'KESTREL DUNN. I HIT THINGS WITH THIS UNTIL THEY STOP. ' + HIRE_COST + ' COIN AND I WALK WHERE YOU WALK, FOR AS LONG AS WE BOTH LAST.',
        options:[
          { label:'YOU ARE HIRED.', cost:() => HIRE_COST, off:recruitBlocker, leave:true, run(w){ payCoin(w.hero, -HIRE_COST); recruit(w, Talk.npc); } },
          { label:'HOW DO YOU FIGHT?', to:'fight' }, { label:'GOODBYE.', leave:true }] },
      fight:{ text:'UP CLOSE. I GO FOR WHATEVER IS NEAREST AND I DO NOT TAKE ORDERS IN THE MIDDLE OF IT. PATCH ME UP AFTER AND WE WILL GET ALONG.' }
    } },
  marrow:{ name:COMPANIONS.marrow.name, role:COMPANIONS.marrow.role, look:COMPANIONS.marrow.look,
    lines:{
      start:{ text:() => questState('hounds') && questState('hounds').done
            ? 'OSK SAYS YOU PUT FIVE HOUNDS IN THE GROUND. THAT IS FIVE MORE THAN MOST. I COULD WALK WITH SOMEONE LIKE THAT. NO COIN. I JUST WANT THEM GONE.'
            : 'I TRACK HOUNDS. I DO NOT WALK WITH STRANGERS WHO HAVE NEVER BLED ONE. TALK TO OSK AT THE GATE IF YOU WANT TO CHANGE THAT.',
        options:[
          { label:'WALK WITH ME, THEN.', show:() => !!questState('hounds') && questState('hounds').done, off:recruitBlocker, leave:true, run(w){ recruit(w, Talk.npc); } },
          { label:'HOW DO YOU FIGHT?', to:'fight' }, { label:'GOODBYE.', leave:true }] },
      fight:{ text:'FROM AS FAR AWAY AS THE RIFLE ALLOWS. KEEP THEM OFF ME AND I WILL KEEP THEM OFF YOU.' }
    } },
  /* ----- Cinderford ----- */
  vessa:{ name:'HARROW VESSA', role:'GUNSMITH', look:{ armour:'leathers', head:'goggles', weapon:'none', skin:2, hair:0 },
    teaches:['guns', 'relic', 'tinker', 'machine'], late:() => [makeWeapon('longarm'), makeWeapon('stormPistol'), makeArmour('carapace')],
    stock:() => [makeWeapon('rifle'), makeWeapon('scattergun'), makeWeapon('arcPistol'), makeWeapon('club'), makeArmour('coat'), makeArmour('plate'), makeHead('hat'),
                 makeStack('rounds', 60), makeStack('cells', 5), makeStack('scrap', 8), makeStack('bandage', 4)],
    lines:{
      coils:{ text:'SO YOU KNOW A RELAY FROM A RIVET. LISTEN. THE OLD-WORLD CONSOLES IN THE QUIET ARCHIVE STILL HAVE POWER. I WANT TO KNOW IF ONE WILL ANSWER A LIVING HAND. WAKE ONE AND TELL ME WHAT IT DOES. A HUNDRED AND FIFTY COIN.',
        options:[acceptOption('coils', 'I WILL WAKE ONE.', 'A CONSOLE THAT ANSWERS WILL TAKE AN ORDER. THE SENTRIES IN THERE TAKE ORDERS. THINK ABOUT THAT.'), { label:'NOT NOW.', to:'start' }] },
      start:{ text:'IF IT THROWS LEAD OR LIGHTNING, I MADE IT, FIXED IT OR CONDEMNED IT. WHAT DO YOU NEED?',
        options:[{ label:'SHOW ME WHAT YOU HAVE.', shop:true }, { label:'WHAT IS CINDERFORD?', to:'town' },
          ...questOptions('heart', { ask:'YOU LOOK LIKE YOU WANT SOMETHING.', offer:'heart', report:'ABOUT THE FOUNDRY HEART.',
            waiting:'NO HEART YET? BOTTOM FLOOR. FOLLOW THE HAMMERING. TRY NOT TO BE UNDER IT.',
            thanks:'STILL WARM. STILL TURNING. I HAVE WAITED TWENTY YEARS TO SEE HOW THEY DID THIS. TAKE THE PLATE, I FORGED IT FOR WHOEVER CAME BACK.' }),
          ...questOptions('coils', { ask:'CAN THE OLD CONSOLES STILL TALK?', offer:'coils', report:'ABOUT THE ARCHIVE CONSOLE.', gate:{ skill:'machine', value:45 },
            waiting:'NOT YET? THE QUIET ARCHIVE, SOUTH OF LASTLIGHT. FIND A CONSOLE AND WAKE IT. MIND THE SENTRIES.',
            thanks:'IT ANSWERED. IT KNEW ITS OWN NAME. THEN THE REST OF THEM CAN BE WOKEN TOO. HERE, YOU HAVE EARNED EVERY CELL.' }),
          checkOption('said_vessa', { stat:'INT', value:8 }, 'YOUR ARC COILS ARE WOUND AGAINST THE GRAIN.',
            'THEY ARE NOT. THEY ARE. THAT IS WHY THE CELLS RUN HOT. SIT DOWN AND LOOK AT THE REST OF MY BENCH WITH ME.', { skill:'relic', up:3, items:() => [makeStack('cells', 2)], xp:80 }),
          lampOption('THE STAR-WATCHERS OF THE DROWNED OBSERVATORY HAD A PIECE OF SOME GREAT LAMP, AND BUILT A LENS TO STUDY IT. THEIR MACHINES STILL GUARD THE PLACE, FAR SOUTH-EAST ON THE DRY SEA. I HAVE MARKED IT. BRING MACHINE LORE, OR A GREAT MANY CELLS.',
            () => markPlaces('observatory')),
          { label:'GOODBYE.', leave:true }] },
      heart:{ text:'EAST OF HERE THE HILL ATE AN OLD-WORLD FOUNDRY. SOMETHING DOWN THERE STILL WORKS THE FURNACE, WHICH MEANS THE FURNACE HEART STILL RUNS. BRING IT TO ME. A HUNDRED COIN, AND THE BEST PLATE I HAVE EVER MADE.',
        options:[acceptOption('heart', 'I WILL GO DOWN.', 'THREE FLOORS, THE OLD PLANS SAY. THE STAIRS ARE IN THE FAR CORNERS. BRING CELLS, BANDAGES AND A FRIEND.'), { label:'NOT NOW.', to:'start' }] },
      town:{ text:'A FORGE WITH A TOWN STUCK TO IT. THE RIVER LEFT, THE COAL DID NOT. EVERYTHING WITH AN EDGE BETWEEN HERE AND LASTLIGHT STARTED ON OUR ANVILS.' }
    } },
  halda:{ name:'REEVE HALDA', role:'REEVE OF CINDERFORD', look:{ armour:'coat', head:'none', weapon:'revolver', skin:1, hair:3 },
    teaches:['speech'],
    lines:{
      treaty:{ text:'I DO. SALTMOUTH AND CINDERFORD BOTH BLEED ON THE SAME ROADS AND WILL NOT PATROL THEM TOGETHER, BECAUSE CAPTAIN VALE AND I ARE BOTH STUBBORN. CARRY MY TERMS TO HIM AND MAKE HIM LIKE THEM. A HUNDRED AND FIFTY COIN.',
        options:[acceptOption('treaty', 'I WILL TALK HIM ROUND.', 'DO NOT TELL HIM IT WAS MY IDEA. TELL HIM IT WAS HIS.'), { label:'NOT NOW.', to:'start' }] },
      start:{ text:'I KEEP THIS TOWN FED, ARMED AND ARGUING. IF YOU CAN HOLD A WEAPON AND FOLLOW A ROAD, I HAVE USES FOR YOU.',
        options:[
          ...questOptions('reavers', { ask:'WHAT NEEDS DOING?', offer:'reavers', report:'ABOUT THE REAVERS.',
            waiting:'THEY ARE STILL OUT THERE. FOUR OF THEM, I SAID. COME BACK WHEN THE ROAD IS QUIET.',
            thanks:'THE EAST ROAD IS OPEN AGAIN. CINDERFORD REMEMBERS ITS FRIENDS, AND PAYS THEM.' }),
          ...questOptions('archive', { ask:'ANYTHING STRANGER THAN REAVERS?', offer:'archive', report:'ABOUT THE ARCHIVE.',
            waiting:'NO CORE, NO COIN. THE STRONGBOX IS AT THE BACK, BEHIND THE THINGS THAT STILL WALK.',
            thanks:'IT IS WARM. AFTER ALL THIS TIME. TAKE THIS, IT WAS MINE WHEN I RODE THE ROADS MYSELF.' }),
          ...questOptions('treaty', { ask:'YOU NEED A TALKER, NOT A GUN.', offer:'treaty', report:'ABOUT THE ROAD PACT.', gate:{ skill:'speech', value:50 },
            waiting:'VALE HAS NOT AGREED YET, OR YOU HAVE NOT ASKED HIM. SALTMOUTH, ON THE SOUTH SHORE.',
            thanks:'HE SIGNED? ORRIN VALE, WHO WOULD NOT SHARE A ROAD WITH HIS OWN SHADOW? YOU HAVE A TONGUE WORTH PAYING FOR.' }),
          checkOption('said_halda', { stat:'CHA', value:7 }, 'THIS TOWN NEEDS ONE VOICE. MINE CARRIES.',
            'FLATTERY. GOOD FLATTERY, THOUGH. SAY IT AGAIN AT THE COUNCIL FIRE TONIGHT, LOUDER. WE PAY SPEAKERS HERE.', { coin:50, skill:'speech', up:3, xp:50 }),
          lampOption('PILGRIM TALK. BUT THE PILGRIM ROAD IS REAL. IT RUNS ON EAST PAST THE REAVER HOLD AND ENDS AT WAYREST, THE LAST WALLS BEFORE THE CINDER BARRENS. I HAVE MARKED IT. NOTHING THAT LIVES OUT THERE IS SMALL.',
            () => markPlaces('wayrest')),
          { label:'GOODBYE.', leave:true }] },
      reavers:{ text:'REAVERS HAVE A CAMP NORTH OF THE EAST ROAD, HALFWAY TO LASTLIGHT. THEY BLEED EVERY WAGON WE SEND. KILL FOUR AND THE REST WILL SCATTER. NINETY COIN.',
        options:[acceptOption('reavers', 'I WILL BREAK THEM.', 'ONE OF THEM CARRIES A GUN. DO NOT STAND IN THE OPEN.'), { label:'NOT NOW.', to:'start' }] },
      archive:{ text:'THERE IS AN OLD-WORLD VAULT SOUTH OF LASTLIGHT WE CALL THE QUIET ARCHIVE. ITS STRONGBOX HOLDS A MEMORY CORE. I WANT TO KNOW WHAT THE OLD WORLD THOUGHT WAS WORTH LOCKING UP. A HUNDRED AND TWENTY COIN.',
        options:[acceptOption('archive', 'I WILL BRING IT.', 'TAKE LOCKPICKS AND SOMEONE WHO CAN USE THEM. FEN SELLS THE PICKS. THE SKILL IS YOUR PROBLEM.'), { label:'NOT NOW.', to:'start' }] }
    } },
  nim:{ name:'NIM OF THE ANVIL', role:'INNKEEPER', look:{ armour:'clothes', head:'none', weapon:'none', skin:0, hair:1 },
    lines:{
      start:{ text:'THE ANVIL HAS BEDS, BROTH AND A BONE-SETTER, WHICH IS ME. WHAT WILL IT BE?',
        options:[
          { label:'A BED FOR THE NIGHT.', cost:() => INN_COST,
            run(w){ sleepAtInn(w); return 'MORNING, MORE OR LESS. THE HAMMERS START EARLY HERE.'; } },
          { label:'TEND MY WOUNDS.', cost:healCost, off:ch => ch.hp >= ch.maxHp ? 'NOT HURT' : null,
            run(w){ const ch = w.hero; payCoin(ch, -healCost(ch)); ch.hp = ch.maxHp; return 'THERE. TRY TO KEEP THE REST OF IT INSIDE YOU.'; } },
          { label:'GOODBYE.', leave:true }] }
    } },
  fen:{ name:'FEN', role:'LOCKSMITH', look:{ armour:'clothes', head:'hood', weapon:'none', skin:2, hair:4 },
    teaches:['locks', 'sneak'],
    stock:() => [makeStack('lockpicks', 3), makeStack('toolRoll', 1), makeStack('scrap', 4), makeWeapon('knife'), makeWeapon('throwKnife', 0, 5)],
    lines:{
      start:{ text:'EVERY LOCK IS A QUESTION SOMEBODY THOUGHT WAS CLEVER. I SELL THE ANSWERS.',
        options:[{ label:'SHOW ME WHAT YOU HAVE.', shop:true }, { label:'HOW DO LOCKS WORK OUT HERE?', to:'locks' }, checkOption('said_fen', { stat:'AGI', value:7 }, 'LET ME TRY THAT PRACTICE LOCK ON YOUR BELT.',
            'TWELVE SECONDS. I HAVE APPRENTICES WHO TAKE TWELVE DAYS. KEEP THE PICKS, AND WATCH HOW I SET THE SECOND PIN.', { skill:'locks', up:3, items:() => [makeStack('lockpicks', 1)], xp:40 }),
          { label:'GOODBYE.', leave:true }] },
      locks:{ text:'YOU NEED PICKS, AND YOU NEED THE HANDS FOR IT. A CAVE LOCKER WANTS LOCKS + TRAPS 30 OR SO. A VAULT STRONGBOX WANTS 60. EVERY TRY IS A ROLL OF THE DICE: EVEN ODDS WHEN YOUR SKILL MATCHES THE LOCK. FAIL BADLY AND THE PICK SNAPS. THE GOOD BOXES ARE TRAPPED AS WELL.' }
    } },
  /* ----- Thistle's Hollow ----- */
  thistle:{ name:'NAN THISTLE', role:'HERMIT', look:{ armour:'coat', head:'hood', weapon:'none', skin:1, hair:3 },
    teaches:['whisper', 'kindling', 'survival'],
    stock:() => [makeStack('salve', 3), makeStack('tonic', 2), makeStack('ashbloom', 5), makeStack('rags', 4), makeStack('bandage', 3)],
    lines:{
      start:{ text:'SIT IF YOU ARE SITTING. THE FIRE DOES NOT MIND WHO IT WARMS. I HAVE SALVES, AND I HAVE STORIES, AND ONLY ONE OF THEM COSTS COIN.',
        options:[{ label:'SHOW ME YOUR SALVES.', shop:true }, { label:'TELL ME A STORY.', to:'story' }, checkOption('said_thistle', { stat:'INT', value:6 }, 'YOUR STONE DOES NOT LISTEN. IT REMEMBERS.',
            'CLEVER. IT TOOK ME THIRTY WINTERS TO SEE THAT. DRINK THIS BEFORE YOU PUT YOUR EAR TO IT, THEN.', { items:() => [makeStack('tea', 3)], xp:50 }),
          lampOption('I WALKED EAST UNTIL THE ROAD ENDED AT WAYREST, AND THEN FURTHER. THE LAMP STANDS BEHIND A DOOR OF BLACK GLASS, AND THE DOOR OPENS ONLY TO THE LAMP\'S OWN GLASS. THREE SHARDS WERE CARRIED OFF LONG AGO. ONE WENT DOWN AN ASHMAW\'S THROAT, ONE TO THE STAR-WATCHERS ON THE DRY SEA, ONE TO THE SINGERS IN THE SOUTH-WEST. I HAVE MARKED WHAT I REMEMBER. I TURNED BACK. YOU WILL NOT.',
            () => { Game.flags.lampHeard = Game.flags.lampThistle = true; markPlaces('wayrest', 'warren', 'observatory', 'choir'); }),
          { label:'GOODBYE.', leave:true }] },
      story:{ text:'FAR EAST OF HERE, NORTH OF WHERE THE REAVERS CAMP, STANDS A BLACK STONE THAT LISTENS. PUT YOUR EAR TO IT AND YOU COME AWAY KNOWING MORE THAN YOU DID, AND A LITTLE SICKER. I HAVE MARKED WHERE. I WAS YOUNG ONCE, AND CURIOUS.',
        enter(){ Game.known.stone = true; } }
    } },
  /* ----- Saltmouth ----- */
  brine:{ name:'MOTHER BRINE', role:'SALT-WIFE', look:{ armour:'coat', head:'hat', weapon:'none', skin:2, hair:3 },
    teaches:['barter', 'throwing'], late:() => [makeArmour('duskweave'), makeHead('circlet')],
    stock:() => [makeWeapon('hatchet'), makeWeapon('throwKnife', 0, 6), makeWeapon('fireFlask', 0, 3), makeArmour('saltCloak'),
                 makeStack('tea', 4), makeStack('salve', 3), makeStack('tonic', 2), makeStack('bandage', 6), makeStack('rounds', 40), makeStack('cells', 3),
                 makeStack('tar', 5), makeStack('rags', 6), makeStack('ashbloom', 4), makeStack('lockpicks', 1)],
    lines:{
      start:{ text:'SALT KEEPS FISH, MEAT AND SECRETS. I SELL TWO OF THE THREE. WHAT DO YOU WANT, ROAD-WALKER?',
        options:[{ label:'SHOW ME WHAT YOU HAVE.', shop:true }, { label:'WHAT IS OUT ON THE FLATS?', to:'flats' },
          ...questOptions('sack', { ask:'NEED ANYTHING FETCHED?', offer:'sack', report:'ABOUT THE GLASS.',
            waiting:'FIVE SHARDS, I SAID. THE GLASSFIELD IS FULL OF IT, AND OF THINGS THAT WOULD RATHER KEEP IT.',
            thanks:'LISTEN TO THAT HUM. NOW WATCH: TAR, A RAG, AND A LITTLE PATIENCE. THAT IS A FIRE FLASK. THESE ARE YOURS.' }),
          { label:'TILDA VANE SENT ME. ABOUT A WAGON, AND A YEAR OF INTEREST.', show:() => questOpen('debt') && !questState('debt').count,
            run(){ questState('debt').count = 1; return 'TILDA. I WONDERED WHEN SHE WOULD SEND SOMEONE WHO COULD COUNT. FINE. FULL WEIGHT, AND YOU SAW ME PAY IT. IT GOES NORTH ON THE NEXT WAGON.'; } },
          checkOption('said_brine', { stat:'LCK', value:7 }, 'CUT YOUR CARDS. HIGH DRAW TAKES THE POT.',
            'THE DROWNED QUEEN, ON THE FIRST CUT. I HAVE NOT SEEN HER IN A YEAR. TAKE IT, AND STAY AWAY FROM MY TABLE.', { coin:80, xp:30 }),
          lampOption('THE GLASS CHOIR SINGS TO A PIECE OF IT. FAR SOUTH-WEST, PAST THE KING\'S BARROW, WHERE THE SALT TURNS TO GLASS. ON A STILL NIGHT YOU CAN HEAR THEM FROM MY DOOR. I HAVE MARKED IT. DO NOT SING BACK.',
            () => markPlaces('choir')),
          { label:'GOODBYE.', leave:true }] },
      flats:{ text:'GLASS THAT WALKS. THEY COME OFF THE GLASSFIELD IN THE EAST WHEN THE WIND IS RIGHT. AND SOUTH-EAST THERE IS A BELL NOBODY HUNG, WITH A ROPE NOBODY TIED. I WOULD NOT.' },
      sack:{ text:'I PACK MY FLASKS IN GROUND GLASS, AND MY SACK IS EMPTY. BRING ME FIVE SHARDS OF BARROW GLASS AND I WILL SHOW YOU HOW A FIRE FLASK IS MADE.',
        options:[acceptOption('sack', 'FIVE SHARDS. DONE.', 'EAST ALONG THE SHORE ROAD, THEN ON ACROSS THE FLATS. I HAVE MARKED IT.'), { label:'NOT NOW.', to:'start' }] }
    } },
  vale:{ name:'CAPTAIN ORRIN VALE', role:'SHORE WATCH', look:{ armour:'plate', head:'hat', weapon:'rifle', skin:0, hair:3 },
    teaches:['guns', 'melee'],
    lines:{
      start:{ text:'SALTMOUTH HAS TWELVE RIFLES AND TWO PROBLEMS TOO BIG FOR THEM. YOU HAVE THE LOOK OF SOMEONE WHO GOES LOOKING FOR THAT KIND.',
        options:[
          ...questOptions('king', { ask:'WHAT WALKS IN THE WEST?', offer:'king', report:'ABOUT THE HOLLOW KING.',
            waiting:'HE STILL SITS HIS THRONE. I WOULD KNOW. THE DEAD STILL COME OUT OF THOSE WOODS.',
            thanks:'THE WOODS WENT QUIET THREE NIGHTS AGO. SO IT WAS YOU. THE WATCH PAYS WHAT IT OWES, AND THIS CLOAK WAS MY MOTHER\'S.' }),
          ...questOptions('chief', { ask:'AND THE OTHER PROBLEM?', offer:'chief', report:'ABOUT THE REAVER CHIEF.',
            waiting:'THE CHIEF IS STILL BREATHING. THE HOLD, NORTH-EAST OF CINDERFORD. IT WILL NOT BE EMPTY.',
            thanks:'THEN THE REAVERS ARE A RABBLE AGAIN, AND RABBLE WE CAN SHOOT. WELL DONE.' }),
          { label:'CINDERFORD WANTS TO SHARE THE ROAD PATROLS. YOUR IDEA, I HEAR.', show:() => questOpen('treaty') && !questState('treaty').count,
            run(){ questState('treaty').count = 1; return 'MY IDEA? HM. IT DOES SOUND LIKE ME. HALF THE ROADS EACH AND HER RIFLES ANSWER MY HORN. TELL THE REEVE SHE HAS A PACT.'; } },
          checkOption('said_vale', { stat:'STR', value:7 }, 'YOUR MEN SAY NOBODY PUTS YOUR ARM DOWN.',
            'NOBODY HAD. THE WATCH WILL TALK ABOUT THAT FOR A MONTH. HERE IS THE POT THEY BET AGAINST YOU.', { coin:60, xp:50 }),
          lampOption('MY PATROLS SEE A DOME OF GREEN BRASS OUT ON THE DRY SEA, EAST AND SOUTH OF THE DROWNED BELL. LIGHTS MOVE IN IT. I HAVE MARKED IT FOR YOU, AND I LOST TWO MEN LEARNING THAT MUCH.',
            () => markPlaces('observatory')),
          { label:'GOODBYE.', leave:true }] },
      king:{ text:'WEST ALONG THE FLATS THERE IS A BARROW IN THE DEAD WOODS. A KING WAS BURIED THERE BEFORE THE BURNING. HE GOT UP. HIS DEAD WALK OUR SHORE AT NIGHT. GO DOWN, THREE FLOORS, AND END HIM. TWO HUNDRED COIN.',
        options:[acceptOption('king', 'I WILL END HIM.', 'FIRE DOES LITTLE TO THEM. IRON DOES MORE. TAKE TONICS: THE GROUND AROUND THE BARROW IS SICK.'), { label:'NOT NOW.', to:'start' }] },
      chief:{ text:'THE REAVERS ON EVERY ROAD ANSWER TO ONE CHIEF, IN A HOLD NORTH-EAST OF CINDERFORD. HALDA SCATTERS THEIR CAMPS AND THEY COME BACK. KILL THE CHIEF AND THEY WILL NOT. A HUNDRED AND SIXTY COIN.',
        options:[acceptOption('chief', 'I WILL TAKE THE HEAD.', 'THE CHIEF SHOOTS FROM BEHIND THE BRUTES. DO NOT FIGHT THEM IN THE GATE.'), { label:'NOT NOW.', to:'start' }] }
    } },
  hob:{ name:'HOB', role:'KEEPER OF THE DRY DOCK', look:{ armour:'clothes', head:'hood', weapon:'none', skin:1, hair:0 },
    teaches:['medicine'],
    lines:{
      fever:{ text:'SALT FEVER. SIX OF THEM IN THE HOLD, BURNING UP. I SET BONES, I DO NOT BREW. SOMEONE WHO KNOWS MEDICINE COULD BRING ME THREE ASHBLOOM SALVES AND TWO OF THE TEA. A HUNDRED AND FORTY COIN FROM THE DOCK FUND.',
        options:[acceptOption('fever', 'I WILL BREW THEM.', 'ASHBLOOM GROWS WHERE FIRES DIED. CAMP OUT AND FORAGE, OR BUY WHAT THE SALT-WIFE HAS.'), { label:'NOT NOW.', to:'start' }] },
      start:{ text:'THE DRY DOCK. IT WAS A BOAT ONCE. NOW IT HAS BEDS IN IT, AND A POT, AND ME. I SET BONES AND I KNOW A LITTLE BLIGHT-DRAWING.',
        options:[
          { label:'A BED FOR THE NIGHT.', cost:() => INN_COST,
            run(w){ sleepAtInn(w); return 'YOU SLEPT LIKE BALLAST. ' + CAMP_HOURS + ' HOURS.'; } },
          { label:'TEND MY WOUNDS.', cost:healCost, off:ch => ch.hp >= ch.maxHp ? 'NOT HURT' : null,
            run(w){ const ch = w.hero; payCoin(ch, -healCost(ch)); ch.hp = ch.maxHp; return 'SALT IN IT FIRST. YES, IT STINGS. THAT IS HOW YOU KNOW.'; } },
          { label:'DRAW OUT SOME BLIGHT.', cost:() => BLIGHT_CURE_COST, off:ch => ch.blight ? null : 'NO BLIGHT',
            run(w){ const ch = w.hero; payCoin(ch, -BLIGHT_CURE_COST); addBlight(ch, -1); return ch.blight ? 'ONE THREAD OUT. MORE IN THERE YET.' : 'CLEAN AS A GUTTED FISH.'; } },
          ...questOptions('fever', { ask:'YOUR WARD IS FULL. WHAT DO THEY NEED?', offer:'fever', report:'ABOUT THE FEVER MEDICINE.', gate:{ skill:'medicine', value:45 },
            waiting:'THREE SALVES AND TWO CUPS OF THE TEA. THEY ARE NOT GETTING COOLER WHILE YOU STAND THERE.',
            thanks:'GOOD AND STRONG. YOU BREWED THESE YOURSELF, I CAN SMELL IT. THE DOCK PAYS ITS HEALERS.' }),
          checkOption('said_hob', { stat:'END', value:7 }, 'POUR ME WHAT THE SALT-DIVERS DRINK.',
            'YOU ARE STILL STANDING. MOST ARE NOT. IT SCOURS THE BLIGHT OUT, THAT STUFF, IF IT DOES NOT KILL YOU FIRST.', { cure:3, xp:40 }),
          { label:'GOODBYE.', leave:true }] }
    } },
  sul:{ name:'IRONHAND SUL', role:'ARMOURER', look:{ armour:'leathers', head:'none', weapon:'club', skin:1, hair:4 },
    teaches:['melee', 'tinker'], late:() => [makeArmour('wardenHarness'), makeWeapon('poleaxe')],
    stock:() => [makeArmour('leathers'), makeArmour('plate'), makeArmour('reaverMail'), makeHead('potHelm'), makeHead('houndHood'), makeHead('reaverHelm'),
                 makeWeapon('maul'), makeWeapon('hatchet'), makeStack('scrap', 8), makeStack('toolRoll', 1)],
    lines:{
      start:{ text:'IF IT STOPS A BLADE, I MAKE IT. IF IT STOPS TWO, I CHARGE DOUBLE.',
        options:[{ label:'SHOW ME WHAT YOU HAVE.', shop:true },
          ...questOptions('tar', { ask:'DO YOU NEED ANYTHING?', offer:'tar', report:'ABOUT THE TAR.',
            waiting:'FOUR LUMPS OF MERE TAR. THE WORKS BY THE BLACK MERE HAS DRUMS OF IT, AND IRON DOGS SITTING ON THEM.',
            thanks:'GOOD AND BLACK. HERE IS YOUR COIN. AND LOOK HERE: HIDE, PLATES, TAR IN THE SEAMS. THAT IS A PLATED JERKIN. NOW YOU CAN MAKE ONE.' }),
          checkOption('said_sul', { stat:'STR', value:8 }, 'LET ME SWING THAT HAMMER OF YOURS.',
            'YOU HIT LIKE YOU MEAN IT. HOLD IT LOWER. THERE. NOW YOU HIT LIKE A SMITH.', { skill:'melee', up:3, xp:40 }),
          { label:'GOODBYE.', leave:true }] },
      tar:{ text:'I PROOF MY SEAMS WITH MERE TAR AND THE CARTER WHO BROUGHT IT WAS EATEN. FOUR LUMPS FROM THE TAR WORKS, NORTH-EAST OF HERE. SIXTY COIN, AND I WILL TEACH YOU A JERKIN WORTH WEARING.',
        options:[acceptOption('tar', 'I WILL FETCH IT.', 'MIND THE HOUNDS THERE. THEY ARE MADE OF THE SAME STUFF AS MY ANVIL.'), { label:'NOT NOW.', to:'start' }] }
    } },
  ember:{ name:COMPANIONS.ember.name, role:COMPANIONS.ember.role, look:COMPANIONS.ember.look,
    lines:{
      start:{ text:'I SING TO WHAT IS LEFT OF THE FIRE, AND IT ANSWERS. ' + EMBER_COST + ' COIN BUYS MY VOICE FOR YOUR ROAD. THE FIRE GETS NOTHING. IT HAS HAD ENOUGH.',
        options:[
          { label:'SING FOR ME, THEN.', cost:() => EMBER_COST, off:recruitBlocker, leave:true, run(w){ payCoin(w.hero, -EMBER_COST); recruit(w, Talk.npc); } },
          { label:'HOW DO YOU FIGHT?', to:'fight' }, { label:'GOODBYE.', leave:true }] },
      fight:{ text:'FROM A DISTANCE, WITH FLAME. IT BURNS THE LIVING WELL AND THE ALREADY-BURNED BADLY. KEEP THE DEAD OFF ME AND I WILL KEEP THE LIVING OFF YOU.' }
    } },
  pip:{ name:'PIP', role:'LAMPLIGHTER', look:{ armour:'clothes', head:'goggles', weapon:'none', skin:0, hair:2 },
    lines:{
      start:{ text:'I LIGHT THE WITCHLAMPS EVERY DUSK. THEY BURN WITHOUT OIL IF YOU ASK THEM RIGHT. ARE YOU FROM OUTSIDE? IS IT TRUE THE HOUNDS ARE MADE OF ASH?',
        options:[{ label:'ASH AND TEETH, MOSTLY.', to:'ash' }, checkOption('said_pip', { stat:'CHA', value:6 }, 'WANT TO HEAR WHAT LIVES UNDER THE FOUNDRY?',
            'A GIANT? MADE OF IRON? WITH A HAMMER? TAKE MY LUCKY COIN. YOU NEED IT MORE THAN I DO OUT THERE.', { coin:1, xp:30 }),
          lampOption('THE WITCHLAMPS NEVER GO OUT, NOT REALLY. BUT THEY ARE DIMMER THIS YEAR, ALL OF THEM AT ONCE. BROTHER ASHLOCK SAYS THEY ARE ALL LIT FROM ONE LAMP FAR AWAY. ASK HIM. HE KNOWS THE OLD NAME FOR IT.'),
          { label:'GOODBYE.', leave:true }] },
      ash:{ text:'I KNEW IT. OSK SAYS I CANNOT GO SEE UNTIL I AM TALLER THAN HIS RIFLE.' }
    } },
  /* ----- Wayrest: the last town, at the end of the pilgrim road (far.js) ----- */
  dask:{ name:'QUARTERMASTER DASK', role:'TRADER', look:{ armour:'plate', head:'goggles', weapon:'none', skin:2, hair:0 },
    teaches:['relic', 'throwing'],
    stock:() => [makeWeapon('longarm'), makeWeapon('stormPistol'), makeWeapon('poleaxe'), makeWeapon('fireFlask', 0, 5), makeArmour('wardenHarness'), makeArmour('carapace'), makeHead('watchVisor'),
                 makeStack('rounds', 60), makeStack('cells', 8), makeStack('salve', 6), makeStack('tonic', 6), makeStack('bandage', 8), makeStack('tea', 4), makeStack('lockpicks', 1)],
    lines:{
      start:{ text:'EVERYTHING HERE CAME UP THE PILGRIM ROAD ON SOMEBODY\'S BACK, AND IS PRICED LIKE IT. I ALSO BUY ASHMAW TALONS, AT A PRICE THAT SAYS HOW I FEEL ABOUT ASHMAWS.',
        options:[{ label:'SHOW ME WHAT YOU HAVE.', shop:true }, { label:'TELL ME ABOUT ASHMAWS.', to:'maws' },
          ...questOptions('maws', { ask:'IS THERE A BOUNTY ON THEM?', offer:'bounty', report:'ABOUT THE ASHMAW BOUNTY.',
            waiting:'TWO, I SAID. I CAN STILL HEAR ONE FROM THE WALL AT NIGHT.',
            thanks:'TWO ASHMAWS. I HAVE KNOWN WHOLE CARAVANS THAT COULD NOT MANAGE ONE. WAYREST PAYS, AND GLADLY.' }),
          lampOption('I SELL TO PEOPLE WALKING TOWARD IT. I HAVE NEVER YET SOLD TO ONE WALKING BACK. BUY THE GOOD ARMOUR. TALK TO SISTER CORRA BY THE WELL, SHE KEEPS WHAT THE PILGRIMS KNEW.'),
          { label:'GOODBYE.', leave:true }] },
      maws:{ text:'BIG AS A WAGON, QUICK AS A HOUND, AND THEY BITE TWICE BEFORE YOU HAVE FINISHED BEING SURPRISED. BULLETS SLIDE OFF THE HIDE. FIRE AND RELIC BOLTS BITE DEEPER. FRIGHTEN IT IF YOU HAVE THE KNACK. NEVER STAND NEXT TO ONE WITH AN EMPTY GUN.' },
      bounty:{ text:'THERE IS NOW. ONE NESTS IN THE SKYFALL CRATER, SOUTH-EAST OF HERE, AND THEY BREED IN THE WARREN TO THE NORTH-EAST. KILL TWO, ANYWHERE, AND WAYREST WILL PAY THREE HUNDRED COIN.',
        enter(){ markPlaces('crater', 'warren'); },
        options:[acceptOption('maws', 'I WILL HUNT THEM.', 'THEN I WILL KEEP A BED PAID FOR YOU, IN CASE THERE IS ENOUGH OF YOU LEFT TO USE IT.'), { label:'NOT NOW.', to:'start' }] }
    } },
  mott:{ name:'MOTT', role:'KEEPER OF THE PILGRIM CELLS', look:{ armour:'clothes', head:'hat', weapon:'none', skin:1, hair:3 },
    teaches:['survival'],
    lines:{
      start:{ text:'A CELL, A BLANKET AND A BOLT ON THE DOOR. THAT IS ALL THE PILGRIMS EVER ASKED OF WAYREST, AND IT IS ALL WE HAVE.',
        options:[
          { label:'A CELL FOR THE NIGHT.', cost:() => INN_COST,
            run(w){ sleepAtInn(w); return 'STILL HERE, THEN. GOOD. THE ONES WHO LEAVE BEFORE DAWN DO NOT ALWAYS GET FAR.'; } },
          { label:'WHAT LIES BEYOND THE WALL?', to:'beyond' },
          lampOption('EVERY PILGRIM WHO SLEEPS HERE ASKS THAT. THE FEW WHO CAME BACK ALL SAID THE SAME: GO SOUTH TO THE CAIRN, THEN ON TO THE FAR SOUTH-EAST CORNER, WHERE THE HILLS CLOSE ROUND SOMETHING GREEN. I HAVE MARKED THE CAIRN.',
            () => markPlaces('cairn')),
          { label:'GOODBYE.', leave:true }] },
      beyond:{ text:'THE CINDER BARRENS. NO ROADS AND NO WATER. NORTH-EAST THE ASHMAWS BREED IN A WARREN. SOUTH-EAST SOMETHING FELL FROM THE SKY AND ONE OF THEM SLEEPS IN THE HOLE. CAMP ONLY WHEN YOU MUST.',
        enter(){ markPlaces('warren', 'crater'); } }
    } },
  corra:{ name:'SISTER CORRA', role:'LAST OF THE LAMP PILGRIMS', look:{ armour:'coat', head:'hood', weapon:'none', skin:0, hair:3 },
    teaches:['whisper', 'mending'],
    lines:{
      start:{ text:'I SET OUT FOR THE LAMP FORTY YEARS AGO AND GOT AS FAR AS THIS WELL. SOMEONE HAS TO MEND THE ONES WHO GO FURTHER. SIT.',
        options:[
          { label:'TEND MY WOUNDS.', cost:healCost, off:ch => ch.hp >= ch.maxHp ? 'NOT HURT' : null,
            run(w){ const ch = w.hero; payCoin(ch, -healCost(ch)); ch.hp = ch.maxHp; return 'THERE. WHOLE AGAIN. TRY TO STAY THAT WAY PAST THE GATE.'; } },
          { label:'DRAW OUT SOME BLIGHT.', cost:() => BLIGHT_CURE_COST, off:ch => ch.blight ? null : 'NO BLIGHT',
            run(w){ const ch = w.hero; payCoin(ch, -BLIGHT_CURE_COST); addBlight(ch, -1); return ch.blight ? 'ONE THREAD OUT. THE BARRENS PUT IN MORE THAN THAT.' : 'CLEAN. THE LAMP WOULD KNOW YOU NOW.'; } },
          lampOption(() => 'IT IS REAL. THE LAST DOOR STANDS IN THE ONE GAP IN THE HILLS, FAR SOUTH-EAST. I HAVE MARKED IT. IT OPENS TO THREE SHARDS OF THE LAMP\'S OWN GLASS: ONE IN THE ASHMAW WARREN, ONE IN THE DROWNED OBSERVATORY, ONE IN THE GLASS CHOIR. YOU CARRY ' + shards() + '. I CARRIED NONE. THAT WAS MY MISTAKE.',
            () => { Game.flags.lampHeard = Game.flags.lampThistle = true; markPlaces('door', 'warren', 'observatory', 'choir'); }),
          { label:'GOODBYE.', leave:true }] }
    } },
  /* ----- the Still Green: the end of the main quest (story.js) ----- */
  lampwright:{ name:'THE LAMPWRIGHT', role:'KEEPER OF THE FIRST LAMP', look:{ armour:'coat', head:'none', weapon:'none', skin:1, hair:3 },
    lines:{
      start:{ text:() => Game.flags.lampEnd === 'lit' ? 'IT BURNS STEADY. LISTEN: NO HUM, NO FLICKER. I HAD FORGOTTEN WHAT THAT WAS LIKE. REST HERE WHENEVER THE ROAD LETS YOU, KEEPER.'
                       : Game.flags.lampEnd ? 'THE LAMP IS DARK AND THE GRASS IS STILL GREEN, FOR NOW. YOU CARRY IT. SO CARRY IT SOMEWHERE THAT NEEDS IT.'
                       : 'YOU CAME. I HAVE CALLED FOR A HUNDRED YEARS, AND YOU ARE THE ONE WHO HEARD AND KEPT WALKING. THE LAMP IS FAILING. THREE SHARDS OF ITS GLASS WERE STOLEN, AND YOU CARRY THEM. SET THEM BACK AND IT BURNS FOR ANOTHER AGE. BUT I AM OLD, AND I WILL NOT LIE TO YOU: A HAND THAT HOLDS ALL THREE COULD TAKE THE FLAME INSTEAD.',
        options:[
          /* either choice calls up the last fight first (ending.js); the choice takes hold when you win it */
          { label:'SET THE SHARDS BACK. KEEP IT LIT.', show:() => !Game.flags.lampEnd && !Game.flags.lampChoice, off:() => shards() >= SHARDS_NEEDED ? null : 'NO SHARDS', run:w => beginEnding(w, 'lit') },
          { label:'TAKE THE FLAME FOR MYSELF.', show:() => !Game.flags.lampEnd && !Game.flags.lampChoice, off:() => shards() >= SHARDS_NEEDED ? null : 'NO SHARDS', run:w => beginEnding(w, 'taken') },
          { label:'TELL ME AGAIN HOW IT ALL ENDED.', show:() => !!Game.flags.lampEnd, run(){ openEnding(endingSlides('')); } },
          { label:'WHAT IS THIS PLACE?', to:'place' },
          { label:'LET ME REST HERE A WHILE.', run(w){ sleepInBed(w, 0); return 'SLEEP. NOTHING HUNTS ON THIS GRASS.'; } },
          { label:'GOODBYE.', leave:true }] },
      place:{ text:'THE ONE VALLEY THE BLIGHT NEVER REACHED, BECAUSE THE LAMP WAS LIT IN TIME. EVERY WITCHLAMP IN THE REACH IS A SPLINTER OF IT AND BURNS ONLY WHILE IT BURNS. THAT IS WHY YOUR TOWNS STILL STAND. THAT IS WHAT YOU DREAMED OF.' }
    } }
};
function newNpc(id, i, j){
  const person = PEOPLE[id];
  return { kind:'npc', id, person, name:person.name, i, j, x:i, y:j, facing: i < mapN / 2 ? 1 : -1, alive:true, shake:0, walkFrame:0 };
}
/* People do not stand like statues. Every few seconds each one turns, or takes a step to a tile beside
   the spot the map gave them (world.homes) and later back. They stop and look at you when you come close,
   so you can always click on them, and they keep still during fights and while you are walking. (guess) */
const IDLE_MIN = 2500, IDLE_MAX = 7000;          // milliseconds between one small movement and the next
function idleTownsfolk(w, dt){
  if (w.mode !== 'explore' || w.busy || App.overlay) return;
  for (const n of w.npcs){
    if (n.moving || n.person.rooted) continue;          // rooted: cannot move (the dog in the trap, hound.js)
    if (tileDist(n, w.hero) <= 2){ face(n, w.hero); n.idle = 1500; continue; }
    n.idle = (n.idle ?? IDLE_MIN + Math.random() * (IDLE_MAX - IDLE_MIN)) - dt;
    if (n.idle > 0) continue;
    n.idle = IDLE_MIN + Math.random() * (IDLE_MAX - IDLE_MIN);
    const home = w.homes[n.id] || n, r = Math.random();
    if (r < .35) n.facing = -n.facing;                    // look the other way
    else if (r < .55) n.back = !n.back;                   // turn round
    else {
      const free = t => tileDist(t, home) <= 1 && !isSolid(w, t.i, t.j) && !objectAt(w, t.i, t.j) && !actorAt(w, t.i, t.j) && !w.containers.some(box => box.i === t.i && box.j === t.j);
      const spots = [[1,0],[-1,0],[0,1],[0,-1]].map(([di, dj]) => ({ i:n.i + di, j:n.j + dj })).filter(free);
      if (!spots.length) continue;
      n.moving = true;
      stepTo(n, spots[Math.floor(Math.random() * spots.length)]).then(() => { n.moving = false; });          // combat.js
    }
  }
}
const npcAt = (world, i, j) => world.npcs.find(n => n.i === i && n.j === j) || null;

/* ---------- talking ---------- */
const Talk = { npc:null, line:'start', reply:null, fresh:false };
/* Walk next to someone if needed, then start the talk. */
async function openTalk(w, npc, path){
  if (path.length) await heroWalk(w, path);
  if (w.mode !== 'explore' || w.busy || tileDist(w.hero, npc) > 1) return;
  face(w.hero, npc); face(npc, w.hero);
  Object.assign(Talk, { npc, line:'start', reply:null, fresh:true });        // fresh: the click that opened the talk must not also pick an option
  App.overlay = 'talk';
}
function talkOptions(){
  const person = Talk.npc.person, line = person.lines[Talk.line];
  if (Talk.line === 'start' && isWary(Talk.npc.id)) return waryOptions(Talk.npc.id);          // gossip.js: they will not deal with you yet
  const options = (line.options || [{ label:'BACK.', to:'start' }]).filter(o => !o.show || o.show());
  /* anyone who teaches gets the offer added to their first line, just above GOODBYE */
  if (Talk.line === 'start' && person.teaches) options.splice(options.length - 1, 0, { label:'CAN YOU TEACH ME ANYTHING?', train:true });
  return options;
}
function pickTalkOption(w, o){
  if (o.leave){ App.overlay = null; if (o.run) o.run(w); }
  else if (o.train) App.overlay = 'train';
  else if (o.shop){ Object.assign(Shop, { id:Talk.npc.id, pick:null, pages:[0, 0] }); App.overlay = 'shop'; }
  else if (o.to){
    Talk.line = o.to; Talk.reply = null;
    const line = Talk.npc.person.lines[o.to];
    if (line.enter) line.enter(w);
  } else if (o.run){ Talk.reply = o.run(w); if (o.then) Talk.line = o.then; }
}
Overlays.talk = function(){
  const w = world, ch = w.hero, person = Talk.npc.person, x = 22, width = 340;
  const lines = wrap(talkText(w), 71), options = talkOptions();     // talkText is in gossip.js: a reply, the news, or their usual line
  const h = 30 + lines.length * 7 + options.length * 11, fresh = Talk.fresh;
  const y = Math.max(2, Math.min(56, 214 - h));          // a long list of options slides the panel up so the last one stays on screen
  Talk.fresh = false;
  frame(x, y, width, h, 'u1');
  rect(x + 6, y + 6, 20, 26, 'u2');
  if (person.picture){ c.save(); c.beginPath(); c.rect(x + 6, y + 6, 20, 26); c.clip(); stamp(person.picture(), x + 20, y + 29); c.restore(); }          // a beast (hound.js): its head and chest fill the frame
  else stamp(heroSprite({ ...person.look, weapon:'none' }), x + 16, y + 31);
  text(person.name, x + 32, y + 7, 'b3'); text(person.role, x + 36 + textWidth(person.name), y + 7, 'c3');
  textRight('COIN ' + coinOf(ch), x + width - 8, y + 7, 'b3');
  lines.forEach((l, n) => text(l, x + 32, y + 17 + n * 7, 'w'));
  options.forEach((o, n) => {
    const oy = y + 23 + lines.length * 7 + n * 11, cost = o.cost ? o.cost(ch) : 0;
    const why = (o.off && o.off(ch)) || (cost > coinOf(ch) ? 'NOT ENOUGH COIN' : null);
    const hover = !why && pointerIn(x + 30, oy - 2, width - 36, 11);
    if (hover){ rect(x + 30, oy - 2, width - 36, 11, 'u3'); Input.cursor = 'pointer'; }
    text((n + 1) + ' ' + o.label, x + 34, oy + 1, why ? 'u3' : hover ? 'm3' : 'm2');
    if (why) textRight(why, x + width - 10, oy + 1, 'c3'); else if (o.cost) textRight(cost + ' COIN', x + width - 10, oy + 1, 'b3');
    if (!why && !fresh && ((hover && Input.click) || Input.keys.includes(String(n + 1)))) pickTalkOption(w, o);
  });
};

/* ---------- training ----------
   Some townsfolk teach the skills they live by. A lesson is one raise, the same
   size as a raise bought with skill points (+1, or +2 if tagged), paid in coin.
   The price follows the skill-point cost, so it climbs as you improve, and a
   teacher has nothing more to show you past TRAIN_CAP. All (guess). */
const TRAIN_COIN = 60, TRAIN_CAP = 100, TRAIN_MINUTES = 120;
const trainCost = (ch, id) => TRAIN_COIN * skillCost(ch.skills[id]);
function trainBlocker(ch, id){
  if (ch.skills[id] >= TRAIN_CAP) return 'NOTHING LEFT TO TEACH';
  return trainCost(ch, id) > coinOf(ch) ? 'NOT ENOUGH COIN' : null;
}
function trainSkill(w, id){
  const ch = w.hero;
  if (trainBlocker(ch, id)) return false;
  payCoin(ch, -trainCost(ch, id));
  ch.skills[id] = Math.min(SKILL_MAX, ch.skills[id] + skillStep(ch, id));
  checkSpells(ch);
  w.clock += TRAIN_MINUTES;
  playSound('levelUp');
  return true;
}
Overlays.train = function(){
  const w = world, ch = w.hero, person = Talk.npc.person, skills = person.teaches;
  const x = 52, y = 48, width = 280, h = 62 + skills.length * 15;
  dim(); frame(x, y, width, h, 'u1');
  text(person.name + ' TEACHES', x + 8, y + 7, 'b3'); textRight('COIN ' + coinOf(ch), x + width - 8, y + 7, 'b3');
  skills.forEach((id, n) => {
    const s = SKILL_BY_ID[id], ry = y + 20 + n * 15, why = trainBlocker(ch, id), tagged = ch.tags.includes(id);
    rect(x + 6, ry, width - 12, 13, 'u2');
    text(s.name + (tagged ? ' *' : ''), x + 10, ry + 4, tagged ? 'b3' : 'w');
    textRight(String(ch.skills[id]), x + 108, ry + 4, 'm3');
    if (ch.skills[id] < TRAIN_CAP) text('+' + skillStep(ch, id) + ' FOR ' + trainCost(ch, id) + ' COIN', x + 114, ry + 4, why ? 'u3' : 'c4');
    else text('NOTHING LEFT TO TEACH', x + 114, ry + 4, 'u3');
    if (uiButton(x + width - 50, ry, 44, 'LEARN', { disabled:!!why, hot:!why })) trainSkill(w, id);
  });
  const fy = y + 24 + skills.length * 15;
  text('A LESSON TAKES ' + (TRAIN_MINUTES / 60) + ' HOURS. THE PRICE RISES AS YOU IMPROVE.', x + 8, fy, 'c3');
  text('A TEACHER CAN TAKE A SKILL TO ' + TRAIN_CAP + '. NO FURTHER.', x + 8, fy + 8, 'c3');
  if (uiButton(x + width - 50, y + h - 19, 44, 'BACK')){ App.overlay = 'talk'; Talk.reply = null; }
};

/* ---------- the shop ---------- */
const Shop = { id:null, pick:null, pages:[0, 0] };       // pick = { item, mine } for the selected row
const SHOP_ROWS = 9;
function drawShopRow(item, x, y, w, selected, price, dull){
  const hover = pointerIn(x, y, w, 13);
  if (selected || hover) rect(x, y, w, 13, selected ? 'u3' : 'u2');
  if (selected) rect(x, y, 2, 13, 'm2');
  itemIcon(item, x + 4, y);
  text(itemName(item), x + 20, y + 4, selected ? 'm3' : 'w');
  textRight(String(price), x + w - 4, y + 4, dull ? 'u3' : 'b3');
  if (hover) Input.cursor = 'pointer';
  return hover;
}
Overlays.shop = function(){
  const w = world, ch = w.hero, person = PEOPLE[Shop.id], stock = shopStock(Shop.id);
  dim(); frame(22, 8, 340, 190, 'u1');
  text(person.name + "'S GOODS", 30, 14, 'b3'); textRight('YOUR COIN: ' + coinOf(ch), 354, 14, 'b3');
  const mine = packItems(ch).filter(item => !(item.kind === 'stack' && (item.key === 'coin' || STACKS[item.key].quest)));
  /* two lists side by side: what you could sell, what you could buy */
  const column = (list, side, x, title, priceOf) => {
    const pages = Math.max(1, Math.ceil(list.length / SHOP_ROWS)), page = Shop.pages[side] = Math.min(Shop.pages[side], pages - 1);
    text(title, x + 4, 25, 'c3');
    if (pages > 1){
      if (smallButton(x + 130, 23, '<', page === 0)) Shop.pages[side]--;
      if (smallButton(x + 143, 23, '>', page === pages - 1)) Shop.pages[side]++;
    }
    if (!list.length) text(side ? 'SOLD OUT.' : 'NOTHING TO SELL.', x + 4, 40, 'c3');
    list.slice(page * SHOP_ROWS, (page + 1) * SHOP_ROWS).forEach((item, n) => {
      const picked = Shop.pick && Shop.pick.mine === !side && (Shop.pick.item === item || (item.kind === 'stack' && Shop.pick.item.kind === 'stack' && Shop.pick.item.key === item.key));
      if (picked) Shop.pick.item = item;                     // stacks are rebuilt every frame, so follow the fresh one
      const price = priceOf(ch, item);
      if (drawShopRow(item, x, 34 + n * 13, 156, picked, price, side === 1 && price > coinOf(ch))){
        if (Input.click) Shop.pick = { item, mine: !side };
        if (Input.doubleClick){ if (side) buyItem(ch, stock, item); else sellItem(ch, stock, item); }
      }
    });
  };
  column(mine, 0, 28, 'YOUR PACK - SELL PRICE', sellPrice);
  column(stock, 1, 198, 'FOR SALE - PRICE', buyPrice);
  rect(191, 24, 1, 128, 'u3');

  /* the selected thing, and the buttons that trade it */
  const pick = Shop.pick, live = pick && (pick.mine ? mine.includes(pick.item) : stock.includes(pick.item));
  if (live){
    const item = pick.item, stack = item.kind === 'stack', have = stack ? item.n : 1;
    wrap(itemDef(item).name + ': ' + itemAbout(item), 80).slice(0, 3).forEach((l, n) => text(l, 30, 156 + n * 7, n ? 'c4' : 'w'));
    const trade = n => { if (pick.mine) sellItem(ch, stock, item, n); else buyItem(ch, stock, item, n); };
    const each = pick.mine ? sellPrice(ch, item) : buyPrice(ch, item), verb = pick.mine ? 'SELL' : 'BUY';
    const cant = n => !pick.mine && each * Math.min(n, have) > coinOf(ch);
    if (uiButton(30, 180, 60, verb + (stack ? ' 1' : ''), { disabled:cant(1), hot:!cant(1) })) trade(1);
    if (stack && have > 1 && uiButton(94, 180, 60, verb + ' ' + Math.min(5, have), { disabled:cant(5) })) trade(5);
    if (stack && have > 5 && uiButton(158, 180, 60, verb + ' ALL ' + have, { disabled:cant(have) })) trade(have);
  } else {
    Shop.pick = null;
    text('CLICK A THING TO SEE IT. DOUBLE CLICK TO BUY OR SELL ONE.', 30, 156, 'c3');
    text('BARTER ' + ch.skills.barter + ': YOU PAY ' + Math.round(buyRate(ch) * 100) + '% OF VALUE AND SELL FOR ' + Math.round(sellRate(ch) * 100) + '%.', 30, 164, 'c3');
  }
  weightLine(ch, 30, 172);
  if (uiButton(258, 180, 44, 'BACK')){ App.overlay = 'talk'; Talk.line = 'start'; Talk.reply = null; }
  if (uiButton(306, 180, 48, 'LEAVE')) App.overlay = null;
};
