/* combat.js
   The world state and everything that can happen in it: walking, the turn
   order, the hero's actions and the enemy's choices. Nothing here draws.
   Actions are async functions so they can wait for their animations. */

/* Build the state of one area. area is an entry from AREAS, or a generated encounter. */
function newWorld(ch, area, clock, arrive){
  const world = {
    area,
    hero:null, enemies:[], npcs:[], allies:[], actors:[], homes:{}, objects:[], statics:[], containers:[],
    stairs:{},                   // where the '>' and '<' stairs are, if this floor has any
    mode:'explore',              // 'explore' | 'combat' | 'over'
    result:null,                 // 'won' | 'dead' once the fight is settled
    clock,                       // minutes since the first midnight
    round:0, order:[], turnIndex:0, turn:null,
    busy:false,                  // true while an action is animating
    aim:false, casting:null,     // aimed-shot toggle; index of the spell being targeted
    spellMenu:false,             // is the spell list open?
    look:{ x:0, y:0, nowX:0, nowY:0 },       // how far WASD or the arrow keys have slid the view
    log:[], floaters:[], shots:[], cam:null, xpGained:0, fightXp:0, fightKills:0, fightHides:0, levelsGained:0
  };
  mapN = world.size = area.size || MAP_N;          // map.js: big places say how big they are
  for (let j = 0; j < mapN; j++){
    world.objects.push([]);
    for (let i = 0; i < mapN; i++){
      const ch2 = area.objects[j][i], type = OBJECT_TYPES[ch2] || null;
      world.objects[j].push(type);
      if (type) world.statics.push({ i, j, type, code: ch2 });
      const loot = area.loot && (area.loot[ch2 + '@' + i + ',' + j] || area.loot[ch2]);
      if (loot) world.containers.push({ i, j, code:ch2, name:loot.name, items:thinPurse(loot.items()), lock:loot.lock || 0, trap:loot.trap || 0, machine:loot.machine || 0 });
      if (ch2 === 'H') world.entry = { i, j };
      if (type && type.stairs) world.stairs[ch2] = { i, j };
      /* enemies: the shared letters in ENEMY_CODES, or letters of the area's own (area.foes, used on the Grey Shore) */
      const foe = (area.foes && area.foes[ch2]) || ENEMY_CODES[ch2];
      if (foe) world.enemies.push(newEnemy(ENEMIES[foe], i, j));
      if (area.people && area.people[ch2]){ world.npcs.push(newNpc(area.people[ch2], i, j)); world.homes[area.people[ch2]] = { i, j }; }          // town.js
    }
  }
  placeHero(world, ch, arrive);
  if (area.intro) say(world, area.intro, 'c4');
  return world;
}
/* Stand the hero on the area's arrival tile, ready to explore. arrive: '<' or '>' to come in by those stairs instead. */
function placeHero(world, ch, arrive){
  const { i, j } = (arrive && world.stairs[arrive]) || world.entry || world.stairs['<'];
  world.hero = Object.assign(ch, { kind:'hero', i, j, x:i, y:j, facing:1, guard:0, conditions:{}, alive:true, shake:0, walkFrame:0 });
  world.cam = null; world.result = null; world.casting = null; world.spellMenu = false;
  placeAllies(world);                // party.js: companions arrive beside you; also fills world.actors
}
function newEnemy(def, i, j){
  const hard = Game.hard, plus = Game.plus || 0;                // rules.js: hard mode and new game plus both toughen every enemy
  const hp = Math.round(def.hp * (hard ? HARD.enemyHp : 1) * (1 + PLUS.hp * plus) + PLUS.hpFlat * plus);
  const grow = n => Math.round(n * (1 + PLUS.dmg * plus) + PLUS.dmgFlat * plus);
  return { kind:'enemy', def, name:def.name, i, j, x:i, y:j, facing:-1,
    hp, maxHp:hp, ap:0, maxAp:def.ap, guard:0,
    evasion:def.evasion + (hard ? HARD.enemyEvasion : 0) + PLUS.evasion * plus,
    skill:def.attack.skill + (hard ? HARD.enemySkill : 0) + PLUS.skill * plus,
    dmg:def.attack.dmg.map(grow),                                 // the damage of its blows, lowest and highest
    xp:Math.round(def.xp * (1 + PLUS.xp * plus)),                 // what it is worth
    armour:{ physical:def.armour.physical + PLUS.armour * plus, burn:def.armour.burn + PLUS.armour * plus },
    ward:def.ward, luckyDodge:def.LCK, conditions:{}, alive:true, shake:0 };
}

function say(world, text, colour = 'w'){ world.log.push({ text, colour }); if (world.log.length > 40) world.log.shift(); }
function floater(world, actor, text, colour){ world.floaters.push({ x:actor.x, y:actor.y, text, colour, age:0 }); }
/* Evasion right now: base plus the bonus for AP left unspent last turn. */
const evasionOf = actor => actor.evasion + actor.guard;
function face(actor, target){
  const dx = (target.i - actor.i) - (target.j - actor.j), dy = (target.i - actor.i) + (target.j - actor.j);
  if (dx) actor.facing = dx > 0 ? 1 : -1;
  if (dy) actor.back = dy < 0;          // the target is further up the screen: we see the actor's back (art.js draws it for people)
}

/* ---------- walking ---------- */
const WALK_MS = 280;             // time to walk one tile
async function stepTo(actor, t){
  face(actor, t);
  if (actor.kind === 'hero') playSound('step');
  const fi = actor.i, fj = actor.j;
  actor.sideways = t.i - fi !== t.j - fj;             // false when the step goes straight up or down the screen: those keep the front and back views (fidget.js)
  actor.i = t.i; actor.j = t.j;                       // claim the tile at once
  /* One tile is one full step: first one leg, then the other. */
  await tween(actor.kind === 'hero' ? WALK_MS : WALK_MS * .8, k => {
    actor.x = fi + (t.i - fi) * k; actor.y = fj + (t.j - fj) * k;
    actor.walkFrame = k >= 1 ? 0 : k < .5 ? 1 : 2;
  });
}
/* Walk the hero along a path. In a fight each tile costs 1 AP. While
   exploring each tile takes 5 minutes, and a hound may notice you.
   Space stops the walk at the next tile (play.js sets world.stopWalk): you keep the AP not yet spent.
   Returns true if the whole path was walked. */
async function heroWalk(world, path){
  if (world.busy) return;
  world.busy = true; world.look.x = world.look.y = 0;
  world.walking = true; world.stopWalk = false;
  const hero = world.hero;
  let leaving = false, stairs = null, walked = 0;
  for (const t of path){
    if (world.stopWalk){ if (world.mode === 'combat') say(world, 'YOU STOP SHORT. ' + hero.ap + ' AP LEFT.', 'c4'); break; }
    if (world.mode === 'combat'){ if (hero.ap < 1) break; hero.ap--; }
    walked++;
    /* a companion standing in the way swaps places with you */
    const friend = world.mode === 'explore' && world.allies.find(a => a.alive && a.i === t.i && a.j === t.j);
    if (friend) allyStep(friend, { i:hero.i, j:hero.j });
    await stepTo(hero, t);
    if (world.mode === 'explore'){
      followHero(world);
      world.clock += 5;
      if (enemyNotices(world)){ await startCombat(world); break; }
    }
    /* Road ends lead out. In a fight you can only leave with no enemy next to you. */
    const here = objectAt(world, hero.i, hero.j);
    if (here && here.exit){
      if (world.mode === 'combat'){
        if (world.enemies.some(e => e.alive && tileDist(e, hero) <= 1)){ say(world, 'YOU CANNOT BREAK AWAY WITH AN ENEMY ON YOU.', 'h3'); continue; }
        world.mode = 'explore'; world.turn = null; hero.guard = 0;
        say(world, 'YOU BREAK AWAY AND RUN.', 'c4');
      }
      leaving = true; break;
    }
    /* stairs lead to another floor, but not in the middle of a fight */
    if (here && here.stairs && world.mode === 'explore'){ stairs = world.area.objects[hero.j][hero.i]; break; }
  }
  /* give stragglers a moment to catch up */
  for (let n = 0; n < 3 && !leaving && !stairs && world.mode === 'explore' && followHero(world); n++) await wait(WALK_MS * .8);
  world.busy = false; world.walking = false;
  if (leaving) leaveArea();
  if (stairs) takeStairs(world, stairs);          // worldmap.js
  return walked === path.length && !leaving && !stairs;
}
/* A melee attack on an enemy out of reach: walk up to it, then strike if there is AP left for the blow.
   Stopping the walk with Space calls off the attack too. */
async function heroCharge(world, target, path){
  if (world.busy || world.mode !== 'combat') return;
  const arrived = await heroWalk(world, path);
  if (arrived && world.mode === 'combat' && world.turn === world.hero && target.alive) await heroAttack(world, target);
}
/* Sneak's other use: strike an enemy that has not noticed you. (guess) */
const AMBUSH_HIT = 20, ambushCrit = hero => Math.min(75, Math.floor(hero.skills.sneak / 2));
async function heroAmbush(world, target){
  if (world.busy || world.mode !== 'explore') return;
  world.busy = true;
  await startCombat(world, false, target);
  world.busy = false;
}
const PACK_RANGE = 4;             // (guess) hounds this close to an alerted one join its fight
/* Sneak shortens how far away an enemy notices you: one tile for every 40 points, never below 2. (guess) */
const noticeRange = (world, e) => Math.max(2, e.def.notice - Math.floor(world.hero.skills.sneak / 40));
const notices = (world, e) => tileDist(e, world.hero) <= noticeRange(world, e) && hasLineOfSight(world, e, world.hero);
function enemyNotices(world){ return world.enemies.some(e => e.alive && notices(world, e)); }

/* ---------- turn order ---------- */
/* ambushed: an enemy the hero has crept up on (heroAmbush, below). The hero then acts first. */
async function startCombat(world, everyone, ambushed){
  world.mode = 'combat'; world.round = 1; world.casting = null; world.windUsed = false; world.ambush = !!ambushed;
  /* Only hounds that have noticed you, and any packmates close to them, join.
     Others elsewhere on the map stay where they are for a later fight. */
  const alert = world.enemies.filter(e => e.alive && (everyone || e === ambushed || notices(world, e)));
  const pack = world.enemies.filter(e => e.alive && alert.some(a => tileDist(a, e) <= PACK_RANGE));
  settleAllies(world);
  for (const a of world.allies) a.used = {};          // once-a-fight tricks (hound.js)
  const fighters = [world.hero, ...world.allies.filter(a => a.alive), ...pack];
  world.fightXp = 0; world.fightKills = 0; world.fightHides = 0;
  for (const a of fighters){
    const base = a.kind === 'hero' ? a.initiative : a.def.AGI + a.def.PER;
    a.init = base + roll(1, 10);
  }
  /* Highest initiative first. Ties go to higher Luck, then to the player. */
  const luck = a => a.kind === 'hero' ? a.stats.LCK : a.def.LCK;
  fighters.sort((a, b) => b.init - a.init || luck(b) - luck(a) || (a.kind === 'hero' ? -1 : 1));
  if (ambushed){ fighters.splice(fighters.indexOf(world.hero), 1); fighters.unshift(world.hero); }
  world.order = fighters; world.turnIndex = -1;
  playSound(pack.every(e => e.def.hound) ? 'growl' : 'alarm');
  say(world, (ambushed ? 'AMBUSH! THEY HAVE NOT SEEN YOU. YOU ACT FIRST, AND YOUR FIRST BLOW HAS +' + AMBUSH_HIT + ' TO HIT AND +' + ambushCrit(world.hero) + '% CRITICAL.' : pack.every(e => e.def.big) ? 'IT HAS SEEN YOU, AND IT IS HUNGRY.' : pack.every(e => e.def.hound) ? 'THE HOUNDS HAVE YOUR SCENT.' : 'YOU HAVE BEEN SEEN.') + ' INITIATIVE: ' + fighters.map(a => (a.kind === 'hero' ? 'YOU' : a.kind === 'ally' ? a.name.split(' ')[0] : a.name.split(' ').pop()) + ' ' + a.init).join(', ') + '.', 'h3');
  await wait(500);
  await nextTurn(world);
}
/* Hand the turn on until it is the hero's, running enemy turns on the way. */
async function nextTurn(world){
  while (world.mode === 'combat'){
    world.turnIndex++;
    if (world.turnIndex >= world.order.length){ world.turnIndex = 0; world.round++; world.clock++; }
    const actor = world.order[world.turnIndex];
    if (!actor.alive) continue;
    world.turn = actor; world.look.x = world.look.y = 0;
    actor.ap = actor.maxAp; actor.guard = 0;
    if (actor.conditions.stunned){ say(world, 'THE ' + actor.name + ' IS DAZED AND LOSES ITS TURN.', 'm2'); await wait(350); endOfTurn(actor); continue; }      // the Daze spell
    if (actor.kind === 'hero'){
      if (world.round > 1) actor.focus = Math.min(actor.maxFocus, actor.focus + actor.focusRegen);
      return;                                        // wait for the player
    }
    if (actor.kind === 'ally') await allyTurn(world, actor); else await enemyTurn(world, actor);       // party.js
    endOfTurn(actor);
  }
}
/* Unspent AP becomes Evasion (+4 each, up to +20). Conditions count down. */
function endOfTurn(actor){
  actor.guard = Math.min(20, 4 * actor.ap);
  for (const name of Object.keys(actor.conditions))
    if (--actor.conditions[name] <= 0) delete actor.conditions[name];
}
async function heroEndTurn(world){
  if (world.busy || world.turn !== world.hero) return;
  world.busy = true; world.casting = null; world.ambush = false;
  const hero = world.hero;
  if (hero.ap > 0) say(world, 'YOU HOLD ' + hero.ap + ' AP BACK: +' + Math.min(20, 4 * hero.ap) + ' EVASION.', 'c4');
  endOfTurn(hero);
  await nextTurn(world);
  world.busy = false;
}
/* After every blow: is the fight over? */
function checkEnd(world){
  if (world.mode !== 'combat') return;
  const hero = world.hero;
  if (!hero.alive){
    world.mode = 'over'; world.result = 'dead'; world.turn = null;
    if (Game.permadeath && Game.slot) deleteSlot(Game.slot);          // save.js: permadeath, chosen at new game
    world.anySaves = anySaves(); return;
  }
  if (world.order.every(a => a.kind !== 'enemy' || !a.alive)){
    world.mode = 'explore'; world.result = 'won'; world.turn = null; world.casting = null; hero.guard = 0; hero.conditions = {};
    for (const a of world.allies) a.guard = 0;
    world.xpGained = world.fightXp;
    world.levelsGained = grantXp(hero, world.xpGained);
    for (const id in hero.thrownBack || {}) takeItem(hero, makeWeapon(id, 0, hero.thrownBack[id]));      // thrown knives are picked back up, each kind as itself
    hero.thrownBack = {};
    if (hero.thrown) takeItem(hero, makeWeapon('throwKnife', 0, hero.thrown));              // (a fight saved before knives came in kinds)
    hero.thrown = 0;
    say(world, 'THE FIGHT IS WON. +' + world.xpGained + ' XP.', 'b3');
    if (world.fightHides){ takeItem(hero, makeStack('hide', world.fightHides)); say(world, 'YOU SKIN ' + world.fightHides + (world.fightHides === 1 ? ' HIDE' : ' HIDES') + ' WORTH KEEPING.', 'c4'); }
    if (world.levelsGained) say(world, 'YOU REACH LEVEL ' + hero.level + '! ' + hero.pointsToSpend + ' SKILL POINTS TO SPEND.' + (hero.perksToPick ? ' AND A PERK TO CHOOSE.' : ''), 'm2');
    afterFight(world);                           // ending.js: was that the last fight of the main quest?
  }
}

/* ---------- blows ---------- */
async function animateBlow(world, attacker, target, melee, colour){
  face(attacker, target);
  if (melee){
    const ox = attacker.x, oy = attacker.y, dx = (target.x - ox) * .35, dy = (target.y - oy) * .35;
    await tween(80, k => { attacker.x = ox + dx * k; attacker.y = oy + dy * k; });
    await tween(80, k => { attacker.x = ox + dx * (1-k); attacker.y = oy + dy * (1-k); });
  } else {
    const shot = { x:attacker.x, y:attacker.y, colour };
    world.shots.push(shot);
    await tween(40 + 22 * tileDist(attacker, target), k => {
      shot.x = attacker.x + (target.x - attacker.x) * k; shot.y = attacker.y + (target.y - attacker.y) * k; });
    world.shots.splice(world.shots.indexOf(shot), 1);
  }
}
function hurt(world, target, amount){
  target.hp = Math.max(0, target.hp - amount);
  target.shake = 220;
  if (target.hp <= 0 && target.kind === 'hero' && hasPerk(target, 'secondWind') && world.mode === 'combat' && !world.windUsed){      // master perk: once a fight
    world.windUsed = true; target.hp = 1; say(world, 'SECOND WIND! YOU SHOULD BE DEAD. YOU ARE NOT.', 'm2'); floater(world, target, 'SECOND WIND', 'm3'); }
  hurtSound(target, target.hp <= 0);              // sound.js
  if (target.hp > 0) return;
  target.alive = false; target.deadFor = 0;        // deaths.js: it falls, and leaves a body
  if (target.kind === 'enemy'){
    world.fightXp += target.xp; world.fightKills++;
    leaveCorpse(world, target);                  // deaths.js: what it carried stays with the body
    if (world.turn && world.turn.kind === 'ally' && world.turn.def.special) sootKilled();          // hound.js: he keeps count
    const hero = world.hero;
    if ((world.turn === hero || !world.turn) && hero.alive){          // legend perks (data.js): a kill on your own turn, by blade, shot or spell
      if (hasPerk(hero, 'reaper')){ hero.ap = Math.min(hero.maxAp, hero.ap + 1); say(world, 'REAPER: 1 ACTION POINT BACK.', 'm2'); }
      if (hasPerk(hero, 'redHarvest') && hero.hp < hero.maxHp){ hero.hp = Math.min(hero.maxHp, hero.hp + 10); floater(world, hero, '+10', 'm3'); }
    }
    if (target.def.hound && !target.def.noHide && d100() <= HIDE_CHANCE + world.hero.skills.survival / 2) world.fightHides++;      // skinned after the fight
    questEvent('kill', target);                  // quests.js
    if (target.def.trophy){ takeItem(world.hero, makeStack(target.def.trophy, 1)); say(world, 'YOU CUT A ' + STACKS[target.def.trophy].name.split(' ').pop() + ' FROM THE CARCASS.', 'b3'); }
  }
  if (target.kind === 'ally' && target.def.special){ say(world, target.name + ' GOES DOWN. HE WILL NOT GET UP UNTIL THE FIGHT IS OVER.', 'h3'); return; }          // hound.js
  if (target.kind === 'ally'){ Game.party.splice(Game.party.indexOf(target), 1); say(world, target.name + ' FALLS AND DOES NOT RISE.', 'h3'); return; }
  say(world, target.kind === 'hero' ? 'YOU FALL. THE ROAD KEEPS WHAT IT TAKES.' : 'THE ' + target.name + ' ' + (target.def.dies || 'CRUMBLES TO CINDERS.'), target.kind === 'hero' ? 'h3' : 'b3');
}
/* Write the log line and floating number for one resolved attack. */
function reportBlow(world, attacker, target, r, verb){
  const you = attacker.kind === 'hero';
  const called = a => a.kind === 'hero' ? 'YOU' : a.kind === 'ally' ? a.name : 'THE ' + a.name;
  const who = called(attacker), whom = called(target);
  const odds = ' (ROLLED ' + r.roll + ', NEEDED ' + r.chance + ')';
  if (r.dodged) playSound('dodge'); else if (!r.hit) playSound('miss'); else if (r.crit) playSound('crit');
  if (r.dodged){ say(world, (target.kind === 'hero' ? 'YOU TWIST' : whom + ' TWISTS') + ' ASIDE. LUCKY DODGE!', 'm2'); floater(world, target, 'DODGE', 'm3'); }
  else if (!r.hit){ say(world, who + (you ? ' MISS' : ' MISSES') + ' WITH ' + verb + '.' + odds, 'c3'); floater(world, target, 'MISS', 'c4'); }
  else {
    say(world, (r.crit ? 'CRITICAL! ' : '') + who + (you ? ' HIT ' : ' HITS ') + whom + ' WITH ' + verb + ' FOR ' + r.damage + '.' + odds, you ? 'w' : attacker.kind === 'ally' ? 'c4' : 'h3');
    floater(world, target, (r.crit ? '!' : '') + '-' + r.damage, r.crit ? 'b3' : 'w');
    hurt(world, target, r.damage);
  }
}

/* ---------- the hero's attack ---------- */
/* Can the hero attack this target right now, at what odds and cost?
   "why" is set when the answer is no. The screen uses this for its hint. */
function attackOptions(world, target){
  const hero = world.hero, w = hero.weapons[hero.active], d = w.def, dist = tileDist(hero, target);
  const melee = d.range === 1, cost = d.ap + (world.aim ? 1 : 0);
  let why = null;
  if (melee){ if (dist > 1) why = 'OUT OF REACH'; }
  else if (!hasLineOfSight(world, hero, target)) why = 'NO LINE OF SIGHT';
  else if (dist > d.range * 2) why = 'OUT OF RANGE';
  if (!why && d.mag && w.loaded <= 0) why = 'EMPTY - RELOAD';
  if (!why && d.thrown && w.count <= 0) why = 'NONE LEFT';
  if (!why && hero.ap < cost) why = 'NOT ENOUGH AP';
  const cover = !melee && hasCover(world, hero, target);
  const steady = hasPerk(hero, 'steadyAim') && (d.skill === 'guns' || d.skill === 'relic');
  const chance = hitChance({ skill:hero.skills[d.skill], acc:weaponAcc(w) + (steady ? 5 : 0) + (hasPerk(hero, 'masterAtArms') ? 10 : 0) + (world.ambush ? AMBUSH_HIT : 0), evasion:evasionOf(target), dist, range:d.range,
    cover, strShort:(d.str || 0) - hero.stats.STR, aimed:world.aim });
  return { weapon:w, cost, why, chance:chance || 0, cover, melee, steady };
}
async function heroAttack(world, target){
  const o = attackOptions(world, target);
  if (world.busy || o.why) return;
  world.busy = true;
  const hero = world.hero, w = o.weapon, d = w.def;
  hero.ap -= o.cost;
  if (d.mag) w.loaded--;
  if (d.thrown){ w.count--; if (!d.breaks){ const id = Object.keys(WEAPONS).find(k => WEAPONS[k] === d), back = hero.thrownBack = hero.thrownBack || {}; back[id] = (back[id] || 0) + 1; } }      // knives are picked up afterwards, flasks are gone
  const bonus = o.melee ? hero.meleeBonus : d.thrown ? Math.floor(hero.meleeBonus / 2) : 0;
  const r = resolveAttack({ chance:o.chance, dmg:weaponDmg(w), type:d.type, bonus,
    critChance: hero.crit + (world.ambush ? ambushCrit(hero) : 0) + (d.crit || 0) + (world.aim ? (o.steady ? 20 : 10) : 0) + (!o.melee && hasPerk(hero, 'deadeye') ? 10 : 0) }, target);
  world.ambush = false;                          // the surprise is spent
  playSound(attackSound(d));
  await animateBlow(world, hero, target, o.melee, d.type === 'burn' ? 'm3' : 'w');
  reportBlow(world, hero, target, r, 'THE ' + d.name);
  if (o.melee && !target.alive && hasPerk(hero, 'executioner')){ hero.ap = Math.min(hero.maxAp, hero.ap + 2); say(world, 'EXECUTIONER: 2 ACTION POINTS BACK.', 'm2'); }
  checkEnd(world);
  world.busy = false;
}

/* ---------- the hero's other actions ---------- */
function spellOptions(world, spell, target){
  const hero = world.hero, skill = hero.skills[spell.school];
  let why = null, chance = 100, cover = false;
  if (hero.focus < focusCost(hero, spell)) why = 'NOT ENOUGH FOCUS';
  else if (world.mode === 'combat' && hero.ap < spell.ap) why = 'NOT ENOUGH AP';     // AP only matters in a fight
  if ((spell.kind === 'attack' || spell.kind === 'mind') && target){
    const dist = tileDist(hero, target);
    if (!why && !hasLineOfSight(world, hero, target)) why = 'NO LINE OF SIGHT';
    if (spell.kind === 'attack'){
      cover = hasCover(world, hero, target);
      const ch = hitChance({ skill, acc:spell.acc, evasion:evasionOf(target), dist, range:spell.range, cover });
      if (ch === null) why = why || 'OUT OF RANGE';
      chance = ch || 0;
    } else {
      if (!why && dist > spell.range) why = 'OUT OF RANGE';
      chance = mindChance(skill, target.ward);
    }
  }
  return { why, chance, cover };
}
async function heroCast(world, spell, target){
  const o = spellOptions(world, spell, target);
  if (world.busy || o.why) return;
  world.busy = true;
  const hero = world.hero;
  if (world.mode === 'combat') hero.ap -= spell.ap;
  hero.focus -= focusCost(hero, spell);
  if (spell.kind === 'heal'){
    const amount = roll(spell.heal[0], spell.heal[1]) + Math.floor(hero.skills.mending / 10) + (hasPerk(hero, 'fieldMedic') ? 4 : 0);
    const eased = spell.cure ? Math.min(spell.cure, hero.blight) : 0;
    if (eased) addBlight(hero, -eased);            // first, so health can fill the room the Blight gives back
    const before = hero.hp; hero.hp = Math.min(hero.maxHp, hero.hp + amount);
    playSound('heal');
    say(world, 'YOU CAST ' + spell.name + ': +' + (hero.hp - before) + ' HEALTH.' + (eased ? ' BLIGHT ' + hero.blight + '.' : ''), 'm2'); floater(world, hero, '+' + (hero.hp - before), 'm3');
    await wait(200);
  } else if (spell.kind === 'ward'){
    hero.conditions.warded = spell.turns + 1;      // +1: the turn you cast it on counts down too
    hero.wardArmour = spell.armour;
    playSound('heal');
    say(world, 'YOU CAST ' + spell.name + ': +' + spell.armour + ' ARMOUR FOR ' + spell.turns + ' TURNS.', 'm2'); floater(world, hero, 'WARDED', 'm3');
    await wait(200);
  } else if (spell.kind === 'attack'){
    /* who it strikes: the target, then anything the spell spreads or jumps to */
    const others = world.enemies.filter(e => e.alive && e !== target);
    let struck = [target];
    if (spell.area) struck.push(...others.filter(e => tileDist(e, target) <= spell.area));
    if (spell.chain) struck.push(...others.filter(e => tileDist(e, target) <= 3).sort((p, q) => tileDist(p, target) - tileDist(q, target)).slice(0, spell.chain));
    playSound('flame');
    let from = hero;
    for (const t of struck){
      if (!t.alive) continue;
      const chance = t === target ? o.chance : spellOptions(world, spell, t).chance || 5;
      const r = resolveAttack({ chance, dmg:spell.dmg, type:spell.type, bonus:0, critChance:hero.crit }, t);
      await animateBlow(world, spell.chain ? from : hero, t, false, 'm3');
      face(hero, target);
      reportBlow(world, hero, t, r, spell.name);
      if (r.hit && spell.push && t.alive) await pushBack(world, hero, t, spell.push);
      from = t;
    }
  } else {
    playSound('dread');
    await animateBlow(world, hero, target, false, 'm2');
    const struck = [target, ...(spell.area ? world.enemies.filter(e => e.alive && e !== target && tileDist(e, target) <= spell.area) : [])];
    const lands = CONDITIONS[spell.condition];
    for (const t of struck){
      const chance = t === target ? o.chance : mindChance(hero.skills[spell.school], t.ward), rolled = d100();
      if (spell.condition === 'turned' && t.def.boss){ say(world, 'THE ' + t.name + ' CANNOT BE TURNED. ITS WILL IS ITS OWN.', 'c3'); floater(world, t, 'IMMUNE', 'c4'); }
      else if (rolled <= chance){
        t.conditions[spell.condition] = spell.turns;
        say(world, spell.name + ' TAKES HOLD: THE ' + t.name + ' ' + lands.says + ' FOR ' + spell.turns + (spell.turns === 1 ? ' TURN' : ' TURNS') + '. (ROLLED ' + rolled + ', NEEDED ' + chance + ')', 'm2');
        floater(world, t, lands.tag, 'm3');
      } else { say(world, 'THE ' + t.name + ' SHRUGS OFF ' + spell.name + '. (ROLLED ' + rolled + ', NEEDED ' + chance + ')', 'c3'); floater(world, t, 'RESIST', 'c4'); }
    }
  }
  if (Game.spellBlight && !spell.cure){        // a spell that draws Blight out does not put any back
    addBlight(hero, blightFromSpell(spell, hero.blightRes));
  }
  world.casting = null;
  checkEnd(world);
  world.busy = false;
}
/* Throw an actor up to n tiles straight away from whoever pushed it, stopping at walls and bodies. */
async function pushBack(world, from, t, n){
  const di = Math.sign(t.i - from.i), dj = Math.sign(t.j - from.j);
  let moved = 0;
  for (; moved < n; moved++){
    const i = t.i + di, j = t.j + dj;
    if (isSolid(world, i, j) || actorAt(world, i, j)) break;
    const fi = t.i, fj = t.j; t.i = i; t.j = j;
    await tween(70, k => { t.x = fi + (i - fi) * k; t.y = fj + (j - fj) * k; });
  }
  if (moved) say(world, 'THE ' + t.name + ' IS THROWN BACK.', 'c4');
}
/* Why a spell cannot be picked right now, or null if it can. */
function spellBlocker(world, spell){
  const hero = world.hero;
  if (spell.kind === 'heal' && hero.hp >= hero.maxHp && !(spell.cure && hero.blight)) return spell.cure ? 'NO BLIGHT, NOT HURT' : 'HEALTH IS FULL';
  if (spell.kind === 'ward' && hero.conditions.warded) return 'ALREADY WARDED';
  if (spell.kind !== 'heal' && world.mode !== 'combat') return spell.kind === 'ward' ? 'ONLY IN A FIGHT' : 'NEEDS AN ENEMY';
  return spellOptions(world, spell, null).why;
}
/* Pick spell number n from the spell list. Healing is cast at once on
   yourself; anything else waits for you to click a target. */
function chooseSpell(world, n){
  const spell = world.hero.spells[n];
  if (!spell || world.busy) return;
  world.spellMenu = false;
  const why = spellBlocker(world, spell);
  if (why){ say(world, spell.name + ': ' + why + '.', 'c3'); world.casting = null; }
  else if (spell.kind === 'heal' || spell.kind === 'ward'){ world.casting = null; heroCast(world, spell, null); }
  else world.casting = n;
}
/* Small actions cost 2 AP in a fight (1 with Quick Hands) and nothing outside one. */
const smallCost = hero => hasPerk(hero, 'quickHands') ? 1 : 2;
function spend(world, ap){
  if (world.mode !== 'combat') return true;
  if (world.hero.ap < ap) return false;
  world.hero.ap -= ap; return true;
}
function canReload(hero){
  const w = hero.weapons[hero.active];
  return !!w.def.mag && w.loaded < w.def.mag && hero.ammo[w.def.ammo] > 0;
}
function heroReload(world){
  const hero = world.hero, w = hero.weapons[hero.active];
  if (world.busy || !canReload(hero) || !spend(world, smallCost(world.hero))) return;
  if (w.def.ammo === 'cells'){ hero.ammo.cells--; w.loaded = w.def.mag; }        // a cell refills the whole weapon
  else { const n = Math.min(w.def.mag - w.loaded, hero.ammo.rounds); hero.ammo.rounds -= n; w.loaded += n; }
  playSound('reload');
  say(world, 'YOU RELOAD THE ' + w.def.name + '.', 'c4');
}
function heroSwap(world){
  if (world.busy || !spend(world, smallCost(world.hero))) return;
  const hero = world.hero; hero.active = 1 - hero.active;
  playSound('equip');
  say(world, 'YOU READY ' + (hero.weapons[hero.active].def.look === 'none' ? 'YOUR ' : 'THE ') + hero.weapons[hero.active].def.name + '.', 'c4');
}
const HIDE_CHANCE = 30;           // (guess) % of kills that leave a usable hide, plus half your Survival
/* Why a bandage, salve or tonic cannot be used right now, or null. */
function useBlocker(world, key){
  const hero = world.hero, use = STACKS[key].use;
  if (!use || !stackCount(hero, key)) return 'NONE LEFT';
  if (world.busy || world.mode === 'over') return 'NOT NOW';
  if (use.heal && hero.hp >= hero.maxHp) return 'HEALTH IS FULL';
  if (use.cure && !hero.blight) return 'NO BLIGHT TO EASE';
  if (use.focus && hero.focus >= hero.maxFocus) return 'FOCUS IS FULL';
  if (use.skill && world.mode === 'combat') return 'NOT IN A FIGHT';          // books (relics.js)
  if (use.skill && hero.skills[use.skill] >= SKILL_MAX) return 'NOTHING LEFT TO LEARN';
  if (world.mode === 'combat' && (world.turn !== hero || hero.ap < smallCost(hero))) return 'NEEDS ' + smallCost(hero) + ' AP ON YOUR TURN';
  return null;
}
/* Use one bandage, salve or tonic. Healing gains 1 per 15 Medicine (guess). */
function heroUse(world, key){
  const hero = world.hero, use = STACKS[key].use;
  if (useBlocker(world, key) || !spend(world, smallCost(hero))) return;
  setStack(hero, key, stackCount(hero, key) - 1);
  playSound('use');
  if (use.heal){
    const before = hero.hp;
    hero.hp = Math.min(hero.maxHp, hero.hp + roll(use.heal[0], use.heal[1]) + Math.floor(hero.skills.medicine / 15) + (hasPerk(hero, 'fieldMedic') ? 4 : 0));
    say(world, 'YOU USE THE ' + STACKS[key].name + ': +' + (hero.hp - before) + ' HEALTH.', 'c4'); floater(world, hero, '+' + (hero.hp - before), 'w');
  }
  if (use.focus){ hero.focus = Math.min(hero.maxFocus, hero.focus + use.focus); say(world, 'YOU DRINK THE ' + STACKS[key].name + '. FOCUS ' + hero.focus + '/' + hero.maxFocus + '.', 'm2'); }
  if (use.skill){ hero.skills[use.skill] = Math.min(SKILL_MAX, hero.skills[use.skill] + use.gain); say(world, 'YOU READ ' + STACKS[key].name + '. ' + SKILL_BY_ID[use.skill].name + ' +' + use.gain + '.', 'b3'); checkSpells(hero); }
  if (use.cure){ addBlight(hero, -Math.min(use.cure, hero.blight)); say(world, 'YOU DRINK THE ' + STACKS[key].name + '. BLIGHT ' + hero.blight + '.', 'c4'); }
  refreshCharacter(hero);
}
const heroBandage = world => heroUse(world, 'bandage');

/* ---------- enemy turn ---------- */
/* An enemy goes for whoever is nearest, you or a companion. Biters run up
   and bite; shooters stop as soon as they have a clear line. A frightened one
   spends its turn running away instead. */
async function enemyTurn(world, e){
  const atk = e.def.attack, ranged = atk.range > 1;
  await wait(200);
  for (let safety = 0; safety < 30 && e.ap > 0 && world.hero.alive; safety++){
    /* a turned enemy (the Beguile spell) goes for its own side instead */
    const foes = e.conditions.turned ? world.enemies.filter(x => x.alive && x !== e) : [world.hero, ...world.allies.filter(a => a.alive)];
    if (!foes.length) break;
    const target = nearestOf(e, foes);
    const inReach = from => ranged ? tileDist(from, target) <= atk.range && hasLineOfSight(world, from, target) : tileDist(from, target) <= 1;
    if (e.conditions.frightened){
      const t = fleeStep(world, e, target);
      if (!t) break;
      e.ap--; await stepTo(e, t);
    } else if (inReach(e)){
      if (e.ap < atk.ap) break;
      e.ap -= atk.ap;
      const chance = hitChance({ skill:e.skill, acc:atk.acc, evasion:evasionOf(target), dist:tileDist(e, target), range:atk.range, cover: ranged && hasCover(world, e, target) }) || 5;
      const r = resolveAttack({ chance, dmg:e.dmg, type:atk.type, bonus:0, critChance:atk.crit }, target);
      face(e, target);
      playSound(attackSound(atk));
      await animateBlow(world, e, target, !ranged, atk.type === 'burn' ? 'm3' : 'w');
      reportBlow(world, e, target, r, 'ITS ' + atk.name);
      if (r.hit && atk.blight && target.kind === 'hero' && target.alive && d100() > target.blightRes){
        addBlight(target, atk.blight); say(world, 'THE BITE FESTERS. BLIGHT ' + target.blight + '.', 'm2'); }
      checkEnd(world);
      await wait(180);
    } else {
      const path = findPath(world, e, (i, j) => inReach({ i, j }));
      if (!path || !path.length) break;
      e.ap--; await stepTo(e, path[0]);
    }
  }
  await wait(120);
}
/* The neighbouring free tile that gets furthest from the threat, if any. */
function fleeStep(world, e, threat){
  let best = null, bestDist = tileDist(e, threat);
  for (const [di, dj] of STEPS){
    const t = { i:e.i + di, j:e.j + dj };
    if (isSolid(world, t.i, t.j) || actorAt(world, t.i, t.j)) continue;
    if (di && dj && (isSolid(world, e.i + di, e.j) || isSolid(world, e.i, e.j + dj))) continue;
    const d = tileDist(t, threat) + (Math.abs(t.i - threat.i) + Math.abs(t.j - threat.j)) / 100;
    if (d > bestDist){ best = t; bestDist = d; }
  }
  return best;
}
