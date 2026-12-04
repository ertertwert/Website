/* weather.js
   Weather on the world map. Its effects only matter while you travel, but you still see it in any place
   that is under the open sky (isOutdoors), and it can begin and end while you stand there (tickPlaceWeather).

   Each kind (WEATHER) changes four things:
     pace    how long every step takes (1.5 = half as long again)
     sight   cells added to how far off you sight a new place (worldmap.js: sightRange)
     spot    added to your % chance to see trouble before it sees you
     hide    % fewer encounters: bad weather hides you, and most things shelter from it
   A spell of weather lasts some hours, then the sky is rolled again (rollWeather). The Reach gets ash storms,
   the Grey Shore gets sea fog and squalls, and both get the odd day of clear, still air.
   Every number in this file is a (guess). */

const WEATHER = {
  fair:  { name:'',           pace:1,   sight:0,  spot:0,   hide:0 },
  still: { name:'CLEAR AIR',  pace:.9,  sight:2,  spot:10,  hide:0,  regions:['reach', 'shore'],
           starts:'THE WIND DROPS AND THE AIR GOES CLEAR AS GLASS. YOU CAN SEE FOR MILES.' },
  ash:   { name:'ASH STORM',  pace:1.5, sight:-2, spot:-20, hide:30, regions:['reach'],
           starts:'THE SKY TURNS THE COLOUR OF OLD IRON. AN ASH STORM IS COMING IN: SLOW GOING, AND YOU WILL NOT SEE FAR.' },
  fog:   { name:'SEA FOG',    pace:1.2, sight:-3, spot:-25, hide:20, regions:['shore'],
           starts:'FOG ROLLS IN OFF THE WATER AND TAKES THE WORLD AWAY A FIELD AT A TIME.' },
  squall:{ name:'SQUALL',     pace:1.4, sight:-1, spot:-10, hide:35, regions:['shore'],
           starts:'RAIN COMES IN SIDEWAYS OFF THE SEA. NOTHING SENSIBLE IS OUT IN THIS, WHICH SAYS SOMETHING ABOUT YOU.' }
};
const FAIR_CHANCE = 60;           // % of the time the sky is simply ordinary
/* The weather right now. Only reads: the rolling is done by tickWeather. */
function weatherNow(){
  const now = Game.flags.weather;
  return now && now.region === Game.region && Game.clock < now.until && WEATHER[now.kind] ? WEATHER[now.kind] : WEATHER.fair;
}
function rollWeather(){
  const kinds = Object.keys(WEATHER).filter(k => (WEATHER[k].regions || []).includes(Game.region));
  const kind = d100() <= FAIR_CHANCE || !kinds.length ? 'fair' : kinds[roll(0, kinds.length - 1)];
  Game.flags.weather = { kind, region:Game.region, until:Game.clock + (kind === 'fair' ? roll(8, 20) : roll(4, 12)) * 60 };
  return WEATHER[kind];
}
/* Called every frame of the world map (worldmap.js): when a spell of weather runs out, roll the next and say so. */
function tickWeather(){
  const now = Game.flags.weather;
  if (now && now.region === Game.region && Game.clock < now.until) return;
  const was = now && now.region === Game.region ? WEATHER[now.kind] : null, next = rollWeather();
  if (next.starts) say(world, next.starts, 'c4');
  else if (was && was.name) say(world, 'THE ' + was.name + ' BLOWS ITSELF OUT.', 'c4');
}
/* Called every frame of a place (play.js). Game time hardly moves while you stand in a town, so here the
   sky changes on a real-time clock instead: about every two minutes, weather that is blowing ends, and a
   clear sky may turn. Only where you can see the sky, and never in the middle of a fight. */
const PLACE_WEATHER_EVERY = [90000, 150000];          // ms between one change and the next
const PLACE_WEATHER_CHANCE = 70;                      // % that a clear sky turns to weather when its time comes
let placeWeatherIn = 0;
function tickPlaceWeather(w, dt){
  if (!isOutdoors(w.area) || w.mode !== 'explore' || App.overlay) return;
  if (placeWeatherIn <= 0) placeWeatherIn = PLACE_WEATHER_EVERY[0] + Math.random() * (PLACE_WEATHER_EVERY[1] - PLACE_WEATHER_EVERY[0]);
  placeWeatherIn -= dt;
  if (placeWeatherIn > 0) return;
  const was = weatherNow(), kinds = Object.keys(WEATHER).filter(k => k !== 'still' && (WEATHER[k].regions || []).includes(Game.region));          // not clear air: there is nothing to see
  if (was !== WEATHER.fair){
    Game.flags.weather = { kind:'fair', region:Game.region, until:Game.clock + roll(8, 20) * 60 };
    say(w, was === WEATHER.still ? 'THE WIND PICKS UP AGAIN.' : 'THE ' + was.name + ' BLOWS ITSELF OUT.', 'c4');
  } else if (kinds.length && d100() <= PLACE_WEATHER_CHANCE){
    const kind = kinds[roll(0, kinds.length - 1)];
    Game.flags.weather = { kind, region:Game.region, until:Game.clock + roll(4, 12) * 60 };
    say(w, WEATHER[kind].starts, 'c4');
  }
}
/* Is a place under the open sky? Towns, camps and the open road are; anything with floors of stone, cave
   or metal under most of it, or more than one floor, is not. */
function isOutdoors(area){
  if (area.floor || area.stairs) return false;
  const ground = area.ground.join(''), open = [...ground].filter(ch => '.=ng'.includes(ch)).length;
  return open * 2 > ground.length;
}
/* Drawn over the map and under the buttons. t is the time in milliseconds, so everything drifts.
   w: which weather to draw. Left out, it is the weather right now. (The title screen asks for each in turn.) */
/* amount: 1 is the full weather. The title screen asks for less (title.js). */
function drawWeather(w = weatherNow(), amount = 1){
  const t = performance.now(), H = VIEW_H * CELL;
  if (w === WEATHER.ash) for (let n = 0; n < 110 * amount; n++){            // grey specks blowing down and across
    const speed = 30 + hash(n, 3, 1) * 50;
    px((hash(n, 1, 7) * SCREEN_W + t * speed / 1000) % SCREEN_W, (hash(n, 2, 7) * H + t * speed / 2600) % H, n % 3 ? 'c3' : 'c4');
  }
  if (w === WEATHER.squall) for (let n = 0; n < 80 * amount; n++){          // short slanting strokes of rain
    const x = (hash(n, 1, 9) * SCREEN_W + t * .12) % SCREEN_W, y = (hash(n, 2, 9) * H + t * (.2 + hash(n, 3, 9) * .1)) % H;
    px(x, y, 'c4'); px(x + 1, y + 1, 'c3'); px(x + 2, y + 2, 'c3');
  }
  if (w === WEATHER.fog) for (let band = 0; band < 7; band += amount < 1 ? 2 : 1){     // slow broken bands of mist
    const y0 = Math.round(band * H / 7 + Math.sin(t / 3000 + band) * 4), shift = Math.round(t / (60 + band * 9));
    for (let line = 0; line < 4; line++) for (let x = -24; x < SCREEN_W; x += 24){
      const at = x + (shift + line * 7 + band * 11) % 24, y = y0 + line * 2;
      if (y >= 0 && y < H) rect(at, y, 10 + (line * 3) % 8, 1, line % 2 ? 'c3' : 'c4');
    }
  }
}
