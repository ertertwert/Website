/* plus.js
   New game plus: once both acts are finished (THE LAMP THAT CALLS, then THE SISTER LAMP on the Grey Shore), the same hero can walk the road again.
     - You keep your level, stats, skills, perks, spells and everything you wear and carry.
     - The world starts over: quests, places, shops, people's trust, your house and your companions.
     - Every enemy is much stronger and worth more XP, and the level cap rises.
   The numbers are PLUS in rules.js. Game.plus counts the times round (0 in a first game); newEnemy in
   combat.js and levelCap() in rules.js read it. It can be done again after each ending. */

const VISION_PLUS = 'YOU WAKE BY THE DEAD OBELISK, AND FOR ONE BREATH YOU DO NOT KNOW WHICH YEAR IT IS. THE DREAM AGAIN: THE VALLEY, THE LAMP, THE PATIENT VOICE. BUT YOUR HANDS REMEMBER EVERYTHING THEY EVER LEARNED. SO DOES THE ROAD. WHATEVER WAITS ON IT HAS HAD A LONG TIME TO GROW STRONG.';
const plusNote = () => 'NEW GAME PLUS' + (Game.plus > 1 ? ' ' + Game.plus : '') + '. YOU KEEP YOUR LEVEL, SKILLS, PERKS, SPELLS AND ALL YOU CARRY. EVERY ENEMY IS FAR STRONGER AND WORTH MORE XP. YOU CAN NOW REACH LEVEL ' + levelCap() + '.';

/* Begin the road again with the hero you have. */
function startPlus(){
  const ch = Game.hero;
  for (const id in STACKS) if (STACKS[id].quest) setStack(ch, id, 0);         // quest things belong to the road you finished
  addBlight(ch, -ch.blight);
  ch.hp = ch.maxHp; ch.focus = ch.maxFocus; ch.conditions = {};
  startGame(ch, { hard:Game.hard, permadeath:Game.permadeath, spellBlight:Game.spellBlight, plus:(Game.plus || 0) + 1 });          // worldmap.js: a fresh world, and the dream
  refreshCharacter(ch);
  playSound('quest');
}

/* The Lampwright offers it once the story is over. */
addTalk('lampwright', [{ label:'I WOULD WALK THE ROAD AGAIN. (NEW GAME PLUS)', to:'plus', show:() => !!Game.flags.lampEnd && !!Game.flags.sisterEnd }], {
  plus:{ text:() => 'THEN SLEEP HERE, AND WAKE WHERE YOU FIRST WOKE. YOU WILL KEEP ALL THAT YOU ARE AND ALL THAT YOU CARRY. THE WORLD WILL NOT KEEP ANYTHING: EVERY QUEST UNDONE, EVERY DOOR SHUT, YOUR COMPANIONS AND YOUR HOUSE AND ALL IN ITS STRONGBOX GONE. AND EVERYTHING THAT HUNTS OUT THERE WILL BE FAR STRONGER THAN YOU REMEMBER. YOU COULD RISE TO LEVEL ' + (levelCap() + PLUS.levels) + '. SAVE FIRST IF YOU WANT TO KEEP THIS ROAD AS IT IS.',
    options:[{ label:'BEGIN NEW GAME PLUS.', run(){ startPlus(); } }, { label:'NOT YET.', to:'start' }] }
});
