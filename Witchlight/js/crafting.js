/* crafting.js
   Making things from materials. A recipe needs a skill at a certain level,
   some materials, and sometimes a tool roll. Crafting is free of time and can
   be done anywhere outside a fight. All levels and amounts are (guess).
   Top: the recipes and rules. Bottom: the crafting panel. */

/* makes(): the item you get.  needs: stacks used up.  tools: needs a tool roll.
   taught: hidden until someone teaches it (see reward.recipe in quests.js). */
const RECIPES = [
  { id:'bandage', name:'BANDAGE',           skill:'medicine', level:20, needs:{ rags:2 },               makes:() => makeStack('bandage', 1) },
  { id:'salve',   name:'ASHBLOOM SALVE',    skill:'medicine', level:45, needs:{ ashbloom:1, rags:1 },   makes:() => makeStack('salve', 1) },
  { id:'tonic',   name:'BLIGHT TONIC',      skill:'medicine', level:50, needs:{ ashbloom:1, glass:1 },  makes:() => makeStack('tonic', 1), taught:true },
  { id:'knives',  name:'THROWING KNIVES',   skill:'tinker',   level:30, needs:{ scrap:1 }, tools:true,  makes:() => makeWeapon('throwKnife', 0, 2) },
  { id:'rounds',  name:'ROUNDS',            skill:'tinker',   level:40, needs:{ scrap:1 }, tools:true,  makes:() => makeStack('rounds', 6) },
  { id:'cell',    name:'CHARGE CELL',       skill:'machine',  level:50, needs:{ glass:2, scrap:1 }, tools:true, makes:() => makeStack('cells', 1) },
  { id:'jerkin',  name:'HOUNDSKIN JERKIN',  skill:'survival', level:45, needs:{ hide:4, rags:2 },       makes:() => makeArmour('jerkin') },
  { id:'tea',     name:'ASHBLOOM TEA',      skill:'survival', level:30, needs:{ ashbloom:2 },           makes:() => makeStack('tea', 1) },
  { id:'houndHood', name:'HOUNDSKIN HOOD',  skill:'survival', level:40, needs:{ hide:2, rags:1 },       makes:() => makeHead('houndHood') },
  { id:'lockpicks', name:'LOCKPICKS',       skill:'tinker',   level:50, needs:{ scrap:2 }, tools:true,  makes:() => makeStack('lockpicks', 1) },
  { id:'maul',    name:'FORGE MAUL',        skill:'tinker',   level:60, needs:{ scrap:6 }, tools:true,  makes:() => makeWeapon('maul') },
  { id:'flask',   name:'FIRE FLASKS',       skill:'tinker',   level:35, needs:{ tar:1, rags:1 },        makes:() => makeWeapon('fireFlask', 0, 2), taught:true },
  { id:'platedJerkin', name:'PLATED JERKIN', skill:'tinker',  level:55, needs:{ hide:4, scrap:4, rags:2 }, tools:true, makes:() => makeArmour('platedJerkin'), taught:true }
];
const RECIPE_BY_ID = Object.fromEntries(RECIPES.map(r => [r.id, r]));
const knownRecipes = () => RECIPES.filter(r => !r.taught || Game.learned[r.id]);

/* Why a recipe cannot be made right now, or null. */
function craftBlocker(w, recipe){
  const ch = w.hero;
  if (w.mode !== 'explore' || w.busy) return 'NOT IN A FIGHT';
  if (ch.skills[recipe.skill] < recipe.level) return 'NEEDS ' + SKILL_BY_ID[recipe.skill].name + ' ' + recipe.level;
  if (recipe.tools && !stackCount(ch, 'toolRoll')) return 'NEEDS A TOOL ROLL';
  for (const key in recipe.needs) if (stackCount(ch, key) < recipe.needs[key]) return 'NOT ENOUGH ' + STACKS[key].name;
  return null;
}
function craft(w, recipe){
  const ch = w.hero;
  if (craftBlocker(w, recipe)) return;
  for (const key in recipe.needs) setStack(ch, key, stackCount(ch, key) - recipe.needs[key]);
  const item = recipe.makes(); playSound('craft');
  takeItem(ch, item);                                     // also recalculates carried weight
  say(w, 'YOU MAKE ' + itemName(item) + '.', 'b3');
}

/* ---------- the panel ---------- */
const Craft = { pick:null };
Overlays.craft = function(){
  const w = world, ch = w.hero, list = knownRecipes();
  dim(); frame(42, 8, 300, 190, 'u1');
  text('CRAFTING', 50, 14, 'b3'); textRight(stackCount(ch, 'toolRoll') ? 'TOOL ROLL: YES' : 'TOOL ROLL: NO', 334, 14, 'c3');
  if (!Craft.pick || !list.includes(Craft.pick)) Craft.pick = list[0];
  list.forEach((r, n) => {
    const y = 26 + n * 13, why = craftBlocker(w, r), picked = Craft.pick === r, hover = pointerIn(46, y, 150, 13);
    if (picked || hover) rect(46, y, 150, 13, picked ? 'u3' : 'u2');
    if (picked) rect(46, y, 2, 13, 'm2');
    itemIcon(r.makes(), 50, y);
    text(r.name, 66, y + 4, why ? 'c3' : picked ? 'm3' : 'w');
    if (hover){ Input.cursor = 'pointer'; if (Input.click) Craft.pick = r; if (Input.doubleClick) craft(w, r); }
  });
  rect(199, 24, 1, 150, 'u3');

  /* right: what the selected recipe makes and needs */
  const r = Craft.pick, made = r.makes(), why = craftBlocker(w, r);
  let y = 28;
  text('MAKES ' + itemName(made), 206, y, 'b3'); y += 9;
  for (const l of wrap(itemAbout(made), 32).slice(0, 4)){ text(l, 206, y, 'c4'); y += 7; }
  y += 5; text('NEEDS', 206, y, 'b3'); y += 9;
  const skillOk = ch.skills[r.skill] >= r.level;
  text(SKILL_BY_ID[r.skill].name + ' ' + r.level, 206, y, skillOk ? 'w' : 'h3'); textRight('YOURS ' + ch.skills[r.skill], 334, y, skillOk ? 'c3' : 'h3'); y += 8;
  if (r.tools){ const has = stackCount(ch, 'toolRoll') > 0; text('A TOOL ROLL', 206, y, has ? 'w' : 'h3'); textRight(has ? 'KEPT' : 'NONE', 334, y, has ? 'c3' : 'h3'); y += 8; }
  for (const key in r.needs){
    const have = stackCount(ch, key), enough = have >= r.needs[key];
    text(STACKS[key].name + ' X' + r.needs[key], 206, y, enough ? 'w' : 'h3'); textRight('HAVE ' + have, 334, y, enough ? 'c3' : 'h3'); y += 8;
  }
  if (uiButton(204, 164, 60, 'CRAFT', { disabled:!!why, hot:!why })) craft(w, r);
  if (why) text(why, 204, 182, 'h3'); else text('DOUBLE CLICK A RECIPE TO CRAFT IT.', 204, 182, 'c3');
  if (uiButton(292, 164, 44, 'CLOSE')) App.overlay = null;
};
