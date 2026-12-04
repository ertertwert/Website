/* rules.js
   The Core Rules as functions. Nothing in here draws or knows about the map,
   so each formula can be read and changed on its own.
   "Round down wherever a division appears" = Math.floor. */

const TAG_BONUS = 15;            // was 20 in rules v0.1, lowered by request
const ORIGIN_BONUS = 10;
const START_POINTS = 5;          // extra stat points at creation
const BLIGHT_PER_HP = 3;         // (guess) hard mode: each 3 Blight costs 1 max health

/* Hard mode, chosen when a game is started and kept in Game.hard. All (guess).
   skills: added to every starting skill.  xpNeeded: every level costs this much more XP,
   which is the same as earning a quarter less.  coin: coin found or paid to you is cut to this.
   enemyHp, enemySkill, enemyEvasion: what every enemy gains. */
const HARD = { skills:-10, xpNeeded:4 / 3, coin:.75, enemyHp:1.25, enemySkill:8, enemyEvasion:4 };
/* New game plus (plus.js): the road walked again by the same hero. Game.plus counts how many times: 0 in a first game.
   What every enemy gains for EACH time round, on top of hard mode. All (guess).
     hp: health is multiplied by 1 + this, then hpFlat is added.   dmg, dmgFlat: the same for the damage of every blow.
     skill, evasion, armour: added.   xp: what it is worth is multiplied by 1 + this.   levels: how far the level cap rises. */
const PLUS = { hp:1, hpFlat:60, dmg:.4, dmgFlat:6, skill:30, evasion:12, armour:3, xp:1, levels:10 };
const coinGain = n => Game.hard ? Math.max(1, Math.round(n * HARD.coin)) : n;
/* Cut the coin in a list of found items (hard mode only). */
function thinPurse(items){ for (const item of items) if (item.kind === 'stack' && item.key === 'coin') item.n = coinGain(item.n); return items; }

/* All dice go through here, so tests can swap in a fixed sequence. */
const Rng = { next: Math.random };
const roll = (lo, hi) => lo + Math.floor(Rng.next() * (hi - lo + 1));
const d100 = () => roll(1, 100);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function baseSkill(stats, skill){ return 15 + 3 * stats[skill.main] + stats[skill.second]; }

/* build = the choices made at creation: {stats, origin, tags}. */
function startingSkills(build){
  const out = {};
  for (const s of SKILLS){
    let v = baseSkill(build.stats, s);
    if (build.tags.includes(s.id)) v += TAG_BONUS;
    if (build.origin && build.origin.skills.includes(s.id)) v += ORIGIN_BONUS;
    if (build.hard) v += HARD.skills;
    out[s.id] = clamp(v, 1, SKILL_MAX);
  }
  return out;
}

/* Everything calculated from the seven stats (plus armour for a few). */
function derive(stats, armour){
  const a = armour || ARMOURS.clothes;
  return {
    maxHp:      20 + stats.END * 6,
    hpPerLevel: 2 + Math.floor(stats.END / 2),
    ap:         6 + Math.floor(stats.AGI / 2),
    initiative: stats.AGI + stats.PER,
    evasion:    stats.AGI * 2 + a.evasion,
    crit:       stats.LCK,
    luckyDodge: stats.LCK,                 // (guess) % chance to slip a blow that would have hit
    meleeBonus: stats.STR - 5,
    carry:      10 + stats.STR * 5,
    sight:      6 + stats.PER,
    maxFocus:   10 + stats.INT * 4,
    focusRegen: 1 + Math.floor(stats.INT / 4),
    skillPoints:5 + stats.INT,
    toxinRes:   stats.END * 4,
    blightRes:  stats.END * 3,
    ward:       stats.END * 2 + a.ward,
    companions: Math.floor(stats.CHA / 3)
  };
}

/* Chance to hit = skill + accuracy - evasion - range penalty - cover - strength
   penalty (+15 if aimed), clamped 5 to 95. Returns null if the shot is impossible. */
function hitChance(o){
  let chance = o.skill + o.acc - o.evasion;
  if (o.range > 1){
    if (o.dist > o.range * 2) return null;
    if (o.dist > o.range) chance -= 4 * (o.dist - o.range);
    if (o.cover) chance -= 20;
  }
  if (o.strShort > 0) chance -= 10 * o.strShort;
  if (o.aimed) chance += 15;
  return clamp(chance, 5, 95);
}

/* Mind spells ignore Evasion: skill + 20 - target's Ward %. */
function mindChance(skill, ward){ return clamp(skill + 20 - ward, 5, 95); }

/* One attack, start to finish. Returns what happened so the caller can
   animate it and write the log line.
   atk: {chance, dmg:[lo,hi], type, bonus, critChance}
   def: {armour:{physical,burn}, ward, toxinRes, luckyDodge} */
function resolveAttack(atk, def){
  const r = { roll:d100(), chance:atk.chance, hit:false, dodged:false, crit:false, damage:0 };
  if (r.roll > atk.chance) return r;
  if (d100() <= (def.luckyDodge || 0)){ r.dodged = true; return r; }
  r.hit = true;
  let dmg = roll(atk.dmg[0], atk.dmg[1]) + (atk.bonus || 0);
  if (d100() <= atk.critChance){ r.crit = true; dmg *= 2; }
  if (atk.type === 'physical' || atk.type === 'burn') dmg -= ((def.protection || def.armour)[atk.type] || 0) + (def.conditions && def.conditions.warded ? def.wardArmour || 0 : 0);      // Ward Skin
  if (atk.type === 'toxin')  dmg = Math.floor(dmg * (100 - (def.toxinRes || 0)) / 100);
  if (atk.type === 'arcane') dmg = Math.floor(dmg * (100 - (def.ward || 0)) / 100);
  r.damage = Math.max(1, dmg);
  return r;
}

/* A requirement used by talk options and quests: {stat:'INT', value:7} or {skill:'speech', value:50}. */
const needText = need => (need.stat ? STATS[need.stat].name : SKILL_BY_ID[need.skill].name) + ' ' + need.value;
const meetsNeed = (ch, need) => (need.stat ? ch.stats[need.stat] : ch.skills[need.skill]) >= need.value;

/* Hard-mode option: Blight a spell leaves in its caster. (guess) */
function blightFromSpell(spell, blightRes){
  return Math.max(1, Math.round(spell.focus * (100 - blightRes) / 100));
}

/* XP needed in total to reach a level: 120, 360, 720 ... Raise XP_STEP to slow levelling, lower it to speed it up. */
const XP_STEP = 60;               // (guess) was 50 until the person found levelling a little too fast
function xpForLevel(level){ return Math.round(XP_STEP * level * (level - 1) * (Game.hard ? HARD.xpNeeded : 1)); }

/* ---------- perks ---------- */
const hasPerk = (ch, id) => ch.perks.includes(id);
/* All the numbers the hero's perks add, summed. */
function perkMods(ch){
  const sum = { physical:0, burn:0, ap:0, meleeBonus:0, maxFocus:0, focusRegen:0, crit:0, luckyDodge:0, carry:0, blightRes:0, evasion:0 };
  for (const id of ch.perks) for (const [k, v] of Object.entries(PERK_BY_ID[id].mods || {})) sum[k] += v;
  return sum;
}
/* Master perks (level:15 in PERKS) stay out of the list until the hero is that level. One you already own always shows. */
/* Legend perks (plus:true) are the same again at level 30, and only in a new game plus. */
const perksOffered = ch => PERKS.filter(p => hasPerk(ch, p.id) || ((!p.level || ch.level >= p.level) && (!p.plus || Game.plus)));
/* ---------- learning spells ----------
   A spell is learned at a level up, if by then you have both the level and the skill it asks for.
   (So you raise the skill first, and the spell comes with your next level.) At the level cap there
   is no next level, so there it is checked every time you earn XP. Returns the spells just learned. */
function learnSpells(ch){
  const learned = [];
  for (const id in SPELLS){
    const s = SPELLS[id];
    if (!ch.spells.includes(s) && ch.level >= s.level && ch.skills[s.school] >= s.skill){ ch.spells.push(s); learned.push(s); }
  }
  ch.spells.sort((a, b) => SKILLS.findIndex(k => k.id === a.school) - SKILLS.findIndex(k => k.id === b.school) || a.level - b.level);
  return learned;
}
/* The next spell of a school this hero has not learned yet, as a line for the sheet. */
const nextSpell = (ch, school) => Object.values(SPELLS).filter(s => s.school === school && !(ch.spells || []).includes(s)).sort((a, b) => a.level - b.level)[0] || null;
/* What the next spell still needs, kept short so it fits on one line: X AT KINDLING 55 (9 MORE).
   The level is only mentioned while the hero is still below it. */
function spellNeed(ch, school){
  const next = nextSpell(ch, school), have = ch.skills[school];
  if (!next) return null;
  return next.name + ' AT ' + SKILL_BY_ID[school].name + ' ' + next.skill
    + (ch.level < next.level ? ' AND LEVEL ' + next.level : '')
    + (have < next.skill ? ' (' + (next.skill - have) + ' MORE)' : '') + '.';
}
function nextSpellText(ch, school){
  const need = spellNeed(ch, school);
  return need ? ' NEXT SPELL: ' + need : ' YOU KNOW EVERY SPELL OF THIS SCHOOL.';
}
/* What a spell costs this hero in Focus. */
const focusCost = (ch, spell) => Math.max(1, spell.focus - (hasPerk(ch, 'deepFlame') ? 2 : 0));
function perkNeedText(perk){
  if (!perk.need) return 'NO REQUIREMENT';
  if (perk.need.stat) return STATS[perk.need.stat].name + ' ' + perk.need.value;
  return perk.need.skills.map(id => SKILL_BY_ID[id].name).join(' OR ') + ' ' + perk.need.value;
}
function meetsPerk(ch, perk){
  if (!perk.need) return true;
  if (perk.need.stat) return ch.stats[perk.need.stat] >= perk.need.value;
  return perk.need.skills.some(id => ch.skills[id] >= perk.need.value);
}
function takePerk(ch, perk){
  if (!ch.perksToPick || hasPerk(ch, perk.id) || !meetsPerk(ch, perk) || (perk.level || 0) > ch.level || (perk.plus && !Game.plus)) return false;
  ch.perks.push(perk.id); ch.perksToPick--;
  if (perk.hp){ ch.baseMaxHp += perk.hp; ch.maxHp += perk.hp; ch.hp += perk.hp; }
  refreshCharacter(ch);
  return true;
}
/* Blight, from blighted ground or (in hard mode) your own spells. Each 3 costs 1 max health. */
function addBlight(ch, amount){
  if (amount > 0 && Game.flags.lampEnd === 'lit') return;      // the main quest's good ending: the Blight cannot take hold in you (story.js)
  if (amount > 0) playSound('blight');
  ch.blight = Math.max(0, ch.blight + amount);          // a negative amount eases it
  ch.maxHp = Math.max(1, ch.baseMaxHp - Math.floor(ch.blight / BLIGHT_PER_HP));
  ch.hp = Math.min(ch.hp, ch.maxHp);
}

const LEVEL_CAP = 20;             // (guess) in a first game. New game plus raises it: always ask levelCap()
const SHORE_LEVELS = 10;          // reaching the second map, the Grey Shore, raises the cap to 30 (shore.js)
const levelCap = () => LEVEL_CAP + PLUS.levels * (Game.plus || 0) + (Game.flags.shore || Game.plus ? SHORE_LEVELS : 0);      // a new game plus hero has already been to the shore
const LEGEND_LEVEL = 30;          // (guess) the level at which legend perks appear, in a new game plus only. Keep the same as level: in PERKS (data.js)
const MASTER_LEVEL = 15;          // (guess) the level at which master perks appear. Keep the same as level: in PERKS (data.js)
/* Add XP and apply any levels it earns. Each level gives health (2 + END / 2)
   and skill points (5 + INT) to spend. Returns how many levels were gained.
   Every third level also gives a perk to choose. */
function grantXp(ch, amount){
  ch.xp += amount;
  let gained = 0;
  while (ch.level < levelCap() && ch.xp >= xpForLevel(ch.level + 1)){
    ch.level++; gained++;
    ch.baseMaxHp += ch.hpPerLevel; ch.maxHp += ch.hpPerLevel; ch.hp += ch.hpPerLevel;
    ch.pointsToSpend += ch.skillPoints;
    if (ch.level % 3 === 0 || ch.level === levelCap()) ch.perksToPick++;            // a perk at levels 3, 6, 9 ... and a last one at the cap
  }
  if (gained || ch.level >= levelCap()) announceSpells(learnSpells(ch));
  if (gained) playSound('levelUp');
  if (gained) for (const a of livingParty()) scaleAlly(a, ch.level);       // party.js: companions grow with you
  return gained;
}
/* Call this whenever a skill has just gone up: any spell now earned is learned on the spot. */
const checkSpells = ch => announceSpells(learnSpells(ch));
function announceSpells(learned){
  for (const s of learned){ if (world) say(world, 'NEW SPELL LEARNED: ' + s.name + '. ' + s.about, 'm2'); toast('NEW SPELL: ' + s.name); playSound('quest'); }
}
/* Raising a skill gets dearer the better you already are, so early levels come
   quickly and mastery takes a whole career. One raise is +1, or +2 if the skill
   is tagged, and costs this many skill points:
     below 50: 1    50-74: 2    75-99: 3    100-124: 4    125-149: 5    150 and up: 6 */
const SKILL_MAX = 200;
const skillCost = value => value < 50 ? 1 : Math.min(6, 2 + Math.floor((value - 50) / 25));
const skillStep = (ch, id) => ch.tags.includes(id) ? 2 : 1;

/* Turn a creation build into a level 1 character. */
function createCharacter(build){
  const o = build.origin, armour = ARMOURS[o.armour], d = derive(build.stats, armour);
  const ch = {
    name: build.name, stats: {...build.stats}, origin: o, tags: [...build.tags],
    skills: startingSkills(build), level: 1, xp: 0,
    armour, head: HEADS[o.head], pack: [], skin: build.skin || 0, hair: build.hair || 0,
    weapons: o.weapons.map(id => ({ def: WEAPONS[id], loaded: WEAPONS[id].mag || 0,
                                    count: WEAPONS[id].thrown ? (o.knives || 0) : 0 })),
    active: 0, ammo: { rounds:0, cells:0, ...o.ammo }, items: {...o.items},
    spells: [],                      // filled in just below, and as you grow: see learnSpells
    blight: 0, pointsToSpend: 0, perks: [], perksToPick: 0
  };
  if (ch.weapons.length < 2) ch.weapons.push({ def: WEAPONS.fists, loaded:0, count:0 });   // two weapon slots
  Object.assign(ch, d);
  refreshCharacter(ch);            // inventory.js: applies worn gear and carried weight
  ch.ap = ch.maxAp;
  ch.baseMaxHp = d.maxHp;
  ch.hp = ch.maxHp; ch.focus = ch.maxFocus;
  learnSpells(ch);                 // a new hero skilled enough in a school starts with its first spell
  return ch;
}
