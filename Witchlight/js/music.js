/* music.js
   Background music from .mp3 files that YOU supply. Put them in a folder
   called "music" next to index.html. Nothing breaks if a file is missing:
   the game tries the next name on its list, and stays silent if none exist.

   ======================  WHAT TO NAME YOUR FILES  ======================

   For wherever you are, the game tries a SPECIFIC name first, then a GENERIC
   one. All names are lower case, no spaces, ending in .mp3.

   GENERIC FILES (the fallbacks; start with these seven)
     title.mp3       the title screen and character creation
     world.mp3       the world map
     town.mp3        towns
     wilds.mp3       outdoor places with enemies (ruins, camps, the open road)
     cave.mp3        caves
     dungeon.mp3     vaults, crypts and the deep places with stairs
     encounter.mp3   a fight outdoors: on the road, in ruins, camps and other wild places

   SPECIFIC PLACES (optional; each falls back to the generic file on the right)
     hollowruin.mp3     The Hollow Ruin              -> wilds.mp3
     glassbarrow.mp3    The Glass Barrow             -> wilds.mp3
     brokencaravan.mp3  The Broken Caravan           -> wilds.mp3
     reavercamp.mp3     The Reaver Camp              -> wilds.mp3
     reaverhold.mp3     The Reaver Hold              -> wilds.mp3
     glassfield.mp3     The Glassfield               -> wilds.mp3
     tarworks.mp3       The Tar Works                -> wilds.mp3
     road.mp3           a random encounter's road    -> wilds.mp3
     lastlight.mp3      Lastlight                    -> town.mp3
     cinderford.mp3     Cinderford                   -> town.mp3
     saltmouth.mp3      Saltmouth                    -> town.mp3
     thistle.mp3        Thistle's Hollow             -> town.mp3
     weepingcave.mp3    The Weeping Cave             -> cave.mp3    -> dungeon.mp3
     quietarchive.mp3   The Quiet Archive            -> dungeon.mp3
     ashencrypt.mp3     The Ashen Crypt              -> dungeon.mp3
     sunkenfoundry.mp3  The Sunken Foundry, all floors      -> dungeon.mp3
     kingsbarrow.mp3    The Hollow King's Barrow, all floors -> dungeon.mp3

   THE GREY SHORE, THE SECOND MAP (these places are listed in js/shoreplaces.js)
     shore.mp3          the Grey Shore world map     -> world.mp3
     lanternquay.mp3    Lantern Quay                 -> town.mp3
     undercroft.mp3     The Undercroft               -> town.mp3
     eelhouse.mp3       The Eel-House                -> wilds.mp3
     wreckerscove.mp3   The Wreckers' Cove           -> wilds.mp3
     drownedquarter.mp3 The Drowned Quarter, both floors -> dungeon.mp3
     lampworks.mp3      The Lampworks, both floors   -> dungeon.mp3
     sisterlamp.mp3     The Sister Lamp, all floors  -> dungeon.mp3

   SPECIFIC PLACES ON THE WORLD MAP (play while their pop-up is open)
     hanginglamps.mp3   The Hanging Lamps            -> world.mp3
     listeningstone.mp3 The Listening Stone          -> world.mp3
     drownedbell.mp3    The Drowned Bell             -> world.mp3
     rustedgiant.mp3    The Rusted Giant             -> world.mp3

   FIGHTS (optional)
     <place>-fight.mp3  a fight in that place, for example
                        reavercamp-fight.mp3 or road-fight.mp3    -> encounter.mp3
     If there is no encounter.mp3 either, the place's own music keeps playing.
     DUNGEONS AND CAVES never switch to encounter.mp3. Their own music (or
     dungeon.mp3 / cave.mp3) keeps playing through every fight, without a break.
     Only a -fight file for that exact place, like kingsbarrow-fight.mp3, changes that.

   OTHER (optional)
     death.mp3          after you die                -> silence
     ending.mp3         the pages at the end of the main quest -> title.mp3
     wilds.mp3 and cave.mp3 fall back to world.mp3 and dungeon.mp3 if missing.

   To give a NEW place music, add a line for its area id to MUSIC_PLACES below.
   ======================================================================= */

const MUSIC_FOLDER = 'music/';
/* area id (from AREAS): [its own file name, the generic kind] */
const MUSIC_PLACES = {
  ruin:['hollowruin', 'wilds'], barrow:['glassbarrow', 'wilds'], caravan:['brokencaravan', 'wilds'],
  reavers:['reavercamp', 'wilds'], hold:['reaverhold', 'wilds'], glassfield:['glassfield', 'wilds'], tarworks:['tarworks', 'wilds'],
  lastlight:['lastlight', 'town'], cinderford:['cinderford', 'town'], saltmouth:['saltmouth', 'town'], hermit:['thistle', 'town'],
  cave:['weepingcave', 'cave'], archive:['quietarchive', 'dungeon'], crypt:['ashencrypt', 'dungeon'],
  foundry1:['sunkenfoundry', 'dungeon'], foundry2:['sunkenfoundry', 'dungeon'], foundry3:['sunkenfoundry', 'dungeon'],
  kingbarrow1:['kingsbarrow', 'dungeon'], kingbarrow2:['kingsbarrow', 'dungeon'], kingbarrow3:['kingsbarrow', 'dungeon'],
  /* beyond the Reach (far.js) */
  wayrest:['wayrest', 'town'], green:['stillgreen', 'town'], crater:['skyfallcrater', 'wilds'],
  warren1:['ashmawwarren', 'cave'], warren2:['ashmawwarren', 'cave'],
  obs1:['observatory', 'dungeon'], obs2:['observatory', 'dungeon'], obs3:['observatory', 'dungeon'],
  choir1:['glasschoir', 'dungeon'], choir2:['glasschoir', 'dungeon'], choir3:['glasschoir', 'dungeon']
};
/* world map places where something simply happens: location id (from LOCATIONS) to file name */
const MUSIC_SITES = { lamps:'hanginglamps', stone:'listeningstone', bell:'drownedbell', giant:'rustedgiant', cairn:'cairn', door:'lastdoor' };
/* if a generic file is missing too, try these next */
const MUSIC_FALLBACK = { wilds:['world'], cave:['dungeon'] };
const MUSIC_FADE_MS = 900;

const Music = { player:null, playing:null, wanted:null, missing:{}, trying:null, fade:1, blocked:false };

/* The list of names to try, best first, for what is on screen right now. */
function musicWanted(){
  if (App.screen === 'title' || App.screen === 'creation') return ['title'];
  if (App.screen === 'worldmap'){
    const here = locationAt(Game.pos.x, Game.pos.y), site = WorldMap.event && here && MUSIC_SITES[here.id];
    const own = REGIONS[Game.region].music;                                        // another map can have its own travelling music
    return [...(site ? [site] : []), ...(own ? [own] : []), 'world'];
  }
  if (App.overlay === 'ending') return ['ending', 'title'];                      // the pages at the end of the main quest
  const [own, kind] = MUSIC_PLACES[world.area.id] || ['road', 'wilds'];          // anything not listed is a random encounter's road
  const place = [own, kind, ...(MUSIC_FALLBACK[kind] || [])];
  if (world.result === 'dead') return ['death', 'none'];
  /* A fight outdoors gets the encounter music. A dungeon or cave is one long encounter of its own:
     its music plays straight through the fights (unless you give that place its own -fight file). */
  const deep = kind === 'dungeon' || kind === 'cave';
  if (world.mode === 'combat') return deep ? [own + '-fight', ...place] : [own + '-fight', 'encounter', ...place];
  return place;
}
/* Start loading one file. If it does not exist the browser reports an error,
   we remember that, and the next frame tries the next name. */
function musicTry(name){
  Music.trying = name;
  const player = new Audio(MUSIC_FOLDER + name + '.mp3');
  player.loop = true; player.volume = 0;
  player.addEventListener('error', () => { Music.missing[name] = true; if (Music.trying === name) Music.trying = null; });
  player.addEventListener('canplay', () => {
    if (Music.trying !== name) return;
    if (Music.player) Music.player.pause();
    Music.player = player; Music.playing = name; Music.trying = null; Music.fade = 0;
    musicPlay();
  }, { once:true });
  player.load();
}
/* Browsers refuse to play sound before the first click or key press; we just try again each frame until it works. */
function musicPlay(){
  const p = Music.player;
  if (!p || !p.paused) return;
  const started = p.play();
  if (started && started.catch) started.catch(() => {});
}
/* Called every frame: decide what should be playing, and fade towards it. */
function updateMusic(dt){
  if (!Settings.music){ if (Music.player) Music.player.pause(); return; }
  let name = musicWanted().find(n => !Music.missing[n]) || null;         // the best name not yet known to be missing
  if (name === 'none') name = null;                                      // 'none' in a list means: silence rather than the usual fallback
  const right = !!name && name === Music.playing;
  if (!right && name && Music.trying !== name) musicTry(name);           // fetch the new tune; it takes over when it is ready
  /* the right tune fades in; the wrong one fades out while its replacement loads */
  Music.fade = clamp(Music.fade + (right ? 1 : -1) * dt / MUSIC_FADE_MS, 0, 1);
  if (!Music.player) return;
  Music.player.volume = clamp(Music.fade * Settings.music * .8, 0, 1);
  if (name) musicPlay();
  else if (Music.fade <= 0){ Music.player.pause(); Music.playing = null; }        // nothing fits here: silence
}
