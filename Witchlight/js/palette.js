/* palette.js
   Two palettes with the same colour names. Every sprite is drawn with names
   ("g3", "m2"), never raw colours, so swapping the palette re-colours the
   whole game. A is day (scorched noon), B is night (witchlight dusk). */
const PALS = {
A:{name:'A',k:'#1a1420',void:'#120e16',
 g1:'#7a4a32',g2:'#a8683e',g3:'#c88a4e',g4:'#e0b06a',e1:'#3e2a2a',e2:'#5a3a30',
 a1:'#2e2a36',a2:'#45404c',a3:'#5e5862',y:'#d8b048',
 c1:'#4c4654',c2:'#77707a',c3:'#a39a98',c4:'#c9c0b4',
 r1:'#5a2a24',r2:'#8e4428',r3:'#c06a30',r4:'#e09448',
 m1:'#12606a',m2:'#2ec4b6',m3:'#b8fff0',
 h1:'#7a1e2c',h2:'#b83a3a',h3:'#e06a50',
 l1:'#3a2620',l2:'#5e3e2c',l3:'#86603e',s1:'#b87850',s2:'#e0a878',
 b1:'#6a4a22',b2:'#b08430',b3:'#ecc860',
 u1:'#201a28',u2:'#322a3a',u3:'#4a4054',w:'#f0e6d0',v1:'#4a5a34',v2:'#7a8444'},
B:{name:'B',k:'#0c0a18',void:'#07060f',
 g1:'#2a2444',g2:'#3c3660',g3:'#544e7c',g4:'#74709c',e1:'#16122a',e2:'#221c3a',
 a1:'#161626',a2:'#24243a',a3:'#34364e',y:'#8a8a6a',
 c1:'#262a44',c2:'#3e4664',c3:'#5c688a',c4:'#8492ac',
 r1:'#3a1e36',r2:'#5e2e44',r3:'#8a4650',r4:'#b86a5c',
 m1:'#5a2a9a',m2:'#c05cff',m3:'#f6d0ff',
 h1:'#7a4a14',h2:'#c88a24',h3:'#f0c450',
 l1:'#1c1a2c',l2:'#2e2c44',l3:'#4a4a66',s1:'#8a6468',s2:'#c09a94',
 b1:'#3c4a5c',b2:'#6a8a94',b3:'#b4dcd8',
 u1:'#100e1e',u2:'#1c1a30',u3:'#2e2c48',w:'#dcdcf0',v1:'#243a40',v2:'#3a5e5a'}
};

/* Player options. "light" is auto (follows the game clock), day or night. */
/* size: 'fit' (largest whole-number scale that fits), 'stretch' (fill the window), or a fixed scale 1, 2, 3...
   fullscreen: go fullscreen on the first click or key press. */
const Settings = { light:'night', spellBlight:false, size:'fit', fullscreen:true,
  crt:false,                         // the old-screen filter (C)
  sound:.66, music:.66 };            // volumes from 0 (off) to 1
try {
  const saved = JSON.parse(localStorage.getItem('witchlight-options') || '{}');
  if (['auto','day','night'].includes(saved.light)) Settings.light = saved.light;
  if (typeof saved.spellBlight === 'boolean') Settings.spellBlight = saved.spellBlight;      // no longer an option: it is chosen at new game. Only read for games saved before that (save.js)
  if (saved.size === 'fit' || saved.size === 'stretch' || (saved.size >= 1 && saved.size <= 8)) Settings.size = saved.size;
  if (typeof saved.fullscreen === 'boolean') Settings.fullscreen = saved.fullscreen;
  if (typeof saved.crt === 'boolean') Settings.crt = saved.crt;
  if (saved.sound >= 0 && saved.sound <= 1) Settings.sound = saved.sound;
  if (saved.music >= 0 && saved.music <= 1) Settings.music = saved.music;
} catch (e) { /* storage can be unavailable; defaults are fine */ }
function saveSettings(){
  try { localStorage.setItem('witchlight-options', JSON.stringify(Settings)); } catch (e) {}
}

const NIGHT_STARTS = 19 * 60, NIGHT_ENDS = 6 * 60;   // minutes since midnight
function isNight(clock){ const m = clock % 1440; return m >= NIGHT_STARTS || m < NIGHT_ENDS; }
/* Daylight is earned. Until this game's second act, THE SISTER LAMP on the Grey Shore, is finished (or the game is a
   new game plus) everything is drawn in the night colours and the LIGHT option is locked. Whatever the
   option was set to is kept and takes over once it is unlocked. */
function lightFree(){
  if (App.screen === 'title' || App.screen === 'creation') return false;
  return !!(Game.flags.sisterEnd || Game.plus);
}
/* Which palette to draw with, given the game clock in minutes. */
function paletteFor(clock){
  if (!lightFree()) return 'B';               // the world is dark until you have done something about it
  if (Settings.light === 'day') return 'A';
  if (Settings.light === 'night') return 'B';
  return isNight(clock) ? 'B' : 'A';
}
