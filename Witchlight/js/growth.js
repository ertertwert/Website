/* growth.js
   Two ways a hero's seven stats can still change after the game has begun.

   1. TEACHERS. Seven people, one for each stat, will raise it by 1 for a great deal of coin. Once per stat.
      The table is STAT_TEACHERS: to move one, change its person, and to reprice one, change its cost.
   2. BLIGHT MARKS. Rest while you carry a lot of Blight and it may settle in you for good: one stat rises,
      and usually another falls. Luck decides whether you get away without the price.

   Both go through changeStat, which also moves everything that hangs off a stat (skills, health, AP ...). */

/* Raise or lower a stat for good. Skills move as they would have at creation: 3 for a skill's main stat, 1 for its second. */
function changeStat(ch, key, n){
  const before = ch.stats[key];
  ch.stats[key] = clamp(before + n, 1, 10);
  n = ch.stats[key] - before;
  if (!n) return 0;
  for (const s of SKILLS){
    const move = (s.main === key ? 3 : 0) + (s.second === key ? 1 : 0);
    if (move) ch.skills[s.id] = clamp(ch.skills[s.id] + move * n, 1, SKILL_MAX);
  }
  const d = derive(ch.stats, ch.armour);
  Object.assign(ch, { hpPerLevel:d.hpPerLevel, initiative:d.initiative, sight:d.sight, skillPoints:d.skillPoints, toxinRes:d.toxinRes, companions:d.companions });
  if (key === 'END'){ ch.baseMaxHp = Math.max(1, ch.baseMaxHp + 6 * n); if (n > 0) ch.hp += 6 * n; }      // 6 health for each point of Endurance, as in derive()
  addBlight(ch, 0);                // rules.js: works max health out again
  refreshCharacter(ch);            // inventory.js: everything else that comes from stats
  checkSpells(ch);                 // a skill may just have crossed a spell's mark
  return n;
}

/* ---------- 1. teachers ---------- */
const STAT_TEACHERS = [           // (guess) every number and every pairing here
  { stat:'STR', person:'sul',     cost:2500, ask:'WORK ME AT YOUR ANVIL UNTIL I AM STRONGER.',
    done:'A MONTH OF MY WORK IN A WEEK, AND YOU DID NOT DROP THE HAMMER ONCE. YOUR ARMS WILL REMEMBER IT.' },
  { stat:'PER', person:'vessa',   cost:2500, ask:'TEACH ME TO SEE AS A MARKSMAN SEES.',
    done:'STOP LOOKING AT THINGS. LOOK AT WHERE THEY WILL BE. THERE. YOU HAVE IT. YOU WILL NEVER NOT SEE IT NOW.' },
  { stat:'END', person:'ashlock', cost:2500, ask:'HARDEN ME AGAINST THE ROAD.',
    done:'IT IS AN OLD RITE AND A FOUL DRAUGHT, AND YOU KEPT IT DOWN. WHAT DID NOT KILL YOU TONIGHT WILL FIND YOU HARDER TO KILL TOMORROW.' },
  { stat:'CHA', person:'halda',   cost:2500, ask:'TEACH ME TO SPEAK SO A TOWN LISTENS.',
    done:'STAND STRAIGHT. SAY LESS. MEAN ALL OF IT. THAT IS THE WHOLE OF GOVERNMENT, AND NOW YOU HAVE PAID FOR IT.' },
  { stat:'INT', person:'oona',    cost:5000, ask:'OPEN THE SEALED ROLLS TO ME.',
    done:'NOBODY HAS READ THESE IN A HUNDRED YEARS. YOU READ FOR THREE DAYS AND DID NOT SLEEP. YOU WILL NOT THINK THE SAME WAY AGAIN.' },
  { stat:'AGI', person:'vale',    cost:5000, ask:'DRILL ME AS YOU DRILL THE SHORE WATCH.',
    done:'AGAIN. AGAIN. AGAIN. GOOD. MY BEST SENTRY TOOK A YEAR TO MOVE LIKE THAT, AND YOU ONLY TOOK MY WHOLE PATIENCE.' },
  { stat:'LCK', person:'thistle', cost:2500, ask:'THEY SAY YOU CAN TURN A PERSON\'S LUCK.',
    done:'I HAVE TIED A KNOT IN YOUR SHADOW. DO NOT ASK WHAT THE COIN IS FOR. THE THINGS I BARGAIN WITH DO NOT TAKE PROMISES.' }
];
for (const t of STAT_TEACHERS){
  const flag = 'raised' + t.stat;
  addTalk(t.person, [{ label:t.ask + ' (' + STATS[t.stat].name + ' +1)', cost:() => t.cost,
    show:() => !Game.flags[flag],
    off:ch => ch.stats[t.stat] >= 10 ? 'ALREADY 10' : null,
    run(w){
      payCoin(w.hero, -t.cost); Game.flags[flag] = true;
      changeStat(w.hero, t.stat, 1); playSound('heal');
      return t.done + ' ' + STATS[t.stat].name + ' IS NOW ' + w.hero.stats[t.stat] + ', FOR GOOD.';
    } }]);
}

/* ---------- 2. blight marks ---------- */
const MARK_BLIGHT = 30;           // (guess) the Blight you must be carrying when you lie down
const MARK_LIMIT = 3;             // (guess) the most marks one hero can bear
const MARK_SETTLES = 20;          // (guess) Blight that leaves you when a mark forms: it has gone somewhere
const MARKS = [
  { id:'lampEye',    name:'LAMP-EYED',   up:'PER', down:'CHA', about:'YOUR EYES HOLD A LITTLE LIGHT OF THEIR OWN NOW. YOU SEE MORE. PEOPLE DO NOT LIKE BEING SEEN BY THEM.' },
  { id:'ironMarrow', name:'IRON MARROW', up:'STR', down:'AGI', about:'YOUR BONES HAVE GONE DENSE AND HEAVY. YOU HIT HARDER, AND YOU ARE SLOWER TO TURN.' },
  { id:'quickBlood', name:'QUICK BLOOD', up:'AGI', down:'END', about:'YOUR HEART RUNS FAST AND THIN. YOU MOVE BEFORE YOU THINK, AND YOU TIRE SOONER.' },
  { id:'ashSkin',    name:'ASH SKIN',    up:'END', down:'CHA', about:'YOUR SKIN HAS GONE GREY AND TOUGH AS BARK. IT TURNS A BLOW. IT ALSO TURNS HEADS.' },
  { id:'witchWit',   name:'WITCH-WIT',   up:'INT', down:'STR', about:'YOU DREAM IN DIAGRAMS. YOUR MIND IS SHARPER, AND YOUR BODY HAS BEEN PAYING FOR IT.' },
  { id:'lampVoice',  name:'LAMP VOICE',  up:'CHA', down:'PER', about:'THERE IS A HUM UNDER YOUR VOICE THAT PEOPLE LEAN TOWARDS. IT IS ALSO ALL YOU CAN HEAR SOME DAYS.' },
  { id:'crowLuck',   name:'CROW-LUCKED', up:'LCK', down:'INT', about:'CROWS FOLLOW YOU, AND THINGS FALL YOUR WAY. YOU HAVE STOPPED ASKING WHY, WHICH IS PART OF IT.' }
];
const MARK_BY_ID = Object.fromEntries(MARKS.map(m => [m.id, m]));
const markChance = ch => Math.min(30, Math.round(ch.blight / 3));            // % each time you rest
const cleanChance = ch => 20 + ch.stats.LCK * 5;                             // % that the mark costs you nothing
/* Called after every camp and every night in a bed (worldmap.js, town.js). */
function restWithBlight(w){
  const ch = w.hero, mine = ch.marks || (ch.marks = []);          // heroes saved before marks existed have no list yet
  if (ch.blight < MARK_BLIGHT || mine.length >= MARK_LIMIT || d100() > markChance(ch)) return;
  const clean = d100() <= cleanChance(ch);
  const open = MARKS.filter(m => !mine.some(x => x.id === m.id) && ch.stats[m.up] < 10 && (clean || ch.stats[m.down] > 1));
  if (!open.length) return;
  const mark = open[roll(0, open.length - 1)];
  mine.push({ id:mark.id, clean });
  changeStat(ch, mark.up, 1);
  if (!clean) changeStat(ch, mark.down, -1);
  addBlight(ch, -Math.min(MARK_SETTLES, ch.blight));
  playSound('blight');
  const gain = STATS[mark.up].name + ' +1' + (clean ? '' : ', ' + STATS[mark.down].name + ' -1');
  say(w, 'YOU WAKE CHANGED. THE BLIGHT HAS SETTLED IN YOU: ' + mark.name + '. ' + gain + '.', 'm2');
  toast('BLIGHT MARK: ' + mark.name + '. ' + gain + '.');
}
/* For the character sheet. */
const markLines = ch => (ch.marks || []).map(x => { const m = MARK_BY_ID[x.id];
  return { text:m.name, colour:'m2', about:m.name + ': ' + m.about + ' ' + STATS[m.up].name + ' +1' + (x.clean ? ', AND BY LUCK NO PRICE.' : ', ' + STATS[m.down].name + ' -1.') }; });
