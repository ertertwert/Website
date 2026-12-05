/* fidget.js
   Bored people. Leave the hero standing for a while and they start to fidget: toss their weapon, put it
   away and eat an apple, tap a foot, look about, whistle, or nod off. Companions and townsfolk do the
   same, less often. It is only for show: nothing here changes the game, and any click or step ends it.

   To add a fidget: give it a line in FIDGETS, draw its extras in drawFidget(), and if it changes the
   picture itself (a hidden weapon, a lifted foot) say so in personSprite(). */

/* How long someone stands still before the first fidget, then between one and the next: [least, most] in ms. (guess) */
const FIDGET_WAIT = { hero:[14000, 20000], ally:[18000, 36000], npc:[24000, 60000] };

/* time: how long it lasts, in ms. front: only when facing you. weapon: only with a weapon in hand. hero: not for townsfolk. */
const FIDGETS = {
  toss:    { time:2700, front:true, weapon:true },     // three throws, each higher than the last
  apple:   { time:4400, front:true },                  // weapon away, three bites, the core over the shoulder
  tap:     { time:2200 },                              // one foot, impatiently
  look:    { time:3200, hero:true },                   // over one shoulder, behind, and back (townsfolk already turn about: town.js)
  whistle: { time:3000, front:true },                  // three notes
  doze:    { time:4000 }                               // Z, Z, Z, and a start
};

const fidgetLook = a => a.kind === 'hero' ? lookOf(a) : a.kind === 'ally' ? a.def.look : a.person.look;
const fidgetWait = a => { const [least, most] = FIDGET_WAIT[a.kind]; return least + Math.random() * (most - least); };

/* Called every frame from play.js. Counts how long each person has stood still, and starts, runs and ends fidgets. */
function tickFidgets(w, dt){
  const calm = w.mode === 'explore' && !w.busy && !App.overlay;
  for (const a of w.actors){
    if (a.kind === 'enemy' || !a.alive) continue;
    const moved = a.x !== a.stoodX || a.y !== a.stoodY || a.moving;
    a.stoodX = a.x; a.stoodY = a.y;
    if (isBeast(a)){ a.still = !calm || moved ? 0 : (a.still || 0) + dt; continue; }          // hound.js: a dog just sits down
    if (!calm || moved || (a.kind === 'npc' && tileDist(a, w.hero) <= 2)){ a.fidget = null; a.still = 0; continue; }       // a townsperson you walk up to stops and looks at you
    if (a.fidget){
      const f = a.fidget, was = f.t; f.t += dt;
      if (a.kind === 'hero') fidgetSounds(f, was);
      if (f.kind === 'look'){ const step = Math.min(3, f.t / 800 | 0); a.facing = step === 1 || step === 2 ? f.facing : -f.facing; a.back = step === 1 || step === 2 ? !f.back : f.back; if (step === 3) a.facing = f.facing; }
      if (f.t >= FIDGETS[f.kind].time){ if (f.kind === 'doze') a.shake = 200; a.fidget = null; a.still = 0; a.fidgetAt = fidgetWait(a); }
      continue;
    }
    a.still = (a.still || 0) + dt;
    if (a.still < (a.fidgetAt ??= fidgetWait(a))) continue;
    const armed = (fidgetLook(a).weapon || 'none') !== 'none';
    const kinds = Object.keys(FIDGETS).filter(k => { const f = FIDGETS[k]; return k !== a.lastFidget && !(f.front && a.back) && !(f.weapon && !armed) && !(f.hero && a.kind === 'npc'); });
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    a.fidget = { kind, t:0, facing:a.facing, back:!!a.back }; a.lastFidget = kind;
  }
}

/* The small noises the hero makes: a crunch at each bite, and the three whistled notes. */
function fidgetSounds(f, was){
  const passed = ms => was < ms && f.t >= ms;
  if (f.kind === 'apple') for (const bite of [900, 1900, 2900]) if (passed(bite) && soundReady()) hiss({ f:2600, ms:70, kind:'bandpass', q:2, vol:.12 });
  if (f.kind === 'whistle') [[200, 880], [1000, 1175], [1800, 988]].forEach(([at, note]) => { if (passed(at) && soundReady()) tone({ f:note, to:note * 1.02, ms:420, type:'sine', vol:.07 }); });
}

/* The picture for the hero, a companion or a townsperson, fidget and all. */
function personSprite(a){
  if (isBeast(a)) return beastSprite(a);          // hound.js
  if (a.walkFrame && a.sideways) return heroSideSprite(fidgetLook(a), a.walkFrame);          // art.js: walking across the screen is seen from the side
  if (a.walkFrame) return heroSprite(fidgetLook(a), a.walkFrame, a.back);                    // straight up or down the screen: the front or the back, as when standing
  const f = a.fidget, look = fidgetLook(a);
  let frame = a.kind === 'npc' ? 0 : a.walkFrame || 0, shown = look;
  let arm = '';                                                                                    // the forearm that drawFidget() will draw moving
  if (f && f.kind === 'toss'){ shown = { ...look, weapon:'none' }; arm = 'weapon'; }               // thrown in the air
  if (f && f.kind === 'apple'){ shown = { ...look, weapon:'none' }; if (f.t < APPLE_EATEN) arm = 'free'; }          // put away
  if (f && f.kind === 'tap') frame = (f.t / 170 | 0) % 2;
  return heroSprite(shown, frame, a.back, arm);
}
const APPLE_EATEN = 3400;          // ms into the apple fidget when only the core is left

/* The colours of someone's sleeve and hand, read off their finished picture (armour changes the sleeve),
   one pixel above the elbow and one in the hand. Kept on the picture so it is only worked out once. */
function armColours(a, arm){
  const s = heroSprite({ ...fidgetLook(a), weapon:'none' }, 0, false);
  if (!s.arms){
    const ctx = s.cv.getContext('2d'), read = (x, y) => { const d = ctx.getImageData(x, y, 1, 1).data; return 'rgb(' + d[0] + ',' + d[1] + ',' + d[2] + ')'; };
    s.arms = { free:{ sleeve:read(15, 14), hand:read(15, 17) }, weapon:{ sleeve:read(6, 14), hand:read(6, 17) } };
  }
  return s.arms[arm];
}
/* A weapon on its own, for throwing: the same layer heroSprite() draws, without the person. */
function looseWeapon(look){
  return bake('loose|' + look.weapon, 22, 30, 11, 27, 0, 0, () => { const layer = HERO_WEAPON[look.weapon]; sprite(layer.rows, layer.map, -11, -27 + layer.y); });
}

/* The extras drawn over someone who is fidgeting. (x, y) is where their feet are; flip is true when they face right.
   Distances are in picture pixels from the feet: the mouth is 18 up, the free hand 4 across and 10 up,
   its elbow 13 up. The weapon hand is the same on the other side. */
function drawFidget(a, x, y, flip){
  const f = a.fidget; if (!f) return;
  const side = flip ? -1 : 1, t = f.t, at = (dx, dy, k) => px(x + side * dx, y + dy, k);
  const dot = (dx, dy, colour) => { c.fillStyle = colour; c.fillRect(x + side * dx, y + dy, 1, 1); };
  /* A forearm, two pixels wide, from the elbow (ex, ey) to the hand (hx, hy), which is drawn in skin. */
  const forearm = (arm, ex, ey, hx, hy) => {
    const col = armColours(a, arm), steps = Math.max(Math.abs(hx - ex), Math.abs(hy - ey), 1);
    for (let n = 0; n < steps; n++){ const ax = Math.round(ex + (hx - ex) * n / steps), ay = Math.round(ey + (hy - ey) * n / steps); dot(ax, ay, col.sleeve); dot(ax + 1, ay, col.sleeve); }
    dot(hx, hy, col.hand); dot(hx + 1, hy, col.hand);
  };
  if (f.kind === 'toss'){
    /* the hand swings up to let go, drops, and comes up a little to catch */
    const throwN = Math.min(2, t / 800 | 0), p = Math.min(1, (t - throwN * 800) / 800), high = [5, 9, 15][throwN];
    const swing = t >= 2400 ? 0 : p < .25 ? Math.round(4 * Math.sin(Math.PI * p / .25)) : p > .85 ? 1 : 0;
    forearm('weapon', -5, -13, -5 - (swing > 1 ? 1 : 0), -10 - swing);
    stamp(looseWeapon(fidgetLook(a)), x - side * (swing > 1 ? 1 : 0), y - Math.max(swing, Math.round(high * 4 * p * (1 - p))), flip);
  }
  if (f.kind === 'apple'){
    if (t < APPLE_EATEN){
      /* each second: up to the mouth, a bite, and down again */
      const s = Math.max(0, t - 400), bites = Math.min(3, Math.floor((s + 500) / 1000)), p = s % 1000;
      const up = t < 400 ? 0 : p < 300 ? p / 300 : p < 600 ? 1 : 1 - (p - 600) / 400;
      const ax = Math.round(4 - 4 * up), ay = Math.round(-12 - 6 * up);
      forearm('free', 4, -13, ax, ay + 2);                                             // the arm lifts the hand, and the hand the apple
      if (bites < 3){ at(ax, ay + 1, 'h2'); at(ax + 1, ay + 1, 'h3'); at(ax + 1, ay, 'h3'); at(ax, ay, bites ? 'w' : 'h3'); at(ax + 1, ay - 1, 'v2'); }
      if (bites === 2) at(ax + 1, ay, 'w');
      if (bites === 3) at(ax, ay + 1, 'b3');                                           // only the core is left
    } else {
      const p = (t - APPLE_EATEN) / 1000;                                                     // the core, thrown over the shoulder
      if (p < 1) at(Math.round(5 + 12 * p), Math.round(-12 - 40 * p * (1 - p) + 12 * p), 'b3');
    }
  }
  if (f.kind === 'whistle') for (let n = 0; n < 3; n++){
    const age = t - 200 - n * 800; if (age < 0 || age > 1300) continue;
    const nx = Math.round(-3 - age / 160 + Math.sin(age / 130) * 1.5), ny = Math.round(-19 - age / 90), k = age > 1000 ? 'm2' : 'm3';
    at(nx, ny + 2, k); at(nx + 1, ny, k); at(nx + 1, ny + 1, k); at(nx + 1, ny + 2, k); at(nx + 2, ny, k);
  }
  if (f.kind === 'doze'){
    for (let n = 0; n < 3; n++){
      const age = t - 300 - n * 1000; if (age < 0 || age > 1400 || t > 3700) continue;
      text('Z', x + 4 + n * 2 + Math.round(age / 350), y - 27 - Math.round(age / 110) - n, age > 1000 ? 'c3' : 'w');
    }
    if (t > 3700) text('!', x - 1, y - 36, 'b3');
  }
}
