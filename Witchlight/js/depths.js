/* depths.js
   The far ends of the Reach: the town of Saltmouth, four more wild places and
   two deep places with several floors. Same format as map.js and places.js.

   Extra ground:   n salt crust
   Extra objects:  > stairs down   < stairs up
                   d console: with enough Machine Lore it shuts down the machines on its floor (useConsole in play.js)
   Enemies:        u rust hound   k glass stalker   n bone warden   a reaver brute
                   1 reaver chief   2 the Hollow King   3 the forge hulk

   A deep place is simply several areas joined by stairs. Each floor is its own
   area with its own id. "stairs" says which area each stair leads to, and you
   arrive on the matching stair there: go down a '>' and you stand on that
   floor's '<'. "floor" is the floor's own name, shown at the top of the screen.
   Only the top floor has an 'H' and an 'X', so the way out is back up.
   Tall walls hide whatever stands just behind them, so rooms are walled on the
   far sides only (top and left of the grid) and left open towards the viewer. */
Object.assign(AREAS, {

/* ---------- Saltmouth ---------- */
saltmouth:{ id:'saltmouth', name:'SALTMOUTH', town:true,
  intro:'SALTMOUTH. A TOWN OF STILTS AND DRYING RACKS ON THE EDGE OF A SEA THAT LEFT LONG AGO.',
  ground:[
"nnnnnnnnnnnnnn",
"nffffffffffffn",
"nffffffffffffn",
"nffffffffffffn",
"nnnnnnnnnnnnnn",
"nnnnnnnnnnnnnn",
"nnnnnnnnnnnnnn",
"==============",
"nnnnnnnnnnnnnn",
"nnnnnnnnnnnnnn",
"nffffnnnnffffn",
"nffffnnnnffffn",
"nffffnnnnffffn",
"nnnnnnnnnnnnnn"],
  objects:[
"######..######",
"#..m...l.....#",
"#.Q.......O..#",
"#..b.......b.#",
"......l.......",
"....w....w....",
"..C.........E.",
"XH............",
"..............",
"......l.......",
"wwwww...wwwww.",
"w..D....w.cJ..",
"w.bb....w....s",
".............."],
  people:{ Q:'brine', C:'vale', D:'hob', O:'sul', E:'ember', J:'iri' }},

/* ---------- wild places ---------- */
hold:{ id:'hold', name:'THE REAVER HOLD',
  intro:'A FORT OF STOLEN TIMBER AND WAGON IRON. THIS IS WHERE THE REAVERS COME FROM, AND THEIR CHIEF IS HOME.',
  ground:[
"..............",
"..............",
"..ffffffff....",
"..ffffffff....",
"..ffffffff....",
"..ffffffff....",
"..ffffffff....",
"..ffffffff....",
"..............",
"..............",
"..............",
"..............",
"==============",
".............."],
  objects:[
"..s.......s...",
".##########.s.",
".#..t...L.w...",
".#........w...",
".#.a..1...w...",
".#....f...w...",
".#..g....gw...",
".#.c......w...",
".wwww..wwww...",
"....v..a......",
"..b........b..",
".H............",
"X............X",
"....s.....r..."],
  loot:{
    L:{ name:"CHIEF'S WAR CHEST", lock:55, trap:50, items:() => [makeArmour('reaverMail'), makeHead('reaverHelm'), makeStack('coin', 150), makeStack('rounds', 20)] },
    c:{ name:'PLUNDER',           items:() => [makeWeapon('scattergun'), makeStack('rounds', 10), makeStack('bandage', 3), makeStack('tar', 2)] }
  }},
glassfield:{ id:'glassfield', name:'THE GLASSFIELD',
  intro:'THE SAND HERE MELTED ONCE AND NEVER FORGOT IT. THINGS MADE OF IT MOVE BETWEEN THE STONES.',
  ground:[
"nnnnnnnnnnnnnn",
"nnnnnnnnnnnnnn",
"nnnnnnnnnnnnnn",
"nnnnnnnnnnnnnn",
"nnnnnnnnnnnnnn",
"nnnnnnnnnnnnnn",
"nnnnnnnnnnnnnn",
"==============",
"nnnnnnnnnnnnnn",
"nnnnnnnnnnnnnn",
"nnnnnnnnnnnnnn",
"nnnnnnnnnnnnnn",
"nnnnnnnnnnnnnn",
"nnnnnnnnnnnnnn"],
  objects:[
"..o.......o...",
"......k.......",
"...r......c...",
".........o....",
"..o...........",
"......p....k..",
"..........r...",
"XH...........X",
"..............",
"...o.....y....",
".......o......",
"..c........o..",
".....k........",
"..s.......s..."],
  loot:{
    c:{ name:'FUSED CRATE',          items:() => [makeStack('glass', roll(2, 3)), makeStack('cells', 1)] },
    p:{ name:'GLASS-BURNED PILGRIM', items:() => [makeStack('glass', 2), makeStack('tonic', 1), makeStack('coin', 25)] }
  }},
tarworks:{ id:'tarworks', name:'THE TAR WORKS',
  intro:'RUSTED PUMPS STAND OVER THE BLACK MERE. SOMETHING IRON IS STILL GUARDING THEM.',
  ground:[
"..............",
"..............",
"..fffffffff...",
"..fffffffff...",
"..fffffffff...",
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
"..s......b....",
"..###..####...",
"..#Lw..#..w.b.",
"..#.w..#.cw...",
"..#.....u.w...",
"..wwww.wwww...",
"......u.......",
"XH...........X",
"...b.....b....",
"..bb..u...r...",
".........bb...",
"..c.......b...",
"....r.........",
".............."],
  loot:{
    L:{ name:"FOREMAN'S LOCKER", lock:35, items:() => [makeStack('tar', 4), makeStack('toolRoll', 1), makeStack('coin', 40)] },
    c:{ name:'TAR DRUMS',        items:() => [makeStack('tar', 3), makeStack('scrap', 2)] }
  }},

/* ---------- the Sunken Foundry: three floors ---------- */
foundry1:{ id:'foundry1', name:'THE SUNKEN FOUNDRY', floor:'THE CASTING FLOOR', stairs:{ '>':'foundry2' },
  intro:'THE HILL HAS SWALLOWED AN OLD-WORLD FOUNDRY WHOLE. FAR BELOW, SOMETHING IS STILL HAMMERING.',
  ground:rows14('vvvvvvvvvvvvvv'),
  objects:[
"##############",
"#..d...#....L.",
"#......#......",
"#..u...w...e..",
"#......#......",
"###..###..b...",
"#.............",
"XH.....r......",
"#.............",
"#..b..####..##",
"#.....#.......",
"#.c...#..u....",
"#.....#.....>.",
"#.....#......."],
  loot:{
    d:{ name:'OLD-WORLD CONSOLE', machine:45, items:() => [] },
    L:{ name:'SHIFT LOCKER', lock:45, items:() => [makeStack('cells', 2), makeStack('scrap', 3), makeStack('tar', 2)] },
    c:{ name:'PARTS CRATE',  items:() => [makeStack('rounds', 10), makeStack('bandage', 2), makeStack('scrap', 2)] }
  }},
foundry2:{ id:'foundry2', name:'THE SUNKEN FOUNDRY', floor:'THE GALLERIES', stairs:{ '<':'foundry1', '>':'foundry3' },
  intro:'THE GALLERIES. THE HAMMERING IS LOUDER HERE, AND THE WALLS ARE WARM.',
  ground:rows14('vvvvvvvvvvvvvv'),
  objects:[
"##############",
"#<.....#...c..",
"#......#......",
"#......w..e...",
"#..d...#......",
"#......#####..",
"#....u........",
"####.####.....",
"#.......#..d..",
"#..e....#.....",
"#.......w...u.",
"#.L.....#.....",
"#.......#...>.",
"#............."],
  loot:{
    d:{ name:'OLD-WORLD CONSOLE', machine:55, items:() => [] },
    L:{ name:"OVERSEER'S LOCKER", lock:55, trap:50, items:() => [makeWeapon('scattergun'), makeStack('rounds', 12), makeStack('scrap', 3)] },
    c:{ name:'COOLANT CRATE',     items:() => [makeStack('cells', 1), makeStack('salve', 1), makeStack('tar', 1)] }
  }},
foundry3:{ id:'foundry3', name:'THE SUNKEN FOUNDRY', floor:'THE HEART', stairs:{ '<':'foundry2' },
  intro:'THE HEART OF THE FOUNDRY. A SHAPE OF HOT IRON TURNS FROM ITS ANVIL TO LOOK AT YOU.',
  ground:rows14('vvvvvvvvvvvvvv'),
  objects:[
"##############",
"#<............",
"#.............",
"#..S......S...",
"#.............",
"#.....dd......",
"#.e...L3...e..",
"#.....dd......",
"#.............",
"#..S......S...",
"#.............",
"#.c........c..",
"#.............",
"#............."],
  loot:{
    d:{ name:'FURNACE CONSOLE', machine:70, items:() => [] },            // a boss only loses half its health to a console
    L:{ name:'THE FURNACE HOUSING', items:() => [makeStack('heart', 1), makeWeapon('arcLance'), makeStack('cells', 3)] },
    c:{ name:'INGOT CRATE',         items:() => [makeStack('scrap', 4), makeStack('coin', 60), makeStack('cells', 1)] }
  }},

/* ---------- the Hollow King's Barrow: three floors ---------- */
kingbarrow1:{ id:'kingbarrow1', name:"THE HOLLOW KING'S BARROW", floor:'THE GATE HALL', stairs:{ '>':'kingbarrow2' },
  intro:'A KING WAS BURIED HERE BEFORE THE SKY BURNED. THE FIRE FOUND HIM ANYWAY, AND HE DID NOT LIE STILL.',
  ground:rows14('ffffffffffffff'),
  objects:[
"##############",
"#..q.....q....",
"#.............",
"#....n........",
"#..q.....q....",
"#........n....",
"####..#######.",
"#.............",
"XH...o........",
"#.............",
"#..z.....####.",
"#........#.>..",
"#..c.....#....",
"#............."],
  loot:{
    q:{ name:'STONE COFFIN',  items:() => d100() <= 35 ? [makeStack('coin', roll(15, 35)), makeStack('salve', 1)] : [makeStack('coin', roll(15, 35))] },
    c:{ name:"ROBBER'S PACK", items:() => [makeStack('bandage', 2), makeStack('salve', 1), makeStack('rounds', 8), makeStack('lockpicks', 1)] }
  }},
kingbarrow2:{ id:'kingbarrow2', name:"THE HOLLOW KING'S BARROW", floor:'THE LONG DARK', stairs:{ '<':'kingbarrow1', '>':'kingbarrow3' },
  intro:'THE LONG DARK. THE ROCK IS WET AND THE DEAD STAND IN IT LIKE SENTRIES.',
  ground:rows14('cccccccccccccc'),
  objects:[
"##############",
"#<...S.....q..",
"#......n......",
"#..S.......S..",
"#........z....",
"######..#####.",
"#.............",
"#.q..n....q...",
"#.............",
"###.#########.",
"#.....S....L..",
"#..z..........",
"#.........>...",
"#............."],
  loot:{
    q:{ name:'STONE COFFIN', items:() => [makeStack('coin', roll(15, 40))] },
    L:{ name:'RELIQUARY',    lock:50, items:() => [makeHead('wardedHood'), makeStack('tonic', 2), makeStack('coin', 70)] }
  }},
kingbarrow3:{ id:'kingbarrow3', name:"THE HOLLOW KING'S BARROW", floor:'THE THRONE', stairs:{ '<':'kingbarrow2' },
  intro:'THE THRONE. HE IS STILL SITTING ON IT. THE CROWN TURNS TOWARDS YOU FIRST.',
  ground:rows14('ffffffffffffff'),
  objects:[
"##############",
"#<............",
"#.............",
"#..o......o...",
"#.............",
"#.............",
"#.n...q2...n..",
"#.............",
"#..o......o...",
"#.............",
"#...z....z....",
"#.....LL......",
"#.............",
"#............."],
  loot:{
    q:{ name:"THE KING'S COFFIN", items:() => [makeWeapon('kingsBlade'), makeHead('crown'), makeStack('coin', 120)] },
    L:{ name:'GRAVE GOODS',       lock:60, trap:55, items:() => [makeStack('glass', 2), makeStack('cells', 1), makeStack('tonic', 1), makeStack('coin', 50)] }
  }}
});
