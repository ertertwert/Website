/* arena.js
   THE PIT in Cinderford: staged fights for coin, run by Pitmaster Brakka.

   There are six bouts (PIT_BOUTS), each harder than the last. You put down a stake, walk in, and if you
   are the one who walks out you are paid the purse. The fights are real: you can die in the pit.
   Win the sixth and you are CHAMPION OF THE PIT: a title on your character sheet, the champion's mask,
   and Speech +5 because everyone has heard of you. After that Brakka will stage one exhibition bout a
   day for a smaller purse, for as long as you like.
   Every number in this file is a (guess). */

const PIT_BOUTS = [
  { foes:'hhhy',  purse:60,   name:'A PACK OF HOUNDS, STARVED FOR THE OCCASION' },
  { foes:'vgvg',  purse:120,  name:'FOUR REAVERS WHO OWE ME MONEY' },
  { foes:'uukk',  purse:220,  name:'RUST HOUNDS AND GLASS STALKERS. DO NOT ASK HOW I CAUGHT THEM' },
  { foes:'aavgg', purse:350,  name:'THE HOLD BROTHERS. FIVE OF THEM. TWO ARE BIG' },
  { foes:'jjiij', purse:550,  name:'THINGS FROM THE BARRENS. THE CROWD LOVES A FIRE' },
  { foes:'9aag',  purse:1000, name:'THE ANVIL. MY CHAMPION, UNBEATEN IN NINE YEARS, AND HER SECONDS' }
];
const PIT_HP = 1.6, PIT_DMG = 1.25, PIT_SKILL = 10;          // how much tougher pit fighters are than the same thing in the wild
const PIT_LEVEL = 5, PIT_HP_PER_LEVEL = .05, PIT_DMG_PER_LEVEL = .03;      // and how much more for each hero level above 5
const PIT_STAKE = purse => Math.round(purse / 4);          // what you put down to fight
const PIT_SHOW = { foes:['aajjg', 'jjkki', 'uuaaj', 'iijja'], purse:200 };      // exhibition bouts, once you are champion
ENEMIES.pitChampion = { ...ENEMIES.reaverBrute, name:'THE ANVIL', hp:480, xp:900, boss:true, evasion:ENEMIES.reaverBrute.evasion + 6,
  dies:'GOES DOWN ON ONE KNEE, THEN THE OTHER, AND SALUTES YOU ON THE WAY.',
  attack:{ ...ENEMIES.reaverBrute.attack, name:'THE ANVIL\'S HAMMER', skill:ENEMIES.reaverBrute.attack.skill + 20, dmg:ENEMIES.reaverBrute.attack.dmg.map(n => n * 2) } };
HEADS.pitMask = { name:"THE CHAMPION'S MASK", physical:3, burn:2, evasion:4, ward:10, weight:1, look:'helm', icon:'helm', about:'BEATEN IRON WITH NINE NOTCHES IN THE BROW, AND NOW A TENTH.' };
VALUES.pitMask = HEADS.pitMask.value = 900;

const pitRound = () => Game.flags.pit || 0;                 // bouts won so far
const pitChampion = () => pitRound() >= PIT_BOUTS.length;
const nextBout = () => pitChampion() ? { foes:PIT_SHOW.foes[roll(0, PIT_SHOW.foes.length - 1)], purse:PIT_SHOW.purse, show:true } : PIT_BOUTS[pitRound()];
/* Titles a hero has earned, for the character sheet (panels.js). */
const heroTitles = () => pitChampion() ? ['CHAMPION OF THE PIT'] : [];

/* The pit itself: a walled yard with a little cover, you at the gate and them across the sand. */
function enterPit(bout){
  const rows = [
"##############",
"#.............",
"#..b......b...",
"#.............",
"#.....S.......",
"#.............",
"#.............",
"XH............",
"#.............",
"#.............",
"#.....S.......",
"#.............",
"#..b......b...",
"#............."].map(r => r.split(''));
  const spots = [[11,7],[10,4],[10,10],[12,5],[12,9]];
  [...bout.foes].forEach((code, n) => { rows[spots[n][1]][spots[n][0]] = code; });
  Game.clock = world.clock;
  const area = { id:'pit' + (++Game.encounters), name:'THE PIT', temporary:true, pit:{ purse:bout.purse, show:!!bout.show },
    ground:Array(MAP_N).fill('.'.repeat(MAP_N)), objects:rows.map(r => r.join('')),
    foes:{ ...ENEMY_CODES, 9:'pitChampion' },
    intro:'THE GATE DROPS BEHIND YOU. THE WHOLE TOWN IS ON THE WALL, AND HALF OF IT HAS BET AGAINST YOU.' };
  world = newWorld(Game.hero, area, Game.clock);
  /* Brakka feeds her fighters well: everything in the pit is tougher than its kind in the wild, and tougher
     still against a seasoned hero, so the pit never becomes easy money. */
  const over = Math.max(0, Game.hero.level - PIT_LEVEL), hp = PIT_HP + over * PIT_HP_PER_LEVEL, dmg = PIT_DMG + over * PIT_DMG_PER_LEVEL;
  for (const e of world.enemies){
    e.hp = e.maxHp = Math.round(e.maxHp * hp);
    e.dmg = e.dmg.map(n => Math.round(n * dmg));
    e.skill += PIT_SKILL;
  }
  App.screen = 'play';
}
/* Called when a fight in the pit is won (see the end of this file). */
function pitWon(w){
  const ch = w.hero, pit = w.area.pit, purse = coinGain(pit.purse);
  if (pit.paid) return;
  pit.paid = true;
  payCoin(ch, purse);
  if (pit.show){ say(w, 'THE CROWD HAS SEEN YOU WIN BEFORE AND PAYS TO SEE IT AGAIN. ' + purse + ' COIN.', 'b3'); return; }
  Game.flags.pit = pitRound() + 1;
  if (!pitChampion()){ say(w, 'THE GATE GOES UP. BRAKKA THROWS DOWN YOUR PURSE: ' + purse + ' COIN. ' + (PIT_BOUTS.length - pitRound()) + ' BOUTS BETWEEN YOU AND THE TITLE.', 'b3'); return; }
  takeItem(ch, makeHead('pitMask'));
  ch.skills.speech = Math.min(SKILL_MAX, ch.skills.speech + 5); checkSpells(ch);
  say(w, 'THE ANVIL IS DOWN AND THE WALL GOES MAD. ' + purse + ' COIN, HER MASK, AND A NAME: CHAMPION OF THE PIT. SPEECH +5.', 'b3');
  toast('YOU ARE CHAMPION OF THE PIT.');
}

PEOPLE.brakka = { name:'PITMASTER BRAKKA', role:'KEEPER OF THE PIT', look:{ armour:'leathers', head:'none', weapon:'club', skin:2, hair:2 },
  lines:{ start:{
    text:() => pitChampion() ? 'CHAMPION. THEY STILL TALK ABOUT IT. I CAN PUT SOMETHING IN FRONT OF YOU ONCE A DAY, IF YOU WANT TO KEEP YOUR HAND IN. ' + PIT_SHOW.purse + ' COIN A SHOW.'
      : 'THE PIT. YOU PUT DOWN A STAKE, YOU WALK IN, AND IF YOU WALK OUT I PAY YOU FOUR TIMES OVER. IF YOU DO NOT, I KEEP THE STAKE AND YOUR BOOTS. BOUT ' + (pitRound() + 1) + ' OF ' + PIT_BOUTS.length + ': ' + PIT_BOUTS[pitRound()].name + '. PURSE ' + PIT_BOUTS[pitRound()].purse + '.',
    options:[
      { label:'PUT ME IN THE PIT.', leave:true,
        cost:() => PIT_STAKE(pitChampion() ? PIT_SHOW.purse : PIT_BOUTS[pitRound()].purse),
        off:() => pitChampion() && Game.flags.pitDay === today() ? 'ONE SHOW A DAY' : null,
        run(w){ const bout = nextBout(); payCoin(w.hero, -PIT_STAKE(bout.purse)); if (bout.show) Game.flags.pitDay = today(); enterPit(bout); } },
      { label:'WHO HOLDS THE TITLE?', show:() => !pitChampion(),
        run:() => 'THE ANVIL. NINE YEARS. SHE WAS A SMITH BEFORE SHE WAS A FIGHTER, AND SHE HITS LIKE BOTH. YOU WILL MEET HER IN THE SIXTH BOUT, IF THERE IS ENOUGH OF YOU LEFT TO MEET.' },
      { label:'GOODBYE.', leave:true }] } } };

{ const after = afterFight;        // ending.js: called whenever a fight is won
  afterFight = function(w){ if (w.area.pit) pitWon(w); else after(w); }; }
