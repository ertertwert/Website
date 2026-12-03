/* map.js
   The hand-made areas, plus the grid questions the rules ask:
   how far, can I walk there, can I see it, is it in cover. */
const MAP_N = 14;          // tiles along each side of an ordinary place
/* A place can be bigger: give its area size:N (rows and columns). mapN is the size of the place you are in now,
   set by newWorld (combat.js) and by the play screen each frame. */
let mapN = MAP_N;
/* Each area is two text grids. Columns are i (down-right on screen), rows are
   j (down-left).
   Ground:   . dirt   = road   f ruin floor
   Objects:  # wall   w low wall   r rubble   b barrel   o obelisk   s scrub
             c crate   L locker   p pack on the ground (all three hold loot)
             % the strongbox in the house you can buy (home.js)
             m market stall   l witchlamp
             X exit to the world map   H where the hero arrives   h ash hound
   people (towns only) says who each other letter is: an id from PEOPLE in town.js.
   loot says what each container code holds. Functions, so every new game gets fresh items. */
const AREAS = {
ruin:{ id:'ruin', name:'THE HOLLOW RUIN',
  intro:'A DEAD OBELISK HUMS BY THE OLD ROAD. SOMETHING MOVES IN THE RUIN.',
  ground:[
"..............",
".....ffffff...",
".....ffffff...",
".....ffffff...",
".....ffffff...",
".....ffffff...",
"..............",
"..............",
"..............",
"==============",
"..............",
"..............",
"..............",
".............."],
  objects:[
"....#######...",
"....#...L.h...",
"....#..b......",
"....#.....h.r.",
"....w.........",
"....r..w.w....",
".........r....",
"..s....b....o.",
"...........p..",
"X............X",
".....b......s.",
".H............",
"...c....r..h..",
"...s.........."],
  loot:{
    c:{ name:'SUPPLY CRATE',     items:() => [makeHead('potHelm'), makeStack('bandage', 2), makeStack('rags', 2)] },
    L:{ name:'RUSTED LOCKER',    items:() => [makeArmour('plate'), makeWeapon('rifle'), makeStack('rounds', 10), makeStack('scrap', 2)] },
    p:{ name:"TRAVELLER'S PACK", items:() => [makeArmour('coat'), makeStack('cells', 1), makeStack('coin', 20)] }
  }},
barrow:{ id:'barrow', name:'THE GLASS BARROW',
  intro:'FOUR OBELISKS RING A CRACKED FLOOR. THE AIR TASTES OF TIN, AND THE HOUNDS HERE ARE NOT ALONE.',
  ground:[
"..............",
"..............",
"....ffffff....",
"....ffffff....",
"....ffffff....",
"....ffffff....",
"..............",
"==============",
"..............",
"..............",
"..............",
"..............",
"..............",
".............."],
  objects:[
"..s......s....",
"...o......o...",
"....w.L...h...",
"...........h..",
"....r.........",
"...o...c..o...",
"......r.......",
"X............X",
".H............",
"..b...........",
"......s....h..",
".........r....",
"...s..........",
".............."],
  loot:{
    L:{ name:'SEALED LOCKER',  items:() => [makeWeapon('arcPistol'), makeStack('cells', 2), makeStack('bandage', 2)] },
    c:{ name:'OFFERING CRATE', items:() => [makeStack('rounds', 12), makeStack('coin', 35), makeWeapon('throwKnife', 0, 3), makeStack('glass', 3)] }
  }},
caravan:{ id:'caravan', name:'THE BROKEN CARAVAN',
  intro:'TWO WAGONS LIE GUTTED ACROSS THE ROAD. THE PACK THAT DID IT HAS NOT GONE FAR.',
  ground:[
"..............",
"..............",
"..............",
"..............",
"..............",
"..............",
"..............",
"==============",
"..............",
"..............",
"..............",
"..............",
"..............",
".............."],
  objects:[
"..s.......s...",
"..............",
"....r.....h...",
"..........b...",
".....c..r...h.",
"..............",
".....bL.b..h..",
"X............X",
".H....r.......",
".........p....",
"...s......h...",
"..............",
"......s.......",
".............."],
  loot:{
    L:{ name:'CARAVAN STRONGBOX', items:() => [makeStack('ledger', 1), makeStack('coin', 40), makeStack('cells', 1)] },
    c:{ name:'SPILLED CARGO',     items:() => [makeStack('scrap', 3), makeStack('rags', 3), makeStack('rounds', 8)] },
    p:{ name:"DRIVER'S PACK",     items:() => [makeStack('bandage', 2), makeStack('ashbloom', 2)] }
  }},
lastlight:{ id:'lastlight', name:'LASTLIGHT', town:true,
  intro:'LASTLIGHT. WITCHLAMPS BURN OVER OLD WALLS, AND FOR ONCE NOTHING IS GROWLING.',
  ground:[
"..............",
".ffff....ffff.",
".ffff....ffff.",
".ffff....ffff.",
"......ff......",
"....ffffff....",
"....ffffff....",
"==============",
"....ffffff....",
"......ff......",
".ffff....ffff.",
".ffff....ffff.",
".ffff....ffff.",
".............."],
  objects:[
"#####...######",
"#..m....#.....",
"#.T.c...#..B.l",
"#..b.....b..V.",
"......l.......",
"....w....w....",
"..G.......P.M.",
"XH............",
"..............",
"......l.......",
"wwwww...wwwww.",
"w..I.K..w.....",
"w.bb....w..%.s",
".............."],
  loot:{ '%':{ name:'YOUR STRONGBOX', items:() => [] } },          // the house you can buy from Warden Osk (home.js)
  people:{ G:'osk', T:'tilda', B:'ashlock', I:'jory', P:'pip', K:'kestrel', M:'marrow', V:'croy' }}
};
const GROUND_TYPES = { '.':'dirt', '=':'road', 'f':'floor', 'c':'cave', 'v':'metal', 'n':'salt', 'g':'grass' };
/* solid: cannot be walked through. sight: blocks line of sight.
   cover: waist-high, gives -20 to shots at someone standing behind it. */
const OBJECT_TYPES = {
  '#':{ solid:true, sight:true,  draw:(x,y)=>drawWall(x,y,26) },
  'w':{ solid:true, cover:true,  draw:(x,y)=>drawWall(x,y,11) },
  'r':{ solid:true, cover:true,  draw:drawRubble },
  'b':{ solid:true, cover:true,  draw:drawBarrel, shadow:true },
  'o':{ solid:true, sight:true,  draw:drawObelisk, glow:true },
  's':{ draw:drawScrub },
  'c':{ solid:true, cover:true,  draw:drawCrate, shadow:true },
  'L':{ solid:true, cover:true,  draw:drawLocker, shadow:true },
  '%':{ solid:true, cover:true,  draw:drawStrongbox, shadow:true },      // the strongbox in your own house (home.js)
  'p':{ draw:drawBundle },
  'm':{ solid:true, cover:true,  draw:drawStall, shadow:true },
  't':{ solid:true, sight:true,  draw:drawTent },
  'f':{ solid:true, draw:drawFire, glow:true, fire:true },      // fire: crackles when you stand near (sound.js)
  'S':{ solid:true, sight:true,  draw:drawPillar },
  'd':{ solid:true, cover:true,  draw:drawConsole, shadow:true },
  'q':{ solid:true, cover:true,  draw:drawCoffin },
  'l':{ solid:true, draw:drawLamp, glow:true },
  '!':{ solid:true, sight:true, draw:drawFirstLamp, glow:true },      // the First Lamp (far.js, story.js)
  'X':{ exit:true, draw:drawExit },
  '>':{ stairs:true, draw:drawStairsDown },      // stairs: see area.stairs in depths.js
  '<':{ stairs:true, draw:drawStairsUp }
};

/* Tile (i, j) to pixels, relative to the map's top corner. */
const tilePos = (i, j) => [(i - j) * 16, (i + j) * 8];
const inMap = (i, j) => i >= 0 && j >= 0 && i < mapN && j < mapN;
/* Distance is the larger of the two gaps, so diagonals count as 1. */
const tileDist = (a, b) => Math.max(Math.abs(a.i - b.i), Math.abs(a.j - b.j));

function objectAt(world, i, j){ return inMap(i, j) ? world.objects[j][i] : null; }
function isSolid(world, i, j){ const o = objectAt(world, i, j); return !inMap(i, j) || !!(o && o.solid); }
function actorAt(world, i, j){
  return world.actors.find(a => a.alive && a.i === i && a.j === j) || null;
}

/* Tiles strictly between a and b, in a straight line. */
function tilesBetween(a, b){
  const out = []; let i = a.i, j = a.j;
  const di = Math.abs(b.i - i), dj = Math.abs(b.j - j), si = i < b.i ? 1 : -1, sj = j < b.j ? 1 : -1;
  let err = di - dj;
  while (true){
    const e2 = err * 2;
    if (e2 > -dj){ err -= dj; i += si; }
    if (e2 < di){ err += di; j += sj; }
    if (i === b.i && j === b.j) break;
    out.push({ i, j });
  }
  return out;
}
function hasLineOfSight(world, a, b){
  return !tilesBetween(a, b).some(t => { const o = objectAt(world, t.i, t.j); return o && o.sight; });
}
/* Cover: a waist-high obstacle next to the target, on the line of fire. */
function hasCover(world, from, to){
  const line = tilesBetween(from, to);
  if (!line.length) return false;
  const last = line[line.length - 1], o = objectAt(world, last.i, last.j);
  return !!(o && o.cover);
}

/* Shortest walk from an actor to the first tile where isGoal(i, j) is true.
   Every step costs 1, diagonals included. You cannot cut a corner past a solid
   tile or walk through another fighter. Returns a list of tiles, or null. */
const STEPS = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
function findPath(world, from, isGoal){
  const key = (i, j) => j * mapN + i;
  const cameFrom = new Map([[key(from.i, from.j), null]]);
  const queue = [{ i: from.i, j: from.j }];
  while (queue.length){
    const cur = queue.shift();
    if (isGoal(cur.i, cur.j) && !(cur.i === from.i && cur.j === from.j)){
      const path = [];
      for (let t = cur; t && !(t.i === from.i && t.j === from.j); t = cameFrom.get(key(t.i, t.j))) path.unshift(t);
      return path;
    }
    for (const [di, dj] of STEPS){
      const i = cur.i + di, j = cur.j + dj;
      const inWay = actorAt(world, i, j);
      /* outside a fight you can walk through a companion: you swap places */
      const blocked = inWay && !(inWay.kind === 'ally' && from.kind === 'hero' && world.mode === 'explore');
      if (isSolid(world, i, j) || cameFrom.has(key(i, j)) || blocked) continue;
      if (di && dj && (isSolid(world, cur.i + di, cur.j) || isSolid(world, cur.i, cur.j + dj))) continue;
      cameFrom.set(key(i, j), cur);
      queue.push({ i, j });
    }
  }
  return null;
}
