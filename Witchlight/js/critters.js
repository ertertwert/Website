/* critters.js
   Town animals, only for show. Every open-air town has a dog that wanders, sits, sleeps and now and then
   comes over to see you, birds that fly in, sit on the witchlamps for a while and fly off again
   (at once, if you walk up to their lamp), and about once a minute a tumbleweed blowing through. None of them can be clicked or block the way: the dog is not
   on the map's list of actors, so you walk straight past it, and it gets out from under your feet.
   Nothing here is saved: each visit to a town starts them afresh. Every number is a guess. */

/* ---------- the dog (pictures face left, like every other animal) ---------- */
const DOG_ART = {
  stand:[
"..k.........k...",
".kDk.......kDk..",
"kDDDkkkkkkkDk...",
"keDDDDDDDDDDk...",
"kDDDDDDDDDDDk...",
".kkDDdddddDDk...",
"...kDkkkkkDk....",
"...kDk...kDk....",
"...kDk...kDk....",
"...kkk...kkk...."],
  wag:[
"..k..........k..",
".kDk........kDk.",
"kDDDkkkkkkkkDk..",
"keDDDDDDDDDDk...",
"kDDDDDDDDDDDk...",
".kkDDdddddDDk...",
"...kDkkkkkDk....",
"...kDk...kDk....",
"...kDk...kDk....",
"...kkk...kkk...."],
  step:[
"..k.........k...",
".kDk.......kDk..",
"kDDDkkkkkkkDk...",
"keDDDDDDDDDDk...",
"kDDDDDDDDDDDk...",
".kkDDdddddDDk...",
"..kDkkkkkkkDk...",
"..kDk.....kDk...",
".kDk.......kDk..",
".kkk.......kkk.."],
  sit:[
"..k.............",
".kDk............",
"kDDDkk..........",
"keDDDDk.........",
"kDDDDDDk........",
".kkDDDDDk.......",
"..kDDDDDDk......",
"..kDkDDDDDk.k...",
"..kDkDDDDddkDk..",
"..kkkkkkkkkkk..."],
  sleep:[
"................",
"................",
"................",
"................",
"....kkkkkk......",
"..kkDDDDDDkk....",
".kDDDDDDDDDDk...",
"kDDkDDDDDDDdDk..",
"kDkkkDDDDDdddk..",
".kkkkkkkkkkkk..."]
};
const DOG_COATS = [{ D:'l3', d:'l2' }, { D:'c3', d:'c2' }, { D:'b2', d:'b1' }, { D:'c4', d:'c3' }];          // each town's dog has its own coat
const DOG_STEP_MS = 330;              // time to trot one tile
const DOG_NEAR = 8;                   // how far off it will notice you and come over, in tiles

/* ---------- the birds ---------- */
const BIRD_MOST = 3;                  // how many at once
const BIRD_EVERY = [6000, 16000];     // ms between one arriving and the next
const BIRD_STAY = [7000, 22000];      // ms it sits on a lamp
const BIRD_SPEED = 75;                // pixels a second
const BIRD_SHY = 2;                   // it leaves when you come this close to its lamp, in tiles
const LAMP_TOP = 35;                  // how far above its tile a witchlamp's cap is (see drawLamp in art.js)

/* ---------- the tumbleweed ---------- */
const WEED_ART = [
".l.LL.l..",
"l.Ll.lL.l",
".Ll.L.lL.",
"L.lL.Ll.L",
"Ll.l.L.lL",
".L.Ll.lL.",
"l.lL.L.l.",
".Ll.lL.L.",
"..L.l.l.."];
const WEED_EVERY = [45000, 75000];    // ms between one and the next: about once a minute
const WEED_SPEED = 2.4;               // tiles a second, and half as fast again in bad weather

const between = ([least, most]) => least + Math.random() * (most - least);
const critterFree = (w, i, j) => inMap(i, j) && !isSolid(w, i, j) && !actorAt(w, i, j) && !w.containers.some(box => box.i === i && box.j === j);

/* The animals of this place, made the first time they are asked for. Null where there are none. */
function townCritters(w){
  if (w.critters !== undefined) return w.critters;
  w.critters = null;
  if (!w.area.town || !isOutdoors(w.area)) return null;          // weather.js: not down in the Undercroft
  const lamps = [];
  for (let j = 0; j < mapN; j++) for (let i = 0; i < mapN; i++){ const o = objectAt(w, i, j); if (o && o.draw === drawLamp) lamps.push({ i, j }); }
  let dog = null;
  for (let tries = 0; tries < 80 && !dog; tries++){
    const i = roll(2, mapN - 3), j = roll(2, mapN - 3);
    if (critterFree(w, i, j) && tileDist({ i, j }, w.hero) > 2) dog = { i, j, x:i, y:j, facing:-1, state:'stand', t:between([1000, 3000]), steps:0, coat:DOG_COATS[[...w.area.id].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % DOG_COATS.length] };
  }
  return w.critters = { dog, lamps, birds:[], nextBird:between([1500, 5000]), weed:null, nextWeed:between([8000, 25000]) };
}

/* Called every frame from play.js. */
function tickCritters(w, dt){
  const cr = townCritters(w);
  if (!cr || w.mode !== 'explore' || App.overlay) return;
  if (cr.dog) tickDog(w, cr.dog, dt);
  tickBirds(w, cr, dt);
  tickWeed(w, cr, dt);
}

/* A tumbleweed crosses the whole place in a straight line, along a row or a column of tiles. It picks the
   line with the least in its way, and hops over whatever is. */
function tickWeed(w, cr, dt){
  if (!cr.weed){
    cr.nextWeed -= dt;
    if (cr.nextWeed > 0) return;
    cr.nextWeed = between(WEED_EVERY);
    const lines = [];
    for (let n = 1; n < mapN - 1; n++) for (const along of ['i', 'j']){
      let blocked = 0;
      for (let k = 0; k < mapN; k++) if (isSolid(w, along === 'i' ? k : n, along === 'i' ? n : k)) blocked++;
      lines.push({ n, along, blocked, order:blocked + Math.random() });
    }
    const line = lines.sort((a, b) => a.order - b.order)[0], back = Math.random() < .5;
    cr.weed = { along:line.along, n:line.n, at:back ? mapN : -1, dir:back ? -1 : 1, age:0, x:0, y:0 };
  }
  const weed = cr.weed;
  weed.age += dt;
  weed.at += weed.dir * WEED_SPEED * (weatherNow() === WEATHER.fair ? 1 : 1.5) * dt / 1000;
  weed.x = weed.along === 'i' ? weed.at : weed.n; weed.y = weed.along === 'i' ? weed.n : weed.at;
  if (weed.at < -1.5 || weed.at > mapN + .5) cr.weed = null;
}
/* Its picture turns over as it rolls (four views of the same tangle), and it skips along in small bounces: higher over anything solid. */
function weedSprite(weed){
  const turn = (weed.age / 110 | 0) % 4;
  return bake('weed|' + turn, 9, 9, 4, 8, 0, 0, () => {
    const rows = turn % 2 ? WEED_ART.map((_, y) => [...WEED_ART].map(row => row[y]).join('')) : WEED_ART;          // every other view is the tangle on its side
    for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) if ((x - 4) ** 2 + (y - 4) ** 2 <= 14) px(x - 4, y - 8, 'l1');          // a dark ball behind the twigs, so it reads against the ground
    sprite(turn > 1 ? [...rows].reverse() : rows, { L:'l3', l:'l2' }, -4, -8);
  });
}
function weedLift(w, weed){
  const over = isSolid(w, Math.round(weed.x), Math.round(weed.y)) && inMap(Math.round(weed.x), Math.round(weed.y));
  return Math.round(Math.abs(Math.sin(weed.age / 190)) * 4) + (over ? 22 : 0);
}

function tickDog(w, dog, dt){
  const hero = w.hero, gap = tileDist(dog, hero);
  if (dog.state === 'walk'){
    dog.k = Math.min(1, dog.k + dt / DOG_STEP_MS);
    dog.x = dog.fi + (dog.i - dog.fi) * dog.k; dog.y = dog.fj + (dog.j - dog.fj) * dog.k;
    if (dog.k < 1) return;
    if (dog.steps > 0 && !(dog.seek && tileDist(dog, hero) <= 1) && dogStep(w, dog)) return;
    dog.state = dog.seek ? 'greet' : 'stand'; dog.t = dog.seek ? 3500 : between([800, 2500]); dog.seek = false;
    return;
  }
  if (gap === 0){ dog.steps = 2; dog.seek = false; if (dogStep(w, dog)) return; }          // you are standing on it: it gets up and moves
  dog.t -= dt;
  if (dog.t > 0) return;
  /* what next? */
  const r = Math.random();
  if (dog.state === 'sleep' || dog.state === 'sit' || dog.state === 'greet'){ dog.state = 'stand'; dog.t = between([800, 2000]); }
  else if (r < .2 && gap > 1 && gap <= DOG_NEAR){ dog.seek = true; dog.steps = 12; if (!dogStep(w, dog)){ dog.seek = false; dog.t = 1000; } }
  else if (r < .65){ dog.seek = false; dog.steps = roll(2, 6); if (!dogStep(w, dog)) dog.t = 1000; }
  else if (r < .85){ dog.state = 'sit'; dog.t = between([3000, 7000]); }
  else { dog.state = 'sleep'; dog.t = between([10000, 25000]); }
}
/* Start one trot to a tile beside the dog: towards you if it is coming over, otherwise mostly straight on. False if it is boxed in. */
function dogStep(w, dog){
  const spots = [[1,0],[-1,0],[0,1],[0,-1]].map(([di, dj]) => ({ i:dog.i + di, j:dog.j + dj, di, dj })).filter(t => critterFree(w, t.i, t.j) && !(t.i === w.hero.i && t.j === w.hero.j));
  if (!spots.length){ dog.state = 'stand'; return false; }
  let to;
  if (dog.seek) to = spots.sort((a, b) => tileDist(a, w.hero) - tileDist(b, w.hero) || Math.abs(a.i - w.hero.i) + Math.abs(a.j - w.hero.j) - Math.abs(b.i - w.hero.i) - Math.abs(b.j - w.hero.j))[0];
  else to = (Math.random() < .7 && spots.find(t => t.di === dog.di && t.dj === dog.dj)) || spots[Math.floor(Math.random() * spots.length)];
  const dx = to.di - to.dj; if (dx) dog.facing = dx > 0 ? 1 : -1;
  Object.assign(dog, { fi:dog.i, fj:dog.j, i:to.i, j:to.j, di:to.di, dj:to.dj, k:0, state:'walk', steps:dog.steps - 1 });
  return true;
}
function dogSprite(dog){
  const now = performance.now();
  const pose = dog.state === 'walk' ? (dog.k * 2 % 1 < .5 ? 'step' : 'stand') : dog.state === 'greet' ? ((now / 130 | 0) % 2 ? 'wag' : 'stand') : dog.state === 'stand' && dog.t < 600 ? 'wag' : dog.state;
  return bake('dog|' + pose + dog.coat.D, 16, 10, 7, 9, 0, 0, () => sprite(DOG_ART[pose], { k:'k', e:'k', ...dog.coat }, -7, -9));
}
/* What floats over the dog: Zs while it sleeps, a heart when it has come to see you. */
function drawDogExtras(dog, x, y){
  const now = performance.now();
  if (dog.state === 'sleep'){ const age = now % 2000; text('Z', x + 4 + Math.round(age / 500), y - 9 - Math.round(age / 200), age > 1400 ? 'c3' : 'c4'); }
  if (dog.state === 'greet' && dog.t < 2600){ const up = Math.round((2600 - dog.t) / 400), hx = x - 1, hy = y - 14 - up; for (const [dx, dy] of [[0,0],[2,0],[0,1],[1,1],[2,1],[1,2]]) px(hx + dx, hy + dy, 'h3'); }
}

function tickBirds(w, cr, dt){
  cr.nextBird -= dt;
  if (cr.nextBird <= 0 && cr.birds.length < BIRD_MOST){
    cr.nextBird = between(BIRD_EVERY);
    const side = Math.random() < .5 ? -1 : 1, free = cr.lamps.filter(l => !cr.birds.some(b => b.lamp === l) && tileDist(l, w.hero) > BIRD_SHY);
    const lamp = Math.random() < .8 && free.length ? free[Math.floor(Math.random() * free.length)] : null;          // now and then one only flies through
    const [hx, hy] = tilePos(w.hero.i, w.hero.j), [lx, ly] = lamp ? tilePos(lamp.i, lamp.j) : [hx, hy];
    const tx = lamp ? lx : hx - side * 260, ty = lamp ? ly - LAMP_TOP : hy - 80 - Math.random() * 60;
    cr.birds.push({ x:(lamp ? lx : hx) + side * 240, y:ty - 60 - Math.random() * 50, tx, ty, lamp, state:'fly', facing:-side, t:0, flap:Math.random() * 300 });
  }
  for (const b of cr.birds){
    b.flap += dt;
    if (b.state === 'sit'){
      b.t -= dt; b.hop -= dt;
      if (b.hop <= 0){ b.hop = between([900, 3000]); if (Math.random() < .5) b.facing = -b.facing; else b.peck = 250; }
      b.peck = Math.max(0, (b.peck || 0) - dt);
      if (b.t <= 0 || tileDist(b.lamp, w.hero) <= BIRD_SHY){ const [hx] = tilePos(w.hero.i, w.hero.j); b.state = 'leave'; b.lamp = null; b.facing = b.x >= hx ? 1 : -1; b.tx = b.x + b.facing * 300; b.ty = b.y - 150; }
      continue;
    }
    const dx = b.tx - b.x, dy = b.ty - b.y, far = Math.hypot(dx, dy), go = BIRD_SPEED * dt / 1000;
    if (dx) b.facing = dx > 0 ? 1 : -1;
    if (far > go){ b.x += dx / far * go; b.y += dy / far * go; continue; }
    if (b.state === 'fly' && b.lamp){ b.x = b.tx; b.y = b.ty; b.state = 'sit'; b.t = between(BIRD_STAY); b.hop = 800; }
    else b.gone = true;
  }
  cr.birds = cr.birds.filter(b => !b.gone);
}
/* Birds are drawn over everything else in the place. (ox, oy) is where the map's top corner is on screen. facing: 1 is right. */
function drawBirds(w, ox, oy){
  const cr = townCritters(w); if (!cr) return;
  for (const b of cr.birds){
    const x = Math.round(ox + b.x), y = Math.round(oy + b.y), f = b.facing;
    if (b.state === 'sit'){
      px(x, y, 'c4'); px(x, y - 1, 'c4'); px(x - f, y - 1, 'c4'); px(x - f, y, 'c3'); px(x - 2 * f, y, 'c3');          // body, and a tail behind
      if (b.peck > 0) px(x + f, y - 1, 'w'); else { px(x, y - 2, 'w'); px(x + f, y - 2, 'b3'); }                        // head down, or head up with its beak
      continue;
    }
    const wing = (b.flap / 110 | 0) % 4, lift = wing === 0 ? -1 : wing === 2 ? 1 : 0;      // wings up, level, down, level
    px(x, y, 'w'); px(x - f, y, 'c4'); px(x + f, y, 'b3');
    for (const d of [1, 2, 3]){ px(x - d, y + lift * Math.min(d, 2), 'c4'); px(x + d - f, y + lift * Math.min(d, 2), 'c4'); }
  }
}
