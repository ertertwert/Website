/* home.js
   Your own house. Warden Osk sells the old gatehouse in Lastlight (the price is
   HOME_COST in town.js). Once it is yours, the strongbox inside (the '%' on
   Lastlight's map in map.js) keeps anything you put in it, and the bed is free.
   The strongbox is an ordinary container, so what it holds is saved with the
   town like any crate. Owning the house is the flag Game.flags.home.
   Top: moving things in and out. Bottom: the strongbox panel. */

/* There are two homes: the gatehouse in Lastlight and a room in the Undercroft (shorefolk.js sells that one).
   Each is its own purchase, but their strongboxes are a matched pair: both open onto the same things,
   so nothing has to be carried from one map to the other. */
const HOMES = {
  lastlight: { flag:'home',  title:'YOUR HOUSE IN LASTLIGHT',       sale:'A HOUSE FOR SALE. ASK WARDEN OSK AT THE GATE',  shut:'THIS HOUSE IS FOR SALE. WARDEN OSK AT THE GATE HOLDS THE KEY.' },
  undercroft:{ flag:'home2', title:'YOUR ROOM IN THE UNDERCROFT',   sale:'A ROOM TO LET. ASK ARCHIVIST OONA',             shut:'THIS ROOM IS TO LET. ARCHIVIST OONA KEEPS THE ROLLS, AND THE KEYS.' }
};
const homeHere = w => HOMES[w.area.id] || HOMES.lastlight;
const ownsHomeHere = w => !!Game.flags[homeHere(w).flag];
/* The one real strongbox is the box in Lastlight. Any other strongbox hands over to it
   (and pours into it anything it was holding itself). */
function sharedStrongbox(box){
  const town = Game.areas.lastlight, main = town && town.containers.find(c => c.code === '%');
  if (!main || main === box) return box;
  for (const item of box.items.splice(0)) addToStock(main.items, item);
  return main;
}
function openStash(w, box){
  if (!ownsHomeHere(w)){ playSound('locked'); say(w, homeHere(w).shut, 'c4'); return; }
  box = sharedStrongbox(box);
  box.name = 'YOUR STRONGBOX';
  Object.assign(Stash, { box, pick:null, pages:[0, 0] });
  playSound('open'); App.overlay = 'stash';
}
/* Put n of a stack, or one piece of gear, from the pack into the box. Worn gear must be taken off first. */
function storeItem(ch, box, item, n = 1){
  if (item.kind === 'stack'){
    n = Math.min(n, stackCount(ch, item.key));
    if (n < 1) return;
    setStack(ch, item.key, stackCount(ch, item.key) - n);
    addToStock(box.items, makeStack(item.key, n));              // town.js: joins a stack of the same thing
  } else {
    if (!ch.pack.includes(item)) return;
    ch.pack.splice(ch.pack.indexOf(item), 1);
    box.items.push(item);
  }
  playSound('drop'); refreshCharacter(ch);
}
/* Take n of a stack, or one piece of gear, back out. */
function fetchItem(ch, box, item, n = 1){
  if (!box.items.includes(item)) return;
  if (item.kind === 'stack'){
    n = Math.min(n, item.n);
    item.n -= n;
    if (!item.n) box.items.splice(box.items.indexOf(item), 1);
    takeItem(ch, makeStack(item.key, n));
  } else { box.items.splice(box.items.indexOf(item), 1); takeItem(ch, item); }
  playSound('loot');
}

/* ---------- the strongbox panel ---------- */
const Stash = { box:null, pick:null, pages:[0, 0] };       // pick = { item, mine } for the selected row
const STASH_ROWS = 9;
Overlays.stash = function(){
  const w = world, ch = w.hero, box = Stash.box;
  dim(); frame(22, 8, 340, 190, 'u1');
  text(homeHere(w).title, 30, 14, 'b3'); textRight(clockText(w.clock), 354, 14, 'c3');
  const mine = packItems(ch).filter(item => !(item.kind === 'stack' && STACKS[item.key].quest));       // quest things stay with you
  /* two lists side by side: what you carry, what the box holds */
  const column = (list, side, x, title) => {
    const pages = Math.max(1, Math.ceil(list.length / STASH_ROWS)), page = Stash.pages[side] = Math.min(Stash.pages[side], pages - 1);
    text(title, x + 4, 25, 'c3');
    if (pages > 1){
      if (smallButton(x + 130, 23, '<', page === 0)) Stash.pages[side]--;
      if (smallButton(x + 143, 23, '>', page === pages - 1)) Stash.pages[side]++;
    }
    if (!list.length) text(side ? 'THE STRONGBOX IS EMPTY.' : 'YOUR PACK IS EMPTY.', x + 4, 40, 'c3');
    list.slice(page * STASH_ROWS, (page + 1) * STASH_ROWS).forEach((item, n) => {
      const picked = Stash.pick && Stash.pick.mine === !side && (Stash.pick.item === item || (!side && item.kind === 'stack' && Stash.pick.item.kind === 'stack' && Stash.pick.item.key === item.key));
      if (picked) Stash.pick.item = item;                    // pack stacks are rebuilt every frame, so follow the fresh one
      if (drawItemRow(item, x, 34 + n * 13, 156, picked)){
        if (Input.click) Stash.pick = { item, mine: !side };
        if (Input.doubleClick){ if (side) fetchItem(ch, box, item, itemCount(item)); else storeItem(ch, box, item, itemCount(item)); }
      }
    });
  };
  column(mine, 0, 28, 'YOUR PACK');
  column(box.items, 1, 198, 'IN THE STRONGBOX');
  rect(191, 24, 1, 128, 'u3');

  /* the selected thing, and the buttons that move it */
  const pick = Stash.pick, live = pick && (pick.mine ? mine.includes(pick.item) : box.items.includes(pick.item));
  if (live){
    const item = pick.item, stack = item.kind === 'stack', have = stack ? item.n : 1, verb = pick.mine ? 'STORE' : 'TAKE';
    wrap(itemDef(item).name + ': ' + itemAbout(item), 80).slice(0, 2).forEach((l, n) => text(l, 30, 156 + n * 7, n ? 'c4' : 'w'));
    const move = n => { if (pick.mine) storeItem(ch, box, item, n); else fetchItem(ch, box, item, n); };
    if (uiButton(30, 180, 50, verb + (stack ? ' 1' : ''), { hot:true })) move(1);
    if (stack && have > 1 && uiButton(84, 180, 50, verb + ' ' + Math.min(5, have))) move(5);
    if (stack && have > 5 && uiButton(138, 180, 62, verb + ' ALL ' + have)) move(have);
  } else {
    Stash.pick = null;
    text('CLICK A THING TO PICK IT. DOUBLE CLICK MOVES ALL OF IT ACROSS.', 30, 156, 'c3');
    text('YOUR STRONGBOXES IN LASTLIGHT AND THE UNDERCROFT HOLD THE SAME THINGS.', 30, 164, 'c3');
  }
  weightLine(ch, 30, 172);
  if (uiButton(224, 180, 78, 'SLEEP ' + CAMP_HOURS + ' HOURS', { hint:'YOUR OWN BED: FREE. RESTORES HEALTH AND FOCUS AND EASES ' + INN_BLIGHT + ' BLIGHT.' })){ sleepInBed(w, 0); toast('YOU SLEEP IN YOUR OWN BED.'); }
  if (uiButton(306, 180, 48, 'CLOSE')) App.overlay = null;
};
