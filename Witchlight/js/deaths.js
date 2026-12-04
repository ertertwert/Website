/* deaths.js
   What happens when something dies, and what is left. Nothing simply vanishes. Each kind of creature has
   its own way of going down (DEATHS below), played from the creature's own picture, so a new enemy needs
   no new art: it gets a way to die from its shape, or you can name one for it in ENEMY_DEATH.

     person   hit, staggers back a step, lurches, then falls over backwards and bounces once
     heavy    the big ones: rocks, sinks to its knees, holds there, then pitches forward on its face
     beast    four legs: jumps at the blow, staggers, folds on to its side and kicks twice
     bones    comes apart from the bottom up and drops into a heap, in a puff of dust
     machine  shudders and throws sparks, then slumps where it stands and smokes
     drop     anything that floats or flies: tumbles out of the air and hits the ground
     ghost    stretches upward, comes apart into the air, and leaves a little ash

   Flesh throws a spray of blood away from the blow when it is hit and again when it lands. The drops
   fall, stay where they land, and a pool spreads under the body. Machines do the same in oil.

   An actor that dies gets deadFor = 0 (combat.js: hurt), and play.js counts it up in milliseconds. A body
   with no deadFor (from an old save) is drawn already lying still. Bodies last until you leave the place,
   and can be searched (see the end of this file). Every number here is a (guess). */

/* by picture name (ENEMY_ART). Anything not listed is worked out from its shape in deathOf(). */
const ENEMY_DEATH = { wight:'ghost', cantor:'ghost', unlit:'ghost', falseKeeper:'ghost', boneWarden:'bones', hollowKing:'bones' };
const POOL_MS = 1600;                 // how long the pool takes to spread, once the body is down

/* Blood is red by day. The night colours have no true red, so there it is the dusk's dull crimson. */
const bloodColours = () => P.name === 'A' ? ['h1', 'h2'] : ['r2', 'r3'];
const ease = (from, to, p) => from + (to - from) * clamp(p, 0, 1);
const QUARTER = Math.PI / 2;

/* Each way of dying: lands (ms: when the body hits the ground, so the second spray and the pool start),
   ends (ms: when it lies still), and pose(t, high), which says how the picture is drawn t ms after the blow:
     dx, dy   moved, in pixels (the picture faces left, so +dx is backwards)
     turn     turned about the feet, in radians (+ is backwards)
     tall     squashed to this much of its height (a body lying on iso ground is about half as tall) */
const DEATHS = {
  person:{ lands:820, ends:1000, pose(t, high){
    if (t < 200) return { dx:ease(0, 3, t / 200), dy:0, turn:ease(0, .25, t / 200), tall:1 };                         // knocked back
    if (t < 500) return { dx:ease(3, 5, (t - 200) / 300), dy:0, turn:ease(.25, -.12, (t - 200) / 300), tall:ease(1, .9, (t - 200) / 300) };          // a step, a lurch, the knees going
    const p = clamp((t - 500) / 320, 0, 1), bounce = t > 820 && t < 1000 ? -2 * Math.sin((t - 820) / 180 * Math.PI) : 0;
    return { dx:ease(5, -high * .4, p * p), dy:bounce, turn:ease(-.12, QUARTER, p * p), tall:ease(.9, .55, p) };      // over backwards
  } },
  heavy:{ lands:1350, ends:1500, pose(t, high){
    if (t < 300) return { dx:ease(0, 2, t / 300), dy:0, turn:.1 * Math.sin(t / 300 * Math.PI), tall:1 };              // rocks on its heels
    if (t < 550) return { dx:2, dy:0, turn:0, tall:ease(1, .78, (t - 300) / 250) };                                    // down on its knees
    if (t < 950) return { dx:2, dy:0, turn:.05 * Math.sin((t - 550) / 130), tall:.78 };                                // and stays there, swaying
    const p = clamp((t - 950) / 400, 0, 1), bounce = t > 1350 && t < 1500 ? -2 * Math.sin((t - 1350) / 150 * Math.PI) : 0;
    return { dx:ease(2, high * .4, p * p), dy:bounce, turn:ease(0, -QUARTER, p * p), tall:ease(.78, .55, p) };        // then forward on its face
  } },
  beast:{ lands:780, ends:1500, pose(t){
    if (t < 180) return { dx:0, dy:-5 * Math.sin(t / 180 * Math.PI), turn:0, tall:1 };                                // jumps at the blow
    if (t < 480) return { dx:ease(0, 3, (t - 180) / 300), dy:0, turn:.12 * Math.sin((t - 180) / 75), tall:1 };        // staggers
    if (t < 780) return { dx:3, dy:0, turn:ease(0, .14, (t - 480) / 300), tall:ease(1, .55, ((t - 480) / 300) ** 2) };          // folds on to its side
    return { dx:3, dy:0, turn:.14, tall:.55 + (t < 1500 ? .08 * Math.abs(Math.sin((t - 780) / 115)) * (1 - (t - 780) / 720) : 0) };          // kicks, less each time
  } },
  machine:{ lands:800, ends:900, pose(t){
    if (t < 450) return { dx:(t / 45 | 0) % 2 ? 1 : -1, dy:0, turn:0, tall:1 };                                       // shudders
    const p = clamp((t - 450) / 350, 0, 1);
    return { dx:ease(0, 2, p), dy:ease(0, 2, p * p), turn:ease(0, .32, p * p), tall:ease(1, .9, p) };                 // slumps
  } },
  drop:{ lands:520, ends:700, pose(t, high, gap){
    const p = clamp(t / 520, 0, 1), bounce = t > 520 && t < 700 ? -3 * Math.sin((t - 520) / 180 * Math.PI) : 0;
    return { dx:ease(0, 4, p), dy:gap * p * p + bounce, turn:ease(0, .5, p), tall:ease(1, .7, (t - 420) / 100) };     // out of the air, faster and faster
  } }
};
/* Which way a creature dies: by name, or else by what it is and the shape of its picture. */
function deathOf(a){
  if (a.kind !== 'enemy') return 'person';
  const def = a.def, art = ENEMY_ART[def.art], wide = art.rows[0].length, high = art.rows.length;
  if (ENEMY_DEATH[def.art]) return ENEMY_DEATH[def.art];
  if (art.bob) return 'drop';
  if (wide >= high * 1.2) return 'beast';                 // long and low
  return def.machine ? 'machine' : wide >= 28 ? 'heavy' : 'person';
}

function drawCorpse(a, x, y){
  if (isBeast(a)){ stamp(beastSprite(a), x, y, a.facing > 0); return; }          // hound.js: Soot is only down, not dead
  const t = a.deadFor ?? 1e9, def = a.def || {}, how = deathOf(a), oily = !!def.machine;
  const s = a.kind === 'enemy' ? enemySprite(def, 0, a.back) : heroSprite(a.kind === 'hero' ? lookOf(a) : a.kind === 'ally' ? a.def.look : a.person.look, 0, a.back);
  const wide = s.cv.width, high = s.cv.height, seed = a.i * 31 + a.j * 7, side = a.facing > 0 ? -1 : 1;          // side: which way is backwards on screen

  if (how === 'ghost'){
    const p = clamp(t / 700, 0, 1);
    if (p < 1){ c.save(); c.globalAlpha = 1 - p; c.translate(x, y); if (a.facing > 0) c.scale(-1, 1); c.scale(1 - .3 * p, 1 + .6 * p); c.drawImage(s.cv, -s.ax, -s.ay); c.restore(); }
    if (t < 1100) for (let n = 0; n < 10; n++){ const age = t - n * 40; if (age > 0 && age < 700) px(x + Math.round((hash(n, 1, seed) - .5) * wide * .8 + Math.sin(age / 90 + n) * 2), y - Math.round(hash(n, 2, seed) * high * .7 + age / 22), n % 2 ? 'c3' : 'c4'); }          // wisps going up
    if (p > .5) for (const [dx, dy, key] of [[-2,0,'c2'],[-1,0,'c1'],[0,0,'c2'],[1,0,'c1'],[2,0,'c2'],[-1,-1,'c2'],[0,-1,'c3'],[1,-1,'c2']]) px(x + dx, y + dy, key);
    return;
  }
  if (how === 'bones'){ drawBonePile(s, a, x, y, t, seed); return; }

  const way = DEATHS[how], bleeds = how !== 'machine' || oily;
  const [dark, bright] = oily ? ['k', 'u1'] : bloodColours();
  /* the pool: a ragged oval that grows once the body is down */
  const grow = clamp((t - way.lands) / POOL_MS, 0, 1), rx = Math.round((4 + wide / 4) * grow), ry = Math.max(1, rx >> 1);
  if (rx) for (let dy = -ry; dy <= ry; dy++) for (let dx = -rx; dx <= rx; dx++){
    const edge = hash(dx + 60, dy + 60, seed);
    if ((dx / rx) ** 2 + (dy / ry) ** 2 <= 1 - edge * .4) px(x + dx, y + dy, edge > .85 ? bright : dark);
  }
  /* drops that have already landed lie under the body */
  if (bleeds){ drawSpray(x, y, t, seed, side, -high * .55, 16, 1, dark, bright, true); drawSpray(x, y, t - way.lands, seed + 5, side, -3, 9, .45, dark, bright, true); }
  /* the body */
  const gap = high - s.ay - 1;                                         // how far a floating thing has to fall
  const pose = way.pose(Math.min(t, way.ends), high, gap), pic = t < way.ends ? s.cv : deadPicture(s, oily);
  c.save(); c.imageSmoothingEnabled = false;
  c.translate(x, y); if (a.facing > 0) c.scale(-1, 1);
  c.translate(Math.round(pose.dx), Math.round(pose.dy)); c.scale(1, pose.tall); c.rotate(pose.turn);
  c.drawImage(pic, -s.ax, -s.ay);
  c.restore();
  /* drops still in the air fly in front of it */
  if (bleeds){ drawSpray(x, y, t, seed, side, -high * .55, 16, 1, dark, bright, false); drawSpray(x, y, t - way.lands, seed + 5, side, -3, 9, .45, dark, bright, false); }
  if (how === 'heavy' || how === 'drop') drawDust(x, y, t - way.lands, seed, wide);
  if (oily){
    if (t < 6000 && hash(t / 70 | 0, 3, seed) > (t < 450 ? .35 : .8)) px(x + Math.round((hash(t / 70 | 0, 4, seed) - .5) * wide * .7), y - Math.round(hash(t / 70 | 0, 5, seed) * high * .7), t < 450 && hash(t / 70 | 0, 6, seed) > .5 ? 'w' : 'b3');          // sparks
    if (t > way.lands && t < 9000) for (let n = 0; n < 3; n++){ const age = (t - way.lands + n * 500) % 1500; px(x + side * 2 + Math.round(Math.sin(age / 200 + n) * 2), y - Math.round(high * .6 + age / 70), age > 900 ? 'c1' : 'c2'); }          // smoke
  }
}
/* A burst of drops. Each flies out (mostly backwards, away from the blow), falls, and stays where it lands.
   from: how high above the feet it starts. force: 1 for the blow, less for the body hitting the ground.
   landed: draw only the ones on the ground (true) or only the ones in the air (false). */
function drawSpray(x, y, t, seed, side, from, count, force, dark, bright, landed){
  if (t <= 0) return;
  const fall = 300;                                                    // pixels a second, every second
  for (let n = 0; n < count; n++){
    const out = side * (hash(n, 1, seed) < .8 ? 1 : -1) * (8 + hash(n, 2, seed) * 42) * force, up = (20 + hash(n, 3, seed) * 75) * force;
    const floor = (hash(n, 4, seed) - .5) * 9;                         // where on the ground it comes down, up or down the screen
    const hits = (up + Math.sqrt(up * up + 2 * fall * (floor - from))) / fall, sec = Math.min(t / 1000, hits), down = sec >= hits;
    if (down !== landed) continue;
    const dx = Math.round(out * sec), dy = Math.round(down ? floor : from - up * sec + fall * sec * sec / 2);
    px(x + dx, y + dy, down ? dark : bright);
    if (down && n % 3 === 0) px(x + dx + side, y + dy, dark);          // some land as a smear
    if (!down) px(x + dx - Math.sign(out), y + dy + (sec * fall > up ? -1 : 1), dark);          // a short tail behind it in the air
  }
}
/* A low ring of dust thrown out when something heavy comes down. */
function drawDust(x, y, t, seed, wide){
  if (t <= 0 || t > 450) return;
  const p = t / 450;
  for (let n = 0; n < 12; n++){ const dir = n % 2 ? 1 : -1; px(x + Math.round(dir * (wide * .25 + p * (8 + hash(n, 1, seed) * 10))), y - Math.round(hash(n, 2, seed) * 5 * (1 - p)) + (n % 3) - 1, p > .6 ? 'c2' : 'c3'); }
}
/* Bones: the picture is cut into bands three rows deep. They let go one after another from the ground up,
   drop, and stack into a low untidy heap. */
function drawBonePile(s, a, x, y, t, seed){
  const wide = s.cv.width, high = s.cv.height, band = 3, bands = Math.ceil(high / band), pic = t < 900 ? s.cv : deadPicture(s, false, true);
  c.save(); c.imageSmoothingEnabled = false; c.translate(x, y); if (a.facing > 0) c.scale(-1, 1);
  for (let n = bands - 1; n >= 0; n--){                                // n = 0 is the band at the top of the picture
    const fromGround = bands - 1 - n, top = n * band - s.ay;           // where the band sits while the thing stands
    const rest = -2 - Math.round(fromGround * .55);                    // and where it comes to rest in the heap
    const wait = 180 + fromGround * 22, sec = Math.max(0, t - wait) / 1000;
    const dy = Math.min(rest - top, 420 * sec * sec), down = dy >= rest - top;
    const shake = t < wait ? ((t / 40 | 0) % 2 ? 1 : 0) : 0, slide = down ? Math.round((hash(n, 1, seed) - .5) * Math.min(10, fromGround * 1.2)) : 0;
    c.drawImage(pic, 0, n * band, wide, band, -s.ax + shake + slide, top + dy, wide, band);
  }
  c.restore();
  drawDust(x, y, t - 650, seed, wide);
}
/* A creature's picture as a body: darker, and spotted with blood (or oil; bones stay clean). Made once and kept on the picture. */
function deadPicture(s, oily, clean){
  if (s.dead) return s.dead;
  const cv = document.createElement('canvas'); cv.width = s.cv.width; cv.height = s.cv.height;
  const ctx = cv.getContext('2d'); ctx.drawImage(s.cv, 0, 0);
  ctx.globalCompositeOperation = 'source-atop';                    // paint only where the creature already is
  ctx.globalAlpha = .35; ctx.fillStyle = P.k; ctx.fillRect(0, 0, cv.width, cv.height); ctx.globalAlpha = 1;
  ctx.fillStyle = P[oily ? 'k' : bloodColours()[0]];
  if (!clean) for (let n = 0; n < cv.width * cv.height / 45; n++) ctx.fillRect(Math.floor(hash(n, 1, cv.width) * cv.width), Math.floor(hash(n, 2, cv.height) * cv.height), 2, 1);
  return s.dead = cv;
}

/* ---------- searching the bodies ----------
   Every enemy that dies leaves what it was carrying where it fell: click the body, like any crate. Most
   carry little or nothing (a few coins, some rounds, a rag), beasts almost never anything, machines scrap
   and the odd charge cell. Bosses carry real loot. Luck helps a little. All (guess).

   Each line: [chance %, item, least, most]. The chance gets +2 for every point of Luck. */
const CORPSE_LOOT = {
  person:  [[75, 'coin', 4, 18], [45, 'rounds', 2, 6], [25, 'bandage', 1, 1], [25, 'rags', 1, 2], [15, 'scrap', 1, 1], [6, 'salve', 1, 1], [4, 'lockpicks', 1, 1]],
  beast:   [[10, 'coin', 1, 6], [8, 'ashbloom', 1, 1]],                       // something it swallowed. Hides are skinned after the fight (combat.js)
  machine: [[65, 'scrap', 1, 3], [30, 'cells', 1, 1], [15, 'rounds', 2, 5]],
  ghost:   [[35, 'coin', 3, 12], [12, 'tea', 1, 1]],                          // grave goods
  boss:    [[100, 'coin', 80, 200], [100, 'rounds', 10, 20], [70, 'cells', 1, 3], [100, 'salve', 1, 3], [50, 'tonic', 1, 2]]
};
const BOSS_RARE = 60, BOSS_BOOK = 30;          // % that a boss also carries one rare piece of gear, and one skill book

function corpseKind(def){
  const art = ENEMY_ART[def.art];
  if (def.boss) return 'boss';
  if (def.machine) return 'machine';
  if (ENEMY_DEATH[def.art] === 'ghost') return 'ghost';
  return art.rows[0].length < art.rows.length * 1.2 ? 'person' : 'beast';          // upright, or long and low: the same test the fall uses
}
function corpseLoot(def){
  const kind = corpseKind(def), luck = Game.hero.stats.LCK * 2, rich = (onShore() ? 2 : 1) * (kind === 'boss' ? 1 + (Game.plus || 0) : 1), out = [];
  for (const [chance, key, least, most] of CORPSE_LOOT[kind]) if (d100() <= chance + luck) out.push(makeStack(key, roll(least, most) * (key === 'coin' ? rich : 1)));
  if (kind === 'boss' && d100() <= BOSS_RARE + luck) out.push(rareGears(1)[0]);          // roadside.js
  if (kind === 'boss' && d100() <= BOSS_BOOK + luck) out.push(randomBook());             // relics.js
  return thinPurse(out);                                                                 // rules.js: hard mode thins the coin
}
/* Called when an enemy dies (combat.js: hurt, and the consoles in play.js). Puts its loot on its tile as a
   container marked corpse:true. Two that fall on one tile, or one that falls on a bundle, share it. */
function leaveCorpse(world, enemy){
  const items = corpseLoot(enemy.def);
  if (!items.length) return;
  const kind = corpseKind(enemy.def), name = kind === 'machine' ? 'WRECKED ' + enemy.name : kind === 'ghost' ? 'ASHES OF THE ' + enemy.name : 'DEAD ' + enemy.name;
  const there = containerAt(world, enemy.i, enemy.j);
  if (there && (there.corpse || there.dropped)){
    for (const item of items){ const same = item.kind === 'stack' && there.items.find(o => o.kind === 'stack' && o.key === item.key); if (same) same.n += item.n; else there.items.push(item); }          // coins join coins
    return;
  }
  if (!there) world.containers.push({ i:enemy.i, j:enemy.j, code:'x', name, items, corpse:true });
}
