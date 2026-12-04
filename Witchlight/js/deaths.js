/* deaths.js
   What is left when something dies. Nothing simply vanishes any more: a person or an upright creature
   topples over backwards, a four-legged beast folds up where it stands, and both lie in a pool of blood
   that spreads under them. Machines leave a wreck in a pool of oil that spits a few sparks. Things that
   were never quite solid (ENEMY_DEATH: 'fade') come apart into the air and leave a little ash.

   The body is the creature's own picture, turned on its side and squashed to lie on the ground, so a new
   enemy needs nothing added here. Bodies last until you leave the place. Only for show.

   An actor that dies gets deadFor = 0 (combat.js: hurt), and play.js counts it up in milliseconds. A body
   with no deadFor (from an old save) is drawn already lying still. */
const DEATH_MS = 420;                 // how long the fall takes
const POOL_MS = 1400;                 // how long the pool takes to spread
const ENEMY_DEATH = { wight:'fade', cantor:'fade', unlit:'fade', falseKeeper:'fade' };          // by picture name (ENEMY_ART)

/* Blood is red by day. The night colours have no true red, so there it is the dusk's dull crimson. */
const bloodColours = () => P.name === 'A' ? ['h1', 'h2'] : ['r2', 'r3'];

function drawCorpse(a, x, y){
  const age = a.deadFor ?? 1e9, k = Math.min(1, age / DEATH_MS), def = a.def || {};
  const how = a.kind !== 'enemy' ? 'flesh' : ENEMY_DEATH[def.art] || (def.machine ? 'wreck' : 'flesh');
  const s = a.kind === 'enemy' ? enemySprite(def, 0, a.back) : heroSprite(a.kind === 'hero' ? lookOf(a) : a.kind === 'ally' ? a.def.look : a.person.look, 0, a.back);
  const wide = s.cv.width, high = s.cv.height, seed = a.i * 31 + a.j * 7;

  if (how === 'fade'){
    if (k < 1){ c.save(); c.globalAlpha = 1 - k; stamp(s, x, y - Math.round(k * 8), a.facing > 0); c.restore(); }
    for (const [dx, dy, key] of [[-2,0,'c2'],[-1,0,'c1'],[0,0,'c2'],[1,0,'c1'],[2,0,'c2'],[-1,-1,'c2'],[0,-1,'c3'],[1,-1,'c2']]) if (k > .5) px(x + dx, y + dy, key);
    return;
  }
  /* the pool: a ragged oval that grows */
  const [dark, bright] = how === 'wreck' ? ['k', 'u1'] : bloodColours();
  const grow = Math.min(1, age / POOL_MS), rx = Math.round((4 + wide / 4) * grow), ry = Math.max(1, rx >> 1);
  for (let dy = -ry; dy <= ry; dy++) for (let dx = -rx; dx <= rx; dx++){
    const edge = hash(dx + 60, dy + 60, seed);
    if (rx && (dx / rx) ** 2 + (dy / ry) ** 2 <= 1 - edge * .4) px(x + dx, y + dy, edge > .85 ? bright : dark);
  }
  /* the body: upright things fall over backwards, long low things fold up */
  const falls = wide < high * 1.2, pic = k < 1 ? s.cv : deadPicture(s, how);
  c.save(); c.imageSmoothingEnabled = false;
  c.translate(x, y); if (a.facing > 0) c.scale(-1, 1);
  if (falls){ c.translate(Math.round(-k * high * .4), 0); c.scale(1, 1 - .45 * k); c.rotate(k * k * Math.PI / 2); }
  else c.scale(1, 1 - .4 * k);
  c.drawImage(pic, -s.ax, -s.ay);
  c.restore();
  /* drops thrown out by the blow, or sparks from a wreck */
  if (how === 'flesh' && age < 500) for (let n = 0; n < 8; n++){
    const p = age / 500, out = (hash(n, 1, seed) - .5) * 30 * p, up = hash(n, 2, seed) * 14;
    px(x + Math.round(out), y - 6 - Math.round(up * 4 * p * (1 - p)) + Math.round(6 * p), n % 3 ? dark : bright);
  }
  if (how === 'wreck' && age < 6000 && hash(age / 90 | 0, 3, seed) > .8) px(x + Math.round((hash(age / 90 | 0, 4, seed) - .5) * wide * .6), y - 2 - Math.round(hash(age / 90 | 0, 5, seed) * 5), 'b3');
}
/* A creature's picture as a body: darker, and spotted with blood (or oil). Made once and kept on the picture. */
function deadPicture(s, how){
  if (s.dead) return s.dead;
  const cv = document.createElement('canvas'); cv.width = s.cv.width; cv.height = s.cv.height;
  const ctx = cv.getContext('2d'); ctx.drawImage(s.cv, 0, 0);
  ctx.globalCompositeOperation = 'source-atop';                    // paint only where the creature already is
  ctx.globalAlpha = .35; ctx.fillStyle = P.k; ctx.fillRect(0, 0, cv.width, cv.height); ctx.globalAlpha = 1;
  ctx.fillStyle = P[how === 'wreck' ? 'k' : bloodColours()[0]];
  for (let n = 0; n < cv.width * cv.height / 45; n++) ctx.fillRect(Math.floor(hash(n, 1, cv.width) * cv.width), Math.floor(hash(n, 2, cv.height) * cv.height), 2, 1);
  return s.dead = cv;
}
