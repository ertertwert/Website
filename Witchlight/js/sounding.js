/* sounding.js
   THE SOUNDING: an optional ten floor dungeon on the Grey Shore, far off any road in the north-west woods.
   The old city sank a shaft here to measure the sea, and kept digging after the sea stopped answering.

   Its floors are much bigger than other places (24 x 24 against 14 x 14) and each is a maze. Nobody drew
   them: buildFloor below makes each one from a fixed seed, so the mazes are the same in every game and in
   every save. To get different mazes, change SOUNDING_SEED. To change what lives or lies on a floor, see
   FLOORS. Dead ends are where the loot is, so it pays to walk every corridor.
   Every number in this file is a (guess). */

const SOUNDING_N = 24, SOUNDING_SEED = 4177;

/* ---------- the thing at the bottom, and what it guards ---------- */
Object.assign(ENEMIES, {
  sounder:{art:'sounder', name:'DEEP SOUNDER', hp:520, ap:8, evasion:8, armour:{physical:11, burn:8}, ward:60,
    AGI:5, PER:9, LCK:5, notice:10, machine:true, boss:true, big:true, dies:'RINGS ONCE, LIKE A BELL STRUCK UNDER WATER, AND SETTLES ONTO ITS LEGS FOR GOOD.',
    attack:{name:'PRESSURE LANCE', skill:98, ap:4, dmg:[22,34], type:'physical', acc:20, crit:8, range:7}, xp:2500}
});
SHORE_CODES['4'] = 'sounder';
/* a diving bell of riveted brass with one great glowing porthole, walking on crab legs */
ENEMY_ART.sounder = { map:{k:'k',Y:'b3',y:'b2',d:'b1',M:'m3',W:'w',C:'c3',c:'c2'}, legs:[[0,6,16,22],[22,6,16,22]], rows:[
"............kkkk............",
"...........kYYYYk...........",
"..........kkYyyYkk..........",
"........kkYYYYYYYYkk........",
".......kYYYYYYYYYYyyk.......",
"......kYYYYkkkkkkYYyyk......",
".....kYYYYkMMMMMMkYyyyk.....",
".....kYYYkMMWWMMMMkyyyk.....",
".....kYYYkMMWMMMMMkyyyk.....",
".....kYYYkMMMMMMMMkyydk.....",
".....kYYYYkMMMMMMkyyydk.....",
".....kYYYYYkkkkkkyyyddk.....",
".....kYyYYYYYYYYyyyyddk.....",
".....kYkYkYkYkYkykykdkk.....",
".....kYYYYYYYYyyyyydddk.....",
"....kkyyyyyyyyyyyyddddkk....",
"...kCCkkkkkkkkkkkkkkkkCCk...",
"..kCckk..kddk..kddk.kkcCk...",
".kCck....kddk..kddk...kcCk..",
"kCck......kk....kk.....kcCk.",
"kck.....................kck.",
"kck.....................kck.",
"kk.......................kk."]};
/* a hatch and its wheel where the porthole was */
ENEMY_BACK_ROWS.sounder = {
    6:".....kYYYYkddddddkYyyyk.....",
    7:".....kYYYkddYddYddkyyyk.....",
    8:".....kYYYkdddYYdddkyyyk.....",
    9:".....kYYYkddYddYddkyydk.....",
    10:".....kYYYYkddddddkyyydk....." };
Object.assign(WEAPONS, {
  fathom:{weight:5, icon:'rifle', name:'FATHOM', skill:'guns', ap:4, dmg:[28,42], type:'physical', acc:30, range:12, mag:4, ammo:'rounds', crit:12, look:'rifle'}
});
Object.assign(ARMOURS, {
  diverShell:{icon:'plate', name:"THE DIVER'S SHELL", physical:13, burn:9, evasion:-3, ward:25, weight:12, look:'plate'}
});
Object.assign(VALUES, { fathom:1600, diverShell:1500 });
WEAPONS.fathom.value = VALUES.fathom; ARMOURS.diverShell.value = VALUES.diverShell;

/* ---------- the ten floors ----------
   foes: the letters to scatter (the shore's own, see SHORE_CODES in shore.js). ground: f floor, c cave, v metal. */
const FLOORS = [
  { floor:'THE WELLHEAD',        ground:'f', foes:'hhy',      intro:'A STAIR GOES DOWN ROUND THE INSIDE OF A SHAFT WIDER THAN A TOWN SQUARE. THE WALLS ARE MARKED IN FATHOMS. THE MARKS GO DOWN FURTHER THAN YOUR LIGHT.' },
  { floor:'THE GAUGE ROOMS',     ground:'f', foes:'hyyz',     intro:'ROW ON ROW OF DESKS AND DEAD DIALS. EVERY NEEDLE POINTS AT THE SAME NUMBER.' },
  { floor:'THE CLERKS\' WALK',   ground:'f', foes:'zzye',     intro:'LEDGERS TO THE CEILING, ALL OF THEM DEPTHS. SOMEBODY IS STILL WRITING IN ONE.' },
  { floor:'THE PUMP GALLERY',    ground:'v', foes:'eezv',     intro:'THE PUMPS STOPPED A HUNDRED YEARS AGO. THE WATER HAS NOT COME UP. THAT IS THE PART THAT WORRIES YOU.' },
  { floor:'THE WRECKERS\' HOLE', ground:'c', foes:'vvggv',    intro:'ROPES, LAMPS, A COLD FIRE. THE COVE SENT A CREW DOWN HERE FOR SALVAGE. THE CREW STAYED.' },
  { floor:'THE SALT SEAM',       ground:'c', foes:'kzzhh',    intro:'THE SHAFT BREAKS THROUGH INTO NATURAL ROCK, WHITE WITH SALT. SOMETHING WITH A SHELL HAS BEEN SCRAPING IT.' },
  { floor:'THE DROWNED SHIFT',   ground:'c', foes:'zzzzke',   intro:'A WHOLE SHIFT OF DIGGERS STANDS IN THE DARK WITH THEIR TOOLS, FACING DOWN. THEY TURN ROUND WHEN YOUR LIGHT TOUCHES THEM.' },
  { floor:'THE BELL WORKS',      ground:'v', foes:'eeekk',    intro:'HALF-BUILT DIVING BELLS HANG ON CHAINS. THE DRONES ARE STILL RIVETING THEM, FOR A DESCENT NOBODY ORDERED.' },
  { floor:'THE LONG DARK',       ground:'c', foes:'kkzzeey',  intro:'NO MARKS ON THE WALLS NOW. THEY STOPPED COUNTING. YOU CAN HEAR SOMETHING BELOW, SLOW AND REGULAR, LIKE A LINE BEING PAID OUT.' },
  { floor:'THE SOUNDING',        ground:'v', foes:'4ee',      intro:'THE BOTTOM. A BRASS MACHINE THE SIZE OF A HOUSE STANDS OVER A HOLE WITH NO WATER IN IT, LOWERING A WEIGHT ON A CHAIN, AND LISTENING. IT HAS BEEN LISTENING FOR A HUNDRED YEARS. IT HEARS YOU INSTEAD.' }
];

/* A small random-number maker that gives the same numbers every time for the same seed. */
function seededRandom(seed){
  return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
/* Build one floor's objects (a list of strings) and its loot table. depth is 1 to 10.
   The maze lives on the odd rows and columns. Low walls (w) fill the gaps, so you can see over them and so
   can anything with a gun. Row 0 and column 0 are the only tall walls, so nothing hides behind one. */
function buildFloor(depth){
  const N = SOUNDING_N, rnd = seededRandom(SOUNDING_SEED + depth * 101), pick = n => Math.floor(rnd() * n);
  const g = Array.from({ length:N }, (_, j) => Array.from({ length:N }, (_, i) => i === 0 || j === 0 ? '#' : (i % 2 && j % 2) ? '.' : 'w'));
  const cells = []; for (let j = 1; j < N; j += 2) for (let i = 1; i < N; i += 2) cells.push([i, j]);
  const inside = (i, j) => i >= 1 && j >= 1 && i < N && j < N;
  const DIRS = [[2,0],[-2,0],[0,2],[0,-2]];
  /* 1. a maze with one way between any two cells: walk at random, knocking through to cells not yet seen */
  const seen = new Set(['1,1']), stack = [[1, 1]];
  while (stack.length){
    const [i, j] = stack[stack.length - 1];
    const next = DIRS.map(([di, dj]) => [i + di, j + dj, i + di / 2, j + dj / 2]).filter(([a, b]) => inside(a, b) && !seen.has(a + ',' + b));
    if (!next.length){ stack.pop(); continue; }
    const [a, b, wi, wj] = next[pick(next.length)];
    g[wj][wi] = '.'; seen.add(a + ',' + b); stack.push([a, b]);
  }
  /* 2. knock out more walls so there are loops and ways round, and clear three rooms to fight in */
  for (let j = 1; j < N; j++) for (let i = 1; i < N; i++) if (g[j][i] === 'w' && (i % 2) !== (j % 2) && rnd() < .22) g[j][i] = '.';
  for (let r = 0; r < 3; r++){ const i0 = 3 + 2 * pick(8), j0 = 3 + 2 * pick(8); for (let j = j0; j < j0 + 5 && j < N; j++) for (let i = i0; i < i0 + 5 && i < N; i++) g[j][i] = '.'; }
  /* 3. posts left standing alone become open floor, or now and then a pillar */
  const wallBeside = (i, j) => [[1,0],[-1,0],[0,1],[0,-1]].some(([di, dj]) => inside(i + di, j + dj) && g[j + dj][i + di] === 'w');
  for (let j = 2; j < N; j += 2) for (let i = 2; i < N; i += 2) if (g[j][i] === 'w' && !wallBeside(i, j)) g[j][i] = rnd() < .3 ? 'S' : '.';
  /* 4. how far every open tile is from the way in, to put the way down as far off as it can be */
  const start = [1, 1], far = new Map([['1,1', 0]]), queue = [start];
  while (queue.length){
    const [i, j] = queue.shift(), d = far.get(i + ',' + j);
    for (const [di, dj] of [[1,0],[-1,0],[0,1],[0,-1]]){ const a = i + di, b = j + dj;
      if (inside(a, b) && g[b][a] === '.' && !far.has(a + ',' + b)){ far.set(a + ',' + b, d + 1); queue.push([a, b]); } }
  }
  const open = cells.filter(([i, j]) => g[j][i] === '.' && far.has(i + ',' + j)).sort((p, q) => far.get(q[0] + ',' + q[1]) - far.get(p[0] + ',' + p[1]));
  const take = test => { const n = open.findIndex(test); return n < 0 ? null : open.splice(n, 1)[0]; };
  const ways = (i, j) => [[1,0],[-1,0],[0,1],[0,-1]].filter(([di, dj]) => inside(i + di, j + dj) && g[j + dj][i + di] === '.').length;
  take(([i, j]) => i === 1 && j === 1);
  if (depth === 1){ g[1][0] = 'X'; g[1][1] = 'H'; } else g[1][1] = '<';
  const last = depth === FLOORS.length;
  if (!last){ const [i, j] = open.shift(); g[j][i] = '>'; }
  /* 5. loot goes in dead ends (tiles with one way in), so a chest never blocks a corridor */
  const loot = {}, rich = depth;
  const chest = (code, entry) => { const at = take(([i, j]) => ways(i, j) === 1 && far.get(i + ',' + j) > 6) || take(([i, j]) => ways(i, j) === 1); if (!at) return; g[at[1]][at[0]] = code; loot[code + '@' + at[0] + ',' + at[1]] = entry; };
  chest('c', { name:'SURVEY CRATE', items:() => [makeStack('coin', roll(30, 60) * rich), makeStack('rounds', roll(6, 12)), makeStack('bandage', 2)] });
  chest('c', { name:'SURVEY CRATE', items:() => [makeStack('coin', roll(20, 40) * rich), makeStack(['salve', 'tonic', 'tea', 'cells'][roll(0, 3)], 2), makeStack('scrap', roll(2, 5))] });
  chest('L', { name:"PAYMASTER'S LOCKER", lock:50 + depth * 6, trap:depth >= 6 ? 40 + depth * 6 : 0,
    items:() => [makeStack('coin', roll(80, 120) * rich), makeStack('cells', 2), ...(depth % 2 ? [] : rareGears(1))] });
  if (last) chest('L', { name:'THE DEEP STRONGROOM', lock:110, trap:100,
    items:() => [makeStack('coin', 2500), makeWeapon('fathom'), makeArmour('diverShell'), makeStack('cells', 6)] });
  /* 6. whatever lives here, well away from the stairs you came down */
  for (const code of FLOORS[depth - 1].foes){ const at = take(([i, j]) => far.get(i + ',' + j) > 10 && rnd() < .35) || take(([i, j]) => far.get(i + ',' + j) > 10); if (at) g[at[1]][at[0]] = code; }
  return { objects:g.map(row => row.join('')), loot };
}

FLOORS.forEach((f, n) => {
  const depth = n + 1, id = 'sounding' + depth, built = buildFloor(depth), stairs = {};
  if (depth > 1) stairs['<'] = 'sounding' + (depth - 1);
  if (depth < FLOORS.length) stairs['>'] = 'sounding' + (depth + 1);
  AREAS[id] = shorePlace({ id, name:'THE SOUNDING', floor:f.floor, size:SOUNDING_N, stairs, intro:f.intro,
    ground:Array(SOUNDING_N).fill(f.ground.repeat(SOUNDING_N)), objects:built.objects, loot:built.loot });
  MUSIC_PLACES[id] = ['sounding', 'dungeon'];
});
SHORE_PLACES.push({ id:'sounding', x:9, y:7, name:'THE SOUNDING', icon:'vault', area:'sounding1' });
