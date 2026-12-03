/* main.js
   Starts everything: sizes the canvas, listens to the pointer and keyboard,
   and runs the frame loop that calls the current screen. */
const canvas = document.getElementById('game');
drawTo(canvas.getContext('2d'));

/* ---------- screen size and fullscreen ---------- */
/* View.fill: nothing on the page but the game. True in real fullscreen, and
   also used on its own when the browser will not allow fullscreen. */
const View = { fill:false, escLocked:false, toast:null, toastUntil:0, askedOnce:false };
const isFullscreen = () => !!document.fullscreenElement || View.fill;
/* The biggest whole-number scale that fits the space we have. */
function roomFor(){
  const w = View.fill ? window.innerWidth : canvas.parentElement.parentElement.clientWidth, h = window.innerHeight - (View.fill ? 0 : 56);
  return { w, h, whole: Math.max(1, Math.floor(Math.min(w / SCREEN_W, h / SCREEN_H))) };
}
/* Whole-number scales keep every game pixel square and crisp. "Stretch"
   fills the window instead, at the cost of slightly uneven pixels. */
function fitCanvas(){
  const room = roomFor();
  let scale = room.whole;
  if (Settings.size === 'stretch') scale = Math.min(room.w / SCREEN_W, room.h / SCREEN_H);
  else if (Settings.size !== 'fit') scale = Math.min(Settings.size, room.whole);
  canvas.style.width = room.w < SCREEN_W ? '100%' : Math.floor(SCREEN_W * scale) + 'px';
  canvas.parentElement.style.width = room.w < SCREEN_W ? '100%' : '';
  /* the CRT filter needs to know how big one game pixel is on your screen (see the style rules in index.html) */
  document.body.style.setProperty('--px', canvas.getBoundingClientRect().width / SCREEN_W + 'px');
}
/* C: the CRT filter. It is all style rules in index.html, switched by one class on the page. */
function setCrt(on){ Settings.crt = on; saveSettings(); document.body.classList.toggle('crt', on); }
document.body.classList.toggle('crt', Settings.crt);
function sizeLabel(){
  const width = Math.round(canvas.getBoundingClientRect().width);
  const name = Settings.size === 'fit' ? 'BEST FIT' : Settings.size === 'stretch' ? 'STRETCH' : Settings.size + 'X';
  return name + ' - ' + width + ' X ' + Math.round(width * SCREEN_H / SCREEN_W);
}
function toast(message){ View.toast = message; View.toastUntil = performance.now() + 1800; }
/* V: best fit, stretch, then each whole-number size that fits, smallest first. */
function nextSize(){
  const sizes = ['fit', 'stretch'];
  for (let n = 1; n <= roomFor().whole; n++) sizes.push(n);
  Settings.size = sizes[(sizes.indexOf(Settings.size) + 1) % sizes.length];
  saveSettings(); fitCanvas(); toast('SCREEN SIZE: ' + sizeLabel());
}
function setFill(on){ View.fill = on; document.body.classList.toggle('fill', on); fitCanvas(); }
/* F: real fullscreen where the browser allows it, otherwise fill the window. */
function setFullscreen(on){
  Settings.fullscreen = on; saveSettings();
  if (!on){ if (document.fullscreenElement) document.exitFullscreen(); setFill(false); return; }
  setFill(true);
  const root = document.documentElement;
  if (root.requestFullscreen) root.requestFullscreen().then(lockEscape).catch(() => {});       // refused (for example inside a frame): the page still fills its window
}
/* Normally the browser itself takes Esc to leave fullscreen, before the game
   ever sees the key. Where the browser supports "keyboard lock" (Chrome and
   Edge), we ask for Esc: a tap then reaches the game and opens the options,
   and the browser leaves fullscreen only when Esc is HELD. Other browsers
   cannot do this, so there a tap of Esc leaves real fullscreen, and we keep
   the game filling the window and open the options instead. */
function lockEscape(){
  View.escLocked = false;
  if (navigator.keyboard && navigator.keyboard.lock) navigator.keyboard.lock(['Escape']).then(() => { View.escLocked = true; }).catch(() => {});
}
const toggleFullscreen = () => { setFullscreen(!isFullscreen()); toast(isFullscreen() ? 'FULLSCREEN ON (F)' : 'FULLSCREEN OFF (F)'); };
/* Browsers only allow fullscreen after a click or key press, so "start in
   fullscreen" means: on the first one. */
function firstGesture(){
  if (View.askedOnce) return;
  View.askedOnce = true;
  if (Settings.fullscreen) setFullscreen(true);
}
document.addEventListener('fullscreenchange', () => {
  if (document.fullscreenElement || !View.fill) return;
  if (View.escLocked){ Settings.fullscreen = false; saveSettings(); setFill(false); }        // Esc was held: really leave
  else if (!App.overlay) App.overlay = 'options';                                           // Esc was tapped: stay filling the window, open the options
  View.escLocked = false;
});
addEventListener('resize', fitCanvas); fitCanvas();

function pointerTo(e){
  const r = canvas.getBoundingClientRect();
  Input.x = Math.floor((e.clientX - r.left) * SCREEN_W / r.width);
  Input.y = Math.floor((e.clientY - r.top) * SCREEN_H / r.height);
}
canvas.addEventListener('pointermove', pointerTo);
canvas.addEventListener('pointerdown', e => { pointerTo(e); firstGesture();        // read the pointer before fullscreen moves the canvas
  if (e.button === 2) Input.rightClick = true; else { Input.click = true; Input.down = true; canvas.setPointerCapture(e.pointerId); } });      // down: the button is being held (for dragging); capture: we still hear about it if the pointer leaves the canvas
addEventListener('pointerup', () => { Input.down = false; });
addEventListener('pointercancel', () => { Input.down = false; });
canvas.addEventListener('dblclick', e => { pointerTo(e); Input.doubleClick = true; });
canvas.addEventListener('wheel', e => { e.preventDefault(); Input.wheel += Math.sign(e.deltaY); }, { passive:false });      // the world map zooms with it
canvas.addEventListener('contextmenu', e => e.preventDefault());      // right click is ours: it opens the pack, and item menus inside it
canvas.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse'){ Input.x = -1; Input.y = -1; } });
addEventListener('keydown', e => {
  /* Ctrl+S (Cmd+S on a Mac) quick saves instead of the browser's "save page" */
  if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 's'){ e.preventDefault(); if (!e.repeat) Input.keys.push('QuickSave'); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const typingName = App.screen === 'creation' && Creation.step === 0;        // letters belong to the name box there
  if (!typingName && !e.repeat){
    if (e.key.toLowerCase() === 'f'){ View.askedOnce = true; toggleFullscreen(); return; }
    if (e.key.toLowerCase() === 'v'){ nextSize(); return; }
    if (e.key.toLowerCase() === 'c'){ setCrt(!Settings.crt); toast(Settings.crt ? 'CRT FILTER ON (C)' : 'CRT FILTER OFF (C)'); return; }
  }
  firstGesture();
  if (e.key === ' ' && e.repeat){ e.preventDefault(); return; }      // holding Space must not stop a walk and then end the turn as well
  Input.keys.push(e.key);
  if (e.key === ' ' || e.key === 'Backspace' || e.key === 'Tab' || e.key.startsWith('Arrow')) e.preventDefault();
});

const HOTKEYS = { tab:'sheet', i:'pack', j:'journal', q:'journal', k:'craft' };
let lastTime = performance.now();
function frameLoop(now){
  const dt = Math.min(50, now - lastTime); lastTime = now;
  updateTweens(dt);
  Input.cursor = 'default'; Input.hint = null;
  /* A pop-up panel takes the pointer away from the screen under it. */
  const click = Input.click, wasOpen = App.overlay;
  const inGame = App.screen === 'play' || App.screen === 'worldmap';
  /* Esc first backs out of a spell being aimed; otherwise it closes the open panel, or opens the options. */
  const aiming = App.screen === 'play' && world && (world.casting !== null || world.spellMenu);
  if (App.overlay){ Input.blocked = true; Input.click = false; }
  if (inGame && Input.keys.includes('QuickSave')) quickSave();          // save.js
  Screens[App.screen](dt);
  if (App.overlay){
    Input.blocked = false; Input.click = click;
    /* the click that opened a panel this frame must not also press a button inside it */
    if (App.overlay !== wasOpen) Input.click = Input.doubleClick = Input.rightClick = false;
    if (Input.keys.includes('Escape') && App.overlay !== 'ending') App.overlay = null; else Overlays[App.overlay]();      // the ending is closed only by its own buttons
  } else if (Input.keys.includes('Escape')){
    if (aiming){ world.casting = null; world.spellMenu = false; } else App.overlay = 'options';
  }
  /* Right click opens the pack, like pressing I, and closes any menu that is open.
     (Inside the pack it is the item menu, or closes the pack when not on an item.) */
  if (inGame && !wasOpen && !App.overlay && Input.rightClick) App.overlay = 'pack';
  else if (wasOpen && wasOpen !== 'pack' && wasOpen !== 'ending' && App.overlay === wasOpen && Input.rightClick) App.overlay = null;      // any other menu: right click closes it
  /* Tab opens the character sheet, I the pack, J the journal and K crafting; the same key closes it again. */
  if (inGame) for (const key of Input.keys){
    const panel = HOTKEYS[key.toLowerCase()];
    if (panel && !['loot', 'options', 'levelup', 'talk', 'shop', 'saves', 'train', 'stash', 'vision', 'ending'].includes(wasOpen)) App.overlay = wasOpen === panel ? null : panel;
    if (key.toLowerCase() === 'l' && !wasOpen && world.mode === 'explore' && !world.result && !WorldMap.event) openLevelUp();
  }
  /* a quiet sound whenever a panel opens or closes, and the music follows where you are */
  if (App.overlay !== wasOpen) playSound(App.overlay ? 'menuOpen' : 'menuClose');
  updateMusic(dt);                                       // music.js
  if (View.toast && performance.now() < View.toastUntil){
    usePalette('B'); const tw = textWidth(View.toast) + 12;
    frame((SCREEN_W - tw) >> 1, 30, tw, 13, 'u1'); textCentre(View.toast, SCREEN_W / 2, 34, 'b3');
  }
  Input.click = Input.rightClick = Input.doubleClick = false; Input.keys.length = 0; Input.wheel = 0;
  canvas.style.cursor = Input.cursor;
  requestAnimationFrame(frameLoop);
}
requestAnimationFrame(frameLoop);
