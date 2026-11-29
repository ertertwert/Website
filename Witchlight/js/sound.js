/* sound.js
   Sound effects. Like the pictures, every sound is made in code: there are no
   sound files. The browser's Web Audio gives two raw ingredients, a steady
   tone and a hiss of noise, and each effect is a short recipe that mixes them.
   To change how something sounds, edit its recipe in SOUNDS.
   To play one from anywhere in the game:  playSound('shot')
   Top: the two ingredients. Middle: the recipes. Bottom: which sound goes with what. */

const Sfx = { ctx:null, out:null, bus:null, hissBuffer:null, last:{}, fireWait:0 };

/* Browsers only allow sound after a click or key press, so the audio is set
   up the first time a sound is asked for. Returns false if there is no sound. */
function soundReady(){
  if (!Settings.sound) return false;
  try {
    if (!Sfx.ctx){
      const Ctx = window.AudioContext || window.webkitAudioContext;
      Sfx.ctx = new Ctx();
      Sfx.out = Sfx.ctx.createGain(); Sfx.out.connect(Sfx.ctx.destination);
      /* one second of random numbers is "white noise": the raw material for thuds, shots and crackles */
      Sfx.hissBuffer = Sfx.ctx.createBuffer(1, Sfx.ctx.sampleRate, Sfx.ctx.sampleRate);
      const data = Sfx.hissBuffer.getChannelData(0);
      for (let n = 0; n < data.length; n++) data[n] = Math.random() * 2 - 1;
    }
    if (Sfx.ctx.state === 'suspended') Sfx.ctx.resume();
    Sfx.out.gain.value = Settings.sound * .7;
    return Sfx.ctx.state === 'running';
  } catch (e) { return false; }
}
/* Every ingredient fades from "vol" to silence over "ms", starting "at" ms from now. */
function fadeOut(vol, ms, at){
  const gain = Sfx.ctx.createGain(), t = Sfx.ctx.currentTime + at / 1000;
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(vol, t + .004);
  gain.gain.exponentialRampToValueAtTime(.0005, t + ms / 1000);
  gain.connect(Sfx.bus);
  return { gain, t, end: t + ms / 1000 + .02 };
}
/* A tone. f: pitch in Hz. to: pitch to slide to. type: 'sine' is soft, 'triangle' is round, 'square' and 'sawtooth' are harsh. */
function tone({ f, to, ms = 120, type = 'triangle', vol = .2, at = 0 }){
  const { gain, t, end } = fadeOut(vol, ms, at), osc = Sfx.ctx.createOscillator();
  osc.type = type; osc.frequency.setValueAtTime(f, t);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t + ms / 1000);
  osc.connect(gain); osc.start(t); osc.stop(end);
}
/* A hiss of noise through a filter. f: where the filter sits (low = thud, high = hiss). kind: 'lowpass', 'highpass' or 'bandpass'. */
function hiss({ f = 1000, to, ms = 120, kind = 'lowpass', q = 1, vol = .2, at = 0 }){
  const { gain, t, end } = fadeOut(vol, ms, at), src = Sfx.ctx.createBufferSource(), filter = Sfx.ctx.createBiquadFilter();
  src.buffer = Sfx.hissBuffer; src.loop = true;
  filter.type = kind; filter.Q.value = q; filter.frequency.setValueAtTime(f, t);
  if (to) filter.frequency.exponentialRampToValueAtTime(to, t + ms / 1000);
  src.connect(filter); filter.connect(gain); src.start(t, Math.random() * .5); src.stop(end);
}

/* ---------- the recipes ---------- */
const SOUNDS = {
  /* interface: kept quiet on purpose */
  click:    () => tone({ f:660, ms:35, type:'square', vol:.04 }),
  menuOpen: () => { tone({ f:330, to:520, ms:70, vol:.07 }); hiss({ f:3000, ms:50, kind:'highpass', vol:.02 }); },
  menuClose:() => { tone({ f:480, to:300, ms:70, vol:.06 }); },
  save:     () => { tone({ f:520, ms:80, vol:.1 }); tone({ f:780, ms:140, vol:.1, at:80 }); },
  /* moving about */
  step:     () => hiss({ f:500 + Math.random() * 300, ms:45, vol:.035 }),
  stairs:   () => { for (let n = 0; n < 4; n++) hiss({ f:420 - n * 50, ms:70, vol:.12, at:n * 110 }); },
  /* weapons */
  swing:    () => hiss({ f:700, to:2600, ms:130, kind:'bandpass', q:2, vol:.16 }),
  shot:     () => { hiss({ f:3200, to:300, ms:170, vol:.4 }); tone({ f:170, to:50, ms:140, type:'square', vol:.18 }); },
  blast:    () => { hiss({ f:2400, to:150, ms:320, vol:.5 }); tone({ f:110, to:35, ms:260, type:'square', vol:.25 }); },
  zap:      () => { tone({ f:1500, to:180, ms:200, type:'sawtooth', vol:.13 }); hiss({ f:5000, ms:120, kind:'highpass', vol:.07 }); },
  throwIt:  () => hiss({ f:1200, to:3800, ms:170, kind:'bandpass', q:4, vol:.12 }),
  flame:    () => { hiss({ f:500, to:2800, ms:300, kind:'bandpass', q:1, vol:.22 }); tone({ f:160, to:320, ms:260, type:'sawtooth', vol:.07 }); },
  bite:     () => { hiss({ f:1800, ms:60, kind:'bandpass', q:3, vol:.2 }); tone({ f:240, to:120, ms:90, type:'sawtooth', vol:.1 }); },
  reload:   () => { tone({ f:1300, ms:25, type:'square', vol:.07 }); hiss({ f:2500, ms:40, kind:'highpass', vol:.09, at:90 }); tone({ f:900, ms:30, type:'square', vol:.08, at:170 }); },
  /* being hit */
  hit:      () => { hiss({ f:320, ms:110, vol:.4 }); tone({ f:130, to:60, ms:100, vol:.2 }); },
  crit:     () => { hiss({ f:500, ms:150, vol:.5 }); tone({ f:180, to:50, ms:160, type:'square', vol:.2 }); tone({ f:1300, ms:90, vol:.08 }); },
  miss:     () => hiss({ f:2000, to:900, ms:110, kind:'bandpass', q:3, vol:.07 }),
  dodge:    () => { hiss({ f:1500, to:4200, ms:140, kind:'bandpass', q:3, vol:.1 }); tone({ f:900, to:1400, ms:90, type:'sine', vol:.06 }); },
  ouch:     () => { hiss({ f:260, ms:150, vol:.5 }); tone({ f:105, to:55, ms:200, type:'sawtooth', vol:.2 }); },       // the hero is hurt
  yelp:     () => tone({ f:780, to:360, ms:150, type:'sawtooth', vol:.1, at:40 }),                                     // a hound is hurt
  grunt:    () => tone({ f:150, to:95, ms:130, type:'sawtooth', vol:.13, at:40 }),                                     // a person is hurt
  clank:    () => { tone({ f:940, ms:70, type:'square', vol:.07, at:30 }); tone({ f:1410, ms:50, type:'square', vol:.04, at:30 }); },   // a machine is hurt
  whine:    () => tone({ f:620, to:150, ms:420, type:'sawtooth', vol:.11, at:60 }),                                    // a hound dies
  fall:     () => { tone({ f:200, to:50, ms:380, type:'sawtooth', vol:.13, at:60 }); hiss({ f:240, ms:160, vol:.3, at:330 }); },      // anything else dies
  dead:     () => { tone({ f:220, to:55, ms:900, type:'sawtooth', vol:.18 }); tone({ f:165, to:41, ms:1100, vol:.18, at:150 }); },    // you die
  growl:    () => { tone({ f:85, to:60, ms:450, type:'sawtooth', vol:.16 }); hiss({ f:300, ms:400, vol:.12 }); },
  alarm:    () => { tone({ f:392, ms:130, type:'square', vol:.08 }); tone({ f:311, ms:260, type:'square', vol:.08, at:140 }); },
  /* magic and Blight */
  heal:     () => { [523, 659, 784].forEach((f, n) => tone({ f, ms:240, type:'sine', vol:.12, at:n * 70 })); },
  dread:    () => { tone({ f:210, to:70, ms:600, type:'sine', vol:.18 }); tone({ f:217, to:74, ms:600, type:'sine', vol:.18 }); },
  blight:   () => { tone({ f:98, ms:500, type:'sawtooth', vol:.08 }); tone({ f:104, ms:500, type:'sawtooth', vol:.08 }); },
  /* things in your hands */
  loot:     () => { hiss({ f:1600, ms:80, kind:'bandpass', q:1, vol:.14 }); tone({ f:880, ms:60, vol:.05, at:50 }); },
  coin:     () => { tone({ f:1760, ms:70, type:'square', vol:.05 }); tone({ f:2350, ms:110, type:'square', vol:.05, at:55 }); },
  open:     () => { hiss({ f:400, ms:90, vol:.2 }); tone({ f:180, to:240, ms:120, vol:.06 }); },
  locked:   () => { tone({ f:210, ms:50, type:'square', vol:.09 }); tone({ f:190, ms:70, type:'square', vol:.09, at:90 }); },
  lockpick: () => { tone({ f:1500, ms:25, type:'square', vol:.06 }); tone({ f:1900, ms:25, type:'square', vol:.06, at:120 }); hiss({ f:500, ms:80, vol:.2, at:260 }); },
  equip:    () => { hiss({ f:260, ms:120, vol:.4 }); tone({ f:95, to:60, ms:110, vol:.2 }); },                          // a thud
  armour:   () => { hiss({ f:200, ms:160, vol:.45 }); tone({ f:80, to:50, ms:150, vol:.22 }); tone({ f:1100, ms:60, type:'square', vol:.04, at:60 }); },   // a heavier thud with a buckle
  drop:     () => hiss({ f:220, ms:130, vol:.3 }),
  use:      () => { hiss({ f:900, to:1800, ms:160, kind:'bandpass', q:2, vol:.1 }); tone({ f:440, to:560, ms:120, type:'sine', vol:.06, at:120 }); },
  craft:    () => { [0, 150].forEach(at => { tone({ f:1250, ms:90, type:'square', vol:.07, at }); hiss({ f:900, ms:50, vol:.15, at }); }); },
  /* good news */
  levelUp:  () => { [392, 523, 659, 784, 1047].forEach((f, n) => tone({ f, ms:260, vol:.12, at:n * 90 })); },
  quest:    () => { tone({ f:587, ms:200, vol:.11 }); tone({ f:880, ms:340, vol:.11, at:150 }); },
  /* one small pop of a burning log; many of them at random make a crackle */
  crackle:  () => hiss({ f:900 + Math.random() * 2500, ms:25 + Math.random() * 45, kind:'bandpass', q:2, vol:.05 + Math.random() * .12 }),
  camp:     () => { for (let n = 0; n < 9; n++) hiss({ f:900 + Math.random() * 2500, ms:40, kind:'bandpass', q:2, vol:.14, at:n * 70 + Math.random() * 40 }); }
};
/* Play a sound by name. loud scales it (the crackle of a far-off fire is quieter).
   The same sound cannot fire twice within 45 ms, so "take all" is not a wall of noise. */
function playSound(name, loud = 1){
  if (!SOUNDS[name] || !soundReady()) return;
  const now = performance.now();
  if (now - (Sfx.last[name] || 0) < 45) return;
  Sfx.last[name] = now;
  try {
    Sfx.bus = Sfx.ctx.createGain(); Sfx.bus.gain.value = loud; Sfx.bus.connect(Sfx.out);      // this sound's own volume knob
    SOUNDS[name]();
  } catch (e) { /* a sound must never stop the game */ }
}

/* ---------- which sound goes with what ---------- */
/* An attack: d is a weapon from WEAPONS, a spell, or an enemy's attack. */
function attackSound(d){
  if (/BITE|FANGS/.test(d.name)) return 'bite';
  if (d.thrown) return 'throwIt';
  if (d.range > 1) return d.type === 'burn' ? (d.mag || /ARC/.test(d.name) ? 'zap' : 'flame') : d.mag === 2 ? 'blast' : 'shot';
  return d.type === 'burn' ? 'flame' : 'swing';
}
/* Someone took damage or died: the blow itself, then the voice of whoever was hit. */
function hurtSound(target, died){
  const def = target.def || {}, machine = def.ward >= 40 && !def.look || /SENTRY|HULK|RUST/.test(target.name || '');
  if (target.kind === 'hero'){ playSound(died ? 'dead' : 'ouch'); return; }
  playSound('hit');
  if (died) playSound(def.hound && !machine ? 'whine' : 'fall');
  else playSound(machine ? 'clank' : def.hound ? 'yelp' : 'grunt');
}
/* Fires crackle when you stand near them: the closer, the louder. Called every frame in a place. */
function fireCrackle(w, dt){
  Sfx.fireWait -= dt;
  if (Sfx.fireWait > 0) return;
  Sfx.fireWait = 40 + Math.random() * 220;
  let near = 99;
  for (const s of w.statics) if (s.type.fire) near = Math.min(near, tileDist(s, w.hero));
  if (near <= 6) playSound('crackle', 1 - near / 8);
}
