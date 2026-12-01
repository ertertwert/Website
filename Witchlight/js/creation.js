/* creation.js
   Character creation in five steps: name, stats, origin, tagged skills, review.
   "build" holds the choices; createCharacter() in rules.js turns it into a hero. */
const STEP_NAMES = ['NAME', 'STATS', 'ORIGIN', 'SKILLS', 'REVIEW'];
const Creation = { step:0, build:null, lastBuild:null };
function resetCreation(){
  Creation.step = 0;
  Creation.build = { name: RANDOM_NAMES[roll(0, RANDOM_NAMES.length - 1)],
    stats: Object.fromEntries(STAT_KEYS.map(k => [k, 5])), origin:null, tags:[], skin:0, hair:0,
    hard:false, permadeath:false, spellBlight:false };          // the three choices that cannot be changed once the game has begun
}
const pointsLeft = build => 35 + START_POINTS - STAT_KEYS.reduce((sum, k) => sum + build.stats[k], 0);
/* What still has to be done on this step before NEXT works. */
function stepBlocker(){
  const b = Creation.build;
  if (Creation.step === 0 && !b.name.trim()) return 'TYPE A NAME FIRST';
  if (Creation.step === 1 && pointsLeft(b) > 0) return pointsLeft(b) + ' POINTS LEFT TO SPEND';
  if (Creation.step === 2 && !b.origin) return 'PICK AN ORIGIN';
  if (Creation.step === 3 && b.tags.length < 3) return 'TAG ' + (3 - b.tags.length) + ' MORE';
  return null;
}
function beginGame(build){
  Creation.lastBuild = JSON.parse(JSON.stringify({ ...build, origin: build.origin.id }));
  startGame(createCharacter(build), { hard:!!build.hard, permadeath:!!build.permadeath, spellBlight:!!build.spellBlight });          // worldmap.js: sets up the journey and opens the first area
}
function replayLastBuild(){
  const b = Creation.lastBuild;
  beginGame({ ...b, stats:{...b.stats}, tags:[...b.tags], origin: ORIGINS.find(o => o.id === b.origin) });
}

Screens.creation = function(){
  usePalette(paletteFor(21 * 60));
  drawBackdrop();
  const b = Creation.build, step = Creation.step;

  /* header: the five steps */
  text('NEW DRIFTER', 6, 7, 'b3');
  STEP_NAMES.forEach((name, n) => text((n + 1) + ' ' + name, 104 + n*56, 7, n === step ? 'm2' : n < step ? 'c4' : 'u3'));

  /* left: the hero as chosen so far, with the numbers the stats produce */
  frame(4, 18, 92, 176, 'u1');
  const origin = b.origin || { armour:'clothes', head:'none', weapons:['fists'] };
  const armour = ARMOURS[origin.armour], d = derive(b.stats, armour);
  const floor = bake('creation-floor', 34, 18, 17, 9, 0, 0, () => drawFlat(0, 0, 'floor'));
  stamp(floor, 50, 60); stamp(shadowSprite(), 53, 61);
  stamp(heroSprite({ armour:armour.look, head:HEADS[origin.head].look, weapon:WEAPONS[origin.weapons[0]].look, skin:b.skin, hair:b.hair }), 50, 60);
  textCentre(b.name || '...', 50, 74, 'w');
  textCentre(b.origin ? b.origin.name : 'NO ORIGIN YET', 50, 82, 'c3');
  derivedLines(d).forEach(([label, v], n) => { text(label, 10, 96 + n*8, 'c3'); textRight(v, 90, 96 + n*8, 'w'); });

  /* right: the current step */
  frame(100, 18, 280, 176, 'u1');
  [stepName, stepStats, stepOrigin, stepSkills, stepReview][step](b);

  /* bottom: back and next */
  if (uiButton(100, 198, 50, step === 0 ? 'TITLE' : 'BACK')){ if (step === 0) App.screen = 'title'; else Creation.step--; }
  const blocker = stepBlocker();
  if (blocker) textRight(blocker, 322, 202, 'h3');
  const last = step === STEP_NAMES.length - 1;
  if (uiButton(330, 198, 50, last ? 'BEGIN' : 'NEXT', { disabled: !!blocker, hot: last }) || (!blocker && Input.keys.includes('Enter'))){
    if (last) beginGame(b); else Creation.step++;
  }
};

function stepName(b){
  text('WHO WALKS THE ROAD?', 108, 26, 'b3');
  frame(108, 38, 80, 13, 'u2');
  const blink = (performance.now() / 400 | 0) % 2 ? '' : '-';
  text(b.name + blink, 113, 42, 'w');
  for (const key of Input.keys){
    if (key === 'Backspace') b.name = b.name.slice(0, -1);
    else if (key.length === 1 && /[a-z0-9 '\-]/i.test(key) && b.name.length < 12) b.name += key.toUpperCase();
  }
  if (uiButton(194, 38, 50, 'RANDOM')) b.name = RANDOM_NAMES[(RANDOM_NAMES.indexOf(b.name) + 1 + roll(0, 5)) % RANDOM_NAMES.length];
  text('TYPE TO CHANGE THE NAME, OR PRESS RANDOM.', 108, 56, 'c3');

  text('LOOK', 108, 74, 'b3');
  if (uiButton(108, 84, 50, 'SKIN')) b.skin = (b.skin + 1) % SKIN_TONES.length;
  rect(162, 87, 8, 7, 'k'); rect(163, 88, 6, 5, SKIN_TONES[b.skin][0]);
  if (uiButton(180, 84, 50, 'HAIR')) b.hair = (b.hair + 1) % HAIR_COLOURS.length;
  rect(234, 87, 8, 7, 'k'); rect(235, 88, 6, 5, HAIR_COLOURS[b.hair][0]);
  text('CLOTHES, ARMOUR AND HEADGEAR COME FROM WHAT YOU WEAR.', 108, 102, 'c3');

  const story = 'NOBODY ALIVE REMEMBERS THE BURNING. THE ROADS STILL RUN BETWEEN THE RUINS, THE OLD MACHINES STILL WAKE FOR THOSE WHO KNOW THE WORDS, AND THE BLIGHT STILL CREEPS WHERE THE WITCHLIGHT FELL. YOU ARE A DRIFTER. ONE LIFE, AND WHATEVER YOU CAN CARRY.';
  wrap(story, 66).forEach((l, n) => text(l, 108, 118 + n*8, 'c4'));

  /* three choices for the whole game. They are locked in when you press BEGIN. */
  text('HOW HARD A ROAD?', 108, 151, 'b3'); text('THESE CANNOT BE CHANGED ONCE YOU BEGIN.', 180, 151, 'c3');
  const tick = (y, key, label, about) => {
    const hover = pointerIn(104, y - 2, 272, 10);
    if (hover){ rect(104, y - 2, 272, 10, 'u2'); Input.cursor = 'pointer'; if (Input.click){ b[key] = !b[key]; playSound('click'); } }
    rect(108, y - 1, 7, 7, 'k'); rect(109, y, 5, 5, b[key] ? 'h3' : 'u3');
    text(label, 120, y, b[key] ? 'h3' : 'w'); text(about, 176, y, 'c3');
  };
  /* each line of small print must end before x = 376, which is 50 letters */
  tick(161, 'hard', 'HARD MODE', 'TOUGHER FOES. LESS XP AND COIN. SKILLS ' + (-HARD.skills) + ' LOWER.');
  tick(171, 'permadeath', 'PERMADEATH', 'DYING ERASES THE SAVE SLOT YOU ARE PLAYING.');
  tick(181, 'spellBlight', 'SPELL BLIGHT', 'EVERY SPELL YOU CAST LEAVES BLIGHT IN YOU.');
}

function stepStats(b){
  text('5 IS AN ORDINARY ADULT. LOWER ONE STAT TO RAISE ANOTHER.', 108, 26, 'c3');
  const left = pointsLeft(b);
  textRight('POINTS LEFT: ' + left, 372, 34, left ? 'm2' : 'c3');
  STAT_KEYS.forEach((k, n) => {
    const y = 42 + n*21, v = b.stats[k];
    slot(108, y, STATS[k].icon);
    text(STATS[k].name, 132, y + 3, 'b3'); text(STATS[k].feeds, 132, y + 11, 'c3');
    if (uiButton(318, y + 2, 15, '-', { disabled: v <= 1 })) b.stats[k]--;
    textCentre(v, 345, y + 6, 'w');
    if (uiButton(357, y + 2, 15, '+', { disabled: v >= 10 || left <= 0 })) b.stats[k]++;
  });
}

function stepOrigin(b){
  text('WHO WERE YOU BEFORE THE ROAD? +10 TO TWO SKILLS, AND YOUR GEAR.', 108, 26, 'c3');
  ORIGINS.forEach((o, n) => {
    const y = 36 + n*26, picked = b.origin === o, hover = pointerIn(104, y, 272, 25);
    if (picked || hover) rect(104, y, 272, 25, picked ? 'u3' : 'u2');
    if (picked) rect(104, y, 2, 25, 'm2');
    text(o.name, 110, y + 3, picked ? 'm3' : 'b3'); text(o.who, 110 + textWidth(o.name) + 8, y + 3, 'c3');
    text('+10 ' + o.skills.map(id => SKILL_BY_ID[id].name).join(', +10 '), 110, y + 11, 'w');
    text(o.gear, 110, y + 18, 'c4');
    if (hover){ Input.cursor = 'pointer'; if (Input.click) b.origin = o; }
  });
}

function stepSkills(b){
  text('TAG THREE SKILLS: +' + TAG_BONUS + ' NOW, AND THEY GROW TWICE AS FAST.', 108, 26, 'c3');
  textRight('TAGS LEFT: ' + (3 - b.tags.length), 372, 34, b.tags.length < 3 ? 'm2' : 'c3');
  text('SPELLS ARE LEARNED AS YOU LEVEL: THE FIRST AT LEVEL 2 WITH 40 IN ITS SKILL.', 108, 34, 'c3');
  const skills = startingSkills(b);
  SKILLS.forEach((s, n) => {
    const y = 43 + n*10, tagged = b.tags.includes(s.id), hover = pointerIn(104, y - 2, 272, 10);
    if (hover) rect(104, y - 2, 272, 10, 'u2');
    rect(108, y - 1, 7, 7, 'k'); rect(109, y, 5, 5, tagged ? 'm2' : 'u3');
    text(s.name, 120, y, tagged ? 'b3' : 'w');
    textRight(skills[s.id], 190, y, tagged ? 'b3' : 'w');
    text(s.group, 198, y, 'u3');
    text(s.what + (s.spell ? '. SPELLS' : ''), 232, y, s.spell && tagged ? 'm2' : 'c3');
    if (hover){
      Input.cursor = 'pointer';
      if (Input.click){ if (tagged) b.tags = b.tags.filter(id => id !== s.id); else if (b.tags.length < 3) b.tags.push(s.id); }
    }
  });
}

function stepReview(b){
  const tip = drawSheetBody(createCharacter(b), 108, 26);
  if (tip) drawTip(tip, 104, 160, 272, 66);
  else { text('HOVER OVER A STAT, SKILL OR SPELL TO SEE WHAT IT DOES.', 108, 172, 'c3'); text((b.hard ? 'HARD MODE. ' : '') + (b.permadeath ? 'DEATH IS PERMANENT. ' : '') + (b.spellBlight ? 'SPELL BLIGHT. ' : '') + 'PRESS BEGIN WHEN YOU ARE READY.', 108, 182, b.hard || b.permadeath || b.spellBlight ? 'h3' : 'c4'); }
}
