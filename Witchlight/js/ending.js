/* ending.js
   How the main quest ends (story.js tells the rest of it).
     1. You make your choice at the First Lamp. The dark makes one last try: a fight with THE UNLIT.
     2. Win, and the choice takes hold (endStory in story.js gives the rewards).
     3. Then the pages of the ending: what became of each town, of the people who walked with you
        and of you, written from what you did and did not do on the way.
   The pages are built by endingSlides(). To add one, add a { title, text, cast } to that list.
   A page's text is put together from short sentences, each with its own condition, so two heroes
   who played differently read two different endings. */

const Ending = { slides:[], page:0, then:null };
function openEnding(slides, then){ Object.assign(Ending, { slides, page:0, then: then || null }); App.overlay = 'ending'; }

/* ---------- 1. the last fight ---------- */
const OMEN = {
  lit:'YOU LIFT THE FIRST SHARD TOWARD THE GLASS, AND THE LIGHT IN THE VALLEY BENDS. AT THE EDGE OF THE GRASS THE DARK STANDS UP. IT HAS THE SHAPE OF A PILGRIM AND A LANTERN FOR A HEAD, AND THE LANTERN IS EMPTY. THE LAMPWRIGHT DOES NOT TURN ROUND. IT HAS WAITED A HUNDRED YEARS FOR THE LAMP TO BE THIS WEAK, HE SAYS. IT WILL NOT WAIT WHILE YOU MEND IT. KEEPER, IF YOU MEAN TO BE ONE: KEEP.',
  taken:'YOU REACH INTO THE GLASS, AND THE FLAME COMES TO YOUR HAND LIKE SOMETHING TAME. THE VALLEY GOES DIM. AT THE EDGE OF THE GRASS THE DARK STANDS UP. IT HAS THE SHAPE OF A PILGRIM AND A LANTERN FOR A HEAD, AND THE LANTERN IS EMPTY. THE LAMPWRIGHT STEPS BACK. IT WANTED THE LAMP, HE SAYS. NOW IT WANTS YOU. YOU CHOSE TO CARRY THE LIGHT. SO CARRY IT THROUGH THAT.'
};
/* Called by the Lampwright's two choices (town.js). how: 'lit' or 'taken'. */
function beginEnding(w, how){
  playSound('alarm');
  openEnding([{ title:'THE UNLIT', text:OMEN[how], cast:[foePicture('unlit')], last:'STAND AND FIGHT' }], () => callUnlit(w, how));
}
/* Put the Unlit on the grass, as far from you as it can stand, and start the fight. */
function callUnlit(w, how){
  const hero = w.hero, free = [];
  for (let j = 0; j < mapN; j++) for (let i = 0; i < mapN; i++) if (!isSolid(w, i, j) && !actorAt(w, i, j)) free.push({ i, j });
  const spot = free.sort((a, b) => Math.abs(tileDist(hero, a) - 6) - Math.abs(tileDist(hero, b) - 6))[0];       // about six tiles away
  const foe = newEnemy(ENEMIES.unlit, spot.i, spot.j);
  w.enemies.push(foe); w.actors.push(foe);
  Game.flags.lampChoice = how;                   // from here on the choice is made: only the fight stands between you and the ending
  say(w, 'THE UNLIT COMES ACROSS THE GRASS WITHOUT BENDING IT.', 'm2');
  startCombat(w, true);
}
const unlitHere = w => w.enemies.some(e => e.alive && e.def === ENEMIES.unlit);
/* combat.js calls this whenever a fight is won. */
function afterFight(w){
  if (w.area.id === 'light3' && Game.kills.falseKeeper && !Game.flags.sisterEnd){ w.result = null; sisterChoice(); return; }      // shorefolk.js: the end of the second act
  if (!Game.flags.lampChoice || Game.flags.lampEnd || w.area.id !== 'green' || unlitHere(w)) return;
  w.result = null;                               // no need for the usual "fight is won" panel: the ending says it
  const paid = endStory(w, Game.flags.lampChoice);                     // story.js: the rewards
  openEnding(endingSlides(paid));
}

/* ---------- 2. the pictures at the top of each page ---------- */
const personPicture = id => () => heroSprite({ ...PEOPLE[id].look, weapon:'none' });
const friendPicture = id => () => COMPANIONS[id].picture ? COMPANIONS[id].picture() : heroSprite(COMPANIONS[id].look);
const foePicture = id => () => enemySprite(ENEMIES[id]);
const heroPicture = () => heroSprite(lookOf(Game.hero));

/* ---------- 3. the pages ---------- */
const EPITHETS = {
  melee:   ['THE BLADE',            'THEY SAY YOU CUT YOUR WAY TO THE LAMP WITH NOTHING BUT IRON AND YOUR OWN TWO ARMS.'],
  guns:    ['THE GUNHAND',          'THEY SAY YOU NEVER MISSED, WHICH IS NOT TRUE, AND THAT YOU NEVER MISSED TWICE, WHICH NEARLY IS.'],
  relic:   ['THE ARC-BEARER',       'THEY SAY THE OLD WORLD\'S WEAPONS WOKE WHEN YOU TOUCHED THEM, AS IF THEY HAD BEEN WAITING.'],
  throwing:['THE THROWN KNIFE',     'THEY SAY NOBODY EVER HEARD YOU DRAW.'],
  kindling:['THE FIRE-CALLER',      'THEY SAY THE FIRE CAME WHEN YOU CALLED AND WENT WHERE YOU POINTED.'],
  mending: ['THE MENDER',           'THEY SAY YOU CLOSED WOUNDS WITH YOUR HANDS, AND THAT SOME OF THE WOUNDED WERE YOUR ENEMIES.'],
  whisper: ['THE WHISPERER',        'THEY SAY YOU SPOKE TO THINGS THAT HAVE NO EARS, AND THAT THEY DID AS THEY WERE TOLD.'],
  tinker:  ['THE TINKER',           'THEY SAY EVERYTHING YOU CARRIED WORKED BETTER THAN THE DAY IT WAS MADE.'],
  machine: ['THE MACHINE-SPEAKER',  'THEY SAY THE OLD SENTRIES STOOD ASIDE FOR YOU LIKE SERVANTS.'],
  medicine:['THE ROAD DOCTOR',      'THEY SAY THERE ARE PEOPLE ALIVE IN EVERY TOWN ON THE ROAD WHO SHOULD NOT BE, AND THAT ALL OF THEM KNOW YOUR NAME.'],
  survival:['THE WAYFINDER',        'THEY SAY THE WILD FED YOU AND HID YOU, AND THAT YOU NEVER ONCE LOST THE ROAD.'],
  speech:  ['THE SILVER TONGUE',    'THEY SAY YOU TALKED YOUR WAY PAST HALF OF IT, AND THAT THE OTHER HALF WISHED IT HAD LISTENED.'],
  barter:  ['THE DEALER',           'THEY SAY YOU REACHED THE LAMP RICHER THAN YOU SET OUT, WHICH NO PILGRIM HAS EVER DONE.'],
  sneak:   ['THE SHADOW',           'THEY SAY NOTHING SAW YOU COMING. SOME SAY THE LAMP DID NOT EITHER.'],
  locks:   ['THE OPEN DOOR',        'THEY SAY THERE WAS NO DOOR IN THE REACH YOU COULD NOT OPEN, AND THAT IN THE END ONLY ONE OF THEM MATTERED.']
};
const FRIEND_FATES = {
  kestrel:'SOMEWHERE EAST OF WAYREST, KESTREL DUNN STOPPED ASKING TO BE PAID, AND NEVER SAID WHY.',
  marrow: 'MARROW GOES BACK TO TRACKING HOUNDS, BUT ONLY TO COUNT THEM. THERE ARE FEWER EVERY YEAR.',
  ember:  'EMBER MAKES A SONG OF THE FIRST LAMP. IT IS STILL SUNG IN SALTMOUTH WHEN THE WIND IS WRONG.'
};
/* Join the sentences whose condition held (the others are false or empty) into one page of text. */
const told = (...parts) => parts.filter(Boolean).join(' ');

/* paid: the line listing the quest's reward, shown on the last page (empty when you are only reading the ending again). */
function endingSlides(paid){
  const f = Game.flags, k = Game.kills, hero = Game.hero, lit = f.lampEnd === 'lit', fought = !!f.lampChoice;
  const chiefDead = questDone('chief') || !!k.reaverChief, mawsDone = questDone('maws') || mawsKilled() >= 2;
  const top = SKILLS.reduce((best, s) => hero.skills[s.id] > hero.skills[best.id] ? s : best, SKILLS[0]).id;
  const questsDone = Object.keys(QUESTS).filter(questDone).length, killed = Object.values(k).reduce((sum, n) => sum + n, 0);
  const slides = [];

  slides.push({ title:'THE FIRST LAMP', lamp:true, cast:[personPicture('lampwright'), heroPicture], text: lit
    ? told('THE THREE SHARDS GO HOME, AND THE LIGHT STOPS SHAKING. IT CLIMBS THE GLASS LIKE WATER FILLING A JAR, WHITE AND WITHOUT A FLICKER.',
        fought && 'WHAT CAME FOR IT IS ONLY SMOKE ON THE GRASS.',
        'FAR AWAY, EVERY WITCHLAMP IN THE REACH BURNS BRIGHTER, AND PEOPLE COME OUT OF THEIR DOORS TO LOOK. FOR THE FIRST TIME IN A HUNDRED YEARS THE LAMP CALLS NO ONE. IT HAS ITS KEEPER.')
    : told('THE FLAME GOES INTO YOU LIKE A DRAWN BREATH.',
        fought && 'WHAT CAME FOR IT BROKE ON YOU LIKE A WAVE ON A ROCK.',
        'THE GREAT GLASS STANDS EMPTY. AT THE EDGE OF THE VALLEY THE GRASS BEGINS, VERY SLOWLY, TO GREY. THE LIGHT IS NOT GONE. IT HAS LEGS NOW, AND A NAME, AND BOTH ARE YOURS.') });

  slides.push({ title:'LASTLIGHT', cast:[personPicture('osk'), personPicture('pip'), personPicture('ashlock')], text: told(
    lit ? 'IN LASTLIGHT THE WITCHLAMPS BURN WHITE FROM DUSK TO DAWN, AND PIP NO LONGER HAS TO ASK THEM.'
        : 'IN LASTLIGHT THE WITCHLAMPS BURN LOWER EVERY MONTH. PIP TALKS TO THEM FOR HOURS. WARDEN OSK DOUBLES THE NIGHT WATCH, THEN DOUBLES IT AGAIN.',
    questDone('hounds') ? 'THE PACKS YOU THINNED NEVER COME BACK IN THEIR OLD NUMBERS.' : 'THE HOUNDS STILL CIRCLE THE WALL AT NIGHT, AND THE WATCH STILL COUNTS THEM.',
    f.t_wall ? 'THE NORTH WALL, MENDED BECAUSE OF YOU, STANDS THROUGH THE WORST WINTER ANYONE REMEMBERS.'
             : 'THE CRACK IN THE NORTH WALL WIDENS UNTIL A HOUND COMES THROUGH IT, AS OSK ALWAYS SAID ONE WOULD. THE COUNCIL PAYS FOR A MASON THE NEXT MORNING.',
    questDone('glass') && 'BROTHER ASHLOCK\'S NEW TONICS EMPTY HIS SICKROOM.',
    f.t_sleeper && 'THE WOMAN WHO SLEPT ON HIS COT STAYS ON AS HIS HANDS.',
    f.home && 'YOUR HOUSE BY THE GATE IS KEPT SWEPT. SOMEONE LEAVES A LAMP IN THE WINDOW.') });

  slides.push({ title:'CINDERFORD', cast:[personPicture('halda'), personPicture('vessa'), personPicture('fen')], text: told(
    questDone('heart') ? 'THE FOUNDRY HEART BEATS UNDER VESSA\'S FORGE, AND CINDERFORD CASTS ITS OWN IRON AGAIN. WITHIN A YEAR ITS PLOUGHS ARE SOLD IN EVERY TOWN ON THE ROAD.'
                       : 'CINDERFORD GOES ON MELTING DOWN THE OLD WORLD FOR SCRAP, A LITTLE LESS EACH YEAR. VESSA STILL TALKS ABOUT THE HEART IN THE SUNKEN FOUNDRY, AND WHAT SHE COULD DO WITH IT.',
    questDone('treaty') ? 'THE ROAD PACT HOLDS. CINDERFORD IRON AND SALTMOUTH RIFLES WALK THE EAST ROAD TOGETHER, AND REEVE HALDA SLEEPS A WHOLE NIGHT THROUGH.'
                        : 'CINDERFORD AND SALTMOUTH GO ON NOT QUITE TRUSTING EACH OTHER, AND THE ROAD BETWEEN THEM STAYS THIN.',
    questDone('archive') && 'WHAT THE ARCHIVE KEPT IS READ ALOUD IN THE SQUARE, ONE PAGE A WEEK.',
    questDone('coils') && 'THE WIRES KEEP TALKING. ONE NIGHT, VESSA SWEARS, SOMETHING ANSWERS.',
    f.t_relic && 'THE ARC CASTER YOU WOKE HANGS OVER HER BENCH. SHE NEVER SELLS IT.') });

  slides.push({ title:'SALTMOUTH', cast:[personPicture('vale'), personPicture('brine'), personPicture('sul')], text: told(
    k.hollowKing ? 'WITH THE HOLLOW KING ASH IN HIS OWN CROWN, THE BARROW LANDS WEST OF SALTMOUTH ARE WALKED BY DAYLIGHT AGAIN.'
                 : 'THE HOLLOW KING STILL SITS UNDER HIS BARROW, AND SALTMOUTH\'S CHILDREN ARE STILL TOLD NOT TO WALK WEST.',
    questDone('fever') ? 'THE SALT FEVER DOES NOT RETURN. HOB\'S WARD STANDS EMPTY, AND HE DOES NOT KNOW WHAT TO DO WITH HIS HANDS.'
                       : 'THE SALT FEVER COMES BACK WITH THE DRY WIND, AS IT ALWAYS HAS, AND HOB BURIES THE ONES HE CANNOT SAVE.',
    k.cantor && 'OUT ON THE DRY SEA THE GLASS HAS STOPPED SINGING. OLD SALTERS WAKE IN THE NIGHT, MISSING IT.',
    questDone('sack') && 'MOTHER BRINE\'S GLASS HANGS IN WINDOWS FROM HERE TO WAYREST.',
    questDone('tar') && 'IRONHAND SUL\'S PLATE STOPS RUSTING. HIS TEMPER DOES NOT IMPROVE.',
    f.t_signal && 'CAPTAIN VALE NEVER DOES WORK OUT HOW YOU CAUGHT THE SIGNALLER. HE OFFERS YOU A COMMISSION EVERY TIME YOU PASS.') });

  slides.push({ title:'THE EAST ROAD', cast: chiefDead ? [foePicture('reaver'), personPicture('rusk')] : [foePicture('reaverChief'), foePicture('reaverBrute'), foePicture('reaverGun')], text: told(
    chiefDead ? 'WITH THEIR CHIEF DEAD THE REAVERS BREAK INTO BANDS TOO SMALL TO STOP A WAGON. SOME STARVE. SOME WALK INTO TOWN WITH THEIR HANDS OPEN.'
              : 'THE REAVER CHIEF STILL HOLDS THE END OF THE EAST ROAD. EVERY WAGON PAYS OR BURNS, AND THE TOWNS LEARN TO COUNT IT AS A TAX.',
    f.trust_rusk && 'RUSK SLEEPS A WHOLE NIGHT AT LAST. HE TAKES WORK AS A WAGON GUARD, AND NEVER TIES ANOTHER KNOT.',
    f.t_prisoner && (/NOT TALKING/.test(f.t_prisoner) ? 'THE SCOUT YOU BROKE IN HALDA\'S CELLS NEVER WALKS STRAIGHT AGAIN. NOBODY IN CINDERFORD SPEAKS OF IT TO YOUR FACE.'
                                                      : 'THE SCOUT FROM HALDA\'S CELLS IS LET GO IN SPRING. HE DOES NOT GO BACK TO THE HOLD.'),
    questDone('caravan') && 'OLD JORY KEEPS A PLACE LAID AT HIS TABLE FOR THE CARAVAN MASTER, AND DRINKS TO HIM ONCE A YEAR.',
    questDone('debt') && 'TILDA VANE\'S WAGONS RUN THE WHOLE ROAD NOW. SHE STILL CLAIMS SHE IS NEARLY BROKE.') });

  slides.push({ title:'THE PILGRIM ROAD', cast:[personPicture('mott'), personPicture('thistle'), personPicture('corra')], text: told(
    mawsDone ? 'THE ASHMAWS YOU KILLED WERE THE ONES THAT BRED. THE BARRENS GROW QUIET, AND THE PILGRIM ROAD FILLS.'
             : 'THE ASHMAWS STILL BREED IN THE WARREN, AND THE PILGRIM ROAD IS WALKED ONLY BY THE BRAVE AND THE FOOLISH.',
    lit ? 'THOSE WHO REACH THE STILL GREEN FIND THE DOOR OPEN. THE LAMPWRIGHT GIVES THEM TEA AND SENDS EACH ONE HOME WITH A SPLINTER OF LIGHT. NEW WITCHLAMPS BURN IN PLACES THAT NEVER HAD ONE.'
        : 'THOSE WHO REACH THE STILL GREEN FIND A DARK LAMP AND AN OLD MAN, WHO TELLS THEM TO GO HOME AND LOOK FOR YOU INSTEAD.',
    f.t_pilgrim && 'THE PILGRIM YOU BROUGHT IN FROM THE WAYREST GATE WALKS THE ROAD AGAIN THE NEXT YEAR. THIS TIME HE ARRIVES.',
    f.t_fire && 'NAN THISTLE\'S FIRE BURNS TALL. SHE IS SEEN, ONCE, WALKING EAST.') });

  const friends = Game.party.map(a => a.id).filter(id => FRIEND_FATES[id]);
  slides.push({ title:'THOSE WHO WALKED WITH YOU', cast:[...friends.map(friendPicture), heroPicture], text: friends.length
    ? told(...friends.map(id => FRIEND_FATES[id]))
    : 'YOU WALKED THE LAST OF THE ROAD ALONE. THE STORIES GIVE YOU COMPANIONS ANYWAY: A SELLSWORD, A TRACKER, A SINGER. PEOPLE DO NOT LIKE TO THINK OF ANYONE OUT THERE WITH NO ONE.' });

  slides.push({ title:hero.name + ', ' + EPITHETS[top][0], cast:[heroPicture],
    text: told(EPITHETS[top][1],
      Game.hard && 'THEY SAY THE ROAD YOU WALKED WAS HARDER THAN MOST EVER SEE.',
      Game.permadeath && 'YOU HAD ONE LIFE TO SPEND ON IT, AND DID NOT SPEND IT.',
      lit ? 'YOU WEAR THE KEEPER\'S MANTLE, AND THE BLIGHT CANNOT TAKE HOLD IN YOU AGAIN.' : 'YOU CARRY THE FLAME, AND IT DOES AS YOU ASK.'),
    stats:'LEVEL ' + hero.level + '.  DAY ' + (today() + 1) + ' ON THE ROAD.  ' + killed + ' ENEMIES PUT DOWN.  ' + questsDone + ' OF ' + Object.keys(QUESTS).length + ' QUESTS DONE.' });

  slides.push({ title:'THE END OF THE ROAD', lamp:true, cast:[personPicture('lampwright'), heroPicture], last:'KEEP WALKING',
    text: told('THE LAMPWRIGHT WALKS YOU TO THE EDGE OF THE GRASS. THE ROAD GOES ON, HE SAYS. IT ALWAYS DID. I ONLY EVER CALLED YOU THIS FAR.',
      'YOUR OWN ROAD IS NOT OVER EITHER. EVERYTHING YOU LEFT UNDONE IS STILL OUT THERE, AND YOU CAN WALK BACK TO IT.',
      Game.flags.sisterEnd ? 'OR ASK THE LAMPWRIGHT ABOUT WALKING THE WHOLE ROAD AGAIN, AGAINST FAR STRONGER ENEMIES: NEW GAME PLUS.'
                           : 'AND ASK THE LAMPWRIGHT WHETHER THIS IS THE ONLY LAMP. THERE IS A ROAD THAT GOES ON EAST.'),
    stats: paid || '' });
  return slides;
}

/* ---------- the pages on screen ---------- */
const ENDING_WRAP = 78;                          // letters per line
Overlays.ending = function(){
  const s = Ending.slides[Ending.page], last = Ending.page === Ending.slides.length - 1;
  rect(0, 0, SCREEN_W, SCREEN_H, 'void');
  /* the picture: a strip of night sky and ground, with the page's people standing on it */
  const px0 = 72, py0 = 10, wide = 240, high = 68, floor = py0 + high - 9;
  rect(px0 - 1, py0 - 1, wide + 2, high + 2, 'b2'); rect(px0, py0, wide, high, 'u3');
  for (let n = 0; n < 40; n++) px(px0 + (hash(n, 3, 7) * wide | 0), py0 + (hash(n, 5, 9) * (high - 22) | 0), n % 5 ? 'c3' : 'w');       // stars
  rect(px0, floor - 4, wide, high - (floor - 4 - py0), s.lamp ? 'v1' : 'e2'); rect(px0, floor - 4, wide, 1, s.lamp ? 'v2' : 'g1');
  if (s.lamp) drawFirstLamp(px0 + wide / 2, floor - 2);
  const gap = s.lamp ? 76 : Math.min(48, (wide - 40) / s.cast.length);
  s.cast.forEach((get, n) => {
    const x = Math.round(px0 + wide / 2 + (n - (s.cast.length - 1) / 2) * gap), picture = get();
    stamp(picture.cv.width >= 28 ? bigShadowSprite() : shadowSprite(), x + 3, floor + 1);
    stamp(picture, x, floor, n >= s.cast.length / 2);                 // the right-hand half face inwards
  });
  /* the words */
  textCentre(s.title, 192, py0 + high + 8, 'm2', 2);
  const lines = wrap(s.text, ENDING_WRAP), ty = py0 + high + 26;
  lines.forEach((l, n) => text(l, 36, ty + n * 8, 'w'));
  if (s.stats) wrap(s.stats, ENDING_WRAP).forEach((l, n) => text(l, 36, ty + (lines.length + n) * 8 + 5, 'b3'));
  /* a page can end in a choice instead: choices is a list of { label, run } */
  if (last && s.choices){
    s.choices.forEach((c, n) => { if (uiButton(36 + n * 160, 197, 152, c.label, { hot:true })){ App.overlay = null; Ending.then = null; c.run(); } });
    return;
  }
  /* turning the pages */
  if (Ending.slides.length > 1) textCentre((Ending.page + 1) + ' OF ' + Ending.slides.length, 192, 202, 'c3');
  if (Ending.page > 0 && uiButton(36, 197, 60, 'BACK')) Ending.page--;
  else if (uiButton(last ? 258 : 288, 197, last ? 90 : 60, last ? (s.last || 'CLOSE') : 'NEXT', { hot:true })){
    if (!last){ Ending.page++; return; }
    const then = Ending.then;
    App.overlay = null; Ending.then = null;
    if (then) then();
  }
};
