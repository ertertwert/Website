/* title.js - the opening screen. */
const GAME_TITLE = 'WITCHLIGHT';      // working title
const Screens = {};
const Title = { saves:null };       // are there any saved games? null = not looked yet
/* Faint stars in the void behind everything. */
function drawBackdrop(){
  rect(0, 0, SCREEN_W, SCREEN_H, 'void');
  for (let s = 0; s < 70; s++) px((hash(s,0,40) * SCREEN_W) | 0, (hash(s,1,40) * SCREEN_H) | 0, hash(s,2,40) < .3 ? 'u3' : 'u2');
}
/* ---------- the title scene ----------
   A drifter and a dog walking the road at night, seen from the side, with the world sliding past in
   layers: the further off a layer is, the slower it moves (its "depth": 0 would stand still, 1 moves with
   the road). From the back: sky, moon and clouds; two ridges with the First Lamp burning on the nearer one;
   ruins, a village and a wind pump; then the roadside with its witchlamps; the road; and dark rocks right
   up against the glass. Over that, things come and go on their own clocks: birds, a hound, a tumbleweed,
   a falling star, and the three kinds of weather in turn.
   Everything is drawn fresh each frame from the time (in seconds), so nothing here needs remembering. */
const TITLE_GROUND = 150;             // the line where the land meets the sky, in screen pixels
const TITLE_PACE = 14;                // how fast the road goes by, in pixels a second
/* where x in the world lands on screen, for a layer of this depth that repeats every "every" pixels */
const titleX = (x, depth, every, t) => ((x - t * TITLE_PACE * depth) % every + every) % every - 60;
/* a soft dithered glow: a scatter of dots, thinner toward the edge */
function titleGlow(cx, cy, r, key, t){
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++){
    const far = (dx * dx + dy * dy) / (r * r);
    if (far < 1 && hash(dx + 40, dy + 40, (t * 6 | 0) % 3) > far + .25) px(cx + dx, cy + dy, key);
  }
}
function titleSky(t){
  rect(0, 0, SCREEN_W, SCREEN_H, 'void');
  for (let y = 96; y < TITLE_GROUND; y++) for (let x = (y & 1) * 2; x < SCREEN_W; x += y < 120 ? 4 : 2) px(x, y, 'u1');          // the sky pales toward the horizon
  for (let s = 0; s < 110; s++){
    if (hash(s, t * 1.5 + s | 0, 5) < .1) continue;                                           // each star winks out now and then
    px((hash(s, 0, 40) * SCREEN_W) | 0, (hash(s, 1, 40) * 118) | 0, hash(s, 2, 40) < .15 ? 'c4' : hash(s, 2, 40) < .45 ? 'u3' : 'u2');
  }
  /* a crescent moon: a disc with a bite out of it */
  for (let dy = -9; dy <= 9; dy++) for (let dx = -9; dx <= 9; dx++) if (dx * dx + dy * dy <= 81 && (dx - 5) ** 2 + (dy + 2) ** 2 > 70) px(322 + dx, 60 + dy, hash(dx + 9, dy + 9, 3) < .12 ? 'c3' : 'c4');
  /* a falling star, every 11 seconds */
  const fall = t % 11;
  if (fall < .5){ const sx = 60 + hash(t / 11 | 0, 1, 9) * 200 + fall * 160, sy = 12 + hash(t / 11 | 0, 2, 9) * 30 + fall * 70; for (let n = 0; n < 6; n++) px(sx - n * 2, sy - n, n < 2 ? 'w' : 'c3'); }
  /* slow clouds */
  for (let n = 0; n < 5; n++){
    const x = titleX(n * 150 + hash(n, 1, 2) * 60, .12 + n * .01, 760, t + 400), y = 50 + hash(n, 2, 2) * 34 | 0, wide = 34 + hash(n, 3, 2) * 30 | 0;
    rect(x + 6, y - 3, wide - 16, 3, 'u2'); rect(x, y, wide, 4, 'u2'); rect(x + 4, y + 4, wide - 10, 2, 'u1'); rect(x + 8, y - 4, wide - 22, 1, 'u3');
  }
}
/* Two lines of hills, each a sum of slow waves, and the First Lamp on the nearer one. */
function titleRidges(t){
  for (let x = 0; x < SCREEN_W; x++){
    const far = x + t * TITLE_PACE * .05, near = x + t * TITLE_PACE * .1;
    const high = 38 + 12 * Math.sin(far / 53) + 7 * Math.sin(far / 19 + 2) | 0, low = 20 + 9 * Math.sin(near / 37) + 5 * Math.sin(near / 13 + 1) + 4 * Math.sin(near / 71) | 0;
    rect(x, TITLE_GROUND - high, 1, high, 'u1'); rect(x, TITLE_GROUND - low, 1, low, 'u2');
  }
  const x = Math.round(titleX(300, .1, 700, t)), top = TITLE_GROUND - 62, beat = .5 + .5 * Math.sin(t * 2);
  rect(x - 1, top + 8, 3, 54, 'u3'); rect(x - 2, top + 40, 5, 22, 'u3');
  titleGlow(x, top + 3, 12 + Math.round(beat * 4), 'm1', t);
  rect(x - 2, top, 5, 7, 'k'); rect(x - 1, top + 1, 3, 5, 'm2'); px(x, top + 3, 'm3');
  if (beat > .4) rect(x, top - 40, 1, 38, 'm1');                                              // its beam, going up
}
/* The middle distance: what people built, and what is left of it. */
function titleMiddle(t){
  const G = TITLE_GROUND, lit = n => hash(n, t * 3 | 0, 4) > .08;                              // a window that flickers
  for (const [at, what] of [[40,'ruin'],[150,'village'],[300,'pump'],[390,'tree'],[470,'ruin'],[560,'wall'],[660,'tree'],[720,'tower']]){
    const x = Math.round(titleX(at, .35, 820, t));
    if (what === 'ruin'){ rect(x, G - 30, 12, 30, 'a1'); rect(x + 12, G - 18, 9, 18, 'a1'); rect(x, G - 34, 3, 4, 'a1'); rect(x + 8, G - 32, 2, 2, 'a1'); rect(x + 3, G - 22, 3, 4, 'void'); rect(x + 3, G - 12, 3, 4, 'void'); rect(x + 14, G - 12, 3, 4, 'void'); }
    if (what === 'wall'){ rect(x, G - 10, 40, 10, 'a1'); for (let k = 0; k < 40; k += 6) rect(x + k, G - 13, 3, 3, 'a1'); rect(x + 16, G - 8, 6, 8, 'void'); }
    if (what === 'tree'){ rect(x, G - 22, 2, 22, 'a1'); for (const [dx, dy, len] of [[-6,-18,6],[2,-20,7],[-4,-12,4],[2,-13,5]]) for (let k = 0; k < len; k++) px(x + dx + k * Math.sign(dx + .5) * (dx < 0 ? -1 : 1) + (dx < 0 ? len : 0), G + dy - k / 2 | 0, 'a1'); }
    if (what === 'tower'){ rect(x, G - 44, 8, 44, 'a1'); rect(x - 3, G - 50, 14, 7, 'a1'); rect(x - 3, G - 52, 2, 2, 'a1'); rect(x + 9, G - 52, 2, 2, 'a1'); if (lit(7)) rect(x + 3, G - 47, 2, 2, 'h3'); rect(x + 3, G - 30, 2, 3, 'void'); }
    if (what === 'village') for (let k = 0; k < 4; k++){
      const hx = x + k * 15, tall = 10 + (k % 2) * 5;
      rect(hx, G - tall, 12, tall, 'a1'); for (let r = 0; r < 5; r++) rect(hx - 1 + r, G - tall - 1 - r, 14 - r * 2, 1, 'a2');
      if (lit(k)) rect(hx + 3 + (k % 2) * 4, G - 7, 2, 2, k % 3 ? 'h3' : 'h2');
      if (k % 2 === 0){ rect(hx + 9, G - tall - 6, 2, 5, 'a1'); for (let p = 0; p < 4; p++){ const age = (t * .6 + p / 4) % 1; px(hx + 10 + Math.round(age * 6 + Math.sin(age * 9 + p) * 1.5), G - tall - 7 - Math.round(age * 16), age > .6 ? 'u3' : 'c1'); } }          // chimney smoke
    }
    if (what === 'pump'){                                                                      // a wind pump, turning
      rect(x, G - 36, 1, 36, 'a2'); for (let k = 0; k < 36; k += 6){ px(x - 1 - k / 9 | 0, G - k, 'a1'); px(x + 1 + k / 9 | 0, G - k, 'a1'); }
      for (let blade = 0; blade < 4; blade++){ const turn = t * 1.3 + blade * Math.PI / 2; for (let k = 1; k <= 8; k++) px(x + Math.round(Math.cos(turn) * k), G - 36 + Math.round(Math.sin(turn) * k), k > 4 ? 'a3' : 'a2'); }
      px(x, G - 36, 'c3');
    }
  }
}
/* The roadside: witchlamps with their glow and drifting motes, a bird asleep on one, scrub and fence posts. */
function titleRoadside(t){
  const G = TITLE_GROUND;
  for (const [at, what] of [[30,'lamp'],[110,'scrub'],[170,'fence'],[250,'lamp'],[330,'stone'],[400,'scrub'],[470,'lamp'],[560,'fence']]){
    const x = Math.round(titleX(at, .7, 640, t));
    if (what === 'lamp'){
      titleGlow(x, G - 30, 13, 'm1', t);
      rect(x, G - 26, 1, 26, 'a3'); rect(x - 2, G - 33, 5, 7, 'k'); rect(x - 1, G - 32, 3, 5, 'm2'); px(x, G - 30, 'm3'); rect(x - 2, G - 34, 5, 1, 'c2');
      for (let m = 0; m < 4; m++){ const age = (t * .25 + m / 4 + at) % 1; px(x + Math.round(Math.sin(age * 7 + m * 2) * 7), G - 24 - Math.round(age * 26), age > .7 ? 'm1' : 'm2'); }          // motes of witchlight
      if (at === 250){ px(x, G - 35, 'c4'); px(x - 1, G - 35, 'c3'); px(x, G - 36, 'w'); px(x + 1, G - 36, 'b3'); }                                                                    // someone is roosting
    }
    if (what === 'scrub') for (let k = 0; k < 7; k++) rect(x + k * 2, G - 2 - (hash(k, at, 1) * 5 | 0), 1, 3 + (hash(k, at, 1) * 5 | 0), k % 2 ? 'v1' : 'a2');
    if (what === 'fence'){ for (let k = 0; k < 5; k++) rect(x + k * 9, G - 7 - (k % 2), 1, 8, 'a2'); rect(x, G - 5, 37, 1, 'a2'); }
    if (what === 'stone'){ rect(x, G - 12, 5, 12, 'a2'); rect(x + 1, G - 14, 3, 2, 'a2'); px(x + 2, G - 8, 'm2'); px(x + 2, G - 6, 'm1'); }          // a waystone
  }
}
function titleRoad(t){
  const G = TITLE_GROUND, slid = t * TITLE_PACE;
  rect(0, G, SCREEN_W, SCREEN_H - G, 'e1'); rect(0, G, SCREEN_W, 1, 'e2');
  rect(0, G + 8, SCREEN_W, 17, 'a1'); rect(0, G + 8, SCREEN_W, 1, 'a2'); rect(0, G + 24, SCREEN_W, 1, 'k');
  for (let x = -((slid | 0) % 44); x < SCREEN_W; x += 44) rect(x, G + 16, 12, 1, 'y');                    // the old paint down the middle
  for (let n = 0; n < 60; n++) px(((hash(n, 1, 6) * 500 - slid) % 500 + 500) % 500 - 50, G + 1 + (hash(n, 2, 6) * 7 | 0) + (n % 2 ? 25 : 0), n % 3 ? 'e2' : 'a2');          // stones and tufts
}
/* Dark shapes right in front of the eye, going by fastest of all. */
function titleFront(t){
  for (const [at, wide, tall] of [[0, 40, 9], [130, 22, 6], [260, 60, 12], [420, 30, 7], [520, 46, 10]]){
    const x = Math.round(titleX(at, 1.5, 660, t));
    for (let k = 0; k < wide; k++){ const up = Math.round(tall * Math.sin(k / wide * Math.PI) + hash(k, at, 8) * 2); rect(x + k, SCREEN_H - up - 2, 1, up + 2, 'k'); }
    for (let k = 3; k < wide; k += 5) rect(x + k, SCREEN_H - 6 - Math.round(tall * Math.sin(k / wide * Math.PI)) - (hash(k, at, 3) * 5 | 0), 1, 5, 'k');          // grass on top
  }
}
/* Whoever is on the road: the drifter and the dog, and now and then a tumbleweed, a hound and a flight of birds. */
/* The traveller on the title screen, seen from the side and walking right. The game's own hero picture
   faces you, which looked odd on a road that runs across the screen, so the title has this one of its own:
   a body, and two pairs of legs (striding, and passing each other). */
const WALKER_MAP = { k:'k', L:'l2', l:'l1', s:'s2', H:'h2', h:'h1', m:'m2', P:'l3', p:'l2', T:'c2', B:'l1' };
const WALKER_BODY = [
"....kkkk....",
"...kLLLLk...",
"..kLLLLLLk..",
"..kLLLlssk..",
"..kLLlsssk..",
"..kLLlssk...",
"...kllkk....",
"..kHHHHHk...",
".kPkHHHHhk..",
"kPPkHHHHhk..",
"kPPkHHhHhk..",
"kPpkHHhHhk..",
"kppkHHhHhk..",
".kkkHHhshk..",
"..kHHHHHhk..",
"..kHHHHHhk..",
"..kHmmmmhk..",
"..kkkkkkkk.."];
const WALKER_LEGS = [[
"..kTTkkTTk..",
".kTTk..kTTk.",
".kTk....kTk.",
"kBBk....kBBk",
"kkkk....kkkk"], [
"...kTTTTk...",
"...kTTTTk...",
"....kTTk....",
"....kBBBk...",
"....kkkkk..."]];
const walkerSprite = legs => bake('walker' + legs, 12, 24, 6, 23, 0, 0, () => sprite([...WALKER_BODY, ...WALKER_LEGS[legs]], WALKER_MAP, -6, -23 + legs));          // a step down as the legs pass

function titleTravellers(t){
  const G = TITLE_GROUND;
  const hound = t % 31;                                                                        // a hound lopes past on the far verge
  if (hound < 6) stamp(enemySprite(ENEMIES.ashHound, [0, 1, 0, 2][(t * 9 | 0) % 4]), 420 - hound * 95, G + 6);
  stamp(shadowSprite(), 136, G + 20); stamp(sootSprite('soot', (t * 5 | 0) % 3), 134, G + 19, true);          // hound.js: Soot, the lamp-hound
  stamp(shadowSprite(), 173, G + 19); stamp(walkerSprite((t * 5 | 0) % 2), 170, G + 18);
  const weed = t % 17;                                                                         // the wind is going their way
  if (weed < 9) stamp(weedSprite({ age:weed * 1000 }), -10 + weed * 52, G + 23 - Math.round(Math.abs(Math.sin(weed * 5)) * 5));
  const flock = (t + 6) % 19;                                                                  // birds, in a V
  if (flock < 10) for (let n = 0; n < 5; n++){
    const x = Math.round(-20 + flock * 46 - Math.abs(n - 2) * 7), y = Math.round(70 + Math.abs(n - 2) * 5 + Math.sin(flock * 2 + n) * 2), lift = [-1, 0, 1, 0][(t * 9 + n | 0) % 4];
    px(x, y, 'c4'); px(x + 1, y, 'b3'); for (const d of [1, 2, 3]){ px(x - d, y + lift * Math.min(d, 2), 'c3'); px(x + d - 1, y + lift * Math.min(d, 2), 'c3'); }
  }
}
/* The sky's moods, one after another: clear, ash, clear, rain, clear, fog. */
const TITLE_SKIES = [['fair', 12], ['ash', 8], ['fair', 10], ['squall', 8], ['fair', 10], ['fog', 10]];          // [weather, seconds]
const TITLE_WEATHER = .3;          // how much of the full storm the title shows: 1 is what you get on the road (guess)
function titleWeather(t){
  let left = t % TITLE_SKIES.reduce((sum, [, secs]) => sum + secs, 0);
  for (const [kind, secs] of TITLE_SKIES){ if (left < secs){ drawWeather(WEATHER[kind], TITLE_WEATHER); return; } left -= secs; }          // weather.js
}

Screens.title = function(){
  usePalette(paletteFor(21 * 60));              // the title sits at night unless day is locked
  const t = performance.now() / 1000;
  titleSky(t); titleRidges(t); titleMiddle(t); titleRoadside(t); titleRoad(t); titleTravellers(t); titleWeather(t); titleFront(t);

  textCentre(GAME_TITLE, 192, 16, 'k', 4); textCentre(GAME_TITLE, 191, 15, 'm2', 4);
  textCentre('THE OLD WORLD BURNED. WHAT GREW BACK IS STRANGE.', 192, 42, 'c4');
  if (Title.saves === null) Title.saves = anySaves();              // save.js: looked up once, not every frame
  if (uiButton(68, 184, 80, 'NEW GAME', { hot: !Title.saves })){ resetCreation(); App.screen = 'creation'; }
  if (uiButton(152, 184, 80, 'LOAD GAME', { disabled: !Title.saves, hot: Title.saves, hint: Title.saves ? null : 'NO SAVED GAMES YET' })) openSaves();
  if (uiButton(236, 184, 80, 'OPTIONS')) App.overlay = 'options';
};
