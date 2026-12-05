/* far.js
   Beyond the Reach: the long roads east and south. Same format as map.js,
   places.js and depths.js. These places are far apart on purpose. The walk is
   part of the price, and what waits at the end is worth it.

   Extra ground:   g grass (only in the Still Green)
   Extra objects:  ! the First Lamp
   Enemies:        j cinder stalker   i choir wight   x tide sentry   4 ashmaw (a mini-boss wherever it stands)
                   5 the brood mother   6 the tide warden   7 the cantor
   Three of these places are deep: the Ashmaw Warren (two floors), the Drowned
   Observatory and the Glass Choir (three each). Each hides one LAMP SHARD for
   the main quest (story.js) on its lowest floor. */
Object.assign(AREAS, {

/* ---------- Wayrest, the last town ---------- */
wayrest:{ id:'wayrest', name:'WAYREST', town:true,
  intro:'WAYREST. A WALLED YARD, A WELL AND A ROW OF PILGRIM CELLS. THE ROAD ENDS AT ITS GATE. NOTHING EAST OF HERE HAS A NAME ANYONE AGREES ON.',
  ground:[
"..............",
".ffffffffffff.",
".ffffffffffff.",
".ffffffffffff.",
"..............",
"..............",
"..............",
"==============",
"..............",
"..............",
".ffff....ffff.",
".ffff....ffff.",
".ffff....ffff.",
".............."],
  objects:[
"######..######",
"#..m...l.....#",
"#.D.......M..#",
"#..b.......b.#",
"......l.......",
"....w....w....",
"..C...........",
"XH............",
"..............",
"......l.......",
"wwwww...wwwww.",
"w..b....w.b...",
"w.bb....w....s",
".............."],
  people:{ D:'dask', M:'mott', C:'corra' }},

/* ---------- the Skyfall Crater: one floor, one very large animal ---------- */
crater:{ id:'crater', name:'THE SKYFALL CRATER',
  intro:'SOMETHING FELL HERE AND THE GROUND NEVER HEALED. AN ASHMAW HAS MADE ITS BED IN THE MIDDLE OF IT.',
  ground:rows14('..............'),
  objects:[
"..s.......r...",
"....r.........",
"..o......o....",
"..............",
"...r...4..L...",
"..........j...",
".....c........",
"XH...........X",
"..............",
"...j....r.....",
"......o.......",
"..p.......s...",
"....r.........",
".............."],
  loot:{
    L:{ name:'STAR-IRON CASKET', lock:65, trap:60, items:() => [makeWeapon('starCleaver'), makeStack('cells', 4), makeStack('coin', 200)] },
    c:{ name:'SCORCHED CRATE',   items:() => [makeStack('rounds', 20), makeStack('salve', 2), makeStack('glass', 2)] },
    p:{ name:'DEAD PROSPECTOR',  items:() => [makeStack('tonic', 2), makeStack('coin', 90), makeStack('lockpicks', 1)] }
  }},

/* ---------- the Ashmaw Warren: two floors ---------- */
warren1:{ id:'warren1', name:'THE ASHMAW WARREN', floor:'THE BURROWS', stairs:{ '>':'warren2' },
  intro:'THE TUNNELS ARE TOO WIDE AND TOO SMOOTH. THINGS HAVE BEEN DRAGGED DOWN THEM FOR A VERY LONG TIME.',
  ground:rows14('cccccccccccccc'),
  objects:[
"##############",
"#...S....j....",
"#.......S.....",
"#..r......c...",
"#S......j.....",
"#.....S.......",
"#.............",
"XH......r.....",
"#.............",
"#..S.....4....",
"#.........S...",
"#.p.....r.....",
"#..........>..",
"#............."],
  loot:{
    c:{ name:'GNAWED CRATE', items:() => [makeStack('rounds', 15), makeStack('salve', 2), makeStack('coin', 60)] },
    p:{ name:'DEAD PILGRIM', items:() => [makeStack('tonic', 2), makeStack('coin', 80), makeStack('tea', 2)] }
  }},
warren2:{ id:'warren2', name:'THE ASHMAW WARREN', floor:'THE NEST', stairs:{ '<':'warren1' },
  intro:'THE NEST. BONES, WAGON IRON, AND IN THE MIDDLE OF IT A SHAPE THAT IS MUCH TOO BIG, UNCURLING.',
  ground:rows14('cccccccccccccc'),
  objects:[
"##############",
"#<............",
"#.....S.......",
"#..r.....j....",
"#.............",
"#S............",
"#....4..L5....",
"#.............",
"#..S......j...",
"#.......r.....",
"#.c.......S...",
"#.............",
"#.............",
"#............."],
  loot:{
    L:{ name:'THE HEART OF THE NEST', items:() => [makeStack('lampShard', 1), makeArmour('broodHide'), makeStack('talon', 3), makeStack('coin', 180)] },
    c:{ name:"PILGRIMS' STRONGBOX",   items:() => [makeStack('cells', 3), makeStack('tonic', 2), makeStack('coin', 120)] }
  }},

/* ---------- the Drowned Observatory: three floors ---------- */
obs1:{ id:'obs1', name:'THE DROWNED OBSERVATORY', floor:'THE FLOODED HALL', stairs:{ '>':'obs2' },
  intro:'THE SEA LEFT, AND LEFT THIS BEHIND: A DOME OF GREEN BRASS HALF SUNK IN SALT. INSIDE, SOMETHING STILL KEEPS THE HOURS.',
  ground:rows14('vvvvvvvvvvvvvv'),
  objects:[
"##############",
"#....#...d....",
"#.x..#........",
"#....w....x...",
"#....#........",
"#.c..####..###",
"#.............",
"XH......b.....",
"#.............",
"####.###......",
"#......#..u...",
"#.L....w......",
"#......#....>.",
"#......#......"],
  loot:{
    d:{ name:'OLD-WORLD CONSOLE', machine:65, items:() => [] },
    L:{ name:"PORTER'S LOCKER", lock:55, items:() => [makeStack('cells', 3), makeStack('scrap', 4), makeStack('coin', 70)] },
    c:{ name:'SALT-CRUSTED CRATE', items:() => [makeStack('rounds', 16), makeStack('bandage', 3), makeStack('salve', 1)] }
  }},
obs2:{ id:'obs2', name:'THE DROWNED OBSERVATORY', floor:'THE STACKS', stairs:{ '<':'obs1', '>':'obs3' },
  intro:'THE STACKS. SHELVES OF GLASS PLATES, EVERY ONE A PICTURE OF THE SAME LIGHT, TAKEN ON A DIFFERENT NIGHT.',
  ground:rows14('vvvvvvvvvvvvvv'),
  objects:[
"##############",
"#<...#....c...",
"#....#........",
"#....w..x.....",
"#.d..#........",
"#....#...###.#",
"#..u..........",
"###.####......",
"#......#...d..",
"#.x....#......",
"#......w...x..",
"#.L....#......",
"#......#....>.",
"#............."],
  loot:{
    d:{ name:'OLD-WORLD CONSOLE', machine:70, items:() => [] },
    L:{ name:"ASTRONOMER'S CABINET", lock:65, trap:60, items:() => [makeHead('starGlass'), makeStack('cells', 2), makeStack('coin', 110)] },
    c:{ name:'PLATE CRATE',          items:() => [makeStack('glass', 3), makeStack('tonic', 1), makeStack('cells', 1)] }
  }},
obs3:{ id:'obs3', name:'THE DROWNED OBSERVATORY', floor:'THE DOME', stairs:{ '<':'obs2' },
  intro:'THE DOME. THE GREAT LENS STILL POINTS SOUTH-EAST, AT NOTHING. ITS WARDEN TURNS TO POINT AT YOU.',
  ground:rows14('vvvvvvvvvvvvvv'),
  objects:[
"##############",
"#<............",
"#.............",
"#...S....S....",
"#.............",
"#.x....d...x..",
"#......L6.....",
"#......d......",
"#.............",
"#...S....S....",
"#.............",
"#.c.......c...",
"#.............",
"#............."],
  loot:{
    d:{ name:'LENS CONSOLE',   machine:80, items:() => [] },
    L:{ name:'THE LENS VAULT', items:() => [makeStack('lampShard', 1), makeWeapon('tideLance'), makeStack('cells', 4)] },
    c:{ name:'BRASS COFFER',   items:() => [makeStack('coin', 90), makeStack('cells', 1), makeStack('scrap', 3)] }
  }},

/* ---------- the Glass Choir: three floors ---------- */
choir1:{ id:'choir1', name:'THE GLASS CHOIR', floor:'THE NAVE', stairs:{ '>':'choir2' },
  intro:'A PILGRIM CHURCH GROWN OVER WITH GLASS. FAR BELOW, MANY VOICES HOLD ONE NOTE, AND HAVE HELD IT FOR A HUNDRED YEARS.',
  ground:rows14('ffffffffffffff'),
  objects:[
"##############",
"#..q....q.....",
"#.............",
"#....i........",
"#..o.....o....",
"#.........i...",
"#####..######.",
"#.............",
"XH....l.......",
"#.............",
"#..z....####..",
"#.......#..>..",
"#..c....#.....",
"#............."],
  loot:{
    q:{ name:'GLASS-SEALED TOMB', items:() => [makeStack('coin', roll(25, 50)), makeStack('glass', 1)] },
    c:{ name:"PILGRIM'S PACK",    items:() => [makeStack('bandage', 3), makeStack('salve', 2), makeStack('tea', 2)] }
  }},
choir2:{ id:'choir2', name:'THE GLASS CHOIR', floor:'THE UNDERCROFT', stairs:{ '<':'choir1', '>':'choir3' },
  intro:'THE UNDERCROFT. THE NOTE IS IN THE WALLS HERE. YOUR TEETH ACHE WITH IT.',
  ground:rows14('cccccccccccccc'),
  objects:[
"##############",
"#<....S....q..",
"#.......i.....",
"#..S......S...",
"#.........z...",
"######..#####.",
"#.............",
"#.q...i...q...",
"#.............",
"###.#########.",
"#.....S....L..",
"#..i..........",
"#.........>...",
"#............."],
  loot:{
    q:{ name:'GLASS-SEALED TOMB', items:() => [makeStack('coin', roll(25, 55))] },
    L:{ name:'ALMS CHEST',        lock:65, trap:60, items:() => [makeStack('tonic', 3), makeStack('coin', 150), makeStack('cells', 2)] }
  }},
choir3:{ id:'choir3', name:'THE GLASS CHOIR', floor:'THE DEEP CHOIR', stairs:{ '<':'choir2' },
  intro:'THE DEEP CHOIR. THEY STAND IN ROWS, STILL SINGING. THE ONE WHO LEADS THEM LOWERS HIS HANDS AND THE NOTE STOPS.',
  ground:rows14('ffffffffffffff'),
  objects:[
"##############",
"#<............",
"#.............",
"#..o......o...",
"#.............",
"#.i.......i...",
"#.....L7......",
"#.............",
"#..o......o...",
"#.............",
"#...z....z....",
"#.....qq......",
"#.............",
"#............."],
  loot:{
    L:{ name:'THE HIGH ALTAR',    items:() => [makeStack('lampShard', 1), makeHead('cantorMask'), makeStack('tonic', 2), makeStack('coin', 220)] },
    q:{ name:'GLASS-SEALED TOMB', items:() => [makeStack('glass', 2), makeStack('coin', 60)] }
  }},

/* ---------- the Still Green: where the road ends ---------- */
green:{ id:'green', name:'THE STILL GREEN', town:true, calm:true,          // calm: no ash falls here (play.js)
  intro:'GRASS. REAL GRASS, WET AT THE ROOTS. AND IN THE MIDDLE OF IT THE LAMP FROM YOUR DREAM, TALLER THAN A TREE, ITS LIGHT GUTTERING LIKE A TIRED BREATH.',
  ground:[
"gggggggggggggg",
"gggggggggggggg",
"gggggggggggggg",
"gggggggggggggg",
"gggggfffffgggg",
"gggggfffffgggg",
"gggggfffffgggg",
"=====fffffgggg",
"gggggfffffgggg",
"gggggggggggggg",
"gggggggggggggg",
"gggggggggggggg",
"gggggggggggggg",
"gggggggggggggg"],
  objects:[
"..s...s....s..",
"......l.......",
"..s........s..",
"....l.....l...",
"..............",
".......!......",
"..............",
"XH.....W......",
"..............",
"....l.....l...",
"..s.......s...",
"......l.......",
"..s.....s.....",
".............."],
  people:{ W:'lampwright' }}
});
