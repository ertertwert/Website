/* engine.js
   Small helpers every screen shares: the pointer, timed animations ("tweens")
   and buttons. */

/* Pointer position in game pixels, plus what happened this frame. */
/* The mouse wheel swaps between the normal view and one step out, in places and on the world map. */
const ZOOM_OUT = .625;                       // how big things are drawn when zoomed out (1 = normal)
const Camera = { zoomOut:false };            // is the view inside a place zoomed out right now?
const Input = { x:-1, y:-1, down:false, click:false, rightClick:false, doubleClick:false, keys:[], wheel:0, blocked:false, cursor:'default' };
/* WASD and the arrow keys both slide the view: on the world map, in a place and in a fight. */
const PAN_KEYS = { a:[-1,0], arrowleft:[-1,0], d:[1,0], arrowright:[1,0], w:[0,-1], arrowup:[0,-1], s:[0,1], arrowdown:[0,1] };
const panKey = key => PAN_KEYS[key.toLowerCase()] || null;
const pointerIn = (x, y, w, h) => !Input.blocked && Input.x >= x && Input.x < x+w && Input.y >= y && Input.y < y+h;

/* tween(ms, fn) calls fn(k) every frame with k going 0 to 1, and returns a
   promise that resolves at the end. With async/await this lets game logic
   read top to bottom: "await walk; await attack; await next turn". */
const tweens = [];
const Engine = { speed: 1 };      // tests raise this to skip through animations
function tween(ms, fn){ return new Promise(done => tweens.push({ t:0, ms, fn, done })); }
const wait = ms => tween(ms, () => {});
function updateTweens(dt){
  for (let n = tweens.length - 1; n >= 0; n--){
    const tw = tweens[n]; tw.t += dt * Engine.speed;
    const k = Math.min(1, tw.t / tw.ms); tw.fn(k);
    if (k >= 1){ tweens.splice(n, 1); tw.done(); }
  }
}

/* Draws a button and returns true on the frame it is clicked. */
function uiButton(x, y, w, label, opts = {}){
  const hover = !opts.disabled && pointerIn(x, y, w, 13);
  button(x, y, w, label, opts.hot || hover, opts.disabled);
  if (pointerIn(x, y, w, 13)){ Input.hint = opts.hint || Input.hint; if (hover) Input.cursor = 'pointer'; }
  if (hover && Input.click) playSound('click');          // sound.js
  return hover && Input.click;
}

/* Which screen is showing, and any pop-up panel on top of it. */
const App = { screen:'title', overlay:null };
