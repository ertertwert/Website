/* panels.js
   Pop-up panels shared by every screen: the character sheet and the options. */

const pct = n => n + '%';
/* The lines of derived numbers shown beside the hero and on the sheet. */
function derivedLines(d){
  return [
    ['HEALTH', d.maxHp, '20 + 6 X ENDURANCE. AT 0 YOU DIE.'],
    ['ACTION PTS', d.ap, '6 + HALF AGILITY. SPENT EVERY TURN ON MOVING, ATTACKING AND CASTING.'],
    ['EVASION', d.evasion, "2 X AGILITY PLUS ARMOUR. TAKEN STRAIGHT OFF AN ATTACKER'S CHANCE TO HIT YOU."],
    ['CRITICAL', pct(d.crit), 'EQUAL TO LUCK. A CRITICAL HIT DOES DOUBLE DAMAGE. THE SAME CHANCE GIVES YOU A LUCKY DODGE.'],
    ['FOCUS', d.maxFocus, '10 + 4 X INTELLIGENCE. SPENT ON SPELLS. ' + d.focusRegen + ' RETURNS EACH TURN IN A FIGHT. OUTSIDE A FIGHT ONLY REST (A CAMP OR A BED) OR ASHBLOOM TEA BRINGS IT BACK.'],
    ['WARD', pct(d.ward), '2 X ENDURANCE PLUS GEAR. RESISTS ARCANE DAMAGE AND SPELLS AIMED AT THE MIND.'],
    ['MELEE DMG', (d.meleeBonus >= 0 ? '+' : '') + d.meleeBonus, 'STRENGTH - 5. ADDED TO MELEE DAMAGE, AND HALF OF IT TO THROWN WEAPONS.'],
    ['CARRY', d.carry + ' KG', '10 + 5 X STRENGTH. HOW MUCH YOU CAN HAUL ONCE THERE IS AN INVENTORY.'],
    ['SIGHT', d.sight, '6 + PERCEPTION, IN TILES.'],
    ['INITIATIVE', d.initiative, 'AGILITY + PERCEPTION, PLUS A ROLL OF 1 TO 10 WHEN A FIGHT STARTS. HIGHEST ACTS FIRST.'],
    ['SKILL PTS', d.skillPoints, '5 + INTELLIGENCE, GAINED EVERY LEVEL.']];
}
const Sheet = { scroll:0, drag:null };      // scroll: how far the third column has been scrolled, in pixels. drag: set while its scroll bar is held
const SHEET_VIEW = 126, SHEET_STEP = 16;    // the height of its window, and how far one notch of the wheel moves it
/* The character sheet's three columns, with its top-left corner at (x, y).
   Returns the description of the stat or skill under the pointer, if any. */
function drawSheetBody(ch, x, y){
  let tip = null;
  /* highlights a row under the pointer and remembers its description */
  const row = (rx, ry, w, about) => { if (pointerIn(rx - 2, ry - 2, w + 4, 8)){ rect(rx - 2, ry - 2, w + 4, 8, 'u3'); tip = about; } };
  text('STATS', x, y, 'b3');
  STAT_KEYS.forEach((k, n) => {
    row(x, y + 9 + n*8, 68, STATS[k].name + ': ' + STATS[k].about);
    text(STATS[k].name, x, y + 9 + n*8, 'c4'); textRight(ch.stats[k], x + 68, y + 9 + n*8, 'w'); });
  const lines = derivedLines(derive(ch.stats, ch.armour));
  if (ch.maxHp){ lines[0][1] = ch.maxHp; lines[1][1] = ch.maxAp; lines[2][1] = ch.evasion; lines[3][1] = pct(ch.crit); lines[4][1] = ch.maxFocus;
    lines[5][1] = pct(ch.ward); lines[6][1] = (ch.meleeBonus >= 0 ? '+' : '') + ch.meleeBonus; lines[7][1] = ch.carry + ' KG'; }   // with levels, gear and weight applied
  lines.slice(0, 8).forEach(([label, v, about], n) => {
    row(x, y + 72 + n*8, 68, label + ': ' + about);
    text(label, x, y + 72 + n*8, 'c3'); textRight(v, x + 68, y + 72 + n*8, 'w'); });

  const x2 = x + 86;
  text('SKILLS', x2, y, 'b3'); text('* TAGGED', x2 + 36, y, 'c3');
  SKILLS.forEach((s, n) => {
    const tagged = ch.tags.includes(s.id);
    row(x2, y + 9 + n*8, 72, s.name + ': ' + s.what + '. STARTS AT 15 + 3 X ' + STATS[s.main].name + ' + ' + STATS[s.second].name + '.'
      + (tagged ? ' TAGGED: +' + TAG_BONUS + ', GROWS TWICE AS FAST.' : '') + (s.spell ? nextSpellText(ch, s.id) : ''));
    text(s.name, x2, y + 9 + n*8, tagged ? 'b3' : 'c4');
    textRight(ch.skills[s.id] + (tagged ? '*' : ' '), x2 + 72, y + 9 + n*8, tagged ? 'b3' : 'w');
  });

  /* The third column can grow longer than the panel (spells, perks), so it is a list that scrolls.
     First gather its lines, then draw the ones in view. The mouse wheel moves it, and so does dragging the bar beside it. */
  const x3 = x + 176, list = [];                 // list: { text, colour, about (hover text), gap (space above) }
  const section = (title, lines, colour = 'c4') => {
    list.push({ text:title, colour:'b3', gap: list.length ? 5 : 0 });
    for (const line of lines){
      const l = typeof line === 'string' ? { text:line } : line;
      for (const part of wrap(l.text, 22)) list.push({ text:part, colour:l.colour || colour, about:l.about });
    }
  };
  section('ORIGIN', [ch.origin.name, ...heroTitles()]);          // arena.js: titles you have won
  section('WEAPONS', ch.weapons.map(inst => itemName({ kind:'weapon', inst })));
  section('WORN', ch.head === HEADS.none ? [ch.armour.name] : [ch.armour.name, ch.head.name]);
  if (ch.spells.length) section('SPELLS', ch.spells.map(s => ({ text:s.name, colour:'m2', about:s.name + ': ' + s.about + ' ' + s.ap + ' AP, ' + s.focus + ' FOCUS.' })));
  else section('SPELLS', ['NONE'], 'c3');
  /* perks, or the first few things in the pack when there are none yet */
  if ((ch.marks || []).length) section('BLIGHT MARKS', markLines(ch));          // growth.js
  if (ch.perks.length) section('PERKS', ch.perks.map(id => { const p = PERK_BY_ID[id]; return { text:p.name, colour:p.level ? 'm2' : 'c4', about:p.name + ': ' + p.about }; }));
  else {
    const carried = packItems(ch).map(itemName);
    section('IN THE PACK', !carried.length ? ['NOTHING'] : carried.length > 3 ? [...carried.slice(0, 2), '+' + (carried.length - 2) + ' MORE (I)'] : carried, 'c4');
  }
  const total = list.reduce((sum, l) => sum + 8 + (l.gap || 0), 0), most = Math.max(0, total - SHEET_VIEW);
  Sheet.scroll = clamp(Sheet.scroll + Input.wheel * SHEET_STEP, 0, most);
  c.save(); c.beginPath(); c.rect(x3 - 2, y - 2, 96, SHEET_VIEW + 2); c.clip();              // nothing is drawn outside the window
  let yy = y - Sheet.scroll;
  for (const l of list){
    yy += l.gap || 0;
    if (yy > y - 10 && yy < y + SHEET_VIEW){
      if (l.about && yy >= y - 2 && yy + 6 <= y + SHEET_VIEW) row(x3, yy, 86, l.about);
      text(l.text, x3, yy, l.colour);
    }
    yy += 8;
  }
  c.restore();
  if (most){                                     // the scroll bar: a track, and a thumb as long as the share of the list you can see
    const top = y - 2, thumb = Math.max(10, Math.round(SHEET_VIEW * SHEET_VIEW / total)), room = SHEET_VIEW - thumb;
    let at = Math.round(room * Sheet.scroll / most);
    /* dragging: press on the thumb and move, or press anywhere on the track to bring the thumb there.
       Sheet.drag remembers where on the thumb you took hold, so it does not jump under the pointer. */
    const over = pointerIn(x3 + 88, top, 8, SHEET_VIEW);
    if (over) Input.cursor = 'pointer';
    if (over && Input.click) Sheet.drag = Input.y >= top + at && Input.y < top + at + thumb ? Input.y - (top + at) : thumb / 2;
    if (!Input.down) Sheet.drag = null;
    if (Sheet.drag != null){ at = clamp(Math.round(Input.y - Sheet.drag - top), 0, room); Sheet.scroll = Math.round(most * at / room); }
    rect(x3 + 90, top, 3, SHEET_VIEW, 'u3'); rect(x3 + 90, top + at, 3, thumb, over || Sheet.drag != null ? 'b3' : 'b2');
  }
  return tip;
}

/* A description in its own solid box, so nothing behind it can show through. */
function drawTip(tip, x, y, w, chars){
  if (!tip) return;
  const lines = wrap(tip, chars).slice(0, 4);
  frame(x, y, w, 8 + lines.length * 7, 'u2');
  lines.forEach((l, n) => text(l, x + 5, y + 5 + n*7, 'w'));
}

/* A 9 x 9 button for tight rows. Returns true on the frame it is clicked. */
function smallButton(x, y, label, disabled){
  const hover = !disabled && pointerIn(x, y, 11, 9);
  rect(x, y, 11, 9, 'k'); rect(x + 1, y + 1, 9, 7, hover ? 'u3' : 'u2');
  textCentre(label, x + 5.5, y + 2, disabled ? 'u3' : hover ? 'b3' : 'w');
  if (hover) Input.cursor = 'pointer';
  return hover && Input.click;
}
const Options = { sure:false };       // has EXIT TO TITLE been clicked once?
/* Back to the title screen. The game in progress is dropped: load a save to return to it. */
function exitToTitle(){
  tweens.length = 0;                   // stop anything still animating
  Options.sure = false; Title.saves = null;
  App.overlay = null; App.screen = 'title';
}
const LevelUp = { base:{}, spent:{} };
/* Opens whatever a level has left to choose: skill points first, then a perk. */
function openLevelUp(){
  const ch = world.hero;
  LevelUp.base = { ...ch.skills }; LevelUp.spent = {}; LevelUp.perk = null;
  if (ch.pointsToSpend) App.overlay = 'levelup'; else if (ch.perksToPick) App.overlay = 'perk';
}

const Overlays = {
  sheet(){
    dim(); frame(42, 8, 300, 190, 'u1');
    const ch = world.hero;
    text(ch.name + ' - LEVEL ' + ch.level + ' - ' + ch.xp + '/' + xpForLevel(ch.level + 1) + ' XP', 50, 14, 'w');
    const tip = drawSheetBody(ch, 50, 25);
    textRight('HOVER FOR DETAILS', 334, 14, 'c3');
    drawTip(tip, 46, 162, 240, 58);
    if ((ch.pointsToSpend || ch.perksToPick) && world.mode === 'explore' && uiButton(292, 165, 44, 'LEVEL UP', { hot:true })) openLevelUp();
    if (uiButton(292, 180, 44, 'CLOSE')) App.overlay = null;
  },
  /* Spending skill points after a level. Minus only takes back points placed
     since the panel was opened; once you press DONE they are locked in. */
  levelup(){
    const ch = world.hero;
    dim(); frame(62, 8, 260, 190, 'u1');
    text('LEVEL ' + ch.level, 70, 14, 'b3');
    textRight('POINTS LEFT: ' + ch.pointsToSpend, 314, 14, ch.pointsToSpend ? 'm2' : 'c3');
    let about = 'A RAISE IS +1, OR +2 IF TAGGED (*). THE COST IN POINTS GROWS WITH THE SKILL.', spellLine = null;      // spellLine: shown at the bottom while pointing at a magic skill
    SKILLS.forEach((s, n) => {
      const y = 33 + n*10, tagged = ch.tags.includes(s.id), paid = LevelUp.spent[s.id] || (LevelUp.spent[s.id] = []), spent = paid.length, v = ch.skills[s.id], cost = skillCost(v);
      if (pointerIn(66, y - 2, 252, 10)){ rect(66, y - 2, 252, 10, 'u2'); about = s.name + ': ' + s.what + '. ' + STATS[s.main].name + ' AND ' + STATS[s.second].name + '.'; if (s.spell){ const need = spellNeed(ch, s.id); spellLine = need ? 'NEXT: ' + need : 'YOU KNOW EVERY ' + s.name + ' SPELL.'; } }
      text(s.name + (tagged ? ' *' : ''), 70, y, tagged ? 'b3' : 'w');
      text(s.group, 142, y, 'u3');
      textRight(v, 222, y, spent ? 'm3' : 'w');
      if (spent) text('+' + (v - LevelUp.base[s.id]), 228, y, 'm2');
      /* paid remembers what each raise cost, so minus can hand the same points back */
      if (smallButton(270, y - 2, '-', !spent)) ch.pointsToSpend += paid.pop();
      if (smallButton(284, y - 2, '+', ch.pointsToSpend < cost || v >= SKILL_MAX)){ paid.push(cost); ch.pointsToSpend -= cost; }
      if (v < SKILL_MAX) text(cost + ' PT', 299, y, ch.pointsToSpend < cost ? 'u3' : 'c3');
      ch.skills[s.id] = Math.min(SKILL_MAX, LevelUp.base[s.id] + paid.length * skillStep(ch, s.id));
    });
    wrap(about, 62).slice(0, 1).forEach(l => text(l, 70, 23, 'c3'));
    if (spellLine) text(spellLine, 70, 187, 'm2'); else if (ch.pointsToSpend) text('UNSPENT POINTS ARE KEPT FOR LATER.', 70, 187, 'c3');
    if (uiButton(270, 183, 44, ch.perksToPick ? 'NEXT' : 'DONE', { hot: !ch.pointsToSpend })){
      App.overlay = ch.perksToPick ? 'perk' : null;
      checkSpells(ch);               // rules.js: the points are locked in now, so a spell they earned is learned at once
    }
  },
  /* Choosing a perk at every third level. */
  perk(){
    const ch = world.hero;
    let list = perksOffered(ch);                                           // rules.js: master perks join the list at level 15, legend perks at 30 in a new game plus
    if (list.length > 18) list = list.filter(p => !hasPerk(ch, p.id));      // too many to fit: leave out the ones you already have (they are on your sheet)
    const step = list.length > 12 ? 8 : 11, legend = Game.plus && ch.level >= LEGEND_LEVEL;          // the rows close up to fit
    dim(); frame(52, 4, 280, 208, 'u1');
    text('CHOOSE A PERK', 60, 10, 'b3'); textRight('LEVEL ' + ch.level, 324, 10, 'c3');
    let shown = LevelUp.perk;
    list.forEach((p, n) => {
      const y = 22 + n*step, owned = hasPerk(ch, p.id), ok = !owned && meetsPerk(ch, p), picked = LevelUp.perk === p, hover = pointerIn(56, y - 2, 272, step);
      if (picked || hover) rect(56, y - 2, 272, step, picked ? 'u3' : 'u2');
      if (picked) rect(56, y - 2, 2, step, 'm2');
      text(p.name + (p.plus ? ' **' : p.level ? ' *' : ''), 62, y + (step > 8 ? 1 : 0), owned ? 'u3' : ok ? (picked ? 'm3' : p.level ? 'm2' : 'b3') : 'c3');
      textRight(owned ? 'ALREADY YOURS' : perkNeedText(p), 322, y + (step > 8 ? 1 : 0), owned ? 'u3' : ok ? 'c4' : 'h3');
      if (hover){ shown = p; if (ok){ Input.cursor = 'pointer'; if (Input.click) LevelUp.perk = p; } }
    });
    wrap(shown ? shown.name + ': ' + shown.about : legend ? 'PICK ONE PERK. * MASTER PERKS, ** LEGEND PERKS. RED REQUIREMENTS ARE NOT MET YET.' : ch.level >= MASTER_LEVEL ? 'PICK ONE PERK. THOSE MARKED * ARE MASTER PERKS. RED REQUIREMENTS ARE NOT MET YET.' : 'PICK ONE PERK. RED REQUIREMENTS ARE NOT MET YET.', 66).slice(0, 2).forEach((l, n) => text(l, 60, 172 + n*7, shown ? 'w' : 'c3'));
    if (uiButton(60, 193, 60, 'TAKE PERK', { disabled: !LevelUp.perk, hot: !!LevelUp.perk })){
      takePerk(ch, LevelUp.perk); say(world, 'NEW PERK: ' + LevelUp.perk.name + '.', 'm2');
      LevelUp.perk = null; if (!ch.perksToPick) App.overlay = null;
    }
    if (uiButton(280, 193, 44, 'LATER')) App.overlay = null;
  },
  options(){
    const playing = App.screen === 'play' || App.screen === 'worldmap';
    dim(); frame(72, 6, 240, 200, 'u1');
    text('OPTIONS', 82, 13, 'b3'); textRight('ESC', 302, 13, 'c3');
    /* one row per option. Pointing at a row explains it at the bottom of the panel. */
    let about = 'F TOGGLES FULLSCREEN, V CHANGES THE SCREEN SIZE AND C THE CRT FILTER AT ANY TIME. CTRL+S QUICK SAVES.';
    const row = (label, y, choices, value, set, help, locked = () => false) => {
      if (pointerIn(76, y - 2, 232, 15)){ rect(76, y - 2, 232, 15, 'u2'); about = help; }
      text(label, 82, y + 3, 'w');
      const w = choices.length === 2 ? 46 : choices.length === 3 ? 46 : 35;
      choices.forEach(([name, v], n) => { if (uiButton(150 + n * (w + (choices.length === 4 ? 2 : 4)), y, w, name, { hot: value === v, disabled: locked(v) })) set(v); });
    };
    const offOn = [['OFF', false], ['ON', true]], loud = [['OFF', 0], ['LOW', .33], ['MID', .66], ['HIGH', 1]];
    /* daylight is locked until the first main quest is finished: see lightFree() in palette.js */
    const free = lightFree();
    row('LIGHT', 22, [['AUTO','auto'],['DAY','day'],['NIGHT','night']], free ? Settings.light : 'night', v => { Settings.light = v; saveSettings(); },
      free ? 'AUTO FOLLOWS THE GAME CLOCK: DAY COLOURS UNTIL 19:00, THEN WITCHLIGHT.'
           : 'THE WORLD IS DARK. AUTO AND DAY UNLOCK IN A GAME WHERE YOU HAVE FINISHED THE SISTER LAMP ON THE GREY SHORE, AND IN NEW GAME PLUS.',
      v => !free && v !== 'night');
    /* hard mode, permadeath and spell blight are chosen when a game is started and cannot be changed afterwards */
    if (pointerIn(76, 37, 232, 15)){ rect(76, 37, 232, 15, 'u2'); about = 'HARD MODE, PERMADEATH AND SPELL BLIGHT ARE CHOSEN WHEN YOU START A NEW GAME. THEY CANNOT BE CHANGED AFTERWARDS.'; }
    text('THIS GAME', 82, 42, 'w');
    const chosen = [Game.hard && 'HARD', Game.permadeath && 'PERMADEATH', Game.spellBlight && 'SPELL BLIGHT', Game.plus && 'PLUS ' + Game.plus].filter(Boolean);
    text(!playing ? 'CHOSEN AT NEW GAME' : chosen.join(', ') || 'NORMAL', 150, 42, playing && chosen.length ? 'h3' : 'c3');
    row('FULLSCREEN', 53, offOn, isFullscreen(), v => setFullscreen(v), 'FILL THE WHOLE SCREEN. F TOGGLES IT AT ANY TIME. HOLD ESC TO LEAVE.');       // main.js
    if (pointerIn(76, 67, 232, 15)){ rect(76, 67, 232, 15, 'u2'); about = 'V CHANGES THE SIZE AT ANY TIME. WHOLE-NUMBER SIZES KEEP THE PIXELS CRISP.'; }
    text('SCREEN SIZE', 82, 72, 'w');
    if (uiButton(150, 69, 146, sizeLabel())) nextSize();
    row('CRT FILTER', 85, offOn, Settings.crt, v => setCrt(v), 'MAKES THE GAME LOOK LIKE AN OLD GLASS SCREEN: SCANLINES, A SOFT GLOW AND DARK CORNERS. C TOGGLES IT AT ANY TIME.');       // main.js
    row('SOUND', 101, loud, Settings.sound, v => { Settings.sound = v; saveSettings(); playSound('hit'); }, 'HOW LOUD THE SOUND EFFECTS ARE.');
    row('MUSIC', 117, loud, Settings.music, v => { Settings.music = v; saveSettings(); },
      'HOW LOUD THE MUSIC IS. MUSIC PLAYS FROM YOUR OWN MP3 FILES IN THE MUSIC FOLDER: SEE THE NOTES AT THE TOP OF MUSIC.JS.');
    rect(82, 150, 220, 1, 'u3');
    wrap(about, 54).slice(0, 3).forEach((l, n) => text(l, 82, 156 + n * 7, 'c3'));
    if (uiButton(82, 186, 62, 'SAVE / LOAD', { hint:'SAVED GAMES. CTRL+S QUICK SAVES.' })) openSaves();       // save.js
    /* leaving throws away anything not saved, so the button asks twice */
    if (playing && uiButton(148, 186, 76, Options.sure ? 'SURE? NOT SAVED' : 'EXIT TO TITLE', { hot: Options.sure })){
      if (Options.sure) exitToTitle(); else Options.sure = true;
    } else if (Input.click) Options.sure = false;
    if (uiButton(260, 186, 44, 'CLOSE')){ App.overlay = null; Options.sure = false; }
  }
};
