/* party.js
   Companions: people who walk and fight beside you. They act on their own in
   a fight (you do not give them orders), follow you while exploring, and
   travel with you on the world map. If one dies, they are gone for good.
   Top: who they are. Middle: joining, leaving, following. Bottom: their turn in a fight. */

/* Fighting numbers work like an enemy's: one attack with a fixed skill.
   For each of YOUR levels after the first they gain hpPerLevel health, 2 skill
   and 1 Evasion, and +1 damage every second level. (guess)
   home: the town they go back to when not travelling with you. */
const COMPANIONS = {
  kestrel:{ name:'KESTREL DUNN', role:'SELLSWORD', home:'lastlight', hp:42, hpPerLevel:4, ap:8, evasion:10, armour:{ physical:4, burn:1 }, ward:0,
    AGI:6, PER:5, LCK:4,
    attack:{ name:'IRON CLUB', skill:65, ap:4, dmg:[7,13], type:'physical', acc:10, crit:5, range:1 },
    look:{ armour:'plate', head:'none', weapon:'club', skin:2, hair:1 },
    banter:'STILL BREATHING, BOTH OF US. THAT IS THE WHOLE JOB.' },
  marrow:{ name:'MARROW', role:'HOUND TRACKER', home:'lastlight', hp:30, hpPerLevel:3, ap:8, evasion:14, armour:{ physical:2, burn:1 }, ward:5,
    AGI:7, PER:8, LCK:5,
    attack:{ name:'LONG RIFLE', skill:70, ap:5, dmg:[10,16], type:'physical', acc:20, crit:8, range:10 },
    look:{ armour:'leathers', head:'hood', weapon:'rifle', skin:0, hair:4 },
    banter:'QUIET. NO, IT IS NOTHING. KEEP WALKING.' },
  ember:{ name:'EMBER VOSS', role:'CINDER-SINGER', home:'saltmouth', hp:28, hpPerLevel:3, ap:8, evasion:12, armour:{ physical:1, burn:4 }, ward:25,
    AGI:6, PER:7, LCK:6,
    attack:{ name:'CINDER SONG', skill:68, ap:4, dmg:[9,15], type:'burn', acc:15, crit:6, range:7 },
    look:{ armour:'coat', head:'none', weapon:'none', skin:2, hair:1 },
    banter:'DO YOU HEAR IT? THE GROUND HERE IS STILL WARM. IT REMEMBERS BURNING.' }
};

/* ---------- joining and leaving ---------- */
const partyLimit = ch => Math.floor(ch.stats.CHA / 3);          // rules doc: Charisma / 3 companions. A special one (Soot, hound.js) does not count
const livingParty = () => Game.party.filter(a => a.alive);
/* Why this person cannot join right now, or null. */
function recruitBlocker(ch){
  if (partyLimit(ch) < 1) return 'NEEDS CHARISMA 3';
  if (livingParty().filter(a => !a.def.special).length >= partyLimit(ch)) return 'PARTY FULL (CHARISMA ' + ch.stats.CHA + ')';
  return null;
}
function newAlly(id){
  const def = COMPANIONS[id];
  return { kind:'ally', id, def, name:def.name, hp:def.hp, maxHp:def.hp, ap:0, maxAp:def.ap, evasion:def.evasion, guard:0,
    armour:def.armour, ward:def.ward, luckyDodge:def.LCK, conditions:{}, alive:true, shake:0, walkFrame:0, moveId:0, moving:false,
    i:0, j:0, x:0, y:0, facing:1,
    person:{ name:def.name, role:def.role, look:def.look, lines:def.lines || COMPANION_LINES, beast:def.beast, picture:def.picture } };
}
/* Companions grow with you: call whenever the party enters a place. */
function scaleAlly(a, heroLevel){
  const max = a.def.hp + a.def.hpPerLevel * (heroLevel - 1) + (a.def.extraHp ? a.def.extraHp() : 0);
  a.hp += max - a.maxHp; a.maxHp = max;
  a.skill = a.def.attack.skill + 2 * (heroLevel - 1);
  a.evasion = a.def.evasion + (heroLevel - 1);
  a.damageBonus = Math.floor((heroLevel - 1) / 2);
  if (a.def.grow) a.def.grow(a);          // hound.js: Soot's tricks change his numbers
}
/* The townsperson becomes a companion and steps out of the town's list of people. */
function recruit(w, npc){
  const ally = newAlly(npc.id);
  Object.assign(ally, { i:npc.i, j:npc.j, x:npc.i, y:npc.j, facing:npc.facing });
  scaleAlly(ally, w.hero.level);
  w.npcs.splice(w.npcs.indexOf(npc), 1);
  Game.party.push(ally);
  refreshActors(w);
  say(w, ally.name + ' JOINS YOU.', 'm2');
}
/* Send a companion home. They can be asked to join again. */
function dismiss(w, ally){
  Game.party.splice(Game.party.indexOf(ally), 1);
  const town = Game.areas[ally.def.home];
  if (town){ const home = town.homes[ally.id]; town.npcs.push(newNpc(ally.id, home.i, home.j)); refreshActors(town); }
  refreshActors(w);
  say(w, ally.name + ' HEADS BACK TO ' + AREAS[ally.def.home].name + '.', 'c4');
}
/* Rebuild the list of everyone standing in an area. */
function refreshActors(w){
  w.allies = w === world || !world ? livingParty() : [];
  w.actors = [w.hero, ...w.enemies, ...w.npcs, ...w.allies];
}
/* Stand the party on free tiles next to the hero when you arrive somewhere. */
function placeAllies(w){
  w.allies = []; w.actors = [w.hero, ...w.enemies, ...w.npcs];
  sootGetsUp();                      // hound.js: if he went down in the last fight, he is back on his feet
  for (const a of livingParty()){
    scaleAlly(a, w.hero.level);
    const path = findPath(w, w.hero, (i, j) => !objectAt(w, i, j) && !actorAt(w, i, j));       // nearest open tile
    const t = path ? path[path.length - 1] : { i:w.hero.i, j:w.hero.j };
    Object.assign(a, { i:t.i, j:t.j, x:t.i, y:t.j, facing:1, guard:0, conditions:{}, shake:0, walkFrame:0, moving:false });
    a.moveId++;
    w.allies.push(a); w.actors.push(a);
  }
}
/* Rest heals companions too: all of it in a bed, half of it at camp. */
function restParty(share){
  for (const a of livingParty()) a.hp = Math.min(a.maxHp, a.hp + Math.ceil(a.maxHp * share));
}

/* ---------- following ---------- */
/* One step for a companion outside a fight. Not awaited by the caller, so a
   newer step simply takes over from an older one (moveId tells them apart). */
function allyStep(a, t){
  const id = ++a.moveId, fx = a.x, fy = a.y;
  face(a, t); a.sideways = t.i - a.i !== t.j - a.j; a.i = t.i; a.j = t.j; a.moving = true;
  return tween(WALK_MS * .8, k => {
    if (a.moveId !== id) return;
    a.x = fx + (t.i - fx) * k; a.y = fy + (t.j - fy) * k;
    a.walkFrame = k >= 1 ? 0 : k < .5 ? 1 : 2;
    if (k >= 1) a.moving = false;
  });
}
/* Anyone who has fallen more than a tile behind takes a step towards you. Returns how many moved. */
function followHero(w){
  let moved = 0;
  for (const a of w.allies){
    if (!a.alive || a.moving || tileDist(a, w.hero) <= 1) continue;
    const path = findPath(w, a, (i, j) => Math.max(Math.abs(i - w.hero.i), Math.abs(j - w.hero.j)) === 1);
    if (path && path.length){ allyStep(a, path[0]); moved++; }
  }
  return moved;
}
/* Before a fight starts, everyone stands still on their own tile. */
function settleAllies(w){
  for (const a of w.allies){ a.moveId++; a.moving = false; a.x = a.i; a.y = a.j; a.walkFrame = 0; }
}

/* ---------- a companion's turn ---------- */
const nearestOf = (from, list) => list.reduce((best, t) => !best || tileDist(from, t) < tileDist(from, best) ? t : best, null);
/* Attack the nearest enemy if it is in reach, otherwise move towards a spot where it is. */
async function allyTurn(w, a){
  const atk = a.attack || a.def.attack, ranged = atk.range > 1;
  await wait(200);
  if (a.def.turn) await a.def.turn(w, a);          // hound.js: Soot howls or barks before he runs in
  for (let safety = 0; safety < 30 && a.ap > 0 && a.alive && w.mode === 'combat'; safety++){
    const target = nearestOf(a, w.order.filter(e => e.kind === 'enemy' && e.alive));
    if (!target) break;
    const inReach = (from) => ranged ? tileDist(from, target) <= atk.range && hasLineOfSight(w, from, target) : tileDist(from, target) <= 1;
    if (inReach(a)){
      if (a.ap < atk.ap) break;
      a.ap -= atk.ap;
      const chance = hitChance({ skill:a.skill, acc:atk.acc, evasion:evasionOf(target), dist:tileDist(a, target), range:atk.range, cover: ranged && hasCover(w, a, target) }) || 5;
      const r = resolveAttack({ chance, dmg:atk.dmg, type:atk.type, bonus:a.damageBonus, critChance:atk.crit }, target);
      face(a, target);
      playSound(attackSound(atk));
      await animateBlow(w, a, target, !ranged, atk.type === 'burn' ? 'm3' : 'w');
      reportBlow(w, a, target, r, atk.verb || 'THE ' + atk.name);
      checkEnd(w);
      await wait(180);
    } else {
      const path = findPath(w, a, (i, j) => inReach({ i, j }));
      if (!path || !path.length) break;
      a.ap--; await stepTo(a, path[0]);
    }
  }
  await wait(120);
}

/* ---------- talking to a companion ---------- */
const COMPANION_LINES = {
  start:{ text:() => Talk.npc.def.banter + ' (HEALTH ' + Talk.npc.hp + '/' + Talk.npc.maxHp + ', ' + Talk.npc.def.attack.name + ' SKILL ' + Talk.npc.skill + ')',
    options:[
      { label:'LET ME PATCH YOU UP. (USES A BANDAGE)', off:ch => Talk.npc.hp >= Talk.npc.maxHp ? 'NOT HURT' : !stackCount(ch, 'bandage') ? 'NO BANDAGES' : null,
        run(w){ const a = Talk.npc, ch = w.hero, heal = STACKS.bandage.use.heal;
          setStack(ch, 'bandage', stackCount(ch, 'bandage') - 1); refreshCharacter(ch);
          a.hp = Math.min(a.maxHp, a.hp + roll(heal[0], heal[1]) + Math.floor(ch.skills.medicine / 15));
          return 'THAT WILL HOLD.'; } },
      { label:'WE SHOULD PART WAYS.', to:'part' }, { label:'NEVER MIND.', leave:true }] },
  part:{ text:'IF THAT IS HOW YOU WANT IT. YOU KNOW WHERE TO FIND ME.',
    options:[{ label:'GO HOME.', leave:true, run(w){ dismiss(w, Talk.npc); } }, { label:'NO, STAY WITH ME.', to:'start' }] }
};

/* A small list of the party's health, drawn in the corner of the screen. */
function drawParty(x, y){
  livingParty().forEach((a, n) => {
    const yy = y + n * 9, label = a.name.split(' ')[0];
    rect(x, yy, 78, 8, 'k'); rect(x + 1, yy + 1, 76, 6, 'u2');
    text(label, x + 3, yy + 2, 'c4');
    rect(x + 36, yy + 2, 40, 4, 'k'); rect(x + 37, yy + 3, Math.ceil(38 * a.hp / a.maxHp), 2, a.hp * 3 <= a.maxHp ? 'h3' : 'm2');
  });
}
