/* inventory.js
   What the hero carries and wears. An "item" is one of four shapes:
     {kind:'weapon', inst:{def, loaded, count}}   a weapon, remembering its ammo
     {kind:'armour', def}                         body armour
     {kind:'head',   def}                         headgear
     {kind:'stack',  key, n}                      countable things: ammo, bandages, coin
   Worn gear lives in ch.weapons (two hands), ch.armour and ch.head.
   Spare gear lives in ch.pack. Stacks are counters in ch.ammo and ch.items.
   The top half of this file is rules, the bottom half is the two panels. */

const OVERWEIGHT_KG_PER_AP = 5;      // (guess) each 5 kg over your carry weight costs 1 AP

/* ---------- making items ---------- */
const makeWeapon = (id, loaded, count) => ({ kind:'weapon', inst:{ def:WEAPONS[id], loaded: loaded ?? (WEAPONS[id].mag || 0), count: count || 0 } });
const makeArmour = id => ({ kind:'armour', def:ARMOURS[id] });
const makeHead = id => ({ kind:'head', def:HEADS[id] });
const makeStack = (key, n) => ({ kind:'stack', key, n });

/* ---------- describing items ---------- */
const itemDef = item => item.kind === 'weapon' ? item.inst.def : item.kind === 'stack' ? STACKS[item.key] : item.def;
const itemCount = item => item.kind === 'stack' ? item.n : item.kind === 'weapon' && item.inst.def.thrown ? item.inst.count : 1;
const itemWeight = item => Math.round(itemDef(item).weight * itemCount(item) * 100) / 100;
function itemName(item){
  const d = itemDef(item), n = itemCount(item);
  if (item.kind === 'weapon' && d.mag) return d.name + (item.inst.tuned ? ' +' : '') + ' ' + item.inst.loaded + '/' + d.mag;
  return d.name + (item.kind === 'weapon' && item.inst.tuned ? ' +' : '') + (item.kind === 'stack' || d.thrown ? ' X' + n : '');
}
function itemAbout(item){
  const d = itemDef(item);
  if (item.kind === 'weapon')
    return (item.inst.tuned ? 'TUNED. ' : '') + SKILL_BY_ID[d.skill].name + ' WEAPON. ' + weaponDmg(item.inst).join('-') + ' ' + d.type.toUpperCase() + ' DAMAGE, ' + d.ap + ' AP, +' + weaponAcc(item.inst) + ' TO HIT, '
      + (d.range === 1 ? 'MELEE' : 'RANGE ' + d.range) + '.' + (d.str ? ' NEEDS STRENGTH ' + d.str + '.' : '') + (d.crit ? ' +' + d.crit + '% CRITICAL.' : '');
  if (item.kind === 'stack') return d.about;
  const parts = [];
  if (d.physical) parts.push('PHYSICAL ARMOUR ' + d.physical);
  if (d.burn) parts.push('BURN ARMOUR ' + d.burn);
  if (d.evasion) parts.push('EVASION ' + d.evasion);
  if (d.ward) parts.push('WARD +' + d.ward + '%');
  return (d.about ? d.about + ' ' : '') + (parts.length ? parts.join(', ') + '.' : 'NO PROTECTION.');
}

/* ---------- Tinkering: tuning and salvage ----------
   Tuning makes one weapon a little better for good: +2 damage and +5 to hit. It is kept on that
   weapon (inst.tuned), so two revolvers can differ. Relic weapons need Machine Lore instead.
   Salvage breaks spare gear down for materials; the better your Tinkering, the more you get. All (guess). */
const TUNE_SKILL = 60, TUNE_SCRAP = 3, TUNE_DMG = 2, TUNE_ACC = 5;
const weaponDmg = inst => inst.tuned ? [inst.def.dmg[0] + TUNE_DMG, inst.def.dmg[1] + TUNE_DMG] : inst.def.dmg;
const weaponAcc = inst => inst.def.acc + (inst.tuned ? TUNE_ACC : 0);
const tuneSkill = inst => inst.def.skill === 'relic' ? 'machine' : 'tinker';
function tuneBlocker(world, inst){
  const ch = world.hero, skill = tuneSkill(inst);
  if (inst.tuned) return 'ALREADY TUNED';
  if (inst.def.thrown || inst.def === WEAPONS.fists) return 'CANNOT BE TUNED';
  if (world.mode !== 'explore' || world.busy) return 'NOT IN A FIGHT';
  if (!stackCount(ch, 'toolRoll')) return 'NEEDS A TOOL ROLL';
  if (ch.skills[skill] < TUNE_SKILL) return 'NEEDS ' + SKILL_BY_ID[skill].name + ' ' + TUNE_SKILL;
  if (stackCount(ch, 'scrap') < TUNE_SCRAP) return 'NEEDS ' + TUNE_SCRAP + ' SCRAP METAL';
  return null;
}
function tuneWeapon(world, inst){
  const ch = world.hero, why = tuneBlocker(world, inst);
  if (why){ toast(why); return; }
  setStack(ch, 'scrap', stackCount(ch, 'scrap') - TUNE_SCRAP); inst.tuned = true; playSound('craft');
  say(world, 'YOU TUNE THE ' + inst.def.name + ': +' + TUNE_DMG + ' DAMAGE, +' + TUNE_ACC + ' TO HIT.', 'b3'); toast(inst.def.name + ' TUNED');
  refreshCharacter(ch);
}
/* What breaking an item down gives: hide from leathers, rags from cloth, scrap from everything else. */
function salvageYield(ch, item){
  const d = itemDef(item), key = d.look === 'leathers' ? 'hide' : ['coat', 'clothes', 'hood', 'hat'].includes(d.look) ? 'rags' : 'scrap';
  return makeStack(key, Math.max(1, Math.round(d.weight * itemCount(item) * (.25 + ch.skills.tinker / 200))));
}
function salvageItem(world, item){
  const ch = world.hero;
  if (world.mode !== 'explore' || world.busy){ toast('NOT IN A FIGHT'); return; }
  if (!stackCount(ch, 'toolRoll')){ toast('NEEDS A TOOL ROLL'); return; }
  if (!ch.pack.includes(item)) return;
  const got = salvageYield(ch, item);
  ch.pack.splice(ch.pack.indexOf(item), 1); takeItem(ch, got); playSound('craft');
  say(world, 'YOU BREAK DOWN THE ' + itemDef(item).name + ': ' + itemName(got) + '.', 'b3'); toast('SALVAGED: ' + itemName(got));
}

/* ---------- the numbers gear changes ---------- */
const stackCount = (ch, key) => (STACKS[key].ammo ? ch.ammo[key] : ch.items[key]) || 0;
function setStack(ch, key, n){ if (STACKS[key].ammo) ch.ammo[key] = n; else ch.items[key] = n; }
/* The pack as a list of items: spare gear first, then every stack you hold. */
function packItems(ch){
  return [...ch.pack, ...Object.keys(STACKS).filter(key => stackCount(ch, key) > 0).map(key => makeStack(key, stackCount(ch, key)))];
}
function carriedWeight(ch){
  let kg = ch.armour.weight + ch.head.weight;
  for (const inst of ch.weapons) kg += itemWeight({ kind:'weapon', inst });
  for (const item of packItems(ch)) kg += itemWeight(item);
  return Math.round(kg * 10) / 10;
}
/* Recalculate everything worn gear and carried weight affect. Call after any change. */
function refreshCharacter(ch){
  const d = derive(ch.stats, ch.armour), perk = perkMods(ch);
  ch.evasion = d.evasion + (ch.head.evasion || 0) + perk.evasion;
  ch.ward = d.ward + (ch.head.ward || 0);
  ch.protection = { physical: ch.armour.physical + (ch.head.physical || 0) + perk.physical, burn: ch.armour.burn + (ch.head.burn || 0) + perk.burn };
  ch.crit = d.crit + perk.crit; ch.luckyDodge = d.luckyDodge + perk.luckyDodge;
  ch.meleeBonus = d.meleeBonus + perk.meleeBonus; ch.blightRes = d.blightRes + perk.blightRes;
  ch.carry = d.carry + perk.carry;
  ch.maxFocus = d.maxFocus + perk.maxFocus; ch.focusRegen = d.focusRegen + perk.focusRegen;
  if (ch.focus > ch.maxFocus) ch.focus = ch.maxFocus;
  ch.weight = carriedWeight(ch);
  ch.overweight = Math.max(0, Math.ceil((ch.weight - ch.carry) / OVERWEIGHT_KG_PER_AP));
  ch.maxAp = Math.max(1, d.ap + perk.ap - ch.overweight);
  if (ch.ap > ch.maxAp) ch.ap = ch.maxAp;
}

/* ---------- moving items around ---------- */
/* Put an item in the hero's keeping. Stacks add to the counters; thrown
   weapons of a kind you already hold join that bundle. */
function takeItem(ch, item){
  if (item.kind === 'stack') setStack(ch, item.key, stackCount(ch, item.key) + item.n);
  else if (item.kind === 'weapon' && item.inst.def.thrown){
    const mine = [...ch.weapons, ...ch.pack.filter(p => p.kind === 'weapon').map(p => p.inst)].find(inst => inst.def === item.inst.def);
    if (mine) mine.count += item.inst.count; else ch.pack.push(item);
  } else ch.pack.push(item);
  refreshCharacter(ch);
}
/* The four places gear is worn. */
const SLOTS = [{ id:'w0', label:'HAND 1' }, { id:'w1', label:'HAND 2' }, { id:'armour', label:'BODY' }, { id:'head', label:'HEAD' }];
function slotItem(ch, slot){
  if (slot === 'armour') return ch.armour === ARMOURS.clothes ? null : { kind:'armour', def:ch.armour };
  if (slot === 'head') return ch.head === HEADS.none ? null : { kind:'head', def:ch.head };
  const inst = ch.weapons[slot === 'w0' ? 0 : 1];
  return inst.def === WEAPONS.fists ? null : { kind:'weapon', inst };
}
/* Why gear cannot be changed right now, or null. In a fight a weapon change
   costs 2 AP on your turn, and armour cannot be changed at all. */
function gearBlocker(world, kind){
  if (world.busy || world.mode === 'over') return 'NOT NOW';
  if (world.mode !== 'combat') return null;
  if (world.turn !== world.hero) return 'NOT YOUR TURN';
  if (kind === 'armour' || kind === 'head') return 'NO TIME TO CHANGE IN A FIGHT';
  if (kind === 'weapon' && world.hero.ap < smallCost(world.hero)) return 'NEEDS ' + smallCost(world.hero) + ' AP';
  return null;
}
function equipItem(world, item){
  const ch = world.hero;
  if (gearBlocker(world, item.kind) || !ch.pack.includes(item)) return;
  ch.pack.splice(ch.pack.indexOf(item), 1);
  if (item.kind === 'weapon'){
    spend(world, smallCost(ch));
    let hand = ch.weapons.findIndex(inst => inst.def === WEAPONS.fists);      // an empty hand first
    if (hand < 0) hand = ch.active;
    const old = ch.weapons[hand];
    if (old.def !== WEAPONS.fists) ch.pack.push({ kind:'weapon', inst:old });
    ch.weapons[hand] = item.inst; ch.active = hand;
  } else if (item.kind === 'armour'){
    if (ch.armour !== ARMOURS.clothes) ch.pack.push({ kind:'armour', def:ch.armour });
    ch.armour = item.def;
  } else {
    if (ch.head !== HEADS.none) ch.pack.push({ kind:'head', def:ch.head });
    ch.head = item.def;
  }
  playSound(item.kind === 'armour' ? 'armour' : 'equip');
  say(world, 'YOU ' + (item.kind === 'weapon' ? 'READY' : 'PUT ON') + ' THE ' + itemDef(item).name + '.', 'c4');
  refreshCharacter(ch);
}
function unequipSlot(world, slot){
  const ch = world.hero, item = slotItem(ch, slot);
  if (!item || gearBlocker(world, item.kind)) return;
  if (item.kind === 'weapon'){ spend(world, smallCost(ch)); ch.weapons[slot === 'w0' ? 0 : 1] = { def:WEAPONS.fists, loaded:0, count:0 }; }
  if (item.kind === 'armour') ch.armour = ARMOURS.clothes;
  if (item.kind === 'head') ch.head = HEADS.none;
  playSound(item.kind === 'armour' ? 'armour' : 'equip');
  ch.pack.push(item);
  refreshCharacter(ch);
}
/* Dropped things land in a bundle on the hero's tile and can be picked up again. */
function dropItem(world, item){
  const ch = world.hero;
  if (world.busy) return;
  if (item.kind === 'stack') setStack(ch, item.key, 0);
  else if (ch.pack.includes(item)) ch.pack.splice(ch.pack.indexOf(item), 1);
  else return;
  let pile = world.containers.find(k => k.i === ch.i && k.j === ch.j);
  if (!pile){
    pile = { i:ch.i, j:ch.j, code:'p', name:'DROPPED BUNDLE', items:[], dropped:true };
    world.containers.push(pile);
    world.statics.push({ i:ch.i, j:ch.j, type:OBJECT_TYPES.p, code:'p' });
  }
  pile.items.push(item);
  playSound('drop');
  say(world, 'YOU DROP THE ' + itemDef(item).name + '.', 'c4');
  refreshCharacter(ch);
}
function lootItem(world, container, item){
  container.items.splice(container.items.indexOf(item), 1);
  takeItem(world.hero, item);
  playSound(item.kind === 'stack' && item.key === 'coin' ? 'coin' : 'loot');
  say(world, 'YOU TAKE THE ' + itemName(item) + '.', 'b3');
  /* an emptied dropped bundle disappears; crates and lockers stay */
  if (container.dropped && !container.items.length){
    world.containers.splice(world.containers.indexOf(container), 1);
    const n = world.statics.findIndex(s => s.code === 'p' && s.i === container.i && s.j === container.j);
    if (n >= 0) world.statics.splice(n, 1);
  }
}
/* Take the ammunition back out of a weapon. Rounds come out one for one. A charge cell
   only comes back if it is still full: a part-spent cell cannot be saved. */
function unloadBlocker(world, inst){
  const d = inst.def;
  if (!d.mag || inst.loaded <= 0) return 'EMPTY';
  if (world.busy || world.mode !== 'explore') return 'NOT IN A FIGHT';
  if (d.ammo === 'cells' && inst.loaded < d.mag) return 'CELL PART SPENT';
  return null;
}
function unloadWeapon(world, inst){
  const ch = world.hero, d = inst.def;
  if (unloadBlocker(world, inst)) return;
  const n = d.ammo === 'cells' ? 1 : inst.loaded;
  inst.loaded = 0; playSound('reload');
  takeItem(ch, makeStack(d.ammo, n));
  say(world, 'YOU UNLOAD THE ' + d.name + ': +' + n + ' ' + STACKS[d.ammo].name + '.', 'c4');
}
const containerAt = (world, i, j) => world.containers.find(k => k.i === i && k.j === j) || null;

/* ---------- panels ---------- */
function drawItemRow(item, x, y, w, selected){
  const hover = pointerIn(x, y, w, 13);
  if (selected || hover) rect(x, y, w, 13, selected ? 'u3' : 'u2');
  if (selected) rect(x, y, 2, 13, 'm2');
  itemIcon(item, x + 4, y);
  text(itemName(item), x + 20, y + 4, selected ? 'm3' : 'w');
  textRight(itemWeight(item) + ' KG', x + w - 4, y + 4, 'c3');
  if (hover) Input.cursor = 'pointer';
  return hover;
}
function weightLine(ch, x, y){
  const over = ch.weight > ch.carry;
  text('CARRYING ' + ch.weight + ' OF ' + ch.carry + ' KG' + (over ? ': TOO HEAVY, -' + ch.overweight + ' AP' : ''), x, y, over ? 'h3' : 'c3');
}

const Pack = { selected:null, menu:null, page:0 };       // the item or slot id picked in the pack panel; the open right-click menu; which page of the list
const PACK_ROWS = 12;
/* Double click: do the obvious thing with an item or a worn slot. */
function quickUse(world, target){
  if (typeof target === 'string') unequipSlot(world, target);
  else if (target.kind === 'stack'){ if (STACKS[target.key].use) heroUse(world, target.key); }
  else equipItem(world, target);
  Pack.selected = null;
}
/* The choices a right click offers for an item in the pack or a worn slot. */
function packMenuOptions(world, target){
  const ch = world.hero, worn = typeof target === 'string', item = worn ? slotItem(ch, target) : target;
  if (!item) return [];
  const options = [];
  const unload = () => { if (item.kind === 'weapon' && item.inst.def.mag) options.push({ label:'UNLOAD', off: !!unloadBlocker(world, item.inst), run:() => unloadWeapon(world, item.inst) }); };
  const tune = () => { if (item.kind === 'weapon' && !item.inst.tuned && !item.inst.def.thrown) options.push({ label:'TUNE UP', run:() => tuneWeapon(world, item.inst) }); };       // says why if it cannot
  if (worn){ options.push({ label:'TAKE OFF', off: !!gearBlocker(world, item.kind), run:() => quickUse(world, target) }); unload(); tune(); return options; }
  if (item.kind !== 'stack') options.push({ label:'EQUIP', off: !!gearBlocker(world, item.kind), run:() => quickUse(world, item) });
  else if (STACKS[item.key].use) options.push({ label:'USE', off: !!useBlocker(world, item.key), run:() => heroUse(world, item.key) });
  unload(); tune();
  if (item.kind !== 'stack') options.push({ label:'SALVAGE', run:() => { salvageItem(world, item); Pack.selected = null; } });
  options.push({ label:'DROP', off: world.busy || App.screen === 'worldmap', run:() => {
    dropItem(world, item.kind === 'stack' ? makeStack(item.key, stackCount(ch, item.key)) : item); Pack.selected = null; } });
  return options;
}
function drawPackMenu(world, menu, clicked){
  const options = packMenuOptions(world, menu.target), w = 52, h = options.length * 11 + 4;
  const x = Math.min(menu.x, SCREEN_W - w - 2), y = Math.min(menu.y, SCREEN_H - h - 2);
  if (options.length) frame(x, y, w, h, 'u2');
  options.forEach((o, n) => {
    const ry = y + 2 + n * 11, hover = !o.off && pointerIn(x + 2, ry, w - 4, 11);
    if (hover){ rect(x + 2, ry, w - 4, 11, 'u3'); Input.cursor = 'pointer'; }
    text(o.label, x + 6, ry + 3, o.off ? 'u3' : hover ? 'b3' : 'w');
    if (hover && clicked) o.run();
  });
  if (clicked || !options.length) Pack.menu = null;        // any click closes the menu
}
Overlays.pack = function(){
  const w = world, ch = w.hero;
  /* while the right-click menu is open, it alone listens to the pointer */
  const menu = Pack.menu, clicked = Input.click || Input.rightClick;
  let usedRightClick = false;                      // a right click on nothing closes the pack
  if (menu){ Input.click = Input.rightClick = Input.doubleClick = false; Input.blocked = true; }
  dim(); frame(42, 8, 300, 190, 'u1');
  text('PACK', 50, 14, 'b3'); weightLine(ch, 76, 14);

  /* left: everything carried but not worn */
  const items = packItems(ch);
  let chosen = null;                               // the selected item, wherever it is
  if (!items.length) text('YOUR PACK IS EMPTY.', 50, 30, 'c3');
  const pages = Math.max(1, Math.ceil(items.length / PACK_ROWS)), page = Pack.page = Math.min(Pack.page, pages - 1);
  if (pages > 1 && !menu){
    text((page + 1) + '/' + pages, 166, 187, 'c3');
    if (smallButton(50, 184, '<', page === 0)) Pack.page--;
    if (smallButton(63, 184, '>', page === pages - 1)) Pack.page++;
    text('MORE', 78, 187, 'c3');
  }
  items.slice(page * PACK_ROWS, (page + 1) * PACK_ROWS).forEach((item, n) => {
    const same = Pack.selected && (Pack.selected === item || (item.kind === 'stack' && Pack.selected.key === item.key));
    if (same) chosen = item;
    if (drawItemRow(item, 46, 24 + n*13, 150, same)){
      if (Input.click) Pack.selected = item;
      if (Input.doubleClick) quickUse(w, item);
      if (Input.rightClick){ Pack.selected = item; Pack.menu = { x:Input.x, y:Input.y, target:item }; usedRightClick = true; }
    }
  });

  /* right: what is worn, and the hero wearing it */
  text('WORN', 204, 26, 'b3');
  SLOTS.forEach((slot, n) => {
    const y = 34 + n*11, item = slotItem(ch, slot.id), picked = Pack.selected === slot.id, hover = pointerIn(202, y - 2, 136, 10);
    if (picked || hover) rect(202, y - 2, 136, 10, picked ? 'u3' : 'u2');
    if (picked) chosen = item;
    const active = slot.id === 'w' + ch.active;
    text(slot.label, 206, y, active ? 'b3' : 'c3');
    text(item ? itemName(item) : slot.id === 'armour' ? ch.armour.name : slot.id === 'head' ? 'NOTHING' : 'FISTS', 240, y, item ? 'w' : 'u3');
    if (hover){
      Input.cursor = 'pointer';
      if (Input.click) Pack.selected = slot.id;
      if (Input.doubleClick) quickUse(w, slot.id);
      if (Input.rightClick){ Pack.selected = slot.id; Pack.menu = { x:Input.x, y:Input.y, target:slot.id }; usedRightClick = true; }
    }
  });
  stamp(bake('creation-floor', 34, 18, 17, 9, 0, 0, () => drawFlat(0, 0, 'floor')), 270, 112);
  stamp(shadowSprite(), 273, 113); stamp(heroSprite(lookOf(ch)), 270, 112);

  /* bottom right: the selected thing and what you can do with it */
  const worn = typeof Pack.selected === 'string';
  if (chosen){
    wrap(itemDef(chosen).name + ': ' + itemAbout(chosen), 33).slice(0, 5).forEach((l, n) => text(l, 204, 126 + n*7, n ? 'c4' : 'w'));
    const why = gearBlocker(w, chosen.kind), fight = w.mode === 'combat';
    const note = (words, colour) => wrap(words, 20).forEach((l, n) => text(l, 204, 178 + n*7, colour));      // a line under the buttons, kept narrow so it stops short of CLOSE
    if (chosen.kind !== 'stack'){
      const label = worn ? 'TAKE OFF' : 'EQUIP';
      if (uiButton(204, 164, 44, label, { disabled:!!why })){
        if (worn){ unequipSlot(w, Pack.selected); Pack.selected = null; } else { equipItem(w, chosen); Pack.selected = null; }
      }
      if (why) note(why, 'h3'); else if (fight && chosen.kind === 'weapon') note('COSTS ' + smallCost(ch) + ' AP', 'c3');
    } else if (STACKS[chosen.key].use){
      const cant = useBlocker(w, chosen.key);
      if (uiButton(204, 164, 44, 'USE', { disabled:!!cant })) heroUse(w, chosen.key);
      if (cant) note(cant, 'c3');
    }
    if (!worn && uiButton(250, 164, 38, 'DROP', { disabled: w.busy || App.screen === 'worldmap', hint: App.screen === 'worldmap' ? 'YOU CAN ONLY DROP THINGS INSIDE A PLACE' : null })){ dropItem(w, chosen); Pack.selected = null; }
  } else {
    wrap('CLICK AN ITEM TO SEE IT. DOUBLE CLICK TO EQUIP OR TAKE OFF. RIGHT CLICK FOR A MENU (EQUIP, UNLOAD, TUNE UP, SALVAGE, DROP), OR ON NOTHING TO CLOSE.', 33).forEach((l, n) => text(l, 204, 126 + n*7, 'c3'));
  }
  if (uiButton(292, 180, 44, 'CLOSE')){ App.overlay = null; Pack.selected = null; Pack.menu = null; }
  if (menu){ Input.blocked = false; drawPackMenu(w, menu, clicked); }
  else if (Input.rightClick && !usedRightClick){ App.overlay = null; Pack.selected = null; }
};

const Loot = { container:null };
Overlays.loot = function(){
  const w = world, box = Loot.container, ch = w.hero;
  const rows = Math.max(1, box.items.length), h = 50 + rows * 13;
  const y = Math.max(8, 86 - (h >> 1));
  dim(); frame(92, y, 200, h, 'u1');
  text(box.name, 100, y + 6, 'b3');
  if (!box.items.length) text('EMPTY.', 100, y + 20, 'c3');
  let hint = null;
  for (const item of [...box.items]){
    const n = box.items.indexOf(item);
    if (drawItemRow(item, 96, y + 16 + n*13, 192, false)){ hint = itemDef(item).name + ': ' + itemAbout(item); if (Input.click) lootItem(w, box, item); }
  }
  weightLine(ch, 100, y + h - 28);
  if (uiButton(100, y + h - 18, 60, 'TAKE ALL', { disabled: !box.items.length })){
    for (const item of [...box.items]) lootItem(w, box, item);
    if (!box.items.length) App.overlay = null;          // everything taken: nothing left to look at
  }
  if (uiButton(240, y + h - 18, 44, 'CLOSE') || !w.containers.includes(box) && !box.items.length) App.overlay = null;
  if (hint){ const lines = wrap(hint, 60).slice(0, 3); frame(60, y + h + 4, 264, 8 + lines.length * 7, 'u1'); lines.forEach((l, n) => text(l, 66, y + h + 8 + n*7, 'w')); }
};
