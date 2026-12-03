/* shorefolk.js
   The second act: the people of the Grey Shore, their quests, and the story of THE SISTER LAMP.
   (The map is in shore.js, its enemies, gear and places in shoreplaces.js.)
     1. the way east          how you get to the shore and back
     2. quests                the main one (sister) and five side jobs
     3. the people            Lantern Quay (Marl, Netta, Finch, Hale) and the Undercroft (Oona, Quill, Pell, Amble)
     4. the Wreckers' Cove    talk, pay or fight
     5. the end of the act    the choice at the lamp, and the pages after it
   The story has two locked gates, and each has more than one key, so that no one hero needs every skill:
     across the water   the Tide Wheel (fight down through the Drowned Quarter), or a boat from the Cove Queen
                        (talk her round with Speech, pay her, or kill her)
     through the door   a keeper's lens: take one from the Lampworks, or have Pell grind one
                        (help him with Tinkering, or pay him coin and glass)
   Every number here is a (guess). */

/* ---------- 1. the way east ---------- */
function goEast(){
  const first = !Game.flags.shore;
  Game.flags.shore = true;                       // rules.js: the level cap rises by SHORE_LEVELS from now on
  leaveArea();
  crossRegion('shore', 'rim');                   // worldmap.js: swap maps and stand on the Rim Pass
  startQuest('sister');
  if (first) toast('THE GREY SHORE. YOU CAN NOW REACH LEVEL ' + levelCap() + '.');
}
addTalk('lampwright', [
  { label:'IS THIS THE ONLY LAMP? (THE SECOND ACT)', to:'east', show:() => !!Game.flags.lampEnd && !Game.flags.shore },
  { label:'SHOW ME THE PASS EAST AGAIN.', show:() => !!Game.flags.shore, run(){ goEast(); } }], {
  east:{ text:'NO. THERE WERE TWO. THE FIRST LAMP FOR THE LAND, AND ITS SISTER FOR THE SEA, ON A ROCK OFF THE GREY SHORE, EAST THROUGH THE HILLS BEHIND THIS VALLEY. I LIT THIS ONE. I NEVER LEARNED WHO LIT HER. SHE STILL BURNS, I CAN FEEL IT, BUT SHE BURNS WRONG, AND SHIPS AND PEOPLE WALK TOWARD HER AND DO NOT COME BACK. YOU HAVE DONE ENOUGH. BUT YOU ASKED. THE SHORE IS HARDER COUNTRY THAN ANY YOU HAVE CROSSED.',
    options:[{ label:'SHOW ME THE PASS.', run(){ goEast(); } }, { label:'NOT YET.', to:'start' }] }
});
/* Once you know the pass, the Last Door offers it as well as the valley. */
const doorBefore = SITE_EVENTS.door;
SITE_EVENTS.door = function(ch){
  if (!Game.flags.shore){ doorBefore(ch); return; }
  showEvent('THE LAST DOOR', 'THE DOOR STANDS OPEN. BEYOND IT THE STILL GREEN, AND BEHIND THE GREEN THE PASS THE LAMPWRIGHT SHOWED YOU.', [
    { label:'THE VALLEY', run(){ enterArea('green'); } },
    { label:'THE RIM PASS', run(){ crossRegion('shore', 'rim'); } },
    { label:'NOT YET' }]);
};

/* ---------- 2. quests ---------- */
const mothsKilled = () => Game.kills.lanternMoth || 0;
Object.assign(QUESTS, {
  sister:{ name:'THE SISTER LAMP', giver:'THE LAMPWRIGHT',
    goal(){
      if (Game.kills.falseKeeper) return 'THE FALSE KEEPER IS DEAD. GO BACK TO THE CAUSEWAY AND DECIDE WHAT BECOMES OF THE LAMP.';
      if (!Game.flags.metMarl) return 'FOLLOW THE OLD ROAD EAST TO LANTERN QUAY AND ASK THE HARBOURMASTER ABOUT THE LIGHT.';
      return 'REACH THE SISTER LAMP BY THE CAUSEWAY, NORTH OF LANTERN QUAY. A WAY ACROSS: ' + (canCross() ? 'YOU HAVE ONE.' : 'THE TIDE WHEEL UNDER THE DROWNED QUARTER, OR A BOAT FROM THE WRECKERS\' COVE.')
        + ' A WAY IN: ' + (canOpen() ? 'YOU HAVE THE LENS.' : 'A KEEPER\'S LENS. ASK PELL THE GLASSMAKER IN THE UNDERCROFT.');
    },
    ready:() => !!Game.flags.sisterEnd,
    reward:{ xp:1500 } },
  cove:{ name:'THE QUEEN OF THE COVE', giver:'HARBOURMASTER MARL',
    goal:() => QUESTS.cove.ready() ? 'THE COVE IS DEALT WITH. TELL HARBOURMASTER MARL IN LANTERN QUAY.'
      : 'THE WRECKERS\' COVE LIES SOUTH OF LANTERN QUAY, ALONG THE DUNES. MAKE PEACE WITH THE COVE QUEEN, BUY HER OFF, OR KILL HER.',
    ready:() => !!Game.flags.covePeace || !!Game.kills.coveQueen,
    reward:{ coin:250, xp:500, items:() => [makeStack('rounds', 40)] } },
  moths:{ name:'MOTHS TO A FLAME', giver:'FINCH',
    goal:() => mothsKilled() >= 8 ? 'RETURN TO FINCH AT THE UPTURNED BOAT IN LANTERN QUAY.' : 'KILL LANTERN MOTHS. THEY FLY THE GRASSLAND AT NIGHT, AND NEST IN THE LAMPWORKS AND THE TOWER: ' + mothsKilled() + ' OF 8.',
    ready:() => mothsKilled() >= 8,
    reward:{ coin:180, xp:400, items:() => [makeStack('tonic', 3)] } },
  brother:{ name:"THE GULL'S MERCY", giver:'HALE',
    goal:() => Game.flags.sawWreck ? 'YOU FOUND THE SHIP, AND THE PILOT\'S COAT STILL ON ITS NAIL. TELL HALE IN LANTERN QUAY.'
      : 'HALE\'S BROTHER PILOTED THE GULL\'S MERCY. SHE WENT AGROUND SOMEWHERE IN THE DUNES WEST OF THE COVE. FIND HER.',
    ready:() => !!Game.flags.sawWreck,
    reward:{ coin:120, xp:350 } },
  drowned:{ name:'NAMES FOR THE DROWNED', giver:'ARCHIVIST OONA', need:6,
    goal:(q) => q.count >= 6 ? 'RETURN TO ARCHIVIST OONA IN THE UNDERCROFT.' : 'LAY DROWNED SAILORS TO REST, SO OONA CAN CLOSE THEIR PAGES. THE DROWNED QUARTER IS FULL OF THEM: ' + q.count + ' OF 6.',
    ready:(q) => q.count >= 6,
    on:{ kill(q, enemy){ if (enemy.def === ENEMIES.drowned) q.count++; } },
    reward:{ coin:150, xp:450, items:() => [makeStack('cells', 5)] } },
  foreman:{ name:'THE LAST ORDER', giver:'QUARTERMASTER QUILL',
    start(){ Game.known.lampworks = true; },
    goal:() => Game.kills.foreman ? 'THE FOREMAN HAS STOPPED. TELL QUARTERMASTER QUILL IN THE UNDERCROFT.'
      : 'STOP THE FOREMAN ON THE LOWER FLOOR OF THE LAMPWORKS, IN THE SOUTH-WEST, MARKED ON YOUR MAP. IT IS A MACHINE: A CONSOLE AND MACHINE LORE MAY HELP.',
    ready:() => !!Game.kills.foreman,
    reward:{ coin:300, xp:600, items:() => [makeStack('cells', 6)] } }
});

/* ---------- 3. the people ---------- */
const ROOM_COST = 400;                       // (guess) coin for the room in the Undercroft
const afterLamp = () => !!Game.flags.sisterEnd;
Object.assign(PEOPLE, {

  /* ----- Lantern Quay ----- */
  marl:{ name:'HARBOURMASTER MARL', role:'OF LANTERN QUAY', look:{ armour:'coat', head:'hat', weapon:'none', skin:1, hair:3 },
    teaches:['melee', 'survival'],
    lines:{
      start:{ text:() => Game.flags.metMarl ? 'STILL ON YOUR FEET. GOOD. WHAT DO YOU NEED?'
          : 'YOU CAME DOWN FROM THE HILLS. NOBODY COMES DOWN FROM THE HILLS. SIT WITH YOUR BACK TO THE SEA, STRANGER, AND DO NOT LOOK AT THE LIGHT FOR LONGER THAN YOU WOULD LOOK AT THE SUN.',
        options:[
          { label:'WHAT IS WRONG WITH THE LIGHT?', to:'light', show:() => !afterLamp() },
          { label:'HOW DO I GET OUT TO THE LIGHTHOUSE?', to:'gates', show:() => !!Game.flags.metMarl && !afterLamp() },
          ...questOptions('cove', { ask:'WHO ARE THE WRECKERS?', offer:'cove', report:'ABOUT THE COVE QUEEN.',
            waiting:'SHE IS STILL DOWN THERE, AND SO ARE HER FIRES. PEACE OR A GRAVE, I DO NOT MIND WHICH, BUT ONE OF THEM.',
            thanks:'THEN THE COVE IS QUIET, ONE WAY OR THE OTHER, AND I WILL NOT ASK WHICH UNTIL I HAVE HAD A DRINK. THE QUAY PAYS ITS DEBTS.' }),
          checkOption('said_marl', { stat:'PER', value:8 }, 'THE LIGHT TURNS AGAINST THE CLOCK.',
            'IT... DOES. THIRTY YEARS I HAVE WATCHED IT AND NEVER SEEN THAT. THE OLD LAMP TURNED WITH THE SUN. SO IT IS NOT BROKEN. SOMEBODY IS TURNING IT. THAT IS WORSE, AND WORTH PAYING TO KNOW.', { coin:80, xp:150 }),
          { label:'TELL ME AGAIN HOW IT ENDED HERE.', show:afterLamp, run(){ openEnding(shoreSlides('')); } },
          { label:'GOODBYE.', leave:true }] },
      light:{ enter(){ Game.flags.metMarl = true; },
        text:'THAT IS THE SISTER LAMP. SHE KEPT THIS COAST ALIVE WHEN THE REST OF THE WORLD BURNED. TWELVE KEEPERS, AND A LIGHT YOU COULD STEER HOME BY FROM A HUNDRED MILES. THEN ONE WINTER THE KEEPERS STOPPED COMING ASHORE, AND THE LIGHT CHANGED COLOUR. NOW SHIPS STEER FOR IT AND BREAK. PEOPLE WAKE IN THE NIGHT AND WALK INTO THE SEA. WE NAIL THE SHUTTERS AND WE DO NOT LOOK.' },
      gates:{ text:'TWO THINGS STAND IN YOUR WAY. THE CAUSEWAY, NORTH OF HERE, IS UNDER WATER: THE OLD CITY HAD A TIDE WHEEL THAT COULD DRAW THE SEA BACK, AND IT LIES UNDER THE DROWNED QUARTER, SOUTH-WEST. OR TAKE A BOAT, BUT THE ONLY ONES WHO STILL DARE ROW THAT WATER ARE THE WRECKERS. THEN THE DOOR. IT OPENS TO A KEEPER\'S LENS AND NOTHING ELSE. THE GLASSMAKER IN THE UNDERCROFT, OLD PELL, KNOWS ABOUT LENSES.' },
      cove:{ text:'OUR OWN PEOPLE, ONCE. WHEN THE SHIPS STARTED BREAKING, SOME OF THE QUAY DECIDED THAT A WRECK IS A HARVEST. THEY LIVE ON THE BEACH SOUTH OF HERE UNDER A WOMAN THEY CALL THE COVE QUEEN, AND NOW THEY ROB THE ROAD AS WELL AS THE DEAD. SHE IS NOT STUPID. SHE MIGHT LISTEN. IF SHE WILL NOT, I WILL PAY FOR THAT TOO.',
        options:[acceptOption('cove', 'I WILL SEE TO HER.', 'TALK FIRST, IF YOU HAVE THE TONGUE FOR IT. SHE WAS MY SISTER\'S GIRL, BEFORE THE CROWN.'), { label:'NOT NOW.', to:'start' }] }
    } },

  netta:{ name:'NETTA', role:'CHANDLER', look:{ armour:'leathers', head:'none', weapon:'none', skin:2, hair:1 },
    teaches:['barter', 'throwing'],
    stock:() => [makeWeapon('gaffHook'), makeWeapon('harpoonGun'), makeWeapon('shellKnife', 0, 8), makeArmour('oilskin'), makeStack('rounds', 80), makeStack('cells', 6),
      makeStack('salve', 6), makeStack('tonic', 4), makeStack('bandage', 6), makeStack('lockpicks', 3), makeStack('rags', 6)],
    lines:{
      start:{ text:'EVERYTHING HERE CAME OFF A SHIP, AND MOST OF THE SHIPS CAME OFF THE ROCKS. I DO NOT ASK HOW. NEITHER SHOULD YOU.',
        options:[{ label:'SHOW ME WHAT YOU HAVE.', shop:true }, { label:'WHAT SELLS ON THIS SHORE?', to:'sells' },
          checkOption('said_netta', { skill:'barter', value:90 }, 'HALF OF THIS IS WRECKER GOODS.',
            'KEEP YOUR VOICE DOWN. YES. THE QUAY EATS BECAUSE I DO. SAY NOTHING TO MARL, AND TAKE THESE FOR YOUR TROUBLE. YOU HAVE A GOOD EYE FOR A LEDGER.', { items:() => [makeWeapon('shellKnife', 0, 6), makeStack('cells', 3)], xp:150 }),
          { label:'GOODBYE.', leave:true }] },
      sells:{ text:'OILSKINS, BECAUSE THE MOTH DUST BURNS AND THE MARSH BITES. HARPOONS, BECAUSE A SHELLBACK LAUGHS AT A REVOLVER. AND TONIC. THE DROWNED CARRY BLIGHT IN THEIR HANDS LIKE WATER.' }
    } },

  finch:{ name:'FINCH', role:'KEEPER OF THE UPTURNED BOAT', look:{ armour:'clothes', head:'none', weapon:'none', skin:0, hair:4 },
    teaches:['speech'],
    lines:{
      start:{ text:'THE UPTURNED BOAT. SHE IS A BOAT, SHE IS UPSIDE DOWN, AND THERE ARE BEDS UNDER HER. NO WINDOWS ON THE SEA SIDE. YOU WILL SLEEP BETTER FOR IT.',
        options:[
          { label:'A BED FOR THE NIGHT.', cost:() => INN_COST * 2,
            run(w){ sleepInBed(w, INN_COST * 2); return 'YOU DID NOT WALK IN YOUR SLEEP. I SAT UP TO BE SURE. ' + CAMP_HOURS + ' HOURS.'; } },
          { label:'TEND MY WOUNDS.', cost:healCost, off:ch => ch.hp >= ch.maxHp ? 'NOT HURT' : null,
            run(w){ const ch = w.hero; payCoin(ch, -healCost(ch)); ch.hp = ch.maxHp; return 'SEA WATER AND SAILMAKER\'S THREAD. IT IS WHAT WE HAVE. THERE.'; } },
          ...questOptions('moths', { ask:'WHAT ARE THOSE LIGHTS OVER THE GRASS AT NIGHT?', offer:'moths', report:'ABOUT THE MOTHS.',
            waiting:'I STILL COUNT THEM FROM THE DOOR AT DUSK. EIGHT FEWER, I SAID.',
            thanks:'I COUNTED AT DUSK AND RAN OUT OF MOTHS BEFORE I RAN OUT OF FINGERS. TWO CHILDREN SLEPT THROUGH THE NIGHT. HERE.' }),
          checkOption('said_finch', { stat:'CHA', value:8 }, 'SING SOMETHING. THIS ROOM NEEDS IT.',
            '...NOBODY HAS ASKED SINCE THE LIGHT TURNED. (SHE SINGS. BY THE SECOND VERSE THE WHOLE ROOM IS SINGING.) THAT WAS THE FIRST GOOD NIGHT IN A YEAR. YOU DRINK FREE.', { xp:150, cure:2, items:() => [makeStack('tea', 3)] }),
          { label:'GOODBYE.', leave:true }] },
      moths:{ text:'LANTERN MOTHS. THEY HATCH IN THE TOWER AND COME ASHORE AT NIGHT, AND THEIR TAILS BURN THE SAME COLOUR AS THE LAMP. A CHILD SEES ONE FROM A WINDOW AND FOLLOWS IT. EIGHT FEWER OF THEM AND I COULD TAKE DOWN ONE SHUTTER.',
        options:[acceptOption('moths', 'I WILL THIN THEM OUT.', 'THEY FLY THE OPEN GRASS AFTER DARK. THEIR DUST BURNS, SO WEAR SOMETHING YOU DO NOT LOVE.'), { label:'NOT NOW.', to:'start' }] }
    } },

  hale:{ name:'HALE', role:'FOG-PILOT', look:{ armour:'coat', head:'hood', weapon:'none', skin:1, hair:0 },
    teaches:['survival', 'sneak'],
    lines:{
      start:{ text:'I WALK PEOPLE THROUGH THE MARSH FOR COIN. I USED TO STEER SHIPS THROUGH THE FOG FOR MORE. THERE ARE NO SHIPS NOW.',
        options:[
          { label:'WHAT IS OUT IN THE MARSH?', to:'marsh' },
          { label:'YOU LOOK LIKE YOU ARE WAITING FOR SOMEONE.', to:'brother', show:() => !questState('brother') },
          { label:'I FOUND THE GULL\'S MERCY.', show:() => questOpen('brother'),
            run(){ if (!questReady('brother')) return 'THEN YOU WOULD KNOW WHAT HANGS BY HER WHEEL. YOU HAVE NOT FOUND HER.';
              Game.known.shrine = true;
              return 'HIS COAT STILL ON THE NAIL. HE NEVER TOOK IT OFF AT SEA, SO HE WALKED ASHORE. HE WALKED TOWARD HER. ...THANK YOU. THERE IS A PLACE HE AND I FOUND AS BOYS, OUT IN THE MARSH, WHERE THE FOG DOES NOT GO. I HAVE MARKED IT FOR YOU. ' + completeQuest('brother'); } },
          checkOption('said_hale', { stat:'AGI', value:8 }, '(WALK THE QUAY RAIL, END TO END, IN THE WIND)',
            'HA. YOU HAVE SEA LEGS AND NEVER SAW THE SEA. HERE IS WHAT A PILOT KNOWS: PUT YOUR FEET WHERE THE REEDS GROW BROWN, NEVER GREEN.', { skill:'survival', up:5, xp:150 }),
          { label:'GOODBYE.', leave:true }] },
      marsh:{ text:'LURKERS. A MOUTH AND FOUR LEGS UNDER A SKIN OF POND WEED. THEY TASTE THE AIR, SO SNEAKING PAST IS A WASTE OF TIME. AND AN OLD HOUSE ON STILTS IN THE MIDDLE OF IT, WHERE THE EEL-WIFE KEPT HER COIN. NORTH OF THAT, I DO NOT GUIDE.' },
      brother:{ text:'MY BROTHER. HE PILOTED THE GULL\'S MERCY, THE LAST SHIP TO TRY FOR THIS HARBOUR. SHE FOLLOWED THE LIGHT AND WENT SO FAR UP THE BEACH THAT SHE LIES IN THE DUNES NOW, SOMEWHERE WEST OF THE COVE. I HAVE NOT HAD THE HEART TO GO AND LOOK.',
        options:[acceptOption('brother', 'I WILL LOOK FOR HER.', 'YOU NEED BRING NOTHING BACK. JUST TELL ME WHAT YOU SEE.'), { label:'NOT NOW.', to:'start' }] }
    } },

  /* ----- the Undercroft ----- */
  oona:{ name:'ARCHIVIST OONA', role:'KEEPER OF THE ROLLS', look:{ armour:'clothes', head:'goggles', weapon:'none', skin:2, hair:0 },
    teaches:['machine', 'whisper'],
    lines:{
      start:{ text:'EVERY SOUL WHO EVER SAILED FROM THIS CITY IS IN THESE ROLLS, AND I CANNOT CLOSE A PAGE UNTIL I KNOW ITS OWNER IS AT REST. I HAVE A GREAT MANY OPEN PAGES.',
        options:[
          { label:'WHAT WAS THIS CITY?', to:'city' },
          { label:'IS THERE A ROOM TO BE HAD DOWN HERE?', to:'room', show:() => !Game.flags.home2 },
          { label:'TELL ME ABOUT THE TIDE WHEEL.', to:'wheel', show:() => !!Game.flags.metMarl },
          ...questOptions('drowned', { ask:'HOW DOES A PAGE GET CLOSED?', offer:'drowned', report:'ABOUT YOUR OPEN PAGES.',
            waiting:'I FEEL IT WHEN ONE LIES DOWN. NOT ENOUGH HAVE.',
            thanks:'SIX PAGES, CLOSED. (SHE READS SIX NAMES ALOUD, SLOWLY.) THEY WERE OWED THAT. YOU ARE OWED THIS.' }),
          checkOption('said_oona', { stat:'INT', value:8 }, 'TWELVE KEEPERS, BUT THIRTEEN BEDS PAID FOR.',
            '...SHOW ME. YES. A THIRTEENTH, NEVER NAMED, PAID FROM THE LAMP\'S OWN PURSE EVERY YEAR FOR A HUNDRED YEARS. THE KEEPERS WERE NOT KEEPING THE LAMP. THEY WERE KEEPING SOMETHING IN.', { skill:'machine', up:5, xp:200 }),
          { label:'GOODBYE.', leave:true }] },
      /* a second home (home.js). Its strongbox opens onto the same things as the one in Lastlight */
      room:{ text:'THE ALCOVE BY THE SOUTH STAIR. A BED, A LAMP THAT IS OURS AND NOT HERS, AND AN IRON STRONGBOX. THE OLD CITY MADE THOSE BOXES IN PAIRS: WHAT IS PUT IN ONE CAN BE TAKEN OUT OF ITS TWIN, HOWEVER FAR APART THEY STAND. IF YOU KEEP THE TWIN OF THIS ONE SOMEWHERE WEST OF THE HILLS, YOU WILL FIND YOUR THINGS ALREADY IN IT. ' + ROOM_COST + ' COIN TO THE ROLLS AND I WRITE YOUR NAME BY IT.',
        options:[{ label:'WRITE MY NAME.', cost:() => ROOM_COST, then:'start',
            run(w){ payCoin(w.hero, -ROOM_COST); Game.flags.home2 = true; playSound('quest');
              return 'THERE. YOU ARE IN THE ROLLS, AMONG THE LIVING, WHICH IS THE SHORTER LIST. THE BED COSTS YOU NOTHING, AND THE BOX IS BY THE SOUTH WALL.'; } },
          { label:'NOT NOW.', to:'start' }] },
      city:{ text:'THE LAST PORT. WHEN THE REACH BURNED, THIS COAST DID NOT, BECAUSE THE SISTER WAS LIT. THE CITY TOLD THE SEA WHEN TO COME AND GO, AND MADE EVERY LAMP FROM HERE TO THE HILLS. THEN SHE TURNED, AND THE SEA CAME IN AND STAYED. WE WENT DOWN INTO THE TUNNELS, WHERE HER LIGHT CANNOT REACH.' },
      wheel:{ text:'A BRASS WHEEL AS WIDE AS A SHIELD, IN THE TIDE HALL UNDER THE DROWNED QUARTER. SET IN THE SOCKET AT THE CAUSEWAY, IT DRAWS THE SEA OFF THE STONES. THE CREW THAT WORKED THE HALL DROWNED AT THEIR POSTS AND HAVE NOT LEFT THEM. BRING FIRE-PROOF NERVES: FLAME DOES LITTLE TO WET CLOTH.' },
      drowned:{ text:'THE DROWNED WALK BECAUSE THE LIGHT CALLED THEM AND NEVER LET GO. PUT ONE DOWN AND IT STAYS DOWN, AND I FEEL THE PAGE GO QUIET UNDER MY HAND. SIX WOULD BE A BEGINNING.',
        options:[acceptOption('drowned', 'I WILL LAY SIX TO REST.', 'THE QUARTER IS THICK WITH THEM. BE GENTLE, IF THERE IS A GENTLE WAY.'), { label:'NOT NOW.', to:'start' }] }
    } },

  quill:{ name:'QUARTERMASTER QUILL', role:'UNDERCROFT STORES', look:{ armour:'plate', head:'none', weapon:'none', skin:0, hair:2 },
    teaches:['guns', 'relic'],
    stock:() => [makeWeapon('lampCaster'), makeArmour('shellMail'), makeStack('cells', 10), makeStack('rounds', 60), makeStack('toolRoll', 2), makeStack('scrap', 10), makeStack('tonic', 4), makeStack('glass', 3)],
    lines:{
      start:{ text:'UNDERCROFT STORES. EVERYTHING ON THESE SHELVES IS COUNTED TWICE A DAY, AND I KNOW WHAT YOU WANT BEFORE YOU DO: CELLS.',
        options:[{ label:'SHOW ME WHAT YOU HAVE.', shop:true },
          ...questOptions('foreman', { ask:'WHERE DO THE DRONES COME FROM?', offer:'foreman', report:'ABOUT THE FOREMAN.',
            waiting:'THREE DRONES AT THE NORTH STAIR LAST NIGHT. IT IS STILL WORKING.',
            thanks:'NO DRONES AT THE STAIR FOR TWO NIGHTS. SO IT HAS FINALLY CLOCKED OFF. A HUNDRED YEARS OF OVERTIME. THE STORES PAY, AND GLADLY.' }),
          { label:'GOODBYE.', leave:true }] },
      foreman:{ text:'THE LAMPWORKS. THE FACTORY THAT MADE THE SISTER, AWAY SOUTH-WEST. NOBODY EVER TOLD ITS FOREMAN TO STOP, SO IT IS STILL FILLING THE LAST ORDER, AND THE ORDER NOW COMES FROM THE TOWER. IT BUILDS DRONES. THEY CUT THEIR WAY IN HERE LOOKING FOR GLASS. STOP IT AND I WILL PAY YOU WHAT I WOULD HAVE SPENT ON DOORS.',
        options:[acceptOption('foreman', 'I WILL STOP IT.', 'IT IS A MACHINE, WHATEVER IT THINKS IT IS. IF YOU KNOW MACHINES, LOOK FOR A CONSOLE BEFORE YOU LOOK FOR A FIGHT.'), { label:'NOT NOW.', to:'start' }] }
    } },

  pell:{ name:'OLD PELL', role:'GLASSMAKER', look:{ armour:'leathers', head:'goggles', weapon:'none', skin:1, hair:3 },
    teaches:['tinker'],
    lines:{
      start:{ text:'MIND THE BENCH. EVERYTHING ON IT IS EITHER HOT OR SHARP, AND THE REST IS BOTH.',
        options:[
          { label:'I NEED A KEEPER\'S LENS.', to:'lens', show:() => !!Game.flags.metMarl && !canOpen() && !afterLamp() },
          { label:'WHAT DO YOU MAKE DOWN HERE?', to:'make' },
          { label:'GOODBYE.', leave:true }] },
      make:{ text:'LAMP GLASS, SO THE UNDERCROFT HAS LIGHT THAT IS ITS OWN AND NOT HERS. I WAS A BOY AT THE LAMPWORKS WHEN IT STILL HAD PEOPLE IN IT. I SWEPT THE GRINDING ROOM FLOOR. YOU LEARN A LOT WITH A BROOM.' },
      /* the door of the lighthouse: two ways to a lens here, and a third at the Lampworks */
      lens:{ text:'A KEEPER\'S LENS. FLAWLESS, OR THE DOOR STAYS SHUT. THERE IS A RACK OF THEM STILL HANGING IN THE GRINDING ROOM AT THE LAMPWORKS, IF YOU CAN GET PAST WHAT WORKS THERE. OR I GRIND YOU ONE. IT IS TWO DAYS AT THE WHEEL AND THREE GOOD SHARDS OF BARROW GLASS, AND MY HANDS ARE NOT WHAT THEY WERE. A SECOND PAIR OF HANDS THAT KNEW THE WORK WOULD HALVE IT.',
        options:[
          { label:'[TINKERING 100] I WILL TURN THE WHEEL. YOU GUIDE MY HANDS.', off:ch => meetsNeed(ch, { skill:'tinker', value:100 }) ? null : 'TOO LOW', then:'start',
            run(w){ Game.flags.lensMade = true; takeItem(w.hero, makeStack('lens', 1)); w.clock += 24 * 60; playSound('quest'); const up = grantXp(w.hero, 500);
              return 'STEADY. STEADIER THAN MINE EVER WERE. THERE. HOLD IT TO THE LAMP: NOT A FLAW. I HAVE NOT MADE ONE OF THESE IN SIXTY YEARS, AND I DID NOT MAKE THIS ONE. YOU DID. (KEEPER\'S LENS, +500 XP' + (up ? ', LEVEL ' + w.hero.level + '!' : '') + ')'; } },
          { label:'GRIND ME ONE. (600 COIN AND 3 BARROW GLASS)', cost:() => 600, off:ch => stackCount(ch, 'glass') >= 3 ? null : 'NO GLASS', then:'start',
            run(w){ const ch = w.hero; Game.flags.lensMade = true; payCoin(ch, -600); setStack(ch, 'glass', stackCount(ch, 'glass') - 3); takeItem(ch, makeStack('lens', 1)); w.clock += 48 * 60; playSound('quest');
              return 'COME BACK IN TWO DAYS. ...IT HAS BEEN TWO DAYS. YOU SLEPT ON MY FLOOR. HERE: NOT A FLAW IN IT. MIND YOU DO NOT DROP IT ON THE WAY UP. (KEEPER\'S LENS)'; } },
          { label:'WHERE IS THE LAMPWORKS?', show:() => !Game.known.lampworks,
            run(){ Game.known.lampworks = true; return 'SOUTH-WEST, PAST THE BLIGHTED GROUND, WHERE THE HILLS COME DOWN. I HAVE MARKED IT. THE MASTER RACK IS ON THE LOWER FLOOR. SO IS THE FOREMAN.'; } },
          { label:'LET ME THINK ABOUT IT.', to:'start' }] }
    } },

  amble:{ name:'SISTER AMBLE', role:'TUNNEL PHYSICIAN', look:{ armour:'clothes', head:'hood', weapon:'none', skin:2, hair:1 },
    teaches:['medicine', 'mending'],
    lines:{
      start:{ text:'SIT. NOT THERE, THAT ONE IS FOR THE SLEEPWALKERS. I TIE THEM TO IT AT NIGHT. WHAT HURTS?',
        options:[
          { label:'TEND MY WOUNDS.', cost:healCost, off:ch => ch.hp >= ch.maxHp ? 'NOT HURT' : null,
            run(w){ const ch = w.hero; payCoin(ch, -healCost(ch)); ch.hp = ch.maxHp; return 'CLEAN CUTS. WHATEVER DID THIS WAS SHARP. YOU WERE LUCKY.'; } },
          { label:'DRAW OUT SOME BLIGHT.', cost:() => BLIGHT_CURE_COST, off:ch => ch.blight ? null : 'NO BLIGHT',
            run(w){ const ch = w.hero; payCoin(ch, -BLIGHT_CURE_COST); addBlight(ch, -1); return ch.blight ? 'ONE THREAD OUT. THE DROWNED LEAVE MORE THAN ONE.' : 'THAT IS ALL OF IT. STAY OUT OF THEIR REACH.'; } },
          { label:'WHO ARE THE SLEEPWALKERS?', to:'walkers' },
          checkOption('said_amble', { skill:'medicine', value:100 }, 'NOT THEIR EYES. STOP THEIR EARS.',
            'THEIR EARS? THE LIGHT HAS A SOUND? ...(SHE TRIES IT ON THE NEAREST. HE LIES STILL FOR THE FIRST TIME IN A MONTH.) WAX. ALL THIS TIME, WAX. TAKE WHATEVER YOU WANT FROM THE CABINET.', { items:() => [makeStack('salve', 5), makeStack('tonic', 4)], xp:250 }),
          { label:'GOODBYE.', leave:true }] },
      walkers:{ text:'THE ONES WHO LOOKED TOO LONG. THEY SLEEP ALL DAY AND AT NIGHT THEY GET UP AND WALK EAST, THROUGH DOORS, THROUGH EACH OTHER, UNTIL THEY REACH THE WATER. I HAVE ELEVEN. I HAD FOURTEEN.' }
    } }
});

/* Quill does not deal with strangers until he is talked round (see WARY in gossip.js). */
WARY.quill = { speech:110, bribe:200,
  text:'UNDERCROFT STORES ARE FOR THE UNDERCROFT. YOU HAVE COME DOWN OUR STAIR WITH THE OUTSIDE STILL ON YOUR BOOTS, AND FOR ALL I KNOW HER LIGHT STILL IN YOUR EYES. NO.',
  shut:'NO MEANS THE SAME THING IT MEANT THIS MORNING.',
  ask:'I CAME TO PUT THAT LIGHT OUT, NOT TO FOLLOW IT.', lost:'THE LAST FOUR SAID THE SAME, AND WALKED INTO THE SEA.',
  won:'...YOU SAY IT LIKE SOMEONE WHO HAS PUT OUT WORSE. ALL RIGHT. COME TO THE COUNTER, AND KEEP YOUR HANDS WHERE I CAN COUNT THEM.',
  bought:'THAT COVERS THE RISK. THE STORES ARE OPEN TO YOU.',
  alts:[{ need:{ skill:'relic', value:100 }, label:'YOUR CELLS ARE RACKED UPSIDE DOWN.', reply:'...(HE TURNS ONE OVER. IT IS WET.) FORTY YEARS. NOBODY TOLD ME. YOU KNOW YOUR RELICS. COME TO THE COUNTER.' },
        { need:{ stat:'END', value:8 }, label:'LOOK IN MY EYES AS LONG AS YOU LIKE.', reply:'(HE DOES, FOR A LONG TIME, WITH A LAMP.) CLEAR. NOT A FLICKER OF HER IN THERE. ALL RIGHT. YOU ARE A CUSTOMER.' }],
  pass:() => !!Game.kills.foreman || afterLamp() };

/* What they say first, once things have happened (see NEWS in gossip.js: the first line that holds is used). */
Object.assign(NEWS, {
  marl:[
    { when:() => Game.flags.sisterEnd === 'lit',  text:'THE FIRST SHIP IN THIRTY YEARS CAME ROUND THE HEAD THIS MORNING AND TIED UP AT MY QUAY AS IF IT HAD ONLY BEEN A WEEK. I HAD FORGOTTEN THE FORMS. SIT DOWN, KEEPER.' },
    { when:() => Game.flags.sisterEnd === 'dark', text:'WE TOOK THE SHUTTERS DOWN. THERE IS NOTHING OUT THERE NOW BUT SEA, AND I FIND I CAN LIVE WITH SEA. THE QUAY OWES YOU, STRANGER.' },
    { when:() => questDone('cove') && !!Game.flags.covePeace, text:'THREE OF HER PEOPLE CAME UP THE ROAD YESTERDAY TO SELL FISH. FISH! I NEARLY WEPT. WHAT DO YOU NEED?' }],
  finch:[
    { when:afterLamp, text:'EVERY WINDOW IN THE BOAT IS OPEN. I CUT THREE NEW ONES. COME IN, COME IN, YOU DO NOT PAY HERE AGAIN. WELL. YOU PAY HALF.' },
    { when:() => questDone('moths'), text:'THE MOTH-KILLER. THE CHILDREN HAVE A GAME ABOUT YOU. YOU DO NOT COME OUT OF IT WELL, BUT YOU DO WIN.' }],
  hale:[
    { when:() => questDone('brother'), text:'I WENT OUT TO HER MYSELF, AFTER YOU TOLD ME. I BROUGHT THE COAT HOME. IT FITS. WHAT DO YOU NEED, FRIEND?' }],
  oona:[
    { when:afterLamp, text:'EVERY PAGE IN THE ROLLS WENT QUIET IN ONE NIGHT. ALL OF THEM. I SAT AND READ NAMES UNTIL MORNING. I AM STILL READING. SIT, AND I WILL READ YOU A FEW.' }],
  pell:[
    { when:() => !!Game.kills.foreman, text:'THEY SAY THE FOREMAN HAS STOPPED. I SWEPT ROUND ITS FEET FOR SIX YEARS AND IT NEVER ONCE STEPPED ON ME. I WILL MISS IT, AND I WILL NOT SAY SO TWICE.' }]
});

/* One trouble with four ways through it, each for a different hero (see trouble() in gossip.js). */
trouble('finch', 't_walker', 'THAT GIRL BY THE DOOR HAS NOT BLINKED.',
  'THAT IS WREN. SHE LOOKED AT THE LIGHT FOR A WHOLE NIGHT, AND NOW SHE STANDS AT MY DOOR FROM DUSK AND PUSHES AT IT. I CANNOT SIT UP EVERY NIGHT. I DO NOT KNOW WHAT TO DO WITH HER.', [
    { need:{ skill:'speech', value:100 }, label:'LET ME TALK TO HER. ALL NIGHT, IF NEED BE.',
      reply:'(YOU TALK UNTIL THE WINDOWS GO GREY. SOMEWHERE AFTER MIDNIGHT SHE ANSWERS.) SHE ASKED FOR BREAD. SHE HAS NOT ASKED FOR ANYTHING IN A MONTH.', reward:{ xp:300, coin:100 } },
    { need:{ skill:'whisper', value:100 }, label:'SOMETHING HAS A HOOK IN HER. I FEEL THE LINE.',
      reply:'(YOU FIND THE THREAD OF IT, THIN AND COLD AND RUNNING OUT TO SEA, AND YOU BITE IT THROUGH.) SHE SAT DOWN. LOOK. SHE IS CRYING. THAT IS HER, THAT IS REALLY HER.', reward:{ xp:300, skill:'whisper', up:3 } },
    { need:{ skill:'tinker', value:90 }, label:'YOUR DOOR NEEDS A LATCH A SLEEPER CANNOT WORK.',
      reply:'TWO PINS AND A COUNTERWEIGHT. A WAKING HAND OPENS IT WITHOUT THINKING, AND A SLEEPING ONE NEVER WILL. I AM PUTTING ONE ON EVERY DOOR IN THE QUAY.', reward:{ xp:300, coin:150 } },
    { need:{ stat:'STR', value:8 }, label:'I WILL CARRY HER DOWN TO THE UNDERCROFT.',
      reply:'ALL THAT WAY, ON YOUR BACK, AND HER FIGHTING YOU FOR THE FIRST MILE. SISTER AMBLE SENT WORD: SHE SLEPT. HERE, FOR YOUR SHOULDERS.', reward:{ xp:300, items:() => [makeStack('salve', 4)] } }]);

/* ---------- 4. the Wreckers' Cove ----------
   The Cove Queen has the only boats that still cross to the lighthouse. Speech talks her round (one try),
   coin buys her (Barter lowers the price), or you can simply walk in armed. */
const COVE_SPEECH = 100;
const covePrice = ch => clamp(1000 - ch.skills.barter * 4, 400, 1000);
SITE_EVENTS.cove = function(ch){
  const f = Game.flags, fight = { label:'GO IN ARMED', run(){ f.coveFought = true; f.covePeace = false; f.boat = false; enterArea('cove'); } };
  if (Game.kills.coveQueen || f.coveFought){ enterArea('cove'); return; }          // no going back to talking
  if (f.covePeace){ showEvent("THE WRECKERS' COVE", 'THE SENTRIES KNOW YOU AND LET YOU AS FAR AS THE FIRE. THE BOATS ARE DRAWN UP, OARS SHIPPED, AS SHE PROMISED.', [{ label:'LEAVE' }, { label:'BREAK THE PEACE', run:fight.run }]); return; }
  const chance = persuadeChance(ch, COVE_SPEECH), price = covePrice(ch);
  const peace = (title, line) => { f.covePeace = true; f.boat = true; playSound('quest'); const up = grantXp(ch, 500);
    showEvent(title, line + ' A BOAT WILL WAIT FOR YOU AT THE CAUSEWAY. +500 XP.' + (up ? ' YOU REACH LEVEL ' + ch.level + '!' : ''), [{ label:'OK' }]); };
  showEvent("THE WRECKERS' COVE", 'A BEACH BUILT OF BROKEN SHIPS. HOOKS COME UP AS YOU COME DOWN THE DUNE. BY THE FIRE A WOMAN CROWNED WITH DRIFTWOOD LIFTS ONE HAND, AND THE HOOKS WAIT. SPEAK, SHE SAYS, OR PAY, OR DIE.', [
    { label:'SPEECH ' + chance + '%', disabled:!!f.coveTried, run(){ f.coveTried = true;
        if (d100() <= chance) peace('THE QUEEN LISTENS', 'YOU TELL HER THE LIGHT THAT FEEDS HER IS THE LIGHT THAT TOOK HER MOTHER, AND THAT YOU MEAN TO END IT. SHE IS QUIET A LONG TIME. THEN: THE WRECKS WILL STOP. BUT SO WILL THE WALKING.');
        else showEvent('THE QUEEN LAUGHS', 'PRETTY, SHE SAYS. THE LAST ONE WHO TALKED LIKE THAT IS UNDER THE THIRD HULL ALONG. SHE WILL NOT HEAR YOU AGAIN. PAY, OR COME BACK ARMED.', [{ label:'OK' }]); } },
    { label:'PAY ' + price, disabled:coinOf(ch) < price, run(){ payCoin(ch, -price); peace('PASSAGE BOUGHT', 'SHE WEIGHS THE PURSE AND DOES NOT COUNT IT. COIN SPENDS THE SAME AS SALVAGE, SHE SAYS, AND BLEEDS LESS.'); } },
    fight,
    { label:'LEAVE' }]);
};

/* ---------- 5. the end of the act ---------- */
/* The False Keeper is dead and the lamp is yours to deal with. Called when that fight is won (afterFight in
   ending.js), and by the causeway if you somehow left without choosing. */
function sisterChoice(){
  openEnding([{ title:'THE SISTER LAMP', lamp:true, cast:[heroPicture],
    text:'THE LANTERN ROLLS TO A STOP AGAINST YOUR BOOT, EMPTY. IT WAS NEVER A KEEPER. IT WAS WHAT THE KEEPERS KEPT: A SPLINTER OF THE SAME DARK THAT WORE THE UNLIT, SHUT IN THIS TOWER A HUNDRED YEARS, UNTIL IT LEARNED TO WEAR THE LAMP INSTEAD. THE GREAT LIGHT STILL BURNS BRUISE-PURPLE ABOVE YOU, AND WITHOUT A HAND ON IT, IT IS ONLY A LAMP. YOU COULD TURN THE LENSES TRUE AND GIVE THE COAST ITS LIGHT BACK. OR YOU COULD MAKE CERTAIN NOTHING EVER WEARS IT AGAIN.',
    choices:[{ label:'TURN THE LENSES TRUE. RELIGHT IT.', run:() => endSister('lit') }, { label:'BREAK THE LENSES. PUT IT OUT.', run:() => endSister('dark') }] }]);
}
function endSister(how){
  const ch = Game.hero;
  Game.flags.sisterEnd = how;
  takeItem(ch, makeWeapon(how === 'lit' ? 'sisterLight' : 'darkGaff'));
  const paid = completeQuest('sister') + (how === 'lit' ? ' DAYLIGHT RETURNS TO THE WORLD.' : '') + ' THE LIGHT OPTION IS UNLOCKED, AND THE LAMPWRIGHT WILL NOW SPEAK OF NEW GAME PLUS.';
  /* daylight is unlocked from here on (lightFree() in palette.js). Relighting the lamp also turns it on, once,
     if the option was still at night: it can be set back in the options. (guess) */
  if (how === 'lit' && Settings.light === 'night'){ Settings.light = 'auto'; saveSettings(); }
  openEnding(shoreSlides('YOU CARRY AWAY ' + (how === 'lit' ? WEAPONS.sisterLight.name + ', A SPARE BURNER FROM THE LAMP ROOM THAT STILL HOLDS HER LIGHT' : WEAPONS.darkGaff.name + ', THE BOAT-HOOK YOU BROKE THE LENSES WITH, GONE BLACK AND VERY SHARP') + '. ' + paid));
}
/* The pages after the choice, written like the first ending from what you did and did not do. */
function shoreSlides(paid){
  const f = Game.flags, k = Game.kills, lit = f.sisterEnd === 'lit';
  const slides = [];
  slides.push({ title:'THE SISTER LAMP', lamp:true, cast:[heroPicture, foePicture('falseKeeper')], text: lit
    ? told('YOU TURN THE GREAT LENSES ONE BY ONE UNTIL THE BRUISE GOES OUT OF THE LIGHT AND IT COMES UP WHITE, AND SWINGS ROUND THE WAY THE SUN GOES.',
        'ALONG THE WHOLE COAST PEOPLE WHO HAVE NOT LOOKED AT THE SEA IN THIRTY YEARS TAKE DOWN ONE SHUTTER, THEN ANOTHER.',
        f.lampEnd === 'lit' && 'FAR TO THE WEST, IN A GREEN VALLEY, AN OLD MAN LOOKS UP FROM HIS OWN LAMP AND SMILES. TWO LIGHTS, AS IT WAS MEANT.',
        f.lampEnd === 'taken' && 'THE FLAME YOU CARRY FROM THE FIRST LAMP STIRS, AS IF IT KNOWS ITS SISTER. YOU KEEP YOUR HAND CLOSED.')
    : told('YOU PUT THE HOOK THROUGH EVERY LENS IN THE ROOM. THE LIGHT GOES OUT BETWEEN ONE BREATH AND THE NEXT, AND THE SEA IS SUDDENLY ONLY THE SEA, BLACK AND ENORMOUS AND HONEST.',
        'NO SHIP WILL EVER STEER HOME BY HER AGAIN. NO CHILD WILL EVER WALK TOWARD HER EITHER.',
        f.lampEnd === 'taken' && 'TWO LAMPS, AND YOU HAVE ENDED BOTH. THE DARK THAT IS LEFT IS AT LEAST NOBODY\'S SERVANT.',
        f.lampEnd === 'lit' && 'ONE LAMP IS ENOUGH, YOU TELL YOURSELF, IF IT IS THE RIGHT ONE.') });
  slides.push({ title:'LANTERN QUAY', cast:[personPicture('marl'), personPicture('finch'), personPicture('hale')], text: told(
    lit ? 'THE FIRST SHIP COMES ROUND THE HEAD BEFORE THE MONTH IS OUT. MARL MEETS IT ON THE QUAY IN HIS GOOD COAT, AND HAS TO BE REMINDED HOW A MOORING LINE IS THROWN.'
        : 'THE BOATS GO BACK IN THE WATER, CLOSE TO SHORE, BY DAYLIGHT. IT IS A SMALLER LIFE THAN THE OLD ONE. MARL SAYS A SMALL LIFE IS STILL A LIFE.',
    f.covePeace && 'THE COVE QUEEN TAKES OFF HER CROWN AND BURNS IT ON THE BEACH. HER PEOPLE COME UP THE ROAD TO SELL FISH, AND AFTER A WHILE NOBODY REMEMBERS TO COUNT THE SPOONS.',
    !f.covePeace && k.coveQueen && 'THE COVE IS EMPTY. THE TIDE TAKES THE HULLS BACK ONE AT A TIME. MARL NEVER ASKS HOW HIS SISTER\'S GIRL DIED, AND YOU NEVER SAY.',
    !f.covePeace && !k.coveQueen && 'THE WRECKERS ARE STILL ON THEIR BEACH, WITH NOTHING LEFT TO WRECK. HUNGRY PEOPLE WITH HOOKS. THE QUAY KEEPS ITS DOORS BARRED.',
    questDone('moths') && 'FINCH CUTS WINDOWS IN THE UPTURNED BOAT.',
    f.t_walker && 'THE GIRL WREN LEARNS TO MEND NETS, AND IS OFTEN SEEN LOOKING AT THE SEA, BUT ONLY LOOKING.',
    questDone('brother') && 'HALE WEARS HIS BROTHER\'S COAT AND GUIDES PEOPLE THROUGH THE MARSH FOR NOTHING.') });
  slides.push({ title:'THE UNDERCROFT', cast:[personPicture('oona'), personPicture('pell'), personPicture('quill')], text: told(
    'THE PEOPLE OF THE TUNNELS COME UP THE STAIR IN ONES AND TWOS, HANDS OVER THEIR EYES, AND STAND IN THE WIND.',
    questDone('drowned') ? 'OONA READS THE ROLLS ALOUD FROM THE HARBOUR WALL, EVERY NAME, AND IT TAKES HER ELEVEN DAYS.' : 'THE DROWNED LIE DOWN WHERE THEY STAND WHEN THE CALL STOPS. OONA NEVER LEARNS MOST OF THEIR NAMES.',
    k.foreman ? 'THE LAMPWORKS FURNACES GO COLD. PELL WALKS OUT THERE WITH A BROOM AND SWEEPS THE GRINDING ROOM ONE LAST TIME.'
              : 'IN THE LAMPWORKS THE FOREMAN GOES ON FILLING ITS LAST ORDER FOR A TOWER THAT NO LONGER ASKS. ITS DRONES STILL COME FOR GLASS. QUILL BUYS MORE DOORS.',
    f.lensMade && 'ON PELL\'S BENCH, UNDER A CLOTH, IS THE FIRST LENS HE HAS GROUND IN SIXTY YEARS. HE HAS STARTED A SECOND.',
    f.said_amble && 'SISTER AMBLE UNTIES ELEVEN SLEEPERS. ALL ELEVEN WAKE.') });
  slides.push({ title:Game.hero.name, cast:[heroPicture], text: told(
    'YOU HAVE WALKED FROM A DEAD OBELISK TO THE EDGE OF THE SEA, AND STOOD AT BOTH LAMPS.',
    lit ? 'ON THIS SHORE THEY CALL YOU KEEPER, AS IF THERE HAD ONLY EVER BEEN ONE.' : 'ON THIS SHORE THEY DO NOT HAVE A NAME FOR WHAT YOU ARE. THEY LEAVE A LAMP IN THE WINDOW FOR YOU ALL THE SAME. A SMALL ONE.',
    'THE ROADS ARE STILL THERE, WEST AND EAST, AND SO IS EVERYTHING ON THEM YOU LEFT UNDONE.',
    'THE LAMPWRIGHT CAN STILL SET YOU WALKING THE WHOLE ROAD AGAIN, IF YOU ASK.'), stats: paid });
  return slides;
}

/* word of places on the shore, for coin (rumourOption is in gossip.js) */
addTalk('finch', [rumourOption('FOLK TALK IN THEIR SLEEP HERE, AND I SIT UP ALL NIGHT. I KEEP HEARING ABOUT')]);
addTalk('hale',  [rumourOption('I PILOTED THIS COAST BEFORE THE FOG HAD A MIND OF ITS OWN. YOU WILL WANT')]);
