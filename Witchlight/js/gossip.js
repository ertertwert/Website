/* gossip.js
   A second helping of talk, added on top of the people in town.js:
     1. NEWS      what people say when you come back, as quests and the story move on
     2. WARY      people who will not deal with you until you win them over
     3. troubles  one problem per person that three different kinds of hero can solve,
                  each in their own way and for their own reward. Only one way can be taken,
                  so a different hero sees a different game.
     4. three new people, one in each of the first three towns, all wary
   Nothing here changes how talking works: see pickTalkOption and Overlays.talk in town.js.
   Every number and reward in this file is a (guess). */

const questDone = id => !!Game.quests[id] && Game.quests[id].done;
/* which day it is. Inside a place the place keeps the time (world.clock); on the world map the game does. */
const today = () => (App.screen === 'play' && world ? world.clock : Game.clock) / 1440 | 0;

/* ---------- 1. news ----------
   For each person, a list of { when, text }. The first one whose when() is true replaces
   their usual greeting, so put the latest news first. */
const NEWS = {
  osk:[
    { when:() => Game.flags.lampEnd === 'lit',   text:'THE LAMPS BURNED WHITE THREE NIGHTS BACK, EVERY ONE AT ONCE, AND THE HOUNDS HAVE NOT COME NEAR THE WALL SINCE. PIP SAYS IT WAS YOU. I HAVE STOPPED ARGUING WITH PIP.' },
    { when:() => Game.flags.lampEnd === 'taken', text:'THE LAMPS ARE DIMMER AGAIN. I DOUBLED THE NIGHT WATCH. YOU WALK IN HERE GLOWING LIKE A WITCHLAMP YOURSELF. I WILL NOT ASK. KEEP YOUR IRON LOW.' },
    { when:() => questDone('chief'),             text:'WORD CAME UP THE ROAD THAT THE REAVER CHIEF IS DEAD. THE WAGONS ARE RUNNING ON TIME FOR THE FIRST TIME IN MY LIFE. COME IN, COME IN.' },
    { when:() => !!Game.flags.home,              text:'CITIZEN. THE GATEHOUSE ROOF HELD IN THE LAST ASH-STORM, I CHECKED IT MYSELF. WHAT DO YOU NEED?' },
    { when:() => questDone('hounds'),            text:'THE HOUND-KILLER. THE NIGHT WATCH DRINKS TO YOU, WHEN I AM NOT LOOKING. WHAT DO YOU NEED?' }],
  tilda:[
    { when:() => !!Game.flags.lampEnd,           text:'PILGRIMS ARE WALKING EAST AGAIN, AND EVERY ONE OF THEM NEEDS BOOTS. WHATEVER YOU DID OUT THERE, IT IS GOOD FOR BUSINESS.' },
    { when:() => questDone('debt'),              text:'MY FAVOURITE DEBT COLLECTOR. THE SALT-WIFE SENDS HER REGARDS AND A VERY RUDE LETTER. LOOK ALL YOU LIKE.' },
    { when:() => Game.hero.level >= 10,          text:'YOU HAVE COME UP IN THE WORLD SINCE YOU FIRST LEANED ON THIS TABLE. I KEEP THE GOOD THINGS UNDER IT NOW, FOR CUSTOMERS LIKE YOU.' }],
  ashlock:[
    { when:() => Game.flags.lampEnd === 'lit',   text:'I FELT IT STEADY. FORTY YEARS I HAVE DRAWN BLIGHT OUT OF PEOPLE, AND FOR ONE NIGHT THERE WAS NONE TO DRAW. SIT, KEEPER. LET ME LOOK AT YOU ANYWAY.' },
    { when:() => Game.flags.lampEnd === 'taken', text:'SO THAT IS WHERE IT WENT. I CAN SEE IT BEHIND YOUR EYES. I WILL NOT SAY YOU DID WRONG. I WILL SAY THE WITCHLAMPS ARE GUTTERING, AND I AM AFRAID.' },
    { when:() => !!Game.flags.doorOpen,          text:'YOU HAVE SEEN IT. DO NOT TELL ME WHAT IT LOOKS LIKE. I WANT TO KEEP THE ONE I IMAGINED. SIT, LET ME SEE WHAT THE ROAD HAS DONE.' },
    { when:() => shards() > 0,                   text:'YOU CARRY A PIECE OF IT. I CAN FEEL IT FROM HERE, LIKE STANDING NEAR A STOVE. SIT. LET ME SEE WHAT IT COST YOU.' },
    { when:() => questDone('glass'),             text:'THE NEW TONICS ARE HOLDING. THREE CHILDREN WALKED OUT OF HERE THIS WEEK WHO WOULD NOT HAVE. SIT, LET ME LOOK AT YOU.' }],
  jory:[
    { when:() => !!Game.flags.lampEnd,           text:'THE WHOLE TOWN IS IN HERE TONIGHT AND NONE OF THEM ARE PAYING, ON ACCOUNT OF YOU. SIT DOWN BEFORE I CHARGE YOU FOR IT.' },
    { when:() => questDone('caravan'),           text:'I BURIED THE LEDGER UNDER THE HEARTHSTONE. HE WOULD HAVE LIKED THAT, HE WAS ALWAYS COLD. YOUR BED IS READY IF YOU WANT IT.' },
    { when:() => Game.party.length > 0,          text:'YOU TRAVEL IN COMPANY NOW. GOOD. THE ROAD EATS PEOPLE WHO WALK IT ALONE. STEW FOR ALL OF YOU?' }],
  pip:[
    { when:() => Game.flags.lampEnd === 'lit',   text:'THEY LIGHT THEMSELVES NOW! I JUST WALK ROUND AND SAY GOOD EVENING TO THEM. WAS IT REALLY AS TALL AS A TREE?' },
    { when:() => Game.flags.lampEnd === 'taken', text:'I HAVE TO ASK THEM THREE TIMES NOW, AND SOME DO NOT ANSWER. DID SOMETHING HAPPEN TO THE BIG ONE?' },
    { when:() => (Game.kills.ashmaw || 0) > 0,   text:'IS IT TRUE YOU KILLED AN ASHMAW? OSK SAYS THEY ARE AS BIG AS THE GATEHOUSE. OSK SAYS A LOT OF THINGS.' },
    { when:() => !!Game.flags.lampHeard,         text:'DID BROTHER ASHLOCK TELL YOU ABOUT THE BIG LAMP? I ASKED MINE ABOUT IT. THEY ALL LEANED EAST.' }],
  vessa:[
    { when:() => !!Game.flags.lampEnd,           text:'EVERY RELIC ON MY BENCH HUMMED THE SAME NOTE AT ONCE AND THEN STOPPED. I ASSUME THAT WAS YOU. DO NOT DO IT AGAIN WITHOUT WARNING ME.' },
    { when:() => questDone('heart'),             text:'THE HEART IS IN THE FORGE AND THE FORGE HAS NOT GONE OUT SINCE. CINDERFORD IS CASTING ITS OWN IRON AGAIN. WHAT CAN I MAKE YOU?' },
    { when:() => questDone('coils'),             text:'THE WIRES ARE STILL TALKING. MOSTLY WEATHER, FROM A HUNDRED YEARS AGO. I LISTEN ANYWAY. WHAT DO YOU NEED?' }],
  halda:[
    { when:() => !!Game.flags.lampEnd,           text:'THE COUNCIL WANTS TO PUT UP A STATUE OF YOU. I TOLD THEM YOU WOULD RATHER HAVE THE COIN. I WAS RIGHT, WAS I NOT?' },
    { when:() => questDone('treaty'),            text:'SALTMOUTH RIFLES ON MY EAST ROAD, AND NOBODY HAS SHOT ANYBODY. I DID NOT THINK I WOULD LIVE TO SEE IT. WHAT NOW?' },
    { when:() => questDone('chief'),             text:'THE CHIEF IS DEAD AND THE HOLD IS EMPTY. VALE WILL TAKE THE CREDIT. LET HIM. YOU AND I KNOW.' },
    { when:() => questDone('reavers'),           text:'THE EAST ROAD IS STILL QUIET. I KEEP WAITING FOR IT TO STOP BEING QUIET. THAT IS THE JOB.' }],
  nim:[
    { when:() => Game.hero.level >= 12,          text:'THEY TELL STORIES ABOUT YOU AT MY TABLES NOW. I DO NOT CORRECT THE ONES THAT MAKE YOU TALLER. BED OR BROTH?' }],
  thistle:[
    { when:() => Game.flags.lampEnd === 'lit',   text:'YOU DID NOT TURN BACK. I KNEW IT WHEN MY FIRE BURNED BLUE. SIT. TELL AN OLD WOMAN WHAT THE GRASS SMELLED LIKE.' },
    { when:() => Game.flags.lampEnd === 'taken', text:'YOU TOOK IT. I WONDERED IF I WOULD HAVE, AT YOUR AGE. SIT. THE FIRE DOES NOT MIND WHO IT WARMS, AND NEITHER DO I.' },
    { when:() => shards() > 0,                   text:'THAT GLOW IN YOUR PACK. I HELD ONE ONCE, FOR A DAY, AND PUT IT BACK. SIT IF YOU ARE SITTING.' },
    { when:() => !!Game.flags.lampThistle,       text:'STILL HERE? THE ROAD EAST DOES NOT GET SHORTER WHILE YOU SIT AT MY FIRE. BUT SIT.' }],
  brine:[
    { when:() => !!Game.flags.lampEnd,           text:'THE CHOIR HAS GONE QUIET. FIRST STILL NIGHT IN SIXTY YEARS. I DO NOT KNOW WHAT TO DO WITH MY EARS.' },
    { when:() => questDone('sack'),              text:'YOUR GLASS SOLD IN A WEEK. THE INLAND FOLK HANG IT IN THEIR WINDOWS. FOOLS, BUT PAYING FOOLS.' }],
  vale:[
    { when:() => !!Game.flags.lampEnd,           text:'THE DRY SEA WAS LIT END TO END FOR ONE NIGHT. MY SENTRIES THOUGHT THE WATER HAD COME BACK. REPORT, IF YOU FEEL LIKE REPORTING.' },
    { when:() => questDone('king') && questDone('chief'), text:'BOTH MY PROBLEMS, DEAD. I HAVE TWELVE RIFLES AND NOTHING TO POINT THEM AT. IT IS A STRANGE FEELING. I RECOMMEND IT.' },
    { when:() => questDone('treaty'),            text:'HALDA WRITES TO ME EVERY WEEK NOW. I HAVE STARTED WRITING BACK. THIS IS YOUR FAULT.' }],
  hob:[
    { when:() => questDone('fever'),             text:'ALL SIX WALKED OUT. ONE OF THEM NAMED A BOAT AFTER YOU. THERE IS NO WATER TO PUT IT IN, BUT IT IS THE THOUGHT.' }],
  sul:[
    { when:() => (Game.kills.forgeHulk || 0) > 0, text:'YOU PUT DOWN THE FORGE HULK. I SAW WHAT WAS LEFT OF ITS PLATE. NEXT TIME BRING ME THE PLATE.' },
    { when:() => questDone('tar'),               text:'THE TAR PROOFING HELD. NOT ONE RUSTED RIVET ALL SEASON. WHAT DO YOU WANT STOPPED?' }],
  dask:[
    { when:() => !!Game.flags.lampEnd,           text:'FIRST ONE I EVER SOLD TO WHO WALKED BACK. I HAVE HAD TO CHANGE MY WHOLE SALES TALK.' },
    { when:() => questDone('maws'),              text:'THE ASHMAW KILLER. THE WALL SLEEPS BETTER. I STILL BUY TALONS, IF YOU ARE MAKING A HABIT OF IT.' }],
  mott:[
    { when:() => !!Game.flags.lampEnd,           text:'EVERY CELL IS FULL. PILGRIMS, WALKING EAST, BECAUSE SOMEBODY CAME BACK. I HAVE HAD TO BUY BLANKETS.' },
    { when:() => !!Game.flags.cairn,             text:'YOU FOUND THE CAIRN, THEN. DID YOU LEAVE A STONE? GOOD. IT MATTERS MORE THAN YOU WOULD THINK.' }],
  corra:[
    { when:() => Game.flags.lampEnd === 'lit',   text:'I FELT IT FROM HERE AND I WEPT INTO THE WELL. FORTY YEARS I WAITED BY THIS WATER FOR SOMEONE TO FINISH MY WALK. SIT.' },
    { when:() => Game.flags.lampEnd === 'taken', text:'IT IS DARK, AND YOU ARE NOT. I WILL MEND YOU AS I MEND ANYONE. DO NOT ASK ME FOR MORE THAN THAT TODAY.' },
    { when:() => shards() >= SHARDS_NEEDED,      text:'ALL THREE. I CAN HEAR THEM RINGING AGAINST EACH OTHER. GO SOUTH-EAST. DO NOT STOP TO TALK TO OLD WOMEN.' }]
};

/* ---------- 2. wary people ----------
   Until you win them over they give you one cold line and nothing else.
     speech: how hard they are to talk round. The chance is 50 + Speech + 3 per Charisma over 5 - this,
             rolled on the dice. Fail and they will not hear another word until tomorrow.
     alts:   things a certain kind of hero can do instead. These always work.
     bribe:  coin that buys the same result.
     pass(): anything that makes them trust you without asking, such as a quest that sends you to them. */
const WARY_XP = 40;
const WARY = {
  fen:{ speech:45, bribe:40,
    text:'SHOP IS SHUT. TO YOU, ANYWAY. I DO NOT SELL PICKS TO FACES I DO NOT KNOW. FACES I DO NOT KNOW END UP IN THE REEVE\'S CELLS, AND THEN THE REEVE COMES ASKING WHO SOLD THEM THE PICKS.',
    shut:'I SAID NO. ASK ME AGAIN TOMORROW AND I MIGHT SAY IT NICER.',
    ask:'I AM NO THIEF. ASK ANYONE AT THE GATE.', lost:'THAT IS EXACTLY WHAT A THIEF WOULD SAY.',
    won:'...FINE. YOU TALK LIKE SOMEONE WITH NOTHING TO HIDE, OR SOMEONE VERY GOOD AT HIDING IT. EITHER WAY, YOU ARE A CUSTOMER.',
    bought:'COIN IS A KIND OF INTRODUCTION. PLEASED TO MEET YOU.',
    alts:[{ need:{ stat:'AGI', value:7 }, label:'(TAKE THE COIN FROM BEHIND HER EAR)', reply:'HA! DO THAT AGAIN, SLOWER. NO, DO NOT. YOU ARE ONE OF US. COME ROUND THE COUNTER.' },
          { need:{ skill:'locks', value:55 }, label:'YOUR OWN DOOR LOCK HAS A BENT THIRD PIN.', reply:'...IT DOES. I HAVE BEEN MEANING TO. ALL RIGHT, YOU KNOW THE TRADE. WHAT DO YOU NEED?' }] },
  sul:{ speech:50, bribe:60,
    text:'I DO NOT FIT ARMOUR ON PEOPLE WHO ARE GOING TO DIE IN IT BEFORE THE WEEK IS OUT. IT IS A WASTE OF GOOD IRON. COME BACK WHEN YOU LOOK LIKE YOU WILL LAST.',
    shut:'STILL ALIVE? ASK ME TOMORROW.',
    ask:'I HAVE LASTED THIS LONG WITHOUT YOUR IRON.', lost:'SO HAS A ROCK. I DO NOT SELL TO ROCKS.',
    won:'HM. FAIR. YOU GOT HERE ON YOUR OWN FEET, WHICH IS MORE THAN MOST. LET US SEE WHAT FITS.',
    bought:'PAID IN ADVANCE FOR THE WASTED IRON. I RESPECT THAT. WHAT DO YOU WANT STOPPED?',
    alts:[{ need:{ stat:'STR', value:7 }, label:'(PUT YOUR ELBOW ON THE ANVIL)', reply:'...NOBODY HAS PUT MY ARM DOWN SINCE THE WATER LEFT. ALL RIGHT. YOU WILL LAST. WHAT DO YOU WANT STOPPED?' },
          { need:{ stat:'END', value:7 }, label:'HIT ME. GO ON. SEE IF I LAST.', reply:'(HE DOES. YOU DO.) WELL. THAT ANSWERS THAT. SIT DOWN BEFORE YOU FALL DOWN, AND LET US SEE WHAT FITS.' }],
    pass:() => !!Game.quests.tar || Game.hero.level >= 10 },
  dask:{ speech:60, bribe:100,
    text:'WAYREST STORES ARE FOR WAYREST, AND FOR PILGRIMS WHO HAVE EARNED THE ROAD. YOU I HAVE NEVER SEEN. THE WELL IS FREE. THE REST IS NOT FOR SALE.',
    shut:'THE ANSWER HAS NOT CHANGED SINCE THIS MORNING.',
    ask:'I WALKED THE WHOLE PILGRIM ROAD FOR THIS.', lost:'SO DID THE LAST THREE WHO TRIED TO ROB ME.',
    won:'AND YOU ARE STILL POLITE AT THE END OF IT. THAT IS RARER THAN STAR-IRON. ALL RIGHT. COME AND LOOK.',
    bought:'THAT WILL COVER WHAT THE LAST THREE STOLE. WELCOME TO WAYREST.',
    alts:[{ need:{ skill:'barter', value:60 }, label:'YOUR CELLS ARE GOING STALE. I CAN MOVE THEM.', reply:'...YOU CAN SMELL THAT FROM THERE? FINE. A TRADER. WE WILL DO BUSINESS, AND YOU WILL NOT MENTION THE CELLS TO ANYONE.' }],
    pass:() => (Game.kills.ashmaw || 0) + (Game.kills.broodMother || 0) > 0 || stackCount(Game.hero, 'talon') > 0 },
  croy:{ speech:50, bribe:50,
    text:'(HE DOES NOT LOOK UP FROM THE GRAVE HE IS DIGGING.) THE LIVING GO TO THE KETTLE. I HAVE NOTHING FOR THE LIVING.',
    shut:'(THE SHOVEL DOES NOT STOP.)',
    ask:'I HAVE FILLED GRAVES TOO. I KNOW THE WORK.', lost:'YOU KNOW THE KILLING. THAT IS NOT THE WORK.',
    won:'(THE SHOVEL STOPS.) THEN YOU KNOW IT IS THE ONLY HONEST TRADE LEFT. WHAT DO YOU WANT, GRAVE-FILLER?',
    bought:'FOR THE STONES. THE COUNCIL DOES NOT PAY FOR STONES. ASK YOUR QUESTIONS.',
    alts:[{ need:{ stat:'PER', value:7 }, label:'THAT GRAVE IS TOO SHORT. A CHILD?', reply:'(THE SHOVEL STOPS.) THE FEVER. NOBODY ELSE HAS ASKED. SIT ON THE WALL. I WILL TALK TO YOU.' },
          { need:{ skill:'whisper', value:45 }, label:'THEY ARE QUIET HERE. YOU KEEP THEM WELL.', reply:'YOU CAN HEAR THAT? THEN YOU ARE WELCOME HERE, WHICH IS NOT A THING I SAY.' }] },
  rusk:{ speech:55, bribe:80,
    text:'KEEP WALKING. I DO NOT KNOW YOU, I DO NOT KNOW ANY REAVERS, AND I WAS NEVER AT ANY HOLD.',
    shut:'I SAID KEEP WALKING.',
    ask:'THE REEVE NEED NOT KNOW WHAT YOU WERE.', lost:'THEN I WILL SEE THAT NOBODY TELLS HER. WALK.',
    won:'...YOU HAVE A SOFT WAY OF SAYING A HARD THING. ALL RIGHT. I RAN WITH THEM. TWO YEARS. ASK.',
    bought:'THAT BUYS A LOT OF NOT KNOWING YOU. ASK WHAT YOU CAME TO ASK.',
    alts:[{ need:{ stat:'CHA', value:7 }, label:'YOU LOOK LIKE SOMEONE WHO NEEDS A DRINK BOUGHT.', reply:'...NOBODY HAS OFFERED IN A YEAR. SIT. I RAN WITH THE REAVERS, TWO YEARS. THERE. I HAVE SAID IT OUT LOUD.' },
          { need:{ skill:'sneak', value:50 }, label:'YOU CHECK THE ROOFTOPS LIKE A HOLD SENTRY.', reply:'...AND YOU WALK LIKE SOMEONE WHO HAS GOT PAST ONE. FINE. WE BOTH KNOW WHAT WE ARE. ASK.' }],
    pass:() => questDone('chief') },
  iri:{ speech:55,
    text:'(SHE IS LISTENING TO A SHARD OF GLASS HELD TO HER EAR, AND RAISES ONE FINGER FOR SILENCE. THE FINGER STAYS UP.)',
    shut:'(THE FINGER IS STILL UP.)',
    ask:'(WAIT. THEN, QUIETLY:) WHAT DOES IT SAY?', lost:'(SHE TURNS HER BACK.) IT SAYS YOU ARE LOUD.',
    won:'(SHE LOWERS THE SHARD.) IT SAYS YOU KNOW HOW TO WAIT. NOBODY WAITS. I AM IRI. I LISTEN TO THE GLASS SO SALTMOUTH DOES NOT HAVE TO.',
    alts:[{ need:{ stat:'LCK', value:7 }, label:'(PICK UP A SHARD AND LISTEN TOO)', reply:'(YOURS RINGS. HERS HAS NEVER RUNG.) ...WELL. IT LIKES YOU. THAT IS NOT ALWAYS GOOD NEWS. I AM IRI.' },
          { need:{ skill:'whisper', value:50 }, label:'(HUM THE NOTE BACK TO IT)', reply:'(THE SHARD GOES SILENT. SHE STARES.) YOU ARE HALF A SINGER ALREADY. SIT DOWN, CAREFULLY. I AM IRI.' }],
    pass:() => !!Game.flags.lampEnd }
};
const isWary = id => !!WARY[id] && !Game.flags['trust_' + id] && !(WARY[id].pass && WARY[id].pass());
const shutToday = id => Game.flags['shut_' + id] === today();
const persuadeChance = (ch, level) => clamp(50 + ch.skills.speech + (ch.stats.CHA - 5) * 3 - level, 5, 95);
function winTrust(id, reply){
  Game.flags['trust_' + id] = true; playSound('quest');
  const up = grantXp(Game.hero, WARY_XP);
  return reply + ' (+' + WARY_XP + ' XP' + (up ? ', LEVEL ' + Game.hero.level + '!' : '') + ')';
}
/* What you can say to someone who does not want to talk. */
function waryOptions(id){
  const wy = WARY[id], chance = persuadeChance(Game.hero, wy.speech), options = [];
  options.push({ label:'[SPEECH: ' + chance + '%] ' + wy.ask, off:() => shutToday(id) ? 'ASK TOMORROW' : null,
    run(){ const rolled = d100(), odds = ' (ROLLED ' + rolled + ', NEEDED ' + chance + ')';
      if (rolled <= chance) return winTrust(id, wy.won) + odds;
      Game.flags['shut_' + id] = today(); return wy.lost + odds; } });
  for (const a of wy.alts || []) options.push({ label:'[' + needText(a.need) + '] ' + a.label, off:ch => meetsNeed(ch, a.need) ? null : 'TOO LOW', run:() => winTrust(id, a.reply) });
  if (wy.bribe) options.push({ label:'WOULD COIN CHANGE YOUR MIND?', cost:() => wy.bribe, run(w){ payCoin(w.hero, -wy.bribe); return winTrust(id, wy.bought); } });
  options.push({ label:'GOODBYE.', leave:true });
  return options;
}
/* What the person in front of you says right now: a reply, a cold shoulder, the news, or their usual line. */
function talkText(w){
  const id = Talk.npc.id, person = Talk.npc.person;
  if (Talk.reply) return Talk.reply;
  if (Talk.line === 'start'){
    if (isWary(id)) return shutToday(id) ? WARY[id].shut : WARY[id].text;
    const news = (NEWS[id] || []).find(n => n.when());
    if (news) return news.text;
  }
  const said = person.lines[Talk.line].text;
  return typeof said === 'function' ? said(w) : said;
}
/* A game saved before anyone was wary: you have already dealt with these people, so they stay friendly. */
function trustOldSave(){
  if (Game.flags.talk2) return;
  Game.flags.talk2 = true;
  for (const id of ['fen', 'sul', 'dask']) Game.flags['trust_' + id] = true;
}

/* ---------- 3. troubles ----------
   addTalk(id, options, lines): put more options on someone's first line (just above GOODBYE) and more lines in their mouth.
   trouble(...): one problem, several ways through it, each open to a different hero. Taking one closes the rest for good. */
function addTalk(id, options, lines){
  const start = PEOPLE[id].lines.start;
  start.options.splice(start.options.length - 1, 0, ...options);
  Object.assign(PEOPLE[id].lines, lines || {});
}
/* ways: [{ need, label, reply, reward, done }] (done is an optional extra, such as marking a place on the map). A way with roll:true is a throw of the dice instead of a sure thing:
   the chance is 50 + your skill - need.value, and if it fails the trouble stays open for another way. */
function trouble(id, flag, ask, text, ways){
  const open = () => !Game.flags[flag];
  const options = ways.map(way => way.roll
    ? { label:'[' + SKILL_BY_ID[way.need.skill].name + ' ROLL, ' + way.need.value + '] ' + way.label, show:() => open() && !Game.flags[flag + '_tried'],
        run(w){ const chance = clamp(50 + w.hero.skills[way.need.skill] - way.need.value, 5, 95), rolled = d100(), odds = ' (ROLLED ' + rolled + ', NEEDED ' + chance + ')';
          if (rolled > chance){ Game.flags[flag + '_tried'] = true; return way.fail + odds; }
          Game.flags[flag] = way.label; playSound('quest'); if (way.done) way.done(); return way.reply + ' ' + giveReward(w.hero, way.reward) + odds; }, then:'start' }
    : { label:'[' + needText(way.need) + '] ' + way.label, show:open, off:ch => meetsNeed(ch, way.need) ? null : 'TOO LOW', then:'start',
        run(w){ Game.flags[flag] = way.label; playSound('quest'); if (way.done) way.done(); return way.reply + ' ' + giveReward(w.hero, way.reward); } });
  options.push({ label:'NOT TODAY.', to:'start' });
  addTalk(id, [{ label:ask, to:flag, show:open }], { [flag]:{ text, options } });
}

trouble('osk', 't_wall', 'THE NORTH WALL LOOKS BAD.', 'IT IS BAD. A CRACK YOU COULD PUT AN ARM IN, AND THE COUNCIL WILL NOT PAY A MASON UNTIL A HOUND COMES THROUGH IT. IF YOU HAVE AN IDEA, I AM LISTENING.', [
  { need:{ skill:'tinker', value:50 }, label:'IRON STAPLES AND A HOT RIVET. ONE NIGHT.', reply:'I WATCHED YOU DO IT AND I STILL COULD NOT TELL YOU HOW. IT IS TIGHTER THAN THE REST OF THE WALL. FROM THE WATCH FUND.', reward:{ coin:90, items:() => [makeStack('scrap', 3)], xp:80 } },
  { need:{ stat:'STR', value:7 }, label:'SHOW ME THE STONES. I WILL CARRY THEM MYSELF.', reply:'FOUR MEN COULD NOT SHIFT THAT LINTEL. YOU WALKED IT UP THE LADDER. THE WATCH WILL BE TELLING THAT ONE FOR YEARS.', reward:{ coin:50, skill:'melee', up:3, xp:80 } },
  { need:{ skill:'speech', value:55 }, roll:true, label:'LET ME SPEAK TO THE COUNCIL.', fail:'THEY LISTENED POLITELY AND VOTED TO DISCUSS IT AGAIN IN SPRING. WELL. YOU TRIED.', reply:'YOU TOLD THEM WHOSE CHILDREN SLEEP NEAREST THE CRACK. THE MASONS START TOMORROW, AND THE COUNCIL THINKS IT WAS THEIR IDEA.', reward:{ coin:60, skill:'speech', up:3, xp:100 } }]);
trouble('ashlock', 't_sleeper', 'WHO IS THE WOMAN ON THE COT?', 'SHE WALKED IN FROM THE NORTH ROAD FOUR DAYS AGO, LAY DOWN AND HAS NOT WOKEN. NO WOUND. NO BLIGHT I CAN DRAW. I HAVE TRIED EVERYTHING I KNOW.', [
  { need:{ skill:'medicine', value:50 }, label:'HER NAILS ARE BLUE. THIS IS TAR-SMOKE POISONING.', reply:'TAR SMOKE. OF COURSE. THE WORKS. AIR AND SALT WATER, THEN. SHE WILL WAKE BY MORNING. I AM GETTING OLD.', reward:{ items:() => [makeStack('salve', 3)], skill:'medicine', up:3, xp:90 } },
  { need:{ skill:'whisper', value:45 }, label:'NOT ASLEEP. LISTENING. LET ME CALL HER.', reply:'(YOU SAY HER NAME, WHICH NOBODY TOLD YOU. SHE OPENS HER EYES AND WEEPS.) WHAT DID YOU... NO. I DO NOT WANT TO KNOW. THANK YOU.', reward:{ items:() => [makeStack('tea', 3)], skill:'whisper', up:3, xp:90 } },
  { need:{ stat:'INT', value:8 }, label:'WHO ELSE DRANK FROM THE NORTH ROAD WELL?', reply:'THE CARTERS. TWO OF THEM ARE SLOW AND STUPID THIS WEEK. IT IS THE WELL. I WILL HAVE OSK CLOSE IT TONIGHT. YOU HAVE SAVED MORE THAN ONE.', reward:{ coin:70, items:() => [makeStack('tonic', 2)], xp:110 } }]);
trouble('halda', 't_prisoner', 'YOU HAVE SOMEONE IN THE CELLS.', 'A REAVER SCOUT, TAKEN ON THE EAST ROAD. HE KNOWS HOW MANY HOLD THE HOLD AND WHERE THE CHIEF SLEEPS, AND HE HAS SAID NOTHING FOR THREE DAYS. I AM RUNNING OUT OF POLITE.', [
  { need:{ skill:'speech', value:55 }, roll:true, label:'GIVE ME AN HOUR WITH HIM. JUST TALKING.', fail:'HE SPAT, AND THEN HE LAUGHED. HE HAS HEARD BETTER TALKERS THAN YOU. SOMEONE ELSE WILL HAVE TO TRY.', reply:'HE DREW YOU A MAP. A MAP! IN EXCHANGE FOR A BLANKET AND YOUR WORD. KEEP YOUR WORD. I HAVE MARKED THE HOLD FOR YOU.', reward:{ coin:60, skill:'speech', up:3, xp:120 }, done:() => markPlaces('hold') },
  { need:{ stat:'STR', value:7 }, label:'GIVE ME AN HOUR WITH HIM. NOT TALKING.', reply:'...HE TALKED. I WILL NOT ASK HOW AND YOU WILL NOT TELL ME. THE HOLD IS MARKED. TAKE THE COIN AND GO AND WASH YOUR HANDS.', reward:{ coin:90, xp:60 }, done:() => markPlaces('hold') },
  { need:{ stat:'PER', value:7 }, label:'HIS BOOTS. THAT RED CLAY IS ONLY IN ONE GULLY.', reply:'THE NORTH GULLY. A BACK WAY IN. HE DID NOT HAVE TO SAY A WORD. I HAVE MARKED THE HOLD, AND I AM PUTTING YOU ON THE PAYROLL AS A TRACKER.', reward:{ coin:70, skill:'survival', up:3, xp:100 }, done:() => markPlaces('hold') }]);
trouble('vessa', 't_relic', 'WHAT IS THAT ON YOUR BENCH?', 'AN OLD-WORLD ARC CASTER, WHOLE, AND DEAD AS A STONE. EVERY PART TESTS GOOD. PUT TOGETHER, NOTHING. IT HAS SAT THERE MOCKING ME SINCE SPRING.', [
  { need:{ skill:'machine', value:50 }, label:'NOT BROKEN. LOCKED. IT WANTS A WORD.', reply:'(YOU SAY THREE SYLLABLES IN A DEAD LANGUAGE. IT LIGHTS.) A PASSWORD. ON A GUN. I HATE THEM. TAKE THESE, YOU HAVE EARNED THEM TWICE.', reward:{ items:() => [makeStack('cells', 4)], skill:'machine', up:3, xp:100 } },
  { need:{ skill:'tinker', value:55 }, label:'YOUR COIL IS WOUND BACKWARDS. LEFT-HANDED.', reply:'BACKWARDS. SINCE SPRING. DO NOT TELL NIM. HERE, AND I WILL SHOW YOU THE TRICK OF BALANCING A GRIP WHILE I AM AT IT.', reward:{ coin:80, skill:'tinker', up:3, xp:100 } },
  { need:{ stat:'LCK', value:7 }, label:'(PICK IT UP AND PULL THE TRIGGER)', reply:'(IT FIRES. IT HAS NEVER FIRED. IT PUTS A HOLE THROUGH THE SHUTTER.) ...IT LIKES YOU. I DO NOT UNDERSTAND AND I NEVER WILL. TAKE SOME CELLS AND GET OUT OF MY SHOP.', reward:{ items:() => [makeStack('cells', 3)], skill:'relic', up:3, xp:80 } }]);
trouble('brine', 't_dice', 'THOSE DICE ON YOUR TABLE.', 'SALT DICE. ONE THROW, MY STAKE AGAINST YOURS, AND I HAVE NOT LOST SINCE THE WATER WENT. CARE TO FIND OUT WHY?', [
  { need:{ stat:'LCK', value:8 }, label:'I DO NOT NEED TO KNOW WHY. THROW.', reply:'(THREE SIXES. HERS COME UP ONES. SHE LOOKS AT THE DICE FOR A LONG TIME.) ...TAKE IT. TAKE IT AND DO NOT COME BACK TO THIS TABLE.', reward:{ coin:200, xp:80 } },
  { need:{ stat:'PER', value:7 }, label:'BECAUSE YOURS ARE HEAVIER ON ONE FACE.', reply:'SHARP EYES. KEEP THEM SHUT ABOUT IT AND I WILL MAKE IT WORTH YOUR WHILE. THERE. WE NEVER SPOKE.', reward:{ coin:120, skill:'barter', up:3, xp:80 } },
  { need:{ skill:'sneak', value:50 }, label:'(SWAP HER DICE WHILE SHE POURS THE TEA)', reply:'(SHE THROWS. SHE LOSES. SHE HAS NEVER LOST.) ...THE SALT IS AGAINST ME TODAY. TAKE YOUR WINNINGS. (YOU KEEP HER LOADED PAIR, TOO.)', reward:{ coin:150, skill:'sneak', up:3, xp:80 } }]);
trouble('vale', 't_signal', 'YOUR SENTRIES LOOK JUMPY.', 'SOMEONE IN THIS TOWN IS SIGNALLING THE REAVERS WHEN OUR WAGONS LEAVE. A LAMP, FROM A ROOFTOP, THREE NIGHTS RUNNING. BY THE TIME MY MEN CLIMB UP, NOBODY.', [
  { need:{ skill:'sneak', value:55 }, label:'YOUR MEN CLIMB LOUDLY. I DO NOT.', reply:'YOU SAT ON THAT ROOF FIVE HOURS WITHOUT MOVING AND TOOK HIM WITH THE LAMP IN HIS HAND. THE DRY-DOCK CARTER. I WOULD NEVER HAVE GUESSED. THE WATCH PAYS.', reward:{ coin:110, skill:'sneak', up:3, xp:110 } },
  { need:{ skill:'guns', value:70 }, label:'I DO NOT NEED TO CLIMB. I NEED ONE CLEAR NIGHT.', reply:'FOUR HUNDRED PACES, IN THE DARK, AND YOU SHOT THE LAMP OUT OF HIS HAND. HE RAN STRAIGHT INTO MY SERGEANT. THE WATCH PAYS, AND THE WATCH IS A LITTLE AFRAID OF YOU.', reward:{ coin:110, items:() => [makeStack('rounds', 20)], xp:110 } },
  { need:{ stat:'INT', value:7 }, label:'WHO BOUGHT LAMP OIL AND OWNS NO LAMP?', reply:'...THE DRY-DOCK CARTER. BRINE KEEPS A LEDGER OF EVERYTHING. I HAVE BEEN CHASING ROOFTOPS AND THE ANSWER WAS IN A SHOP. THE WATCH PAYS.', reward:{ coin:130, xp:110 } }]);
trouble('thistle', 't_fire', 'YOUR FIRE IS BURNING LOW.', 'IT HAS BURNED IN THAT RING SINCE BEFORE I CAME, AND THIS WINTER IT IS DYING. WOOD DOES NOT HELP. IT IS NOT THAT KIND OF FIRE.', [
  { need:{ skill:'kindling', value:50 }, label:'IT IS HUNGRY FOR THE OTHER KIND. LET ME FEED IT.', reply:'(YOU GIVE IT A BREATH OF YOUR OWN FLAME. IT STANDS UP TALLER THAN SHE IS.) THERE YOU ARE, OLD FRIEND. CHILD, SIT. I WILL TEACH YOU WHAT IT TAUGHT ME.', reward:{ skill:'kindling', up:5, items:() => [makeStack('tea', 3)], xp:100 } },
  { need:{ skill:'survival', value:55 }, label:'THE RING HAS SUNK. IT IS DROWNING IN ASH.', reply:'(YOU DIG OUT A CENTURY OF ASH AND RELAY THE STONES. THE FIRE BREATHES.) SIXTY YEARS I SAT BY IT AND NEVER ONCE CLEANED THE GRATE. TAKE THESE.', reward:{ items:() => [makeStack('salve', 3), makeStack('ashbloom', 4)], skill:'survival', up:3, xp:100 } },
  { need:{ stat:'CHA', value:7 }, label:'IT IS LONELY. WHEN DID YOU LAST SING TO IT?', reply:'(SHE IS QUIET A WHILE. THEN SHE SINGS, CRACKED AND LOW, AND THE FIRE LEANS TOWARD HER.) ...NOT SINCE MY SISTER DIED. YOU SEE TOO MUCH. STAY FOR SUPPER.', reward:{ skill:'whisper', up:3, cure:3, xp:100 } }]);
trouble('mott', 't_pilgrim', 'WHO IS THE ONE BY THE GATE?', 'A PILGRIM, CAME BACK FROM THE BARRENS LAST NIGHT WITH HIS LEG OPEN AND HIS WITS GONE. HE WILL NOT COME INSIDE AND HE WILL NOT LIE DOWN. IF HE IS THERE AT DARK, THE STALKERS WILL HAVE HIM.', [
  { need:{ skill:'mending', value:55 }, label:'HOLD HIM. I CAN CLOSE THAT WHERE HE STANDS.', reply:'(THE LEG KNITS UNDER YOUR HANDS. HE LOOKS AT IT, THEN AT YOU, AND WALKS INSIDE WITHOUT A WORD.) I HAVE KEPT THIS HOUSE THIRTY YEARS AND NEVER SEEN THAT. STAY FREE TONIGHT.', reward:{ coin:60, skill:'mending', up:3, xp:120 } },
  { need:{ stat:'END', value:8 }, label:'THEN I WILL STAND OUT THERE WITH HIM ALL NIGHT.', reply:'(ALL NIGHT, IN THE ASH WIND, BETWEEN HIM AND THE DARK. AT DAWN HE TAKES YOUR ARM AND COMES IN.) YOU ARE MADE OF THE SAME STUFF AS THE WALL. HERE. HE LEFT YOU THIS.', reward:{ items:() => [makeStack('tonic', 3), makeStack('cells', 2)], xp:120 } },
  { need:{ skill:'speech', value:60 }, roll:true, label:'LET ME TALK TO HIM.', fail:'HE DOES NOT SEEM TO HEAR YOU. PERHAPS SOMEONE ELSE CAN REACH HIM.', reply:'(YOU ASK HIM WHAT HE SAW. HE TELLS YOU. IT TAKES AN HOUR, AND AT THE END HE IS INSIDE BY THE FIRE.) YOU LISTENED. THAT IS ALL HE WANTED. FROM THE PILGRIM BOX.', reward:{ coin:90, skill:'speech', up:3, xp:120 } }]);

/* ---------- 4. three new people ---------- */
Object.assign(PEOPLE, {
  /* Lastlight: the gravedigger. Sells what the dead no longer need, and knows the old burial places. */
  croy:{ name:'CROY', role:'GRAVEDIGGER', look:{ armour:'clothes', head:'hood', weapon:'none', skin:2, hair:3 },
    stock:() => [makeHead('wardedHood'), makeArmour('coat'), makeStack('tonic', 2), makeStack('glass', 2), makeStack('rags', 5), makeWeapon('sabre')],
    lines:{
      start:{ text:'ASK, THEN. I HAVE A GRAVE TO FINISH BEFORE DARK.',
        options:[{ label:'WHAT DO YOU SELL?', shop:true }, { label:'WHO IS BURIED OUT IN THE REACH?', to:'graves' },
          checkOption('said_croy', { stat:'END', value:7 }, 'GIVE ME THE SPARE SHOVEL.',
            'YOU DIG LIKE YOU MEAN IT. DONE BEFORE DARK FOR ONCE. THIS CAME OUT OF THE GROUND LAST SPRING. NOBODY CLAIMED IT.', { items:() => [makeStack('coin', 60), makeStack('glass', 1)], xp:60 }),
          lampOption('THE OLD PILGRIMS ASKED TO BE BURIED FACING EAST. EVERY ONE. I STILL DO IT. I DO NOT KNOW WHAT THEY THOUGHT THEY WOULD SEE.'),
          { label:'GOODBYE.', leave:true }] },
      graves:{ text:'A KING, IN THE WEST, WHO DOES NOT STAY DOWN. A WHOLE CHOIR IN THE FAR SOUTH-WEST WHO NEVER LAY DOWN AT ALL. AND THE ASHEN CRYPT NORTH OF CINDERFORD, WHERE THE FIRST COUNCIL PUT THEIR DEAD WITH THEIR SILVER. I HAVE MARKED THAT ONE. THE SILVER IS NO USE TO THEM.',
        enter(){ markPlaces('crypt', 'kingbarrow'); } }
    } },
  /* Cinderford: a reaver who ran. Knows the Hold from the inside. */
  rusk:{ name:'RUSK', role:'DRIFTER', look:{ armour:'leathers', head:'hat', weapon:'knife', skin:1, hair:0 },
    teaches:['sneak', 'throwing'],
    lines:{
      start:{ text:'KEEP YOUR VOICE DOWN. WHAT DO YOU WANT TO KNOW?',
        options:[{ label:'TELL ME ABOUT THE HOLD.', to:'hold' }, { label:'WHY DID YOU RUN?', to:'ran' },
          { label:'IS THERE A WAY IN THAT IS NOT THE GATE?', to:'back', show:() => !Game.flags.ruskCache },
          { label:'GOODBYE.', leave:true }] },
      hold:{ text:'EAST END OF THE ROAD. A DOZEN BLADES, THREE OR FOUR GUNS, AND THE CHIEF, WHO SHOOTS BETTER THAN ALL OF THEM. THE BRUTES CHARGE. LET THEM COME TO YOU ROUND A CORNER. I HAVE MARKED IT.',
        enter(){ markPlaces('hold'); } },
      ran:{ text:'THEY BURNED A WAGON WITH THE DRIVER STILL TIED TO THE SEAT. I HAD TIED THE KNOTS. I WALKED OUT THAT NIGHT AND I HAVE NOT SLEPT A WHOLE ONE SINCE.' },
      back:{ text:'NO. BUT I BURIED MY SHARE BEFORE I RAN, UNDER THE THIRD POST OF THE OLD REAVER CAMP, NORTH OF THE ROAD. I AM NEVER GOING BACK FOR IT. IT IS BLOOD COIN. TAKE IT AND DO SOMETHING CLEAN WITH IT.',
        enter(w){ if (Game.flags.ruskCache) return; Game.flags.ruskCache = true; markPlaces('reavers');
          const got = [makeStack('coin', coinGain(160)), makeStack('rounds', 20), makeWeapon('throwKnife', 0, 4)];
          for (const item of got) takeItem(w.hero, item);
          say(w, 'RUSK PRESSES A GREASY MAP AND A KEY ON YOU, THEN CHANGES HIS MIND AND FETCHES THE BUNDLE HIMSELF FROM UNDER HIS BED: ' + got.map(itemName).join(', ') + '.', 'b3'); } }
    } },
  /* Saltmouth: the glass-listener. Whispering, luck and what the choir is. */
  iri:{ name:'IRI', role:'GLASS-LISTENER', look:{ armour:'coat', head:'none', weapon:'none', skin:0, hair:4 },
    teaches:['whisper'],
    lines:{
      start:{ text:'SPEAK SOFTLY. THE GLASS REMEMBERS EVERYTHING SAID NEAR IT.',
        options:[{ label:'WHAT DO YOU HEAR IN IT?', to:'hear' }, { label:'TELL ME ABOUT THE GLASS CHOIR.', to:'choir' },
          checkOption('said_iri', { skill:'whisper', value:60 }, 'TEACH ME TO HEAR WHAT YOU HEAR.',
            '(SHE PRESSES A SHARD TO YOUR BROW. FOR ONE BREATH YOU HEAR THE WHOLE DRY SEA, EVERY VOICE THAT EVER CROSSED IT.) ENOUGH. MORE WOULD KEEP YOU.', { skill:'whisper', up:5, xp:100 }),
          lampOption('THE GLASS SINGS ONE NOTE, AND THE NOTE COMES FROM THE SOUTH-EAST. THE CHOIR HAS A PIECE OF WHATEVER SINGS IT. THEY HAVE HELD THAT PIECE SO LONG THEY HAVE FORGOTTEN HOW TO PUT IT DOWN.', () => markPlaces('choir')),
          { label:'GOODBYE.', leave:true }] },
      hear:{ text:'THE SEA THAT WAS HERE. SHIPS. A WOMAN CALLING SOMEONE IN TO SUPPER, OVER AND OVER, A HUNDRED YEARS AGO. AND UNDER ALL OF IT ONE NOTE THAT NEVER STOPS.' },
      choir:{ text:'PILGRIMS, ONCE. THEY CARRIED A SHARD OF SOMETHING HOLY INTO THEIR CHURCH AND SANG TO IT, AND THE GLASS GREW OVER THEM WHILE THEY SANG. THEIR CANTOR WILL NOT LET THE NOTE END. FRIGHTEN THEM OR BURN THEM. BLADES ONLY CHIP.',
        enter(){ markPlaces('choir'); } }
    } }
});

/* ---------- 5. word of places ----------
   Most places are not on your map until you walk near them (onMap in worldmap.js). Innkeepers and drifters
   hear things, though: for a little coin they will mark the nearest place you have not found yet.
   Truly hidden places are never sold this way: those are for quests, and for people with sharp eyes. */
const RUMOUR_COST = 15;           // (guess)
function rumourPlace(){
  const away = l => Math.hypot(l.x - Game.pos.x, l.y - Game.pos.y);
  return LOCATIONS.filter(l => !onMap(l) && !l.hidden).sort((a, b) => away(a) - away(b))[0] || null;
}
/* NORTH-EAST and the like, from where you stand. The map's y grows southwards. */
function compass(l){
  const dx = l.x - Game.pos.x, dy = l.y - Game.pos.y, far = Math.max(Math.abs(dx), Math.abs(dy));
  const ns = Math.abs(dy) * 2 >= far ? (dy < 0 ? 'NORTH' : 'SOUTH') : '', ew = Math.abs(dx) * 2 >= far ? (dx < 0 ? 'WEST' : 'EAST') : '';
  return ns && ew ? ns + '-' + ew : ns || ew;
}
function tellRumour(w, opening){
  const l = rumourPlace(), far = Math.hypot(l.x - Game.pos.x, l.y - Game.pos.y);
  payCoin(w.hero, -RUMOUR_COST);
  Game.known[l.id] = true;
  return opening + ' ' + l.name + '. ' + compass(l) + ' OF HERE, ' + (far < 8 ? 'NOT FAR' : far < 20 ? 'A FAIR WALK' : 'A LONG WAY OUT') + '. I HAVE MARKED IT ON YOUR MAP.';
}
const rumourOption = opening => ({ label:'ANY PLACE NEAR HERE WORTH THE WALK?', cost:() => RUMOUR_COST,
  off:() => rumourPlace() ? null : 'NOTHING NEW', run:w => tellRumour(w, opening) });
addTalk('jory',  [rumourOption('CARTERS TALK WHEN THEY DRINK. ONE OF THEM WOULD NOT STOP ABOUT')]);
addTalk('nim',   [rumourOption('A SMITH HEARS EVERYTHING, IT ALL COMES IN TO BE MENDED. THEY SAY THERE IS')]);
addTalk('hob',   [rumourOption('THE TIDE BRINGS TALK IN WITH THE WRECKAGE. LATELY IT IS ALL')]);
addTalk('mott',  [rumourOption('PILGRIMS PAY ME IN STORIES WHEN THE COIN RUNS OUT. THE LAST ONE SPOKE OF')]);
addTalk('rusk',  [rumourOption('I HAVE SLEPT IN MOST OF THEM. YOU WANT')]);
