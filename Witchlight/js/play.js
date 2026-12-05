/* play.js
   The play screen: draws the map, the fighters and the HUD, and turns what the
   pointer is over into an action from combat.js. */
let world = null;
const VIEW_CX = 192, VIEW_CY = 88, HUD_Y = 173;

Screens.play = function(dt){
  const w = world, hero = w.hero;
  mapN = w.size || MAP_N;          // map.js: how big this place is
  usePalette(paletteFor(w.clock));
  idleTownsfolk(w, dt);            // town.js: people shift about while nothing is happening
  tickFidgets(w, dt);              // fidget.js: and anyone left standing gets bored
  tickCritters(w, dt);             // critters.js: the town dog, the birds and the tumbleweed
  tickPlaceWeather(w, dt);         // weather.js: the sky can change while you stand under it
  for (const a of w.actors){ a.shake = Math.max(0, a.shake - dt); if (!a.alive && a.deadFor !== undefined && a.deadFor < 10000) a.deadFor += dt; }          // deaths.js: how long each body has been falling
  for (const f of w.floaters) f.age += dt;
  w.floaters = w.floaters.filter(f => f.age < 900);
  if (w.mode !== 'over') fireCrackle(w, dt);            // sound.js

  /* The camera glides to whoever is acting. (ox, oy) is where the map's top corner lands on screen. */
  const focus = w.mode === 'combat' && w.turn ? w.turn : hero;
  const tx = (focus.x - focus.y) * 16, ty = (focus.x + focus.y) * 8 - 6;
  if (!w.cam) w.cam = { x:tx, y:ty };
  const k = Math.min(1, dt / 160); w.cam.x += (tx - w.cam.x) * k; w.cam.y += (ty - w.cam.y) * k;
  /* WASD or the arrow keys slide the view to look around, in a fight too. It snaps back when you walk or a new turn starts. */
  if (!App.overlay) for (const key of Input.keys){ const d = panKey(key); if (d){ w.look.x = clamp(w.look.x + d[0] * 32, -192, 192); w.look.y = clamp(w.look.y + d[1] * 24, -120, 120); } }
  w.look.nowX += (w.look.x - w.look.nowX) * k; w.look.nowY += (w.look.y - w.look.nowY) * k;
  const ox = VIEW_CX - Math.round(w.cam.x + w.look.nowX), oy = VIEW_CY - Math.round(w.cam.y + w.look.nowY);
  const z = 1;          // places are always drawn full size (they used to zoom out with the wheel, which was too hard to read). The world map still zooms.

  let hover = findHover(w, ox, oy, z);
  /* a click anywhere outside the open spell list just closes it */
  if (w.spellMenu && Input.click && !pointerIn(...spellMenuRect(w)) && !pointerIn(297, 178, 42, 13)){ w.spellMenu = false; hover = null; }
  drawBackdrop();
  c.save(); c.imageSmoothingEnabled = false;
  c.translate(VIEW_CX, VIEW_CY); c.scale(z, z); c.translate(-VIEW_CX, -VIEW_CY);
  drawWorld(w, ox, oy, hover);
  c.restore();
  if (isOutdoors(w.area) && !w.area.calm) drawWeather();           // weather.js: the sky you walked in under
  drawFloaters(w, ox, oy, z);                      // damage numbers stay full size so they can be read
  drawHud(w);
  drawTopBar(w, hover);
  if (hover && Input.click){
    if (hover.type === 'move' && !hover.tooFar) heroWalk(w, hover.path);
    if (hover.type === 'attack') heroAttack(w, hover.target);
    if (hover.type === 'charge') heroCharge(w, hover.target, hover.path);
    if (hover.type === 'ambush' && !hover.why) heroAmbush(w, hover.target);
    if (hover.type === 'cast') heroCast(w, hover.spell, hover.target);
    if (hover.type === 'loot' && !hover.blocked) openContainer(w, hover.box, hover.path);
    if (hover.type === 'talk') openTalk(w, hover.npc, hover.path);
  }
  if (!App.overlay && w.busy && w.walking && Input.keys.includes(' ')) w.stopWalk = true;      // Space while walking: stop at the next tile
  if (!App.overlay && !w.busy){
    for (const key of Input.keys) if (key >= '1' && key <= '9' && (w.mode === 'explore' || w.turn === hero)) chooseSpell(w, +key - 1);
    if (Input.keys.includes(' ') || Input.keys.includes('Enter')) heroEndTurn(w);
  }
  if (w.result === 'won') drawWonPanel(w);
  if (w.result === 'dead') drawDeadPanel(w);
};

/* Walk next to a container if needed, then show what is inside. */
async function openContainer(w, box, path){
  if (path.length) await heroWalk(w, path);
  if (w.mode !== 'explore' || tileDist(w.hero, box) > 1 || w.busy) return;
  if (box.code === '%'){ openStash(w, box); return; }                 // home.js
  if (box.code === 'd'){ useConsole(w, box); return; }
  if (box.lock && !pickLock(w, box)) return;
  if (box.trap) springTrap(w, box);
  playSound('open');
  Loot.container = box; App.overlay = 'loot';
}
/* An old-world console. With enough Machine Lore you can give it one order:
   every ordinary machine on this floor shuts down for good, and a great machine
   (a boss) loses half its health. You get half the XP of each machine stopped.
   A floor obeys once: after that all its consoles are dark. (guess) */
const CONSOLE_XP = 60;
function useConsole(w, box){
  const ch = w.hero;
  if (!box.machine){ say(w, 'THE CONSOLE IS DARK. IT HAS DONE ALL IT WILL DO.', 'c4'); return; }
  if (ch.skills.machine < box.machine){
    playSound('locked'); say(w, 'THE CONSOLE ASKS A QUESTION YOU CANNOT READ. NEEDS MACHINE LORE ' + box.machine + ' (YOURS ' + ch.skills.machine + ').', 'h3'); return; }
  for (const c of w.containers) if (c.code === 'd') c.machine = 0;      // one order per floor: every console here goes dark
  playSound('zap');
  let xp = CONSOLE_XP, stopped = 0, hurtBoss = null;
  for (const e of w.enemies) if (e.alive && e.def.machine){
    if (e.def.boss){ e.hp = Math.ceil(e.hp / 2); hurtBoss = e; }
    else { e.alive = false; e.deadFor = 0; e.hp = 0; leaveCorpse(w, e); stopped++; xp += e.xp >> 1; questEvent('kill', e); }
  }
  Game.flags['console_' + w.area.id] = true;         // quests can ask whether a place's console has been woken
  const up = grantXp(ch, xp);
  say(w, 'YOU WAKE THE CONSOLE AND GIVE IT ONE ORDER: STAND DOWN. '
    + (stopped ? stopped + (stopped > 1 ? ' MACHINES' : ' MACHINE') + ' ON THIS FLOOR SHUT DOWN FOR GOOD. ' : '')
    + (hurtBoss ? 'THE ' + hurtBoss.name + ' SHUDDERS AS ITS FURNACE VENTS: HALF ITS HEALTH IS GONE. ' : '')
    + (!stopped && !hurtBoss ? 'NOTHING ON THIS FLOOR IS LISTENING. ' : '') + '+' + xp + ' XP.' + (up ? ' YOU REACH LEVEL ' + ch.level + '!' : ''), 'm2');
}
/* ---------- locks and traps ----------
   Picking a lock is a roll of the dice: even odds when your Locks + Traps equals the lock,
   and 1% better or worse for every point of difference, from 5% to 95%.
   Each try takes LOCK_MINUTES. Miss by more than LOCK_SNAP and the pick breaks. A lock more
   than LOCK_REACH points above your skill cannot even be tried. All (guess). */
const LOCK_MINUTES = 10, LOCK_SNAP = 35, LOCK_REACH = 30;
const lockChance = (ch, level) => clamp(50 + ch.skills.locks - level, 5, 95);
/* One try at a lock. Returns true if it opened. */
function pickLock(w, box){
  const ch = w.hero, why = lockBlocker(ch, box);
  if (why){ playSound('locked'); say(w, 'THE ' + box.name + ' IS LOCKED. ' + why + '.', 'h3'); return false; }
  const chance = lockChance(ch, box.lock), rolled = d100(), odds = ' (ROLLED ' + rolled + ', NEEDED ' + chance + ')';
  w.clock += LOCK_MINUTES;
  if (rolled <= chance){
    const xp = Math.round(box.lock / 2), up = grantXp(ch, xp);
    box.lock = 0; playSound('lockpick');
    say(w, 'YOU PICK THE LOCK ON THE ' + box.name + '. +' + xp + ' XP.' + odds + (up ? ' YOU REACH LEVEL ' + ch.level + '!' : ''), 'b3');
    return true;
  }
  playSound('locked');
  if (rolled > chance + LOCK_SNAP){
    setStack(ch, 'lockpicks', stackCount(ch, 'lockpicks') - 1); refreshCharacter(ch);
    say(w, 'THE PICK SNAPS IN THE LOCK. ' + stackCount(ch, 'lockpicks') + ' LEFT.' + odds, 'h3');
  } else say(w, 'THE LOCK HOLDS. TRY AGAIN.' + odds, 'c4');
  return false;
}
/* A trapped container: the same skill, one roll. Beat it and the trap is disarmed; fail and it goes off.
   It never kills outright, but it can leave you on 1 health. */
function springTrap(w, box){
  const ch = w.hero, chance = lockChance(ch, box.trap), rolled = d100(), odds = ' (ROLLED ' + rolled + ', NEEDED ' + chance + ')';
  if (rolled <= chance){
    const xp = Math.round(box.trap / 2), up = grantXp(ch, xp);
    say(w, 'A WIRE, AND A FLASK OF SOMETHING BEHIND IT. YOU DISARM THE TRAP. +' + xp + ' XP.' + odds + (up ? ' YOU REACH LEVEL ' + ch.level + '!' : ''), 'b3');
  } else {
    const dmg = Math.min(ch.hp - 1, roll(8, 16) + Math.floor(box.trap / 5));
    ch.hp -= dmg; ch.shake = 220; playSound('ouch');
    say(w, 'A TRAP! FIRE BURSTS FROM THE ' + box.name + ' FOR ' + dmg + '.' + odds, 'h3'); floater(w, ch, '-' + dmg, 'h3');
  }
  box.trap = 0;
}
/* A locked container needs lockpicks, and a lock within reach of your skill. Returns what is missing, or null. */
function lockBlocker(ch, box){
  if (!stackCount(ch, 'lockpicks')) return 'NEEDS LOCKPICKS';
  if (ch.skills.locks < box.lock - LOCK_REACH) return 'BEYOND YOUR SKILL: NEEDS LOCKS + TRAPS ' + (box.lock - LOCK_REACH) + ' TO TRY (YOURS ' + ch.skills.locks + ')';
  return null;
}

/* ---------- what is the pointer over? ---------- */
const actorScreen = (a, ox, oy) => [ox + Math.round((a.x - a.y) * 16), oy + Math.round((a.x + a.y) * 8)];
function findHover(w, ox, oy, z = 1){
  const hero = w.hero, combat = w.mode === 'combat';
  if (w.busy || w.result || w.mode === 'over' || Input.blocked) return null;
  if (Input.x < 0 || Input.y < 0 || Input.y >= HUD_Y || pointerIn(118, 0, 266, 18)) return null;
  if (w.spellMenu && pointerIn(...spellMenuRect(w))) return null;
  if (combat && w.turn !== hero) return null;
  /* where the pointer is in the place itself: the same as on screen, unless the view is zoomed out */
  const mx = VIEW_CX + (Input.x - VIEW_CX) / z, my = VIEW_CY + (Input.y - VIEW_CY) / z;
  const over = (x, y, wide, high) => mx >= x && mx < x + wide && my >= y && my < y + high;
  /* an enemy's picture is taller than its tile, so test the picture first */
  const enemy = w.enemies.filter(e => e.alive).sort((a, b) => (b.i + b.j) - (a.i + a.j)).find(e => {
    const [sx, sy] = actorScreen(e, ox, oy); const size = enemySize(e.def); return over(sx - size.wide / 2, sy - size.high, size.wide, size.high + 3); });
  /* an enemy that has not noticed you can be ambushed, if your weapon reaches it */
  if (enemy && !combat && !w.result && w.mode === 'explore'){
    const d = hero.weapons[hero.active].def, dist = tileDist(hero, enemy);
    const why = d.range === 1 ? (dist > 1 ? 'TOO FAR FOR A MELEE AMBUSH' : null) : !hasLineOfSight(w, hero, enemy) ? 'NO LINE OF SIGHT' : dist > d.range * 2 ? 'OUT OF RANGE' : null;
    return { type:'ambush', target:enemy, why };
  }
  if (enemy && combat){
    if (w.casting !== null){ const spell = hero.spells[w.casting]; return { type:'cast', target:enemy, spell, ...spellOptions(w, spell, enemy) }; }
    const o = attackOptions(w, enemy);
    /* a melee weapon and an enemy out of reach: offer to walk up to it first (heroCharge in combat.js).
       The walk goes as far as your AP allows, and the blow follows only if enough AP is left for it. */
    if (o.melee && o.why === 'OUT OF REACH' && hero.ap >= 1){
      const way = findPath(w, hero, (pi, pj) => Math.max(Math.abs(pi - enemy.i), Math.abs(pj - enemy.j)) <= 1);
      if (way && way.length) return { type:'charge', target:enemy, ...o, why:null, path:way.slice(0, hero.ap), steps:way.length, strikes: hero.ap - way.length >= o.cost };
    }
    return { type:'attack', target:enemy, ...o };
  }
  /* someone to talk to: next to them already, or walk over first */
  const npc = (combat ? [] : [...w.npcs, ...w.allies.filter(a => a.alive)]).sort((a, b) => (b.i + b.j) - (a.i + a.j)).find(n => {
    const [sx, sy] = actorScreen(n, ox, oy); return over(sx - 7, sy - 27, 14, 30); });
  if (npc){
    if (tileDist(hero, npc) <= 1) return { type:'talk', npc, path:[] };
    const path = findPath(w, hero, (pi, pj) => Math.max(Math.abs(pi - npc.i), Math.abs(pj - npc.j)) <= 1);
    return path ? { type:'talk', npc, path } : null;
  }
  const a = (mx - ox) / 16, b = (my - oy) / 8;
  const i = Math.round((a + b) / 2), j = Math.round((b - a) / 2);
  /* a crate, locker or bundle: open it if you are next to it, else walk there first */
  const box = containerAt(w, i, j);
  if (box){
    if (combat) return { type:'loot', box, blocked:true };
    if (tileDist(hero, box) <= 1) return { type:'loot', box, path:[] };
    const path = findPath(w, hero, (pi, pj) => Math.max(Math.abs(pi - i), Math.abs(pj - j)) <= 1);
    return path ? { type:'loot', box, path } : null;
  }
  if (isSolid(w, i, j) || actorAt(w, i, j)) return null;
  const path = findPath(w, hero, (pi, pj) => pi === i && pj === j);
  if (!path) return null;
  const exit = objectAt(w, i, j);
  return { type:'move', path, tooFar: combat && path.length > hero.ap, exit: !!(exit && exit.exit), stairs: exit && exit.stairs ? w.area.objects[j][i] : null };
}
function hoverHint(w, h){
  if (!h) return null;
  if (h.type === 'talk') return h.npc.name + ', ' + h.npc.person.role + ': CLICK TO TALK';
  if (h.type === 'loot' && h.box.code === '%') return ownsHomeHere(w) ? 'YOUR STRONGBOX: CLICK TO STORE THINGS OR SLEEP' : homeHere(w).sale;
  if (h.type === 'loot' && h.box.code === 'd') return h.blocked ? 'OLD-WORLD CONSOLE: FINISH THE FIGHT FIRST' : !h.box.machine ? 'OLD-WORLD CONSOLE: DARK'
    : 'OLD-WORLD CONSOLE: ' + (w.hero.skills.machine < h.box.machine ? 'NEEDS MACHINE LORE ' + h.box.machine + ' (YOURS ' + w.hero.skills.machine + ')' : 'CLICK TO ORDER THE MACHINES HERE TO STAND DOWN');
  if (h.type === 'loot' && h.box.lock && !h.blocked) return h.box.name + ': LOCKED. ' + (lockBlocker(w.hero, h.box) || 'CLICK TO TRY THE LOCK: ' + lockChance(w.hero, h.box.lock) + '%, ' + LOCK_MINUTES + ' MINUTES A TRY');
  if (h.type === 'loot') return h.box.name + (h.blocked ? ': FINISH THE FIGHT FIRST' : h.box.items.length ? ': CLICK TO OPEN' : ': EMPTY');
  if (h.type === 'move' && h.exit && !h.tooFar) return w.mode === 'combat' ? 'BREAK AWAY: ' + h.path.length + ' AP, IF NO ENEMY IS NEXT TO YOU' : 'LEAVE FOR THE WORLD MAP';
  if (h.type === 'move' && h.stairs && w.mode !== 'combat') return (h.stairs === '>' ? 'STAIRS DOWN TO ' : 'STAIRS UP TO ') + AREAS[w.area.stairs[h.stairs]].floor;
  if (h.type === 'move') return w.mode !== 'combat' ? null : (h.tooFar ? 'TOO FAR: ' : 'MOVE: ') + h.path.length + ' AP';
  const t = h.target, head = t.name + ' ' + t.hp + '/' + t.maxHp + ' - ';
  if (h.type === 'charge') return head + (h.strikes ? 'CLOSE IN ' + h.steps + ' AP, THEN ' + h.weapon.def.name + ' ' + h.cost + ' AP'
    : h.steps <= h.path.length ? 'CLOSE IN ' + h.steps + ' AP. NOT ENOUGH AP LEFT TO STRIKE' : 'TOO FAR TO REACH THIS TURN. CLICK TO WALK ' + h.path.length + ' AP CLOSER');
  if (h.type === 'ambush') return head + 'UNAWARE. ' + (h.why || 'CLICK TO AMBUSH: YOU ACT FIRST, +' + AMBUSH_HIT + ' TO HIT, +' + ambushCrit(w.hero) + '% CRITICAL');
  if (h.why) return head + h.why;
  const what = h.type === 'cast' ? h.spell.name : h.weapon.def.name, cost = h.type === 'cast' ? h.spell.ap : h.cost;
  return head + what + ' ' + h.chance + '%' + (h.cover ? ' (IN COVER)' : '') + ' - ' + cost + ' AP';
}

/* ---------- the map ---------- */
function groundSprite(area){
  const N = area.size || MAP_N;
  return bake('ground|' + area.id, 32 * N, 16 * N + 16, 16 * N, 8, 0, 0, () => {
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++){
      const [x, y] = tilePos(i, j), t = GROUND_TYPES[area.ground[j][i]];
      if (i === N - 1 || j === N - 1) drawEdge(x, y, t); else drawFlat(x, y, t);
      if (t === 'dirt' && hash(i, j, 50) < .4) drawCrack(x, y, i * 9 + j);
    }
  });
}
function drawWorld(w, ox, oy, hover){
  stamp(groundSprite(w.area), ox, oy);
  for (const s of w.statics) if (s.type.glow){
    const [x, y] = tilePos(s.i, s.j);
    stamp(bake('glow', 62, 30, 31, 15, 0, 0, () => drawGlow(0, 0, 30, 14)), ox + x, oy + y);
  }
  const combat = w.mode === 'combat';
  if (combat && w.turn){ const [sx, sy] = actorScreen(w.turn, ox, oy); drawTileRing(sx, sy, 'b3'); }
  if (hover && (hover.type === 'move' || hover.type === 'charge')){
    hover.path.forEach((t, n) => {
      const [x, y] = tilePos(t.i, t.j);
      if (n === hover.path.length - 1) drawTileRing(ox + x, oy + y, hover.tooFar ? 'h2' : 'magic');
      else if (combat) drawTileDot(ox + x, oy + y, n < w.hero.ap ? 'm2' : 'h2');
    });
  }
  if (hover && hover.type === 'loot'){ const [x, y] = tilePos(hover.box.i, hover.box.j); drawTileRing(ox + x, oy + y, hover.blocked ? 'c4' : 'b3'); }
  if (hover && hover.type === 'talk'){ const [sx, sy] = actorScreen(hover.npc, ox, oy); drawTileRing(sx, sy, 'b3'); }
  if (hover && hover.target){ const [sx, sy] = actorScreen(hover.target, ox, oy); drawTileRing(sx, sy, hover.why ? 'c4' : 'h3'); }

  /* Everything standing up is drawn back to front, so nearer things overlap. */
  const things = [];
  for (const s of w.statics){
    const [x, y] = tilePos(s.i, s.j);
    things.push({ depth: s.i + s.j, x: ox + x, y: oy + y, shadow: s.type.shadow,
      sprite: () => bake('obj|' + w.area.id + s.code + s.i + ',' + s.j, 36, 64, 18, 52, x, y, () => s.type.draw(x, y)) });
  }
  for (const a of w.actors){
    const [sx, sy] = actorScreen(a, ox, oy);
    if (!a.alive){ drawCorpse(a, sx, sy); continue; }          // deaths.js: bodies lie on the ground, under everyone still standing
    const jolt = a.shake > 0 ? ((a.shake / 45 | 0) % 2 ? 1 : -1) : 0;
    const big = a.kind === 'enemy' && enemySize(a.def).wide >= 28;   // the largest enemies cast a larger shadow
    things.push({ depth: a.x + a.y + .5, x: sx + jolt, y: sy, shadow: true, big, flip: a.facing > 0, actor: a,
      sprite: () => a.kind === 'enemy' ? enemySprite(a.def, a.walkFrame || 0, a.back) : personSprite(a) });          // beasts.js, fidget.js
  }
  const dog = townCritters(w) && townCritters(w).dog;          // critters.js
  if (dog){ const [sx, sy] = actorScreen(dog, ox, oy); things.push({ depth: dog.x + dog.y + .4, x: sx, y: sy, shadow: false, flip: dog.facing > 0, sprite: () => dogSprite(dog), dog }); }
  const weed = townCritters(w) && townCritters(w).weed;
  if (weed){ const [sx, sy] = actorScreen(weed, ox, oy); things.push({ depth: weed.x + weed.y + .45, x: sx, y: sy - weedLift(w, weed), shadow: false, flip: weed.dir < 0, sprite: () => weedSprite(weed) }); }
  things.sort((p, q) => p.depth - q.depth);
  for (const t of things) if (t.shadow) stamp(t.big ? bigShadowSprite() : shadowSprite(), t.x + 3, t.y + 1);
  for (const t of things){ stamp(t.sprite(), t.x, t.y, t.flip); if (t.actor) drawFidget(t.actor, t.x, t.y, t.flip); if (t.dog) drawDogExtras(t.dog, t.x, t.y); }
  drawBirds(w, ox, oy);

  /* a glint over containers that still hold something */
  for (const box of w.containers) if (box.items.length && !box.lock && box.code !== '%' && box.code !== 'd' && (performance.now() / 350 | 0) % 3){
    const [x, y] = tilePos(box.i, box.j), top = oy + y - (box.code === 'L' ? 28 : box.code === 'c' ? 20 : 12);
    px(ox + x, top, 'b3'); px(ox + x - 1, top + 1, 'b3'); px(ox + x + 1, top + 1, 'b3'); px(ox + x, top + 2, 'b3'); px(ox + x, top + 1, 'w');
  }
  if (combat) for (const a of w.allies) if (a.alive){
    const [sx, sy] = actorScreen(a, ox, oy);
    rect(sx - 9, sy - 33, 18, 3, 'k'); rect(sx - 8, sy - 32, Math.ceil(16 * a.hp / a.maxHp), 1, 'm2');
  }
  if (combat) for (const e of w.enemies) if (e.alive){
    const [sx, sy] = actorScreen(e, ox, oy);
    const top = sy - enemySize(e.def).high - 6;                                        // just above its picture, however tall that is
    rect(sx - 9, top, 18, 3, 'k'); rect(sx - 8, top + 1, Math.ceil(16 * e.hp / e.maxHp), 1, 'h3');
    const cond = Object.keys(e.conditions).find(name => CONDITIONS[name]);
    if (cond) textCentre(CONDITIONS[cond].tag, sx, top - 7, 'm3');
  }
  for (const s of w.shots){
    const sx = ox + (s.x - s.y) * 16, sy = oy + (s.x + s.y) * 8 - 13;
    rect(sx - 1, sy - 1, 3, 3, s.colour === 'w' ? 'b3' : 'm2'); px(sx, sy, s.colour);
  }
}
/* The numbers that float up from a blow. Drawn after the world, at full size whatever the zoom. */
function drawFloaters(w, ox, oy, z){
  for (const f of w.floaters){
    const wx = ox + (f.x - f.y) * 16, wy = oy + (f.x + f.y) * 8 - 34;
    const sx = Math.round(VIEW_CX + (wx - VIEW_CX) * z), sy = Math.round(VIEW_CY + (wy - VIEW_CY) * z - f.age / 60);
    textCentre(f.text, sx + 1, sy + 1, 'k'); textCentre(f.text, sx, sy, f.colour);
  }
}

/* ---------- the HUD ---------- */
function drawHudFrame(w){
  const hero = w.hero, combat = w.mode === 'combat';
  stamp(bake('hud', SCREEN_W, 43, 0, 0, 0, 0, () => {
    rect(0,0,384,43,'k'); rect(0,1,384,1,'b2'); rect(0,2,384,1,'b1'); rect(0,3,384,40,'u2');
    for (let y = 3; y < 43; y++) for (let x = 0; x < 384; x++){ const n = hash(x>>1, y, 30); if (n < .05) px(x,y,'u1'); else if (n > .97) px(x,y,'u3'); }
    for (const x of [3,98,251,379]){ px(x,5,'b2'); px(x,39,'b2'); px(x+1,6,'k'); px(x+1,40,'k'); }
    rect(101,5,1,35,'k'); rect(102,5,1,35,'u3'); rect(249,5,1,35,'k'); rect(250,5,1,35,'u3');
    rect(104,5,144,35,'k'); rect(105,6,142,33,'u1');
  }), 0, HUD_Y);

  /* left: who you are and how you are doing */
  text(hero.name, 6, 179, 'b3');
  textRight('LV ' + hero.level + (hero.pointsToSpend || hero.perksToPick ? ' +' : ''), 98, 179, hero.pointsToSpend || hero.perksToPick ? 'm2' : 'c3');
  text('HP', 6, 188, 'w'); bar(17, 187, 50, hero.hp / hero.maxHp); textRight(hero.hp + '/' + hero.maxHp, 98, 188, 'w');
  text('AP', 6, 197, 'w'); pips(17, 196, hero.maxAp, combat ? hero.ap : hero.maxAp);
  if (hero.guard) textRight('+' + hero.guard, 98, 197, 'm3');
  if (hero.spells.length){ text('FP', 6, 206, 'w'); bar(17, 205, 50, hero.focus / hero.maxFocus, 'm1', 'm2', 'm3'); textRight(hero.focus + '/' + hero.maxFocus, 98, 206, 'w'); }
  else text('EVASION ' + evasionOf(hero) + '  CRIT ' + hero.crit + '%', 6, 206, 'c3');
  if (hero.blight){ const label = 'BLIGHT ' + hero.blight; rect(96 - textWidth(label), 178, textWidth(label) + 4, 7, 'u2'); textRight(label, 98, 179, 'm2'); }

  /* middle: the last few lines of the log */
  const lines = [];
  for (const entry of w.log.slice(-4)) for (const part of wrap(entry.text, 35)) lines.push({ text:part, colour:entry.colour });
  lines.slice(-4).forEach((l, n) => text(l.text, 107, 181 + n*8, l.colour));

}
function drawHud(w){
  drawHudFrame(w);
  const hero = w.hero, combat = w.mode === 'combat';
  /* right: actions. Attack by clicking an enemy; these are everything else. */
  const myTurn = combat && w.turn === hero && !w.busy, free = w.mode === 'explore' && !w.busy && !w.result;
  const weapon = hero.weapons[hero.active], other = hero.weapons[1 - hero.active], d = weapon.def;
  const heal = hero.spells.findIndex(s => s.kind === 'heal');
  const X = [254, 297, 340], cost2 = combat ? smallCost(hero) + ' AP' : 'FREE';
  if (uiButton(X[0], 178, 42, 'AIM', { disabled:!myTurn, hot:w.aim, hint:'AIMED ATTACK: +1 AP, +15 TO HIT, +10 CRITICAL' })) w.aim = !w.aim;
  const casting = w.casting !== null ? hero.spells[w.casting] : null;
  const canCast = hero.spells.length > 0 && (myTurn || free);
  const castHint = !hero.spells.length ? 'YOU KNOW NO SPELLS' : casting ? casting.name + ' READY: CLICK AN ENEMY. CAST PICKS ANOTHER.' : 'CAST: OPEN YOUR SPELL LIST';
  if (uiButton(X[1], 178, 42, 'CAST', { disabled:!canCast, hot: !!casting || w.spellMenu, hint:castHint })){ w.spellMenu = !w.spellMenu; w.casting = null; }
  if (!canCast) w.spellMenu = false;
  if (uiButton(X[2], 178, 42, 'BANDAGE', { disabled: !(myTurn || free) || !hero.items.bandage || hero.hp >= hero.maxHp,
      hint: 'BANDAGE X' + (hero.items.bandage || 0) + ': HEALS ' + STACKS.bandage.use.heal.join('-') + ', ' + cost2 })) heroBandage(w);
  const spare = d.mag ? hero.ammo[d.ammo] + ' ' + d.ammo.toUpperCase() + ' SPARE' : 'NOTHING TO LOAD';
  if (uiButton(X[0], 192, 42, 'RELOAD', { disabled: !(myTurn || free) || !canReload(hero), hint: 'RELOAD: ' + spare + ', ' + cost2 })) heroReload(w);
  if (uiButton(X[1], 192, 42, 'SWAP', { disabled: !(myTurn || free), hint: 'SWAP TO ' + other.def.name + ': ' + cost2 })) heroSwap(w);
  if (uiButton(X[2], 192, 42, 'END TURN', { disabled: !myTurn, hint: 'END TURN: +4 EVASION PER UNSPENT AP (SPACE)' })) heroEndTurn(w);
  const load = d.mag ? ' ' + weapon.loaded + '/' + d.mag + ' +' + hero.ammo[d.ammo] : d.thrown ? ' X' + weapon.count : '';
  text(d.name + load + ' - ' + d.ap + ' AP', 255, 208, 'c4');
  if (w.spellMenu) drawSpellMenu(w);
}

/* The spell list that opens above the CAST button: one row per spell with its
   cost, or the reason it cannot be cast right now. Click a row or press its number. */
const spellRow = w => w.hero.spells.length > 9 ? 11 : 13;       // a long spell list closes up so it still fits
function spellMenuRect(w){ const h = w.hero.spells.length * spellRow(w) + 15; return [190, Math.max(2, HUD_Y - h - 2), 192, h]; }
function drawSpellMenu(w){
  const hero = w.hero, [x, y, width, h] = spellMenuRect(w), combat = w.mode === 'combat';
  frame(x, y, width, h, 'u1');
  text('SPELLS', x + 6, y + 5, 'b3'); textRight('CLICK ONE, OR PRESS ITS NUMBER', x + width - 6, y + 5, 'c3');
  hero.spells.forEach((spell, n) => {
    const step = spellRow(w), ry = y + 12 + n * step, why = spellBlocker(w, spell), hover = pointerIn(x + 2, ry, width - 4, step);
    if (hover){ rect(x + 2, ry, width - 4, step, 'u3'); Input.hint = spell.about; Input.cursor = 'pointer'; }
    text((n < 9 ? n + 1 + ' ' : '  ') + spell.name, x + 6, ry + (step >> 1) - 2, why ? 'c3' : hover ? 'm3' : 'm2');
    const cost = (combat ? spell.ap + ' AP' : 'NO AP') + ', ' + focusCost(hero, spell) + ' FOCUS';
    textRight(why || cost, x + width - 6, ry + (step >> 1) - 2, why ? 'h3' : 'w');
    if (hover && Input.click) chooseSpell(w, n);
  });
}

function clockText(clock){ const m = clock % 1440; return String(m / 60 | 0).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }
function drawTopBar(w, hover){
  let banner = (w.area.floor || 'EXPLORING') + ' - ' + clockText(w.clock);         // in a deep place, the floor's name
  if (w.mode === 'combat') banner = 'ROUND ' + w.round + ' - ' + (w.turn === w.hero ? 'YOUR TURN' : w.turn ? w.turn.name : '');
  if (w.mode === 'over') banner = 'THE ROAD ENDS HERE';
  frame(4, 4, textWidth(banner) + 10, 11, 'u2'); text(banner, 9, 7, 'b3');
  let hint = Input.hint || hoverHint(w, hover);
  if (!hint && w.casting !== null) hint = w.hero.spells[w.casting].name + ': CLICK A TARGET. ESC CANCELS.';
  if (!hint && w.mode === 'explore' && !w.result) hint = w.area.town ? 'CLICK SOMEONE TO TALK. THE BRASS ARROWS LEAD OUT.' : w.enemies.some(e => e.alive) ? 'CLICK A TILE TO WALK' : w.area.stairs && !w.entry ? 'THE WAY OUT IS BACK UP THE STAIRS' : 'WALK TO THE BRASS ARROWS AT A ROAD END TO LEAVE';
  if (hint){ frame(4, 17, textWidth(hint) + 10, 11, 'u1'); text(hint, 9, 20, 'w'); }
  drawParty(4, 31);
  if ((w.hero.pointsToSpend || w.hero.perksToPick) && !w.result && w.mode === 'explore' && uiButton(206, 3, 56, 'LEVEL UP', { hot:true, hint:'SPEND YOUR LEVEL GAINS (L)' })) openLevelUp();
  if (uiButton(120, 3, 40, 'QUESTS', { hint:'JOURNAL: YOUR QUESTS (J OR Q)' })) App.overlay = 'journal';
  if (uiButton(162, 3, 36, 'CRAFT', { hint:'CRAFTING: MAKE THINGS FROM MATERIALS (K)' })) App.overlay = 'craft';
  if (uiButton(264, 3, 34, 'PACK', { hint:'PACK: WHAT YOU CARRY AND WEAR (I)' })) App.overlay = 'pack';
  if (uiButton(300, 3, 36, 'SHEET', { hint:'CHARACTER SHEET (TAB)' })) App.overlay = 'sheet';
  if (uiButton(338, 3, 42, 'OPTIONS')) App.overlay = 'options';
}

/* ---------- the end of the fight ---------- */
function drawWonPanel(w){
  const hero = w.hero;
  frame(82, 52, 220, 70, 'u1');
  const up = w.levelsGained > 0, left = w.enemies.filter(e => e.alive).length;
  textCentre(up ? 'LEVEL ' + hero.level + '!' : left ? 'THE FIGHT IS WON' : 'IT ALL FALLS QUIET', 192, 60, 'm2', 2);
  textCentre(w.fightKills + (w.fightKills === 1 ? ' ENEMY' : ' ENEMIES') + ' DEFEATED. +' + w.xpGained + ' XP.', 192, 78, 'w');
  textCentre(up ? '+' + hero.hpPerLevel * w.levelsGained + ' MAX HEALTH. ' + hero.pointsToSpend + ' SKILL POINTS' + (hero.perksToPick ? ' AND A PERK.' : ' TO SPEND.')
                : hero.xp + ' OF ' + xpForLevel(hero.level + 1) + ' XP TO LEVEL ' + (hero.level + 1) + '. HEALTH ' + hero.hp + '/' + hero.maxHp + '.', 192, 87, 'c4');
  if (up && uiButton(90, 102, 100, 'SPEND POINTS', { hot:true })){ w.result = null; openLevelUp(); }
  if (uiButton(up ? 194 : 142, 102, 100, 'KEEP EXPLORING')) w.result = null;
}
function drawDeadPanel(w){
  const hero = w.hero;
  frame(82, 48, 220, 78, 'u1');
  textCentre('YOU DIED', 192, 56, 'h3', 3);
  textCentre(hero.name + ' THE ' + hero.origin.name + ' FELL IN ROUND ' + w.round + '.', 192, 80, 'w');
  textCentre(Game.permadeath ? 'DEATH IS PERMANENT. THE ROAD WAITS FOR ANOTHER.' : 'LOAD A SAVED GAME, OR START DOWN THE ROAD AGAIN.', 192, 89, 'c4');
  if (uiButton(90, 106, 100, 'LOAD GAME', { disabled: !w.anySaves, hot: w.anySaves, hint: w.anySaves ? null : 'NO SAVED GAMES' })) openSaves();       // save.js
  if (uiButton(194, 106, 100, 'NEW CHARACTER')){ resetCreation(); App.screen = 'creation'; }
}
